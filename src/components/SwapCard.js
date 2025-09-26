import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Spinner, Alert, Modal, Dropdown } from 'react-bootstrap';
import { FaExchangeAlt, FaInfoCircle, FaArrowDown } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setFromToken, 
  setToToken, 
  setFromAmount, 
  setToAmount, 
  setSlippage, 
  switchTokens,
  findBestPrice,
  executeSwap,
} from '../store/swapSlice';
import useDexAggregator from '../hooks/useDexAggregator';
import { formatEther } from '../utils/web3';

const SwapCard = ({ isAggregator = false }) => {
  const dispatch = useDispatch();
  const { account } = useSelector((state) => state.wallet);
  const { fromToken, toToken, fromAmount, toAmount, slippage, loading, error, bestDex, priceImpact } = useSelector((state) => state.swap);
  const { tokens } = useSelector((state) => state.tokens);
  const { getTokenSymbol, getTokenBalance, getTokenAllowance, approveToken, swap } = useDexAggregator();
  
  const [showSettings, setShowSettings] = useState(false);
  const [customSlippage, setCustomSlippage] = useState(slippage);
  const [approving, setApproving] = useState(false);
  const [swapping, setSwapping] = useState(false);
  
  // Update local slippage when Redux state changes
  useEffect(() => {
    setCustomSlippage(slippage);
  }, [slippage]);
  
  // Handle from amount change
  const handleFromAmountChange = (e) => {
    const value = e.target.value;
    // Allow only numbers and a single decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      dispatch(setFromAmount(value));
    }
  };
  
  // Handle token selection
  const handleTokenSelect = (tokenType, isFrom) => {
    if (isFrom) {
      // If selecting the same token as the destination, switch them
      if (tokenType === toToken) {
        dispatch(switchTokens());
      } else {
        dispatch(setFromToken(tokenType));
      }
    } else {
      // If selecting the same token as the source, switch them
      if (tokenType === fromToken) {
        dispatch(switchTokens());
      } else {
        dispatch(setToToken(tokenType));
      }
    }
  };
  
  // Handle max button click
  const handleMaxClick = () => {
    const balance = parseFloat(getTokenBalance(fromToken));
    if (balance > 0) {
      // Leave a small amount for gas
      const maxAmount = Math.max(0, balance * 0.999).toString();
      dispatch(setFromAmount(maxAmount));
    }
  };
  
  // Handle slippage change
  const handleSlippageChange = (e) => {
    const value = e.target.value;
    // Allow only numbers and a single decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setCustomSlippage(value);
    }
  };
  
  // Save slippage settings
  const saveSlippage = () => {
    const slippageValue = parseFloat(customSlippage);
    if (!isNaN(slippageValue) && slippageValue >= 0.1 && slippageValue <= 50) {
      dispatch(setSlippage(customSlippage));
      setShowSettings(false);
    }
  };
  
  // Check if approval is needed
  const needsApproval = () => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) return false;
    
    const allowance = parseFloat(getTokenAllowance(fromToken));
    const amount = parseFloat(fromAmount);
    
    return allowance < amount;
  };
  
  // Handle approve
  const handleApprove = async () => {
    try {
      setApproving(true);
      await approveToken(fromToken, fromAmount);
    } catch (error) {
      console.error('Approval failed:', error);
    } finally {
      setApproving(false);
    }
  };
  
  // Handle swap
  const handleSwap = async () => {
    if (!account) return;
    
    try {
      setSwapping(true);
      await swap();
    } catch (error) {
      console.error('Swap failed:', error);
    } finally {
      setSwapping(false);
    }
  };
  
  // Format balance for display
  const formatBalance = (balance) => {
    if (!balance) return '0';
    const num = parseFloat(balance);
    if (isNaN(num)) return '0';
    return num < 0.0001 ? num.toExponential(2) : num.toFixed(4);
  };
  
  // Get button text based on state
  const getButtonText = () => {
    if (!account) return 'Connect Wallet';
    if (!fromAmount || parseFloat(fromAmount) <= 0) return 'Enter an amount';
    if (needsApproval()) return 'Approve Token';
    if (swapping) return 'Swapping...';
    return 'Swap';
  };
  
  // Check if swap button is disabled
  const isSwapDisabled = () => {
    if (!account) return false;
    if (parseFloat(fromAmount) <= 0) return true;
    if (swapping || approving) return true;
    return false;
  };
  
  return (
    <Card className="shadow-sm">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <Card.Title className="mb-0">
            {isAggregator ? 'DEX Aggregator' : 'Swap Tokens'}
          </Card.Title>
          <Button 
            variant="link" 
            size="sm" 
            className="p-0"
            onClick={() => setShowSettings(true)}
          >
            <FaInfoCircle /> Settings
          </Button>
        </div>
        
        {/* From Token */}
        <Form.Group className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <Form.Label className="text-muted small mb-0">From</Form.Label>
            <div className="small">
              Balance: {formatBalance(getTokenBalance(fromToken))}
              {parseFloat(getTokenBalance(fromToken)) > 0 && (
                <Button 
                  variant="link" 
                  size="sm" 
                  className="p-0 ms-1"
                  onClick={handleMaxClick}
                >
                  Max
                </Button>
              )}
            </div>
          </div>
          <div className="d-flex align-items-center border rounded">
            <Form.Control
              type="text"
              placeholder="0.0"
              value={fromAmount}
              onChange={handleFromAmountChange}
              className="border-0 py-3"
            />
            <div className="px-3">
              <TokenSelect 
                tokenType={fromToken}
                onSelect={(token) => handleTokenSelect(token, true)}
              />
            </div>
          </div>
        </Form.Group>
        
        {/* Switch Tokens Button */}
        <div className="d-flex justify-content-center my-2">
          <Button 
            variant="outline-secondary" 
            size="sm" 
            className="rounded-circle p-1"
            onClick={() => dispatch(switchTokens())}
          >
            <FaExchangeAlt />
          </Button>
        </div>
        
        {/* To Token */}
        <Form.Group className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <Form.Label className="text-muted small mb-0">To</Form.Label>
            <div className="small">
              Balance: {formatBalance(getTokenBalance(toToken))}
            </div>
          </div>
          <div className="d-flex align-items-center border rounded">
            <Form.Control
              type="text"
              placeholder="0.0"
              value={toAmount || '0'}
              readOnly
              className="border-0 py-3 bg-light"
            />
            <div className="px-3">
              <TokenSelect 
                tokenType={toToken}
                onSelect={(token) => handleTokenSelect(token, false)}
              />
            </div>
          </div>
        </Form.Group>
        
        {/* Price Info */}
        {fromAmount && toAmount && parseFloat(fromAmount) > 0 && parseFloat(toAmount) > 0 && (
          <div className="mb-3 p-2 bg-light rounded small">
            <div className="d-flex justify-content-between">
              <span className="text-muted">Price:</span>
              <span>
                1 {getTokenSymbol(fromToken)} = {formatBalance(parseFloat(toAmount) / parseFloat(fromAmount))} {getTokenSymbol(toToken)}
              </span>
            </div>
            {isAggregator && bestDex && (
              <div className="d-flex justify-content-between mt-1">
                <span className="text-muted">Best Price on:</span>
                <span className="text-success fw-bold">{bestDex}</span>
              </div>
            )}
            {priceImpact && parseFloat(priceImpact) > 0 && (
              <div className="d-flex justify-content-between mt-1">
                <span className="text-muted">Price Impact:</span>
                <span className={parseFloat(priceImpact) > 1 ? 'text-warning' : ''}>
                  {priceImpact}%
                </span>
              </div>
            )}
          </div>
        )}
        
        {/* Action Button */}
        {!account ? (
          <Button 
            variant="primary" 
            size="lg" 
            className="w-100 py-3"
            onClick={() => window.ethereum ? window.ethereum.request({ method: 'eth_requestAccounts' }) : window.open('https://metamask.io/')
          }>
            Connect Wallet
          </Button>
        ) : needsApproval() ? (
          <Button 
            variant="primary" 
            size="lg" 
            className="w-100 py-3"
            onClick={handleApprove}
            disabled={approving}
          >
            {approving ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                  aria-hidden="true"
                  className="me-2"
                />
                Approving...
              </>
            ) : (
              `Approve ${getTokenSymbol(fromToken)}`
            )}
          </Button>
        ) : (
          <Button 
            variant="primary" 
            size="lg" 
            className="w-100 py-3"
            onClick={handleSwap}
            disabled={isSwapDisabled()}
          >
            {swapping ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                  aria-hidden="true"
                  className="me-2"
                />
                Swapping...
              </>
            ) : (
              'Swap'
            )}
          </Button>
        )}
        
        {/* Error Message */}
        {error && (
          <Alert variant="danger" className="mt-3 small">
            {error}
          </Alert>
        )}
      </Card.Body>
      
      {/* Settings Modal */}
      <Modal show={showSettings} onHide={() => setShowSettings(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Transaction Settings</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>Slippage Tolerance</Form.Label>
            <div className="d-flex gap-2 mb-2">
              <Button 
                variant={slippage === '0.5' ? 'primary' : 'outline-secondary'} 
                size="sm"
                onClick={() => setCustomSlippage('0.5')}
              >
                0.5%
              </Button>
              <Button 
                variant={slippage === '1' ? 'primary' : 'outline-secondary'} 
                size="sm"
                onClick={() => setCustomSlippage('1')}
              >
                1.0%
              </Button>
              <Button 
                variant={slippage === '3' ? 'primary' : 'outline-secondary'} 
                size="sm"
                onClick={() => setCustomSlippage('3')}
              >
                3.0%
              </Button>
            </div>
            <div className="input-group">
              <Form.Control
                type="text"
                value={customSlippage}
                onChange={handleSlippageChange}
                className="text-end"
              />
              <span className="input-group-text">%</span>
            </div>
            <Form.Text className="text-muted">
              Your transaction will revert if the price changes by more than this percentage.
            </Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowSettings(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={saveSlippage}>
            Save Settings
          </Button>
        </Modal.Footer>
      </Modal>
    </Card>
  );
};

// Token Select Dropdown Component
const TokenSelect = ({ tokenType, onSelect }) => {
  const tokenSymbol = tokenType === 'token1' ? 'USDC' : 'DAI';
  
  return (
    <Dropdown>
      <Dropdown.Toggle 
        variant="outline-secondary" 
        size="sm"
        className="d-flex align-items-center"
      >
        <div className="d-flex align-items-center">
          <div className="me-2">{tokenSymbol}</div>
          <FaArrowDown size={12} />
        </div>
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <Dropdown.Item 
          active={tokenType === 'token1'}
          onClick={() => onSelect('token1')}
        >
          USDC
        </Dropdown.Item>
        <Dropdown.Item 
          active={tokenType === 'token2'}
          onClick={() => onSelect('token2')}
        >
          DAI
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default SwapCard;
