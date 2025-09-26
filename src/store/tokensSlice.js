import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ethers } from 'ethers';
import config from '../config';

const initialState = {
  tokens: {
    token1: {
      balance: '0',
      allowance: '0',
      loading: false,
      error: null,
    },
    token2: {
      balance: '0',
      allowance: '0',
      loading: false,
      error: null,
    },
  },
  loading: false,
  error: null,
};

export const fetchTokenBalances = createAsyncThunk(
  'tokens/fetchBalances',
  async ({ account, provider }, { rejectWithValue }) => {
    try {
      const token1Contract = new ethers.Contract(
        config.contracts.token1.address,
        ['function balanceOf(address) view returns (uint256)'],
        provider
      );
      
      const token2Contract = new ethers.Contract(
        config.contracts.token2.address,
        ['function balanceOf(address) view returns (uint256)'],
        provider
      );
      
      const [balance1, balance2] = await Promise.all([
        token1Contract.balanceOf(account),
        token2Contract.balanceOf(account),
      ]);
      
      return {
        token1: ethers.utils.formatEther(balance1),
        token2: ethers.utils.formatEther(balance2),
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTokenAllowances = createAsyncThunk(
  'tokens/fetchAllowances',
  async ({ account, provider, spender }, { rejectWithValue }) => {
    try {
      const token1Contract = new ethers.Contract(
        config.contracts.token1.address,
        ['function allowance(address, address) view returns (uint256)'],
        provider
      );
      
      const token2Contract = new ethers.Contract(
        config.contracts.token2.address,
        ['function allowance(address, address) view returns (uint256)'],
        provider
      );
      
      const [allowance1, allowance2] = await Promise.all([
        token1Contract.allowance(account, spender),
        token2Contract.allowance(account, spender),
      ]);
      
      return {
        token1: ethers.utils.formatEther(allowance1),
        token2: ethers.utils.formatEther(allowance2),
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const tokensSlice = createSlice({
  name: 'tokens',
  initialState,
  reducers: {
    resetTokens: () => initialState,
    setTokenBalance: (state, action) => {
      const { token, balance } = action.payload;
      if (state.tokens[token]) {
        state.tokens[token].balance = balance;
      }
    },
    setTokenAllowance: (state, action) => {
      const { token, allowance } = action.payload;
      if (state.tokens[token]) {
        state.tokens[token].allowance = allowance;
      }
    },
  },
  extraReducers: (builder) => {
    // fetchTokenBalances
    builder.addCase(fetchTokenBalances.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchTokenBalances.fulfilled, (state, action) => {
      const { token1, token2 } = action.payload;
      state.tokens.token1.balance = token1;
      state.tokens.token2.balance = token2;
      state.loading = false;
    });
    builder.addCase(fetchTokenBalances.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
    });
    
    // fetchTokenAllowances
    builder.addCase(fetchTokenAllowances.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchTokenAllowances.fulfilled, (state, action) => {
      const { token1, token2 } = action.payload;
      state.tokens.token1.allowance = token1;
      state.tokens.token2.allowance = token2;
      state.loading = false;
    });
    builder.addCase(fetchTokenAllowances.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
    });
  },
});

export const { resetTokens, setTokenBalance, setTokenAllowance } = tokensSlice.actions;

export default tokensSlice.reducer;
