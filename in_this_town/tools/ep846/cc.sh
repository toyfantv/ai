#!/usr/bin/env bash
# cc.sh <tag> <t> <query>   one still with a debug query -> build/ep846/cc_<tag>.jpg
cd "$(dirname "$0")/../.."
RENDER_QUERY="$3" bash tools/ep846/st.sh ep846 0.4 $2 | grep -v "^\[page\] \(diner\|billboard\|coupe\|seat\|T \|shots\|mids\)"
f=$(printf "build/ep846/stills/t_%.2f.jpg" $2); mv -f $f build/ep846/cc_$1.jpg
