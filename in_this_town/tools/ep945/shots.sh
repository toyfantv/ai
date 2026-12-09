#!/usr/bin/env bash
# shots.sh <tilename> <t...>: stills tiled into build/ep945/<tilename>.jpg
cd "$(dirname "$0")/../.."; N=$1; shift; rm -f build/ep945/stills/*; bash tools/ep945/st.sh ${SCALE:-0.5} "$@"; i=0; mkdir -p build/ep945/tl; rm -f build/ep945/tl/*; for t in "$@"; do f=build/ep945/stills/t_$(printf %.2f $t).jpg; cp $f build/ep945/tl/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i build/ep945/tl/%03d.jpg -vf "scale=${SZ:-360}:-1,tile=${COLS:-5}x$(( (i + ${COLS:-5} - 1) / ${COLS:-5} ))" -frames:v 1 build/ep945/$N.jpg
