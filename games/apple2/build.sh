#!/bin/sh
# cc65 2.19. Disk II loads consecutive physical sectors to $0800.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp *.c *.h "$tmp/"
for id in blocks orbit prism; do
 (cd "$tmp"; cl65 -Oirs -t none --start-addr 0x0801 -o game "$id.c")
 python3 - "$tmp/game" "../../site/bundled/$id.dsk" <<'PY'
from pathlib import Path
import sys
game=Path(sys.argv[1]).read_bytes()
print(sys.argv[2],len(game))
if len(game)>4095: raise SystemExit("Exceeds boot track")
track=bytes([len(game)//256+1])+game.ljust(4095,b'\0')
disk=bytearray(143360)
for i,s in enumerate([0,7,14,6,13,5,12,4,11,3,10,2,9,1,8,15]):
    disk[256*s:256*s+256]=track[256*i:256*i+256]
Path(sys.argv[2]).write_bytes(disk)
PY
done
