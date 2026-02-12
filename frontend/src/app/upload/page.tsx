"use client";

import { UploadForm } from "@/components/UploadForm";
import { useActiveAccount } from "thirdweb/react";

export default function UploadPage() {
  const account = useActiveAccount();

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Upload Dataset</h1>
      <p className="text-gray-500 mb-8">
        Upload your dataset to decentralized storage and list it on the
        marketplace. You&apos;ll earn 100% of primary sales and automatic
        royalties on all resales.
      </p>

      {!account && (
        <div className="glass rounded-xl p-8 text-center mb-8">
          <div className="text-4xl mb-3">&#128274;</div>
          <p className="text-gray-600 font-medium mb-1">
            Wallet not connected
          </p>
          <p className="text-sm text-gray-400">
            Connect your MetaMask wallet to upload datasets
          </p>
        </div>
      )}

      <div className="glass rounded-xl p-8">
        <UploadForm />
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
        <div className="glass rounded-lg p-4">
          <h3 className="font-semibold text-primary-700 mb-1">
            &#128737; Permanent Storage
          </h3>
          <p className="text-sm text-gray-500">
            Files stored on IPFS + Filecoin via Lighthouse. Cannot be deleted
            or censored.
          </p>
        </div>
        <div className="glass rounded-lg p-4">
          <h3 className="font-semibold text-primary-700 mb-1">
            &#128176; 0% Fees
          </h3>
          <p className="text-sm text-gray-500">
            100% of every primary sale goes directly to you. No platform
            commission.
          </p>
        </div>
        <div className="glass rounded-lg p-4">
          <h3 className="font-semibold text-primary-700 mb-1">
            &#128257; Auto Royalties
          </h3>
          <p className="text-sm text-gray-500">
            Earn royalties every time your dataset NFT is resold, forever,
            automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
