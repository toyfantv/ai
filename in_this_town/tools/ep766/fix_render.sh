#!/usr/bin/env bash
# re-render the old-spray frame ranges on the Intel graphics into build/ep766/fix_frames (<to> exclusive)
cd "$(dirname "$0")/../.."
export RENDER_FRAMES_DIR=build/ep766/fix_frames RENDER_SAMPLES=4 RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]'
( for r in 408-498 1071-1472 1576-1678; do node render.js frames ep766 60 ${r%-*} ${r#*-} 1 >> build/ep766/fix_p1.log 2>&1; done ) &
( for r in 2137-2223 2315-2514 2580-2880; do node render.js frames ep766 60 ${r%-*} ${r#*-} 1 >> build/ep766/fix_p2.log 2>&1; done ) &
( node render.js frames ep766 60 2880 3457 1 >> build/ep766/fix_p3.log 2>&1 ) &
wait
echo FIXDONE $(ls build/ep766/fix_frames | wc -l)
