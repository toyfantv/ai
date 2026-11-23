#!/usr/bin/env bash
# st.sh <name> <t> [query]   one half-size still on the Intel graphics -> build/ep401/cand/<name>.jpg
cd "$(dirname "$0")/../.."
N=$1; T=$2; Q=${3:-}
RENDER_QUERY="$Q" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep401 ${SCALE:-0.5} $T 2>&1 | grep -v "404\|still " | head -8
cp build/ep401/stills/t_$(printf '%.2f' $T).jpg build/ep401/cand/$N.jpg
