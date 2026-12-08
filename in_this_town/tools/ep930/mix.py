"""ep930 (Gus's Safety Show, an original kids'-TV parody): voices + synthesized jingle / alarm / blast -> build/ep930/mix.wav + timeline.json"""
import json, subprocess, numpy as np, soundfile as sf
from pathlib import Path
R = Path(__file__).resolve().parents[2]; B = R / 'build/ep930'; SR = 48000; DUR = 17.8
rnd = np.random.default_rng(930); out = np.zeros(int(DUR * SR))
START = [0.12, 4.75, 7.2, 10.7, 15.1]; TEMPO = [1.12, 1.08, 1.12, 1.0, 1.0]; GAIN = [1, 1, 1, 1.15, 1]
L = json.loads((R / 'tools/ep930/lines.json').read_text(encoding='utf8'))
def put(a, t, g=1.0):
    i = int(t * SR); n = min(len(a), len(out) - i); out[i:i + n] += a[:n] * g
lines, words, caps = [], [], []
for l, s, tp, g in zip(L, START, TEMPO, GAIN):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(B / f"voice/{l['id']:02d}.wav"), '-af', f'silenceremove=start_periods=1:start_threshold=-40dB,areverse,silenceremove=start_periods=1:start_threshold=-40dB,areverse,atempo={tp}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(p, np.float32).copy(); a *= 0.13 / (np.sqrt((a ** 2).mean()) + 1e-9); put(np.tanh(a * 1.2), s, g); e = s + len(a) / SR
    lines.append(dict(i=l['id'], role=l['who'], text=l['text'], start=round(s, 3), end=round(e, 3), file=None, whisper=False, fx=None))
    ws = l['text'].split(); wt = np.cumsum([0] + [len(w) + 2 + (3 if w[-1] in ',.?!' else 0) for w in ws]); wt = s + wt / wt[-1] * (e - s)
    for i in range(0, len(ws), 2):
        ch = ws[i:i + 2]; hw = max(ch, key=len).upper(); caps.append(dict(text=' '.join(ch).upper(), hl=hw, hls=[[hw, 'yellow' if l['who'] == 'gus' else 'cyan']], color='white', start=float(wt[i]), end=float(wt[min(i + 2, len(ws))])))
    words += [dict(w=w.lower().strip(',.?!'), s=float(wt[i]), e=float(wt[i + 1]), line=l['id']) for i, w in enumerate(ws)]
def tone(f, d, dec=6.0):
    t = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .15 * np.sin(8 * np.pi * f * t) * np.exp(-t * 20)) * np.exp(-t * dec) * np.minimum(1, t * 200)
m = lambda n: 440 * 2 ** ((n - 69) / 12)
# an original marimba vamp in F lydian, 7/8 with a limp; it winds down when the lever moves
seq, t, k = [65, 72, 71, 77, 69, 74, 67, 65, 71, 69, 79, 72, 67, 76], 0.0, 0
while t < 10.3:
    slow = 1 + max(0, t - 9.6) * 2.2; put(tone(m(seq[k % 14] - max(0, t - 9.6) * 7), .5), t, .05)
    if k % 7 in (0, 4): put(tone(m(seq[k % 14] - 24), .5, 5), t, .07)
    t += .17 * slow; k += 1
def noise(d): return rnd.standard_normal(int(d * SR))
def lp(x, f):
    X = np.fft.rfft(x); F = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (F / f) ** 4), len(x))
x = np.arange(int(.18 * SR)) / SR; put(lp(noise(.18), 2500) * np.exp(-x * 40), 9.95, .5)                 # lever clunk
x = np.arange(int(2.4 * SR)) / SR; put(np.sign(np.sin(2 * np.pi * np.cumsum(300 + 500 * (x / 2.4) ** 2) / SR)) * (x / 2.4) ** 1.5, 10.15, .03)   # wind-up whine
x = np.arange(int(2.6 * SR)) / SR; put(lp(noise(2.6), 900) * np.exp(-x * 2.2), 12.55, .9); put(np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-x * 9)) / SR) * np.exp(-x * 2.6), 12.55, .75)   # blast
for i in range(26): d = .12; x = np.arange(int(d * SR)) / SR; put(noise(d) * np.exp(-x * 60), 12.7 + i * .07 + rnd.random() * .05, .10 * (1 - i / 34))   # paper pops
put(tone(m(60), 1.2, 3), 17.25, .10); put(tone(m(59), 1.2, 3), 17.45, .10)                                   # a sour sting
out = np.tanh(out * 1.3); out *= .85 / abs(out).max(); sf.write(B / 'mix.wav', np.stack([out, out], 1), SR, subtype='FLOAT')
json.dump(dict(lines=lines, captions=caps, words=words, scenes={str(l['i']): l['start'] for l in lines}, duration=DUR), open(B / 'timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
for l in lines: print(l['i'], l['start'], l['end'], l['text'])
