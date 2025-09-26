// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract Token is ERC20 {
    address public minter;

    event MinterChanged(address indexed from, address to);

    constructor(
        string memory name,
        string memory symbol,
        uint256 initialSupply
    ) ERC20(name, symbol) {
        minter = msg.sender;
        _mint(msg.sender, initialSupply * (10 ** uint256(decimals())));
    }

    function passMinterRole(address dapp) public returns (bool) {
        require(msg.sender == minter, "Error, only owner can change minter role");
        minter = dapp;
        emit MinterChanged(msg.sender, dapp);
        return true;
    }

    function mint(address to, uint256 amount) public {
        require(msg.sender == minter, "Only minter can mint tokens");
        _mint(to, amount);
    }
}
