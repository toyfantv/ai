"""ep889 (remake of NTreze Animates "Why does school feel so much like prison?", YouTube AGFUDvNgLB0, 63.9 s 9:16):
build/ep889/timeline.json + orig.wav. The soundtrack is the reference's own audio (video-farm assets/youtube/AGFUDvNgLB0/orig.wav).
Captions as the reference has them: UPPERCASE, white with a black outline, the line building word by word inside each phrase,
the key word in orange (faster-whisper medium.en word times: analysis/words.json, the first 9 s from analysis/head.wav).
    python tools/ep889/prep.py"""
import json, os, re, shutil
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/AGFUDvNgLB0'
DUR = 63.9
# the first 9 s heard again on its own (the full pass lost "A bell wakes you..."), then the full pass from "takes"
HEAD = [(0.00, 0.40, 'Why'), (0.40, 0.60, 'does'), (0.60, 0.86, 'school'), (0.86, 1.14, 'feel'), (1.14, 1.42, 'so'), (1.42, 1.64, 'much'),
        (1.64, 1.84, 'like'), (1.84, 2.32, 'prison?'), (3.20, 3.48, "Here's"), (3.48, 3.62, 'one'), (3.62, 3.90, 'day'), (4.14, 4.28, 'in'),
        (4.28, 4.56, 'both.'), (5.38, 5.46, 'A'), (5.46, 5.72, 'bell'), (5.72, 6.00, 'wakes'), (6.00, 6.22, 'you'), (6.22, 6.50, 'before'),
        (6.50, 6.70, 'the'), (6.70, 6.92, 'sun'), (6.92, 7.06, 'is'), (7.06, 7.36, 'up.'), (8.02, 8.12, 'A'), (8.12, 8.34, 'bus'),
        (8.34, 8.48, 'you'), (8.48, 8.82, "didn't"), (8.82, 9.14, 'choose')]
full = json.load(open(f'{REF}/analysis/words.json'))
i0 = next(i for i, (a, b, w) in enumerate(full) if w == 'takes')
i1 = next(i for i, (a, b, w) in enumerate(full) if w.startswith('anything'))
W = [list(x) for x in HEAD] + [list(x) for x in full[i0:i1 + 1]]
W[-1][1] = min(W[-1][1], 62.85)
# the reference's spelling on screen
SAY = {'20': 'TWENTY', '13.': 'THIRTEEN.', '13': 'THIRTEEN', 'day': 'DAY'}
for w in W: w[2] = SAY.get(w[2], w[2].upper())
PHRASES = """WHY DOES SCHOOL FEEL / SO MUCH LIKE PRISON? / HERE'S ONE DAY IN BOTH. / A BELL WAKES YOU / BEFORE THE SUN IS UP. / A BUS YOU DIDN'T CHOOSE /
TAKES YOU TO A BUILDING / WITH A FENCE. / AT THE DOOR / THEY TAKE YOUR PHONE. / THEY CAN SEARCH YOUR BAG, / AND YOUR LOCKER /
WAS NEVER REALLY YOURS. / THEN SOMEBODY WITH A CLIPBOARD / COUNTS YOU. / YOU WALK IN A LINE, / YOU WEAR WHAT THEY PICKED. /
YOU SIT WHERE YOU'RE TOLD, / AND YOU ASK PERMISSION / TO USE THE BATHROOM. / YOU NEED A PASS / TO WALK DOWN A HALLWAY. /
LUNCH IS TWENTY MINUTES, / ON A TRAY, / AND NOBODY KNOWS WHAT IT IS. / THEN THEY LET YOU OUTSIDE, / UNTIL A WHISTLE BLOWS. /
CAMERAS WATCH THE HALLS. / SOMEBODY WATCHES THE CAMERAS. / BREAK A RULE, / AND YOU SIT ALONE IN A ROOM. / BEHAVE, /
AND THEY LET YOU OUT EARLY. / HERE'S THE CRAZY PART. / IN AMERICA, / THE AVERAGE PRISONER / IS OUT IN UNDER THREE YEARS. /
SCHOOL IS THIRTEEN. / THEN ONE DAY / THEY HAND YOU A ROBE, / AND LET YOU GO. / THIRTEEN YEARS, / AND YOU DIDN'T EVEN DO ANYTHING."""
HOT = {'PRISON?', 'BOTH.', 'BELL', 'FENCE.', 'PHONE.', 'SEARCH', 'LOCKER', 'COUNTS', 'LINE,', 'PICKED.', 'BATHROOM.', 'PASS', 'TWENTY',
       'WHISTLE', 'CAMERAS', 'CAMERAS.', 'ALONE', 'EARLY.', 'CRAZY', 'THREE', 'YEARS.', 'SCHOOL', 'THIRTEEN.', 'ROBE,', 'THIRTEEN', 'YEARS,', 'ANYTHING.'}
plain = lambda s: re.sub(r'[^A-Z0-9\']', '', s)
chunks = [p.split() for p in PHRASES.replace('\n', ' ').split('/')]
words = [w[2] for w in W]
assert [plain(x) for c in chunks for x in c] == [plain(x) for x in words], 'phrases do not match the words'
caps, k = [], 0
for ci, c in enumerate(chunks):
    ws = W[k:k + len(c)]; k += len(c)
    nxt = W[k][0] if k < len(W) else DUR
    end = min(nxt, ws[-1][1] + 1.2) if k < len(W) else DUR
    for j, w in enumerate(ws):
        shown = c[:j + 1]
        hot = [x for x in shown if x in HOT and not (ci == 37 and x == 'SCHOOL' and False)]
        caps.append({'text': ' '.join(shown), 'start': round(w[0], 3), 'end': round(ws[j + 1][0] if j + 1 < len(ws) else end, 3),
                     'hls': [[x, 'orange'] for x in dict.fromkeys(hot)], 'chunk': ci, 'chunkStart': round(ws[0][0], 3)})
os.makedirs('build/ep889', exist_ok=True)
lines = [{'i': 0, 'role': 'narrator', 'text': ' '.join(words), 'start': 0, 'end': W[-1][1], 'file': None, 'whisper': False, 'fx': None}]
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'mix.wav',
           'words': [[round(a, 3), round(b, 3), w] for a, b, w in W]}, open('build/ep889/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep889/orig.wav')
print(len(caps), 'caption steps,', len(chunks), 'phrases,', DUR, 's')
for c in caps:
    if c['text'] == ' '.join(chunks[c['chunk']]): print(f"{c['chunkStart']:6.2f}-{c['end']:6.2f} {c['text']}  {c['hls']}")
