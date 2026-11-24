#!/usr/bin/env bash
# st.sh "<t1 t2 ...>" [query] [scale]  test stills on the Intel graphics -> build/ep604/stills, tiled into build/ep604/cand/sheet.jpg
cd "$(dirname "$0")/../.."
T=$1; Q=${2:-}; S=${3:-0.35}
RENDER_QUERY="$Q" RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep604 $S $T 2>&1 | grep -iv "404\|^still " | grep -i "error\|warn\|mirror\|shots\|fail" | head -12
python - "$T" <<'PY'
import sys
from PIL import Image
ts=[float(x) for x in sys.argv[1].split()]
ims=[Image.open(f'build/ep604/stills/t_{t:.2f}.jpg') for t in ts]
w,h=ims[0].size; n=len(ims); cols=min(n,6); rows=(n+cols-1)//cols
sh=Image.new('RGB',(cols*w,rows*h))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*w,(i//cols)*h))
sh.save('build/ep604/cand/sheet.jpg',quality=85); print('sheet',sh.size)
PY
