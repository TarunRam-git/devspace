// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/common/ERC2981.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title DatasetNFT
 * @notice Decentralized Dataset Marketplace - NFT-based access passes with royalties
 * @dev ERC721 for access NFTs, ERC2981 for on-chain royalty info, 
 *      custom marketplace logic for listings and purchases.
 */
contract DatasetNFT is ERC721Enumerable, ERC2981, Ownable, ReentrancyGuard {
    // ───────── Types ─────────
    struct Dataset {
        string cid;           // IPFS content identifier (Lighthouse)
        string name;
        string description;
        uint256 price;        // in wei (MATIC)
        address creator;
        uint256 totalSales;
        uint96 royaltyBps;   // basis points (e.g., 1000 = 10%)
        bool active;
    }

    struct Listing {
        uint256 tokenId;
        uint256 price;
        address seller;
        bool active;
    }

    // ───────── State ─────────
    uint256 private _nextDatasetId;
    uint256 private _nextTokenId;

    // datasetId => Dataset
    mapping(uint256 => Dataset) public datasets;

    // tokenId => datasetId
    mapping(uint256 => uint256) public tokenToDataset;

    // datasetId => owner => bool (quick access check)
    mapping(uint256 => mapping(address => bool)) private _accessMap;

    // Secondary market listings: listingId => Listing
    uint256 private _nextListingId;
    mapping(uint256 => Listing) public listings;

    // Creator earnings tracker
    mapping(address => uint256) public earnings;

    // ───────── Events ─────────
    event DatasetListed(
        uint256 indexed datasetId,
        address indexed creator,
        string name,
        uint256 price,
        string cid
    );

    event AccessPurchased(
        uint256 indexed datasetId,
        address indexed buyer,
        uint256 tokenId,
        uint256 price
    );

    event DatasetDeactivated(uint256 indexed datasetId);

    event NFTListedForResale(
        uint256 indexed listingId,
        uint256 indexed tokenId,
        address indexed seller,
        uint256 price
    );

    event NFTSold(
        uint256 indexed listingId,
        uint256 indexed tokenId,
        address indexed buyer,
        uint256 price,
        uint256 royaltyAmount
    );

    event ListingCancelled(uint256 indexed listingId);
    event EarningsWithdrawn(address indexed user, uint256 amount);

    // ───────── Constructor ─────────
    constructor() ERC721("DatasetAccess", "DSET") Ownable(msg.sender) {}

    // ═══════════════════════════════════════════════════════════════════
    //  CREATOR FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * @notice List a new dataset on the marketplace
     * @param cid       IPFS content identifier from Lighthouse
     * @param name      Dataset name
     * @param description Short description
     * @param price     Price in wei
     * @param royaltyBps Royalty in basis points (max 10000 = 100%)
     */
    function listDataset(
        string calldata cid,
        string calldata name,
        string calldata description,
        uint256 price,
        uint96 royaltyBps
    ) external returns (uint256) {
        require(bytes(cid).length > 0, "CID required");
        require(bytes(name).length > 0, "Name required");
        require(price > 0, "Price must be > 0");
        require(royaltyBps <= 5000, "Royalty max 50%");

        uint256 datasetId = _nextDatasetId++;

        datasets[datasetId] = Dataset({
            cid: cid,
            name: name,
            description: description,
            price: price,
            creator: msg.sender,
            totalSales: 0,
            royaltyBps: royaltyBps,
            active: true
        });

        emit DatasetListed(datasetId, msg.sender, name, price, cid);
        return datasetId;
    }

    /**
     * @notice Deactivate a dataset listing (creator only)
     */
    function deactivateDataset(uint256 datasetId) external {
        require(datasets[datasetId].creator == msg.sender, "Not creator");
        datasets[datasetId].active = false;
        emit DatasetDeactivated(datasetId);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  BUYER FUNCTIONS - PRIMARY SALE
    // ═══════════════════════════════════════════════════════════════════

    /**
     * @notice Purchase access to a dataset (mints NFT)
     * @param datasetId The dataset to purchase access for
     */
    function purchaseAccess(uint256 datasetId) external payable nonReentrant {
        Dataset storage ds = datasets[datasetId];
        require(ds.active, "Dataset not active");
        require(msg.value >= ds.price, "Insufficient payment");
        require(!_accessMap[datasetId][msg.sender], "Already owns access");

        // Mint access NFT
        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);
        tokenToDataset[tokenId] = datasetId;
        _accessMap[datasetId][msg.sender] = true;

        // Set royalty info for this token (ERC2981)
        _setTokenRoyalty(tokenId, ds.creator, ds.royaltyBps);

        // 100% of primary sale goes to creator
        earnings[ds.creator] += msg.value;
        ds.totalSales++;

        emit AccessPurchased(datasetId, msg.sender, tokenId, msg.value);

        // Refund overpayment
        if (msg.value > ds.price) {
            (bool refunded, ) = payable(msg.sender).call{value: msg.value - ds.price}("");
            require(refunded, "Refund failed");
            earnings[ds.creator] -= (msg.value - ds.price);
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  SECONDARY MARKET (RESALE)
    // ═══════════════════════════════════════════════════════════════════

    /**
     * @notice List an NFT for resale
     */
    function listForResale(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "Not token owner");
        require(price > 0, "Price must be > 0");

        // Transfer NFT to contract for escrow
        transferFrom(msg.sender, address(this), tokenId);

        uint256 listingId = _nextListingId++;
        listings[listingId] = Listing({
            tokenId: tokenId,
            price: price,
            seller: msg.sender,
            active: true
        });

        emit NFTListedForResale(listingId, tokenId, msg.sender, price);
    }

    /**
     * @notice Buy a resale NFT (royalties auto-distributed)
     */
    function buyResale(uint256 listingId) external payable nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.active, "Listing not active");
        require(msg.value >= listing.price, "Insufficient payment");

        listing.active = false;
        uint256 tokenId = listing.tokenId;
        uint256 datasetId = tokenToDataset[tokenId];

        // Update access map
        _accessMap[datasetId][listing.seller] = false;
        _accessMap[datasetId][msg.sender] = true;

        // Calculate royalty (ERC2981)
        (address royaltyReceiver, uint256 royaltyAmount) = royaltyInfo(tokenId, listing.price);

        // Distribute payment
        uint256 sellerAmount = listing.price - royaltyAmount;
        earnings[royaltyReceiver] += royaltyAmount;
        earnings[listing.seller] += sellerAmount;

        // Transfer NFT from escrow to buyer
        _transfer(address(this), msg.sender, tokenId);

        emit NFTSold(listingId, tokenId, msg.sender, listing.price, royaltyAmount);

        // Refund overpayment
        if (msg.value > listing.price) {
            (bool refunded, ) = payable(msg.sender).call{value: msg.value - listing.price}("");
            require(refunded, "Refund failed");
        }
    }

    /**
     * @notice Cancel a resale listing
     */
    function cancelListing(uint256 listingId) external {
        Listing storage listing = listings[listingId];
        require(listing.seller == msg.sender, "Not seller");
        require(listing.active, "Listing not active");

        listing.active = false;

        // Return NFT from escrow
        _transfer(address(this), msg.sender, listing.tokenId);

        emit ListingCancelled(listingId);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  WITHDRAW
    // ═══════════════════════════════════════════════════════════════════

    /**
     * @notice Withdraw accumulated earnings
     */
    function withdrawEarnings() external nonReentrant {
        uint256 amount = earnings[msg.sender];
        require(amount > 0, "No earnings");

        earnings[msg.sender] = 0;
        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        require(sent, "Withdraw failed");

        emit EarningsWithdrawn(msg.sender, amount);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIEW FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * @notice Check if an address has access to a dataset
     */
    function hasAccess(address user, uint256 datasetId) external view returns (bool) {
        return _accessMap[datasetId][user];
    }

    /**
     * @notice Get dataset metadata
     */
    function getDataset(uint256 datasetId)
        external
        view
        returns (
            string memory cid,
            string memory name,
            string memory description,
            uint256 price,
            address creator,
            uint256 totalSales,
            uint96 royaltyBps,
            bool active
        )
    {
        Dataset storage ds = datasets[datasetId];
        return (
            ds.cid,
            ds.name,
            ds.description,
            ds.price,
            ds.creator,
            ds.totalSales,
            ds.royaltyBps,
            ds.active
        );
    }

    /**
     * @notice Get dataset CID (only if caller owns access)
     */
    function getDatasetCID(uint256 datasetId) external view returns (string memory) {
        require(_accessMap[datasetId][msg.sender], "No access");
        return datasets[datasetId].cid;
    }

    /**
     * @notice Total datasets listed
     */
    function totalDatasets() external view returns (uint256) {
        return _nextDatasetId;
    }

    /**
     * @notice Total tokens minted
     */
    function totalTokensMinted() external view returns (uint256) {
        return _nextTokenId;
    }

    /**
     * @notice Get all active datasets (paginated)
     */
    function getActiveDatasets(uint256 offset, uint256 limit)
        external
        view
        returns (Dataset[] memory result, uint256 total)
    {
        total = _nextDatasetId;
        uint256 end = offset + limit > total ? total : offset + limit;
        result = new Dataset[](end - offset);

        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = datasets[i];
        }
    }

    /**
     * @notice Get active resale listings (paginated)
     */
    function getActiveListings(uint256 offset, uint256 limit)
        external
        view
        returns (Listing[] memory result, uint256 total)
    {
        total = _nextListingId;
        uint256 end = offset + limit > total ? total : offset + limit;
        result = new Listing[](end - offset);

        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = listings[i];
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  OVERRIDES
    // ═══════════════════════════════════════════════════════════════════

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721Enumerable, ERC2981)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    /**
     * @dev Update access map on transfers
     */
    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721Enumerable)
        returns (address)
    {
        address from = _ownerOf(tokenId);
        
        // Update access mapping on transfer (skip mints/burns & escrow transfers)
        if (from != address(0) && to != address(0) && from != address(this) && to != address(this)) {
            uint256 datasetId = tokenToDataset[tokenId];
            _accessMap[datasetId][from] = false;
            _accessMap[datasetId][to] = true;
        }

        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value)
        internal
        override(ERC721Enumerable)
    {
        super._increaseBalance(account, value);
    }
}
