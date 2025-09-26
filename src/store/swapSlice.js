import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ethers } from 'ethers';
import config from '../config';

const initialState = {
  fromToken: 'token1',
  toToken: 'token2',
  fromAmount: '',
  toAmount: '',
  slippage: '0.5', // 0.5% default slippage
  loading: false,
  error: null,
  txHash: null,
  bestDex: null,
  priceImpact: '0',
  exchangeRate: '0',
};

export const findBestPrice = createAsyncThunk(
  'swap/findBestPrice',
  async ({ fromToken, toToken, amount }, { rejectWithValue }) => {
    try {
      if (!amount || amount === '0' || isNaN(amount)) {
        return {
          bestDex: null,
          toAmount: '0',
          exchangeRate: '0',
          priceImpact: '0',
        };
      }

      // In a real app, we would query multiple DEXes here
      // For this example, we'll simulate getting prices from two DEXes
      const amountInWei = ethers.utils.parseEther(amount);
      
      // Mock data - in a real app, this would be actual contract calls
      const dex1Price = 0.99; // 1 USDC = 0.99 DAI on DEX 1
      const dex2Price = 1.01; // 1 USDC = 1.01 DAI on DEX 2
      
      // Determine which DEX has the better price
      const isToken1ToToken2 = fromToken === 'token1' && toToken === 'token2';
      let bestDex, toAmount, exchangeRate, priceImpact;
      
      if (isToken1ToToken2) {
        // USDC to DAI
        bestDex = dex1Price > dex2Price ? 'DEX 1' : 'DEX 2';
        const rate = bestDex === 'DEX 1' ? dex1Price : dex2Price;
        toAmount = (parseFloat(amount) * rate).toString();
        exchangeRate = rate.toString();
        priceImpact = '0.1'; // Simulated price impact
      } else {
        // DAI to USDC
        bestDex = (1/dex1Price) > (1/dex2Price) ? 'DEX 1' : 'DEX 2';
        const rate = bestDex === 'DEX 1' ? (1/dex1Price) : (1/dex2Price);
        toAmount = (parseFloat(amount) * rate).toString();
        exchangeRate = rate.toString();
        priceImpact = '0.1'; // Simulated price impact
      }
      
      return {
        bestDex,
        toAmount,
        exchangeRate,
        priceImpact,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const executeSwap = createAsyncThunk(
  'swap/execute',
  async ({ fromToken, toToken, fromAmount, toAmountMin, signer }, { rejectWithValue }) => {
    try {
      const aggregatorAddress = config.contracts.aggregator.address;
      const aggregator = new ethers.Contract(
        aggregatorAddress,
        [
          'function swap(uint256 amountIn, uint256 amountOutMin, bool isToken1ToToken2, address to) external returns (uint256)',
        ],
        signer
      );
      
      const isToken1ToToken2 = fromToken === 'token1' && toToken === 'token2';
      const amountInWei = ethers.utils.parseEther(fromAmount);
      const amountOutMinWei = ethers.utils.parseEther(toAmountMin);
      
      const tx = await aggregator.swap(
        amountInWei,
        amountOutMinWei,
        isToken1ToToken2,
        await signer.getAddress()
      );
      
      const receipt = await tx.wait();
      
      return {
        txHash: receipt.transactionHash,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const swapSlice = createSlice({
  name: 'swap',
  initialState,
  reducers: {
    setFromToken: (state, action) => {
      state.fromToken = action.payload;
      // Reset amounts when changing tokens
      state.fromAmount = '';
      state.toAmount = '';
    },
    setToToken: (state, action) => {
      state.toToken = action.payload;
      // Reset amounts when changing tokens
      state.fromAmount = '';
      state.toAmount = '';
    },
    setFromAmount: (state, action) => {
      state.fromAmount = action.payload;
    },
    setToAmount: (state, action) => {
      state.toAmount = action.payload;
    },
    setSlippage: (state, action) => {
      state.slippage = action.payload;
    },
    resetSwap: () => initialState,
    switchTokens: (state) => {
      const temp = state.fromToken;
      state.fromToken = state.toToken;
      state.toToken = temp;
      // Keep the amounts as they are, they'll be recalculated
    },
  },
  extraReducers: (builder) => {
    // findBestPrice
    builder.addCase(findBestPrice.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(findBestPrice.fulfilled, (state, action) => {
      const { bestDex, toAmount, exchangeRate, priceImpact } = action.payload;
      state.bestDex = bestDex;
      state.toAmount = toAmount;
      state.exchangeRate = exchangeRate;
      state.priceImpact = priceImpact;
      state.loading = false;
    });
    builder.addCase(findBestPrice.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
    });
    
    // executeSwap
    builder.addCase(executeSwap.pending, (state) => {
      state.loading = true;
      state.error = null;
      state.txHash = null;
    });
    builder.addCase(executeSwap.fulfilled, (state, action) => {
      state.loading = false;
      state.txHash = action.payload.txHash;
      // Reset form after successful swap
      state.fromAmount = '';
      state.toAmount = '';
    });
    builder.addCase(executeSwap.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
    });
  },
});

export const {
  setFromToken,
  setToToken,
  setFromAmount,
  setToAmount,
  setSlippage,
  resetSwap,
  switchTokens,
} = swapSlice.actions;

export default swapSlice.reducer;
