#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
VERSION="$(node -e "console.log(require('$ROOT_DIR/manifest.json').version)")"
VERSIONED_ZIP="$DIST_DIR/copydeck-extension-v${VERSION}.zip"
LATEST_ZIP="$DIST_DIR/copydeck-extension.zip"

mkdir -p "$DIST_DIR"
rm -f "$VERSIONED_ZIP" "$LATEST_ZIP"

cd "$ROOT_DIR"
zip -r "$VERSIONED_ZIP" manifest.json icons src LICENSE -x "*.DS_Store"
cp "$VERSIONED_ZIP" "$LATEST_ZIP"
echo "Created $VERSIONED_ZIP and $LATEST_ZIP"
