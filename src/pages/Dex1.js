import React, { useEffect } from 'react';
import { Container, Row, Col, Card, Alert, Spinner, Button } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaExchangeAlt } from 'react-icons/fa';

// Components
import SwapCard from '../components/SwapCard';

// Store
import { fetchTokenBalances, fetchTokenAllowances } from '../store/tokensSlice';
import { setFromToken, setToToken } from '../store/swapSlice';

// Utils
import config from '../config';

const Dex1 = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { account } = useSelector((state) => state.wallet || {});
  const { loading, error } = useSelector((state) => state.tokens || {});
  
  // Get the wallet connection state
  const { isConnected, isConnecting } = useSelector((state) => ({
    isConnected: state.wallet?.isConnected || false,
    isConnecting: state.wallet?.isConnecting || false
  }));
  
  // Set token pair for this DEX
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
        spender: config.contracts.dex1.address 
      }));
    }
  }, [account, dispatch]);

  if (isConnecting) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Connecting to wallet...</span>
        </Spinner>
        <p className="mt-2">Connecting to your wallet...</p>
      </Container>
    );
  }

  if (!isConnected || !account) {
    return (
      <Container className="py-5">
        <Alert variant="warning">
          <div className="d-flex align-items-center">
            <div className="me-3">
              <i className="fas fa-wallet fa-2x"></i>
            </div>
            <div>
              <h4>Wallet Not Connected</h4>
              <p className="mb-0">Please connect your wallet to use DEX 1.</p>
            </div>
          </div>
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={8} xl={6}>
          <div className="d-flex align-items-center mb-4">
            <Button 
              variant="link" 
              className="p-0 me-3"
              onClick={() => navigate(-1)}
            >
              <FaArrowLeft size={20} />
            </Button>
            <h2 className="mb-0">DEX 1</h2>
            <div className="ms-auto d-flex align-items-center">
              <FaExchangeAlt className="text-muted me-2" />
              <span className="small text-muted">USDC/DAI</span>
            </div>
          </div>
          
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
            <Card className="shadow-sm">
              <Card.Body>
                <SwapCard isAggregator={false} />
              </Card.Body>
            </Card>
          )}
          
          <div className="mt-4 small text-muted">
            <p className="mb-1"><strong>About DEX 1</strong></p>
            <p className="mb-0">
              DEX 1 is a decentralized exchange that allows you to swap between USDC and DAI tokens 
              with low fees and high liquidity. All swaps are executed on-chain with no intermediaries.
            </p>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default Dex1;
