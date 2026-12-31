#!/bin/bash
# Run from repository root with Zig 0.13 and Musashi 313ebf1bd9f4d0d93341eb5ce21fd8a119e9dbdd
set -eu
root=$PWD
tmp=$(mktemp -d)
cp -r "$1"/{m68k*,softfloat} "$tmp/"
cd "$tmp"
gcc m68kmake.c -o gen
./gen
# 68000 only. No MMU/FPU or external bus errors on this flat memory bus.
sed -i '/^#include "m68kfpu.c"/d; /^#include "m68kmmu.h"/d' m68kcpu.c
cat >setjmp.h <<'HEADER'
#pragma once
typedef int jmp_buf;
#define setjmp(b) 0
#define longjmp(b,n) __builtin_trap()
HEADER
zig cc -target wasm32-wasi -O3 -I. -mexec-model=reactor -s -Wl,--no-entry -Wl,--export=boot -Wl,--export=step \
 -DM68K_EMULATE_{010,EC020,020,030,040,PMMU}=0 m68kcpu.c m68kops.c "$root/games/m68k/cpu.c" -o "$root/site/m68k/cpu.wasm"
