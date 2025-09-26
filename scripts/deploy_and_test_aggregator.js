const { ethers } = require("hardhat");
const { expect } = require("chai");

async function main() {
  console.log("Starting deployment and test of DEX Aggregator...");
  
  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);
  
  // Deploy test tokens
  console.log("\nDeploying test tokens...");
  const Token = await ethers.getContractFactory("Token");
  const token1 = await Token.deploy("Test Token 1", "TT1", 1000000);
  const token2 = await Token.deploy("Test Token 2", "TT2", 1000000);
  
  await token1.deployed();
  await token2.deployed();
  
  console.log("Token 1 deployed to:", token1.address);
  console.log("Token 2 deployed to:", token2.address);
  
  // Transfer minter role to deployer
  await token1.passMinterRole(deployer.address);
  await token2.passMinterRole(deployer.address);
  console.log("Minter role transferred to deployer");
  
  // Deploy first AMM DEX
  console.log("\nDeploying first AMM DEX...");
  const AMM = await ethers.getContractFactory("AMM");
  const amm1 = await AMM.deploy(token1.address, token2.address);
  await amm1.deployed();
  console.log("AMM 1 deployed to:", amm1.address);
  
  // Deploy second AMM DEX with different ratio
  console.log("\nDeploying second AMM DEX...");
  const amm2 = await AMM.deploy(token1.address, token2.address);
  await amm2.deployed();
  console.log("AMM 2 deployed to:", amm2.address);
  
  // Deploy DexAggregator
  console.log("\nDeploying DexAggregator...");
  const DexAggregator = await ethers.getContractFactory("DexAggregator");
  const aggregator = await DexAggregator.deploy(token1.address, token2.address);
  await aggregator.deployed();
  console.log("DexAggregator deployed to:", aggregator.address);
  
  // Register DEXes with the aggregator
  console.log("\nRegistering DEXes with the aggregator...");
  await aggregator.registerDex(amm1.address);
  await aggregator.registerDex(amm2.address);
  console.log("DEXes registered successfully");
  
  // Add liquidity to AMM 1 (1:1 ratio)
  console.log("\nAdding liquidity to AMM 1...");
  const amount1 = ethers.utils.parseEther("1000");
  const amount2 = ethers.utils.parseEther("1000");
  
  await token1.approve(amm1.address, amount1);
  await token2.approve(amm1.address, amount2);
  await amm1.addLiquidity(amount1, amount2);
  
  // Add liquidity to AMM 2 (slightly different ratio)
  console.log("Adding liquidity to AMM 2...");
  const amount3 = ethers.utils.parseEther("1000");
  const amount4 = ethers.utils.parseEther("1050"); // Different ratio
  
  await token1.approve(amm2.address, amount3);
  await token2.approve(amm2.address, amount4);
  await amm2.addLiquidity(amount3, amount4);
  
  // Give user some tokens for testing
  const userAmount = ethers.utils.parseEther("100");
  await token1.mint(deployer.address, userAmount);
  await token2.mint(deployer.address, userAmount);
  
  // Approve aggregator to spend user's tokens
  await token1.approve(aggregator.address, ethers.constants.MaxUint256);
  await token2.approve(aggregator.address, ethers.constants.MaxUint256);
  
  console.log("\n=== Deployment Summary ===");
  console.log("Token 1:", token1.address);
  console.log("Token 2:", token2.address);
  console.log("AMM 1:", amm1.address);
  console.log("AMM 2:", amm2.address);
  console.log("DexAggregator:", aggregator.address);
  
  // Test the aggregator
  console.log("\n=== Testing Aggregator ===");
  
  // Test 1: Find best swap (Token1 -> Token2)
  const swapAmount = ethers.utils.parseEther("10");
  console.log("\nFinding best swap for 10 Token1 to Token2...");
  
  const [bestDex, amountOut] = await aggregator.findBestSwap(true, swapAmount);
  console.log("Best DEX:", bestDex);
  console.log("Expected output:", ethers.utils.formatEther(amountOut), "Token2");
  
  // Test 2: Execute swap through aggregator
  console.log("\nExecuting swap through aggregator...");
  const minAmountOut = amountOut.mul(99).div(100); // 1% slippage
  
  const tx = await aggregator.swwap(
    swapAmount,
    minAmountOut,
    true, // token1 to token2
    deployer.address
  );
  
  const receipt = await tx.wait();
  console.log("Swap executed in tx:", receipt.transactionHash);
  
  // Check balances after swap
  const token1Balance = await token1.balanceOf(deployer.address);
  const token2Balance = await token2.balanceOf(deployer.address);
  
  console.log("\nBalances after swap:");
  console.log("Token 1:", ethers.utils.formatEther(token1Balance));
  console.log("Token 2:", ethers.utils.formatEther(token2Balance));
  
  console.log("\n=== Test completed successfully! ===");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
