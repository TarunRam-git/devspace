"use client";

import { useActiveAccount, useSendTransaction } from "thirdweb/react";
import { prepareContractCall, readContract } from "thirdweb";
import { useState } from "react";
import toast from "react-hot-toast";
import { datasetContract } from "@/lib/contract";
import { getLighthouseGatewayUrl } from "@/lib/lighthouse";

interface DownloadButtonProps {
  datasetId: number;
  cid?: string;
}

export function DownloadButton({ datasetId, cid }: DownloadButtonProps) {
  const account = useActiveAccount();
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    if (!account) return toast.error("Connect your wallet first");

    setLoading(true);
    try {
      // Check on-chain access
      const hasAccess = await readContract({
        contract: datasetContract,
        method: "function hasAccess(address user, uint256 datasetId) view returns (bool)",
        params: [account.address, BigInt(datasetId)],
      });

      if (!hasAccess) {
        toast.error("You don't have access to this dataset. Purchase it first!");
        return;
      }

      // Get CID from contract if not provided
      let fileCid = cid;
      if (!fileCid) {
        fileCid = await readContract({
          contract: datasetContract,
          method: "function getDatasetCID(uint256 datasetId) view returns (string)",
          params: [BigInt(datasetId)],
        });
      }

      if (!fileCid) {
        toast.error("Could not retrieve dataset CID");
        return;
      }

      // For non-encrypted files, use gateway URL directly
      // For production, you'd use Lighthouse decrypt flow
      const url = getLighthouseGatewayUrl(fileCid);
      
      // Open download in new tab
      window.open(url, "_blank");
      toast.success("Download started!");
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Download failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={loading || !account}
      className="flex items-center gap-2 py-2 px-4 rounded-lg font-medium text-white bg-accent-600 hover:bg-accent-500 disabled:opacity-50 transition-colors"
    >
      {loading ? (
        <>
          <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          Verifying...
        </>
      ) : (
        <>&#11015; Download</>
      )}
    </button>
  );
}
