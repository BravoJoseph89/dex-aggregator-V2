import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Container, Table, Alert } from 'react-bootstrap';

// Mock data - in a real app, this would come from your smart contracts
const mockRates = {
  DEX1: {
    USDC_DAI: 0.99,
    DAI_USDC: 1.01,
  },
  DEX2: {
    USDC_DAI: 1.01,
    DAI_USDC: 0.99,
  },
};

const Aggregator = () => {
  const [fromAmount, setFromAmount] = useState('1');
  const [fromToken, setFromToken] = useState('USDC');
  const [toToken, setToToken] = useState('DAI');
  const [bestRate, setBestRate] = useState(null);
  const [bestDex, setBestDex] = useState('');

  // Calculate the best rate when inputs change
  useEffect(() => {
    if (!fromAmount) return;

    const pair = `${fromToken}_${toToken}`;
    const dex1Rate = mockRates.DEX1[pair] || 0;
    const dex2Rate = mockRates.DEX2[pair] || 0;
    
    if (dex1Rate > dex2Rate) {
      setBestRate(dex1Rate);
      setBestDex('DEX1');
    } else {
      setBestRate(dex2Rate);
      setBestDex('DEX2');
    }
  }, [fromAmount, fromToken, toToken]);

  const handleSwap = () => {
    // TODO: Implement swap using the best DEX
    console.log(`Swapping ${fromAmount} ${fromToken} to ${toToken} on ${bestDex}`);
  };

  const swapTokens = () => {
    const temp = fromToken;
    setFromToken(toToken);
    setToToken(temp);
  };

  const toAmount = fromAmount ? (parseFloat(fromAmount) * (bestRate || 0)).toFixed(6) : '0';
  const pair = `${fromToken}_${toToken}`;
  const dex1Rate = mockRates.DEX1[pair] || 0;
  const dex2Rate = mockRates.DEX2[pair] || 0;

  return (
    <Container>
      <h2 className="text-center mb-4">DEX Aggregator</h2>
      
      <Row className="justify-content-center">
        <Col md={8}>
          <Card className="mb-4">
            <Card.Body>
              <Card.Title>Find Best Price</Card.Title>
              
              <Form.Group className="mb-3">
                <Form.Label>From</Form.Label>
                <div className="d-flex">
                  <Form.Control
                    type="number"
                    placeholder="0.0"
                    value={fromAmount}
                    onChange={(e) => setFromAmount(e.target.value)}
                  />
                  <Form.Select 
                    className="ms-2" 
                    style={{ width: '120px' }}
                    value={fromToken}
                    onChange={(e) => setFromToken(e.target.value)}
                  >
                    <option value="USDC">USDC</option>
                    <option value="DAI">DAI</option>
                  </Form.Select>
                </div>
              </Form.Group>

              <div className="text-center my-2">
                <Button variant="outline-secondary" size="sm" onClick={swapTokens}>
                  ↓↑
                </Button>
              </div>

              <Form.Group className="mb-3">
                <Form.Label>To (estimated)</Form.Label>
                <div className="d-flex">
                  <Form.Control
                    type="text"
                    value={toAmount}
                    readOnly
                  />
                  <Form.Select 
                    className="ms-2" 
                    style={{ width: '120px' }}
                    value={toToken}
                    onChange={(e) => setToToken(e.target.value)}
                  >
                    <option value="DAI">DAI</option>
                    <option value="USDC">USDC</option>
                  </Form.Select>
                </div>
              </Form.Group>

              {bestDex && (
                <Alert variant="success" className="text-center">
                  Best rate found on <strong>{bestDex}</strong>: {bestRate} {toToken} per {fromToken}
                </Alert>
              )}

              <Button 
                variant="primary" 
                size="lg" 
                className="w-100 mt-3"
                onClick={handleSwap}
                disabled={!fromAmount || !bestDex}
              >
                Swap on {bestDex || '...'}
              </Button>
            </Card.Body>
          </Card>

          <Card>
            <Card.Body>
              <Card.Title>Price Comparison</Card.Title>
              <Table striped bordered hover>
                <thead>
                  <tr>
                    <th>DEX</th>
                    <th>Rate ({fromToken} → {toToken})</th>
                    <th>You Receive</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className={bestDex === 'DEX1' ? 'table-success' : ''}>
                    <td>DEX 1</td>
                    <td>{dex1Rate} {toToken} per {fromToken}</td>
                    <td>{(fromAmount * dex1Rate).toFixed(6)} {toToken}</td>
                  </tr>
                  <tr className={bestDex === 'DEX2' ? 'table-success' : ''}>
                    <td>DEX 2</td>
                    <td>{dex2Rate} {toToken} per {fromToken}</td>
                    <td>{(fromAmount * dex2Rate).toFixed(6)} {toToken}</td>
                  </tr>
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Aggregator;
