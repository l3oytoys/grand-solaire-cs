#!/bin/bash
# usage: ab.sh <tag> <mode> <net> <n> <treeA>:<portA> <treeB>:<portB>   alternating A,B,A,B... one harness run each
S=$(dirname "$(readlink -f "$0")"); TAG=$1 MODE=$2 NET=$3 N=$4; shift 4
for i in $(seq 1 $N); do for tp in "$@"; do t=${tp%%:*}; p=${tp##*:}
  RUNIDX=$i node $S/harness.mjs http://localhost:$p $MODE 1 $NET > $S/results/$TAG-$t-$i.json 2> $S/results/$TAG-$t-$i.err || echo "run failed $TAG $t $i"
done; done
node $S/agg.mjs $TAG "$@"
