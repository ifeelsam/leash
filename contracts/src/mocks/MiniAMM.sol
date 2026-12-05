// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Constant-product pool for one pair, 0.3% fee. No LP shares (ponytail: add if anyone needs to withdraw liquidity).
contract MiniAMM {
    using SafeERC20 for IERC20;

    IERC20 public immutable tokenA;
    IERC20 public immutable tokenB;
    uint256 public reserveA;
    uint256 public reserveB;

    event Swap(address indexed tokenIn, uint256 amountIn, uint256 amountOut, address indexed to);

    error BadToken();
    error Slippage();
    error NoLiquidity();

    constructor(address a, address b) {
        tokenA = IERC20(a);
        tokenB = IERC20(b);
    }

    function addLiquidity(uint256 amountA, uint256 amountB) external {
        tokenA.safeTransferFrom(msg.sender, address(this), amountA);
        tokenB.safeTransferFrom(msg.sender, address(this), amountB);
        reserveA += amountA;
        reserveB += amountB;
    }

    function getAmountOut(address tokenIn, uint256 amountIn) public view returns (uint256) {
        (uint256 rIn, uint256 rOut) = _reserves(tokenIn);
        if (rIn == 0 || rOut == 0) revert NoLiquidity();
        uint256 inWithFee = amountIn * 997;
        return (inWithFee * rOut) / (rIn * 1000 + inWithFee);
    }

    /// @dev pulls tokenIn from msg.sender, sends out token to `to`
    function swap(address tokenIn, uint256 amountIn, uint256 minOut, address to) external returns (uint256 out) {
        out = getAmountOut(tokenIn, amountIn);
        if (out < minOut) revert Slippage();
        bool aIn = tokenIn == address(tokenA);
        (IERC20 tIn, IERC20 tOut) = aIn ? (tokenA, tokenB) : (tokenB, tokenA);
        tIn.safeTransferFrom(msg.sender, address(this), amountIn);
        tOut.safeTransfer(to, out);
        if (aIn) {
            reserveA += amountIn;
            reserveB -= out;
        } else {
            reserveB += amountIn;
            reserveA -= out;
        }
        emit Swap(tokenIn, amountIn, out, to);
    }

    function _reserves(address tokenIn) internal view returns (uint256 rIn, uint256 rOut) {
        if (tokenIn == address(tokenA)) return (reserveA, reserveB);
        if (tokenIn == address(tokenB)) return (reserveB, reserveA);
        revert BadToken();
    }
}
