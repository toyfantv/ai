#!/usr/bin/env bash
# render.sh <ep845> [workers]: the final frames on the NVIDIA card (render.js's default GL on this PC; hold the gpu lock:
# STUDIO_OWNER=ep845 python tools/studio_lock.py acquire ep845 --lock gpu), 60 fps, 1 sample (no sub-frame accumulation: it ghosted), existing frames skipped
# -> build/<ep>/frames. The frame count comes from the episode's timeline. (Intel instead: tools/ep771/render_intel.sh.)
cd "$(dirname "$0")/../.."
EP=${1:-ep845}; K=${2:-2}
export RENDER_SAMPLES=1
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration'] * 60))")
P=$(( (N + K - 1) / K ))
for ((k = 0; k < K; k++)); do node render.js frames $EP 60 $((k * P)) $(((k + 1) * P)) 1 > build/$EP/render_$k.log 2>&1 & done
wait
ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'
