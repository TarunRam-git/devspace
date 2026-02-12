import { ethers } from "ethers";

/**
 * Format wei value to MATIC string  
 */
export function formatMatic(wei: bigint | string): string {
  return ethers.formatEther(wei.toString());
}

/**
 * Parse MATIC string to wei
 */
export function parseMatic(matic: string): bigint {
  return ethers.parseEther(matic);
}

/**
 * Truncate address for display
 */
export function truncateAddress(address: string): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format basis points to percentage
 */
export function bpsToPercent(bps: number | bigint): string {
  return (Number(bps) / 100).toFixed(1);
}
