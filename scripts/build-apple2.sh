#!/usr/bin/env bash
# Local development only. Check firmware redistribution rights before publishing.
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
rev=ee0aed25f73c69d0245e86a2a5fccb3324c3056c
if [ -z "${APPLE2JS:-}" ]; then
  git clone https://github.com/whscullin/apple2js.git "$tmp/src"
  git -C "$tmp/src" checkout --detach "$rev"
  git -C "$tmp/src" submodule update --init submodules/cpu6502
  APPLE2JS="$tmp/src"
fi
test "$(git -C "$APPLE2JS" rev-parse HEAD)" = "$rev"
test "$(git -C "$APPLE2JS/submodules/cpu6502" rev-parse HEAD)" = dca469ab95e38a3fa1a63e95be2f65aa155dc86d
cp -R "$APPLE2JS/js" "$tmp/"
cp scripts/apple2-worker.ts "$tmp/"
# Select only the enhanced IIe, Canvas2D and synchronous disk decoder.
sed -i -e '/from .*gl\x27;/d; /processGamepad/d' \
 -e 's/options.gl ? [A-Za-z0-9]*GL : //g' \
 -e 's/${options.rom}/apple2enh/;s/${options.characterRom}/apple2enh_char/' "$tmp/js/apple2.ts"
sed -i "s/document.createElement('canvas')/new OffscreenCanvas(560,384)/" "$tmp/js/canvas.ts"
sed -i 's/this.initWorker();//;s/window\./self./g' "$tmp/js/cards/disk2.ts"
if [ -z "${ESBUILD:-}" ]; then
 npm install --prefix "$tmp" --no-audit --no-fund esbuild@0.28.2
 ESBUILD="$tmp/node_modules/.bin/esbuild"
fi
"$ESBUILD" "$tmp/apple2-worker.ts" --bundle --format=esm --tsconfig-raw='{"compilerOptions":{"useDefineForClassFields":false}}' \
 --alias:@whscullin/cpu6502="$(realpath "$APPLE2JS/submodules/cpu6502/js/index.ts")" \
 --banner:js="/* apple2js and cpu6502 $(cat "$APPLE2JS/LICENSE") */" --outfile=site/apple2-worker.js
