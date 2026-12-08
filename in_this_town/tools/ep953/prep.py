"""ep953 (remake of From The Ground Up's "How a Haystack Becomes a Secret Hideout", YouTube lmtVIUVHsBc): build/ep953/timeline.json.
The soundtrack is the reference's own audio as it is. One-word captions, Title Case, as the reference has them; word times from
faster-whisper (analysis/words.json), else YouTube's own word times (analysis/sub.en-orig.json3, 0.1 s steps). No swears in it."""
import json, os, shutil, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/lmtVIUVHsBc'
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{REF}/orig.wav']).decode().strip())
if os.path.exists(f'{REF}/analysis/words.json'):
    W = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
else:
    W = []
    for ev in json.load(open(f'{REF}/analysis/sub.en-orig.json3', encoding='utf8'))['events']:
        for s in ev.get('segs', []):
            for j, x in enumerate(s['utf8'].split()):
                W.append({'w': x, 's': (ev['tStartMs'] + s.get('tOffsetMs', 0)) / 1000 + 0.08 * j})
    for i, w in enumerate(W):
        w['e'] = min(W[i + 1]['s'] if i + 1 < len(W) else DUR, w['s'] + 0.6)
caps = []
for i, w in enumerate(W):
    txt = w['w'].strip('.,?!"')
    txt = txt[:1].upper() + txt[1:]
    nxt = W[i + 1]['s'] if i + 1 < len(W) else DUR
    caps.append({'text': txt, 'start': w['s'], 'end': nxt if nxt - w['e'] < 0.45 else w['e'] + 0.3})
caps[0]['start'] = 0
caps[-1]['end'] = DUR
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep953', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep953/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep953/timeline.json', 'w'), indent=1)
print(len(W), 'words', DUR, 's', ' '.join(f"{w['w']}@{w['s']}" for w in W))
