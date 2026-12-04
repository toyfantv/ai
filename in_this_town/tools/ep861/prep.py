"""ep861 (remake of Liam3d "How You Never Take Another Math Test", YouTube Short SS6_ZxxokpM): build/ep861/timeline.json + mix.wav.
The soundtrack is the reference's original audio as it is (video-farm assets/youtube/SS6_ZxxokpM/orig.wav, 52.5 s). Captions as the
reference has them: UPPER CASE, two words a chunk, the first white and the second in a colour that changes chunk to chunk
(faster-whisper medium.en word times, analysis/words.json). No swears in this one."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/SS6_ZxxokpM'
W = [{'s': a, 'e': b, 'w': w.upper().strip(',.!?')} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 52.5
COLS = ['yellow', 'cyan', 'pink', 'green', 'red', 'orange']
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
caps = []
for i in range(0, len(W), 2):
    ch = W[i:i + 2]
    nxt = W[i + 2]['s'] if i + 2 < len(W) else DUR
    c = {'text': ' '.join(x['w'] for x in ch), 'start': ch[0]['s'], 'end': min(nxt, ch[-1]['e'] + 0.6) if i + 2 < len(W) else DUR}
    k = len(caps)
    c.update({'hl': ch[-1]['w'] if len(ch) > 1 else '', 'color': COLS[k % len(COLS)]}) if len(ch) > 1 else c.update({'hl': '', 'color': 'white'})
    c['hls'] = [[ch[-1]['w'], c['color']]] if len(ch) > 1 else None
    caps.append(c)
caps[0]['start'] = 0.0
os.makedirs('build/ep861', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav', 'words': [[x['s'], x['e'], x['w']] for x in W]}, open('build/ep861/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep861/orig.wav'); shutil.copy(f'{REF}/orig.wav', 'build/ep861/mix.wav')
print(len(caps), 'captions', DUR, 's')
