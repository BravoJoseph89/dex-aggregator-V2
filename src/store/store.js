import { configureStore } from '@reduxjs/toolkit';
import { combineReducers } from 'redux';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import thunk from 'redux-thunk';

// Import reducers
import providerReducer from './reducers/provider';
import tokensReducer from './reducers/tokens';
import aggregatorReducer from './reducers/aggregator';
import walletReducer from './walletSlice';

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['provider'], // Only persist the provider state
  // Add a custom serializer to handle circular references
  serialize: (data) => {
    const cache = [];
    return JSON.stringify(data, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (cache.indexOf(value) !== -1) {
          // Circular reference found, discard key
          return;
        }
        // Store value in our collection
        cache.push(value);
      }
      return value;
    });
  }
};

const rootReducer = combineReducers({
  provider: providerReducer,
  tokens: tokensReducer,
  aggregator: aggregatorReducer,
  wallet: walletReducer
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

const middleware = (getDefaultMiddleware) =>
  getDefaultMiddleware({
    serializableCheck: {
      // Ignore these action types
      ignoredActions: [
        'persist/PERSIST', 
        'persist/REHYDRATE',
        'PROVIDER_SET_PROVIDER',
        'PROVIDER_SET_NETWORK',
        'PROVIDER_SET_ACCOUNT',
        'PROVIDER_SET_CONNECTED'
      ],
      // Ignore these field paths in all actions
      ignoredActionPaths: [
        'meta.arg', 
        'payload.timestamp', 
        'payload.error',
        'payload.request' // For the provider's request method
      ],
      // Ignore these paths in the state
      ignoredPaths: [
        'provider.provider', // The provider object may contain non-serializable values
        'items.dates'
      ],
    },
    immutableCheck: {
      ignoredPaths: ['provider.provider'] // Allow direct mutations to provider object
    }
  }).concat(thunk);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: middleware,
  devTools: process.env.NODE_ENV !== 'production'
});

export const persistor = persistStore(store);

export default store;
