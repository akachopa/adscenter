#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm db:generate
pnpm db:push
echo "Start API, worker, and web with: pnpm dev"
