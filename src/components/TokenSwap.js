import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Form, Button, Card, Spinner, Alert, InputGroup } from 'react-bootstrap';
import { findBestPrice, executeSwap } from '../store/actions/aggregatorActions';
import { loadTokenBalances } from '../store/actions/tokenActions';

const TokenSwap = () => {
  const dispatch = useDispatch();
  const { tokens, balances, loading: tokensLoading } = useSelector((state) => state.tokens);
  const { bestPrice, bestDex, loading: aggregatorLoading, error } = useSelector((state) => state.aggregator);
  const { account, isConnected } = useSelector((state) => state.provider);
  
  const [fromToken, setFromToken] = useState('');
  const [toToken, setToToken] = useState('');
  const [amount, setAmount] = useState('');
  const [slippage, setSlippage] = useState('0.5');
  const [isSwapping, setIsSwapping] = useState(false);
  
  // Set default tokens when available
  useEffect(() => {
    if (tokens && tokens.length > 1 && !fromToken && !toToken) {
      setFromToken(tokens[0].address);
      setToToken(tokens[1].address);
    }
  }, [tokens, fromToken, toToken]);
  
  // Update best price when amount or tokens change
  useEffect(() => {
    if (amount && !isNaN(amount) && parseFloat(amount) > 0 && fromToken && toToken) {
      findBestPriceForAmount(amount);
    }
  }, [amount, fromToken, toToken]);
  
  const findBestPriceForAmount = async (amount) => {
    if (!fromToken || !toToken || !amount) return;
    
    try {
      await dispatch(
        findBestPrice({
          tokenIn: fromToken,
          tokenOut: toToken,
          amountIn: amount
        })
      );
    } catch (error) {
      console.error('Error finding best price:', error);
    }
  };
  
  const handleSwap = async () => {
    if (!amount || !bestPrice || !account || !fromToken || !toToken) return;
    
    try {
      setIsSwapping(true);
      // Calculate minimum amount out with slippage
      const slippageAmount = parseFloat(slippage) / 100;
      const amountOutMin = Math.floor(bestPrice * (1 - slippageAmount));
      
      await dispatch(
        executeSwap({
          tokenIn: fromToken,
          tokenOut: toToken,
          amountIn: amount,
          amountOutMin: amountOutMin.toString(),
          recipient: account
        })
      );
      
      // Refresh balances after swap
      await dispatch(loadTokenBalances(account));
      
      // Refresh balances after swap
      dispatch(loadTokenBalances())
      
    } catch (error) {
      console.error('Swap error:', error)
    }
  }
  
  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
    }
  };

  const handleSlippageChange = (e) => {
    const value = e.target.value;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setSlippage(value);
    }
  };

  const handleFromTokenChange = (e) => {
    const newFromToken = e.target.value;
    // If same as toToken, switch them
    if (newFromToken === toToken) {
      setToToken(fromToken);
    }
    setFromToken(newFromToken);
  };

  const handleToTokenChange = (e) => {
    const newToToken = e.target.value;
    // If same as fromToken, switch them
    if (newToToken === fromToken) {
      setFromToken(toToken);
    }
    setToToken(newToToken);
  };

  const switchTokens = () => {
    if (!fromToken || !toToken) return;
    setFromToken(toToken);
    setToToken(fromToken);
  };

  // Format price with appropriate decimal places
  const formatPrice = (price) => {
    if (!price) return '0.0';
    const num = parseFloat(price);
    return num < 0.0001 ? num.toExponential(4) : num.toFixed(6);
  };

  // Get token by address
  const getTokenByAddress = (address) => {
    return tokens.find(t => t.address === address);
  };

  // Get token balance
  const getTokenBalance = (tokenAddress) => {
    if (!balances || !tokenAddress) return '0';
    const token = getTokenByAddress(tokenAddress);
    if (!token || !balances[tokenAddress]) return '0';
    return (parseInt(balances[tokenAddress]) / (10 ** token.decimals)).toFixed(4);
  };

  const fromTokenData = getTokenByAddress(fromToken);
  const toTokenData = getTokenByAddress(toToken);
  const fromTokenBalance = getTokenBalance(fromToken);
  const toTokenBalance = getTokenBalance(toToken);

  const isSwapDisabled = !account || !isConnected || !amount || parseFloat(amount) <= 0 || 
    !fromToken || !toToken || isSwapping || aggregatorLoading;

  return (
    <Card className="mb-4">
      <Card.Header>
        <Card.Title className="mb-0">Swap Tokens</Card.Title>
      </Card.Header>
      <Card.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        
        <Form.Group className="mb-3">
          <Form.Label>From</Form.Label>
          <InputGroup>
            <Form.Control
              type="text"
              value={amount}
              onChange={handleAmountChange}
              placeholder="0.0"
              disabled={!isConnected}
            />
            <Form.Select 
              value={fromToken} 
              onChange={handleFromTokenChange}
              disabled={!isConnected || tokensLoading}
            >
              {tokens && tokens.map((token) => (
                <option key={token.address} value={token.address}>
                  {token.symbol}
                </option>
              ))}
            </Form.Select>
          </InputGroup>
          {fromTokenData && (
            <div className="text-end text-muted small mt-1">
              Balance: {fromTokenBalance} {fromTokenData.symbol}
            </div>
          )}
        </Form.Group>

        <div className="text-center my-2">
          <Button 
            variant="outline-secondary" 
            size="sm" 
            onClick={switchTokens}
            disabled={!fromToken || !toToken}
          >
            ↓↑
          </Button>
        </div>

        <Form.Group className="mb-3">
          <Form.Label>To</Form.Label>
          <InputGroup>
            <Form.Control
              type="text"
              value={bestPrice ? formatPrice(bestPrice) : '0.0'}
              readOnly
              placeholder="0.0"
            />
            <Form.Select 
              value={toToken} 
              onChange={handleToTokenChange}
              disabled={!isConnected || tokensLoading}
            >
              {tokens && tokens.map((token) => (
                <option key={token.address} value={token.address}>
                  {token.symbol}
                </option>
              ))}
            </Form.Select>
          </InputGroup>
          {toTokenData && (
            <div className="text-end text-muted small mt-1">
              Balance: {toTokenBalance} {toTokenData.symbol}
            </div>
          )}
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Slippage Tolerance</Form.Label>
          <InputGroup className="w-50">
            <Form.Control
              type="text"
              value={slippage}
              onChange={handleSlippageChange}
              placeholder="0.5"
            />
            <InputGroup.Text>%</InputGroup.Text>
          </InputGroup>
        </Form.Group>

        {!isConnected ? (
          <Button variant="primary" className="w-100" disabled>
            Connect Wallet to Swap
          </Button>
        ) : (
          <Button 
            variant="primary" 
            className="w-100"
            onClick={handleSwap}
            disabled={isSwapDisabled}
          >
            {isSwapping || aggregatorLoading ? (
              <>
                <Spinner as="span" animation="border" size="sm" className="me-2" />
                {isSwapping ? 'Swapping...' : 'Finding best price...'}
              </>
            ) : (
              'Swap'
            )}
          </Button>
        )}

        {bestDex && bestPrice > 0 && (
          <div className="mt-3 text-center text-muted small">
            Best price on {bestDex}: {formatPrice(bestPrice)} {toTokenData?.symbol}
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default TokenSwap;
