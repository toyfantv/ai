#!/usr/bin/env python3
"""ep1021 "How a Shed Becomes Alcatraz": a remake of YouTube Short 8h033m3Wfr4 (Liam3d, 57.56 s, 9:16) on its ORIGINAL audio.
No TTS: two-word caption groups in the middle of the frame, the spoken word coloured (the colour changes word to word), as the
Short has them; from faster-whisper word times (crash-sandbox assets/youtube/8h033m3Wfr4/analysis/words.json, [w, s, e, p]).
The audio is the Short's own stream, copied by finish.py.
    python tools/ep1021/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/8h033m3Wfr4'
EP, D, DUR = 'ep1021', 'build/ep1021', 57.56
os.makedirs(D, exist_ok=True)
W = [{'w': w, 's': s, 'e': e} for w, s, e, _ in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
for w in W: w['c'] = re.sub(r"[^A-Za-z0-9']", '', w['w']).upper()
groups, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) == 2 or re.search(r'[.!?,]$', w['w']) or len(w['c']) > 11: groups.append(cur); cur = []
if cur: groups.append(cur)
COLS = ['yellow', 'green', 'red', 'pink', 'cyan', 'purple']
caps, k = [], 0
for g in groups:
    text = ' '.join(x['c'] for x in g)
    for i, w in enumerate(g):
        ph = (' ' + w['c']) if i else (w['c'] + (' ' if len(g) > 1 else ''))
        if len(g) == 1: ph = '*'
        caps.append({'text': text, 'start': w['s'], 'end': w['e'], 'color': 'white', 'hls': [[ph, COLS[k % len(COLS)]]]}); k += 1
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W))
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1021, 'title': 'How a Shed Becomes Alcatraz', 'output': 'ALCA1021_ShedToAlcatraz.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube 8h033m3Wfr4 (Liam3d): a 3D animated Short remade shot for shot in three.js on its original narration',
           'audio': f'{SRC}/8h033m3Wfr4.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]},
          open('episodes/ep1021_shed_to_alcatraz.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions'); print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps[::2]))
