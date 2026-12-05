#!/usr/bin/env python3
"""ep858 (INV-053 The Lost & Found Bin): the sound and the mix from build/ep858/events.json (the director's T)
and build/ep858/timeline.json. No music. The narrator (Brady J), hallway tone, shaft / sky wind, French field birds,
desert wind; real clips copied from ep852's and older episodes' sfx folders into build/ep858/sfx, hoof clops and the
jet pass built from them.
    python tools/ep858/mix.py   -> build/ep858/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep858'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep858/sfx')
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




# ------------------------------------------------------------------ the sets
fr_a, de_a = T['outSky'], T['nevada'] - 0.12
amb('gymamb', 0, T['inShaft'], -27, 3000)
amb('wind', T['inShaft'] - 0.1, T['land'], -16)
amb('birds', T['land'] - 0.05, de_a, -25)
amb('crowd', T['knight'] - 0.2, de_a - 0.6, -30, 2500)
amb('wind', T['castle'] - 0.1, de_a, -20)
amb('wind', de_a, DUR, -27, 1800)

# ---- the hall
put(W, T['l0'] + 0.6, S('clothes', 0.9), -24, 0.1, dur=1.0, fade=0.3, name='heap shifts')
put(W, T['lean'] + 0.15, S('clothes', 1.0), -18, 0.0, dur=1.1, fade=0.3, name='rummage')
put(W, T['hoodie1'] - 0.1, S('clothes', 1.15), -18, 0.0, dur=0.9, fade=0.3, name='rummage 2')
put(W, T['yank'] - 0.35, S('riser', 1.6), -20, 0.0, dur=0.4, fade=0.05, name='bin suck rise')
put(W, T['yank'] - 0.02, S('whoosh2', 0.7), -10, 0.0, crack=True, dur=0.8, fade=0.3, name='yanked in')
put(W, T['yank'], S('poof', 0.8), -14, 0.0, crack=True, dur=0.6, name='gulp')
# ---- the shaft: jackets flapping past
for k in range(7):
    t = T['inShaft'] + 0.05 + k * 0.25
    if t < T['outSky'] - 0.1: put(W, t, S('clothes', 1.2 + 0.07 * (k % 4)), -15, 0.35 * ((-1) ** k), dur=0.3, fade=0.12, name='jacket flap')
put(W, T['inShaft'], S('whoosh', 0.75), -14, 0.0, crack=True, dur=0.9, fade=0.4, name='falling')
put(W, T['outSky'] - 0.03, S('whoosh2', 0.9), -11, 0.0, crack=True, dur=0.9, fade=0.4, name='out of the clouds')
put(W, T['land'] - 0.01, S('thud', 0.9), -8, 0.0, crack=True, dur=0.5, name='faceplant')
put(W, T['land'], S('flop', 1.0), -12, 0.0, crack=True, dur=0.6, name='flop')
# ---- the joust: hoof clops
g0 = T['knight'] - 0.3
for k in range(40):
    t = g0 + k * 0.12 + (0.04 if k % 4 == 1 else 0)
    if t > T['hit'] + 0.9: break
    put(W, t, lp(S('knock', 0.75 + 0.05 * (k % 3)), 1500), -14 + (3 if k % 4 == 0 else 0), 0.2, crack=True, dur=0.14, name='hoof')
put(W, T['knight'] - 0.1, S('helm', 1.0), -18, 0.2, crack=True, dur=0.8, fade=0.3, name='armour rattle')
put(W, T['hit'] - 0.02, S('punch', 0.85), -6, 0.0, crack=True, dur=0.45, name='LANCE HIT')
put(W, T['hit'], S('clang1', 0.9), -10, 0.0, crack=True, dur=0.6, fade=0.2, name='lance clang')
put(W, T['hit'] + 0.01, S('crack', 1.3), -14, 0.0, crack=True, dur=0.35, name='ribs')
put(W, T['hit'] + 0.03, S('whoosh', 0.85), -11, -0.2, crack=True, dur=0.8, fade=0.3, name='launched')
put(W, T['launching'] - 0.05, S('whoosh2', 1.05), -13, 0.3, crack=True, dur=0.8, fade=0.3, name='head over heels')
put(W, T['castle'] - 0.1, S('swish', 0.8), -14, 0.0, dur=0.6, fade=0.2, name='over the wall')
# ---- the desert
put(W, T['landD'] - 0.12, S('whoosh', 1.1), -14, 0.0, crack=True, dur=0.3, fade=0.1, name='incoming')
put(W, T['landD'] - 0.01, S('thud', 0.8), -6, 0.0, crack=True, dur=0.6, name='SAND THUD')
put(W, T['landD'], lp(S('debris', 0.9), 3500), -14, 0.0, crack=True, dur=0.9, fade=0.4, name='sand spray')
put(W, T['pop'] - 0.02, S('poof', 1.1), -12, 0.0, crack=True, dur=0.5, name='head pops out')
for k in range(8):
    t = T['run'] + 0.05 + k * 0.17
    if t < T['dive']: put(W, t, S('stepg', 1.0 + 0.06 * (k % 3)), -17, 0.0, crack=True, dur=0.2, name='sand steps')
put(W, T['dive'], S('whoosh', 1.2), -13, 0.0, crack=True, dur=0.4, fade=0.1, name='dive')
put(W, T['hug'] - 0.01, S('thud', 1.2), -9, 0.0, crack=True, dur=0.4, name='tackle')
put(W, T['hug'] + 0.02, S('clothes', 0.95), -14, 0.0, dur=0.7, fade=0.3, name='hoodie squeeze')
put(W, T['hug'] + 0.05, S('splat', 1.5), -19, 0.0, crack=True, dur=0.3, name='prickle')
# ---- the jet and the bomb
jp = T['stealth'] - 0.5
put(W, jp, S('roar2', 0.85), -9, -0.6, dur=2.6, fade=1.2, fin=0.6, name='jet pass')
put(W, jp + 0.2, lp(S('drone', 0.8), 800), -12, -0.3, dur=2.4, fade=1.0, fin=0.5, name='jet rumble')
put(W, T['stealth'], S('whoosh2', 0.6), -12, 0.4, crack=True, dur=1.2, fade=0.5, name='jet sweep')
put(W, T['drop'] - 0.04, S('latch', 0.8), -12, 0.0, crack=True, dur=0.3, name='bomb release')
fall = T['boom'] - T['drop']
put(W, T['drop'] + 0.05, S('whistle', max(0.6, 1.9 / fall)), -10, 0.0, dur=fall - 0.05, fade=0.02, fin=0.15, name='bomb whistle')
put(W, T['boom'] - 0.005, S('bigboom', 1.0), -3, 0.0, crack=True, dur=2.2, fade=0.8, name='BOOM')
put(W, T['boom'], S('nuke', 1.0), -7, 0.0, crack=True, dur=2.6, fade=1.0, name='blast body')
put(W, T['boom'], S('deep', 0.85), -6, 0.0, crack=True, dur=2.0, fade=0.8, name='boom low end')
put(W, T['boom'] + 0.25, S('debris', 1.0), -12, -0.2, crack=True, dur=1.8, fade=0.6, name='debris rain')
put(W, T['boom'] + 0.4, S('fire', 0.8), -19, 0.0, dur=DUR - T['boom'] - 0.4, fade=0.4, name='smouldering')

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
