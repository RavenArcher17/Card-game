#!/bin/sh
# Turns the pictures in one or more WORK_FOLDER/png into small files for the game, and lists them in app/js/painted.js.
#   sh pack.sh WORK_FOLDER [WORK_FOLDER ...]
# Two pictures share a file, one above the other: a Folk's day and night, or two other cards. (The place the game is shared from takes at most 256 files.)
cd "$(dirname "$0")/.." && mkdir -p app/pics && python3 art/pack.py "$@"
