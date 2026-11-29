"""ep773 (remake of "How you invented the water heater", YouTube Short rm25U0uCihA, an OddTilt-style video): build/ep773/timeline.json
from the reference's own audio (no TTS). The soundtrack is the original audio as it is (video-farm assets/youtube/rm25U0uCihA/orig.wav);
lines and word captions come from a faster-whisper medium.en word transcript of it (analysis/words.json there). Captions: one or two
words a chunk, as the reference has them; the swears censored with *."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/rm25U0uCihA'
W = json.load(open(f'{REF}/analysis/words.json', encoding='utf-8'))
DUR = 53.43
lines, cur = [], []
for i, w in enumerate(W):
    cur.append(w)
    nxt = W[i + 1]['w'].lower() if i + 1 < len(W) else ''
    if w['w'][-1] in '.!' or (w['w'][-1] == ',' and nxt == 'so') or i == len(W) - 1:
        lines.append({'i': len(lines), 'role': 'narrator', 'text': ' '.join({'dumbass': 'dumb*ss', 'fucking': 'f*cking'}.get(x['w'].lower(), x['w']) for x in cur), 'start': cur[0]['s'], 'end': cur[-1]['e'],
                      'file': None, 'whisper': False, 'fx': None})
        cur = []
FIX = {'dumbass': 'dumb*ss', 'fucking': 'f*cking'}
HL = {'SHOWER': 'cyan', 'HOT,': 'red', 'FIRE': 'red', 'TANK': 'yellow', 'CLEVER!': 'cyan', 'BOILS': 'red', 'BLACK': 'yellow', 'SUN': 'yellow',
      'BETTER.': 'cyan', 'NIGHT,': 'cyan', 'FREEZING': 'cyan', 'PIPE': 'yellow', 'STOVE.': 'yellow', 'GENIUS!': 'cyan', 'EGG,': 'yellow',
      'BLASTED': 'red', 'BOILING': 'red', 'SCREAMS': 'red', 'STREET': 'yellow', 'GAS': 'yellow', 'FLAME': 'red', 'PERFECT.': 'cyan',
      'MATCH': 'yellow', 'LATE': 'red', 'BLOWS': 'red', 'HEDGE,': 'yellow', 'ELECTRIC': 'yellow', 'ROD': 'yellow', 'BRILLIANT!': 'cyan',
      'FINGER': 'yellow', 'ZAPS': 'red', 'HAIR': 'yellow', 'SHED': 'yellow', 'PILOT': 'yellow', 'FLAME.': 'red', 'FINALLY!': 'cyan',
      'DUMB*SS': 'red', 'CRANKS': 'red', 'COOKS': 'red', 'F*CKING': 'red', 'LOBSTER!': 'red', 'THERMOSTAT': 'yellow', 'RIGHT.': 'cyan',
      'HOT': 'red', 'STEAMY': 'cyan', 'TIME.': 'yellow'}
caps, i = [], 0
while i < len(W):
    a = W[i]; txt = FIX.get(a['w'].lower(), a['w']).upper(); j = i + 1
    if j < len(W) and a['w'][-1] not in ',.!?' and len(txt) <= 6 and len(W[j]['w']) <= 9 and W[j]['s'] - a['e'] < 0.25 and W[j]['w'].lower() not in FIX:
        txt += ' ' + FIX.get(W[j]['w'].lower(), W[j]['w']).upper(); j += 1
    caps.append({'text': txt, 'start': a['s'], 'end': min(W[j]['s'] if j < len(W) else DUR, a['s'] + 1.4)})
    i = j
for c in caps:
    tk = c['text'].split()
    hls = [[p, col] for p, col in HL.items() if any(tk[q:q + len(p.split())] == p.split() for q in range(len(tk)))]
    c.update({'hl': '', 'hls': hls or None, 'color': 'white'})
os.makedirs('build/ep773', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep773/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep773/orig.wav')
print(len(lines), 'lines', len(caps), 'captions', DUR, 's')
for l in lines: print(f"{l['start']:6.2f} {l['text']}")
