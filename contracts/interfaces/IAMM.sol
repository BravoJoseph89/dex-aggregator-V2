// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IAMM
 * @dev Interface for Automated Market Maker (AMM) contracts that can be used with the DexAggregator
 */
interface IAMM {
    function token1() external view returns (address);
    function token2() external view returns (address);
    
    function getAmountOutFromToken1(uint256 amountIn) external view returns (uint256);
    function getAmountOutFromToken2(uint256 amountIn) external view returns (uint256);
    
    function swap(
        uint256 amount1Out,
        uint256 amount2Out,
        address to
    ) external;
    
    // Additional view functions for AMM state
    function reserve1() external view returns (uint256);
    function reserve2() external view returns (uint256);
    function totalShares() external view returns (uint256);
    function shares(address) external view returns (uint256);
    
    // Events from AMM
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
}
