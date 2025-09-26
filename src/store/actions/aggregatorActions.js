import {
  SET_AGGREGATOR_CONTRACT,
  SET_AGGREGATOR_LOADING,
  SET_AGGREGATOR_ERROR,
  SET_BEST_PRICE,
  SET_SWAP_STATE,
  SET_REGISTERED_DEXES,
  SWAP_STATE
} from '../constants/aggregator'

export const setAggregatorContract = (contract) => ({
  type: SET_AGGREGATOR_CONTRACT,
  payload: contract
})

export const setAggregatorLoading = (isLoading) => ({
  type: SET_AGGREGATOR_LOADING,
  payload: isLoading
})

export const setAggregatorError = (error) => ({
  type: SET_AGGREGATOR_ERROR,
  payload: error
})

export const setBestPrice = (price, dex) => ({
  type: SET_BEST_PRICE,
  payload: { price, dex }
})

export const setSwapState = (state) => ({
  type: SET_SWAP_STATE,
  payload: state
})

export const setRegisteredDexes = (dexes) => ({
  type: SET_REGISTERED_DEXES,
  payload: dexes
})

// Thunk action to initialize the aggregator
export const loadAggregator = (provider, networkId) => {
  return async (dispatch) => {
    try {
      dispatch(setAggregatorLoading(true))
      
      // Import aggregator ABI and address
      const aggregatorData = await import(`../../deployments/${networkId}/DexAggregator.json`)
      const aggregator = new provider.eth.Contract(
        aggregatorData.abi,
        aggregatorData.address
      )
      
      dispatch(setAggregatorContract(aggregator))
      
      // Load registered DEXes
      const dexes = await aggregator.methods.getActiveDexes().call()
      dispatch(setRegisteredDexes(dexes))
      
    } catch (error) {
      console.error('Error loading aggregator:', error)
      dispatch(setAggregatorError(error.message))
    } finally {
      dispatch(setAggregatorLoading(false))
    }
  }
}

// Thunk action to find the best price
export const findBestPrice = (tokenIn, tokenOut, amountIn) => {
  return async (dispatch, getState) => {
    try {
      const { aggregator } = getState()
      if (!aggregator.contract) {
        throw new Error('Aggregator contract not loaded')
      }
      
      dispatch(setAggregatorLoading(true))
      
      // Determine if it's token1 -> token2 or token2 -> token1
      const token1 = await aggregator.contract.methods.token1().call()
      const isToken1ToToken2 = tokenIn.toLowerCase() === token1.toLowerCase()
      
      // Find best price
      const [bestDex, amountOut] = await aggregator.contract.methods
        .findBestSwap(isToken1ToToken2, amountIn)
        .call()
      
      dispatch(setBestPrice(amountOut, bestDex))
      return { amountOut, bestDex }
      
    } catch (error) {
      console.error('Error finding best price:', error)
      dispatch(setAggregatorError(error.message))
      throw error
    } finally {
      dispatch(setAggregatorLoading(false))
    }
  }
}

// Thunk action to execute a swap
export const executeSwap = (tokenIn, tokenOut, amountIn, amountOutMin, recipient) => {
  return async (dispatch, getState) => {
    try {
      const { aggregator, provider } = getState()
      if (!aggregator.contract) {
        throw new Error('Aggregator contract not loaded')
      }
      
      dispatch(setSwapState({
        loading: true,
        success: false,
        error: null
      }))
      
      // Get token contract
      const tokenContract = new provider.eth.Contract(
        // ERC20 ABI
        [
          'function approve(address spender, uint256 amount) returns (bool)',
          'function allowance(address owner, address spender) view returns (uint256)'
        ],
        tokenIn
      )
      
      // Check allowance
      const accounts = await provider.eth.getAccounts()
      const allowance = await tokenContract.methods
        .allowance(accounts[0], aggregator.contract._address)
        .call()
      
      // Approve if needed
      if (allowance < amountIn) {
        await tokenContract.methods
          .approve(aggregator.contract._address, amountIn)
          .send({ from: accounts[0] })
      }
      
      // Determine swap direction
      const token1 = await aggregator.contract.methods.token1().call()
      const isToken1ToToken2 = tokenIn.toLowerCase() === token1.toLowerCase()
      
      // Execute swap
      await aggregator.contract.methods
        .swap(amountIn, amountOutMin, isToken1ToToken2, recipient || accounts[0])
        .send({ from: accounts[0] })
      
      dispatch(setSwapState({
        loading: false,
        success: true,
        error: null
      }))
      
      return true
      
    } catch (error) {
      console.error('Error executing swap:', error)
      dispatch(setSwapState({
        loading: false,
        success: false,
        error: error.message
      }))
      throw error
    }
  }
}
