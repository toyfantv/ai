"""ep820 (Pile To Palace remake "How a Fridge Becomes a Secret Door", YouTube Short Ef3YVL6swSs): build/ep820/timeline.json.
The soundtrack is the reference's original audio as it is (video-farm assets/youtube/Ef3YVL6swSs/orig.wav, 0-40.0 s).
Captions as the reference has them: UPPER CASE, white with a black outline, two or three words a chunk
(faster-whisper medium.en word times, analysis/words.json)."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/Ef3YVL6swSs'
W = [{'s': a, 'e': b, 'w': w} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 40.0
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur).upper().rstrip(',.'), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.6)})
    cur.clear()
for i, w in enumerate(W):
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 14 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.35):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = DUR
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs('build/ep820', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep820/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep820/timeline.json', 'w'), indent=1)
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
