const { expect } = require("chai");
const { ethers } = require("hardhat");
const { BigNumber } = ethers;

describe("DEX Aggregator Comprehensive Test", function () {
  let owner, user1, user2;
  let token1, token2, dex1, dex2, aggregator;
  
  // Helper functions to format tokens with correct decimals
  const tokens = (n, isUSDC = false) => {
    return ethers.utils.parseUnits(n.toString(), isUSDC ? 6 : 18);
  };
  
  // Helper to format token amounts for display
  const formatToken = (amount, isUSDC = false) => {
    return ethers.utils.formatUnits(amount, isUSDC ? 6 : 18);
  };

  before(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    console.log("Deploying tokens from AMM project...");
    
    // Deploy Token1 (USDC) - 6 decimals with sufficient supply
    const Token1 = await ethers.getContractFactory("Token");
    token1 = await Token1.deploy("USD Coin", "USDC", tokens(1000000, true)); // 1M USDC
    await token1.deployed();
    
    // Deploy Token2 (DAI) - 18 decimals with sufficient supply
    const Token2 = await ethers.getContractFactory("Token");
    token2 = await Token2.deploy("DAI Stablecoin", "DAI", tokens(1000000)); // 1M DAI
    await token2.deployed();

    console.log("Deploying DEXes...");
    
    // Deploy DEX 1
    const AMM = await ethers.getContractFactory("AMM");
    dex1 = await AMM.deploy(token1.address, token2.address);
    await dex1.deployed();
    
    // Deploy DEX 2 with different initial ratio
    dex2 = await AMM.deploy(token1.address, token2.address);
    await dex2.deployed();

    console.log("Deploying Aggregator...");
    
    // Deploy Aggregator
    const DexAggregator = await ethers.getContractFactory("DexAggregator");
    aggregator = await DexAggregator.deploy(token1.address, token2.address);
    await aggregator.deployed();

    console.log("Setting up initial liquidity...");
    
    // Approve tokens for DEX 1 (1:1 ratio)
    await token1.approve(dex1.address, tokens(10000, true));
    await token2.approve(dex1.address, tokens(10000));    // Add liquidity to DEX 1 (1:1 ratio, accounting for decimals difference)
    await dex1.addLiquidity(tokens(10000, true), tokens(10000));
    
    // Approve tokens for DEX 2 (slightly different ratio to create arbitrage opportunity)
    await token1.approve(dex2.address, tokens(10000, true));
    await token2.approve(dex2.address, tokens(9500));
    await dex2.addLiquidity(tokens(10000, true), tokens(9500)); // 1:0.95 ratio

    // Register DEXes with aggregator
    await aggregator.registerDex(dex1.address);
    await aggregator.registerDex(dex2.address);

    // Transfer some tokens to user1 for testing
    await token1.transfer(user1.address, tokens(1000, true));
    await token2.transfer(user1.address, tokens(1000));
    await token1.transfer(user2.address, tokens(100));
    await token2.transfer(user2.address, tokens(100));
  });

  it("should have correct initial setup", async function () {
    // Check token balances
    expect(await token1.balanceOf(owner.address)).to.be.gt(0);
    expect(await token2.balanceOf(owner.address)).to.be.gt(0);
    
    // Check DEX reserves
    const [reserve1Dex1, reserve2Dex1] = await dex1.getReserves();
    const [reserve1Dex2, reserve2Dex2] = await dex2.getReserves();
    
    expect(reserve1Dex1).to.equal(tokens(10000, true));
    expect(reserve2Dex1).to.equal(tokens(10000));
    expect(reserve1Dex2).to.equal(tokens(10000, true));
    expect(reserve2Dex2).to.equal(tokens(9500));
    
    // Check aggregator setup
    const dex1Info = await aggregator.dexes(0);
    const dex2Info = await aggregator.dexes(1);
    
    expect(dex1Info.dexAddress).to.equal(dex1.address);
    expect(dex2Info.dexAddress).to.equal(dex2.address);
    expect(dex1Info.isActive).to.be.true;
    expect(dex2Info.isActive).to.be.true;
  });

  it("should find the best swap rate between DEXes", async function () {
    const amountIn = tokens(10);
    
    // Find best swap from token1 to token2
    const [bestDex, amountOut] = await aggregator.findBestSwap(true, amountIn);
    
    // Calculate expected amounts from both DEXes using BigNumber
    const reserve1Dex1 = await token1.balanceOf(dex1.address);
    const reserve2Dex1 = await token2.balanceOf(dex1.address);
    const reserve1Dex2 = await token1.balanceOf(dex2.address);
    const reserve2Dex2 = await token2.balanceOf(dex2.address);
    
    // Helper function to calculate output amount
    const calculateOutput = (amountIn, reserveIn, reserveOut) => {
      const amountInWithFee = amountIn.mul(997);
      const numerator = amountInWithFee.mul(reserveOut);
      const denominator = reserveIn.mul(1000).add(amountInWithFee);
      return numerator.div(denominator);
    };
    
    // Calculate expected output from DEX 1
    const amountOutDex1 = calculateOutput(amountIn, reserve1Dex1, reserve2Dex1);
    
    // Calculate expected output from DEX 2
    const amountOutDex2 = calculateOutput(amountIn, reserve1Dex2, reserve2Dex2);
    
    // The best DEX should be the one with higher output
    const expectedBestDex = amountOutDex1.gt(amountOutDex2) ? dex1.address : dex2.address;
    const expectedAmountOut = amountOutDex1.gt(amountOutDex2) ? amountOutDex1 : amountOutDex2;
    
    expect(bestDex).to.equal(expectedBestDex);
    expect(amountOut).to.equal(expectedAmountOut.toString());
    
    console.log(`Best DEX for swap: ${bestDex === dex1.address ? 'DEX 1' : 'DEX 2'}`);
    console.log(`Expected output: ${ethers.utils.formatUnits(amountOut, 18)} DAI`);
  });

  it("should execute swap through the best DEX", async function () {
    const amountIn = tokens(5, true); // 5 USDC (6 decimals)
    const minAmountOut = 1; // Minimum 1 wei out
    
    // Transfer more tokens to user1 if needed
    const user1Balance = await token1.balanceOf(user1.address);
    if (user1Balance.lt(amountIn)) {
      await token1.transfer(user1.address, amountIn.sub(user1Balance));
    }
    
    // Get initial balances
    const initialToken1Balance = await token1.balanceOf(user1.address);
    const initialToken2Balance = await token2.balanceOf(user1.address);
    
    // Approve aggregator to spend tokens
    await token1.connect(user1).approve(aggregator.address, amountIn);
    
    // Find best swap first
    const [bestDex, expectedAmountOut] = await aggregator.findBestSwap(true, amountIn);
    
    // Execute swap
    await expect(
      aggregator.connect(user1).swap(
        amountIn,
        minAmountOut,
        true, // token1 to token2
        user1.address
      )
    ).to.emit(aggregator, 'BestSwapExecuted');
    
    // Check final balances
    const finalToken1Balance = await token1.balanceOf(user1.address);
    const finalToken2Balance = await token2.balanceOf(user1.address);
    
    // Log the swap details
    console.log(`Swapped ${formatToken(amountIn, true)} USDC for ~${formatToken(finalToken2Balance.sub(initialToken2Balance))} DAI`);
    
    // Verify token1 was deducted
    expect(finalToken1Balance).to.equal(initialToken1Balance.sub(amountIn));
    
    // Verify token2 was received (at least minAmountOut)
    expect(finalToken2Balance).to.be.gt(initialToken2Balance);
    
    console.log(`Swapped ${ethers.utils.formatUnits(amountIn, 18)} USDC for ~${ethers.utils.formatUnits(expectedAmountOut, 18)} DAI`);
  });

  it("should handle reverse swap (token2 to token1)", async function () {
    const amountIn = tokens(5);
    const minAmountOut = 1; // Minimum 1 wei out
    
    // Get initial balances
    const initialToken1Balance = await token1.balanceOf(user2.address);
    const initialToken2Balance = await token2.balanceOf(user2.address);
    
    // Approve aggregator to spend tokens
    await token2.connect(user2).approve(aggregator.address, amountIn);
    
    // Find best swap first (token2 to token1)
    const [bestDex, expectedAmountOut] = await aggregator.findBestSwap(false, amountIn);
    
    // Execute swap
    await expect(
      aggregator.connect(user2).swap(
        amountIn,
        minAmountOut,
        false, // token2 to token1
        user2.address
      )
    ).to.emit(aggregator, 'BestSwapExecuted');
    
    // Check final balances
    const finalToken1Balance = await token1.balanceOf(user2.address);
    const finalToken2Balance = await token2.balanceOf(user2.address);
    
    // Verify token2 was deducted
    expect(finalToken2Balance).to.equal(initialToken2Balance.sub(amountIn));
    
    // Verify token1 was received (at least minAmountOut)
    expect(finalToken1Balance).to.be.gt(initialToken1Balance);
    
    console.log(`Swapped ${ethers.utils.formatUnits(amountIn, 18)} DAI for ~${ethers.utils.formatUnits(expectedAmountOut, 6)} USDC`);
  });

  it("should handle large swaps and price impact", async function () {
    const amountIn = tokens(100); // Large swap
    const minAmountOut = 1;
    
    // Get initial reserves
    const [reserve1Before, reserve2Before] = await dex1.getReserves();
    
    // Approve and execute large swap
    await token1.connect(user1).approve(aggregator.address, amountIn);
    await aggregator.connect(user1).swap(
      amountIn,
      minAmountOut,
      true, // token1 to token2
      user1.address
    );
    
    // Get reserves after swap
    const [reserve1After, reserve2After] = await dex1.getReserves();
    
    // Verify price impact (should be higher for larger swaps)
    const priceBefore = reserve2Before.mul(1e18).div(reserve1Before);
    const priceAfter = reserve2After.mul(1e18).div(reserve1After.add(amountIn));
    const priceImpact = priceBefore.sub(priceAfter).mul(10000).div(priceBefore); // in basis points
    
    console.log(`Price impact for large swap: ${priceImpact.toNumber() / 100}%`);
    expect(priceImpact).to.be.gt(0); // Price impact should be positive
  });
});
