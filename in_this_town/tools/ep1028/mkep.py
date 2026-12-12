#!/usr/bin/env python3
"""ep1028 "Don't Give Your Alien Cat Food": a remake of YouTube Short 44jEbNYP4y0 (codebruh, 101.47 s, 9:16) on its ORIGINAL audio.
No TTS. Captions as the Short has them: one or two words at a time, white lowercase with a dark outline, low-middle of the frame;
from faster-whisper word times (crash-sandbox assets/youtube/44jEbNYP4y0/analysis/words.json, [w, s, e, p]). The audio is the
Short's own stream, copied by finish.py.
    python tools/ep1028/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/44jEbNYP4y0'
EP, D, DUR = 'ep1028', 'build/ep1028', 101.47
os.makedirs(D, exist_ok=True)
W = [{'w': w, 's': s, 'e': e} for w, s, e, _ in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
FIX = {'.m.,': 'a.m.', 'jello.': 'jell-o.'}
out = []
for w in W:   # "a" ".m.," -> "a.m."
    if w['w'] == '.m.,' and out and out[-1]['w'] == 'a': out[-1]['w'] = 'a.m.'; out[-1]['e'] = w['e']; continue
    w['w'] = FIX.get(w['w'], w['w']); out.append(w)
W = out
for w in W: w['c'] = re.sub(r"[,.!?]+$", '', w['w']).lower() if w['w'] != 'a.m.' else 'a.m'
for w in W:
    if w['c'] in ('suv',): w['c'] = 'suv'
groups, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) == 2 or re.search(r'[.!?,]$', w['w']) or len(w['c']) > 8: groups.append(cur); cur = []
if cur: groups.append(cur)
caps = [{'text': ' '.join(x['c'] for x in g), 'start': g[0]['s'], 'end': g[-1]['e'], 'color': 'white'} for g in groups]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W))
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1028, 'title': "Don't Give Your Alien Cat Food", 'output': 'ALIEN1028_AlienCatFood.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube 44jEbNYP4y0 (codebruh): a 3D animated Short remade shot for shot in three.js on its original narration and music',
           'audio': f'{SRC}/44jEbNYP4y0.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]},
          open('episodes/ep1028_alien_cat_food.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions'); print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
