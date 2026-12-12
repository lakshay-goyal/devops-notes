#!/bin/sh
# Type-check + validate only the given chapter files. Usage: sh scripts/check.sh src/content/sd/05-x.ts [...]
cd "$(dirname "$0")/.."
npx tsc --noEmit --strict --skipLibCheck --target es2022 --module esnext --moduleResolution bundler "$@" && echo "tsc OK"
for f in "$@"; do node scripts/validate.mjs "$f"; done
