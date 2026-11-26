#!/usr/bin/env bash
# Azure CLI wrapper (no local install / no sudo) via Docker
set -euo pipefail
mkdir -p "${HOME}/.azure"
exec docker run --rm \
  -v "${HOME}/.azure:/root/.azure" \
  -v "${PWD}:/workspace" \
  -w /workspace \
  mcr.microsoft.com/azure-cli:latest \
  az "$@"
