const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying DEX Aggregator with the account:", deployer.address);

  // Get deployed tokens and DEXes
  const token1Address = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // USDC token address
  const token2Address = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // DAI token address
  const dex1Address = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";   // DEX 1 address
  const dex2Address = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";   // DEX 2 address
  
  const Token = await hre.ethers.getContractFactory("Token");
  const token1 = await Token.attach(token1Address);
  const token2 = await Token.attach(token2Address);

  // Deploy DEX Aggregator
  const DexAggregator = await hre.ethers.getContractFactory("DexAggregator");
  const aggregator = await DexAggregator.deploy(token1.address, token2.address);
  await aggregator.deployed();
  console.log("DEX Aggregator deployed to:", aggregator.address);

  // Register DEXes with the aggregator
  await aggregator.registerDex(dex1Address);
  await aggregator.registerDex(dex2Address);
  console.log("Registered DEXes with the aggregator");

  return { aggregator };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
