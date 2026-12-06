"""ep915 (remake of From The Ground Up's "How a Snowdrift Becomes An Igloo", YouTube Short EmJqO41Wx2A): build/ep915/timeline.json.
The soundtrack is the reference's own audio as it is (video-farm assets/youtube/EmJqO41Wx2A/orig.wav, yt-dlp's best audio).
Captions as the reference has them: one word at a time, Title Case, white with a black outline, on the snow line; word times from
faster-whisper medium.en (analysis/words.json). "40" shows as "Forty" (the reference's caption). No swears in it."""
import json, os, shutil, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/EmJqO41Wx2A'
W = [dict(w) for w in json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))]
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{REF}/orig.wav']).decode().strip())
caps = []
for i, w in enumerate(W):
    txt = w['w'].strip('.,?!')
    txt = {'40': 'Forty'}.get(txt, txt)
    txt = txt[:1].upper() + txt[1:]
    nxt = W[i + 1]['s'] if i + 1 < len(W) else DUR
    end = nxt if nxt - w['e'] < 0.45 else w['e'] + 0.3
    caps.append({'text': txt, 'start': w['s'], 'end': end})
caps[-1]['end'] = DUR
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep915', exist_ok=True)
shutil.copy(f'{REF}/orig.wav', 'build/ep915/orig.wav')
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep915/timeline.json', 'w'), indent=1)
print(len(W), 'words', len(caps), 'captions', DUR, 's')
