#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/ep782/stills; RENDER_QUERY passes debug options; EP overrides the page
cd "$(dirname "$0")/../.."
SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ${EP:-ep782} $SC "$@" 2>&1 | grep -iv "404\|^still " | head -40
