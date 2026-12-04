"""ep883 (OddTilt remake "How you invented the fan", YouTube Short lEk-6QyFNd4): build/ep883/timeline.json + orig.wav (+ mix.wav
if none: tools/ep883/sfx.py writes the real mix: the original audio with a few quiet real sound effects under it).
Captions as the reference has them: a few words a chunk, white with a black outline (faster-whisper medium.en word times,
analysis/words.json), the reference's punctuation, swears censored with * ("a*s", "dumba*s", "F*CKING" in caps as the reference
shouts it)."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/lEk-6QyFNd4'
EP = 'build/ep883'
FIX = {'ass': 'a*s', 'dumbass': 'dumba*s', 'fucking': 'F*CKING', 'yourself.': 'yourself,', 'much.': 'much,', 'better.': 'better!', 'But': 'but'}
W = [{'s': a, 'e': b, 'w': FIX.get(w, w)} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
for i in range(1, len(W)):
    if W[i - 1]['w'][-1] in '.!?': W[i]['w'] = W[i]['w'][0].upper() + W[i]['w'][1:]
    elif W[i - 1]['w'][-1] == ',' and W[i]['w'] in ('So', 'But'): W[i]['w'] = W[i]['w'].lower()
DUR = 30.12
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.9)})
    cur.clear()
for i, w in enumerate(W):
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 13 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.3):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = DUR
for i in range(len(caps) - 1): caps[i]['end'] = caps[i + 1]['start'] if caps[i + 1]['start'] - caps[i]['end'] < 0.35 else caps[i]['end']
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs(EP, exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open(f'{EP}/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', f'{EP}/orig.wav')
if not os.path.exists(f'{EP}/mix.wav'): shutil.copy(f'{REF}/orig.wav', f'{EP}/mix.wav')
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
