// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./interfaces/IAMM.sol";

contract DexAggregator is ReentrancyGuard {
    struct DexInfo {
        address dexAddress;
        bool isActive;
    }

    // Array of all registered DEXes
    DexInfo[] public dexes;
    mapping(address => uint256) public dexIndex; // Maps DEX address to its index + 1 (0 means not registered)
    
    IERC20 public immutable token1;
    IERC20 public immutable token2;

    event DexRegistered(address indexed dex);
    event DexDeregistered(address indexed dex);
    event BestSwapExecuted(
        address indexed user,
        address indexed dex,
        bool isToken1ToToken2,
        uint256 amountIn,
        uint256 amountOut
    );

    constructor(IERC20 _token1, IERC20 _token2) {
        require(address(_token1) != address(0) && address(_token2) != address(0), "Invalid token address");
        require(address(_token1) != address(_token2), "Tokens must be different");
        
        token1 = _token1;
        token2 = _token2;
    }

    /**
     * @notice Register a new DEX with the aggregator
     * @param dexAddress Address of the AMM DEX to register
     */
    function registerDex(address dexAddress) external {
        require(dexAddress != address(0), "Invalid DEX address");
        require(dexIndex[dexAddress] == 0, "DEX already registered");
        
        // Verify the DEX supports the token pair
        IAMM dex = IAMM(dexAddress);
        require(
            (dex.token1() == address(token1) && dex.token2() == address(token2)) ||
            (dex.token1() == address(token2) && dex.token2() == address(token1)),
            "DEX does not support the token pair"
        );
        
        dexes.push(DexInfo({
            dexAddress: dexAddress,
            isActive: true
        }));
        
        dexIndex[dexAddress] = dexes.length; // Store index + 1 (to distinguish from 0 = not registered)
        emit DexRegistered(dexAddress);
    }
    
    /**
     * @notice Deregister a DEX from the aggregator
     * @param dexAddress Address of the DEX to deregister
     */
    function deregisterDex(address dexAddress) external {
        uint256 index = dexIndex[dexAddress];
        require(index > 0, "DEX not registered");
        
        uint256 dexArrayIndex = index - 1; // Convert to 0-based index
        require(dexes[dexArrayIndex].isActive, "DEX already inactive");
        
        dexes[dexArrayIndex].isActive = false;
        dexIndex[dexAddress] = 0; // Mark as not registered
        
        emit DexDeregistered(dexAddress);
    }

    /**
     * @notice Find the best DEX for a given swap
     * @param isToken1ToToken2 If true, swap from token1 to token2; otherwise from token2 to token1
     * @param amountIn Amount of input tokens to swap
     * @return bestDex Address of the DEX offering the best rate
     * @return bestAmountOut Expected amount of output tokens from the best DEX
     */
    function findBestSwap(
        bool isToken1ToToken2,
        uint256 amountIn
    ) public view returns (address bestDex, uint256 bestAmountOut) {
        require(amountIn > 0, "Amount must be greater than 0");
        
        bestAmountOut = 0;
        bestDex = address(0);
        
        // Iterate through all registered and active DEXes
        for (uint256 i = 0; i < dexes.length; i++) {
            if (!dexes[i].isActive) continue;
            
            IAMM dex = IAMM(dexes[i].dexAddress);
            uint256 amountOut;
            
            try dex.getAmountOutFromToken1(amountIn) returns (uint256 out) {
                if (isToken1ToToken2) {
                    amountOut = out;
                } else {
                    // If the DEX has tokens in reverse order, we need to check the other direction
                    if (dex.token1() == address(token2) && dex.token2() == address(token1)) {
                        amountOut = out;
                    } else {
                        amountOut = dex.getAmountOutFromToken2(amountIn);
                    }
                }
            } catch {
                // Skip this DEX if the call fails
                continue;
            }
            
            // Update best DEX if this one gives a better rate
            if (amountOut > bestAmountOut) {
                bestAmountOut = amountOut;
                bestDex = dexes[i].dexAddress;
            }
        }
        
        require(bestDex != address(0), "No DEX available for this swap");
        return (bestDex, bestAmountOut);
    }

    /**
     * @notice Execute a swap through the best available DEX
     * @param amountIn Amount of input tokens to swap
     * @param amountOutMin Minimum amount of output tokens to receive (slippage protection)
     * @param isToken1ToToken2 If true, swap from token1 to token2; otherwise from token2 to token1
     * @param to Address to receive the output tokens
     * @return amountOut Actual amount of output tokens received
     */
    function swap(
        uint256 amountIn,
        uint256 amountOutMin,
        bool isToken1ToToken2,
        address to
    ) external nonReentrant returns (uint256 amountOut) {
        require(amountIn > 0, "Amount must be greater than 0");
        require(to != address(0), "Invalid recipient");
        
        // Find the best DEX for this swap
        (address bestDex, uint256 expectedAmountOut) = findBestSwap(isToken1ToToken2, amountIn);
        require(expectedAmountOut >= amountOutMin, "Insufficient output amount");
        
        IAMM dex = IAMM(bestDex);
        IERC20 inputToken = isToken1ToToken2 ? token1 : token2;
        
        // Transfer tokens from user to this contract
        inputToken.transferFrom(msg.sender, address(this), amountIn);
        
        // Approve DEX to spend tokens
        inputToken.approve(bestDex, amountIn);
        
        // Execute the swap on the best DEX
        if (isToken1ToToken2) {
            if (dex.token1() == address(token1)) {
                dex.swap(0, expectedAmountOut, to);
            } else {
                // If tokens are in reverse order in the DEX
                dex.swap(expectedAmountOut, 0, to);
            }
        } else {
            if (dex.token1() == address(token1)) {
                dex.swap(expectedAmountOut, 0, to);
            } else {
                // If tokens are in reverse order in the DEX
                dex.swap(0, expectedAmountOut, to);
            }
        }
        
        // Verify the actual amount received (in case of slight differences)
        amountOut = isToken1ToToken2 
            ? token2.balanceOf(to) 
            : token1.balanceOf(to);
            
        require(amountOut >= amountOutMin, "Insufficient output amount");
        
        emit BestSwapExecuted(
            msg.sender,
            bestDex,
            isToken1ToToken2,
            amountIn,
            amountOut
        );
        
        return amountOut;
    }
    
    /**
     * @notice Get the expected output amount for a swap on a specific DEX
     * @param dex Address of the DEX to check
     * @param isToken1ToToken2 If true, get price for token1 to token2; otherwise token2 to token1
     * @param amountIn Amount of input tokens
     * @return amountOut Expected amount of output tokens
     */
    function getPrice(
        address dex,
        bool isToken1ToToken2,
        uint256 amountIn
    ) external view returns (uint256 amountOut) {
        require(dexIndex[dex] > 0, "DEX not registered");
        
        IAMM dexContract = IAMM(dex);
        
        try dexContract.getAmountOutFromToken1(amountIn) returns (uint256 out) {
            if (isToken1ToToken2) {
                return (dexContract.token1() == address(token1)) 
                    ? out 
                    : dexContract.getAmountOutFromToken2(amountIn);
            } else {
                return (dexContract.token1() == address(token1))
                    ? dexContract.getAmountOutFromToken2(amountIn)
                    : out;
            }
        } catch {
            revert("Failed to get price from DEX");
        }
    }
    
    /**
     * @notice Get the number of registered DEXes
     * @return count Number of registered DEXes
     */
    function getDexCount() external view returns (uint256 count) {
        return dexes.length;
    }
    
    /**
     * @notice Get addresses of all active DEXes
     * @return activeDexes Array of active DEX addresses
     */
    function getActiveDexes() external view returns (address[] memory activeDexes) {
        uint256 count = 0;
        
        // First count active DEXes
        for (uint256 i = 0; i < dexes.length; i++) {
            if (dexes[i].isActive) {
                count++;
            }
        }
        
        // Create array with exact size
        activeDexes = new address[](count);
        uint256 index = 0;
        
        // Fill array with active DEX addresses
        for (uint256 i = 0; i < dexes.length; i++) {
            if (dexes[i].isActive) {
                activeDexes[index] = dexes[i].dexAddress;
                index++;
            }
        }
        
        return activeDexes;
    }
}
