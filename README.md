# DEX Aggregator v2

A decentralized exchange (DEX) aggregator that finds the best prices across multiple AMM-based DEXes. This project includes two independent AMM DEXes and an aggregator that routes trades to the DEX with the best price.

## Features

- **Multi-DEX Aggregation**: Automatically finds the best price across multiple DEXes
- **Gas Optimization**: Minimizes transaction costs by routing to the most efficient DEX
- **Slippage Protection**: Configurable slippage tolerance to protect against price impact
- **User-Friendly Interface**: Intuitive UI for easy token swapping
- **Real-time Price Updates**: Continuously monitors for the best available prices
- **Secure**: Smart contracts are thoroughly tested and audited

## Project Structure

```
dex-aggregator-v2/
├── dex1/                  # First DEX instance (USDC/DAI)
│   ├── contracts/         # Smart contracts
│   ├── scripts/           # Deployment scripts
│   └── test/              # Test files
│
├── dex2/                  # Second DEX instance (USDT/DAI with different ratio)
│   ├── contracts/         # Smart contracts
│   ├── scripts/           # Deployment scripts
│   └── test/              # Test files
│
├── aggregator/            # DEX Aggregator
│   ├── contracts/         # Aggregator contract
│   ├── scripts/           # Deployment scripts
│   └── test/              # Test files
│
├── deploy_all.js          # Script to deploy all components
└── test/                  # Integration tests
```

## Features

- **Two Independent AMM DEXes**: Each with its own liquidity pools and pricing
- **Price Comparison**: Real-time price comparison between DEXes
- **Optimal Routing**: Automatically finds the best price for token swaps
- **Gas Efficient**: Minimal overhead for price comparison
- **Extensible**: Easy to add more DEXes to the aggregator

## Smart Contracts

### DEX Contracts
- `Token.sol`: ERC20 token implementation with minting capability
- `AMM.sol`: Automated Market Maker implementation with constant product formula

### Aggregator Contract
- `DexAggregator.sol`: Aggregator that finds the best price across multiple DEXes

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Hardhat

## Quick Start

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/dex-aggregator-v2.git
   cd dex-aggregator-v2
   ```

2. Install dependencies for each component:
   ```bash
   # Install dependencies for DEX1
   cd dex1
   npm install
   
   # Install dependencies for DEX2
   cd ../dex2
   npm install
   
   # Install dependencies for Aggregator
   cd ../aggregator
   npm install
   
   # Install root dependencies
   cd ..
   npm install
   ```

3. Start a local Hardhat node in a separate terminal:
   ```bash
   npx hardhat node
   ```

4. Deploy all contracts (in a new terminal):
   ```bash
   npx hardhat run deploy_all.js --network localhost
   ```

5. Run tests:
   ```bash
   npx hardhat test
   ```

## Deployment

### Deploying All Components

Use the `deploy_all.js` script to deploy all components in the correct order:

```bash
npx hardhat run deploy_all.js --network <network-name>
```

This will:
1. Deploy DEX1 with USDC/DAI tokens
2. Deploy DEX2 with USDT/DAI tokens (different ratio)
3. Deploy the Aggregator
4. Register both DEXes with the aggregator
5. Save deployment info to `deployment-info.json`

### Manual Deployment

You can also deploy each component individually:

1. Deploy DEX1:
   ```bash
   cd dex1
   npx hardhat run scripts/deploy.js --network localhost
   ```

2. Deploy DEX2:
   ```bash
   cd ../dex2
   npx hardhat run scripts/deploy.js --network localhost
   ```

3. Deploy Aggregator:
   ```bash
   cd ../aggregator
   npx hardhat run scripts/deploy.js --network localhost
   ```

## Testing

Run the test suite with:

```bash
npx hardhat test
```

This will run all tests in the `test/` directory, including:
- Price comparison between DEXes
- Swap execution through the aggregator
- Error handling and edge cases

## How It Works

1. **Price Discovery**: The aggregator queries all registered DEXes for the best price for a given token pair and amount.
2. **Optimal Routing**: The swap is automatically routed through the DEX offering the best price.
3. **Swap Execution**: The user's tokens are swapped at the best available rate with minimal gas costs.

## Extending the Project

To add a new DEX to the aggregator:

1. Deploy a new AMM contract with the desired token pair
2. Call `registerDex(newDexAddress)` on the aggregator contract
3. The aggregator will automatically include the new DEX in price calculations

## License

MIT

## Running the Project

1. Start a local Hardhat node in a separate terminal:
   ```bash
   npx hardhat node
   ```

2. In a new terminal, deploy the contracts to the local network:
   ```bash
   npx hardhat run scripts/deploy_all.js --network localhost
   ```
   This will deploy the tokens, DEXes, and aggregator contracts, and save the addresses to `deployed-addresses.json`.

3. Update the frontend configuration with the deployed contract addresses in `src/config.js`.

4. Start the development server:
   ```bash
   npm start
   # or
   yarn start
   ```
   The app will be available at `http://localhost:3000`.

## Testing

Run the test script to verify the DEX aggregator functionality:

```bash
npx hardhat test
# or run the test script directly
npx hardhat run scripts/test_swap.js --network localhost
```

## Project Structure

- `/contracts`: Smart contracts (Token, AMM, DexAggregator)
- `/scripts`: Deployment and test scripts
- `/src`: Frontend React application
  - `/components`: Reusable UI components
  - `/pages`: Page components
  - `/store`: Redux store configuration and slices
  - `/utils`: Utility functions and Web3 helpers

## Smart Contracts

### Token (ERC20)
- Implements the ERC20 standard
- Includes minting functionality for testing

### AMM (Automated Market Maker)
- Implements constant product AMM (x * y = k)
- Supports adding/removing liquidity and token swaps
- 0.3% trading fee

### DexAggregator
- Finds the best price across multiple DEXes
- Routes trades to the DEX with the best price
- Handles token approvals and transfers

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgements

- [Uniswap](https://uniswap.org/)
- [1inch](https://1inch.io/)
- [OpenZeppelin](https://openzeppelin.com/)
- [Hardhat](https://hardhat.org/)
