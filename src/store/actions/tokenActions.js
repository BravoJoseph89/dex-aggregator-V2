import {
  SET_TOKENS,
  SET_BALANCES,
  SET_LOADING,
  SET_ERROR
} from '../constants/tokens'

export const setTokens = (tokens) => ({
  type: SET_TOKENS,
  payload: tokens
})

export const setBalances = (balances) => ({
  type: SET_BALANCES,
  payload: balances
})

export const setLoading = (isLoading) => ({
  type: SET_LOADING,
  payload: isLoading
})

export const setError = (error) => ({
  type: SET_ERROR,
  payload: error
})

// Thunk action to load token data
export const loadTokens = (tokenAddresses, tokenSymbols) => {
  return async (dispatch, getState) => {
    try {
      dispatch(setLoading(true))
      const { provider } = getState()
      
      if (!provider.connection) {
        throw new Error('Provider not connected')
      }
      
      // Load token contracts
      const tokenABI = [
        'function balanceOf(address owner) view returns (uint256)',
        'function decimals() view returns (uint8)',
        'function symbol() view returns (string)',
        'function name() view returns (string)'
      ]
      
      const tokens = {}
      const balances = {}
      const account = provider.account
      
      for (let i = 0; i < tokenAddresses.length; i++) {
        const address = tokenAddresses[i]
        const symbol = tokenSymbols[i] || `TOKEN${i}`
        
        const tokenContract = new provider.eth.Contract(tokenABI, address)
        
        // Get token info
        const [decimals, balance] = await Promise.all([
          tokenContract.methods.decimals().call(),
          tokenContract.methods.balanceOf(account).call()
        ])
        
        tokens[symbol] = {
          address,
          decimals: parseInt(decimals),
          contract: tokenContract
        }
        
        balances[symbol] = balance
      }
      
      dispatch(setTokens(tokens))
      dispatch(setBalances(balances))
      
      return tokens
      
    } catch (error) {
      console.error('Error loading tokens:', error)
      dispatch(setError(error.message))
      throw error
    } finally {
      dispatch(setLoading(false))
    }
  }
}

// Thunk action to load token balances
export const loadTokenBalances = () => {
  return async (dispatch, getState) => {
    try {
      const { provider, tokens } = getState()
      
      if (!provider.connection || !provider.account) {
        return
      }
      
      const balances = {}
      const account = provider.account
      
      for (const [symbol, token] of Object.entries(tokens)) {
        try {
          const balance = await token.contract.methods.balanceOf(account).call()
          balances[symbol] = balance
        } catch (error) {
          console.error(`Error loading balance for ${symbol}:`, error)
          balances[symbol] = '0'
        }
      }
      
      dispatch(setBalances(balances))
      
    } catch (error) {
      console.error('Error loading token balances:', error)
      dispatch(setError(error.message))
    }
  }
}
