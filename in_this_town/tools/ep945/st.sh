#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock); RENDER_QUERY passes options (e.g. dbgcam)
cd "$(dirname "$0")/../.."; SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep945 $SC "$@" 2>&1 | grep -iv "404\|^still " | head -40
