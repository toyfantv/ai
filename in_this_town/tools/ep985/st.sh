#!/usr/bin/env bash
# st.sh <episode> <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/<episode>/stills + sheet.jpg
cd "$(dirname "$0")/../.."
EP=$1; SC=$2; shift 2
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills $EP $SC "$@" 2>&1 | grep -v "status of 404\|^still " | head -40
python -I tools/ep985/sheet.py $EP "$@"
