#!/usr/bin/env python3
"""ep855 (INV-055 The School Nurse's Ice Pack): the sound and the mix from build/ep855/events.json (the director's T)
and build/ep855/timeline.json. No music. The narrator (Brady J); clinic room tone, Arctic wind, the saucer's hum, the Moon's
silence; real clips copied from earlier episodes' sfx folders into build/ep855/sfx, synthesised ones (beam hum, alarm).
    python tools/ep855/mix.py   -> build/ep855/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep855'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep855/sfx')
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


CL0, CL1 = 0, T['polar'] - 0.04            # clinic
AR0, AR1 = CL1, T['l2'] - 0.04             # arctic
SH0, SH1 = AR1, T['crash'] - 0.04          # ship
MO0 = SH1                                  # moon
amb('room', CL0, CL1, -27)
amb('wind', AR0, AR1, -20)
amb('drone', SH0, SH1, -22, 1800)
put(A, AR0 + 1.0, hum(AR1 - AR0 - 1.0, 90, 0.2), -32, 0.0, dur=None, fade=0.3, fin=0.4, name='saucer hum')
amb('wind', MO0, DUR, -36, 500)

# ---- the clinic
put(W, T['soggy'] - 0.2, S('swish', 1.1), -20, 0.1, crack=True, dur=0.4, name='pack raised')
put(W, T['slap'] - 0.01, S('splat', 1.0), -8, 0.0, crack=True, dur=0.8, fade=0.2, name='SPLAT ice pack')
put(W, T['slap'], S('crumple', 1.6), -19, 0.0, crack=True, dur=0.4, name='gel squish')
for k in range(5):
    put(W, T['cures'] + k * 0.11, S('knock', 2.4), -25, 0.0, crack=True, dur=0.1, name='pat pat')
put(W, T['open'] - 0.05, S('latch', 0.9), -16, 0.2, crack=True, dur=0.3, name='freezer latch')
put(W, T['open'], S('creakw', 0.8), -17, 0.2, dur=0.9, fade=0.3, name='heavy door')
put(W, T['open'] + 0.05, hiss(1.4), -20, 0.25, dur=None, fade=0.6, name='cold air')
for k in range(5):
    put(W, T['walk0'] + 0.3 + k * 0.28, S('knock', 1.8), -27, 0.0, crack=True, dur=0.1, name='steps')
put(W, T['shove'] - 0.02, S('punch', 1.3), -14, 0.1, crack=True, dur=0.3, name='shove')
put(W, T['shove'] + 0.02, S('yelp', 1.0), -15, 0.1, crack=True, dur=0.5, name='yelp')

# ---- the arctic
put(W, T['rear'] - 0.05, S('roar', 1.0), -7, 0.3, crack=True, dur=1.6, fade=0.5, name='polar bear roar')
put(W, T['swat'] - 0.12, S('whoosh1', 1.0), -13, 0.3, crack=True, dur=0.4, name='paw swing')
put(W, T['swat'] - 0.01, S('punch2', 0.9), -5, 0.0, crack=True, dur=0.5, name='BACKHAND')
put(W, T['swat'], S('deep', 1.3), -12, 0.0, crack=True, dur=0.6, name='hit body')
put(W, T['swat'] + 0.03, S('whoosh2', 0.9), -15, -0.4, crack=True, dur=0.8, fade=0.3, name='flung')
for i in range(6):
    if f'ice{i}' in T:
        put(W, T[f'ice{i}'] - 0.01, S('thud', 1.2 + 0.1 * i), -11, -0.3, crack=True, dur=0.35, name='ice bounce')
        put(W, T[f'ice{i}'], S('ice2', 1.0 + 0.1 * i), -15, -0.3, crack=True, dur=0.6, fade=0.3, name='ice crunch')
put(W, T['ice0'] + 0.4, S('scrape_m', 0.8), -19, -0.3, dur=T['restA'] - T['ice0'] - 0.3, fade=0.2, name='slide on ice')
put(W, T['beamOn'] - 0.05, S('whrise', 1.0), -14, 0.0, crack=True, dur=0.8, fade=0.2, name='beam on')
put(W, T['beamOn'], hum(T['l2'] - T['beamOn'], 160, 0.6), -18, 0.0, dur=None, fade=0.2, fin=0.05, name='beam hum')
put(W, T['lift'], S('sparkle', 0.9), -18, 0.0, dur=1.2, fade=0.4, name='float up')
put(W, T['lift'] + 0.1, S('riser', 1.0), -19, 0.0, dur=T['l2'] - T['lift'] - 0.1, fade=0.1, name='rise')

# ---- the mothership
put(W, T['l2'] - 0.04, S('poof', 0.8), -15, 0.0, crack=True, dur=0.5, name='beam drops you in')
put(W, T['grab'], S('punch', 1.6), -17, 0.0, crack=True, dur=0.2, name='grab')
put(W, T['hurl'] - 0.15, S('throw', 1.0), -12, 0.0, crack=True, dur=0.5, name='hurl')
put(W, T['rel'], S('whoosh', 0.85), -13, -0.2, crack=True, dur=1.0, fade=0.4, name='flying')
for i, k in enumerate(['h1', 'h2', 'h3']):
    pan = [-0.5, -0.1, 0.3][i]
    put(W, T[k] - 0.01, S('punch1' if i % 2 == 0 else 'punch2', 1.0 + 0.08 * i), -7, pan, crack=True, dur=0.4, name='FACE on panel')
    put(W, T[k], S('glass', 1.0 + 0.1 * i), -11, pan, crack=True, dur=0.7, fade=0.3, name='screen cracks')
    put(W, T[k] + 0.02, S('zap' if i % 2 == 0 else 'zap2', 1.0), -13, pan, crack=True, dur=0.8, fade=0.3, name='sparks')
put(W, T['land'] - 0.01, S('thud', 0.9), -10, 0.2, crack=True, dur=0.5, name='floor')
put(W, T['land'], S('clang1', 0.9), -18, 0.2, crack=True, dur=0.6, fade=0.3, name='metal floor')
put(W, T['l3'] - 0.2, crackle(T['l4'] - T['l3']), -30, 0.3, dur=None, fade=0.3, name='panel crackle')
put(W, T['shoveP'], S('punch', 1.4), -15, -0.3, crack=True, dur=0.3, name='shove pilot')
put(W, T['yk'] - 0.03, S('screech', 1.1), -14, 0.0, crack=True, dur=0.7, fade=0.3, name='wheel yank')
put(W, T['yk'], alarm(T['crash'] - T['yk']), -22, 0.0, dur=None, fade=0.05, name='alarm')
put(W, T['yk'] + 0.05, S('whrise', 0.7), -16, 0.0, dur=T['crash'] - T['yk'], fade=0.05, name='dive')

# ---- the Moon
put(W, T['crash'] - 0.04, S('riser', 1.4), -15, 0.0, dur=T['hitM'] - T['crash'] + 0.04, fade=0.03, name='falling whistle')
put(W, T['crash'] - 0.04, hum(T['hitM'] - T['crash'], 110, 1.0), -20, 0.0, dur=None, fade=0.03, name='saucer spin')
put(W, T['hitM'] - 0.005, S('crash', 1.0), -5, -0.2, crack=True, dur=1.4, fade=0.5, name='CRASH')
put(W, T['hitM'], S('bigboom', 1.3), -9, -0.2, crack=True, dur=1.5, fade=0.6, name='impact boom')
put(W, T['hitM'] + 0.05, S('debris', 1.0), -14, -0.2, crack=True, dur=1.5, fade=0.5, name='moon rocks')
put(W, T['hitM'] + 0.3, S('fire', 0.9), -22, -0.3, dur=DUR - T['hitM'] - 0.3, fade=0.5, name='wreck burning')
put(W, T['rise'], S('scrape_m', 1.2), -20, 0.3, dur=0.4, name='nurse rises')
put(W, T['hop'] + 0.45, S('thud', 1.5), -17, 0.3, crack=True, dur=0.3, name='lands')
put(W, T['aim'] - 0.1, S('latch', 1.0), -13, 0.3, crack=True, dur=0.3, name='bazooka shoulder')
put(W, T['aim'] + 0.08, S('knock', 1.2), -17, 0.3, crack=True, dur=0.2, name='click')
put(W, T['fire'] - 0.01, S('bigboom', 1.8), -9, 0.3, crack=True, dur=0.5, fade=0.2, name='bazooka launch')
put(W, T['fire'], S('nitro', 1.2), -11, 0.1, crack=True, dur=T['boom'] - T['fire'] + 0.05, fade=0.05, name='rocket')
put(W, T['boom'] - 0.005, S('bigboom', 1.0), -3, -0.1, crack=True, dur=2.0, fade=0.8, name='BOOM')
put(W, T['boom'], S('deep', 0.85), -6, -0.1, crack=True, dur=1.8, fade=0.8, name='boom body')
put(W, T['boom'] + 0.05, S('whoosh2', 0.7), -12, 0.0, crack=True, dur=1.4, fade=0.5, name='launched')
put(W, T['boom'] + 0.4, S('whrise', 0.8), -16, 0.0, dur=DUR - T['boom'] - 0.4, fade=0.6, name='into orbit')
put(W, DUR - 1.2, S('sparkle', 1.2), -17, 0.0, dur=1.1, fade=0.4, name='twinkle')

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
