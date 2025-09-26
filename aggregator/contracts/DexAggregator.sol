// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

interface IAMM {
    function token1() external view returns (address);
    function token2() external view returns (address);
    function getAmountOutFromToken1(uint256 amountIn) external view returns (uint256);
    function getAmountOutFromToken2(uint256 amountIn) external view returns (uint256);
    function swap(uint256 amount1Out, uint256 amount2Out, address to) external;
}

contract DexAggregator is ReentrancyGuard {
    struct DexInfo {
        address dexAddress;
        bool isActive;
    }
    
    address public immutable token1;
    address public immutable token2;
    
    DexInfo[] public dexes;
    
    event DexRegistered(address indexed dexAddress);
    event DexDeregistered(address indexed dexAddress);
    event Swap(
        address indexed sender,
        address indexed dex,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );
    
    constructor(address _token1, address _token2) {
        require(_token1 != address(0) && _token2 != address(0), "Invalid token address");
        require(_token1 != _token2, "Tokens must be different");
        
        token1 = _token1;
        token2 = _token2;
    }
    
    function registerDex(address dexAddress) external {
        require(dexAddress != address(0), "Invalid DEX address");
        
        IAMM dex = IAMM(dexAddress);
        require(
            (dex.token1() == token1 && dex.token2() == token2) ||
            (dex.token1() == token2 && dex.token2() == token1),
            "DEX does not support the token pair"
        );
        
        // Check if DEX is already registered
        for (uint i = 0; i < dexes.length; i++) {
            if (dexes[i].dexAddress == dexAddress) {
                require(!dexes[i].isActive, "DEX already registered");
                dexes[i].isActive = true;
                emit DexRegistered(dexAddress);
                return;
            }
        }
        
        dexes.push(DexInfo({
            dexAddress: dexAddress,
            isActive: true
        }));
        
        emit DexRegistered(dexAddress);
    }
    
    function deregisterDex(address dexAddress) external {
        for (uint i = 0; i < dexes.length; i++) {
            if (dexes[i].dexAddress == dexAddress) {
                require(dexes[i].isActive, "DEX not active");
                dexes[i].isActive = false;
                emit DexDeregistered(dexAddress);
                return;
            }
        }
        revert("DEX not found");
    }
    
    function findBestSwap(
        address tokenIn,
        address tokenOut,
        uint256 amountIn
    ) public view returns (address bestDex, uint256 bestAmountOut) {
        require(tokenIn != tokenOut, "Tokens must be different");
        require(amountIn > 0, "Amount must be greater than 0");
        
        bestDex = address(0);
        bestAmountOut = 0;
        
        for (uint i = 0; i < dexes.length; i++) {
            if (!dexes[i].isActive) continue;
            
            IAMM dex = IAMM(dexes[i].dexAddress);
            uint256 amountOut;
            
            if (tokenIn == token1 && tokenOut == token2) {
                amountOut = dex.getAmountOutFromToken1(amountIn);
            } else if (tokenIn == token2 && tokenOut == token1) {
                amountOut = dex.getAmountOutFromToken2(amountIn);
            } else {
                continue;
            }
            
            if (amountOut > bestAmountOut) {
                bestAmountOut = amountOut;
                bestDex = dexes[i].dexAddress;
            }
        }
        
        require(bestDex != address(0), "No suitable DEX found");
        return (bestDex, bestAmountOut);
    }
    
    function swap(
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 minAmountOut
    ) external nonReentrant returns (uint256 amountOut) {
        require(tokenIn != tokenOut, "Tokens must be different");
        require(amountIn > 0, "Amount must be greater than 0");
        
        // Find the best DEX for this swap
        (address bestDex, uint256 expectedAmountOut) = findBestSwap(tokenIn, tokenOut, amountIn);
        require(expectedAmountOut >= minAmountOut, "Insufficient output amount");
        
        // Transfer tokens from user to this contract
        IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        
        // Approve DEX to spend tokens
        IERC20(tokenIn).approve(bestDex, amountIn);
        
        // Execute the swap on the best DEX
        IAMM dex = IAMM(bestDex);
        
        if (tokenIn == token1 && tokenOut == token2) {
            dex.swap(0, expectedAmountOut, msg.sender);
        } else if (tokenIn == token2 && tokenOut == token1) {
            dex.swap(expectedAmountOut, 0, msg.sender);
        } else {
            revert("Invalid token pair");
        }
        
        // Get actual amount received (in case of slight differences)
        amountOut = IERC20(tokenOut).balanceOf(address(this));
        if (amountOut > 0) {
            IERC20(tokenOut).transfer(msg.sender, amountOut);
        }
        
        emit Swap(msg.sender, bestDex, tokenIn, tokenOut, amountIn, amountOut);
        return amountOut;
    }
    
    function getDexCount() external view returns (uint256) {
        return dexes.length;
    }
    
    function getActiveDexes() external view returns (address[] memory) {
        uint256 count = 0;
        for (uint i = 0; i < dexes.length; i++) {
            if (dexes[i].isActive) {
                count++;
            }
        }
        
        address[] memory activeDexes = new address[](count);
        uint256 index = 0;
        
        for (uint i = 0; i < dexes.length; i++) {
            if (dexes[i].isActive) {
                activeDexes[index] = dexes[i].dexAddress;
                index++;
            }
        }
        
        return activeDexes;
    }
}
