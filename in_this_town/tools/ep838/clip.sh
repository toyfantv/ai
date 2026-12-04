#!/usr/bin/env bash
# clip.sh <name> <near-spec> <t...>  close debug stills for the clipping check -> build/ep838/clip/<name>_<t>.jpg
cd "$(dirname "$0")/../.."
N=$1; Q=$2; shift 2
RENDER_QUERY="near=$Q&nocm=1" bash tools/ep838/st.sh 0.4 "$@" >/dev/null
for t in "$@"; do f=$(printf "build/ep838/stills/t_%.2f.jpg" $t); cp "$f" "build/ep838/clip/${N}_$t.jpg"; done
