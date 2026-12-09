#!/usr/bin/env bash
# shots.sh <tilename> <t...>: stills tiled into build/ep942/<tilename>.jpg
cd "$(dirname "$0")/../.."; N=$1; shift; rm -f build/ep942/stills/*; bash tools/ep942/st.sh 1 "$@"; i=0; mkdir -p build/ep942/tl; rm -f build/ep942/tl/*; for t in "$@"; do f=build/ep942/stills/t_$(printf %.2f $t).jpg; cp $f build/ep942/tl/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i build/ep942/tl/%03d.jpg -vf "scale=${SZ:-480}:-1,tile=${COLS:-4}x$(( (i + ${COLS:-4} - 1) / ${COLS:-4} ))" -frames:v 1 build/ep942/$N.jpg
