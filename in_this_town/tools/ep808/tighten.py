#!/usr/bin/env python3
"""ep808: tighten the narration to fit ~36 s (the brief's 30-37 s) without re-generating it: each line's wav gets a
light atempo (x1.13; the calm lines already sped by narr.py are capped at x1.15 overall), pauses drop to 0.1 s (0.2 s
after the punchlines), the tail to 0.7 s; caption times in the episode json scale with the audio. Originals are kept in
build/ep808/narr/orig (re-runs start from them).
    python tools/ep808/tighten.py && python tools/tts.py episodes/ep808_your_gps_has_had_enough.json && python tools/caption_sync.py episodes/ep808_your_gps_has_had_enough.json"""
import json, os, shutil, subprocess
E = 'episodes/ep808_your_gps_has_had_enough.json'; N = 'build/ep808/narr'; O = f'{N}/orig'
os.makedirs(O, exist_ok=True)
done = {'turn1': 1.064, 'lake': 1.016, 'waiting': 1.10}             # atempo narr.py already applied (narr.log)
BEAT = {'left', 'wave', 'first', 'honk', 'waiting'}                    # a slightly longer beat after these
e = json.load(open(E, encoding='utf8'))
for i, l in enumerate(e['lines']):
    src = f'{N}/line_{i:02d}.wav'; org = f'{O}/line_{i:02d}.wav'
    if not os.path.exists(org): shutil.copy2(src, org)
    f = min(1.13, 1.15 / done.get(l['key'], 1.0))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', org, '-af', f'atempo={f:.4f}', src], check=True)
    for c in l['captions']:
        for k in ('start', 'end'):
            if k in c: c[k] = round(c[k] / f, 3)
    l['pause'] = 0.2 if l['key'] in BEAT else 0.1
    print(f"{i:2d} {l['key']:9s} x{f:.3f}")
e['tail'] = 0.7
json.dump(e, open(E, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
