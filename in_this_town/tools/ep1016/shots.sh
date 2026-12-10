#!/usr/bin/env bash
# shots.sh <tilename> <t...>: stills tiled into build/ep1016/<tilename>.jpg
cd "$(dirname "$0")/../.."; N=$1; shift; rm -f build/ep1016/stills/*; bash tools/ep1016/st.sh 1 "$@"; i=0; mkdir -p build/ep1016/tl; rm -f build/ep1016/tl/*; for t in "$@"; do f=build/ep1016/stills/t_$(printf %.2f $t).jpg; cp $f build/ep1016/tl/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i build/ep1016/tl/%03d.jpg -vf "scale=${SZ:-480}:-1,tile=${COLS:-4}x$(( (i + ${COLS:-4} - 1) / ${COLS:-4} ))" -frames:v 1 build/ep1016/$N.jpg
