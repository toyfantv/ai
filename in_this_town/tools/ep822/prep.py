"""ep822 (remake of Backyard Films' "How a River in Your Backyard Becomes a Secret Hideout", YouTube Short NIZbpB70Lns): build/ep822/timeline.json.
The soundtrack is the reference's own audio as it is (video-farm assets/youtube/NIZbpB70Lns/orig.wav, 57.72 s). Captions as the reference has
them: sentence case, white, a few words a chunk (faster-whisper medium.en word times, analysis/words.json; three mishearings fixed by the
reference's own captions: "pulls" = poles, "vases" = bags, "at" = Add)."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/NIZbpB70Lns'
FIX = {'pulls.': 'poles.', 'vases': 'bags', 'at': 'Add'}
W = [{'s': a, 'e': b, 'w': FIX.get(w, w)} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 57.72
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.9)})
    cur.clear()
for i, w in enumerate(W):
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 15 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.3):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = DUR
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs('build/ep822', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep822/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep822/timeline.json', 'w'), indent=1)
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
