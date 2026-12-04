"""ep877 (OddTilt remake "How you invented the massage gun!", YouTube Short TYlpPGNZWyY): build/ep877/timeline.json + orig.wav.
The soundtrack is OddTilt's original audio as it is (video-farm assets/youtube/TYlpPGNZWyY/orig.wav, 32.53 s); mix.py lays a few
real foley effects under it. Captions as the reference chunks them (sentence case, white, "LOVES" in caps, "a soft ball",
"off-centre"), on faster-whisper medium.en word times (analysis/words.json); the swear censored with * ("a*s")."""
import json, os, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/TYlpPGNZWyY'
W = [(a, b, w) for a, b, w in json.load(open(f'{REF}/analysis/words.json'))]
DUR = 32.53
# the reference's chunks: (first word index, text)
CH = [(0, 'Your friend'), (2, 'LOVES'), (3, 'rubbing you'), (5, "but he's"), (7, 'getting tired'), (9, 'of doing it all'), (13, 'day.'),
      (14, 'so you attach'), (17, 'a soft ball to a'), (21, 'stick and rub'), (24, 'yourself'), (25, 'instead.'), (26, 'Clever!'),
      (27, 'Except'), (28, 'moving the'), (30, 'stick back'), (32, 'and forth is'), (35, 'tiring your'), (37, 'lazy a*s out'), (40, 'too,'),
      (41, 'so you attach'), (44, 'it off-centre'), (47, 'on a wheel.'), (50, 'Now when'), (52, 'you turn the'), (55, 'wheel,'),
      (56, 'it pushes and'), (59, 'pulls the ball'), (62, 'back and'), (64, 'forth against'), (66, 'your muscles.'), (68, 'Genius!'),
      (69, 'But your arm'), (72, 'still gets tired'), (75, 'from cranking'), (77, 'it all day,'), (80, 'so you add a'), (84, 'little electric'),
      (86, 'motor to spin'), (89, 'the wheel for'), (92, 'you.'), (93, 'Except your'), (95, 'balls are too'), (98, 'big to reach'),
      (101, 'the tight'), (103, 'spots,'), (104, 'so you make'), (107, 'different'), (108, 'attachments'), (109, 'for different'),
      (111, 'muscles.'), (112, 'Now you get'), (115, 'rubbed all'), (117, 'day!')]
assert len(W) == 118, len(W)
caps = []
for k, (i, txt) in enumerate(CH):
    nxt = CH[k + 1][0] if k + 1 < len(CH) else None
    s = W[i][0]; e = W[nxt][0] if nxt is not None else DUR
    caps.append({'text': txt, 'start': round(s, 3), 'end': round(e, 3), 'hl': '', 'hls': None, 'color': 'white'})
text = ' '.join(w for _, _, w in W).replace('ass', 'a*s')
lines = [{'i': 0, 'role': 'narrator', 'text': text, 'start': 0, 'end': W[-1][1], 'file': None, 'whisper': False, 'fx': None}]
os.makedirs('build/ep877', exist_ok=True)
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav'}, open('build/ep877/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep877/orig.wav')
if not os.path.exists('build/ep877/mix.wav'): shutil.copy(f'{REF}/orig.wav', 'build/ep877/mix.wav')
print(len(caps), 'captions', DUR, 's')
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
