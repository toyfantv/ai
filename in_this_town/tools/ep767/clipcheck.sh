#!/usr/bin/env bash
# clipcheck.sh <tag> <alt deg|0> <t...>   the clipping review: stills of the contact moments, as shot (alt 0) or from `alt`
# degrees round each shot's look point -> build/ep767/clip/<tag>/t_<t>.jpg
cd "$(dirname "$0")/../.."
TAG=$1; ALT=$2; shift 2
mkdir -p build/ep767/clip/$TAG
if [ "$ALT" = "0" ]; then Q=""; else Q="alt=$ALT&altY=${ALTY:-0.6}"; fi
RENDER_QUERY="$Q" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep767 0.4 "$@" 2>&1 | grep -i -A5 "error" | head -20
for t in "$@"; do f=$(printf "t_%.2f.jpg" $t); cp build/ep767/stills/$f build/ep767/clip/$TAG/$f 2>/dev/null; done
