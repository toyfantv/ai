#!/usr/bin/env bash
# survey.sh <scale> [frac]: one still per shot (at frac of each shot, default 0.5) -> build/ep761/survey.jpg (needs build/ep761/log.txt from a previous run for the shot list)
cd "$(dirname "$0")/../.."
SC=${1:-0.25}; FR=${2:-0.5}
TS=$(python - "$FR" <<'PY'
import re,sys
fr=float(sys.argv[1])
s=open('build/ep761/log.txt',encoding='utf8',errors='ignore').read()
sh=[(a,float(b)) for ln in re.findall(r'shots (.*)',s) for a,b in re.findall(r'(\w+):([\d.]+)',ln)]
end=61.8; out=[]
for i,(n,t) in enumerate(sh):
    t1=sh[i+1][1] if i+1<len(sh) else end
    out.append('%.2f'%(t+(t1-t)*fr))
print(' '.join(out))
PY
)
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep761 $SC $TS > build/ep761/log.txt 2>&1
grep -i "error\|warn\b" build/ep761/log.txt | grep -v 404 | head
python tools/ep761/sheet.py survey 12 $TS
echo $TS
