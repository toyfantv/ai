#!/usr/bin/env python3
"""ep985 "From Cardboard Box to a Cat Villa": a remake of YouTube Hn1zb-KM7BM (Kaikx3D, 68 s, 9:16) on its ORIGINAL audio.
No TTS: word times come from faster-whisper (analysis/words.json) when it is there, else YouTube's own word-timed captions.
build/ep985/timeline.json (captions two words at a time, the second in colour, like the source) + build/ep985/mix.wav (untouched).
    python tools/ep985/mkep.py
"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Hn1zb-KM7BM'; EP, D = 'ep985', 'build/ep985'
os.makedirs(D, exist_ok=True)
W = []
for e in json.load(open(f'{SRC}/Hn1zb-KM7BM.en-orig.json3', encoding='utf8'))['events']:
    for s in e.get('segs', []):
        t = (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000
        ws = s['utf8'].split()
        for i, w in enumerate(ws): W.append({'w': w, 's': round(t + 0.1 * i, 2)})
DUR = 68.3
fix = os.path.join(SRC, 'analysis/words.json')
if os.path.exists(fix):
    X = [{'w': w, 's': s} for s, e, w in json.load(open(fix))]
    if [re.sub(r'\W', '', x['w'].lower()) for x in X] == [re.sub(r'\W', '', x['w'].lower()) for x in W]: W = [{'w': a['w'], 's': b['s']} for a, b in zip(W, X)]; print('whisper times')
    else: print('whisper words differ: kept the caption times')
for a, b in zip(W, W[1:]): a['e'] = min(b['s'], a['s'] + 0.8)
W[-1]['e'] = W[-1]['s'] + 0.7
COL = ['yellow', 'pink', 'green', 'red']; FIX = {'RAIN': 'blue', 'SNOW': 'blue', 'FREEZES': 'blue', 'FLOODS': 'blue', 'CRUSHED': 'red', 'TRASH': 'red', 'VILLA': 'yellow', 'DOG': 'red'}
caps, i, k = [], 0, 0
while i < len(W):
    ch = [W[i]]
    if i + 1 < len(W) and not re.search(r'[.,!?]$', W[i]['w']) and len(W[i]['w'] + W[i + 1]['w']) <= 14: ch.append(W[i + 1])
    tx = [re.sub(r'[.,!?]', '', c['w']).upper() for c in ch]; col = FIX.get(tx[-1], COL[k % 4]); k += 1
    caps.append({'text': ' '.join(tx), 'hl': '', 'hls': [['*', col]] if len(tx) == 1 else None, 'col': col, 'start': ch[0]['s'], 'end': ch[-1]['e']}); i += len(ch)
for c in caps:   # the second word coloured (with its leading space, so a short word can't match inside the first)
    if c['hls'] is None: c['hls'] = [[' ' + c['text'].split()[1], c['col']]]
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.5 else a['end'] + 0.3
caps[-1]['end'] = DUR - 0.2
TL = {'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(w['w'] for w in W), 'start': W[0]['s'], 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}], 'captions': caps,
      'words': [{'w': re.sub(r"[^\w'-]", '', x['w']).lower(), 's': x['s'], 'e': x['e']} for x in W], 'scenes': {'0': 0}, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
json.dump({'id': EP, 'number': 985, 'title': 'From Cardboard Box to a Cat Villa', 'tts': 'none (the original audio)', 'reference': 'YouTube Hn1zb-KM7BM (Kaikx3D): remade shot for shot on its original soundtrack',
           'audio': f'{SRC}/src/Hn1zb-KM7BM.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': TL['lines'][0]['text']}]}, open('episodes/ep985_cat_villa.json', 'w', encoding='utf8', newline='\n'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src/Hn1zb-KM7BM.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/mix.wav'], check=True)
print(len(W), 'words', len(caps), 'captions'); print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
