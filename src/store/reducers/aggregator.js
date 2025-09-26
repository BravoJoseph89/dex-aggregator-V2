import {
  SET_AGGREGATOR_CONTRACT,
  SET_AGGREGATOR_LOADING,
  SET_AGGREGATOR_ERROR,
  SET_BEST_PRICE,
  SET_SWAP_STATE,
  SET_REGISTERED_DEXES
} from '../constants/aggregator'

const initialState = {
  contract: null,
  loading: false,
  error: null,
  bestPrice: null,
  bestDex: null,
  swapState: {
    loading: false,
    success: false,
    error: null
  },
  registeredDexes: []
}

export const aggregatorReducer = (state = initialState, action) => {
  switch (action.type) {
    case SET_AGGREGATOR_CONTRACT:
      return {
        ...state,
        contract: action.payload,
        loading: false,
        error: null
      }
    
    case SET_AGGREGATOR_LOADING:
      return {
        ...state,
        loading: action.payload
      }
    
    case SET_AGGREGATOR_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false
      }
    
    case SET_BEST_PRICE:
      return {
        ...state,
        bestPrice: action.payload.price,
        bestDex: action.payload.dex,
        loading: false
      }
    
    case SET_SWAP_STATE:
      return {
        ...state,
        swapState: {
          ...state.swapState,
          ...action.payload
        }
      }
    
    case SET_REGISTERED_DEXES:
      return {
        ...state,
        registeredDexes: action.payload
      }
    
    default:
      return state
  }
}

export default aggregatorReducer
