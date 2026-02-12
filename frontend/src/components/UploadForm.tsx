"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useActiveAccount, useSendTransaction } from "thirdweb/react";
import { prepareContractCall } from "thirdweb";
import toast from "react-hot-toast";
import { datasetContract } from "@/lib/contract";
import { uploadToLighthouse } from "@/lib/lighthouse";
import { parseMatic } from "@/lib/utils";

export function UploadForm() {
  const account = useActiveAccount();
  const { mutateAsync: sendTx, isPending: isSending } = useSendTransaction();

  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [royalty, setRoyalty] = useState("10");
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState<
    "idle" | "uploading" | "listing" | "done"
  >("idle");

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) setFile(acceptedFiles[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return toast.error("Please connect your wallet");
    if (!file) return toast.error("Please select a file");
    if (!name.trim()) return toast.error("Please enter a dataset name");
    if (!price || parseFloat(price) <= 0)
      return toast.error("Please enter a valid price");

    try {
      // Step 1: Upload to Lighthouse
      setStep("uploading");
      setUploading(true);
      toast.loading("Uploading to IPFS via Lighthouse...", { id: "upload" });

      const cid = await uploadToLighthouse(file);
      toast.success(`Uploaded! CID: ${cid.slice(0, 12)}...`, { id: "upload" });

      // Step 2: List on-chain
      setStep("listing");
      toast.loading("Listing on blockchain...", { id: "list" });

      const royaltyBps = Math.round(parseFloat(royalty) * 100); // e.g. 10% -> 1000
      const priceWei = parseMatic(price);

      const transaction = prepareContractCall({
        contract: datasetContract,
        method: "function listDataset(string cid, string name, string description, uint256 price, uint96 royaltyBps) returns (uint256)",
        params: [cid, name, description, priceWei, BigInt(royaltyBps)],
      });

      await sendTx(transaction);
      toast.success("Dataset listed on marketplace!", { id: "list" });

      setStep("done");
      // Reset form
      setFile(null);
      setName("");
      setDescription("");
      setPrice("");
      setRoyalty("10");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Something went wrong", { id: "upload" });
      toast.dismiss("list");
      setStep("idle");
    } finally {
      setUploading(false);
    }
  };

  const isLoading = uploading || isSending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-primary-500 bg-primary-50"
            : file
            ? "border-accent-500 bg-accent-500/5"
            : "border-gray-300 hover:border-primary-400"
        }`}
      >
        <input {...getInputProps()} />
        {file ? (
          <div>
            <p className="font-medium text-accent-600">&#10003; {file.name}</p>
            <p className="text-sm text-gray-400 mt-1">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
        ) : (
          <div>
            <div className="text-4xl mb-2">&#128451;</div>
            <p className="font-medium text-gray-600">
              Drag & drop your dataset here
            </p>
            <p className="text-sm text-gray-400 mt-1">
              or click to browse (max 100MB)
            </p>
          </div>
        )}
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Dataset Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Global Weather Data 2024"
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your dataset, its format, and potential use cases..."
          rows={3}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
        />
      </div>

      {/* Price & Royalty */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Price (MATIC)
          </label>
          <input
            type="number"
            step="0.001"
            min="0.001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.05"
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Royalty (%)
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="50"
            value={royalty}
            onChange={(e) => setRoyalty(e.target.value)}
            placeholder="10"
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            required
          />
        </div>
      </div>

      {/* Progress indicator */}
      {step !== "idle" && step !== "done" && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-primary-50 border border-primary-100">
          <div className="animate-spin h-5 w-5 border-2 border-primary-600 border-t-transparent rounded-full" />
          <p className="text-sm text-primary-700 font-medium">
            {step === "uploading"
              ? "Uploading file to IPFS..."
              : "Confirming blockchain transaction..."}
          </p>
        </div>
      )}

      {step === "done" && (
        <div className="p-4 rounded-lg bg-accent-500/10 border border-accent-500/20 text-accent-600 font-medium text-sm">
          &#10003; Dataset successfully listed! View it on the marketplace.
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading || !account}
        className="w-full py-3 px-6 rounded-lg font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
      >
        {!account
          ? "Connect Wallet First"
          : isLoading
          ? "Processing..."
          : "Upload & List Dataset"}
      </button>
    </form>
  );
}
