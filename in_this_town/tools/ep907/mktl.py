#!/usr/bin/env python3
"""ep907 (remake of YouTube RYQNZJhA8nU, Raze24 "Two Time Loses His Limbs"): the timeline
straight from the ORIGINAL audio. faster-whisper word times (crash-sandbox assets/youtube/RYQNZJhA8nU/analysis/words.json) ->
build/ep907/timeline.json (lines = sentences, captions = two-word chunks with one coloured word, like the original), and the
original soundtrack -> build/ep907/mix.wav (voice, music and SFX as they are; no TTS).
    python tools/ep907/mktl.py
"""
import json, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/RYQNZJhA8nU'
D = 'build/ep907'
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
for w in W: w['w'] = w['w'].replace('Brian', 'Shed').replace('turkey.', 'turkey!').replace('loaded.', 'loaded!').replace('bullet.', 'bullet!').replace('Oh,', 'Oh')   # whisper heard "Brian": the original's caption says Shed
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{SRC}/RYQNZJhA8nU.mp4'], capture_output=True, text=True).stdout)
# sentences: split after . ! ?
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
COL = ['yellow', 'cyan', 'green', 'orange', 'pink', 'red']
caps, k = [], 0
for ln in lines:
    i = 0
    while i < len(ln):
        ch = ln[i:i + 2] if i + 1 < len(ln) else ln[i:i + 1]
        if len(ch) == 2 and re.search(r'[,.!?]$', ch[0]['w']): ch = ch[:1]
        txt = ' '.join(x['w'] for x in ch).upper()
        # colour the longer word of the chunk
        hw = max(ch, key=lambda x: len(re.sub(r'\W', '', x['w'])))['w'].upper()
        caps.append({'text': txt, 'hl': hw, 'hls': [[hw, COL[k % len(COL)]]], 'color': 'white', 'start': ch[0]['s'], 'end': ch[-1]['e']})
        k += 1; i += len(ch)
for a, b in zip(caps, caps[1:]): a['end'] = max(a['end'], min(b['start'], a['end'] + 0.35))
caps[-1]['end'] = min(dur, caps[-1]['end'] + 0.6)
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in ln), 'start': ln[0]['s'], 'end': ln[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, ln in enumerate(lines)],
      'captions': caps, 'words': [{'w': re.sub(r"[^\w'-]", '', x['w']).lower(), 's': x['s'], 'e': x['e'], 'line': i} for i, ln in enumerate(lines) for x in ln], 'scenes': {str(i): ln[0]['s'] for i, ln in enumerate(lines)}, 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/RYQNZJhA8nU.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(lines), 'lines', len(caps), 'captions', 'duration', TL['duration'])
for i, l in enumerate(TL['lines']): print(i, f"{l['start']:.2f}-{l['end']:.2f}", l['text'])
