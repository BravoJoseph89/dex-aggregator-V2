const config = {
  // Network configuration
  networkId: parseInt(process.env.REACT_APP_NETWORK_ID, 10) || 1337,
  networkName: process.env.REACT_APP_NETWORK_NAME || "Localhost 8545",
  chainId: parseInt(process.env.REACT_APP_CHAIN_ID, 10) || 1337,
  
  // Contract addresses
  contracts: {
    // Token 1 (e.g., USDC)
    token1: {
      address: "0xa82fF9aFd8f496c3d6ac40E2a0F282E47488CFc9",
      name: "Token1",
      symbol: "TKN1",
      decimals: 18,
    },
    // Token 2 (e.g., DAI)
    token2: {
      address: "0x1613beB3B2C4f22Ee086B2b38C1476A3cE7f78E8",
      name: "Token2",
      symbol: "TKN2",
      decimals: 18,
    },
    // DEX 1 (First AMM)
    dex1: {
      address: "0x851356ae760d987E095750cCeb3bC6014560891C",
      name: "DEX 1",
    },
    // DEX 2 (Second AMM)
    dex2: {
      address: "0xf5059a5D33d5853360D16C683c16e67980206f36",
      name: "DEX 2",
    },
    // DEX Aggregator
    aggregator: {
      address: "0x95401dc811bb5740090279Ba06cfA8fcF6113778",
      name: "DEX Aggregator"
    },
  },
  
  rpc: {
    http: process.env.REACT_APP_RPC_URL_HTTP || "http://127.0.0.1:8545",
    ws: process.env.REACT_APP_RPC_URL_WS || "ws://127.0.0.1:8545",
  },
  
  isDevelopment: process.env.NODE_ENV === 'development' || process.env.REACT_APP_DEBUG === 'true',
};

export default config;
