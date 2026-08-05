#!/usr/bin/env bash
# Start the MBV Enrollment Dashboard.
#   ./run.sh          -> dev server with hot reload
#   ./run.sh build    -> production build into dist/
#   ./run.sh preview  -> build, then serve dist/
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm not found. Install Node.js 18+ from https://nodejs.org and retry." >&2
  exit 1
fi

# Reinstall when node_modules is missing or older than the manifest.
if [ ! -d node_modules ] || [ package.json -nt node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi

# Keep the app's copy of the data in sync with the source spreadsheet export.
SOURCE_TSV="synthetic_hotel_enrollment_data_revised.tsv"
if [ -f "$SOURCE_TSV" ]; then
  cp "$SOURCE_TSV" src/data/enrollments.tsv
fi

case "${1:-dev}" in
  dev)     npm run dev ;;
  build)   npm run build ;;
  preview) npm run build && npm run preview ;;
  *)       echo "Usage: ./run.sh [dev|build|preview]" >&2; exit 1 ;;
esac
