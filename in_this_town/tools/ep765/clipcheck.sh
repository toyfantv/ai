#!/usr/bin/env bash
# clipcheck.sh <tag> <orbit or -> t...   stills at the shot camera ('-') or orbited (deg,k,dy) -> build/ep765/clip/<tag>_<t>.jpg
cd "$(dirname "$0")/../.."
TAG=$1; OR=$2; shift 2
mkdir -p build/ep765/clip
if [ "$OR" = "-" ]; then bash tools/ep765/st.sh 0.4 "$@" >/dev/null; else RENDER_QUERY="orbit=$OR" bash tools/ep765/st.sh 0.4 "$@" >/dev/null; fi
for t in "$@"; do cp build/ep765/stills/t_$(printf '%.2f' $t).jpg build/ep765/clip/${TAG}_$(printf '%.2f' $t).jpg; done
