"""ep825 (OddTilt remake "How you invented the bed", YouTube Short QMS3slFWc20): build/ep825/timeline.json + mix.wav.
The soundtrack is OddTilt's original audio as it is (video-farm assets/youtube/QMS3slFWc20/orig.wav, 30.3 s). Captions as the
reference has them: sentence case, white, a few words a chunk (faster-whisper medium.en word times, analysis/words.json), the
reference's punctuation ("Genius!", "Much better!", "with you!"), swears censored with * ("F*CKING" in caps as the reference
shouts it, "a*s")."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/QMS3slFWc20'
FIX = {'Genius,': 'Genius!', 'better,': 'better!', 'fucking': 'F*CKING', 'ass,': 'a*s,', 'grass,': 'grass.', 'frame,': 'frame.'}
W = [{'s': a, 'e': b, 'w': FIX.get(w, w)} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
W[-1]['w'] = 'you!'
for i in range(1, len(W)):
    if W[i - 1]['w'][-1] in '.!?': W[i]['w'] = W[i]['w'][0].upper() + W[i]['w'][1:]
DUR = 30.3
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.9)})
    cur.clear()
for i, w in enumerate(W):
    if w['w'] == 'F*CKING': flush(w['s']); cur.append(w); flush(W[i + 1]['s']); continue
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 13 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.3):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = DUR
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs('build/ep825', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open('build/ep825/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep825/orig.wav'); shutil.copy(f'{REF}/orig.wav', 'build/ep825/mix.wav')
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
