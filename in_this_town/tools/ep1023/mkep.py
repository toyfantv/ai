#!/usr/bin/env python3
"""ep1023 "Can a Bullet Kill a Crocodile?": a remake of YouTube Short AtPy447-jNw (ZipStories, 21.92 s, 9:16) on its ORIGINAL audio.
No TTS: one-word white captions in the middle of the frame, as the Short has them, from faster-whisper word times
(crash-sandbox assets/youtube/AtPy447-jNw/analysis/words.json, [w, s, e, p]). The audio is the Short's own stream, copied by finish.py.
    python tools/ep1023/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/AtPy447-jNw'
EP, D, DUR = 'ep1023', 'build/ep1023', 21.92
os.makedirs(D, exist_ok=True)
W = [{'w': w, 's': s, 'e': e} for w, s, e, _ in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
# whisper split "low-caliber" into "low" + "-caliber"
for a, b in zip(W, W[1:]):
    if b['w'].startswith('-'): b['w'] = b['w'][1:]
caps = [{'text': w['w'], 'start': w['s'], 'end': w['e'], 'color': 'white'} for w in W]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.7 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W).replace('low caliber', 'low-caliber'))
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1023, 'title': 'Can a Bullet Kill a Crocodile?', 'output': 'CROC1023_BulletCrocodile.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube AtPy447-jNw (ZipStories): a 3D animated animal-facts Short remade shot for shot in three.js on its original narration',
           'audio': f'{SRC}/AtPy447-jNw.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]},
          open('episodes/ep1023_bullet_crocodile.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions'); print(lines)
