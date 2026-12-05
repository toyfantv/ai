"""ep896 (remake of Marcos3DFilms' "Without Your Buddy, There Would Be No Water Tap", YouTube Short yrL5xXQsqFM): build/ep896/timeline.json.
The soundtrack is the reference's own English audio as it is (video-farm assets/youtube/yrL5xXQsqFM/orig.wav: yt-dlp's 251-19 track).
Captions as the reference has them: two words a chunk, upper case, white with the second word coloured; word times from faster-whisper
medium.en (analysis/words.json). Fixes: "dams" (not "damns"), "flood" (not "blood"); swears censored with one * (house rule)."""
import json, os, shutil, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/yrL5xXQsqFM'
W = [dict(w) for w in json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))]
FIX = {'damns': 'dams', 'blood': 'flood', 'shit': 'sh*t', 'fucking': 'f*cking', 'dirt': 'dirtbag', "You're": "You're"}
out = []
for w in W:
    k = w['w'].strip('.,?!').lower()
    if k == 'bag' and out and out[-1]['w'].lower().startswith('dirtbag'): out[-1]['e'] = w['e']; continue   # "dirt bag" -> one word
    if k in FIX: w['w'] = w['w'].lower().replace(k, FIX[k])
    out.append(w)
W = out
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{REF}/orig.wav']).decode().strip())
for i, w in enumerate(W): w['e'] = W[i + 1]['s'] if i + 1 < len(W) else DUR
COL = ['red', 'pink', 'yellow', 'green', 'cyan', 'purple', 'orange']
caps, cur, k = [], [], 0
def flush():
    global k
    if not cur: return
    txt = ' '.join(x['w'].upper().strip('.,?!') for x in cur)
    last = cur[-1]['w'].upper().strip('.,?!')
    caps.append({'text': txt, 'start': cur[0]['s'], 'end': cur[-1]['e'], 'hls': [[last, COL[(k * 5 + 2) % len(COL)]]] if len(cur) > 1 else [['*', COL[(k * 5 + 2) % len(COL)]]]})
    k += 1; cur.clear()
for w in W:
    if cur and len(' '.join(x['w'].strip('.,?!') for x in cur + [w])) > 15: flush()
    cur.append(w)
    if len(cur) == 2 or w['w'][-1] in '.,!?': flush()   # the reference pairs within a phrase
flush()
for i, c in enumerate(caps):
    if i + 1 < len(caps): c['end'] = min(caps[i + 1]['start'], c['end'] + 0.6) if caps[i + 1]['start'] - c['end'] > 0.6 else caps[i + 1]['start']
caps[-1]['end'] = DUR
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep896', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep896/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep896/timeline.json', 'w'), indent=1)
print(len(W), 'words', len(caps), 'captions', DUR, 's')
print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
