#!/usr/bin/env bash
set -euo pipefail
dest=public/bundled
mkdir -p "$dest"
# A temporary outage on raw.githubusercontent.com must not block UI updates.
# Fetch the exact same pinned Git object through Git when raw delivery fails.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
get() {
  local url="$1" output="$2" owner repo sha file cache
  if curl --fail --location --retry 2 --silent --show-error "$url" -o "$output"; then return; fi
  if [[ "$url" =~ ^https://raw.githubusercontent.com/([^/]+)/([^/]+)/([0-9a-f]{40})/(.+)$ ]]; then
    owner="${BASH_REMATCH[1]}"; repo="${BASH_REMATCH[2]}"; sha="${BASH_REMATCH[3]}"; file="${BASH_REMATCH[4]}"
    cache="$tmp/$owner-$repo-$sha"
    if [[ ! -d "$cache/.git" ]]; then
      git init -q "$cache"
      git -C "$cache" fetch --depth=1 "https://github.com/$owner/$repo.git" "$sha"
      test "$(git -C "$cache" rev-parse FETCH_HEAD)" = "$sha"
    fi
    git -C "$cache" show "$sha:$file" > "$output"
  elif [[ "$url" =~ ^https://github.com/([^/]+)/([^/]+)/archive/([0-9a-f]{40})\.tar\.gz$ ]]; then
    owner="${BASH_REMATCH[1]}"; repo="${BASH_REMATCH[2]}"; sha="${BASH_REMATCH[3]}"
    cache="$tmp/$owner-$repo-$sha"
    if [[ ! -d "$cache/.git" ]]; then
      git init -q "$cache"
      git -C "$cache" fetch --depth=1 "https://github.com/$owner/$repo.git" "$sha"
      test "$(git -C "$cache" rev-parse FETCH_HEAD)" = "$sha"
    fi
    git -C "$cache" archive --format=tar.gz --prefix="$repo-$sha/" "$sha" > "$output"
  else
    return 1
  fi
}
# Only the pinned, openly licensed operating system and two verified source
# projects are included. No candidate game archives are downloaded.
elks=c49f2cf8c6da91fd178d54ecd250a8a09590382c
get https://github.com/ghaerr/elks/releases/download/v0.9.0/fd1232-pc98.img "$dest/elks.hdm"
echo "df104872dcf98e89eaefa8ead4a2d8e67f78792f70c56875c9ef4cccbeb109f9  $dest/elks.hdm" | sha256sum -c -
get "https://raw.githubusercontent.com/ghaerr/elks/$elks/LICENSE" "$dest/ELKS-LICENSE.txt"
get "https://github.com/ghaerr/elks/archive/$elks.tar.gz" "$dest/elks-source.tar.gz"
tar -tzf "$dest/elks-source.tar.gz" >/dev/null
microef=18ffa944d145289d987fc1e2b6dbe02de944786b
get "https://raw.githubusercontent.com/tyama501/microef/$microef/MICROEF.BAS" "$dest/microef.bas"
test "$(git hash-object "$dest/microef.bas")" = 22842880d6f67b66e6f753edbd17d34586e89ca0
get "https://raw.githubusercontent.com/tyama501/microef/$microef/LICENSE" "$dest/MICROEF-LICENSE.txt"
hello=4f1ea8e8d3196d4f2b53b17d9ac08e38d43df247
get "https://raw.githubusercontent.com/TakedaHiromasa/HelloWorld-PC98/$hello/src/hello98.TFD" "$dest/hello98.hdm"
test "$(git hash-object "$dest/hello98.hdm")" = 79d69481619416e16ce95d884696a2bf4ad901ac
get "https://raw.githubusercontent.com/TakedaHiromasa/HelloWorld-PC98/$hello/src/hello98.nas" "$dest/hello98.nas"
get "https://raw.githubusercontent.com/TakedaHiromasa/HelloWorld-PC98/$hello/LICENSE" "$dest/HELLO98-LICENSE.txt"
test "$(wc -c < "$dest/hello98.hdm")" = 1261568
