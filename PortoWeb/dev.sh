#!/usr/bin/env bash
# Run npm scripts with the project's own Node (installed in .venv). Usage: ./dev.sh [script], default "dev".
cd "$(dirname "$0")" && PATH="$PWD/.venv/bin:$PATH" exec npm run "${1:-dev}"
