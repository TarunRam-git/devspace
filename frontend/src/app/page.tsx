"use client";

import { useReadContract } from "thirdweb/react";
import { datasetContract } from "@/lib/contract";
import { DatasetCard } from "@/components/DatasetCard";
import Link from "next/link";

export default function Home() {
  const { data, isLoading, error } = useReadContract({
    contract: datasetContract,
    method:
      "function getActiveDatasets(uint256 offset, uint256 limit) view returns ((string cid, string name, string description, uint256 price, address creator, uint256 totalSales, uint96 royaltyBps, bool active)[] result, uint256 total)",
    params: [0n, 50n],
  });

  const datasets = data?.[0] || [];
  const total = data?.[1] || 0n;

  return (
    <div>
      {/* Hero */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-primary-700 via-primary-500 to-accent-500 bg-clip-text text-transparent">
            Decentralized Dataset
          </span>
          <br />
          Marketplace
        </h1>
        <p className="text-gray-500 max-w-2xl mx-auto text-lg">
          Upload, sell, and buy datasets as NFTs with automatic perpetual
          royalties. No middlemen. No commissions. Powered by IPFS &amp;
          Polygon.
        </p>
        <div className="flex justify-center gap-4 mt-6">
          <Link
            href="/upload"
            className="px-6 py-2.5 rounded-lg font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 transition-all shadow-md"
          >
            Upload Dataset
          </Link>
          <Link
            href="/my-datasets"
            className="px-6 py-2.5 rounded-lg font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 transition-all border border-primary-200"
          >
            My Datasets
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary-700">
            {total.toString()}
          </p>
          <p className="text-sm text-gray-500">Datasets Listed</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary-700">0%</p>
          <p className="text-sm text-gray-500">Platform Fee</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary-700">&#8734;</p>
          <p className="text-sm text-gray-500">Royalties</p>
        </div>
      </div>

      {/* Dataset Grid */}
      <h2 className="text-2xl font-bold mb-6">Browse Datasets</h2>

      {isLoading && (
        <div className="flex justify-center py-20">
          <div className="animate-spin h-8 w-8 border-3 border-primary-600 border-t-transparent rounded-full" />
        </div>
      )}

      {error && (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg mb-2">Unable to load datasets</p>
          <p className="text-sm">
            Make sure the contract is deployed and the address is configured.
          </p>
        </div>
      )}

      {!isLoading && !error && datasets.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">&#128230;</div>
          <p className="text-lg mb-2">No datasets yet</p>
          <p className="text-sm">
            Be the first to{" "}
            <Link
              href="/upload"
              className="text-primary-600 underline hover:text-primary-700"
            >
              upload a dataset
            </Link>
            !
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {datasets.map((ds: any, idx: number) => (
          <DatasetCard
            key={idx}
            id={idx}
            name={ds.name}
            description={ds.description}
            price={ds.price}
            creator={ds.creator}
            totalSales={ds.totalSales}
            royaltyBps={ds.royaltyBps}
            active={ds.active}
          />
        ))}
      </div>
    </div>
  );
}
