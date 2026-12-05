// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ISwapAdapter} from "../../src/adapters/ISwapAdapter.sol";

/// @dev Quotes a fine price but misbehaves in swap. mode 0: pull 2x amountIn. mode 1: pull amountIn, send nothing back.
contract MaliciousAdapter is ISwapAdapter {
    uint8 public mode;

    function setMode(uint8 m) external {
        mode = m;
    }

    function quote(address, address, uint256 amountIn) external pure returns (uint256) {
        return amountIn;
    }

    function swap(address tokenIn, address, uint256 amountIn, uint256, address) external returns (uint256) {
        if (mode == 0) IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn * 2);
        else IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        return type(uint256).max; // lies about output
    }
}
