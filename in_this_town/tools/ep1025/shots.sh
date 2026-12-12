#!/usr/bin/env bash
# shots.sh <tilename> <t...>: stills tiled into build/ep1025/<tilename>.jpg
cd "$(dirname "$0")/../.."; N=$1; shift; rm -f build/ep1025/stills/*; bash tools/ep1025/st.sh 1 "$@"; i=0; mkdir -p build/ep1025/tl; rm -f build/ep1025/tl/*; for t in "$@"; do f=build/ep1025/stills/t_$(printf %.2f $t).jpg; cp $f build/ep1025/tl/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i build/ep1025/tl/%03d.jpg -vf "scale=${SZ:-480}:-1,tile=${COLS:-4}x$(( (i + ${COLS:-4} - 1) / ${COLS:-4} ))" -frames:v 1 build/ep1025/$N.jpg
