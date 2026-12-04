"""ep873 (remake of Liam3d's "How a Hole on a Beach Becomes a Bunker", YouTube Short IKG9Hm8BfnM): build/ep873/timeline.json.
The soundtrack is the reference's own audio as it is (video-farm assets/youtube/IKG9Hm8BfnM/orig.wav). Captions as the reference has them:
two words a chunk (paired from each sentence's start), upper case, white with the second word coloured; word times from YouTube's own
English captions (IKG9Hm8BfnM.en-orig.json3; the [music] tags dropped)."""
import json, os, shutil, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/IKG9Hm8BfnM'
d = json.load(open(f'{REF}/IKG9Hm8BfnM.en-orig.json3', encoding='utf8'))
W = []
for e in d['events']:
    for s in e.get('segs') or []:
        w = s['utf8'].strip()
        if w and not w.startswith('['): W.append({'s': (e.get('tStartMs', 0) + s.get('tOffsetMs', 0)) / 1000, 'w': w})
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{REF}/orig.wav']).decode().strip())
for i, w in enumerate(W): w['e'] = W[i + 1]['s'] if i + 1 < len(W) else DUR
COL = ['red', 'pink', 'yellow', 'green', 'cyan', 'purple']
caps, cur, k = [], [], 0
def flush():
    global k
    if not cur: return
    txt = ' '.join(x['w'].upper().strip('.,?!') for x in cur)
    last = cur[-1]['w'].upper().strip('.,?!')
    caps.append({'text': txt, 'start': cur[0]['s'], 'end': cur[-1]['e'], 'hls': [[last, COL[(k * 7 + 3) % len(COL)]]] if len(cur) > 1 else [['*', COL[(k * 7 + 3) % len(COL)]]]})
    k += 1; cur.clear()
# the reference pairs words straight through (sentence ends don't reset it): two a chunk, a long pair (over 13 letters) splits
for w in W:
    if cur and len(' '.join(x['w'].strip('.,?!') for x in cur + [w])) > 13: flush()
    cur.append(w)
    if len(cur) == 2: flush()
flush()
for i, c in enumerate(caps):
    if i + 1 < len(caps): c['end'] = caps[i + 1]['start']
caps[-1]['end'] = DUR
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep873', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep873/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep873/timeline.json', 'w'), indent=1)
print(len(W), 'words', len(caps), 'captions', DUR, 's')
print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
