// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ISwapAdapter} from "./ISwapAdapter.sol";
import {MiniAMM} from "../mocks/MiniAMM.sol";

/// @notice Adapter for one MiniAMM pair. Deploy one adapter per pool.
contract MiniAMMAdapter is ISwapAdapter {
    using SafeERC20 for IERC20;

    MiniAMM public immutable amm;

    error WrongPair();

    constructor(MiniAMM amm_) {
        amm = amm_;
    }

    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address recipient)
        external
        returns (uint256)
    {
        _checkPair(tokenIn, tokenOut);
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        IERC20(tokenIn).forceApprove(address(amm), amountIn);
        return amm.swap(tokenIn, amountIn, minOut, recipient);
    }

    function quote(address tokenIn, address tokenOut, uint256 amountIn) external view returns (uint256) {
        _checkPair(tokenIn, tokenOut);
        return amm.getAmountOut(tokenIn, amountIn);
    }

    function _checkPair(address a, address b) internal view {
        address ta = address(amm.tokenA());
        address tb = address(amm.tokenB());
        if (!((a == ta && b == tb) || (a == tb && b == ta))) revert WrongPair();
    }
}
