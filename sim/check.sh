#!/bin/sh
# Every balance check at once: 2-4 players, starter and random decks. Takes under a minute.
cd "$(dirname "$0")/.." ; T=$(mktemp -d)
(AI=normal N=2 CORES=1 node sim/run.js ${G:-1000} "$1" >$T/a; AI=normal N=3 CORES=1 node sim/run.js ${G:-300} "$1" >$T/b; AI=normal N=4 CORES=1 node sim/run.js ${G:-200} "$1" >$T/c) &
(MODE=mix N=2 CORES=1 node sim/run.js 1500 "$1" >$T/d; MODE=mix N=4 CORES=1 node sim/run.js 150 "$1" >$T/e) &
AI=planner N=2 CORES=2 node sim/run.js ${P:-80} "$1" >$T/f &
wait; cat $T/a $T/b $T/c $T/f $T/d $T/e; rm -r $T
