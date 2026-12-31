#!/bin/bash
# Debian gcc-14-m68k-linux-gnu and binutils-m68k-linux-gnu
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
mkdir -p "$tmp"/{exec,graphics,proto}
touch "$tmp"/{exec/types.h,exec/memory.h,graphics/gfxmacros.h,graphics/rastport.h,proto/graphics.h,string.h}
build(){
 m68k-linux-gnu-gcc-14 -m68000 -Os -ffreestanding -fno-pic -nostdlib -fno-builtin -I"$tmp" \
 -Wl,-T,flat.ld -Wl,--build-id=none -o "$tmp/game" "$@" div.c -lgcc
 m68k-linux-gnu-objcopy -O binary "$tmp/game" "../../site/bundled/$out"
}
out=nova.am68
build -include amiga.h amiga.c nova/game.c nova/draw.c
out=neon.x68
build neon.c
