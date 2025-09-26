const hre = require("hardhat");
const { expect } = require("chai");

async function main() {
  // Get signers
  const [deployer, user1] = await hre.ethers.getSigners();
  console.log('Deploying contracts with the account:', deployer.address);
  console.log('User account:', user1.address);

  // Deploy tokens
  console.log('\n1. Deploying tokens...');
  const Token = await hre.ethers.getContractFactory('Token');
  const token1 = await Token.deploy('Mock USDC', 'USDC');
  const token2 = await Token.deploy('Mock DAI', 'DAI');
  
  await token1.deployed();
  await token2.deployed();
  
  console.log('Token1 (USDC) deployed to:', token1.address);
  console.log('Token2 (DAI) deployed to:', token2.address);

  // Mint tokens to user1
  console.log('\n2. Minting tokens to user1...');
  const mintAmount = hre.ethers.utils.parseEther('10000');
  await token1.mint(user1.address, mintAmount);
  await token2.mint(user1.address, mintAmount);
  
  console.log('Minted 10000 USDC to user1');
  console.log('Minted 10000 DAI to user1');

  // Deploy DEX1
  console.log('\n3. Deploying DEX1...');
  const AMM = await hre.ethers.getContractFactory('AMM');
  const dex1 = await AMM.deploy(token1.address, token2.address);
  await dex1.deployed();
  console.log('DEX1 deployed to:', dex1.address);

  // Deploy DEX2 with different fee structure (0.2% fee)
  console.log('\n4. Deploying DEX2...');
  const dex2 = await AMM.deploy(token1.address, token2.address);
  await dex2.deployed();
  console.log('DEX2 deployed to:', dex2.address);

  // Deploy Aggregator
  console.log('\n5. Deploying Aggregator...');
  const DexAggregator = await hre.ethers.getContractFactory('DexAggregator');
  const aggregator = await DexAggregator.deploy(token1.address, token2.address);
  await aggregator.deployed();
  console.log('Aggregator deployed to:', aggregator.address);

  // Register DEXes with the aggregator
  console.log('\n6. Registering DEXes with the aggregator...');
  await aggregator.addDex(dex1.address);
  await aggregator.addDex(dex2.address);
  console.log('Registered DEX1 and DEX2 with the aggregator');

  // Add liquidity to DEX1 (1:1 ratio)
  console.log('\n7. Adding liquidity to DEX1...');
  const liquidityAmount = hre.ethers.utils.parseEther('1000');
  await token1.connect(user1).approve(dex1.address, liquidityAmount);
  await token2.connect(user1).approve(dex1.address, liquidityAmount);
  
  await dex1.connect(user1).addLiquidity(
    liquidityAmount,
    liquidityAmount,
    user1.address
  );
  console.log('Added 1000 USDC and 1000 DAI to DEX1');

  // Add liquidity to DEX2 (slightly different ratio to create arbitrage opportunity)
  console.log('\n8. Adding liquidity to DEX2...');
  await token1.connect(user1).approve(dex2.address, liquidityAmount);
  await token2.connect(user1).approve(dex2.address, liquidityAmount.mul(2));
  
  await dex2.connect(user1).addLiquidity(
    liquidityAmount,
    liquidityAmount.mul(2), // Different ratio to create price difference
    user1.address
  );
  console.log('Added 1000 USDC and 2000 DAI to DEX2');

  // Approve aggregator to spend user's tokens
  console.log('\n9. Approving aggregator to spend user tokens...');
  const swapAmount = hre.ethers.utils.parseEther('100');
  await token1.connect(user1).approve(aggregator.address, swapAmount);
  console.log('Approved aggregator to spend 100 USDC from user1');

  // Test swap on DEX1 directly
  console.log('\n10. Testing swap on DEX1 directly...');
  await token1.connect(user1).approve(dex1.address, swapAmount);
  await dex1.connect(user1).swapToken1(swapAmount.div(2), user1.address);
  console.log('Swapped 50 USDC for DAI on DEX1');

  // Find best swap using aggregator
  console.log('\n11. Finding best swap using aggregator...');
  const bestSwap = await aggregator.findBestSwap(true, swapAmount);
  console.log('Best DEX for swap:', bestSwap.bestDex === dex1.address ? 'DEX1' : 'DEX2');
  console.log('Expected amount out:', hre.ethers.utils.formatEther(bestSwap.amountOut), 'DAI');

  // Execute swap through aggregator
  console.log('\n12. Executing swap through aggregator...');
  const minAmountOut = bestSwap.amountOut.mul(99).div(100); // 1% slippage
  await aggregator.connect(user1).swap(
    swapAmount,
    minAmountOut,
    true, // token1 to token2 (USDC to DAI)
    user1.address
  );
  
  console.log('Swap executed through aggregator');
  
  // Check user's final balances
  const finalUsdcBalance = await token1.balanceOf(user1.address);
  const finalDaiBalance = await token2.balanceOf(user1.address);
  
  console.log('\nFinal Balances:');
  console.log('USDC:', hre.ethers.utils.formatEther(finalUsdcBalance));
  console.log('DAI:', hre.ethers.utils.formatEther(finalDaiBalance));

  console.log('\nTest completed successfully!');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
