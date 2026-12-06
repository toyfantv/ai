#!/usr/bin/env python3
"""ep857 (INV-057 The Bathroom Hand Dryer): the sound and the mix from build/ep857/events.json (the director's T)
and build/ep857/timeline.json. No music. The narrator (Brady J); bathroom room tone and a real hand dryer under a jet engine, the tornado's roar, the sea,
the parking lot burning; Creator Store clips (tools/ep857/fetch.py) and clips copied from earlier episodes, a synthesised spin-up whine.
    python tools/ep857/mix.py   -> build/ep857/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep857'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep857/sfx')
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



BA0, BA1 = 0, T['kIn']          # bathroom
KA0, KA1 = BA1, T['sea']        # kansas
SE0, SE1 = KA1, T['lotIn']      # sea
LO0 = SE1                       # parking lot
amb('room', BA0, BA1, -28)
amb('tornado', KA0, KA1, -13)
amb('wind', KA0, KA1, -18)
amb('sealap', SE0, SE1, -19)
amb('gulls', SE0, SE1, -27)
amb('wind', SE0, SE1, -30, 900)

# ---- the bathroom: a real dryer, then a jet engine under it (the gag), the press, the hurricane, four doors, the wall
put(W, 0.0, S('dryer'), -15, -0.2, dur=T['l1'] - 0.1, fade=0.3, name='hand dryer')
put(W, T['jet'] - 0.25, S('jet'), -15, -0.2, dur=T['l1'] - T['jet'] + 0.15, fade=0.4, fin=0.25, name='jet engine roar')
for k in range(6):
    put(W, T['leave'] + 0.2 + k * 0.27, S('knock', 3.2), -32, -0.1, crack=True, dur=0.06, name='drip')
put(W, T['press'] - 0.02, S('latch', 1.4), -11, -0.2, crack=True, dur=0.25, name='button click')
put(W, T['spinup'], whine(T['blast'] - T['spinup'] + 0.05, 220, 2600), -15, -0.2, dur=None, fade=0.03, name='spin-up whine')
put(W, T['spinup'] + 0.1, S('metal', 1.6), -22, -0.2, crack=True, dur=0.6, fade=0.3, name='dryer rattles')
put(W, T['blast'] - 0.01, S('bigboom', 1.5), -9, -0.3, crack=True, dur=0.8, fade=0.3, name='BLAST')
put(W, T['blast'], S('jet', 1.0), -6, -0.2, dur=T['kIn'] - T['blast'], fade=0.2, name='hurricane jet')
put(W, T['blast'] + 0.05, S('whoosh2', 0.8), -10, 0.0, crack=True, dur=1.2, fade=0.4, name='wind')
put(W, T['go'] - 0.05, S('yelp', 1.0), -13, 0.0, crack=True, dur=0.6, name='yelp')
for i, th in enumerate(T['dk']):
    pan = -0.4 + 0.25 * i
    put(W, th - 0.01, S('door_slam', 1.0 + 0.08 * i), -7, pan, crack=True, dur=0.5, fade=0.2, name='STALL DOOR')
    put(W, th, S('clang1' if i % 2 == 0 else 'clang2', 1.1 + 0.05 * i), -13, pan, crack=True, dur=0.5, fade=0.2, name='door metal')
    put(W, th + 0.01, S('punch1' if i % 2 else 'punch2', 1.1), -14, pan, crack=True, dur=0.3, name='body hit')
put(W, T['wall'] - 0.01, S('crash', 1.0), -5, 0.4, crack=True, dur=1.0, fade=0.4, name='THROUGH THE WALL')
put(W, T['wall'], S('debris', 1.0), -11, 0.4, crack=True, dur=1.0, fade=0.4, name='tiles')

# ---- Kansas: the cow, the tractor, the jaw, the spin out
put(W, T['kIn'], S('whoosh1', 0.8), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='out into the field')
put(W, T['suck'] - 0.1, S('whrise', 0.8), -14, 0.0, dur=1.2, fade=0.4, name='sucked up')
put(W, T['suck'] + 0.7, S('moo', 1.0), -11, 0.4, crack=True, dur=1.6, fade=0.4, name='cow moo')
put(W, T['flying'] - 0.1, S('whoosh', 0.7), -12, -0.3, crack=True, dur=0.9, fade=0.3, name='tractor flies by')
put(W, T['hit'] - 0.25, S('whoosh1', 0.9), -11, 0.0, crack=True, dur=0.35, name='tractor swing')
put(W, T['hit'] - 0.01, S('punch2', 0.85), -3, 0.0, crack=True, dur=0.5, name='JAW')
put(W, T['hit'], S('clang2', 0.8), -9, 0.0, crack=True, dur=0.7, fade=0.3, name='tractor metal')
put(W, T['hit'] + 0.01, S('deep', 1.2), -9, 0.0, crack=True, dur=0.6, name='hit body')
put(W, T['hit'] + 0.05, S('yelp', 0.9), -14, 0.0, crack=True, dur=0.5, name='yelp')
put(W, T['hit'] + 0.1, S('whoosh2', 0.9), -12, 0.3, crack=True, dur=1.0, fade=0.4, name='spun out')
put(W, T['sea'] - 0.3, S('whistle', 1.0), -15, 0.0, dur=T['land'] - T['sea'] + 0.3, fade=0.05, name='falling whistle')

# ---- the battleship
put(W, T['land'] - 0.01, S('thud', 0.9), -5, 0.0, crack=True, dur=0.6, name='DECK')
put(W, T['land'], S('wood', 1.0), -10, 0.0, crack=True, dur=0.7, fade=0.3, name='planks crack')
put(W, T['land'] + 0.02, S('crack', 1.0), -14, 0.0, crack=True, dur=0.5, name='splinters')
put(W, T['carry'] + 0.1, S('knock', 1.6), -24, 0.0, crack=True, dur=0.1, name='steps')
for k in range(5):
    put(W, T['carry'] + 0.3 + k * 0.24, S('knock', 1.7), -24, 0.1, crack=True, dur=0.1, name='steps')
put(W, T['shove'] - 0.02, S('throw', 1.0), -12, 0.2, crack=True, dur=0.5, name='shove')
put(W, T['shove'] + 0.05, S('scrape_m', 1.1), -12, 0.2, dur=T['inside'] - T['shove'], fade=0.1, name='sliding into the barrel')
put(W, T['inside'] - 0.02, S('clang1', 0.7), -9, 0.2, crack=True, dur=0.7, fade=0.3, name='bottom of the barrel')
put(W, T['raise'], S('screech', 0.55), -15, 0.2, dur=0.55, fade=0.2, name='turret elevates')
put(W, T['fire'] - 0.01, S('cannon', 1.0), -2, 0.0, crack=True, dur=2.2, fade=0.8, name='SIXTEEN-INCH GUN')
put(W, T['fire'], S('bigboom', 0.8), -6, 0.0, crack=True, dur=1.6, fade=0.6, name='boom')
put(W, T['fire'], S('deep', 0.7), -6, 0.0, crack=True, dur=1.4, fade=0.6, name='boom body')

# ---- the parking lot
put(W, T['lotIn'] - 0.05, S('whistle', 1.15), -13, -0.3, dur=T['hitCar'] - T['lotIn'] + 0.05, fade=0.04, name='incoming')
put(W, T['hitCar'] - 0.01, S('carboom', 1.0), -2, 0.0, crack=True, dur=2.4, fade=0.8, name='SEDAN')
put(W, T['hitCar'], S('glassbig', 1.0), -9, 0.0, crack=True, dur=0.9, fade=0.3, name='windows')
put(W, T['hitCar'], S('crash', 0.9), -8, 0.0, crack=True, dur=1.0, fade=0.3, name='crumple')
put(W, T['hitCar'] + 0.3, S('fire', 1.0), -17, 0.0, dur=DUR - T['hitCar'] - 0.3, fade=0.4, name='burning')
ks = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]   # the chain cars' k (ep857.js: |bay| - 1 (+0.5 west of the sedan))
for j, k in enumerate(ks):
    t0 = T['chain'] + k * 0.24; pan = [-0.5, 0.5, -0.3, 0.3, -0.7, 0.7, 0.0, -0.2][j % 8]
    put(W, t0 - 0.01, S(['carboom2', 'boom', 'boom2', 'bigboom'][j % 4], 1.0 + 0.05 * (j % 3)), -7 - j * 0.6, pan, crack=True, dur=1.6, fade=0.6, name='chain boom')
    if j % 2 == 0: put(W, t0, S('glass', 1.1), -15, pan, crack=True, dur=0.6, fade=0.2, name='glass')
put(W, T['chain'] + 0.1, S('debris', 0.8), -13, 0.0, crack=True, dur=1.6, fade=0.6, name='debris rain')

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
