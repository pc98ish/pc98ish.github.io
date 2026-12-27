#!/usr/bin/env bash
set -euo pipefail
mkdir -p public/bundled
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for name in starchase numberdash; do
  mode=0; if [[ "$name" = numberdash ]]; then mode=1; fi
  as --32 --defsym MODE=$mode games/arcade.s -o "$tmp/$name.o"
  ld -m elf_i386 --oformat binary -Ttext 0 "$tmp/$name.o" -o "$tmp/$name.bin"
  test "$(wc -c < "$tmp/$name.bin")" = 1024
  dd if=/dev/zero of="public/bundled/$name.hdm" bs=1024 count=1232 status=none
  dd if="$tmp/$name.bin" of="public/bundled/$name.hdm" conv=notrunc status=none
done
cp games/arcade.s public/bundled/original-games.s
