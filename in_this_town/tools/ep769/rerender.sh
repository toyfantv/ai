#!/usr/bin/env bash
# rerender.sh <start> <end>: re-render a frame range (frames already moved out of build/ep769/frames) on the Intel graphics, three workers
cd "$(dirname "$0")/../.."
export RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' RENDER_SAMPLES=4
A=$1; B=$2; P=$(( (B - A + 2) / 3 ))
for k in 0 1 2; do s=$((A + k * P)); e=$((A + (k + 1) * P)); [ $e -gt $B ] && e=$B; node render.js frames ep769 60 $s $e 1 > build/ep769/rerender_$k.log 2>&1 & done
wait
ls build/ep769/frames | grep -c '^[0-9]*\.jpg$'
