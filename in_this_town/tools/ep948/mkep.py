#!/usr/bin/env python3
"""ep948 "How You Invented Noise Cancelling Headphones": a remake of Odd Tilt's YouTube Short TAsZmUcvke0 on its ORIGINAL audio.
One-word captions from faster-whisper medium.en (crash-sandbox assets/youtube/TAsZmUcvke0/analysis/words.json), OddTilt style:
the swear censored with one * (f*cking), the source's shouted words in capitals. mix.wav = the source's own sound, untouched."""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/TAsZmUcvke0'; EP, D = 'ep948', 'build/ep948'; os.makedirs(D, exist_ok=True); DUR = 27.95
raw = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8')); W = []
for w in raw:
    w = {'w': w['w'].strip(), 's': w['s'], 'e': w['e']}
    if W and w['w'][:1] == '-': W[-1]['w'] += w['w']; W[-1]['e'] = w['e']
    else: W.append(w)
CENSOR = {'fucking': 'f*cking', 'fuck': 'f*ck', 'shit': 'sh*t'}
CAPS = {'f*cking', 'girlfriend'}
COL = {'yellow': 'headphones microphones processor cushions foam genius! clever. peacefully.', 'cyan': 'inverted sound waves noise canceling', 'red': 'f*cking screaming squeaking', 'purple': 'roommate girlfriend'}
CM = {x: c for c, s in COL.items() for x in s.split()}
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
caps = []
for w in W:
    x = re.sub(r'[.,;:]+$', '', w['w']); low = x.lower()
    for a, b in CENSOR.items(): low = low.replace(a, b) if low.startswith(a) else low
    if low != x.lower(): x = low
    key = re.sub(r'[!?]$', '', x.lower()); c = CM.get(x.lower()) or CM.get(key)
    if key in CAPS: x = x.upper()
    caps.append({'text': x, 'hl': '', 'hls': [['*', c]] if c else None, 'color': 'white', 'start': w['s'], 'end': w['e']})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 948, 'title': 'How You Invented Noise Cancelling Headphones', 'output': 'NC948_Headphones.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube TAsZmUcvke0 (Odd Tilt): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/TAsZmUcvke0.mp4', 'fps': 60, 'duration': DUR,
           'lines': [{'voice': 'narrator (original audio)', 'text': ' '.join(CENSOR.get(re.sub(r'\W', '', x['w']).lower(), x['w']) if re.sub(r'\W', '', x['w']).lower() in CENSOR else x['w'] for x in l)} for l in lines]},
          open('episodes/ep948_how_you_invented_noise_cancelling_headphones.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/TAsZmUcvke0.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR, ' '.join(c['text'] for c in caps))
