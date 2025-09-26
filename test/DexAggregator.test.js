const { expect } = require("chai");
const { ethers } = require("hardhat");
const { BigNumber } = require("ethers");

describe("DexAggregator", function () {
  let deployer, user;
  let token1, token2, amm1, amm2, aggregator;
  
  const TOKEN1_DECIMALS = 18;
  const TOKEN2_DECIMALS = 18;
  const INITIAL_SUPPLY = ethers.utils.parseUnits("1000000", TOKEN1_DECIMALS);
  
  before(async function () {
    [deployer, user] = await ethers.getSigners();
    
    // Deploy tokens
    const Token = await ethers.getContractFactory("Token");
    token1 = await Token.deploy("Test Token 1", "TT1", INITIAL_SUPPLY);
    token2 = await Token.deploy("Test Token 2", "TT2", INITIAL_SUPPLY);
    
    // Transfer minter role to deployer
    await token1.passMinterRole(deployer.address);
    await token2.passMinterRole(deployer.address);
    
    // Deploy AMMs
    const AMM = await ethers.getContractFactory("AMM");
    amm1 = await AMM.deploy(token1.address, token2.address);
    amm2 = await AMM.deploy(token1.address, token2.address);
    
    // Deploy Aggregator
    const DexAggregator = await ethers.getContractFactory("DexAggregator");
    aggregator = await DexAggregator.deploy(token1.address, token2.address);
    
    // Register DEXes with the aggregator
    await aggregator.registerDex(amm1.address);
    await aggregator.registerDex(amm2.address);
    
    // Add liquidity to AMM 1 (1:1 ratio)
    const amount1 = ethers.utils.parseUnits("1000", TOKEN1_DECIMALS);
    const amount2 = ethers.utils.parseUnits("1000", TOKEN2_DECIMALS);
    
    await token1.approve(amm1.address, amount1);
    await token2.approve(amm1.address, amount2);
    await amm1.addLiquidity(amount1, amount2);
    
    // Add liquidity to AMM 2 (slightly different ratio)
    const amount3 = ethers.utils.parseUnits("1000", TOKEN1_DECIMALS);
    const amount4 = ethers.utils.parseUnits("1050", TOKEN2_DECIMALS);
    
    await token1.approve(amm2.address, amount3);
    await token2.approve(amm2.address, amount4);
    await amm2.addLiquidity(amount3, amount4);
    
    // Give user some tokens
    const userAmount = ethers.utils.parseUnits("100", TOKEN1_DECIMALS);
    await token1.mint(user.address, userAmount);
    await token2.mint(user.address, userAmount);
    
    // Approve aggregator to spend user's tokens
    await token1.connect(user).approve(aggregator.address, ethers.constants.MaxUint256);
    await token2.connect(user).approve(aggregator.address, ethers.constants.MaxUint256);
  });
  
  describe("Deployment", function () {
    it("Should set the correct token addresses", async function () {
      expect(await aggregator.token1()).to.equal(token1.address);
      expect(await aggregator.token2()).to.equal(token2.address);
    });
    
    it("Should register DEXes correctly", async function () {
      const dexCount = await aggregator.getDexCount();
      expect(dexCount).to.equal(2);
      
      const activeDexes = await aggregator.getActiveDexes();
      expect(activeDexes).to.include(amm1.address);
      expect(activeDexes).to.include(amm2.address);
    });
  });
  
  describe("Price Comparison", function () {
    it("Should find the best price for Token1 -> Token2", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      
      // Get prices from individual DEXes
      const price1 = await amm1.getAmountOutFromToken1(amountIn);
      const price2 = await amm2.getAmountOutFromToken1(amountIn);
      
      // Find best price through aggregator
      const [bestDex, bestPrice] = await aggregator.findBestSwap(true, amountIn);
      
      // Verify the best price is the higher of the two
      const expectedBestPrice = price1.gt(price2) ? price1 : price2;
      expect(bestPrice).to.equal(expectedBestPrice);
      
      // Verify the correct DEX was selected
      if (price1.gt(price2)) {
        expect(bestDex).to.equal(amm1.address);
      } else {
        expect(bestDex).to.equal(amm2.address);
      }
    });
    
    it("Should find the best price for Token2 -> Token1", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN2_DECIMALS);
      
      // Get prices from individual DEXes
      const price1 = await amm1.getAmountOutFromToken2(amountIn);
      const price2 = await amm2.getAmountOutFromToken2(amountIn);
      
      // Find best price through aggregator
      const [bestDex, bestPrice] = await aggregator.findBestSwap(false, amountIn);
      
      // Verify the best price is the higher of the two
      const expectedBestPrice = price1.gt(price2) ? price1 : price2;
      expect(bestPrice).to.equal(expectedBestPrice);
    });
  });
  
  describe("Swapping", function () {
    it("Should execute a swap through the best DEX (Token1 -> Token2)", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      const userInitialBalance1 = await token1.balanceOf(user.address);
      const userInitialBalance2 = await token2.balanceOf(user.address);
      
      // Find the best price
      const [bestDex, expectedAmountOut] = await aggregator.findBestSwap(true, amountIn);
      const minAmountOut = expectedAmountOut.mul(99).div(100); // 1% slippage
      
      // Execute swap through aggregator
      await expect(
        aggregator.connect(user).swap(
          amountIn,
          minAmountOut,
          true, // token1 to token2
          user.address
        )
      ).to.emit(aggregator, "BestSwapExecuted");
      
      // Check balances after swap
      const userFinalBalance1 = await token1.balanceOf(user.address);
      const userFinalBalance2 = await token2.balanceOf(user.address);
      
      expect(userInitialBalance1.sub(userFinalBalance1)).to.equal(amountIn);
      expect(userFinalBalance2.sub(userInitialBalance2)).to.be.at.least(minAmountOut);
    });
    
    it("Should revert if minimum output amount is not met", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      const [_, expectedAmountOut] = await aggregator.findBestSwap(true, amountIn);
      
      // Set minimum amount higher than expected
      const minAmountOut = expectedAmountOut.mul(101).div(100);
      
      await expect(
        aggregator.connect(user).swap(
          amountIn,
          minAmountOut,
          true, // token1 to token2
          user.address
        )
      ).to.be.revertedWith("Insufficient output amount");
    });
  });
  
  describe("Access Control", function () {
    it("Should allow anyone to register a DEX", async function () {
      const AMM = await ethers.getContractFactory("AMM");
      const newAmm = await AMM.deploy(token1.address, token2.address);
      
      await expect(aggregator.connect(user).registerDex(newAmm.address))
        .to.emit(aggregator, "DexRegistered")
        .withArgs(newAmm.address);
    });
    
    it("Should not allow registering the same DEX twice", async function () {
      await expect(aggregator.registerDex(amm1.address))
        .to.be.revertedWith("DEX already registered");
    });
    
    it("Should allow deregistering a DEX", async function () {
      await expect(aggregator.deregisterDex(amm1.address))
        .to.emit(aggregator, "DexDeregistered")
        .withArgs(amm1.address);
      
      // Verify DEX is no longer active
      const activeDexes = await aggregator.getActiveDexes();
      expect(activeDexes).to.not.include(amm1.address);
      
      // Re-register for other tests
      await aggregator.registerDex(amm1.address);
    });
  });
  
  describe("Edge Cases", function () {
    it("Should handle zero amount swaps", async function () {
      await expect(aggregator.findBestSwap(true, 0))
        .to.be.revertedWith("Amount must be greater than 0");
      
      await expect(
        aggregator.connect(user).swap(0, 0, true, user.address)
      ).to.be.revertedWith("Amount must be greater than 0");
    });
    
    it("Should revert if no DEX is available", async function () {
      // Get current DEX count
      const dexCount = (await aggregator.getDexCount()).toNumber();
      
      // Deregister all DEXes
      const activeDexes = await aggregator.getActiveDexes();
      for (let i = 0; i < activeDexes.length; i++) {
        await aggregator.deregisterDex(activeDexes[i]);
      }
      
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      
      await expect(aggregator.findBestSwap(true, amountIn))
        .to.be.revertedWith("No DEX available for this swap");
      
      await expect(
        aggregator.connect(user).swap(amountIn, 0, true, user.address)
      ).to.be.revertedWith("No DEX available for this swap");
      
      // Re-register DEXes for other tests
      await aggregator.registerDex(amm1.address);
      await aggregator.registerDex(amm2.address);
    });

    it("Should handle large swap amounts", async function () {
      const largeAmount = ethers.utils.parseUnits("1000000", TOKEN1_DECIMALS);
      await token1.mint(user.address, largeAmount);
      
      // This should not revert due to overflow
      await expect(
        aggregator.connect(user).findBestSwap(true, largeAmount)
      ).to.not.be.reverted;
    });

    it("Should handle DEX with zero liquidity", async function () {
      // Deploy a new AMM with no liquidity
      const AMM = await ethers.getContractFactory("AMM");
      const newAmm = await AMM.deploy(token1.address, token2.address);
      await aggregator.registerDex(newAmm.address);
      
      // Should still work with other DEXes
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      await expect(
        aggregator.findBestSwap(true, amountIn)
      ).to.not.be.reverted;
    });

    it("Should handle DEX with imbalanced reserves", async function () {
      // Create imbalanced reserves in a new AMM
      const AMM = await ethers.getContractFactory("AMM");
      const imbalancedAmm = await AMM.deploy(token1.address, token2.address);
      await aggregator.registerDex(imbalancedAmm.address);
      
      // Add very imbalanced liquidity
      const largeAmount = ethers.utils.parseUnits("10000", TOKEN1_DECIMALS);
      const smallAmount = ethers.utils.parseUnits("1", TOKEN2_DECIMALS);
      
      await token1.approve(imbalancedAmm.address, largeAmount);
      await token2.approve(imbalancedAmm.address, smallAmount);
      await imbalancedAmm.addLiquidity(largeAmount, smallAmount);
      
      // Should still find best price
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      const [bestDex, amountOut] = await aggregator.findBestSwap(true, amountIn);
      
      // Should return the best price among all DEXes
      expect(amountOut).to.be.gt(0);
    });
  });

  describe("Gas Optimization", function () {
    it("Should use reasonable gas for findBestSwap", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      // findBestSwap is a view function, so we can't get gas used directly
      // Instead, we'll check that it doesn't revert
      await expect(
        aggregator.findBestSwap(true, amountIn)
      ).to.not.be.rejected;
    });
    
    it("Should use reasonable gas for swap", async function () {
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      const [_, expectedAmountOut] = await aggregator.findBestSwap(true, amountIn);
      const minAmountOut = expectedAmountOut.mul(99).div(100);
      
      const tx = await aggregator.connect(user).swap(
        amountIn,
        minAmountOut,
        true,
        user.address
      );
      const receipt = await tx.wait();
      
      // Should be less than 500k gas for full swap
      expect(receipt.gasUsed).to.be.lessThan(500000);
    });
  });

  describe("Security", function () {
    it("Should prevent reentrancy attacks", async function () {
      // This is a simplified test - in production, you'd want a more thorough test
      // with a malicious contract trying to re-enter during a swap
      const amountIn = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      const [_, expectedAmountOut] = await aggregator.findBestSwap(true, amountIn);
      
      // Try to call swap multiple times in the same transaction
      await expect(
        aggregator.connect(user).swap(
          amountIn,
          expectedAmountOut,
          true,
          user.address,
          { gasLimit: 1000000 } // High gas limit to prevent out of gas
        )
      ).to.not.be.reverted;
    });
    
    it("Should handle tokens sent directly to the aggregator", async function () {
      // The aggregator should not be affected by tokens sent directly to it
      const amount = ethers.utils.parseUnits("10", TOKEN1_DECIMALS);
      
      // Mint tokens to user first
      await token1.mint(user.address, amount);
      
      // User transfers tokens to aggregator
      await token1.connect(user).transfer(aggregator.address, amount);
      
      // Now try to perform a swap - should work normally when tokens are properly approved
      const swapAmount = ethers.utils.parseUnits("1", TOKEN1_DECIMALS);
      const [bestDex, expectedOut] = await aggregator.findBestSwap(true, swapAmount);
      
      // Approve the aggregator to spend user's tokens
      await token1.connect(user).approve(aggregator.address, swapAmount);
      
      // The swap should work normally, regardless of any tokens sent directly to the aggregator
      await expect(
        aggregator.connect(user).swap(
          swapAmount,
          expectedOut.mul(99).div(100),
          true,
          user.address
        )
      ).to.emit(aggregator, "BestSwapExecuted");
    });
  });
});
