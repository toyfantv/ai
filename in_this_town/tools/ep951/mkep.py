#!/usr/bin/env python3
"""ep951 "Why Do Drummers Cut a Hole in a Brand-New Drum?": a remake of YouTube Short 6fD_fCZGPmo (FlashIQ, 21.55 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions as the original has them (white, bold italic), from faster-whisper word times
(crash-sandbox assets/youtube/6fD_fCZGPmo/analysis/words.json). The audio is the Short's own stream, copied by finish.py.
    python tools/ep951/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/6fD_fCZGPmo'
EP, D, DUR = 'ep951', 'build/ep951', 21.55
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
HL = {'yellow': 'hole port mic', 'red': 'melt cleaner'}
HL = {x: k for k, v in HL.items() for x in v.split()}
caps = []
for w in W:
    t = re.sub(r'[.,!?;:]+$', '', w['w']).upper()
    c = {'text': t, 'start': w['s'], 'end': w['e'], 'color': 'white'}
    k = HL.get(t.lower())
    if k: c['hls'] = [['*', k]]
    caps.append(c)
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 951, 'title': 'Why Do Drummers Cut a Hole in a Brand-New Drum?', 'output': 'DRUM951_PortHole.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 6fD_fCZGPmo (FlashIQ): real footage remade as an animated explainer, shot for shot, on its original soundtrack', 'audio': f'{SRC}/6fD_fCZGPmo.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep951_why_drummers_cut_a_hole_in_a_new_drum.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions', DUR); print(' '.join(f"{c['start']:.2f}:{c['text']}" for c in caps))
