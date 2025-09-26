import React from 'react';
import { useSelector } from 'react-redux';
import { Card, Spinner } from 'react-bootstrap';

const TokenBalances = () => {
  const { tokens, balances, loading } = useSelector((state) => state.tokens);
  const { account } = useSelector((state) => state.provider);

  // Format token amount with decimals
  const formatBalance = (amount, decimals = 18) => {
    if (!amount) return '0';
    const formatted = (parseInt(amount) / Math.pow(10, decimals)).toFixed(4);
    return parseFloat(formatted).toString(); // Remove trailing zeros
  };

  if (!account) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center">
          <Card.Text>Connect your wallet to view token balances</Card.Text>
        </Card.Body>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center">
          <Spinner animation="border" size="sm" />
          <span className="ms-2">Loading balances...</span>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="mb-4">
      <Card.Header>
        <Card.Title className="mb-0">Your Token Balances</Card.Title>
      </Card.Header>
      <Card.Body>
        {tokens && tokens.length > 0 ? (
          <div className="balances-list">
            {tokens.map((token) => (
              <div key={token.address} className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-medium">{token.symbol}:</span>
                <span className="text-muted">
                  {formatBalance(balances[token.address], token.decimals)} {token.symbol}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-muted">No tokens found</div>
        )}
      </Card.Body>
    </Card>
  );
};

export default TokenBalances;
