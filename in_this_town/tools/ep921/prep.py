"""ep921 (OddTilt remake "How you invented the massage chair!", YouTube Short SUNMSpg2gf4): build/ep921/timeline.json + orig.wav.
The soundtrack is OddTilt's original audio as it is (video-farm assets/youtube/SUNMSpg2gf4/orig.wav, 30.40 s); mix.py lays real
foley under it. Captions as the reference chunks them (sentence case, white), on faster-whisper medium.en word times
(analysis/words.json; "want to" is said and shown "wanna"); the swears censored with * ("fat*ss", "sh*t")."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/SUNMSpg2gf4'
W = [(a, b, w) for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 30.40
CH = [(0, 'You wanna'), (3, 'get cracked'), (5, 'by your friend,'), (8, 'so you lie on'), (12, 'the floor and'), (15, 'make him'),
      (17, 'stomp your'), (19, 'back.'), (20, 'Except his'), (22, 'fat*ss breaks'), (25, 'your spine,'), (27, 'so you lie on a'),
      (32, 'padded chair'), (34, 'and make him'), (37, 'rub you'), (39, 'instead.'), (40, 'Clever!'), (41, 'But his hands'),
      (44, 'are tired from'), (47, 'earlier,'), (48, 'so you put'), (51, 'spinning'), (52, 'rollers inside'), (54, 'the chair to'),
      (57, 'massage your'), (59, 'back.'), (60, 'Except they'), (62, 'barely press'), (64, 'against you,'), (66, 'so you attach'),
      (69, 'an electric'), (71, 'motor that'), (73, 'pushes the'), (75, 'rollers up and'), (78, 'down your'), (80, 'spine.'),
      (81, 'Genius!'), (82, 'But now the'), (85, 'rollers dig into'), (88, 'the same spot'), (91, 'and hurt like'), (94, 'sh*t,'),
      (95, 'so you add'), (98, 'controls to'), (100, 'adjust the'), (102, 'pressure and'), (104, 'position.'), (105, 'Now you can'),
      (108, 'get cracked'), (110, 'whenever you'), (112, 'want!')]
assert len(W) == 113, len(W)
caps = []
for k, (i, txt) in enumerate(CH):
    nxt = CH[k + 1][0] if k + 1 < len(CH) else None
    s = W[i][0]; e = W[nxt][0] if nxt is not None else DUR
    caps.append({'text': txt, 'start': round(s, 3), 'end': round(e, 3), 'hl': '', 'hls': None, 'color': 'white'})
text = ' '.join(w for _, _, w in W).replace('ass', '*ss').replace('shit', 'sh*t')
lines = [{'i': 0, 'role': 'narrator', 'text': text, 'start': 0, 'end': W[-1][1], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep921', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open('build/ep921/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep921/orig.wav')
if not os.path.exists('build/ep921/mix.wav'): shutil.copy(f'{REF}/orig.wav', 'build/ep921/mix.wav')
print(len(caps), 'captions', DUR, 's')
