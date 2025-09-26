import { useEffect, useState } from 'react';
import { ethers } from 'ethers';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTokenBalances, fetchTokenAllowances } from '../store/tokensSlice';
import { findBestPrice, executeSwap } from '../store/swapSlice';
import config from '../config';
import { getProvider, getSigner, parseEther } from '../utils/web3';

const useDexAggregator = () => {
  const dispatch = useDispatch();
  const { account } = useSelector((state) => state.wallet);
  const { fromToken, toToken, fromAmount, slippage } = useSelector((state) => state.swap);
  const { tokens } = useSelector((state) => state.tokens);
  
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  
  // Initialize provider and signer
  useEffect(() => {
    const init = async () => {
      try {
        const provider = getProvider();
        const signer = getSigner(provider);
        
        setProvider(provider);
        setSigner(signer);
        
        // Initialize contract instance
        const aggregatorContract = new ethers.Contract(
          config.contracts.aggregator.address,
          [
            'function swap(uint256 amountIn, uint256 amountOutMin, bool isToken1ToToken2, address to) external returns (uint256)',
            'function findBestSwap(bool isToken1ToToken2, uint256 amountIn) external view returns (address bestDex, uint256 bestAmountOut)',
          ],
          signer
        );
        
        setContract(aggregatorContract);
      } catch (error) {
        console.error('Error initializing DEX Aggregator:', error);
      }
    };
    
    init();
  }, []);
  
  // Fetch token balances when account changes
  useEffect(() => {
    if (account && provider) {
      dispatch(fetchTokenBalances({ account, provider }));
    }
  }, [account, provider, dispatch]);
  
  // Fetch token allowances when account or contract changes
  useEffect(() => {
    if (account && provider && config.contracts.aggregator.address) {
      dispatch(fetchTokenAllowances({ 
        account, 
        provider, 
        spender: config.contracts.aggregator.address 
      }));
    }
  }, [account, provider, dispatch]);
  
  // Find best price when input changes
  useEffect(() => {
    if (fromAmount && fromToken && toToken) {
      dispatch(findBestPrice({ 
        fromToken, 
        toToken, 
        amount: fromAmount 
      }));
    }
  }, [fromAmount, fromToken, toToken, dispatch]);
  
  // Get token address by type
  const getTokenAddress = (tokenType) => {
    return tokenType === 'token1' 
      ? config.contracts.token1.address 
      : config.contracts.token2.address;
  };
  
  // Get token symbol by type
  const getTokenSymbol = (tokenType) => {
    return tokenType === 'token1' 
      ? config.contracts.token1.name 
      : config.contracts.token2.name;
  };
  
  // Get token decimals by type
  const getTokenDecimals = (tokenType) => {
    return tokenType === 'token1' 
      ? config.contracts.token1.decimals 
      : config.contracts.token2.decimals;
  };
  
  // Get token balance by type
  const getTokenBalance = (tokenType) => {
    return tokens[tokenType]?.balance || '0';
  };
  
  // Get token allowance by type
  const getTokenAllowance = (tokenType) => {
    return tokens[tokenType]?.allowance || '0';
  };
  
  // Approve token spending
  const approveToken = async (tokenType, amount) => {
    try {
      const tokenAddress = getTokenAddress(tokenType);
      const tokenContract = new ethers.Contract(
        tokenAddress,
        ['function approve(address spender, uint256 amount) external returns (bool)'],
        signer
      );
      
      const tx = await tokenContract.approve(
        config.contracts.aggregator.address,
        amount === 'max' ? ethers.constants.MaxUint256 : parseEther(amount)
      );
      
      await tx.wait();
      
      // Refresh allowances after approval
      dispatch(fetchTokenAllowances({ 
        account, 
        provider, 
        spender: config.contracts.aggregator.address 
      }));
      
      return true;
    } catch (error) {
      console.error(`Error approving ${tokenType}:`, error);
      throw error;
    }
  };
  
  // Execute a swap
  const swap = async () => {
    if (!fromAmount || !toToken || !fromToken || !signer) {
      throw new Error('Missing required parameters for swap');
    }
    
    // Calculate minimum amount out with slippage
    const amountOutMin = parseFloat(fromAmount) * (1 - (parseFloat(slippage) / 100));
    
    return dispatch(executeSwap({
      fromToken,
      toToken,
      fromAmount,
      toAmountMin: amountOutMin.toString(),
      signer,
    }));
  };
  
  return {
    provider,
    signer,
    contract,
    getTokenAddress,
    getTokenSymbol,
    getTokenDecimals,
    getTokenBalance,
    getTokenAllowance,
    approveToken,
    swap,
  };
};

export default useDexAggregator;
