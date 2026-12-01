#!/usr/bin/env bash
# st.sh <ep769|ep770> <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/<ep>/stills; RENDER_QUERY passes debug options
cd "$(dirname "$0")/../.."
EP=$1; SC=$2; shift 2
mkdir -p build/$EP
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills $EP $SC "$@" 2>&1 | grep -iv -e "404" -e "^still " -e "toNonIndexed" -e "acnh .*clips" | head -60
