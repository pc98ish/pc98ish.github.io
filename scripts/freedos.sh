#!/usr/bin/env bash
set -euo pipefail
dest=public/bundled
mkdir -p "$dest"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
get(){ curl --fail --location --retry 3 --silent --show-error "$1" -o "$2"; }
get 'https://github.com/lpproj/fdkernel/releases/download/test-20220120-cherrypick/fd98_2hd144_20220123.zip' "$tmp/fd98.zip"
echo "ad12a889bae25dde5be566fccc44188f21762e241b7ff14ced3d2eac5114f5fa  $tmp/fd98.zip" | sha256sum -c -
get 'https://bauxite.sakura.ne.jp/software/dos/fdkernel/f2xms003r1_nec98_20160724.zip' "$dest/fdxms286-source.zip"
echo "30f84f28be37536be6e496cbcb52e0f6dc6c092ae95a838f81e7e9b3849c6d61  $dest/fdxms286-source.zip" | sha256sum -c -
get 'https://github.com/lpproj/fdkernel/archive/679eda7eeeac6cc68bad4d3ff9b055e672529731.tar.gz' "$dest/fdkernel-source.tar.gz"
get 'https://github.com/lpproj/freecom_dbcs2/archive/86a1a89eadbc14d8ff3f52e62dc51e98210de216.tar.gz' "$dest/freecom-source.tar.gz"
tar -tzf "$dest/fdkernel-source.tar.gz" >/dev/null
tar -tzf "$dest/freecom-source.tar.gz" >/dev/null
node scripts/make-freedos.mjs "$tmp/fd98.zip" "$dest/fdxms286-source.zip"
cp scripts/make-freedos.mjs "$dest/make-freedos.mjs"
