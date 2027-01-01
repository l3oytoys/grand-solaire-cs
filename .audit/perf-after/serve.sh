#!/bin/bash
# usage: serve.sh <tree> <port>  -> fresh copy of golden state, wrangler dev in background; prints pid. Log in logs/<tree>-<port>.log
S=$(dirname "$(readlink -f "$0")"); D=$S/trees/$1; ST=$S/state/$1-$2
rm -rf "$ST"; mkdir -p $S/state $S/logs; cp -r $S/golden "$ST"
cd "$D" && setsid npx wrangler dev --local --port $2 --persist-to "$ST" > $S/logs/$1-$2.log 2>&1 &
for i in $(seq 1 120); do grep -q "Ready on" $S/logs/$1-$2.log 2>/dev/null && break; sleep 1; done
grep -q "Ready on" $S/logs/$1-$2.log && echo "ready $1 on $2" || { echo "FAILED $1"; tail $S/logs/$1-$2.log; }
