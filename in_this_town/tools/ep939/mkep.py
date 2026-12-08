#!/usr/bin/env python3
"""ep939 "How Your Room Becomes Lil Bro Proof for Your GF": a remake of YouTube Short wfDW6GxD3t4 (The Gmod Player, 51 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions from faster-whisper word times (crash-sandbox assets/youtube/wfDW6GxD3t4/analysis/
words.json); build/ep939/mix.wav is the source's own soundtrack, untouched.   python tools/ep939/mkep.py"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/wfDW6GxD3t4'
EP, D = 'ep939', 'build/ep939'
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
DUR = 51.15
HL = {'girlfriend': 'pink', 'secret': 'yellow', 'knocks': 'red', 'pot': 'red', 'crash': 'red', 'little': 'cyan', 'bro': 'cyan', 'soft': 'green', 'ladder': 'green', 'sound': 'yellow', 'peeks': 'red', 'sees': 'red', 'two': 'yellow', 'pairs': 'yellow', 'feet': 'yellow', 'seal': 'green', 'gap': 'green', 'presses': 'red', 'ear': 'cyan', 'laughing': 'pink', 'blast': 'green', 'home': 'green', 'theater': 'green', 'music': 'yellow', 'mom': 'red', 'yelling': 'red', 'unzip': 'green', 'giant': 'green', 'teddy': 'green', 'bear': 'green', 'button': 'yellow', 'eyes': 'yellow', 'sniffs': 'red', 'perfume': 'pink', 'fart': 'green', 'nobody': 'red', 'else': 'red', 'finally': 'red', 'rips': 'red', 'finds': 'red', 'tell': 'cyan', 'ps5': 'yellow', 'closet': 'cyan', 'own': 'pink', 'hiding': 'pink', 'inside': 'pink'}
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
caps = []
for w in W:
    x = re.sub(r'[.,!?;:]+$', '', w['w']).upper()
    c = HL.get(x.lower(), '')
    caps.append({'text': x, 'hl': '', 'hls': [['*', c]] if c else None, 'color': 'white', 'start': w['s'], 'end': w['e']})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 939, 'title': 'How Your Room Becomes Lil Bro Proof', 'output': 'ROOM939_LilBroProof.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube wfDW6GxD3t4 (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep939_how_your_room_becomes_lil_bro_proof.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR)
