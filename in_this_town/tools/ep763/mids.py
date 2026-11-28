"""mids.py: run one tiny still, read the shot list from the console, write build/ep763/dbg/mids.txt (one time per shot)"""
import re, subprocess, os, json
env = dict(os.environ, RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]')
out = subprocess.run('node render.js stills ep763 0.1 0.5 2>&1', shell=True, capture_output=True, text=True, env=env, encoding='utf-8', errors='replace').stdout
sh = []; T = {}
for line in out.splitlines():
    if line.startswith('[page] shots '): sh += [(n, float(t)) for n, t in re.findall(r'(\w+):([\d.]+)', line[13:])]
    if line.startswith('[page] T '): T.update({k: float(v) for k, v in re.findall(r'(\w+):([\d.]+)', line[9:])})
ends = [t for _, t in sh[1:]] + [62.0]
mids = [(n, round((t + e) / 2, 2), t, e) for (n, t), e in zip(sh, ends)]
json.dump({'shots': mids, 'T': T}, open('build/ep763/dbg/shots.json', 'w'), indent=0)
for n, m, t, e in mids: print(f'{n:10s} {t:6.2f}-{e:6.2f} ({e-t:4.2f})  mid {m}')
