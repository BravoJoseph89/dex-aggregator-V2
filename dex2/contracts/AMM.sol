// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./Token.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract AMM is ReentrancyGuard {
    Token public token1;
    Token public token2;
    
    uint256 public reserve1;
    uint256 public reserve2;
    
    uint256 public totalShares;
    mapping(address => uint256) public shares;
    
    uint256 public constant MINIMUM_LIQUIDITY = 10**3;
    
    event AddLiquidity(
        address indexed sender,
        uint256 amount1,
        uint256 amount2
    );
    
    event RemoveLiquidity(
        address indexed sender,
        uint256 amount1,
        uint256 amount2,
        address to
    );
    
    event Swap(
        address indexed sender,
        uint256 amount1In,
        uint256 amount2In,
        uint256 amount1Out,
        uint256 amount2Out,
        address to
    );
    
    constructor(Token _token1, Token _token2) {
        token1 = _token1;
        token2 = _token2;
    }
    
    function _update(uint256 _reserve1, uint256 _reserve2) private {
        reserve1 = _reserve1;
        reserve2 = _reserve2;
    }
    
    function _mint(address to, uint256 amount) private {
        shares[to] += amount;
        totalShares += amount;
    }
    
    function _burn(address from, uint256 amount) private {
        shares[from] -= amount;
        totalShares -= amount;
    }
    
    function getReserves() public view returns (uint256, uint256) {
        return (reserve1, reserve2);
    }
    
    function getToken1Balance() public view returns (uint256) {
        return token1.balanceOf(address(this));
    }
    
    function getToken2Balance() public view returns (uint256) {
        return token2.balanceOf(address(this));
    }
    
    function addLiquidity(uint256 amount1, uint256 amount2) public nonReentrant {
        require(amount1 > 0 && amount2 > 0, "Amounts must be greater than 0");
        
        // Transfer tokens first (will fail if not approved)
        require(token1.transferFrom(msg.sender, address(this), amount1), "Token1 transfer failed");
        require(token2.transferFrom(msg.sender, address(this), amount2), "Token2 transfer failed");
        
        uint256 share;
        
        // If first time adding liquidity, make share fixed amount (100 * 10^18)
        if (totalShares == 0) {
            share = 100 * (10**18);
        } else {
            // Calculate share based on the ratio of new deposit to existing reserves
            uint256 share1 = (totalShares * amount1) / reserve1;
            uint256 share2 = (totalShares * amount2) / reserve2;
            require(
                (share1 / 10**3) == (share2 / 10**3),  // Allow for small rounding errors
                "must provide equal token amounts"
            );
            share = share1;
        }
        
        require(share > 0, "Insufficient share");
        
        // Update reserves
        reserve1 = token1.balanceOf(address(this));
        reserve2 = token2.balanceOf(address(this));
        
        // Update total shares and user's share
        totalShares += share;
        shares[msg.sender] += share;
        
        emit AddLiquidity(msg.sender, amount1, amount2);
    }
    
    function removeLiquidity(uint256 _shares) public nonReentrant {
        require(_shares > 0, "Shares must be greater than 0");
        require(_shares <= shares[msg.sender], "Insufficient shares");
        
        uint256 amount1 = (_shares * reserve1) / totalShares;
        uint256 amount2 = (_shares * reserve2) / totalShares;
        
        _burn(msg.sender, _shares);
        
        // Update reserves
        reserve1 -= amount1;
        reserve2 -= amount2;
        
        // Transfer tokens to user
        token1.transfer(msg.sender, amount1);
        token2.transfer(msg.sender, amount2);
        
        emit RemoveLiquidity(msg.sender, amount1, amount2, msg.sender);
    }
    
    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) 
        public 
        pure 
        returns (uint256) 
    {
        require(amountIn > 0, "Insufficient input amount");
        require(reserveIn > 0 && reserveOut > 0, "Insufficient liquidity");
        
        uint256 amountInWithFee = amountIn * 997;
        uint256 numerator = amountInWithFee * reserveOut;
        uint256 denominator = (reserveIn * 1000) + amountInWithFee;
        
        return numerator / denominator;
    }
    
    function swap(
        uint256 amount1Out,
        uint256 amount2Out,
        address to
    ) external nonReentrant {
        require(amount1Out > 0 || amount2Out > 0, "Insufficient output amount");
        require(amount1Out == 0 || amount2Out == 0, "Invalid output amounts");
        
        if (amount1Out > 0) {
            require(amount1Out < reserve1, "Insufficient reserve1");
            uint256 amountIn = getAmountIn(amount1Out, reserve2, reserve1);
            
            token2.transferFrom(msg.sender, address(this), amountIn);
            token1.transfer(to, amount1Out);
            
            _update(reserve1 - amount1Out, reserve2 + amountIn);
            
            emit Swap(msg.sender, 0, amountIn, amount1Out, 0, to);
        } else {
            require(amount2Out < reserve2, "Insufficient reserve2");
            uint256 amountIn = getAmountIn(amount2Out, reserve1, reserve2);
            
            token1.transferFrom(msg.sender, address(this), amountIn);
            token2.transfer(to, amount2Out);
            
            _update(reserve1 + amountIn, reserve2 - amount2Out);
            
            emit Swap(msg.sender, amountIn, 0, 0, amount2Out, to);
        }
    }
    
    function getAmountIn(
        uint256 amountOut,
        uint256 reserveIn,
        uint256 reserveOut
    ) public pure returns (uint256) {
        require(amountOut > 0, "Insufficient output amount");
        require(reserveIn > 0 && reserveOut > 0, "Insufficient liquidity");
        
        uint256 numerator = reserveIn * amountOut * 1000;
        uint256 denominator = (reserveOut - amountOut) * 997;
        
        return (numerator / denominator) + 1;
    }
    
    function getAmountOutFromToken1(uint256 amountIn) public view returns (uint256) {
        return getAmountOut(amountIn, reserve1, reserve2);
    }
    
    function getAmountOutFromToken2(uint256 amountIn) public view returns (uint256) {
        return getAmountOut(amountIn, reserve2, reserve1);
    }
    
    // Simple min function
    function min(uint256 x, uint256 y) private pure returns (uint256) {
        return x <= y ? x : y;
    }
}
