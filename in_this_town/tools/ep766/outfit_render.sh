#!/usr/bin/env bash
# re-render the frames the crush is in (build/ep766/outfit_ranges.txt, from the ?vis=1 probe) on the Intel graphics
# into build/ep766/outfit_frames (<to> exclusive), three processes
cd "$(dirname "$0")/../.."
unset RENDER_QUERY
export RENDER_FRAMES_DIR=build/ep766/outfit_frames RENDER_SAMPLES=4 RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]'
go() { log=$1; shift; for r in "$@"; do node render.js frames ep766 60 ${r%-*} ${r#*-} 1 >> build/ep766/$log.log 2>&1; done; }
go out_p1 0-297 405-501 575-675 &
go out_p2 675-759 816-952 1068-1263 1573-1652 &
go out_p3 1652-1682 2724-2736 2790-2961 3021-3171 3453-3583 &
wait
echo OUTDONE $(ls build/ep766/outfit_frames | wc -l)
