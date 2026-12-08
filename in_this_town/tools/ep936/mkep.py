#!/usr/bin/env python3
"""ep936 "How a Dresser Becomes a Lil Bro Proof Fortress": a remake of YouTube Short 5diqvWgGTug (The Gmod Player, 64 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions from faster-whisper word times (crash-sandbox assets/youtube/5diqvWgGTug/analysis/
words.json); build/ep936/mix.wav is the source's own soundtrack, untouched.   python tools/ep936/mkep.py"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/5diqvWgGTug'
EP, D = 'ep936', 'build/ep936'
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
DUR = 63.941
J = []   # whisper splits 'anti-flash' and '1,000': join the pieces
for w in W:
    if J and w['w'][:1] in '-,': J[-1]['w'] += w['w']; J[-1]['e'] = w['e']
    else: J.append(w)
W = J
out = []
for w in W:   # heard wrong, or one word on screen
    b = re.sub(r"[.,]", "", w['w'])
    if b == "Here's": w['w'] = 'hears'
    if b == 'VI': w['w'] = w['w'].replace('VI', '6')
    if b == 'm' and out and out[-1]['w'] == 'a': out[-1]['w'] = 'AM'; out[-1]['e'] = w['e']; continue
    if b == 'proof' and out and out[-1]['w'] == 'Bro': out[-1]['w'] = 'Bro-proof'; out[-1]['e'] = w['e']; continue
    out.append(w)
W = out
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
caps = [{'text': re.sub(r'[.,!?;:]+$', '', w['w']), 'hl': '', 'hls': None, 'color': 'white', 'start': w['s'], 'end': w['e']} for w in W]
HL = {'yellow': 'dresser PS5 slamming slides brackets bar castle gate studio rubber window saw hinges bookshelf controller snuck day bed', 'cyan': 'bro-proof gap light disappear hiding branch GTA 6', 'red': '2 am police siren book dead sealed him', 'purple': 'mom'}
HL = {x.lower(): k for k, v in HL.items() for x in v.split()}
for c in caps:
    c['text'] = c['text'].replace('a.m', 'AM'); k = HL.get(c['text'].lower())
    if k: c['hls'] = [['*', k]]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 936, 'title': 'How a Dresser Becomes a Lil Bro Proof Fortress', 'output': 'DRESSER936_LilBroFortress.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 5diqvWgGTug (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep936_how_a_dresser_becomes_a_lil_bro_proof_fortress.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR); print(' '.join(f"{c['start']:.2f}:{c['text']}" for c in caps))
