import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadProvider } from '../store/actions/providerActions';

const Header = () => {
  const dispatch = useDispatch();
  const { account, isConnected } = useSelector(state => state.provider);

  const connectWallet = async () => {
    try {
      await dispatch(loadProvider());
    } catch (error) {
      console.error('Error connecting wallet:', error);
    }
  };

  return (
    <header className="app-header">
      <h1>DEX Aggregator</h1>
      <div className="wallet-info">
        {isConnected ? (
          <span className="wallet-address">
            {`${account.substring(0, 6)}...${account.substring(38)}`}
          </span>
        ) : (
          <button onClick={connectWallet} className="connect-wallet-button">
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
