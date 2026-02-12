import { createThirdwebClient, defineChain } from "thirdweb";

// ─── thirdweb client ───
// Uses a placeholder during build; real client ID required at runtime
const clientId = process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || "placeholder";
export const thirdwebClient = createThirdwebClient({ clientId });

// ─── Polygon Amoy testnet ───
export const polygonAmoy = defineChain({
  id: 80002,
  name: "Polygon Amoy",
  nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
  blockExplorers: [
    {
      name: "PolygonScan",
      url: "https://amoy.polygonscan.com",
    },
  ],
  testnet: true,
});

// ─── Contract address (set after deployment) ───
// Use a zero address as placeholder during build
export const CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000";

// ─── Lighthouse API key ───
export const LIGHTHOUSE_API_KEY =
  process.env.NEXT_PUBLIC_LIGHTHOUSE_API_KEY || "";
