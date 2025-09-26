import {
  SET_TOKENS,
  SET_BALANCES,
  SET_LOADING,
  SET_ERROR
} from '../constants/tokens'

const initialState = {
  tokens: {},
  balances: {},
  loading: false,
  error: null
}

export const tokensReducer = (state = initialState, action) => {
  switch (action.type) {
    case SET_TOKENS:
      return {
        ...state,
        tokens: {
          ...state.tokens,
          ...action.payload
        }
      }
    
    case SET_BALANCES:
      return {
        ...state,
        balances: {
          ...state.balances,
          ...action.payload
        }
      }
    
    case SET_LOADING:
      return {
        ...state,
        loading: action.payload
      }
    
    case SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false
      }
    
    default:
      return state
  }
}

export default tokensReducer
