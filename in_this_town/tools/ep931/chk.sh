#!/usr/bin/env bash
# chk.sh <t> <dbgcam> <name>: a debug-camera still -> build/ep931/chk/<name>.jpg
cd "$(dirname "$0")/../.."
RENDER_QUERY="noov=1&dbgcam=$2" bash tools/ep931/st.sh 0.4 $1 >/dev/null; cp build/ep931/stills/t_$(printf %.2f $1).jpg build/ep931/chk/$3.jpg
