#!/usr/bin/env python3
"""ep1017 "Living Next To A Highway Will Make You Rich!": a remake of YouTube Short 8AzHya92uTQ (fiddydinky, 25.02 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions as the original shows them, from faster-whisper word times
(crash-sandbox assets/youtube/8AzHya92uTQ/analysis/words.json). The audio is the Short's own stream, copied by finish.py.
    python tools/ep1017/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/8AzHya92uTQ'
EP, D, DUR = 'ep1017', 'build/ep1017', 25.02
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
caps = [{'text': w['w'], 'start': w['s'], 'end': w['e'], 'color': 'white'} for w in W]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.7 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = [l for l in re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W))]
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1017, 'title': 'Living Next To A Highway Will Make You Rich!', 'output': 'HWY1017_HighwayRich.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube 8AzHya92uTQ (fiddydinky): a 3D animated Short remade shot for shot in three.js on its original soundtrack',
           'audio': f'{SRC}/8AzHya92uTQ.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]},
          open('episodes/ep1017_highway_rich.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions')
