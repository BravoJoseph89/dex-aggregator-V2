const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // Deploy tokens
  const Token = await hre.ethers.getContractFactory("Token");
  const initialSupply = hre.ethers.utils.parseEther("1000000");
  
  const token1 = await Token.deploy("Token1", "TKN1", initialSupply);
  await token1.deployed();
  console.log(`Token1 deployed to: ${token1.address}`);

  const token2 = await Token.deploy("Token2", "TKN2", initialSupply);
  await token2.deployed();
  console.log(`Token2 deployed to: ${token2.address}`);

  // Deploy AMM DEXes
  const AMM = await hre.ethers.getContractFactory("AMM");
  
  // Deploy DEX1
  const dex1 = await AMM.deploy(token1.address, token2.address);
  await dex1.deployed();
  console.log(`DEX1 deployed to: ${dex1.address}`);

  // Deploy DEX2
  const dex2 = await AMM.deploy(token1.address, token2.address);
  await dex2.deployed();
  console.log(`DEX2 deployed to: ${dex2.address}`);

  // Deploy Aggregator
  const Aggregator = await hre.ethers.getContractFactory("DexAggregator");
  const aggregator = await Aggregator.deploy(token1.address, token2.address);
  await aggregator.deployed();
  console.log(`Aggregator deployed to: ${aggregator.address}`);

  // Register DEXes with the aggregator
  await aggregator.registerDex(dex1.address);
  console.log("Registered DEX1 with aggregator");
  
  await aggregator.registerDex(dex2.address);
  console.log("Registered DEX2 with aggregator");

  // Add initial liquidity to DEXes
  const [deployer] = await hre.ethers.getSigners();
  
  // Mint tokens to deployer
  await token1.mint(deployer.address, hre.ethers.utils.parseEther("1000000"));
  await token2.mint(deployer.address, hre.ethers.utils.parseEther("1000000"));
  
  // Approve DEXes to spend tokens
  await token1.approve(dex1.address, hre.ethers.utils.parseEther("100000"));
  await token2.approve(dex1.address, hre.ethers.utils.parseEther("100000"));
  await token1.approve(dex2.address, hre.ethers.utils.parseEther("100000"));
  await token2.approve(dex2.address, hre.ethers.utils.parseEther("100000"));
  
  // Add liquidity to DEX1 (1:1 ratio)
  await dex1.addLiquidity(
    hre.ethers.utils.parseEther("1000"),
    hre.ethers.utils.parseEther("1000")
  );
  
  // Add liquidity to DEX2 (slightly different ratio to create arbitrage opportunity)
  await dex2.addLiquidity(
    hre.ethers.utils.parseEther("1000"),
    hre.ethers.utils.parseEther("1100")
  );
  
  console.log("Added initial liquidity to DEXes");

  // Update frontend config
  const configPath = path.join(__dirname, "../src/config.js");
  let config = fs.readFileSync(configPath, "utf8");
  
  // Update contract addresses
  config = config.replace(
    /REACT_APP_TOKEN1_ADDRESS: ""/,
    `REACT_APP_TOKEN1_ADDRESS: "${token1.address}"`
  );
  
  config = config.replace(
    /REACT_APP_TOKEN2_ADDRESS: ""/,
    `REACT_APP_TOKEN2_ADDRESS: "${token2.address}"`
  );
  
  config = config.replace(
    /REACT_APP_DEX1_ADDRESS: ""/,
    `REACT_APP_DEX1_ADDRESS: "${dex1.address}"`
  );
  
  config = config.replace(
    /REACT_APP_DEX2_ADDRESS: ""/,
    `REACT_APP_DEX2_ADDRESS: "${dex2.address}"`
  );
  
  config = config.replace(
    /REACT_APP_AGGREGATOR_ADDRESS: ""/,
    `REACT_APP_AGGREGATOR_ADDRESS: "${aggregator.address}"`
  );
  
  fs.writeFileSync(configPath, config);
  
  console.log("\nDeployment complete!");
  console.log("\nContract addresses:");
  console.log(`Token1: ${token1.address}`);
  console.log(`Token2: ${token2.address}`);
  console.log(`DEX1: ${dex1.address}`);
  console.log(`DEX2: ${dex2.address}`);
  console.log(`Aggregator: ${aggregator.address}`);
  
  console.log("\nFrontend config has been updated.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
