"""ep971 (remake of YouTube LF3lAx2ehx4): word times read off the reference's own burned captions (the green word, 30 fps),
-> build/ep971/timeline.json (captions chunked per speaker, green current word) + orig.wav (the original audio, untouched)."""
import json, subprocess
import numpy as np
REF = 'D:/Claude/crash-sandbox/assets/youtube/LF3lAx2ehx4'; D = 'build/ep971'; SRC = f'{REF}/LF3lAx2ehx4.mp4'
CW, CH = 500, 60
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-vf', f'crop=1000:120:40:1440,scale={CW}:{CH}', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, CH, CW, 3).astype(int); n = len(F)
G = (F[..., 1] > 180) & (F[..., 0] < 120) & (F[..., 2] < 120); Wh = (F.min(-1) > 225)
sig = []
for f in range(n):
    g, w = G[f].any(0), (Wh[f] | G[f]).any(0)
    sig.append(None if g.sum() < 4 else (int(np.argmax(g)), int(CW - np.argmax(g[::-1])), int(np.argmax(w)), int(CW - np.argmax(w[::-1]))))
ev = []; cur = None
for f, s in enumerate(sig):
    if s is None:
        if cur is not None: ev[-1][1] = f; cur = None
    elif cur is None or max(abs(a - b) for a, b in zip(s, cur)) > 6:
        if cur is not None: ev[-1][1] = f
        ev.append([f, n]); cur = s
ev = [e for e in ev if e[1] - e[0] >= 2]
# speaker, then the words in order ('/' = caption chunk break)
SCRIPT = [('genie', 'what is your / first wish'), ('guy', 'I / wish I would / not die a / virgin'), ('genie', 'your wish is / granted'), ('guy', 'so do / I get a / girlfriend'), ('genie', 'I gave you / immortality'),
 ('genie', 'you have one / wish'), ('guy', 'I thought I / was supposed to / get three wishes'), ('genie', "it's 2025 / inflation / is high"), ('genie', 'you have one / wish'),
 ('guy', 'well then / I wish for / you to become / a human / and have to / suffer through this / inflation / and terrible economy / with us'), ('genie', 'you have three / wishes'),
 ('guy', "yeah that's what / I thought / I wish I / had infinite wishes"), ('genie', 'granted'), ('guy', 'I wish I / had $1~billion'), ('genie', 'granted'), ('guy', "where's my money"),
 ('genie', 'when we finish / all your wishes / you will get / them'), ('guy', 'but I / have infinite wishes')]
words = []
for li, (who, txt) in enumerate(SCRIPT):
    for ci, ch in enumerate(txt.split('/')):
        ws = [w.replace('~', ' ') for w in ch.split()]
        for wi, w in enumerate(ws): words.append({'w': w, 'who': who, 'line': li, 'chunk': (li, ci), 'i': wi, 'all': ws})
print(len(ev), 'caption states,', len(words), 'words')
if len(ev) != len(words):
    for e in ev: print(round(e[0] / 30, 2), round(e[1] / 30, 2), sig[e[0]])
    raise SystemExit('mismatch')
for w, (a, b) in zip(words, ev): w['s'], w['e'] = round(a / 30, 3), round(b / 30, 3)
DUR = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
caps = []
for k, w in enumerate(words):
    t0 = next(x['s'] for x in words if x['chunk'] == w['chunk'])
    caps.append({'text': ' '.join(w['all']) , 'i': w['i'], 'all': w['all'], 't0': t0, 'start': w['s'], 'end': w['e']})
lines = []
for li, (who, txt) in enumerate(SCRIPT):
    ws = [x for x in words if x['line'] == li]; lines.append({'i': li, 'role': who, 'text': txt.replace(' /', '').replace('~', ' '), 'start': ws[0]['s'], 'end': ws[-1]['e']})
json.dump({'lines': lines, 'captions': caps, 'words': [{k: w[k] for k in ('w', 's', 'e', 'who', 'line')} for w in words], 'scenes': {}, 'duration': 60.667}, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/orig.wav'], check=True)
for l in lines: print(f"{l['start']:.2f}-{l['end']:.2f} {l['role']}: {l['text']}   " + ' '.join(f"{w['w']}@{w['s']:.2f}" for w in words if w['line'] == l['i']))
