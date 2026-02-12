"use client";

import Link from "next/link";
import { formatMatic, bpsToPercent, truncateAddress } from "@/lib/utils";

interface DatasetCardProps {
  id: number;
  name: string;
  description: string;
  price: bigint;
  creator: string;
  totalSales: bigint;
  royaltyBps: bigint;
  active: boolean;
}

export function DatasetCard({
  id,
  name,
  description,
  price,
  creator,
  totalSales,
  royaltyBps,
  active,
}: DatasetCardProps) {
  if (!active) return null;

  return (
    <Link href={`/dataset/${id}`}>
      <div className="glass rounded-xl p-6 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="text-xs font-medium bg-accent-500/10 text-accent-600 px-2 py-1 rounded-full">
            {bpsToPercent(royaltyBps)}% royalty
          </span>
        </div>

        {/* Info */}
        <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors mb-1 truncate">
          {name}
        </h3>
        <p className="text-sm text-gray-500 line-clamp-2 mb-4 min-h-[2.5rem]">
          {description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div>
            <p className="text-lg font-bold text-primary-700">
              {formatMatic(price)} MATIC
            </p>
          </div>
          <div className="text-right text-xs text-gray-400">
            <p>{truncateAddress(creator)}</p>
            <p>{totalSales.toString()} sales</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
