#!/usr/bin/env bash
# clip.sh <t...>   the clipping probe (cast + contact props inside a set box, the mattress or the nightstand) on the Intel graphics
cd "$(dirname "$0")/../.."
RENDER_QUERY="clipchk=1${RENDER_QUERY:+&$RENDER_QUERY}" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep764 0.25 "$@" 2>&1 | grep "CLIP\|rror"
