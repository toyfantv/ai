"""ep821 (remake of Glopsicle's YouTube Short rBttX9PrOR4 "The nonchalant friend"): build/ep821/timeline.json.
The soundtrack is the reference's original audio as it is (video-farm assets/youtube/rBttX9PrOR4/orig.wav, 63.0 s) plus the
added real-sounding SFX (tools/ep821/mix.py -> build/ep821/mix.wav). Captions: the reference's own style, one colour per
speaker (pink: Biggie, the panicking friend; mint: Blaine... the nonchalant one), short phrases, from faster-whisper medium.en
word times (analysis/words.json), with the words corrected to the creator's own captions where whisper misheard."""
import json, os
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/rBttX9PrOR4'
W = [{'s': a, 'e': b, 'w': w} for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
FIX = {6.32: 'Now', 36.5: 'Wait,', 11.88: 'I...', 42.28: 'Two-Scoops.', 41.9: 'Biggie'}
for x in W:
    if x['s'] in FIX: x['w'] = FIX[x['s']]
W = [x for x in W if x['s'] < 58.7 and x['s'] != 42.1]   # whisper's 'Two' + '-Scoops' -> one 'Two-Scoops.'           # the end sting (laughs + the channel's name) has no captions, as in the reference
# who speaks: P = pink (panics), G = mint (nonchalant). Turn starts (s) -> speaker.
TURNS = [(0, 'P'), (2.45, 'G'), (2.95, 'P'), (3.7, 'G'), (7.65, 'P'), (9.65, 'G'), (11.85, 'P'), (14.9, 'G'), (17.95, 'P'), (18.45, 'G'),
         (20.85, 'P'), (21.25, 'G'), (23.55, 'P'), (25.45, 'G'), (27.5, 'P'), (29.45, 'G'), (32.35, 'P'), (35.25, 'G'), (36.45, 'P'),
         (37.28, 'G'), (38.65, 'P'), (41.38, 'G'), (44.22, 'P'), (48.95, 'G')]
def who(t): return [s for a, s in TURNS if a <= t + 1e-3][-1]
for x in W: x['p'] = who(x['s'])
DUR = 63.0
# the spoken lines (lip sync reads these: text and its time span per turn)
lines, cur = [], []
for x in W:
    if cur and (x['p'] != cur[-1]['p'] or x['s'] - cur[-1]['e'] > 0.9):
        lines.append(cur); cur = []
    cur.append(x)
lines.append(cur)
LINES = [{'i': i, 'role': L[0]['p'], 'text': ' '.join(x['w'] for x in L), 'start': L[0]['s'], 'end': L[-1]['e'], 'words': [[x['s'], x['e'], x['w']] for x in L],
          'file': None, 'whisper': False, 'fx': None} for i, L in enumerate(lines)]
caps, cur = [], []
def flush(nxt):
    if not cur: return
    caps.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['s'], 'end': min(nxt, cur[-1]['e'] + 0.6), 'p': cur[0]['p']})
    cur.clear()
for i, w in enumerate(W):
    if cur and (w['p'] != cur[-1]['p'] or len(' '.join(x['w'] for x in cur + [w])) > 18 or len(cur) >= 4 or w['s'] - cur[-1]['e'] > 0.35):
        flush(w['s'])
    cur.append(w)
    if w['w'][-1] in ',.!?': flush(W[i + 1]['s'] if i + 1 < len(W) else DUR)
flush(DUR)
for c in caps:
    c.update({'hl': '', 'hls': [['*', 'pk' if c['p'] == 'P' else 'mt']], 'color': 'white'})
    c['text'] = c['text'].upper() if c['p'] == 'P' and c['start'] < 3 else c['text']
os.makedirs('build/ep821', exist_ok=True)
json.dump({'lines': LINES, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open('build/ep821/timeline.json', 'w'), indent=1)
print(len(LINES), 'lines', len(caps), 'captions', DUR, 's')
for L in LINES: print(f"{L['start']:6.2f}-{L['end']:6.2f} {L['role']} {L['text']}")
