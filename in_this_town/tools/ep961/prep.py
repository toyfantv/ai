"""ep961 (remake of Kaikx3D's pool Short, dI8eFsPNYGE): build/ep961/timeline.json + orig.wav (the reference's own audio). Word times: YouTube's json3 subs."""
import json, os, subprocess
REF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox') + '/assets/youtube/dI8eFsPNYGE'
os.makedirs('build/ep961', exist_ok=True)
subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{REF}/source.mp4', '-vn', '-ar', '48000', 'build/ep961/orig.wav'])
DUR = 64.25; W = []
for e in json.load(open(f'{REF}/subs.en-orig.json3', encoding='utf8'))['events']:
    for s in e.get('segs', []):
        x = s['utf8'].strip()
        if x: W += [{'w': y, 's': (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000 + 0.001 * i} for i, y in enumerate(x.split())]
COL = ['red', 'pink', 'yellow', 'green', 'cyan', 'purple', 'orange']; caps, cur, k = [], [], 0
def flush():
    global k
    if not cur: return
    txt = ' '.join(x['w'].upper().strip('.,?!') for x in cur); last = cur[-1]['w'].upper().strip('.,?!')
    caps.append({'text': txt, 'start': cur[0]['s'], 'hls': [[last if txt.find(last) == len(txt) - len(last) else txt.split()[0], COL[(k * 5 + 2) % 7]]]}); k += 1; cur.clear()
for w in W:
    if cur and len(' '.join(x['w'].strip('.,?!') for x in cur + [w])) > 15: flush()
    cur.append(w)
    if len(cur) == 2 or w['w'][-1] in '.,!?': flush()
flush()
for i, c in enumerate(caps): c['end'] = min(caps[i + 1]['start'], c['start'] + 1.3) if i + 1 < len(caps) else DUR
json.dump({'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': DUR, 'file': None, 'whisper': False, 'fx': None}], 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep961/timeline.json', 'w'), indent=1)
print(len(W), 'words', len(caps)); print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
