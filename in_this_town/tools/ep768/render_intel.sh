#!/usr/bin/env bash
# render_intel.sh: the final frames on the Intel graphics (the GTX held by another session's render): three render.js workers,
# 60 fps, 4 sub-frames, existing frames skipped -> build/ep768/frames
cd "$(dirname "$0")/../.."
export RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' RENDER_SAMPLES=4
N=3600; P=$(( (N + 2) / 3 ))
for k in 0 1 2; do node render.js frames ep768 60 $((k * P)) $(((k + 1) * P)) 1 > build/ep768/render_intel_$k.log 2>&1 & done
wait
ls build/ep768/frames | grep -c '^[0-9]*\.jpg$'
