#!/usr/bin/env python3
"""ep927 "Dead Tree Becomes a Spy Tower": a remake of YouTube IeQ-zgcPlGQ (LenonAnime, 73 s, 9:16) on its ORIGINAL audio.
No TTS: build/ep927/timeline.json comes from faster-whisper medium.en word times (crash-sandbox
assets/youtube/IeQ-zgcPlGQ/analysis/words.json), captions one or two words at a time like the source's (white, lower case as
spoken, the source's capitalised LOOK / COPY kept); build/ep927/mix.wav is the source's own soundtrack, untouched.
    python tools/ep927/mkep.py
"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/IeQ-zgcPlGQ'
EP, D = 'ep927', 'build/ep927'
os.makedirs(D, exist_ok=True)
W = [dict(w) for w in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
# fixes against the source's own captions: "shoots at flashes", the capitalised words
for i, w in enumerate(W):
    if w['w'] == 'and' and i and W[i - 1]['w'] == 'shoots': w['w'] = 'at'
    if w['w'].lower().startswith('look') and i and W[i - 1]['w'].lower() in ('to', 'you'): w['w'] = w['w'].replace('look', 'LOOK')
    if w['w'].lower() == 'you' and i + 1 < len(W) and W[i + 1]['w'].lower().startswith('built'): w['w'] = w['w'].replace('ou', "ou've")
    if w['w'].lower().startswith('copy') and i and W[i - 1]['w'].lower() == 'you': w['w'] = w['w'].replace('copy', 'COPY')
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{SRC}/IeQ-zgcPlGQ.mp4']).decode())
DUR = round(min(DUR, 73.2), 3)
# sentences
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
if cur: lines.append(cur)
# captions: one or two words, never across punctuation, at most ~11 letters
caps = []
for ln in lines:
    i = 0
    while i < len(ln):
        ch = [ln[i]]
        if i + 1 < len(ln) and not re.search(r'[,.!?]$', ln[i]['w']) and len(ln[i]['w'] + ln[i + 1]['w']) <= 11: ch.append(ln[i + 1])
        caps.append({'text': ' '.join(x['w'] for x in ch), 'hl': '', 'hls': None, 'color': 'white', 'start': ch[0]['s'], 'end': ch[-1]['e']})
        i += len(ch)
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.5 else a['end'] + 0.3
caps[-1]['end'] = DUR - 0.05
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in ln), 'start': ln[0]['s'], 'end': ln[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, ln in enumerate(lines)],
      'captions': caps, 'words': [{'w': re.sub(r"[^\w'-]", '', x['w']).lower(), 's': x['s'], 'e': x['e']} for x in W],
      'scenes': {str(i): ln[0]['s'] for i, ln in enumerate(lines)}, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
ep = {'id': EP, 'number': 927, 'title': 'Dead Tree Becomes a Spy Tower', 'output': 'TREE927_DeadTreeSpyTower.mp4', 'tts': 'none (the original audio)',
      'reference': 'YouTube IeQ-zgcPlGQ (LenonAnime, "Dead Tree Becomes a Spy Tower", 2026-11-18): remade shot for shot on its original soundtrack',
      'audio': f'{SRC}/IeQ-zgcPlGQ.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}
json.dump(ep, open('episodes/ep927_dead_tree_becomes_a_spy_tower.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/IeQ-zgcPlGQ.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/mix.wav'], check=True)
print(len(W), 'words', len(caps), 'captions', DUR, 's')
print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
