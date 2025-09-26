const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Deploy Token1 (USDC)
  const Token = await hre.ethers.getContractFactory("Token");
  const token1 = await Token.deploy("USD Coin", "USDC", 1000000);
  await token1.deployed();
  console.log("USDC Token deployed to:", token1.address);

  // Deploy Token2 (DAI)
  const token2 = await Token.deploy("DAI Stablecoin", "DAI", 1000000);
  await token2.deployed();
  console.log("DAI Token deployed to:", token2.address);

  // Transfer minter role to deployer for both tokens
  await token1.passMinterRole(deployer.address);
  await token2.passMinterRole(deployer.address);
  console.log("Minter role transferred to deployer for both tokens");

  return { token1, token2 };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
