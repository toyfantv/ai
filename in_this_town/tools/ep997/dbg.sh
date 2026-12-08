#!/usr/bin/env bash
# dbg.sh name t x,y,z,lx,ly,lz,fov ... : clip-check stills from a free camera (set metres) -> build/ep997/dbg/<name>.jpg
cd "$(dirname "$0")/../.."; mkdir -p build/ep997/dbg
while [ $# -ge 3 ]; do RENDER_QUERY="dbgcam=$3" bash tools/ep997/st.sh 0.35 $2 >/dev/null; cp build/ep997/stills/t_$(printf %.2f $2).jpg build/ep997/dbg/$1.jpg; shift 3; done
