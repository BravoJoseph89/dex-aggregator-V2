import {
  SET_PROVIDER,
  SET_NETWORK,
  SET_ACCOUNT,
  SET_CONNECTED,
  SET_LOADING
} from '../constants/provider';

const initialState = {
  provider: null,  // Will store the safe provider object
  chainId: null,
  account: null,
  isConnected: false,
  isLoading: true
};

// Helper function to create a safe provider state
const createSafeProvider = (provider) => {
  if (!provider) return null;
  
  return {
    isMetaMask: !!provider.isMetaMask,
    isConnected: !!provider.isConnected,
    chainId: provider.chainId || null,
    // Only include request if it exists and is a function
    ...(typeof provider.request === 'function' && { 
      request: provider.request 
    })
  };
};

const providerReducer = (state = initialState, action) => {
  switch (action.type) {
    case SET_PROVIDER: {
      const safeProvider = createSafeProvider(action.payload);
      return {
        ...state,
        provider: safeProvider,
        chainId: safeProvider?.chainId || state.chainId,
        isConnected: safeProvider?.isConnected || false
      };
    }
    case SET_NETWORK:
      return {
        ...state,
        chainId: action.payload,
        // Update chainId in provider if it exists
        ...(state.provider && {
          provider: {
            ...state.provider,
            chainId: action.payload
          }
        })
      };
    case SET_ACCOUNT:
      return {
        ...state,
        account: action.payload,
        isConnected: !!action.payload
      };
    case SET_CONNECTED:
      return {
        ...state,
        isConnected: action.payload,
        // Update isConnected in provider if it exists
        ...(state.provider && {
          provider: {
            ...state.provider,
            isConnected: action.payload
          }
        })
      };
    case SET_LOADING:
      return {
        ...state,
        isLoading: action.payload
      };
    default:
      return state;
  }
};

export default providerReducer;
