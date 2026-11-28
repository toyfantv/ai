#!/usr/bin/env bash
# sheet.sh <scale> <t...>: stills on the Intel graphics (no gpu lock) -> build/ep741/stills, and a contact sheet of exactly those -> build/ep741/sheet.jpg
cd "$(dirname "$0")/../.."
SC=$1; shift
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep741 $SC "$@" 2>&1 | grep -v "toNonIndexed\|404\|^still " | grep -iE "error|exception|T \{|warn" | head -20
args=""; n=0; for t in "$@"; do f=$(printf "build/ep741/stills/t_%.2f.jpg" $t); [ -f $f ] && { args="$args -i $f"; n=$((n+1)); }; done
cols=$(( n < 7 ? n : 7 )); rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y $args -filter_complex "$(for i in $(seq 0 $((n-1))); do echo -n "[$i]scale=270:480,drawtext=text='$(echo "$@" | cut -d' ' -f$((i+1)))':x=8:y=8:fontsize=28:fontcolor=yellow:box=1:boxcolor=black[v$i];"; done)$(for i in $(seq 0 $((n-1))); do echo -n "[v$i]"; done)xstack=inputs=$n:layout=$(python -c "print('|'.join(f'{(i%$cols)*270}_{(i//$cols)*480}' for i in range($n)))"):fill=black" -frames:v 1 build/ep741/sheet.jpg
echo "sheet: $n stills"
