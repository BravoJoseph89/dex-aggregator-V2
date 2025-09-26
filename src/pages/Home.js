import React, { useEffect } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const Home = () => {
  const navigate = useNavigate();
  const { isConnected } = useSelector((state) => state.provider);

  const features = [
    {
      title: 'DEX 1',
      description: 'Trade tokens on the first decentralized exchange with competitive pricing and low fees.',
      buttonText: 'Go to DEX 1',
      path: '/dex1',
      variant: 'primary',
    },
    {
      title: 'DEX 2',
      description: 'Experience our second decentralized exchange with different liquidity pools and trading pairs.',
      buttonText: 'Go to DEX 2',
      path: '/dex2',
      variant: 'success',
    },
    {
      title: 'DEX Aggregator',
      description: 'Get the best token swap rates by comparing prices across multiple DEXes in a single transaction.',
      buttonText: 'Use Aggregator',
      path: '/aggregator',
      variant: 'info',
    },
  ];

  return (
    <Container className="py-5">
      <Row className="text-center mb-5">
        <Col>
          <h1 className="display-4 mb-3">Welcome to DEX Aggregator</h1>
          <p className="lead text-muted">
            Trade tokens at the best prices across multiple decentralized exchanges
          </p>
          {!isConnected && (
            <Button 
              variant="primary" 
              size="lg" 
              className="mt-3"
              onClick={() => window.ethereum?.request({ method: 'eth_requestAccounts' })}
            >
              Connect Wallet to Get Started
            </Button>
          )}
        </Col>
      </Row>

      <Row className="g-4
      ">
        {features.map((feature, index) => (
          <Col key={index} md={4}>
            <Card className="h-100 shadow-sm">
              <Card.Body className="d-flex flex-column">
                <Card.Title>{feature.title}</Card.Title>
                <Card.Text className="text-muted flex-grow-1">
                  {feature.description}
                </Card.Text>
                <Button 
                  variant={feature.variant}
                  onClick={() => navigate(feature.path)}
                  disabled={!isConnected && feature.path !== '/dex1'}
                >
                  {feature.buttonText}
                </Button>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <Row className="mt-5">
        <Col className="text-center">
          <h2 className="h4 mb-4">How It Works</h2>
          <Row className="g-4">
            <Col md={4}>
              <div className="p-3">
                <div className="bg-light rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                  <h1 className="display-6 mb-0">1</h1>
                </div>
                <h5>Connect Your Wallet</h5>
                <p className="text-muted">Connect your MetaMask or other Web3 wallet to get started.</p>
              </div>
            </Col>
            <Col md={4}>
              <div className="p-3">
                <div className="bg-light rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                  <h1 className="display-6 mb-0">2</h1>
                </div>
                <h5>Select Tokens</h5>
                <p className="text-muted">Choose the tokens you want to swap and enter the amount.</p>
              </div>
            </Col>
            <Col md={4}>
              <div className="p-3">
                <div className="bg-light rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
                  <h1 className="display-6 mb-0">3</h1>
                </div>
                <h5>Swap Instantly</h5>
                <p className="text-muted">Complete your swap in seconds with the best available rates.</p>
              </div>
            </Col>
          </Row>
        </Col>
      </Row>
    </Container>
  );
};

export default Home;
