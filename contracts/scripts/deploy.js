const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying DatasetNFT to", hre.network.name, "...\n");

  const DatasetNFT = await hre.ethers.getContractFactory("DatasetNFT");
  const contract = await DatasetNFT.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ DatasetNFT deployed to:", address);

  // Save deployment info for the frontend
  const deploymentInfo = {
    address,
    network: hre.network.name,
    chainId: hre.network.config.chainId || 31337,
    deployedAt: new Date().toISOString(),
  };

  // Write to contracts directory
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) fs.mkdirSync(deploymentsDir);
  fs.writeFileSync(
    path.join(deploymentsDir, `${hre.network.name}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Copy ABI to frontend
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "DatasetNFT.sol",
    "DatasetNFT.json"
  );
  const frontendAbiDir = path.join(__dirname, "..", "..", "frontend", "src", "lib", "contracts");
  if (!fs.existsSync(frontendAbiDir)) fs.mkdirSync(frontendAbiDir, { recursive: true });

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  fs.writeFileSync(
    path.join(frontendAbiDir, "DatasetNFT.json"),
    JSON.stringify({ abi: artifact.abi, address }, null, 2)
  );

  console.log("📄 ABI copied to frontend/src/lib/contracts/DatasetNFT.json");
  console.log("📝 Deployment info saved to deployments/" + hre.network.name + ".json\n");

  // Verify on Polygonscan if not local network
  if (hre.network.name === "amoy") {
    console.log("⏳ Waiting 30s for block confirmations before verifying...");
    await new Promise((r) => setTimeout(r, 30000));
    try {
      await hre.run("verify:verify", { address, constructorArguments: [] });
      console.log("✅ Contract verified on Polygonscan!");
    } catch (err) {
      console.log("⚠️  Verification failed (may already be verified):", err.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
