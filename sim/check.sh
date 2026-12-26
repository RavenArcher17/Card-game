#!/bin/sh
# Every balance check at once: 2-4 players, starter and random decks. Takes about a minute.
cd "$(dirname "$0")/.." ; T=$(mktemp -d)
(AI=greedy N=2 CORES=1 node sim/run.js ${G:-1000} "$1" >$T/a; AI=greedy N=3 CORES=1 node sim/run.js ${G:-1000} "$1" >$T/b; AI=greedy N=4 CORES=1 node sim/run.js ${G:-1000} "$1" >$T/c) &
(AI=greedy MODE=mix N=2 CORES=1 node sim/run.js 2500 "$1" >$T/d; AI=greedy MODE=mix N=4 CORES=1 node sim/run.js 1200 "$1" >$T/e) &
AI=planner N=2 CORES=2 node sim/run.js ${P:-120} "$1" >$T/f &
wait; cat $T/a $T/b $T/c $T/f $T/d $T/e; rm -r $T
