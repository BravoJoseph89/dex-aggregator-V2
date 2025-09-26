const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Deploy Token1 (USDT)
  const Token = await hre.ethers.getContractFactory("Token");
  const token1 = await Token.deploy("Tether USD", "USDT", 1000000);
  await token1.deployed();
  console.log("USDT Token deployed to:", token1.address);

  // Deploy Token2 (DAI)
  const token2 = await Token.deploy("DAI Stablecoin", "DAI", 1000000);
  await token2.deployed();
  console.log("DAI Token deployed to:", token2.address);

  // Transfer minter role to deployer for both tokens
  await token1.passMinterRole(deployer.address);
  await token2.passMinterRole(deployer.address);
  console.log("Minter role transferred to deployer for both tokens");

  // Deploy AMM
  const AMM = await hre.ethers.getContractFactory("AMM");
  const amm = await AMM.deploy(token1.address, token2.address);
  await amm.deployed();
  console.log("AMM deployed to:", amm.address);

  // Add initial liquidity with slightly different ratio to create price difference
  const amount1 = hre.ethers.utils.parseEther("1000");
  const amount2 = hre.ethers.utils.parseEther("1050"); // Slightly different ratio
  
  await token1.approve(amm.address, amount1);
  await token2.approve(amm.address, amount2);
  
  await amm.addLiquidity(amount1, amount2);
  console.log("Initial liquidity added to AMM");

  console.log("\nDEX2 Deployment completed!");
  console.log("USDT Token:", token1.address);
  console.log("DAI Token: ", token2.address);
  console.log("AMM:       ", amm.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
