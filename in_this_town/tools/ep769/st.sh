#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/ep769/stills; RENDER_QUERY passes debug options
cd "$(dirname "$0")/../.."
SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep769 $SC "$@" 2>&1 | grep -iv -e "404" -e "^still " -e "toNonIndexed" -e "acnh .*clips" | head -60
