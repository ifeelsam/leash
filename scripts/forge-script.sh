#!/usr/bin/env bash
# usage: forge-script.sh <Deploy|Seed> <network> <rpc-url> [extra forge args]
# Loads .env.local if present. For network "local" falls back to anvil's well-known dev keys.
set -euo pipefail
export PATH="$HOME/.foundry/bin:$PATH"
cd "$(dirname "$0")/.."
[ -f .env.local ] && set -a && . ./.env.local && set +a
script=$1; network=$2; rpc=$3; shift 3
if [ "$network" = local ]; then
  export DEPLOYER_PRIVATE_KEY=${DEPLOYER_PRIVATE_KEY:-0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80}
  export AGENT_PRIVATE_KEY=${AGENT_PRIVATE_KEY:-0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d}
fi
cd contracts && LEASH_NETWORK=$network forge script "script/$script.s.sol:$script" --rpc-url "$rpc" --broadcast "$@"
