const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying DEXes with the account:", deployer.address);

  // Get deployed tokens
  const token1Address = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // USDC token address
  const token2Address = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // DAI token address
  
  const Token = await hre.ethers.getContractFactory("Token");
  const token1 = await Token.attach(token1Address);
  const token2 = await Token.attach(token2Address);

  // Deploy DEX 1
  const AMM = await hre.ethers.getContractFactory("AMM");
  const dex1 = await AMM.deploy(token1.address, token2.address);
  await dex1.deployed();
  console.log("DEX 1 deployed to:", dex1.address);

  // Deploy DEX 2
  const dex2 = await AMM.deploy(token1.address, token2.address);
  await dex2.deployed();
  console.log("DEX 2 deployed to:", dex2.address);

  // Approve tokens for DEXes
  const initialLiquidity = hre.ethers.utils.parseEther("1000");
  
  // For DEX 1
  await token1.approve(dex1.address, initialLiquidity);
  await token2.approve(dex1.address, initialLiquidity);
  
  // For DEX 2 with slightly different ratio to create price difference
  await token1.approve(dex2.address, initialLiquidity);
  await token2.approve(dex2.address, hre.ethers.utils.parseEther("950"));
  
  // Add initial liquidity to DEX 1 (1:1 ratio)
  await dex1.addLiquidity(
    initialLiquidity,
    initialLiquidity
  );
  console.log("Added liquidity to DEX 1");
  
  // Add initial liquidity to DEX 2 (slightly different ratio)
  await dex2.addLiquidity(
    initialLiquidity,
    hre.ethers.utils.parseEther("950") // Slightly different ratio
  );
  console.log("Added liquidity to DEX 2");

  return { dex1, dex2 };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
