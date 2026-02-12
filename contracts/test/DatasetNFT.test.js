const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DatasetNFT", function () {
  let contract;
  let owner, creator, buyer, buyer2;

  const DATASET_CID = "QmTestCid123456789abcdef";
  const DATASET_NAME = "Test Dataset";
  const DATASET_DESC = "A test dataset description";
  const PRICE = ethers.parseEther("0.05"); // 0.05 MATIC
  const ROYALTY_BPS = 1000; // 10%

  beforeEach(async function () {
    [owner, creator, buyer, buyer2] = await ethers.getSigners();
    const DatasetNFT = await ethers.getContractFactory("DatasetNFT");
    contract = await DatasetNFT.deploy();
    await contract.waitForDeployment();
  });

  // ─── Listing ───
  describe("listDataset", function () {
    it("should list a dataset and emit event", async function () {
      const tx = await contract
        .connect(creator)
        .listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);

      await expect(tx)
        .to.emit(contract, "DatasetListed")
        .withArgs(0, creator.address, DATASET_NAME, PRICE, DATASET_CID);

      const ds = await contract.getDataset(0);
      expect(ds.name).to.equal(DATASET_NAME);
      expect(ds.price).to.equal(PRICE);
      expect(ds.creator).to.equal(creator.address);
      expect(ds.active).to.be.true;
    });

    it("should reject empty CID", async function () {
      await expect(
        contract.connect(creator).listDataset("", DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS)
      ).to.be.revertedWith("CID required");
    });

    it("should reject zero price", async function () {
      await expect(
        contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, 0, ROYALTY_BPS)
      ).to.be.revertedWith("Price must be > 0");
    });

    it("should reject royalty > 50%", async function () {
      await expect(
        contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, 5001)
      ).to.be.revertedWith("Royalty max 50%");
    });

    it("should increment dataset IDs", async function () {
      await contract.connect(creator).listDataset(DATASET_CID, "DS1", DATASET_DESC, PRICE, ROYALTY_BPS);
      await contract.connect(creator).listDataset(DATASET_CID, "DS2", DATASET_DESC, PRICE, ROYALTY_BPS);
      expect(await contract.totalDatasets()).to.equal(2);
    });
  });

  // ─── Purchase ───
  describe("purchaseAccess", function () {
    beforeEach(async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
    });

    it("should mint NFT and record access", async function () {
      const tx = await contract.connect(buyer).purchaseAccess(0, { value: PRICE });

      await expect(tx)
        .to.emit(contract, "AccessPurchased")
        .withArgs(0, buyer.address, 0, PRICE);

      expect(await contract.hasAccess(buyer.address, 0)).to.be.true;
      expect(await contract.ownerOf(0)).to.equal(buyer.address);
    });

    it("should credit earnings to creator", async function () {
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });
      expect(await contract.earnings(creator.address)).to.equal(PRICE);
    });

    it("should reject insufficient payment", async function () {
      const low = ethers.parseEther("0.01");
      await expect(
        contract.connect(buyer).purchaseAccess(0, { value: low })
      ).to.be.revertedWith("Insufficient payment");
    });

    it("should reject duplicate purchase", async function () {
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });
      await expect(
        contract.connect(buyer).purchaseAccess(0, { value: PRICE })
      ).to.be.revertedWith("Already owns access");
    });

    it("should refund overpayment", async function () {
      const overpay = ethers.parseEther("0.1");
      const balBefore = await ethers.provider.getBalance(buyer.address);
      const tx = await contract.connect(buyer).purchaseAccess(0, { value: overpay });
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      const balAfter = await ethers.provider.getBalance(buyer.address);

      // Buyer should have paid only PRICE + gas, not overpay + gas
      expect(balBefore - balAfter - gasUsed).to.equal(PRICE);
    });

    it("should increment totalSales", async function () {
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });
      const ds = await contract.getDataset(0);
      expect(ds.totalSales).to.equal(1);
    });
  });

  // ─── Access control ───
  describe("getDatasetCID", function () {
    beforeEach(async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
    });

    it("should return CID for access holder", async function () {
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });
      expect(await contract.connect(buyer).getDatasetCID(0)).to.equal(DATASET_CID);
    });

    it("should reject non-holder", async function () {
      await expect(
        contract.connect(buyer).getDatasetCID(0)
      ).to.be.revertedWith("No access");
    });
  });

  // ─── Resale ───
  describe("Resale marketplace", function () {
    const RESALE_PRICE = ethers.parseEther("0.08");

    beforeEach(async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });
    });

    it("should list NFT for resale", async function () {
      await contract.connect(buyer).approve(await contract.getAddress(), 0);
      const tx = await contract.connect(buyer).listForResale(0, RESALE_PRICE);
      await expect(tx)
        .to.emit(contract, "NFTListedForResale")
        .withArgs(0, 0, buyer.address, RESALE_PRICE);

      // NFT should be in escrow
      expect(await contract.ownerOf(0)).to.equal(await contract.getAddress());
    });

    it("should complete resale with royalty", async function () {
      await contract.connect(buyer).approve(await contract.getAddress(), 0);
      await contract.connect(buyer).listForResale(0, RESALE_PRICE);

      const creatorEarningsBefore = await contract.earnings(creator.address);

      const tx = await contract.connect(buyer2).buyResale(0, { value: RESALE_PRICE });
      await expect(tx).to.emit(contract, "NFTSold");

      // buyer2 should own NFT and have access
      expect(await contract.ownerOf(0)).to.equal(buyer2.address);
      expect(await contract.hasAccess(buyer2.address, 0)).to.be.true;
      expect(await contract.hasAccess(buyer.address, 0)).to.be.false;

      // Royalty: 10% of 0.08 = 0.008 MATIC to creator
      const expectedRoyalty = (RESALE_PRICE * BigInt(ROYALTY_BPS)) / 10000n;
      const creatorEarningsAfter = await contract.earnings(creator.address);
      expect(creatorEarningsAfter - creatorEarningsBefore).to.equal(expectedRoyalty);

      // Seller gets remainder
      const sellerEarnings = await contract.earnings(buyer.address);
      expect(sellerEarnings).to.equal(RESALE_PRICE - expectedRoyalty);
    });

    it("should cancel listing and return NFT", async function () {
      await contract.connect(buyer).approve(await contract.getAddress(), 0);
      await contract.connect(buyer).listForResale(0, RESALE_PRICE);
      await contract.connect(buyer).cancelListing(0);

      expect(await contract.ownerOf(0)).to.equal(buyer.address);
    });
  });

  // ─── Withdraw ───
  describe("withdrawEarnings", function () {
    it("should withdraw earnings", async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
      await contract.connect(buyer).purchaseAccess(0, { value: PRICE });

      const balBefore = await ethers.provider.getBalance(creator.address);
      const tx = await contract.connect(creator).withdrawEarnings();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      const balAfter = await ethers.provider.getBalance(creator.address);

      expect(balAfter - balBefore + gasUsed).to.equal(PRICE);
      expect(await contract.earnings(creator.address)).to.equal(0);
    });

    it("should reject zero earnings", async function () {
      await expect(
        contract.connect(buyer).withdrawEarnings()
      ).to.be.revertedWith("No earnings");
    });
  });

  // ─── Deactivate ───
  describe("deactivateDataset", function () {
    it("should deactivate", async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
      await contract.connect(creator).deactivateDataset(0);
      const ds = await contract.getDataset(0);
      expect(ds.active).to.be.false;
    });

    it("should reject non-creator", async function () {
      await contract.connect(creator).listDataset(DATASET_CID, DATASET_NAME, DATASET_DESC, PRICE, ROYALTY_BPS);
      await expect(
        contract.connect(buyer).deactivateDataset(0)
      ).to.be.revertedWith("Not creator");
    });
  });

  // ─── Pagination ───
  describe("getActiveDatasets", function () {
    it("should return paginated datasets", async function () {
      for (let i = 0; i < 5; i++) {
        await contract.connect(creator).listDataset(DATASET_CID, `DS${i}`, DATASET_DESC, PRICE, ROYALTY_BPS);
      }
      const [result, total] = await contract.getActiveDatasets(1, 3);
      expect(total).to.equal(5);
      expect(result.length).to.equal(3);
      expect(result[0].name).to.equal("DS1");
    });
  });
});
