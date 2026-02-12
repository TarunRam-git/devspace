"use client";

import { useState } from "react";
import { useActiveAccount, useSendTransaction } from "thirdweb/react";
import { prepareContractCall } from "thirdweb";
import toast from "react-hot-toast";
import { datasetContract } from "@/lib/contract";
import { parseMatic, formatMatic } from "@/lib/utils";

interface PurchaseButtonProps {
  datasetId: number;
  price: bigint;
  hasAccess: boolean;
}

export function PurchaseButton({
  datasetId,
  price,
  hasAccess,
}: PurchaseButtonProps) {
  const account = useActiveAccount();
  const { mutateAsync: sendTx, isPending } = useSendTransaction();

  const handlePurchase = async () => {
    if (!account) return toast.error("Connect your wallet first");

    try {
      toast.loading("Confirm transaction in MetaMask...", { id: "purchase" });

      const transaction = prepareContractCall({
        contract: datasetContract,
        method: "function purchaseAccess(uint256 datasetId) payable",
        params: [BigInt(datasetId)],
        value: price,
      });

      await sendTx(transaction);
      toast.success("Access purchased! NFT minted to your wallet.", {
        id: "purchase",
      });
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Purchase failed", { id: "purchase" });
    }
  };

  if (hasAccess) {
    return (
      <div className="py-2.5 px-6 rounded-lg font-semibold text-accent-600 bg-accent-500/10 border border-accent-500/20 text-center">
        &#10003; You own this dataset
      </div>
    );
  }

  return (
    <button
      onClick={handlePurchase}
      disabled={isPending || !account}
      className="w-full py-3 px-6 rounded-lg font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
    >
      {!account
        ? "Connect Wallet to Buy"
        : isPending
        ? "Confirming..."
        : `Buy Access – ${formatMatic(price)} MATIC`}
    </button>
  );
}
