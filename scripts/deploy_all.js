const { ethers } = require("hardhat");

async function main() {
  // Get signers
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Deploy tokens
  console.log("\n1. Deploying tokens...");
  const Token = await ethers.getContractFactory("Token");
  const token1 = await Token.deploy("Mock USDC", "USDC");
  const token2 = await Token.deploy("Mock DAI", "DAI");
  
  await token1.deployed();
  await token2.deployed();
  
  console.log("Token1 (USDC) deployed to:", token1.address);
  console.log("Token2 (DAI) deployed to:", token2.address);

  // Deploy DEX1
  console.log("\n2. Deploying DEX1...");
  const AMM = await ethers.getContractFactory("AMM");
  const dex1 = await AMM.deploy(token1.address, token2.address);
  await dex1.deployed();
  console.log("DEX1 deployed to:", dex1.address);

  // Deploy DEX2
  console.log("\n3. Deploying DEX2...");
  const dex2 = await AMM.deploy(token1.address, token2.address);
  await dex2.deployed();
  console.log("DEX2 deployed to:", dex2.address);

  // Deploy Aggregator
  console.log("\n4. Deploying Aggregator...");
  const DexAggregator = await ethers.getContractFactory("DexAggregator");
  const aggregator = await DexAggregator.deploy(token1.address, token2.address);
  await aggregator.deployed();
  console.log("Aggregator deployed to:", aggregator.address);

  // Register DEXes with the aggregator
  console.log("\n5. Registering DEXes with the aggregator...");
  await aggregator.addDex(dex1.address);
  await aggregator.addDex(dex2.address);
  console.log("Registered DEX1 and DEX2 with the aggregator");

  // Mint initial tokens and add liquidity
  console.log("\n6. Setting up initial liquidity...");
  
  // Mint tokens to deployer for testing
  const mintAmount = ethers.utils.parseEther("10000");
  await token1.mint(deployer.address, mintAmount);
  await token2.mint(deployer.address, mintAmount);
  console.log("Minted 10000 USDC and 10000 DAI to deployer");

  // Add liquidity to DEX1 (1:1 ratio)
  const liquidityAmount = ethers.utils.parseEther("1000");
  await token1.approve(dex1.address, liquidityAmount);
  await token2.approve(dex1.address, liquidityAmount);
  await dex1.addLiquidity(liquidityAmount, liquidityAmount, deployer.address);
  console.log("Added 1000 USDC and 1000 DAI to DEX1");

  // Add liquidity to DEX2 (slightly different ratio)
  await token1.approve(dex2.address, liquidityAmount);
  await token2.approve(dex2.address, liquidityAmount.mul(2));
  await dex2.addLiquidity(liquidityAmount, liquidityAmount.mul(2), deployer.address);
  console.log("Added 1000 USDC and 2000 DAI to DEX2");

  // Approve aggregator to spend tokens
  await token1.approve(aggregator.address, mintAmount);
  await token2.approve(aggregator.address, mintAmount);
  console.log("Approved aggregator to spend tokens");

  console.log("\nDeployment completed successfully!");
  console.log("\nContract addresses:");
  console.log(`Token1 (USDC): ${token1.address}`);
  console.log(`Token2 (DAI): ${token2.address}`);
  console.log(`DEX1: ${dex1.address}`);
  console.log(`DEX2: ${dex2.address}`);
  console.log(`Aggregator: ${aggregator.address}`);
  
  // Export addresses to a JSON file
  const fs = require("fs");
  const addresses = {
    token1: token1.address,
    token2: token2.address,
    dex1: dex1.address,
    dex2: dex2.address,
    aggregator: aggregator.address,
  };
  
  fs.writeFileSync("deployed-addresses.json", JSON.stringify(addresses, null, 2));
  console.log("\nContract addresses saved to deployed-addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
