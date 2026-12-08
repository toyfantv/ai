"""ep933 (remake of Pile To Palace's "How a Giant Cardboard Box Becomes a House", YouTube t081mEnZIho): build/ep933/timeline.json + orig.wav
(the reference's own audio, as it is). Word times: YouTube's json3 subs. Captions of up to three words, as the reference has them."""
import json, os, re, subprocess
REF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox') + '/assets/youtube/t081mEnZIho'
os.makedirs('build/ep933', exist_ok=True)
subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{REF}/src/t081mEnZIho.mp4', '-vn', '-ar', '48000', '-ac', '2', 'build/ep933/orig.wav'])
DUR = 42.667
W = []
for e in json.load(open(f'{REF}/analysis/sub.en-orig.json3', encoding='utf8'))['events']:
    for s in e.get('segs', []):
        W += [{'w': y, 's': (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000 + 0.1 * i} for i, y in enumerate(s['utf8'].split())]
KEY = {'house': 'yellow', 'box': 'yellow', 'tiny': 'red', 'floors': 'yellow', 'upstairs': 'orange', 'ceiling': 'orange', 'shoeboxes': 'yellow', 'black': 'red', 'windows': 'cyan', 'wrap': 'cyan', 'sun': 'yellow', 'rains': 'cyan', 'soggy': 'red', 'tape': 'orange', 'rain': 'cyan', 'empty': 'red', 'bag': 'cyan', 'lamp': 'yellow', 'fridge': 'orange', 'coolest': 'yellow', 'recycling': 'cyan', 'dad': 'red', 'curb': 'red'}
caps, cur = [], []
def flush():
    if not cur: return
    ws = [re.sub(r'[.,!?]', '', x['w']) for x in cur]
    hls = [[w.upper(), KEY[w.lower()]] for w in ws if w.lower() in KEY]
    caps.append({'text': ' '.join(ws).upper(), 'start': cur[0]['s'], 'hls': hls[:1] or None}); cur.clear()
for w in W:
    if cur and len(' '.join(x['w'] for x in cur + [w])) > 15: flush()
    cur.append(w)
    if len(cur) == 3 or w['w'][-1] in '.,!?': flush()
flush()
caps[0]['start'] = 0
for i, c in enumerate(caps): c['end'] = caps[i + 1]['start'] if i + 1 < len(caps) else DUR
json.dump({'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(x['w'] for x in W), 'start': 0, 'end': DUR, 'file': None, 'whisper': False, 'fx': None}], 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep933/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep933', 'number': 933, 'title': 'How a Giant Cardboard Box Becomes a House', 'output': 'ODD_CardboardHouse.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube t081mEnZIho (Pile To Palace): remade beat for beat on its original soundtrack', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': ' '.join(x['w'] for x in W)}]}, open('episodes/ep933_cardboard_house.json', 'w', encoding='utf8', newline='\n'), indent=1)
print(len(W), 'words', len(caps)); print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
