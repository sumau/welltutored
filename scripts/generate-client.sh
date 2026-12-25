#!/usr/bin/env bash
# Run after changing the API: writes the contract from the Python code, then
# generates the frontend's hooks from it and typechecks the frontend.
# docs/api-contract.md explains both.
set -euo pipefail
cd "$(dirname "$0")/.."

(cd backend && uv run python -m scripts.openapi)
docker compose run --rm web pnpm --filter @welltutored/frontend run api-codegen
