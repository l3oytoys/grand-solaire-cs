#!/bin/bash
# usage: mktree.sh <name> <git-rev|WORK>  -> trees/<name>: that revision of this repository, instrumented, node_modules linked
set -e; S=$(dirname "$(readlink -f "$0")"); R=$(git -C "$S" rev-parse --show-toplevel); D=$S/trees/$1
rm -rf "$D"; mkdir -p "$D"
if [ "$2" = WORK ]; then (cd $R && git ls-files -co --exclude-standard | grep -v '^node_modules/' | tar -cf - -T -) | tar -xf - -C "$D"; else git -C $R archive "$2" | tar -x -C "$D"; fi
ln -s $R/node_modules "$D/node_modules"
node $S/instrument.mjs "$D/public/index.html"
