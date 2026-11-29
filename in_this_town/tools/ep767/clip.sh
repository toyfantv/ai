#!/usr/bin/env bash
# clip.sh <t...>   the geometric clipping probe (?clipchk=1): every visible character's vertices against the top-rack mugs,
# the cat's body, the mugs at Mum's / the lead's mouth and the floor or the giant door's ramp (worst depth in metres), Intel graphics
cd "$(dirname "$0")/../.."
RENDER_QUERY="clipchk=1${RENDER_QUERY:+&$RENDER_QUERY}" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep767 0.25 "$@" 2>&1 | grep "CLIP\|rror"
