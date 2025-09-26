import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { loadProvider } from '../store/actions/providerActions'
import { loadTokens } from '../store/actions/tokenActions'
import { loadAggregator } from '../store/actions/aggregatorActions'
import Header from './Header'
import TokenSwap from './TokenSwap'
import TokenBalances from './TokenBalances'
import './App.css'

function App() {
  const dispatch = useDispatch()
  const { provider, account, isConnected, isLoading } = useSelector(state => state.provider)
  const { tokens } = useSelector(state => state.tokens)
  const { contract: aggregator } = useSelector(state => state.aggregator)

  // Load provider and tokens on mount
  useEffect(() => {
    const init = async () => {
      try {
        const provider = await dispatch(loadProvider())
        
        // Load token addresses from config or contract
        const token1Address = '0x...' // Replace with actual token address
        const token2Address = '0x...' // Replace with actual token address
        
        await dispatch(loadTokens(
          [token1Address, token2Address],
          ['TOKEN1', 'TOKEN2']
        ))
        
        // Load aggregator contract
        const networkId = await provider.request({ method: 'net_version' })
        await dispatch(loadAggregator(provider, networkId))
        
      } catch (error) {
        console.error('Initialization error:', error)
      }
    }
    
    init()
  }, [dispatch])

  // Handle account changes
  useEffect(() => {
    if (isConnected && account) {
      // Reload token balances when account changes
      dispatch(loadTokenBalances())
    }
  }, [account, isConnected, dispatch])

  if (isLoading) {
    return (
      <div className="loading">
        <p>Loading Web3, accounts, and contracts...</p>
      </div>
    )
  }

  return (
    <div className="app">
      <Header />
      
      <main>
        {!isConnected ? (
          <div className="connect-wallet">
            <h2>Please connect your wallet to use the DEX Aggregator</h2>
          </div>
        ) : (
          <>
            <TokenSwap />
            <TokenBalances />
          </>
        )}
      </main>
    </div>
  )
}

export default App
