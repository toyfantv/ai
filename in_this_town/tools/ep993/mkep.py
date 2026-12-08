#!/usr/bin/env python3
"""ep993 "How a Fridge Becomes a Nuclear Bunker": a remake of YouTube Short 3BjuHK1VAdc (The Gmod Player, 53.5 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions from faster-whisper word times (crash-sandbox assets/youtube/3BjuHK1VAdc/analysis/
words.json); build/ep993/mix.wav is the source's own soundtrack, untouched.   python tools/ep993/mkep.py"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/3BjuHK1VAdc'
EP, D = 'ep993', 'build/ep993'
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
DUR = 53.517
J = []   # whisper splits 'anti-flash' and '1,000': join the pieces
for w in W:
    if J and w['w'][:1] in '-,': J[-1]['w'] += w['w']; J[-1]['e'] = w['e']
    else: J.append(w)
W = J
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
caps = [{'text': re.sub(r'[.,!?;:]+$', '', w['w']), 'hl': '', 'hls': None, 'color': 'white', 'start': w['s'], 'end': w['e']} for w in W]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 993, 'title': 'How a Fridge Becomes a Nuclear Bunker', 'output': 'FRIDGE993_NuclearBunker.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 3BjuHK1VAdc (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep993_how_a_fridge_becomes_a_nuclear_bunker.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR); print(' '.join(f"{c['start']:.2f}:{c['text']}" for c in caps))
