#!/usr/bin/env bash
# Checks the frontend's formatting and lint, for the pre-commit hook. It runs what
# `verify` runs, but on the host: Biome is a compiled program, so it needs neither
# Node nor a container, only the copy that `deps` installs.
# docs/code-checks.md#before-each-commit explains the hook.
set -euo pipefail
cd "$(dirname "$0")/../frontend"

# pnpm installs the program for this platform beside the package that wraps it.
biome=node_modules/@biomejs/biome/../cli-linux-x64/biome
if [[ ! -x $biome ]]; then
  echo "Biome isn't installed. Run: docker compose run --rm deps" >&2
  exit 1
fi

# Run both, so that one commit attempt shows everything there is to fix.
status=0
"$biome" format || status=1
"$biome" lint --error-on-warnings || status=1
exit $status
