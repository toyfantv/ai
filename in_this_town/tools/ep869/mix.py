#!/usr/bin/env python3
"""ep869 (INV-060 The High School Science Fair): the sound and the mix from build/ep869/events.json (the director's T)
and build/ep869/timeline.json. No music. The narrator (Brady J); gym room tone, the volcano's rumble, Arctic wind on the ship; real clips copied from earlier episodes' sfx folders into build/ep869/sfx, synthesised ones (reactor whine, arcing, rumble).
    python tools/ep869/mix.py   -> build/ep869/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep869'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep869/sfx')
T = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(int(EP[2:]))


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}
def S(k, rate=1.0):
    if (k, rate) not in _c:
        _c[(k, rate)] = load(C / f'{k}.wav', rate)
    return _c[(k, rate)]


def _bw(a, mag):
    """zero-phase filtering in the frequency domain (|Butterworth| response): numpy only (no scipy here)"""
    a = np.asarray(a, np.float64); n = a.shape[0]; F = np.fft.rfftfreq(n, 1 / SR); m = mag(np.maximum(F, 1e-6))
    X = np.fft.rfft(a, axis=0); X *= m[:, None] if a.ndim == 2 else m
    return np.fft.irfft(X, n, axis=0)
def lp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (F / f) ** (2 * o)))
def hp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (f / F) ** (2 * o)))
def bp(a, lo, hi, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (lo / F) ** (2 * o)) / np.sqrt(1 + (F / hi) ** (2 * o)))
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2)); A = np.zeros((N, 2))
LONGEST = [0.0, '']


def put(bus, t, a, g=0.0, pan=0.0, dur=1.5, fade=0.05, fin=0.0, crack=False, name=''):
    a = st(a); s0 = onset(a) if crack else 0
    seg = a[s0:][:int(dur * SR)].copy() if dur else a[s0:].copy()
    n = len(seg)
    if fin > 0: k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0: k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    if bus is W and n / SR > LONGEST[0]: LONGEST[0], LONGEST[1] = n / SR, name
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i < 0: seg = seg[-i:]; n = len(seg); i = 0
    if i >= N: return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e


def norm(x): return x / (np.abs(x).max() + 1e-9)



# ------------------------------------------------------------------ synthesised pieces
def hiss(d):
    n = int(d * SR); return norm(bp(rng.standard_normal(n), 1500, 7000) * env(n, 0.05, 0.1))


def hum(d, f=120, rise=0.0):
    n = int(d * SR); tt = np.arange(n) / SR; ff = f * (1 + rise * tt / d)
    ph = 2 * np.pi * np.cumsum(ff) / SR; x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sign(np.sin(3 * ph))
    return norm(lp(x, 2500) * env(n, 0.05, 0.1))


def crackle(d, rate=50):
    n = int(d * SR); x = np.zeros(n)
    for i in rng.integers(0, max(1, n - 400), max(1, int(d * rate))):
        x[i:i + 300] += bp(rng.standard_normal(300), 2000, 9000) * np.exp(-np.arange(300) / 50)
    return norm(x)


def whine(d, f0=300, f1=4200):
    n = int(d * SR); tt = np.arange(n) / SR; ff = f0 * (f1 / f0) ** ((tt / d) ** 1.6)
    ph = 2 * np.pi * np.cumsum(ff) / SR; x = np.sin(ph) + 0.3 * np.sin(2.01 * ph) + 0.2 * bp(rng.standard_normal(n), 800, 6000) * (tt / d)
    return norm(x * env(n, 0.1, 0.02))


def arcbuzz(d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * 100 * tt)) * 0.5 + bp(rng.standard_normal(n), 1000, 8000) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt))
    return norm(lp(x, 7000) * env(n, 0.01, 0.15))


def clicks(n_, d):
    out = np.zeros(int(d * SR) + 2000)
    for k in range(n_):
        i = int(k * d / n_ * SR); m = int(0.02 * SR); out[i:i + m] += bp(rng.standard_normal(m), 2500, 8000) * np.exp(-np.arange(m) / (0.003 * SR))
    return norm(out)


def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')




def alarm(d):
    n = int(d * SR); tt = np.arange(n) / SR; f = 700 + 250 * np.sign(np.sin(2 * np.pi * 3 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR; return norm(lp(np.sign(np.sin(ph)) * 0.6 + np.sin(ph), 3000) * env(n, 0.02, 0.1))


GY1 = T['wall']                       # the gym (to the wall)
VO0, VO1 = GY1, T['d0'] - 0.25         # the volcano
SH0, SH1 = VO1, T['glacier'] + 0.06    # the ship
SK1 = T['gym'] - 0.05                  # the sky
amb('room', 0, GY1, -27)
amb('fire', VO0, VO1, -24, 900)
put(A, VO0, hum(VO1 - VO0, 45, 0.1), -24, 0.0, dur=None, fade=0.3, fin=0.2, name='volcano rumble')
amb('wind', SH0, SH1, -21)
amb('wind', SH1, SK1, -14, 3000)
amb('room', SK1, T['catchT'], -27)
amb('wind', T['catchT'], DUR, -24)

# ---- the fair
put(W, 0.05, crackle(T['l1'] - 0.1, 8), -34, 0.3, dur=None, fade=0.3, name='reactor fizz')
put(W, T['pin'] - 0.05, S('knock', 1.6), -16, 0.0, crack=True, dur=0.2, name='rosette pinned')
for k in range(6):
    put(W, T['pin'] + 0.3 + k * 0.16, S('knock', 2.6), -26, 0.1, crack=True, dur=0.08, name='judge claps')
put(W, T['dad'] - 0.1, S('sparkle', 1.0), -17, 0.2, dur=1.0, fade=0.4, name='trophy gleam')
put(W, T['charge'], whine(T['blast'] - T['charge'], 200, 3800), -13, 0.2, dur=None, fade=0.02, name='reactor charges')
put(W, T['charge'] + 0.2, arcbuzz(T['blast'] - T['charge'] - 0.2), -20, 0.2, dur=None, fade=0.02, name='arcing')
put(W, T['blast'] - 0.01, S('zap', 0.8), -6, 0.0, crack=True, dur=0.8, fade=0.3, name='BOLT')
put(W, T['blast'], S('punch2', 0.85), -6, -0.1, crack=True, dur=0.5, name='hit')
put(W, T['blast'] + 0.02, S('bigboom', 1.6), -12, 0.0, crack=True, dur=0.8, fade=0.4, name='blast')
put(W, T['blast'] + 0.05, S('whoosh2', 0.9), -13, -0.4, crack=True, dur=1.0, fade=0.3, name='flung')
put(W, T['blast'] + 0.15, S('gasp', 1.0), -18, 0.3, crack=True, dur=0.8, fade=0.3, name='crowd gasp')
put(W, T['bHit'] - 0.01, S('crack', 1.0), -7, -0.5, crack=True, dur=0.8, fade=0.3, name='BLEACHERS splinter')
put(W, T['bHit'], S('debris', 1.1), -12, -0.5, crack=True, dur=1.0, fade=0.4, name='planks')
put(W, T['wHit'] - 0.02, S('slam', 0.8), -8, -0.6, crack=True, dur=0.6, fade=0.3, name='wall')

# ---- the volcano
put(W, VO0, S('riser', 1.2), -15, 0.0, dur=T['splash'] - VO0, fade=0.05, name='falling whistle')
put(W, T['splash'] - 0.01, S('splat', 0.7), -6, 0.0, crack=True, dur=0.9, fade=0.3, name='SPLASH into lava')
put(W, T['splash'], S('fire', 1.2), -12, 0.0, crack=True, dur=1.0, fade=0.4, name='sizzle')
put(W, T['splash'] + 0.02, S('deep', 1.2), -12, 0.0, crack=True, dur=0.8, fade=0.4, name='plop body')
put(W, T['erupt'] - 0.3, S('growl', 0.6), -12, 0.0, crack=True, dur=0.6, fade=0.2, name='rumble up')
put(W, T['erupt'], S('bigboom', 0.8), -6, 0.0, crack=True, dur=1.6, fade=0.6, name='GEYSER')
put(W, T['erupt'] + 0.1, S('fire', 0.8), -10, 0.0, dur=1.8, fade=0.6, name='lava roar')
put(W, T['pop'], S('whoosh', 0.8), -11, 0.2, crack=True, dur=1.0, fade=0.4, name='launched')
put(W, T['pop'] + 0.05, S('yelp', 1.0), -15, 0.2, crack=True, dur=0.5, name='yelp')

# ---- the icebreaker
put(W, T['d0'] - 0.25, S('whoosh1', 0.8), -13, 0.0, crack=True, dur=0.4, name='incoming')
for i, k in enumerate(['d1', 'd2', 'd3']):
    put(W, T[k] - 0.01, S('thud', 1.0 + 0.1 * i), -7, 0.0, crack=True, dur=0.4, name='DECK bounce')
    put(W, T[k], S('punch1' if i % 2 == 0 else 'punch2', 1.15 + 0.08 * i), -11, 0.0, crack=True, dur=0.35, name='ribs')
    put(W, T[k] + 0.01, S('metal', 1.0 + 0.1 * i), -16, 0.0, crack=True, dur=0.5, fade=0.2, name='steel deck')
put(W, T['d3'] + 0.05, S('scrape_m', 0.9), -15, 0.0, dur=T['restD'] - T['d3'], fade=0.2, name='slide')
put(W, T['d1'] + 0.05, S('gasp', 1.2), -20, 0.4, crack=True, dur=0.6, fade=0.3, name='sailors gasp')
put(W, T['yank'] - 0.03, S('throw', 0.9), -13, 0.1, crack=True, dur=0.4, name='rope yank')
put(W, T['yank'] + 0.1, S('creakw', 1.2), -14, -0.1, dur=0.35, fade=0.1, name='arm creak')
put(W, T['rel'] - 0.02, S('slam', 1.1), -8, -0.1, crack=True, dur=0.5, fade=0.2, name='THWACK')
put(W, T['rel'], S('whoosh2', 0.7), -10, 0.2, crack=True, dur=1.2, fade=0.5, name='chunk away')
put(W, T['glacier'] + 0.06, S('whoosh', 0.6), -11, 0.0, crack=True, dur=1.0, fade=0.3, name='over the clouds')

# ---- back in the gym
put(W, SK1, S('riser', 0.9), -14, 0.0, dur=T['roofHit'] - SK1, fade=0.03, name='incoming whistle')
put(W, T['roofHit'] - 0.01, S('crash', 1.1), -5, 0.0, crack=True, dur=1.2, fade=0.5, name='ROOF bursts')
put(W, T['roofHit'] + 0.05, S('debris', 1.0), -12, 0.0, crack=True, dur=1.2, fade=0.4, name='roof debris')
put(W, T['roofHit'] + 0.1, S('gasp', 0.9), -17, 0.2, crack=True, dur=0.8, fade=0.3, name='crowd')
put(W, T['land'] - 0.01, S('deep', 0.8), -4, 0.0, crack=True, dur=1.0, fade=0.4, name='CRUSH')
put(W, T['land'], S('crash', 0.8), -8, 0.0, crack=True, dur=1.0, fade=0.4, name='booth splinters')
put(W, T['land'] + 0.02, S('ice2', 0.8), -12, 0.0, crack=True, dur=0.6, fade=0.3, name='ice')
put(W, T['land'] + 0.3, arcbuzz(T['boom'] - T['land'] - 0.3), -18, 0.1, dur=None, fade=0.02, name='reactor sparking')
put(W, T['land'] + 0.4, whine(T['boom'] - T['land'] - 0.4, 400, 5000), -16, 0.0, dur=None, fade=0.02, name='overload')
put(W, T['boom'] - 0.005, S('bigboom', 1.0), -3, 0.0, crack=True, dur=2.0, fade=0.8, name='BOOM reactor')
put(W, T['boom'], S('deep', 0.75), -6, 0.0, crack=True, dur=1.8, fade=0.8, name='boom body')
put(W, T['boom'] + 0.1, S('glassbig', 1.0), -12, 0.1, crack=True, dur=1.2, fade=0.4, name='glass')
put(W, T['boom'] + 0.3, S('fire', 1.0), -18, 0.0, dur=T['catchT'] - T['boom'] - 0.3, fade=0.3, name='burning')
put(W, T['catchT'] + 0.05, S('whoosh1', 1.3), -16, 0.0, crack=True, dur=0.4, name='trophy falls')
put(W, T['catchT'] + 0.44, S('knock', 1.4), -12, 0.0, crack=True, dur=0.2, name='catch')
put(W, T['catchT'] + 0.45, S('sparkle', 1.1), -15, 0.0, dur=1.0, fade=0.4, name='gleam')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# effects and ambience ducked under the narrator (7 dB / 4 dB) so no word is masked
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.25 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
W *= (1 - g * (1 - db(-7)))[:, None]; A *= (1 - g * (1 - db(-4)))[:, None]
OUT = W + V + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; effects ducked 7 dB under the voice; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
