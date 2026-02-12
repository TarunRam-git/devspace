"use client";

import Link from "next/link";
import { ConnectButton } from "thirdweb/react";
import { thirdwebClient, polygonAmoy } from "@/lib/config";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 glass shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
              <span className="text-white font-bold text-sm">DV</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary-700 to-primary-500 bg-clip-text text-transparent">
              DataVault
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="text-gray-600 hover:text-primary-600 transition-colors font-medium"
            >
              Marketplace
            </Link>
            <Link
              href="/upload"
              className="text-gray-600 hover:text-primary-600 transition-colors font-medium"
            >
              Upload
            </Link>
            <Link
              href="/my-datasets"
              className="text-gray-600 hover:text-primary-600 transition-colors font-medium"
            >
              My Datasets
            </Link>
          </div>

          {/* Wallet Connect */}
          <ConnectButton
            client={thirdwebClient}
            chain={polygonAmoy}
            connectButton={{
              label: "Connect Wallet",
              style: {
                backgroundColor: "#4263eb",
                color: "white",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                padding: "0.5rem 1rem",
              },
            }}
          />
        </div>
      </div>
    </nav>
  );
}
