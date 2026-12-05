#!/usr/bin/env python3
"""ep859 "Why Did People Put Bells On Graves?": a remake of YouTube w7PGmnhNUMY (Zack D. Films, 35 s) on its ORIGINAL audio.
No TTS: build/ep859/timeline.json is written straight from the source's word timings (its YouTube captions), the captions
grouped the way the source shows them, and build/ep859/mix.wav is the source's own soundtrack.
    python tools/ep859/mkep.py
"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/w7PGmnhNUMY'
EP, D = 'ep859', 'build/ep859'
JSON = 'episodes/ep859_why_did_people_put_bells_on_graves.json'
os.makedirs(D, exist_ok=True)

# ---- word times from the VTT (<00:00:00.799><c> word</c> cues; a cue's first word starts at the cue time)
words = []
txt = open(f'{SRC}/w7PGmnhNUMY.en.vtt', encoding='utf8').read()
for blk in txt.split('\n\n'):
    ls = blk.strip().split('\n')
    if len(ls) < 2 or '-->' not in ls[0] or '<c>' not in blk: continue
    t0 = ls[0].split(' --> ')[0]
    body = ls[-1]
    first = re.match(r'^([^<]+)<', body).group(1).strip()
    sec = lambda s: sum(float(x) * m for x, m in zip(s.split(':'), (3600, 60, 1)))
    words.append([first, sec(t0)])
    for ts, w in re.findall(r'<(\d\d:\d\d:\d\d\.\d+)><c>\s*([^<]+)</c>', body): words.append([w.strip(), sec(ts)])
print(len(words), 'words:', ' '.join(w for w, _ in words))

# ---- the caption groups as the source shows them (its burned-in captions, read from the contact sheets)
G = ['Imagine', 'waking up', 'in a coffin', 'and realizing', 'that you', 'were mistakenly', 'buried alive', 'Now this', "wouldn't happen",
     'with the', 'medical guidelines', 'we have today', 'But in the', '19th century', 'old coffins', 'were found', 'with scratch marks',
     'on the inside', 'making this', 'a legitimate', 'concern', 'So as a solution', 'they started', 'adding strings', 'inside', 'the coffins',
     'that traveled up', 'to the ground', 'and were connected', 'to a little bell', 'And if you', 'woke up', 'underground', 'in a coffin',
     'you could just ring', 'the bell', 'signaling', "that you're still alive"]
flat = [w.lower() for g in G for w in g.split()]
src = [w.lower() for w, _ in words]
# "underground" is two words in the VTT ("under ground")
k = src.index('under'); words[k:k + 2] = [['underground', words[k][1]]]; src = [w.lower() for w, _ in words]
assert flat == src, list(zip(flat, src))
DUR = 35.40
caps, i = [], 0
for g in G:
    n = len(g.split()); st = words[i][1]; i += n
    caps.append({'text': g, 'hl': '', 'hls': None, 'color': 'white', 'start': round(st, 3), 'end': None})
for a, b in zip(caps, caps[1:]): a['end'] = b['start']
caps[-1]['end'] = DUR - 0.05
# sentences (lines): start at their first word
SENT = [('Imagine', 0), ('Now this', 7), ('But in the', 12), ('So as a solution', 21), ('And if you', 30)]
lines = []
for j, (g, gi) in enumerate(SENT):
    nx = SENT[j + 1][1] if j + 1 < len(SENT) else len(caps)
    lines.append({'i': j, 'role': 'narrator', 'text': ' '.join(c['text'] for c in caps[gi:nx]), 'start': caps[gi]['start'], 'end': caps[nx - 1]['end'],
                  'file': None, 'whisper': False, 'fx': None})
tl = {'lines': lines, 'captions': caps, 'scenes': {str(j): l['start'] for j, l in enumerate(lines)}, 'duration': DUR,
      'words': [[w, round(t, 3)] for w, t in words]}
json.dump(tl, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
ep = {'id': EP, 'number': 859, 'title': 'Why Did People Put Bells On Graves?', 'output': 'BELLS859_WhyBellsOnGraves.mp4', 'tts': 'none (the original audio)',
      'reference': 'YouTube w7PGmnhNUMY (Zack D. Films, "Why Did People Put Bells On Graves?", 2024-06-17): remade scene for scene on its original soundtrack',
      'audio': f'{SRC}/w7PGmnhNUMY.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in lines]}
json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
# ---- the soundtrack: the source's own audio, untouched (48 kHz stereo float)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/w7PGmnhNUMY.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/mix.wav'], check=True)
print('wrote', JSON, f'{D}/timeline.json', f'{D}/mix.wav', len(caps), 'caption groups')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
