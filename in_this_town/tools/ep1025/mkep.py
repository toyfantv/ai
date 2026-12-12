#!/usr/bin/env python3
"""ep1025 "How a Log Becomes a Raft": a remake of YouTube Short yw_E9dojmwk (HowItsBuilt, 63.44 s, 9:16) on its ORIGINAL audio.
No TTS: one-word captions mid-frame, white with a black outline, as the Short has them (the labels LASHING, CROSSBEAMS... are drawn
by the director). Word times from faster-whisper (crash-sandbox assets/youtube/yw_E9dojmwk/analysis/words.json, [w, s, e, p]).
The audio is the Short's own stream, copied by finish.py.
    python tools/ep1025/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/yw_E9dojmwk'
EP, D, DUR = 'ep1025', 'build/ep1025', 63.43
os.makedirs(D, exist_ok=True)
W = [{'w': w, 's': s, 'e': e} for w, s, e, _ in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
FIX = {'dagger': 'Daggerboards', 'boards,': None}   # the Short shows "Daggerboards" as one word
caps = []
for i, w in enumerate(W):
    c = re.sub(r"[^A-Za-z0-9']", '', w['w'])
    if w['w'].lower() in FIX:
        if FIX[w['w'].lower()] is None: caps[-1]['end'] = w['e']; continue
        c = FIX[w['w'].lower()]
    c = c[:1].upper() + c[1:]
    caps.append({'text': c, 'start': w['s'], 'end': w['e'], 'color': 'white'})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.25
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W))
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1025, 'title': 'How a Log Becomes a Raft', 'output': 'RAFT1025_LogToRaft.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube yw_E9dojmwk (HowItsBuilt): a 3D animated Short remade shot for shot in three.js on its original narration',
           'audio': f'{SRC}/yw_E9dojmwk.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]},
          open('episodes/ep1025_log_to_raft.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions')
