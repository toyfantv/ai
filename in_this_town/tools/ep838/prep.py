"""ep838 (remake of "How a Shirt Became a Suit of Armor", YouTube Short 8c0mgXiBZrA): build/ep838/timeline.json + mix.wav.
The soundtrack is the reference's original audio (video-farm assets/youtube/8c0mgXiBZrA/orig.wav, 67.77 s) under a quiet field bed
(tools/ep838/mix.py makes mix.wav). Captions as the reference has them: two words at a time, UPPER CASE, no punctuation (bar the
digits' comma), the second word coloured (a cycle of five colours). Word times: faster-whisper medium.en (analysis/words.json),
else YouTube's own word-timed auto captions (8c0mgXiBZrA.en.json3). No swears in this script."""
import json, os, re, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/8c0mgXiBZrA'
DUR = 67.78
def yt_words():
    d = json.load(open(f'{REF}/8c0mgXiBZrA.en.json3', encoding='utf8')); W = []
    for e in d['events']:
        for s in e.get('segs', []):
            w = s['utf8'].strip()
            if w and not w.startswith('['): W.append([round((e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000, 2), None, w])
    for i, w in enumerate(W): w[1] = W[i + 1][0] if i + 1 < len(W) else DUR
    return W
src = f'{REF}/analysis/words.json'
W = json.load(open(src)) if os.path.exists(src) else yt_words()
W = [w for w in W if not w[2].startswith('[')]
# whisper's slips (the reference's own captions read "30,000", "RINGS", "COVERED")
for i in range(len(W) - 1, 0, -1):
    if W[i][2].startswith(',') and W[i - 1][2].isdigit(): W[i - 1] = [W[i - 1][0], W[i][1], W[i - 1][2] + W[i][2]]; del W[i]
FIX = {'ring.': 'rings.', 'cover,': 'covered,'}
W = [[a, b, FIX.get(w, w)] for a, b, w in W]
clean = lambda w: re.sub(r"[^A-Z0-9,\-]", '', w.upper().replace("'", '')).strip(',')
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(w[2] for w in W), 'start': 0, 'end': W[-1][1], 'file': None, 'whisper': False, 'fx': None}]
COLS = ['cyan', 'red', 'green', 'yellow', 'pink']
caps, k = [], 0
for i in range(0, len(W), 2):
    ch = W[i:i + 2]; txt = ' '.join(clean(w[2]) for w in ch)
    end = W[i + 2][0] if i + 2 < len(W) else DUR
    last = clean(ch[-1][2]) if len(ch) == 2 else None
    caps.append({'text': txt, 'start': ch[0][0], 'end': min(end, ch[-1][1] + 1.2), 'hl': last or '', 'color': COLS[k % 5] if last else 'white', 'hls': [[' ' + last, COLS[k % 5]]] if last else None})
    k += 1
caps[-1]['end'] = DUR
os.makedirs('build/ep838', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav', 'words': W}, open('build/ep838/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep838/orig.wav')
if not os.path.exists('build/ep838/mix.wav'): shutil.copy(f'{REF}/orig.wav', 'build/ep838/mix.wav')
print(len(W), 'words', len(caps), 'captions', DUR, 's', 'from', 'whisper' if os.path.exists(src) else 'youtube')
