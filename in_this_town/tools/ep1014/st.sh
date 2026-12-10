#!/usr/bin/env bash
# st.sh <scale> <t...>   stills on the Intel graphics (no gpu lock); EP / RENDER_QUERY pass options. Own copy of render.js: long timeouts
cd "$(dirname "$0")/../.."; SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node tools/ep1014/stills.js stills ${EP:-ep1014} $SC "$@" 2>&1 | grep -iv "404" | head -60
