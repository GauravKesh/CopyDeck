#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
OUT_ZIP="$DIST_DIR/copydeck-extension.zip"

mkdir -p "$DIST_DIR"
rm -f "$OUT_ZIP"

cd "$ROOT_DIR"
zip -r "$OUT_ZIP" manifest.json icons src LICENSE -x "*.DS_Store"
echo "Created $OUT_ZIP"
