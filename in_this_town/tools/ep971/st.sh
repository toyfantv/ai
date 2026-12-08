#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/ep971/stills; RENDER_QUERY passes debug options; EP=other episode
cd "$(dirname "$0")/../.."
SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' timeout 900 node render.js stills ${EP:-ep971} $SC "$@" 2>&1 | grep -iv "status of 404\|^still " | head -40
