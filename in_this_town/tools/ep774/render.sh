#!/usr/bin/env bash
# render_intel.sh <ep774>: the final frames (Intel graphics by default; RENDER_GL_ARGS with --force_high_performance_gpu under the gpu lock = the GTX 1060): three render.js workers, 60 fps,
# 4 sub-frames, existing frames skipped -> build/<ep>/frames. The frame count comes from the episode's timeline.
cd "$(dirname "$0")/../.."
EP=${1:-ep774}
export RENDER_GL_ARGS=${RENDER_GL_ARGS:-'["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]'} RENDER_SAMPLES=4
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration'] * 60))")
P=$(( (N + 2) / 3 ))
for k in 0 1 2; do node render.js frames $EP 60 $((k * P)) $(((k + 1) * P)) 1 > build/$EP/render_intel_$k.log 2>&1 & done
wait
ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'
