#!/usr/bin/env bash
# Build the enhanced IIe worker without firmware.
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
# Keep system, character and controller firmware out of the published bundle.
cat > "$tmp/js/roms/system/apple2enh.ts" <<'TS'
import ROM from '../rom';
export const system = new Uint8Array(16384);
export default class Enhanced extends ROM {
 constructor(){ super(0xc0,0xff,system) }
}
TS
echo 'export default new Uint8Array(4096);' > "$tmp/js/roms/character/apple2enh_char.ts"
echo 'export const BOOTSTRAP_ROM_16=new Uint8Array(256), BOOTSTRAP_ROM_13=null;' > "$tmp/js/roms/cards/disk2.ts"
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
"$ESBUILD" "$tmp/apple2-worker.ts" --bundle --minify --format=esm --tsconfig-raw='{"compilerOptions":{"useDefineForClassFields":false}}' \
 --alias:@whscullin/cpu6502="$(realpath "$APPLE2JS/submodules/cpu6502/js/index.ts")" \
 --banner:js="/* apple2js and cpu6502 $(cat "$APPLE2JS/LICENSE") */" --outfile=site/apple2-worker.js
