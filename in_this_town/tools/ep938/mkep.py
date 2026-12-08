#!/usr/bin/env python3
"""ep938 "How a Window Becomes a Family Proof Pizza Drive Thru": a remake of YouTube Short rkoSbYhx6Qs on its ORIGINAL audio. One-word
captions from faster-whisper (crash-sandbox assets/youtube/rkoSbYhx6Qs/analysis/words.json); mix.wav = the source's own sound."""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/rkoSbYhx6Qs'; EP, D = 'ep938', 'build/ep938'; os.makedirs(D, exist_ok=True); DUR = 64.0
raw = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8')); W = []
K = raw[0] if isinstance(raw[0], dict) else None
for w in raw:
    if K is None: w = {'w': w[0], 's': w[1], 'e': w[2]}
    else: w = {'w': (w.get('w') or w.get('word')).strip(), 's': w.get('s', w.get('start')), 'e': w.get('e', w.get('end'))}
    if W and w['w'][:1] == '-': W[-1]['w'] += w['w']; W[-1]['e'] = w['e']
    else: W.append(w)
COL = {'yellow': 'pizza secret drive-thru arrow arrows butter dog fake asleep dummy pillow four baskets', 'cyan': 'christmas lights fan pipe sound remote control remote-control cartons egg studio hoodie smell broccoli', 'red': 'squeaks scratches sausage hunting screams hiding', 'purple': 'brother family mom dad'}
CM = {x: c for c, s in COL.items() for x in s.split()}
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
caps = []
for w in W:
    x = re.sub(r'[.,!?;:]+$', '', w['w']); c = CM.get(x.lower())
    caps.append({'text': x, 'hl': '', 'hls': [['*', c]] if c else None, 'color': 'white', 'start': w['s'], 'end': w['e']})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 938, 'title': 'How a Window Becomes a Family Proof Pizza Drive Thru', 'output': 'PIZZA938_DriveThru.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube rkoSbYhx6Qs (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep938_how_a_window_becomes_a_pizza_drive_thru.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR)
