import React from 'react';
import { Card, Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="home">
      <h1 className="text-center mb-4">Welcome to DEX Aggregator</h1>
      
      <Row className="g-4">
        <Col md={4}>
          <Card className="h-100">
            <Card.Body>
              <Card.Title>DEX 1</Card.Title>
              <Card.Text>
                Trade tokens on our first decentralized exchange.
              </Card.Text>
              <Link to="/dex1" className="btn btn-primary">Go to DEX 1</Link>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          <Card className="h-100">
            <Card.Body>
              <Card.Title>DEX 2</Card.Title>
              <Card.Text>
                Trade tokens on our second decentralized exchange.
              </Card.Text>
              <Link to="/dex2" className="btn btn-primary">Go to DEX 2</Link>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          <Card className="h-100">
            <Card.Body>
              <Card.Title>Aggregator</Card.Title>
              <Card.Text>
                Find the best prices across both DEXes.
              </Card.Text>
              <Link to="/aggregator" className="btn btn-success">Use Aggregator</Link>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Home;
