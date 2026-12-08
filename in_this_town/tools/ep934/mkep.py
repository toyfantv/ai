#!/usr/bin/env python3
"""ep934 "How a Park Bench Becomes Girlfriend's Best Friend Proof": a remake of YouTube Short Qm0j8FZipH0 (The Gmod Player, 56.4 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions from faster-whisper word times (crash-sandbox assets/youtube/Qm0j8FZipH0/analysis/
words.json); build/ep934/mix.wav is the source's own soundtrack, untouched.   python tools/ep934/mkep.py"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Qm0j8FZipH0'
EP, D = 'ep934', 'build/ep934'
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
DUR = 56.421
J = []   # whisper splits 'one-way': join the pieces
for w in W:
    if J and w['w'][:1] in '-,': J[-1]['w'] += w['w']; J[-1]['e'] = w['e']
    else: J.append(w)
W = J
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
COL = {}
for c, ws in {'yellow': 'bench backrest curved roof sliding door smart seconds 10 3 meters her dad balloon', 'red': "half can't between head stares face knocking air pops wait", 'pink': 'date loveseat booth finally', 'blue': "girlfriend's best friend camping chair window waves one-way glass trampoline flies away", 'green': 'build high walls lift protein shake'}.items():
    for x in ws.split(): COL[x] = c
key = lambda s: re.sub(r'[.,!?;:]+$', '', s).lower()
caps = [{'text': re.sub(r'[.,!?;:]+$', '', w['w']).upper(), 'hl': '', 'hls': [['*', COL[key(w['w'])]]] if key(w['w']) in COL else None, 'color': 'white', 'start': w['s'], 'end': w['e']} for w in W]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 934, 'title': "How a Park Bench Becomes Girlfriend's Best Friend Proof", 'output': 'BENCH934_BestFriendProof.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube Qm0j8FZipH0 (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep934_how_a_park_bench_becomes_best_friend_proof.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR); print(' '.join(f"{c['start']:.2f}:{c['text']}" for c in caps))
