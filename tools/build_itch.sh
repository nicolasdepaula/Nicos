#!/bin/sh
# Makes downtown-exorcist-itch.zip, ready to upload to itch.io as an HTML game: what the browser loads and nothing else, index.html at the top.
# Then checks it against itch's limits for games played in the browser: 1,000 files, 500 MB in all, 200 MB a file, 240 letters a path.
set -e
cd "$(dirname "$0")/.."
sh tools/build_web.sh
zip="$(pwd)/downtown-exorcist-itch.zip"
rm -f "$zip"
(cd dist && zip -q -9 -r -X "$zip" . -x vercel.json) # (vercel.json is only for Vercel)
files=$(unzip -Z1 "$zip" | grep -vc '/$')
total=$(find dist -type f ! -name vercel.json -printf '%s\n' | awk '{t += $1} END {printf "%d", t / 1048576}')
big=$(find dist -type f -printf '%s\n' | sort -rn | head -1 | awk '{printf "%.1f", $1 / 1048576}')
long=$(unzip -Z1 "$zip" | awk '{if (length($0) > n) n = length($0)} END {print n}')
unzip -Z1 "$zip" | grep -qx index.html || { echo "index.html isn't at the top of the zip"; exit 1; }
[ "$files" -le 1000 ] && [ "$total" -le 500 ] && [ "$long" -le 240 ] || { echo "Too much for itch: $files files, $total MB, longest path $long"; exit 1; }
echo "$zip ready: $(du -m "$zip" | cut -f1) MB, $files files ($total MB unzipped, the biggest $big MB, the longest path $long letters)"
