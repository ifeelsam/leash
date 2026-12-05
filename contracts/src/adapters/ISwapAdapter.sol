// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ISwapAdapter {
    /// @dev pulls `amountIn` of tokenIn from msg.sender (needs allowance), sends tokenOut to `recipient`
    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address recipient)
        external
        returns (uint256 out);

    function quote(address tokenIn, address tokenOut, uint256 amountIn) external view returns (uint256 out);
}
