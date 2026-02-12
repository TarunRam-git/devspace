"use client";

import { useParams } from "next/navigation";
import { useReadContract, useActiveAccount } from "thirdweb/react";
import { readContract } from "thirdweb";
import { useState, useEffect } from "react";
import { datasetContract } from "@/lib/contract";
import { formatMatic, truncateAddress, bpsToPercent } from "@/lib/utils";
import { PurchaseButton } from "@/components/PurchaseButton";
import { DownloadButton } from "@/components/DownloadButton";
import Link from "next/link";

export default function DatasetDetailPage() {
  const params = useParams();
  const datasetId = Number(params.id);
  const account = useActiveAccount();
  const [hasAccess, setHasAccess] = useState(false);

  const { data, isLoading, error } = useReadContract({
    contract: datasetContract,
    method:
      "function getDataset(uint256 datasetId) view returns (string cid, string name, string description, uint256 price, address creator, uint256 totalSales, uint96 royaltyBps, bool active)",
    params: [BigInt(datasetId)],
  });

  // Check access
  useEffect(() => {
    if (!account || datasetId === undefined) return;
    (async () => {
      try {
        const access = await readContract({
          contract: datasetContract,
          method:
            "function hasAccess(address user, uint256 datasetId) view returns (bool)",
          params: [account.address, BigInt(datasetId)],
        });
        setHasAccess(access);
      } catch {
        setHasAccess(false);
      }
    })();
  }, [account, datasetId]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin h-8 w-8 border-3 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center py-20">
        <p className="text-xl text-gray-500">Dataset not found</p>
        <Link href="/" className="text-primary-600 underline mt-2 inline-block">
          Back to marketplace
        </Link>
      </div>
    );
  }

  const [cid, name, description, price, creator, totalSales, royaltyBps, active] = data;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Back link */}
      <Link
        href="/"
        className="text-sm text-gray-400 hover:text-primary-600 transition-colors mb-6 inline-block"
      >
        &larr; Back to marketplace
      </Link>

      <div className="glass rounded-2xl p-8">
        {/* Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">{name}</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <span>by {truncateAddress(creator)}</span>
              <span>&#8226;</span>
              <span>{totalSales.toString()} sales</span>
              <span>&#8226;</span>
              <span>{bpsToPercent(royaltyBps)}% royalty</span>
              {!active && (
                <>
                  <span>&#8226;</span>
                  <span className="text-red-400">Inactive</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="mb-8">
          <h3 className="font-semibold text-gray-700 mb-2">Description</h3>
          <p className="text-gray-600 leading-relaxed">
            {description || "No description provided."}
          </p>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-400 uppercase">Price</p>
            <p className="font-bold text-primary-700">
              {formatMatic(price)} MATIC
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-400 uppercase">Royalty</p>
            <p className="font-bold text-gray-700">
              {bpsToPercent(royaltyBps)}%
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-400 uppercase">Sales</p>
            <p className="font-bold text-gray-700">
              {totalSales.toString()}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-400 uppercase">Storage</p>
            <p className="font-bold text-gray-700">IPFS + Filecoin</p>
          </div>
        </div>

        {/* CID (visible only to access holders) */}
        {hasAccess && cid && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-xs text-gray-400 uppercase mb-1">IPFS CID</p>
            <p className="text-sm font-mono text-gray-600 break-all">{cid}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <PurchaseButton
              datasetId={datasetId}
              price={price}
              hasAccess={hasAccess}
            />
          </div>
          {hasAccess && (
            <DownloadButton datasetId={datasetId} cid={cid} />
          )}
        </div>
      </div>

      {/* How it works */}
      <div className="mt-8 glass rounded-xl p-6">
        <h3 className="font-semibold text-gray-700 mb-3">How it works</h3>
        <div className="space-y-2 text-sm text-gray-500">
          <p>
            1. <strong>Purchase:</strong> Pay with MATIC and receive an NFT
            (access pass) in your wallet.
          </p>
          <p>
            2. <strong>Download:</strong> Your NFT proves ownership—click
            download to get the file from IPFS.
          </p>
          <p>
            3. <strong>Resell:</strong> Transfer or resell your NFT; the
            original creator earns a {bpsToPercent(royaltyBps)}% royalty
            automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
