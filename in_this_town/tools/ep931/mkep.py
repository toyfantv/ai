#!/usr/bin/env python3
"""ep931 "How a Chimney Becomes a Secret Hideout Room": a remake of YouTube Short sMmlL0QxFRw (The Gmod Player, 62 s, 9:16) on its
ORIGINAL audio. No TTS: one-word captions from faster-whisper word times; build/ep931/mix.wav is the source's own soundtrack."""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/sMmlL0QxFRw'; EP, D = 'ep931', 'build/ep931'; DUR = 61.967
os.makedirs(D, exist_ok=True)
W = [{'w': w['w'], 's': w['t0'], 'e': w['t1']} for w in json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))]
J = []
for w in W:
    if J and w['w'][:1] == '-': J[-1]['w'] += w['w']; J[-1]['e'] = w['e']
    else: J.append(w)
W = J
C = {}
for col, ws in {'pink': 'EX BEST FRIENDS KINDERGARTEN', 'cyan': 'GIRLFRIEND COLD ONE-WAY GLASS FRESH', 'yellow': 'CHIMNEY SECRET SPOT EYES PEEK DOOR WAIT EXACTLY CHANNEL PRANK',
                'red': "FIRE SOOT SMASH SEALED GASPING LOUD CAN'T BLINKS STARES STRAIGHT THROUGH SPINS AROUND", 'green': 'BRICK TURNTABLE FAN ROOF ROOM SILENT PAINTING FOAM'}.items():
    for w in ws.split(): C[w] = col
caps = []
for i, w in enumerate(W):
    t = re.sub(r'[.,!?;:]+$', '', w['w']).upper(); c = C.get(t, 'white')
    if t == 'AIR': c = 'cyan' if caps[-1]['text'] == 'FRESH' else 'red'
    if t == 'WALL' and w['s'] < 32: c = 'red'
    caps.append({'text': t, 'hl': t if c != 'white' else '', 'hls': None, 'color': c, 'start': w['s'], 'end': w['e']})
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
lines, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r'[.!?]$', w['w']): lines.append(cur); cur = []
TL = {'lines': [{'i': i, 'role': 'narrator', 'text': ' '.join(x['w'] for x in l), 'start': l[0]['s'], 'end': l[-1]['e'], 'file': None, 'whisper': False, 'fx': None} for i, l in enumerate(lines)], 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': EP, 'number': 931, 'title': 'How a Chimney Becomes a Secret Hideout Room', 'output': 'CHIMNEY931_SecretHideout.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube sMmlL0QxFRw (The Gmod Player): remade shot for shot on its original soundtrack', 'audio': f'{SRC}/src/sMmlL0QxFRw.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': l['text']} for l in TL['lines']]}, open('episodes/ep931_how_a_chimney_becomes_a_secret_hideout_room.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/src/sMmlL0QxFRw.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(caps), 'captions', DUR)
