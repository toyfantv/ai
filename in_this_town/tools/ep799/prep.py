"""ep799 (OddTilt remake "How you invented the bridge!", YouTube Short eQTERMssO0U + one added end scene): build/ep799/timeline.json.
The soundtrack is OddTilt's original audio as it is (video-farm assets/youtube/eQTERMssO0U/orig.wav, 0-35.21 s) + the added line
"And then you bazooka the neighbor." (ElevenLabs Brady J via OpenRouter, brady/take0.mp3, placed at 35.0 s) + the end scene's SFX:
tools/ep799/mix.py makes build/ep799/mix.wav. Captions as the reference has them: sentence case, white, a few words a chunk
(faster-whisper medium.en word times, analysis/words.json)."""
import json, os
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/eQTERMssO0U'
W = [{'s': a, 'e': b, 'w': w} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
# the added line (Brady J take 0 at 35.00: speech 0.30-2.28 in the clip)
LINE0 = 35.0
W += [{'s': LINE0 + a, 'e': LINE0 + b, 'w': w} for a, b, w in [(0.30, 0.52, 'And'), (0.52, 0.80, 'then'), (0.88, 1.04, 'you'), (1.04, 1.62, 'bazooka'),
      (1.64, 1.78, 'the'), (1.78, 2.28, 'neighbor.')]]
DUR = 41.5
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.9)})
    cur.clear()
for i, w in enumerate(W):
    if cur and (len(' '.join(x['w'] for x in cur + [w])) > 13 or len(cur) >= 3 or w['s'] - cur[-1]['e'] > 0.3 or (w['w'] == 'And' and i == len(W) - 6)):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
caps[-1]['end'] = W[-1]['e'] + 0.3   # off before the shot
for c in caps: c.update({'hl': '', 'hls': None, 'color': 'white'})
os.makedirs('build/ep799', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open('build/ep799/timeline.json', 'w'), indent=1)
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
