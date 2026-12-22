#!/bin/sh
# Copies what the browser loads (and nothing else) into dist/, ready to host as a static site (Vercel, Netlify, any web server).
# Vercel runs this itself (vercel.json); run it by hand to deploy dist/ with the Vercel CLI or upload it anywhere.
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist
cp -R index.html manifest.webmanifest assets css js dist/
# `sh tools/build_web.sh preview` adds the story still being written (wip/): open it with ?wip. Never for players: it's full of spoilers
if [ "$1" = preview ]; then cp -R wip dist/; fi
cp tools/vercel.dist.json dist/vercel.json
echo "dist/ ready: $(du -sh dist | cut -f1)"
