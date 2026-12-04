#!/usr/bin/env python3
"""ep849 (INV-049 The Middle School Locker): the sound and the mix from build/ep847/events.json (the director's T)
and build/ep847/timeline.json. No music. The narrator (Brady J), a corridor room tone; real
clips copied from earlier episodes' sfx folders into build/ep849/sfx (clangs, kick, splash, cart roll, blast, debris), and
synthesised ones (dial clicks, stink hiss, fob beeps, charge whine, the slow-motion rumble).
    python tools/ep849/mix.py   -> build/ep849/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep849'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep849/sfx')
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



def beep(f=2400, d=0.08):
    n = int(d * SR); tt = np.arange(n) / SR; return norm(np.sign(np.sin(2 * np.pi * f * tt)) * 0.6 * env(n, 0.003, 0.01))


def rumble(d):
    n = int(d * SR); return norm(lp(rng.standard_normal(n), 140) * env(n, 0.05, 0.6))


amb('room', 0, DUR, -31)
# ---- line 0: the yanks (locker rattles), the stink hiss
for k, y0 in enumerate(T['yanks']):
    put(W, y0 + 0.08, S('clang1', 1.15 + 0.07 * (k % 3)), -17 + (3 if k >= 4 else 0), -0.1, crack=True, dur=0.5, name='yank rattle')
put(W, T['slip'], S('whoosh', 1.4), -20, 0, crack=True, dur=0.4, name='hand slips')
put(W, 0.3, norm(bp(rng.standard_normal(int(3.0 * SR)), 300, 2500)) * env(int(3.0 * SR), 0.4, 0.5)[:, None] if False else norm(bp(rng.standard_normal(int(3.0 * SR)), 300, 2500) * env(int(3.0 * SR), 0.4, 0.5)), -34, 0, dur=None, name='stink hiss')
# ---- line 1: the dial clicks, the breath, the clunk
put(W, T['right'], clicks(14, T['d30'] - T['right']), -18, 0.1, dur=None, fade=0.02, name='dial right')
put(W, T['dl0'], clicks(10, T['dl1'] - T['dl0']), -18, 0.1, dur=None, fade=0.02, name='dial left')
put(W, T['clunk'] - 0.01, S('knock', 0.8), -10, 0, crack=True, dur=0.4, name='clunk')
put(W, T['clunk'], S('latch', 0.9), -13, 0, crack=True, dur=0.35, name='jam')
# ---- line 2: the kick, the latch snap, the flight, the bucket
put(W, T['wind'], S('swish', 1.1), -20, 0, dur=0.35, fade=0.1, name='wind up')
put(W, T['kickHit'] - 0.01, S('kick', 1.0), -9, 0, crack=True, dur=0.4, name='boot')
put(W, T['kickHit'], S('clang2', 0.9), -10, 0, crack=True, dur=1.0, fade=0.4, name='locker clang')
put(W, T['latch'], S('tick', 0.7), -16, 0, crack=True, dur=0.2, name='latch tick')
put(W, T['snapHit'] - 0.02, S('door_slam', 0.9), -6, 0, crack=True, dur=1.0, fade=0.3, name='door snaps')
put(W, T['snapHit'], S('punch1', 0.9), -8, 0, crack=True, dur=0.5, name='door hits you')
put(W, T['snapHit'] + 0.02, S('whoosh', 0.85), -15, 0, crack=True, dur=0.8, fade=0.2, name='launch')
put(W, T['snapHit'] + 0.05, S('yelp', 1.0), -14, 0, crack=True, dur=0.7, fade=0.2, name='yelp')
put(W, T['b1'] - 0.01, S('thud', 1.0), -9, 0, crack=True, dur=0.6, name='floor bounce 1')
put(W, T['b1'], S('punch2', 1.1), -14, 0, crack=True, dur=0.4, name='bounce slap')
put(W, T['b2'] - 0.01, S('thud', 1.15), -10, 0, crack=True, dur=0.6, name='floor bounce 2')
put(W, T['b2'] + 0.02, S('bonk', 1.0), -16, 0, crack=True, dur=0.6, name='bounce bonk')
put(W, T['land'] - 0.02, S('metal', 1.1), -9, 0, crack=True, dur=0.9, fade=0.3, name='into the bucket')
put(W, T['land'], S('splash', 1.0), -9, 0, crack=True, dur=1.4, fade=0.5, name='splash')
put(W, T['land'] + 0.1, S('roll', 1.0), -15, 0.1, dur=T['roll1'] - T['land'] - 0.05, fade=0.15, name='bucket rolls')
put(W, T['roll1'] - 0.01, S('cartcrash', 1.2), -10, 0, crack=True, dur=0.9, fade=0.3, name='bucket hits the wall')
# ---- line 3: the clamps and sparks, the tape, the twist
put(W, T['clampR'], S('latch', 1.5), -15, 0, crack=True, dur=0.25, name='red clamp')
put(W, T['clampB'] - 0.01, S('crack', 1.8), -10, 0, crack=True, dur=0.4, name='black clamp spark')
put(W, T['clampB'], S('sparkle', 1.3), -16, 0, dur=0.7, fade=0.3, name='sparks')
put(W, T['tape'] - 0.2, lp(S('crumple', 1.4) if (C / 'crumple.wav').exists() else S('swish', 1.6), 4000), -18, 0, crack=True, dur=0.4, name='tape')
put(W, T['twist'], S('crack', 2.2), -17, 0, crack=True, dur=0.25, name='wire spark')
# ---- line 4: the fob, the charge, the blast, the slow motion, the wall, the landing
put(W, T['press'], beep(2600, 0.07), -14, 0.1, dur=None, name='fob beep')
put(W, T['press'] + 0.12, beep(2600, 0.07), -14, 0.1, dur=None, name='fob beep 2')
t = T['press'] + 0.4
while t < T['boom'] - 0.05:
    u = (t - T['press']) / (T['boom'] - T['press']); put(W, t, beep(1800 + 1200 * u, 0.05), -20 + 6 * u, -0.1, dur=None, name='module beep'); t += 0.5 * (1 - u) ** 1.6 + 0.06
put(W, T['accidentally'], whine(T['boom'] - T['accidentally'] + 0.02, 200, 3000), -24, 0, dur=None, fade=0.01, name='charge whine')
put(W, T['boom'], S('bigboom', 1.0), -3, 0, crack=True, dur=2.2, fade=0.8, name='BOOM')
put(W, T['boom'] + 0.01, S('deep', 0.8), -5, 0, crack=True, dur=2.0, fade=0.8, name='boom body')
put(W, T['boom'] + 0.02, S('clang2', 0.7), -10, 0.2, crack=True, dur=1.0, fade=0.4, name='door rips')
put(W, T['slow0'], rumble(T['slow1'] - T['slow0'] + 0.1), -12, 0, dur=None, fade=0.05, name='slow-motion rumble')
put(W, T['slow0'] + 0.1, S('riser', 0.5), -24, 0, dur=T['slow1'] - T['slow0'] - 0.1, fade=0.05, name='slow-motion swell')
put(W, T['slow1'] - 0.01, S('crash', 0.9), -5, 0.1, crack=True, dur=1.1, fade=0.3, name='WALL')
put(W, T['slow1'], S('debris', 0.9), -8, 0.1, crack=True, dur=2.2, fade=0.8, name='cinderblocks')
put(W, T['slow1'] + 0.02, S('deep', 1.1), -9, 0, crack=True, dur=1.0, fade=0.5, name='wall body')
land = T['slow1'] + 0.58
put(W, land - 0.01, S('thud', 0.9), -9, 0.2, crack=True, dur=0.6, name='kid lands')
put(W, land + 0.25, lp(S('debris', 1.3), 3000), -16, 0.2, crack=True, dur=1.2, fade=0.5, name='rubble settles')
put(W, T['e4'] + 0.4, S('tick', 1.4), -22, 0, crack=True, dur=0.2, name='debris tick')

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
