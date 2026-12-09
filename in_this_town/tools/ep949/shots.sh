#!/usr/bin/env bash
# shots.sh <tilename> <t...>: stills tiled into build/ep949/<tilename>.jpg
cd "$(dirname "$0")/../.."; N=$1; shift; rm -f build/ep949/stills/*; bash tools/ep949/st.sh 1 "$@"; i=0; mkdir -p build/ep949/tl; rm -f build/ep949/tl/*; for t in "$@"; do f=build/ep949/stills/t_$(printf %.2f $t).jpg; cp $f build/ep949/tl/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i build/ep949/tl/%03d.jpg -vf "scale=${SZ:-480}:-1,tile=${COLS:-4}x$(( (i + ${COLS:-4} - 1) / ${COLS:-4} ))" -frames:v 1 build/ep949/$N.jpg
