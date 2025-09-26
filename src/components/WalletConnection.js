import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Spinner, Dropdown } from 'react-bootstrap';
import { 
  connectWalletStart, 
  connectWalletSuccess, 
  connectWalletFailure, 
  disconnectWallet, 
  updateChainId,
  updateAccount
} from '../store/walletSlice';

const formatAddress = (address) => {
  if (!address) return '';
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

const WalletConnection = () => {
  const dispatch = useDispatch();
  const walletState = useSelector((state) => state.wallet || {});
  const { account, isConnected, isConnecting } = walletState;
  
  // Debug log the wallet state
  console.log('Wallet State:', walletState);

  useEffect(() => {
    let isMounted = true;
    
    const checkConnection = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0 && isMounted) {
            const chainId = await window.ethereum.request({ method: 'eth_chainId' });
            dispatch(connectWalletSuccess({
              account: accounts[0],
              chainId: parseInt(chainId, 16)
            }));
          }
        } catch (error) {
          console.error('Error checking wallet connection:', error);
        }
      }
    };
    
    checkConnection();
    
    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  const handleConnect = async () => {
    try {
      if (!window.ethereum) {
        throw new Error('Please install MetaMask or another Web3 provider');
      }
      
      dispatch(connectWalletStart());
      
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      
      // Dispatch success with account and chainId
      dispatch(connectWalletSuccess({
        account: accounts[0],
        chainId: parseInt(chainId, 16)
      }));
      
      // Set up event listeners
      window.ethereum.on('accountsChanged', (newAccounts) => {
        if (newAccounts.length === 0) {
          dispatch(disconnectWallet());
        } else {
          dispatch(updateAccount(newAccounts[0]));
        }
      });
      
      window.ethereum.on('chainChanged', (newChainId) => {
        window.location.reload();
      });
      
    } catch (error) {
      console.error('Error connecting to wallet:', error);
      dispatch(connectWalletFailure(error.message));
    }
  };
  
  const handleDisconnect = () => {
    dispatch(disconnectWallet());
  };

  if (isConnecting) {
    return (
      <Button variant="outline-light" disabled>
        <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
        <span className="visually-hidden">Connecting...</span>
      </Button>
    );
  }

  if (isConnected && account) {
    return (
      <Dropdown>
        <Dropdown.Toggle variant="outline-light" id="wallet-dropdown">
          {formatAddress(account)}
        </Dropdown.Toggle>
        <Dropdown.Menu align="end">
          <Dropdown.ItemText className="small">
            Connected: {formatAddress(account)}
          </Dropdown.ItemText>
          <Dropdown.Divider />
          <Dropdown.Item 
            as="button" 
            className="text-danger"
            onClick={handleDisconnect}
          >
            Disconnect
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    );
  }

  return (
    <Button variant="outline-light" onClick={handleConnect}>
      Connect Wallet
    </Button>
  );
};

export default WalletConnection;
