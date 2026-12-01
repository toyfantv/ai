#!/usr/bin/env python3
"""Contact sheet of Sketchfab model thumbnails (public model API, no key) to choose models by eye.
    python tools/ep769/sfthumbs.py <out.jpg> <uid> [uid ...]
Prints index, licence, faces, author and name per model; the sheet labels each tile with its index.
"""
import io, json, subprocess, sys, urllib.request, os

out, ids = sys.argv[1], sys.argv[2:]
tmp = os.path.join(os.path.dirname(out) or '.', '_sfthumbs'); os.makedirs(tmp, exist_ok=True)
files = []
for i, u in enumerate(ids):
    d = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.sketchfab.com/v3/models/{u}', headers={'User-Agent': 'model-picker'}), timeout=30))
    th = sorted(d['thumbnails']['images'], key=lambda x: abs(x['width'] - 480))[0]['url']
    p = f'{tmp}/{i:02d}.jpg'
    open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(th, headers={'User-Agent': 'model-picker'}), timeout=30).read())
    files.append(p)
    print(f"[{i}] {d['license']['label'] if d.get('license') else '?':22s} faces {d.get('faceCount')}  {d['user']['displayName']}  {d['name']}  ({u})")
cols = min(5, len(files)); rows = (len(files) + cols - 1) // cols
inp = sum([['-i', f] for f in files], [])
fc = ''.join(f'[{i}:v]scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2,drawtext=text={i}:fontcolor=yellow:fontsize=28:x=6:y=4:box=1:boxcolor=black@0.6[t{i}];'
             for i in range(len(files)))
pad = len(files)
fc += ''.join(f'[t{i}]' for i in range(len(files))) + f'xstack=inputs={len(files)}:layout=' + '|'.join(f'{(i % cols) * 320}_{(i // cols) * 180}' for i in range(len(files))) + ':fill=black[o]'
if len(files) == 1:
    fc = fc.replace('[t0]xstack=inputs=1:layout=0_0:fill=black[o]', '[t0]null[o]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', out], check=True)
print('sheet', out)
