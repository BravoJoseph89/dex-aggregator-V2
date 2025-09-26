import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Alert, Spinner, Table, Badge, Button } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaExchangeAlt, FaCheck, FaTimes } from 'react-icons/fa';

// Components
import SwapCard from '../components/SwapCard';

// Store
import { fetchTokenBalances, fetchTokenAllowances } from '../store/tokensSlice';
import { setFromToken, setToToken, findBestPrice } from '../store/swapSlice';

// Utils
import config from '../config';
import { formatEther } from '../utils/web3';

const Aggregator = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { account } = useSelector((state) => state.wallet);
  const { loading, error } = useSelector((state) => state.tokens);
  const { fromAmount, toAmount, bestDex, priceImpact, exchangeRate } = useSelector((state) => state.swap);
  
  const [dex1Price, setDex1Price] = useState('0');
  const [dex2Price, setDex2Price] = useState('0');
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [priceError, setPriceError] = useState(null);

  // Set token pair for the aggregator
  useEffect(() => {
    dispatch(setFromToken('token1'));
    dispatch(setToToken('token2'));
    
    // Fetch token balances and allowances when account changes
    if (account) {
      const provider = new window.ethers.providers.Web3Provider(window.ethereum);
      dispatch(fetchTokenBalances({ account, provider }));
      dispatch(fetchTokenAllowances({ 
        account, 
        provider, 
        spender: config.contracts.aggregator.address 
      }));
    }
  }, [account, dispatch]);

  // Fetch prices from both DEXes when input changes
  useEffect(() => {
    const fetchPrices = async () => {
      if (!fromAmount || parseFloat(fromAmount) <= 0) {
        setDex1Price('0');
        setDex2Price('0');
        setPriceError(null);
        return;
      }

      setLoadingPrices(true);
      setPriceError(null);

      try {
        // In a real app, these would be actual contract calls to each DEX
        // For this example, we'll simulate different prices
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Mock prices (in a real app, these would come from contract calls)
        const amount = parseFloat(fromAmount);
        const dex1Rate = 0.99; // 1 USDC = 0.99 DAI on DEX 1
        const dex2Rate = 1.01; // 1 USDC = 1.01 DAI on DEX 2
        
        setDex1Price((amount * dex1Rate).toFixed(6));
        setDex2Price((amount * dex2Rate).toFixed(6));
        
        // Find the best price
        dispatch(findBestPrice({ 
          fromToken: 'token1', 
          toToken: 'token2', 
          amount: fromAmount 
        }));
        
      } catch (error) {
        console.error('Error fetching prices:', error);
        setPriceError('Failed to fetch prices. Please try again.');
      } finally {
        setLoadingPrices(false);
      }
    };

    fetchPrices();
  }, [fromAmount, dispatch]);

  if (!account) {
    return (
      <Container className="py-5">
        <Alert variant="warning">
          Please connect your wallet to use the DEX Aggregator.
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={10} xl={8}>
          <div className="d-flex align-items-center mb-4">
            <Button 
              variant="link" 
              className="p-0 me-3"
              onClick={() => navigate(-1)}
            >
              <FaArrowLeft size={20} />
            </Button>
            <h2 className="mb-0">DEX Aggregator</h2>
            <div className="ms-auto d-flex align-items-center">
              <FaExchangeAlt className="text-muted me-2" />
              <span className="small text-muted">USDC/DAI</span>
            </div>
          </div>
          
          <Row>
            <Col lg={6} className="mb-4 mb-lg-0">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <h5 className="mb-4">Swap Tokens</h5>
                  {loading ? (
                    <div className="text-center py-5">
                      <Spinner animation="border" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </Spinner>
                      <p className="mt-2 mb-0">Loading token data...</p>
                    </div>
                  ) : error ? (
                    <Alert variant="danger">
                      <p className="mb-0">Error loading token data: {error}</p>
                    </Alert>
                  ) : (
                    <SwapCard isAggregator={true} />
                  )}
                </Card.Body>
              </Card>
            </Col>
            
            <Col lg={6}>
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <h5 className="mb-4">Price Comparison</h5>
                  
                  {loadingPrices ? (
                    <div className="text-center py-5">
                      <Spinner animation="border" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </Spinner>
                      <p className="mt-2 mb-0">Fetching best prices...</p>
                    </div>
                  ) : priceError ? (
                    <Alert variant="warning">{priceError}</Alert>
                  ) : (
                    <>
                      <Table hover className="mb-4">
                        <thead>
                          <tr>
                            <th>DEX</th>
                            <th className="text-end">Price</th>
                            <th className="text-end">You Receive</th>
                            <th className="text-center">Best</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className={bestDex === 'DEX 1' ? 'table-success' : ''}>
                            <td>DEX 1</td>
                            <td className="text-end">1 USDC = 0.99 DAI</td>
                            <td className="text-end">{dex1Price} DAI</td>
                            <td className="text-center">
                              {bestDex === 'DEX 1' ? (
                                <Badge bg="success">
                                  <FaCheck /> Best
                                </Badge>
                              ) : (
                                <FaTimes className="text-muted" />
                              )}
                            </td>
                          </tr>
                          <tr className={bestDex === 'DEX 2' ? 'table-success' : ''}>
                            <td>DEX 2</td>
                            <td className="text-end">1 USDC = 1.01 DAI</td>
                            <td className="text-end">{dex2Price} DAI</td>
                            <td className="text-center">
                              {bestDex === 'DEX 2' ? (
                                <Badge bg="success">
                                  <FaCheck /> Best
                                </Badge>
                              ) : (
                                <FaTimes className="text-muted" />
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </Table>
                      
                      {fromAmount && parseFloat(fromAmount) > 0 && (
                        <div className="bg-light p-3 rounded small">
                          <div className="d-flex justify-content-between mb-2">
                            <span className="text-muted">Best Price:</span>
                            <strong>{bestDex || 'N/A'}</strong>
                          </div>
                          <div className="d-flex justify-content-between mb-2">
                            <span className="text-muted">Exchange Rate:</span>
                            <span>1 USDC = {exchangeRate} DAI</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span className="text-muted">Price Impact:</span>
                            <span className={parseFloat(priceImpact) > 1 ? 'text-warning' : ''}>
                              {priceImpact}%
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
          
          <Card className="mt-4">
            <Card.Body>
              <h5>How the Aggregator Works</h5>
              <p className="mb-0">
                The DEX Aggregator compares prices across multiple decentralized exchanges to find you 
                the best possible rate for your token swap. It automatically splits your trade across 
                multiple DEXes if that results in better pricing. All swaps are executed in a single 
                transaction for your convenience and to minimize gas costs.
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Aggregator;
