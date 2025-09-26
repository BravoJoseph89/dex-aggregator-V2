const { ethers } = require("hardhat");

async function main() {
  console.log("Starting deployment of DEX Aggregator system...\n");
  
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);
  
  // Step 1: Deploy DEX1
  console.log("\n===== Deploying DEX 1 =====");
  const DEX1Token = await ethers.getContractFactory("Token");
  const dex1Token1 = await DEX1Token.deploy("USD Coin", "USDC", 1000000);
  const dex1Token2 = await DEX1Token.deploy("DAI Stablecoin", "DAI", 1000000);
  
  await dex1Token1.deployed();
  await dex1Token2.deployed();
  
  // Transfer minter role
  await dex1Token1.passMinterRole(deployer.address);
  await dex1Token2.passMinterRole(deployer.address);
  
  // Deploy DEX1 AMM
  const DEX1AMM = await ethers.getContractFactory("AMM");
  const dex1 = await DEX1AMM.deploy(dex1Token1.address, dex1Token2.address);
  await dex1.deployed();
  
  // Add initial liquidity to DEX1
  const amount1 = ethers.utils.parseEther("1000");
  const amount2 = ethers.utils.parseEther("1000");
  
  await dex1Token1.approve(dex1.address, amount1);
  await dex1Token2.approve(dex1.address, amount2);
  await dex1.addLiquidity(amount1, amount2);
  
  console.log("DEX1 deployed successfully!");
  console.log("USDC Token:", dex1Token1.address);
  console.log("DAI Token: ", dex1Token2.address);
  console.log("DEX1 AMM:  ", dex1.address);
  
  // Step 2: Deploy DEX2
  console.log("\n===== Deploying DEX 2 =====");
  const DEX2Token = await ethers.getContractFactory("Token");
  const dex2Token1 = await DEX2Token.deploy("Tether USD", "USDT", 1000000);
  const dex2Token2 = await DEX2Token.deploy("DAI Stablecoin", "DAI", 1000000);
  
  await dex2Token1.deployed();
  await dex2Token2.deployed();
  
  // Transfer minter role
  await dex2Token1.passMinterRole(deployer.address);
  await dex2Token2.passMinterRole(deployer.address);
  
  // Deploy DEX2 AMM with slightly different ratio
  const DEX2AMM = await ethers.getContractFactory("AMM");
  const dex2 = await DEX2AMM.deploy(dex2Token1.address, dex2Token2.address);
  await dex2.deployed();
  
  // Add initial liquidity to DEX2 with different ratio
  const amount3 = ethers.utils.parseEther("1000");
  const amount4 = ethers.utils.parseEther("1050"); // Different ratio for price difference
  
  await dex2Token1.approve(dex2.address, amount3);
  await dex2Token2.approve(dex2.address, amount4);
  await dex2.addLiquidity(amount3, amount4);
  
  console.log("DEX2 deployed successfully!");
  console.log("USDT Token:", dex2Token1.address);
  console.log("DAI Token: ", dex2Token2.address);
  console.log("DEX2 AMM:  ", dex2.address);
  
  // Step 3: Deploy Aggregator
  console.log("\n===== Deploying DEX Aggregator =====");
  const DexAggregator = await ethers.getContractFactory("DexAggregator");
  const aggregator = await DexAggregator.deploy(dex1Token1.address, dex1Token2.address);
  await aggregator.deployed();
  
  // Register DEXes with the aggregator
  await aggregator.registerDex(dex1.address);
  await aggregator.registerDex(dex2.address);
  
  console.log("\n===== Deployment Summary =====");
  console.log("DEX1:", dex1.address);
  console.log("  - USDC:", dex1Token1.address);
  console.log("  - DAI: ", dex1Token2.address);
  console.log("\nDEX2:", dex2.address);
  console.log("  - USDT:", dex2Token1.address);
  console.log("  - DAI: ", dex2Token2.address);
  console.log("\nAggregator:", aggregator.address);
  
  // Save deployment info to a file
  const fs = require('fs');
  const deploymentInfo = {
    network: 'localhost',
    deployer: deployer.address,
    contracts: {
      dex1: {
        address: dex1.address,
        token1: dex1Token1.address,
        token2: dex1Token2.address
      },
      dex2: {
        address: dex2.address,
        token1: dex2Token1.address,
        token2: dex2Token2.address
      },
      aggregator: {
        address: aggregator.address,
        token1: dex1Token1.address,
        token2: dex1Token2.address
      }
    },
    timestamp: new Date().toISOString()
  };
  
  fs.writeFileSync('deployment-info.json', JSON.stringify(deploymentInfo, null, 2));
  console.log("\nDeployment info saved to deployment-info.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
