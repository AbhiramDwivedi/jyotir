#!/usr/bin/env bash
# Merge gate: same steps as `pnpm verify`. No GitHub Actions; agents run this.
set -euo pipefail
cd "$(dirname "$0")/.."
step() { printf '\n==> %s\n' "$*"; }
step format;    pnpm format:check
step lint;      pnpm lint
step typecheck; pnpm typecheck
step depcruise; pnpm depcruise
step vitest;    pnpm test
step budget;    pnpm web:budget
step pytest;    uv run --project reference/python pytest -q reference/python/tests
echo; echo "verify: OK"
