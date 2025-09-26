import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  account: null,
  balance: {
    token1: '0',
    token2: '0',
    eth: '0',
  },
  chainId: null,
  isConnected: false,
  isConnecting: false,
  error: null,
};

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    connectWalletStart: (state) => {
      state.isConnecting = true;
      state.error = null;
    },
    connectWalletSuccess: (state, action) => {
      const { account, chainId } = action.payload;
      state.account = account;
      state.chainId = chainId;
      state.isConnected = true;
      state.isConnecting = false;
      state.error = null;
    },
    connectWalletFailure: (state, action) => {
      state.isConnecting = false;
      state.error = action.payload;
    },
    disconnectWallet: (state) => {
      return { ...initialState };
    },
    updateBalance: (state, action) => {
      const { token1, token2, eth } = action.payload;
      if (token1 !== undefined) state.balance.token1 = token1;
      if (token2 !== undefined) state.balance.token2 = token2;
      if (eth !== undefined) state.balance.eth = eth;
    },
    updateChainId: (state, action) => {
      state.chainId = action.payload;
    },
    updateAccount: (state, action) => {
      state.account = action.payload;
    },
  },
});

export const {
  connectWalletStart,
  connectWalletSuccess,
  connectWalletFailure,
  disconnectWallet,
  updateBalance,
  updateChainId,
  updateAccount,
} = walletSlice.actions;

export default walletSlice.reducer;
