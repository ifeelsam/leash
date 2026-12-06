// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

struct Limits {
    uint256 maxPerTx;
    uint256 dailyCap;
    uint256 approvalThreshold;
    bool allowed;
}

struct Action {
    address adapter;
    address tokenIn;
    address tokenOut;
    uint256 amountIn;
    uint256 minOut;
    bytes32 decisionHash; // keccak256 of the canonical decision JSON also logged to HCS
}

enum Reason {
    Paused,
    AdapterNotAllowed,
    TokenNotAllowed,
    ZeroAmount,
    OverMaxPerTx,
    OverDailyCap,
    Cooldown,
    Slippage
}
