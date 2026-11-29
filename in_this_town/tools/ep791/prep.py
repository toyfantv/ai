"""ep791 (remake of RelatableDZack's Short Ds4CD-SdTxk, "What to do if your vacuum walks your neighbour on a leash"):
build/ep791/timeline.json from the reference's own audio (no TTS: the user asked for the original audio). Lines and the
word captions come from a faster-whisper medium.en word transcript (video-farm assets/youtube/Ds4CD-SdTxk/analysis/words.json).
Captions: one word a card (two for short pairs), white, key words coloured. Run from in_this_town: python tools/ep791/prep.py"""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/Ds4CD-SdTxk'
W = json.load(open(f'{REF}/analysis/words.json'))
DUR = 20.45
ENDS = ['leash,', 'line.', 'mistake.', 'suitcase', 'sink.', 'horse.', 'well.']
lines, cur, k = [], [], 0
for w in W:
    cur.append(w)
    if k < len(ENDS) and w['w'] == ENDS[k]:
        lines.append({'i': len(lines), 'role': 'narrator', 'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': cur[-1]['e'],
                      'file': None, 'whisper': False, 'fx': None, 'words': [[x['s'], x['e'], x['w']] for x in cur]})
        cur, k = [], k + 1
assert not cur and k == len(ENDS), (k, cur)
HL = {'VACUUM': 'purple', 'NEIGHBOR': 'yellow', 'LEASH,': 'red', 'LEASH': 'red', 'SPAGHETTI': 'yellow', 'WASHING LINE.': 'cyan', 'LINE.': 'cyan',
      'MISTAKE.': 'red', 'DRACULA': 'red', 'SUITCASE': 'yellow', 'TICKLE': 'cyan', 'MUMMY': 'yellow', 'SINK.': 'cyan', 'PROPOSE': 'red',
      'TRAFFIC LIGHT': 'yellow', 'HORSE.': 'yellow', 'YOU': 'red'}
caps, i = [], 0
while i < len(W):
    a = W[i]; txt = a['w'].upper(); j = i + 1
    pair = j < len(W) and a['w'][-1] not in ',.!?' and (a['w'] in ('traffic', 'washing') or (len(txt) <= 3 and len(W[j]['w']) <= 5)) and W[j]['s'] - a['e'] < 0.25
    if pair: txt += ' ' + W[j]['w'].upper(); j += 1
    caps.append({'text': txt, 'start': a['s'], 'end': min(W[j]['s'] if j < len(W) else DUR - 0.15, a['s'] + 1.4)})
    i = j
last_you = max(n for n, c in enumerate(caps) if c['text'].startswith('YOU'))
for n, c in enumerate(caps):
    tk = c['text'].split()
    hls = [[p, col] for p, col in HL.items() if p != 'YOU' and any(tk[q:q + len(p.split())] == p.split() for q in range(len(tk)))]
    hls = [h for h in hls if not any(h[0] != g[0] and h[0] in g[0] for g in hls)]   # WASHING LINE. wins over LINE.
    if n == last_you: hls.append(['YOU', 'red'])     # "...walking YOU on a leash"
    c.update({'hl': '', 'hls': hls or None, 'color': 'white'})
os.makedirs('build/ep791', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep791/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep791/orig.wav')
print(len(lines), 'lines', len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}  {c['hls'] or ''}")
