import React, { useState } from 'react';
import { Card, Form, Button, Row, Col, Container } from 'react-bootstrap';

const Dex1 = () => {
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [fromToken, setFromToken] = useState('USDC');
  const [toToken, setToToken] = useState('DAI');

  const handleSwap = () => {
    // TODO: Implement swap functionality for DEX 1
    console.log('Swapping on DEX 1:', { fromAmount, toAmount, fromToken, toToken });
  };

  return (
    <Container>
      <h2 className="text-center mb-4">DEX 1</h2>
      <Row className="justify-content-center">
        <Col md={6}>
          <Card>
            <Card.Body>
              <Card.Title>Swap Tokens</Card.Title>
              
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
                <Button variant="outline-secondary" size="sm">↓</Button>
              </div>

              <Form.Group className="mb-3">
                <Form.Label>To (estimated)</Form.Label>
                <div className="d-flex">
                  <Form.Control
                    type="number"
                    placeholder="0.0"
                    value={toAmount}
                    onChange={(e) => setToAmount(e.target.value)}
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

              <Button 
                variant="primary" 
                size="lg" 
                className="w-100 mt-3"
                onClick={handleSwap}
              >
                Swap
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Dex1;
