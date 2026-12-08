"""ep940 (remake of Liam3d's "The Tunnel Base No Soldier Could Get Into", YouTube uYsblxFBvAg): build/ep940/timeline.json.
The soundtrack is the reference's own audio as it is. Captions as the reference has them: one or two words, the last one coloured;
word times from YouTube's own captions (analysis/sub.en-orig.json3). No swears in it."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/uYsblxFBvAg'
DUR = 59.93
W = []
for ev in json.load(open(f'{REF}/analysis/sub.en-orig.json3', encoding='utf8'))['events']:
    for s in ev.get('segs', []):
        for j, x in enumerate(s['utf8'].split()):
            W.append({'w': x, 's': round((ev['tStartMs'] + s.get('tOffsetMs', 0)) / 1000 + 0.18 * j, 2)})
COL = ['purple', 'cyan', 'red', 'yellow', 'green']
caps, i = [], 0
while i < len(W):
    n = 1 if W[i]['w'][-1] in '.,' or len(W[i]['w']) > 9 or i + 1 >= len(W) or len(W[i]['w'] + W[i + 1]['w']) > 14 else 2
    g = W[i:i + n]
    ws = [x['w'].strip('.,').upper() for x in g]
    caps.append({'text': ' '.join(ws), 'start': g[0]['s'], 'hl': ws[-1] if n == 1 or ws[-1] not in ws[0] else ' '.join(ws), 'color': COL[len(caps) % 5]})
    i += n
for a, b in zip(caps, caps[1:]):
    a['end'] = b['start']
caps[-1]['end'] = DUR
os.makedirs('build/ep940', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep940/orig.wav')
json.dump({'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': DUR, 'file': None, 'whisper': False, 'fx': None}],
           'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep940/timeline.json', 'w'), indent=1)
print(len(W), 'words', len(caps), 'captions')
