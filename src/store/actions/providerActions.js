import {
  SET_PROVIDER,
  SET_NETWORK,
  SET_ACCOUNT,
  SET_CONNECTED,
  SET_LOADING
} from '../constants/provider'

export const setProvider = (provider) => ({
  type: SET_PROVIDER,
  payload: provider
})

export const setNetwork = (chainId) => ({
  type: SET_NETWORK,
  payload: chainId
})

export const setAccount = (account) => ({
  type: SET_ACCOUNT,
  payload: account
})

export const setConnected = (isConnected) => ({
  type: SET_CONNECTED,
  payload: isConnected
})

export const setLoading = (isLoading) => ({
  type: SET_LOADING,
  payload: isLoading
})

// Thunk action to initialize Web3 provider
export const loadProvider = () => {
  return async (dispatch) => {
    try {
      console.log('Initializing Web3 provider...')
      dispatch(setLoading(true))
      
      // Check if Web3 is injected
      if (window.ethereum) {
        console.log('Web3 provider detected:', window.ethereum)
        const provider = window.ethereum
        
        try {
          // Request account access
          console.log('Requesting accounts...')
          const accounts = await provider.request({ method: 'eth_requestAccounts' })
          console.log('Accounts received:', accounts)
          
          const chainId = await provider.request({ method: 'eth_chainId' })
          console.log('Chain ID:', chainId)
          
          // Create a safe provider object with only serializable values
          const safeProvider = {
            isMetaMask: provider.isMetaMask,
            isConnected: await provider.isConnected(),
            chainId: chainId,
            // Store the provider's request method for future use
            request: (args) => provider.request(args)
          }
          
          // Set up event listeners with error handling
          const handleAccountsChanged = (accounts) => {
            console.log('Accounts changed:', accounts)
            dispatch(setAccount(accounts[0] || null))
            dispatch(setConnected(!!accounts[0]))
          }
          
          const handleChainChanged = (newChainId) => {
            console.log('Chain changed:', newChainId)
            window.location.reload()
          }
          
          provider.on('accountsChanged', handleAccountsChanged)
          provider.on('chainChanged', handleChainChanged)
          
          // Initialize provider state
          console.log('Dispatching provider state...')
          dispatch(setProvider(safeProvider))
          dispatch(setNetwork(chainId))
          dispatch(setAccount(accounts[0] || null))
          dispatch(setConnected(!!accounts[0]))
          
          // Store cleanup function
          return () => {
            console.log('Cleaning up provider listeners...')
            provider.removeListener('accountsChanged', handleAccountsChanged)
            provider.removeListener('chainChanged', handleChainChanged)
          }
          
        } catch (error) {
          console.error('Error during provider initialization:', error)
          dispatch(setConnected(false))
          throw error // Re-throw to be caught by the outer catch
        }
        return provider
      } else {
        throw new Error('No Ethereum provider detected')
      }
    } catch (error) {
      console.error('Error initializing provider:', error)
      throw error
    } finally {
      dispatch(setLoading(false))
    }
  }
}
