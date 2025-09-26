const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // These addresses should be the token addresses from DEX1 or DEX2
  // You'll need to replace these with the actual deployed token addresses
  const token1Address = ""; // USDC/USDT token address
  const token2Address = ""; // DAI token address
  
  // Deploy DexAggregator
  const DexAggregator = await hre.ethers.getContractFactory("DexAggregator");
  const aggregator = await DexAggregator.deploy(token1Address, token2Address);
  await aggregator.deployed();
  
  console.log("DexAggregator deployed to:", aggregator.address);
  
  // After deployment, you'll need to register the DEXes
  // const dex1Address = ""; // From DEX1 deployment
  // const dex2Address = ""; // From DEX2 deployment
  // await aggregator.registerDex(dex1Address);
  // await aggregator.registerDex(dex2Address);
  
  console.log("\nDeployment completed!");
  console.log("DexAggregator:", aggregator.address);
  console.log("Token 1:", token1Address);
  console.log("Token 2:", token2Address);
  // console.log("DEX 1:", dex1Address);
  // console.log("DEX 2:", dex2Address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
