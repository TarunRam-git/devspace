import { getContract } from "thirdweb";
import { thirdwebClient, polygonAmoy, CONTRACT_ADDRESS } from "./config";
import contractJson from "./contracts/DatasetNFT.json";

export const datasetContract = getContract({
  client: thirdwebClient,
  chain: polygonAmoy,
  address: CONTRACT_ADDRESS,
  abi: contractJson.abi as any,
});
