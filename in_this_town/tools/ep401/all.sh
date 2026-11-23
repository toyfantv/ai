#!/usr/bin/env bash
# all.sh <tag> [query]   one still of every shot (Intel graphics, one browser run) -> cand/<tag>_a.jpg, _b.jpg sheets
cd "$(dirname "$0")/../.."
TAG=$1; Q=${2:-}
TS="0.30 1.60 4.00 7.20 9.90 13.00 15.20 18.80 20.50 22.50 23.90 25.80 27.60 30.40 33.00 36.80 40.40 41.60 44.20 46.20 48.00 49.70 51.20 53.00 54.30 56.00 57.40 59.40 61.30 62.60"
RENDER_QUERY="$Q" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep401 ${SCALE:-0.4} $TS 2>&1 | grep -v "404\|still " | head -8
F=""; for t in $TS; do F="$F build/ep401/stills/t_$t.jpg"; done
set -- $F
python build/ep401/sheet.py build/ep401/cand/${TAG}_a.jpg 5 "${@:1:15}"
python build/ep401/sheet.py build/ep401/cand/${TAG}_b.jpg 5 "${@:16:15}"
