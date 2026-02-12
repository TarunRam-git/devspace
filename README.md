# DataVault – Decentralized Dataset Marketplace

A Web3 marketplace where data creators upload datasets to decentralized storage (IPFS + Filecoin), sell access as NFTs, and earn automatic perpetual royalties — all without intermediaries.

## Architecture

```
Browser ─── Next.js Frontend ─┬─── Lighthouse (IPFS+Filecoin)
            (thirdweb SDK)    │
                              └─── Polygon Amoy ─── DatasetNFT.sol
                                    (via MetaMask)
```

- **No backend server** — frontend talks directly to blockchain & IPFS
- **Smart contract** handles pricing, payments, access control, royalties
- **Lighthouse** handles encrypted file storage with token-gating
- **thirdweb** simplifies wallet connection and contract interaction

## Tech Stack

| Layer | Tool | Purpose |
|-------|------|---------|
| Storage | Lighthouse | IPFS + Filecoin (5GB free) |
| Blockchain | Polygon Amoy | Testnet (free MATIC) |
| Contracts | Solidity + OpenZeppelin | ERC721 + ERC2981 |
| Frontend | Next.js 14 + Tailwind | React app |
| Web3 SDK | thirdweb v5 | Wallet, contract reads/writes |
| Wallet | MetaMask | Auth + payments |

## Quick Start

### 1. Get API Keys (all free)

1. **thirdweb**: [thirdweb.com/dashboard](https://thirdweb.com/dashboard) → Create project → copy Client ID
2. **Lighthouse**: [files.lighthouse.storage](https://files.lighthouse.storage) → Sign up → copy API Key
3. **MetaMask**: Install browser extension → create 2 wallets (creator + buyer)
4. **Testnet MATIC**: Get free tokens from [faucet.polygon.technology](https://faucet.polygon.technology/)

### 2. Deploy Smart Contract

```bash
cd contracts

# Copy and fill environment variables
cp .env.example .env
# Edit .env: add PRIVATE_KEY from MetaMask

# Compile
npx hardhat compile

# Run tests
npx hardhat test

# Deploy to Polygon Amoy
npx hardhat run scripts/deploy.js --network amoy
# Copy the deployed contract address
```

### 3. Run Frontend

```bash
cd frontend

# Copy and fill environment variables
cp .env.local.example .env.local
# Edit .env.local:
#   NEXT_PUBLIC_THIRDWEB_CLIENT_ID=your_thirdweb_client_id
#   NEXT_PUBLIC_CONTRACT_ADDRESS=your_deployed_contract_address
#   NEXT_PUBLIC_LIGHTHOUSE_API_KEY=your_lighthouse_api_key

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Test the Flow

1. **Upload**: Connect creator wallet → Upload → List dataset
2. **Browse**: See dataset on marketplace homepage
3. **Purchase**: Switch to buyer wallet → Buy access → NFT minted
4. **Download**: Go to My Datasets → Download (access verified on-chain)
5. **Resale**: List NFT for resale → Another buyer purchases → Creator gets royalty!

## Project Structure

```
dataset-marketplace/
├── contracts/                    # Smart contracts (Hardhat)
│   ├── contracts/
│   │   └── DatasetNFT.sol       # Main contract (ERC721 + ERC2981)
│   ├── test/
│   │   └── DatasetNFT.test.js   # 21 tests covering all flows
│   ├── scripts/
│   │   └── deploy.js            # Deployment + ABI export
│   └── hardhat.config.js
│
├── frontend/                     # Next.js 14 app
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx         # Marketplace homepage
│   │   │   ├── upload/page.tsx  # Upload form
│   │   │   ├── my-datasets/     # User dashboard
│   │   │   └── dataset/[id]/    # Dataset detail page
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── DatasetCard.tsx
│   │   │   ├── UploadForm.tsx
│   │   │   ├── PurchaseButton.tsx
│   │   │   └── DownloadButton.tsx
│   │   └── lib/
│   │       ├── config.ts        # thirdweb + chain config
│   │       ├── contract.ts      # Contract instance
│   │       ├── lighthouse.ts    # IPFS upload/download helpers
│   │       └── utils.ts         # Formatting utilities
│   └── .env.local.example
│
└── README.md
```

## Smart Contract Functions

| Function | Description |
|----------|-------------|
| `listDataset(cid, name, desc, price, royaltyBps)` | Creator lists a new dataset |
| `purchaseAccess(datasetId)` | Buyer pays and receives NFT |
| `hasAccess(address, datasetId)` | Check if address owns access |
| `getDataset(datasetId)` | Get dataset metadata |
| `getDatasetCID(datasetId)` | Get CID (access holders only) |
| `listForResale(tokenId, price)` | List NFT on secondary market |
| `buyResale(listingId)` | Buy resale NFT (royalties auto-sent) |
| `withdrawEarnings()` | Withdraw accumulated MATIC |

## Key Features

- **0% platform fees** — creators keep 100% of primary sales
- **Automatic royalties** — creators earn on every resale, forever (ERC2981)
- **Decentralized storage** — IPFS + Filecoin via Lighthouse
- **Token-gated access** — only NFT holders can download files
- **No backend** — fully decentralized architecture
- **NFT interoperable** — access NFTs work on OpenSea and other marketplaces

## License

MIT
