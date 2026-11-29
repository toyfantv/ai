#!/usr/bin/env bash
# dbg.sh <name> <t> <x,y,z,lx,ly,lz,fov> : one debug-camera still -> build/ep765/dbg_<name>.jpg
cd "$(dirname "$0")/../.."
RENDER_QUERY="dbgcam=$3" bash tools/ep765/st.sh ${SC:-0.4} $2 >/dev/null
cp build/ep765/stills/t_$(printf '%.2f' $2).jpg build/ep765/dbg_$1.jpg
