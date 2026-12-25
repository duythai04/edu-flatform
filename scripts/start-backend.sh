#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

export DOTNET_ROOT="$HOME/.dotnet"
export PATH="$DOTNET_ROOT:$DOTNET_ROOT/tools:$PATH"
export ASPNETCORE_ENVIRONMENT=Development

unset CustomAfterMicrosoftCommonTargets
unset CustomAfterMicrosoftCommonCrossTargetingTargets

cd "$ROOT_DIR/server"

exec "$DOTNET_ROOT/dotnet" run \
  --project src/EduPlatform.API \
  --no-launch-profile \
  --urls http://localhost:8080