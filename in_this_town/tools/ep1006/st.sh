#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock) -> build/ep1006/stills; RENDER_QUERY passes debug options
cd "$(dirname "$0")/../.."; SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node tools/ep1006/stills.js stills ep1006 $SC "$@" 2>&1 | grep -v -e "404" -e toNonIndexed | tail -40
