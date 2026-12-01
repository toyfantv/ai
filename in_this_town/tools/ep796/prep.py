"""ep796 (OddTilt remake "How you stopped rain putting out your fire!", YouTube Short x83T5LIy2G4): build/ep796/timeline.json from
the reference's own audio (no TTS). The soundtrack is OddTilt's original audio as it is (video-farm
assets/youtube/x83T5LIy2G4/orig.wav); lines and word captions come from a faster-whisper medium.en word transcript of it
(analysis/words.json there). Captions: one or two words a chunk, as the reference has them."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/x83T5LIy2G4'
W = [{'s': a, 'e': b, 'w': w} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 39.1
ENDS = ['fire,', 'caveman,', 'it.', 'side,', 'fire.', 'suffocates,', 'outside.', 'Genius!', 'anyway,', 'too.', 'Clever!', 'off,', 'ropes.', 'it,', 'space.', 'space,', 'air.', 'dry!']
lines, cur, k = [], [], 0
for w in W:
    cur.append(w)
    if k < len(ENDS) and w['w'] == ENDS[k]:
        lines.append({'i': len(lines), 'role': 'narrator', 'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': cur[-1]['e'],
                      'words': [[x['s'], x['e'], x['w']] for x in cur], 'file': None, 'whisper': False, 'fx': None})
        cur, k = [], k + 1
assert not cur and k == len(ENDS), (k, cur)
FIX = {}
HL = {'RAIN': 'cyan', 'FIRE,': 'yellow', 'FIRE': 'yellow', 'FIRE.': 'yellow', 'GENIUS': 'cyan', 'ROOF': 'yellow', 'WIND': 'cyan', 'WALLS': 'yellow', 'SMOKE': 'red', 'SUFFOCATES,': 'red', 'CHIMNEY': 'yellow', 'GENIUS!': 'cyan', 'CLEVER!': 'cyan', 'ROPES.': 'yellow', 'STORM': 'red', 'ROCKET': 'yellow', 'SPACE.': 'cyan', 'NO AIR': 'red', 'GLASS DOME': 'cyan', 'AIR.': 'cyan', 'DRY!': 'yellow'}
caps, i = [], 0
while i < len(W):
    a = W[i]; txt = FIX.get(a['w'], a['w']).upper(); j = i + 1
    if j < len(W) and a['w'][-1] not in ',.!?' and len(txt) <= 6 and len(W[j]['w']) <= 9 and W[j]['s'] - a['e'] < 0.25 and W[j]['w'] not in FIX:
        txt += ' ' + FIX.get(W[j]['w'], W[j]['w']).upper(); j += 1
    caps.append({'text': txt, 'start': a['s'], 'end': min(W[j]['s'] if j < len(W) else DUR, a['s'] + 1.4)})
    i = j
for c in caps:
    tk = c['text'].split()
    hls = [[p, col] for p, col in HL.items() if any(tk[q:q + len(p.split())] == p.split() for q in range(len(tk)))]
    c.update({'hl': '', 'hls': hls or None, 'color': 'white'})
os.makedirs('build/ep796', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep796/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep796/orig.wav')
print(len(lines), 'lines', len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f} {c['text']}  {c['hls'] or ''}")
