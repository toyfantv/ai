"""ep1020 (OddTilt remake "How you invented the washing machine!", YouTube Short epl5fHH4Ozw): build/ep1020/timeline.json and the
episode JSON. Captions as the reference has them: a few words a chunk, white with a black outline (faster-whisper small word times,
video-farm assets/youtube/epl5fHH4Ozw/analysis/words.json), swears censored with * ("dumba*s"). The audio is the Short's own stream,
copied unchanged by finish.py."""
import json, os
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/epl5fHH4Ozw'
EP = 'build/ep1020'
DUR = 37.70
FIX = {'dumbass': 'DUMBA*S', 'want': 'wanna', 'knuckles': 'knuckles'}
raw = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
W = []
for w, a, b, p in raw:
    if w == 'to' and W and W[-1]['w'] == 'wanna': W[-1]['e'] = b; continue   # "want to" -> "wanna", as the reference
    W.append({'s': a, 'e': b, 'w': FIX.get(w, w)})
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.9)})
    cur.clear()
for i, w in enumerate(W):
    if w['w'] == 'DUMBA*S':   # the shouted word on its own, as the reference
        flush(w['s']); cur.append(w); flush(W[i + 1]['s']); continue
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 15 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.3):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = DUR
for i in range(len(caps) - 1): caps[i]['end'] = caps[i + 1]['start'] if caps[i + 1]['start'] - caps[i]['end'] < 0.35 else caps[i]['end']
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs(EP, exist_ok=True)
text = ' '.join(x['w'] for x in W)
lines = [{'i': 0, 'role': 'narrator', 'text': text, 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR}, open(f'{EP}/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep1020', 'number': 1020, 'title': 'How You Invented the Washing Machine', 'output': 'WASH1020_WashingMachine.mp4',
           'tts': 'none (the original audio)', 'reference': 'YouTube epl5fHH4Ozw (Odd Tilt): remade shot for shot on its original soundtrack',
           'audio': f'{REF}/epl5fHH4Ozw.mp4', 'fps': 60, 'duration': DUR,
           'lines': [{'voice': 'narrator (original audio)', 'text': text}]},
          open('episodes/ep1020_how_you_invented_the_washing_machine.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
