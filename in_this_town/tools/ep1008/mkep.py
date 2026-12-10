#!/usr/bin/env python3
"""ep1008 "Gotham Chess mates you in real life": a remake of YouTube Short vx7hLjIz9dw (fiddydinky, 23.27 s, 9:16) on its ORIGINAL
audio. No TTS: three-word caption groups with the spoken word in yellow, as the original has them, from faster-whisper word times
(crash-sandbox assets/youtube/vx7hLjIz9dw/analysis/words.json). Swears censored with one * (f*cking). The audio is the Short's own
stream, copied by finish.py.
    python tools/ep1008/mkep.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/vx7hLjIz9dw'
EP, D, DUR = 'ep1008', 'build/ep1008', 23.27
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
CENSOR = {'fucking': 'f*cking'}
for w in W:
    core = re.sub(r'[^A-Za-z]', '', w['w']).lower()
    if core in CENSOR: w['w'] = w['w'].lower().replace(core, CENSOR[core])
# the original's groups: three words, a group also ends at a sentence or clause end
groups, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) == 3 or re.search(r'[.!?]$', w['w']): groups.append(cur); cur = []
if cur: groups.append(cur)
caps = []
for g in groups:
    text = ' '.join(x['w'] for x in g)
    for i, w in enumerate(g):
        # a highlight phrase that occurs once in the group (a lone "a" or "you" needs its neighbours' spaces)
        cands = [w['w'], w['w'] + ' ', ' ' + w['w'], ' ' + w['w'] + ' ']
        ph = next((c for c in cands if text.count(c) == 1 and (c.strip() == w['w'])), w['w'])
        # make sure the first occurrence is this word
        idx = sum(len(x['w']) + 1 for x in g[:i]); 
        if text.find(ph) != idx - (1 if ph.startswith(' ') else 0): ph = next((c for c in cands if text.find(c) == idx - (1 if c.startswith(' ') else 0)), ph)
        caps.append({'text': text, 'start': w['s'], 'end': w['e'], 'color': 'white', 'hls': [[ph, 'yellow']]})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines = [l for l in re.split(r'(?<=[.!?])\s+', ' '.join(w['w'] for w in W))]
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': l, 'start': 0, 'end': 0, 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 1008, 'title': 'Gotham Chess mates you in real life', 'output': 'CHESS1008_CheekyBoy.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube vx7hLjIz9dw (fiddydinky): a 3D animated Short remade shot for shot in three.js on its original soundtrack; the streamer is a generic stand-in', 'audio': f'{SRC}/vx7hLjIz9dw.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l} for l in lines]}, open('episodes/ep1008_gotham_chess_mates_you.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions'); print(' | '.join(f"{c['start']:.2f} {c['text']} [{c['hls'][0][0]}]" for c in caps))
