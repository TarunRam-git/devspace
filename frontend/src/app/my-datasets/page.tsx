"use client";

import { useActiveAccount, useReadContract } from "thirdweb/react";
import { readContract } from "thirdweb";
import { useState, useEffect } from "react";
import { datasetContract } from "@/lib/contract";
import { formatMatic, truncateAddress, bpsToPercent } from "@/lib/utils";
import { DownloadButton } from "@/components/DownloadButton";
import Link from "next/link";

interface OwnedDataset {
  datasetId: number;
  name: string;
  description: string;
  price: bigint;
  creator: string;
  cid: string;
}

export default function MyDatasetsPage() {
  const account = useActiveAccount();
  const [ownedDatasets, setOwnedDatasets] = useState<OwnedDataset[]>([]);
  const [createdDatasets, setCreatedDatasets] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<bigint>(0n);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"owned" | "created">("owned");

  // Get total datasets
  const { data: totalDatasets } = useReadContract({
    contract: datasetContract,
    method: "function totalDatasets() view returns (uint256)",
    params: [],
  });

  // Get user's earnings
  useEffect(() => {
    if (!account) return;
    (async () => {
      try {
        const e = await readContract({
          contract: datasetContract,
          method: "function earnings(address) view returns (uint256)",
          params: [account.address],
        });
        setEarnings(e);
      } catch {}
    })();
  }, [account]);

  // Fetch owned & created datasets
  useEffect(() => {
    if (!account || !totalDatasets) return;
    setLoading(true);

    (async () => {
      const owned: OwnedDataset[] = [];
      const created: any[] = [];
      const total = Number(totalDatasets);

      for (let i = 0; i < total; i++) {
        try {
          const ds = await readContract({
            contract: datasetContract,
            method:
              "function getDataset(uint256 datasetId) view returns (string cid, string name, string description, uint256 price, address creator, uint256 totalSales, uint96 royaltyBps, bool active)",
            params: [BigInt(i)],
          });

          // Check if created by user
          if (ds[4].toLowerCase() === account.address.toLowerCase()) {
            created.push({
              id: i,
              cid: ds[0],
              name: ds[1],
              description: ds[2],
              price: ds[3],
              creator: ds[4],
              totalSales: ds[5],
              royaltyBps: ds[6],
              active: ds[7],
            });
          }

          // Check if user has access
          const access = await readContract({
            contract: datasetContract,
            method:
              "function hasAccess(address user, uint256 datasetId) view returns (bool)",
            params: [account.address, BigInt(i)],
          });

          if (access) {
            owned.push({
              datasetId: i,
              name: ds[1],
              description: ds[2],
              price: ds[3],
              creator: ds[4],
              cid: ds[0],
            });
          }
        } catch {}
      }

      setOwnedDatasets(owned);
      setCreatedDatasets(created);
      setLoading(false);
    })();
  }, [account, totalDatasets]);

  if (!account) {
    return (
      <div className="text-center py-20">
        <div className="text-5xl mb-4">&#128274;</div>
        <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
        <p className="text-gray-500">
          Connect your MetaMask wallet to view your datasets and earnings.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">My Datasets</h1>
          <p className="text-gray-500">
            Manage your created and purchased datasets
          </p>
        </div>

        {/* Earnings card */}
        <div className="glass rounded-xl p-4 mt-4 md:mt-0 min-w-[200px]">
          <p className="text-sm text-gray-500">Available Earnings</p>
          <p className="text-2xl font-bold text-primary-700">
            {formatMatic(earnings)} MATIC
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => setTab("owned")}
          className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${
            tab === "owned"
              ? "bg-white text-primary-700 shadow-sm"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Purchased ({ownedDatasets.length})
        </button>
        <button
          onClick={() => setTab("created")}
          className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${
            tab === "created"
              ? "bg-white text-primary-700 shadow-sm"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Created ({createdDatasets.length})
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="animate-spin h-8 w-8 border-3 border-primary-600 border-t-transparent rounded-full" />
        </div>
      )}

      {/* Owned tab */}
      {!loading && tab === "owned" && (
        <div className="space-y-4">
          {ownedDatasets.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">&#128230;</div>
              <p className="mb-2">No purchased datasets yet</p>
              <Link href="/" className="text-primary-600 underline">
                Browse the marketplace
              </Link>
            </div>
          ) : (
            ownedDatasets.map((ds) => (
              <div
                key={ds.datasetId}
                className="glass rounded-xl p-6 flex items-center justify-between"
              >
                <div>
                  <Link
                    href={`/dataset/${ds.datasetId}`}
                    className="font-semibold text-gray-900 hover:text-primary-600 transition-colors"
                  >
                    {ds.name}
                  </Link>
                  <p className="text-sm text-gray-500 mt-1">
                    by {truncateAddress(ds.creator)}
                  </p>
                </div>
                <DownloadButton datasetId={ds.datasetId} cid={ds.cid} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Created tab */}
      {!loading && tab === "created" && (
        <div className="space-y-4">
          {createdDatasets.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">&#128640;</div>
              <p className="mb-2">You haven&apos;t listed any datasets</p>
              <Link href="/upload" className="text-primary-600 underline">
                Upload your first dataset
              </Link>
            </div>
          ) : (
            createdDatasets.map((ds) => (
              <div
                key={ds.id}
                className="glass rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div>
                  <Link
                    href={`/dataset/${ds.id}`}
                    className="font-semibold text-gray-900 hover:text-primary-600 transition-colors"
                  >
                    {ds.name}
                  </Link>
                  <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                    <span>{formatMatic(ds.price)} MATIC</span>
                    <span>{ds.totalSales.toString()} sales</span>
                    <span>{bpsToPercent(ds.royaltyBps)}% royalty</span>
                    <span
                      className={
                        ds.active ? "text-accent-600" : "text-red-400"
                      }
                    >
                      {ds.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
