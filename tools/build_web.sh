#!/bin/sh
# Copies what the browser loads (and nothing else) into dist/, ready to host as a static site (Vercel, Netlify, any web server).
# Vercel runs this itself (vercel.json); run it by hand to deploy dist/ with the Vercel CLI or upload it anywhere.
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist
cp -R index.html manifest.webmanifest assets css js dist/
cp tools/vercel.dist.json dist/vercel.json
echo "dist/ ready: $(du -sh dist | cut -f1)"
