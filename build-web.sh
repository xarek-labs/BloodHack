#!/bin/sh
# Builds dist/bloodhack.html: the whole game in one file that works from any web server or
# straight from the disk. Needs `blood` and `wasm-ld`.
set -e
cd "$(dirname "$0")"
mkdir -p dist
blood build web --target wasm32-unknown-unknown --emit cdylib --opt "${OPT:-z}" -o dist/bloodhack.wasm
gzip -9 -n -c dist/bloodhack.wasm | base64 | tr -d '\n' > dist/wasm.b64
awk -v host=web/host.js -v wasm=dist/wasm.b64 '
  /@WASM@/ { i = index($0, "@WASM@"); getline b < wasm; print substr($0, 1, i - 1) b substr($0, i + 6); next }
  /@HOST@/ { while ((getline l < host) > 0) print l; next }
  { print }' web/page.html > dist/bloodhack.html
rm -f dist/wasm.b64
ls -l dist/bloodhack.wasm dist/bloodhack.html
