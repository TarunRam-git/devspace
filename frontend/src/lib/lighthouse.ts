import lighthouse from "@lighthouse-web3/sdk";
import { LIGHTHOUSE_API_KEY } from "./config";

/**
 * Upload a file to Lighthouse (IPFS + Filecoin)
 * Returns the IPFS CID
 */
export async function uploadToLighthouse(file: File): Promise<string> {
  // Lighthouse browser SDK expects an array-like of files
  const output = await lighthouse.upload(
    [file] as any,
    LIGHTHOUSE_API_KEY
  );

  if (!output?.data?.Hash) {
    throw new Error("Upload failed — no CID returned from Lighthouse");
  }

  return output.data.Hash;
}

/**
 * Apply token-gated access conditions to a CID
 * Only addresses that pass the hasAccess check on-chain can decrypt/download
 */
export async function applyAccessConditions(
  cid: string,
  contractAddress: string,
  datasetId: number,
  publicKey: string, // signer public key (wallet address)
  signMessage: (message: string) => Promise<string>
): Promise<void> {
  // Create conditions array for Lighthouse access control
  const conditions = [
    {
      id: 1,
      chain: "PolygonAmoy",
      method: "hasAccess",
      standardContractType: "Custom",
      contractAddress,
      returnValueTest: {
        comparator: "==",
        value: "true",
      },
      parameters: [":userAddress", datasetId.toString()],
      inputArrayType: ["address", "uint256"],
      outputType: "bool",
    },
  ];

  const aggregator = "([1])"; // Single condition

  // Sign a message with the user's wallet for auth
  const messageToSign = await lighthouse.getAuthMessage(publicKey);
  if (!messageToSign?.data) throw new Error("Failed to get auth message");

  const signedMessage = await signMessage(String(messageToSign.data));

  await (lighthouse as any).accessCondition(
    publicKey,
    cid,
    signedMessage,
    conditions,
    aggregator
  );
}

/**
 * Decrypt and get the download URL for a token-gated file
 */
export async function getDecryptedFile(
  cid: string,
  publicKey: string,
  signMessage: (message: string) => Promise<string>
): Promise<string> {
  const messageToSign = await lighthouse.getAuthMessage(publicKey);
  if (!messageToSign?.data) throw new Error("Failed to get auth message");

  const signedMessage = await signMessage(String(messageToSign.data));

  const fileEncryptionKey = await lighthouse.fetchEncryptionKey(
    cid,
    publicKey,
    signedMessage
  );

  if (!fileEncryptionKey?.data?.key) {
    throw new Error("Access denied or failed to fetch encryption key");
  }

  const decrypted = await lighthouse.decryptFile(cid, fileEncryptionKey.data.key);

  // Create a blob URL for download
  const blob = new Blob([decrypted as any]);
  return URL.createObjectURL(blob);
}

/**
 * Get a plain gateway URL for non-gated files (public preview, etc.)
 */
export function getLighthouseGatewayUrl(cid: string): string {
  return `https://gateway.lighthouse.storage/ipfs/${cid}`;
}
