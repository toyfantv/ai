#!/usr/bin/env python3
"""ep847 (INV-047 How You Invented the Pop-Up Toaster): the sound and the mix from build/ep847/events.json (the director's T)
and build/ep847/timeline.json. No music. The narrator (Brady J), the kitchen room tone, outdoor air on the roof shot; real
clips copied from the ep805 / ep807 sfx folders into build/ep847/sfx, and synthesised ones (gas hiss, coil hum and crackle,
arc buzz, railgun whine, dial clicks).
    python tools/ep847/mix.py   -> build/ep847/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep847'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep847/sfx')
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


amb('room', 0, T['roof'], -30); amb('room', T['roof'] + 0.8, DUR, -30)
n = int(0.9 * SR); put(A, T['roof'], norm(lp(rng.standard_normal(n), 900)), -30, dur=None, fade=0.3, fin=0.1, name='outdoor air')

# ------------------------------------------------------------------ effects
put(W, 0, hiss(T['drop']), -30, -0.2, dur=None, fade=0.2, name='gas')
put(W, T['flare'] - 0.03, S('fire', 1.1), -14, -0.2, dur=0.9, fade=0.3, name='flare')
put(W, T['flare'] - 0.02, S('whoosh', 1.3), -18, -0.2, crack=True, dur=0.5, fade=0.2, name='flare whoosh')
put(W, T['burn'], S('sizzle', 1.0), -15, 0.1, dur=0.6, fade=0.2, name='knuckle sizzle')
put(W, T['drop'], S('swish', 1.2), -20, 0.0, dur=0.4, fade=0.15, name='slice falls')
put(W, T['land'] - 0.01, S('thud', 1.5), -12, 0.0, crack=True, dur=0.4, name='splat')
put(W, T['land'], lp(S('crumple', 0.7), 3000), -20, 0.0, crack=True, dur=0.3, name='splat butter')
put(W, T['plug'] - 0.02, S('latch', 1.4), -16, 0.2, crack=True, dur=0.3, name='switch')
put(W, T['plug'], hum(T['snap'] - T['plug'], 110, 0.6), -24, 0.0, dur=None, fade=0.03, name='coil hum')
put(W, T['iron'], crackle(T['snap'] - T['iron'], 25), -24, 0.0, dur=None, fade=0.03, name='coil crackle')
put(W, T['snap'] - 0.01, S('crack', 1.6), -11, 0.0, crack=True, dur=0.5, fade=0.2, name='wire snaps')
put(W, T['snap'], S('sparkle', 1.3), -16, 0.1, dur=1.0, fade=0.4, name='sparks')
put(W, T['snap'], crackle(1.0, 90), -19, -0.1, dur=None, fade=0.4, name='spark crackle')
put(W, T['glowW'] - 0.1, hum(T['l3'] - T['glowW'] + 0.1, 100, 0.1), -27, 0.0, dur=None, fade=0.1, name='nichrome hum')
put(W, T['l3'] - 0.05, S('ding', 1.2), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='genius ding')
put(W, T['l3'], S('riser', 2.0), -26, 0, dur=0.3, fade=0.1, name='freeze')
put(W, T['trip'], S('tick', 1.0), -15, 0.0, crack=True, dur=0.2, name='latch trips')
put(W, T['pop0'] - 0.01, S('pop', 1.0), -12, 0.0, crack=True, dur=0.5, fade=0.2, name='pop (cutaway)')
put(W, T['pop'] - 0.01, S('pop', 0.95), -11, 0.0, crack=True, dur=0.5, fade=0.2, name='pop')
put(W, T['pop'] + 0.02, S('ding', 1.0), -15, 0.0, crack=True, dur=0.9, fade=0.4, name='toaster ding')
put(W, T['warm'] + 0.15, clicks(10, T['so5'] - T['warm'] - 0.25), -15, 0.1, dur=None, fade=0.02, name='dial clicks')
put(W, T['dropW'] + 0.05, S('whoosh', 1.4), -20, 0.0, crack=True, dur=0.35, fade=0.1, name='spring falls')
put(W, T['springIn'] - 0.01, S('boomd', 1.4), -9, 0.0, crack=True, dur=0.7, fade=0.3, name='spring lands')
put(W, T['springIn'], S('knock', 0.6), -13, 0.0, crack=True, dur=0.4, name='spring clank')
put(W, T['arcHit'] - 0.02, S('crack', 2.0), -14, 0.3, crack=True, dur=0.3, name='arc strike')
put(W, T['arcHit'], arcbuzz(0.7), -17, 0.3, dur=None, fade=0.15, name='arc buzz')
put(W, T['l6'], whine(T['boom'] - T['l6'] + 0.02), -17, 0.0, dur=None, fade=0.01, name='railgun charge')
put(W, T['l6'], hum(T['boom'] - T['l6'], 55, 1.0), -21, 0.0, dur=None, fade=0.01, name='charge hum')
put(W, T['boom'], S('bigboom', 1.1), -4, 0.0, crack=True, dur=1.4, fade=0.5, name='BOOM')
put(W, T['boom'] + 0.01, S('deep', 0.85), -6, 0.0, crack=True, dur=1.4, fade=0.6, name='boom body')
put(W, T['boom'] + 0.02, S('crack', 0.8), -10, 0.1, crack=True, dur=0.8, fade=0.3, name='ceiling splits')
put(W, T['boom'] + 0.15, S('debris', 1.0), -13, -0.2, crack=True, dur=1.2, fade=0.4, name='plaster')
put(W, T['bedHit'] - 0.02, S('crack', 0.9), -8, 0.2, crack=True, dur=0.8, fade=0.3, name='floor bursts')
put(W, T['bedHit'], S('whrise', 1.4), -13, 0.0, crack=True, dur=0.7, fade=0.3, name='slices up')
put(W, T['bedHit'] + 0.1, S('debris', 1.2), -15, 0.2, crack=True, dur=0.9, fade=0.3, name='splinters')
put(W, T['roofHit'] - 0.02, S('bigboom', 1.3), -9, 0.0, crack=True, dur=1.0, fade=0.4, name='roof burst')
put(W, T['roofHit'] + 0.1, S('debris', 0.8), -14, 0.0, crack=True, dur=1.0, fade=0.4, name='shingles')
put(W, T['l7'] - 0.3, lp(S('debris', 1.6), 2500), -27, -0.3, crack=True, dur=1.6, fade=0.6, name='dust trickle')
for k, key in enumerate(['flump1', 'flump2']):
    put(W, T[key] - 0.35, S('swish', 0.8 + 0.1 * k), -24, 0.1, dur=0.4, fade=0.1, name='flutter')
    put(W, T[key] - 0.01, S('thud', 1.8 + 0.1 * k), -15, 0.0, crack=True, dur=0.3, name='flump on plate')
put(W, T['l8'] + 0.4, S('crumple', 1.3), -18, 0.0, crack=True, dur=0.3, name='crunch bite')
put(W, T['l8'] + 0.05, S('ding', 0.9), -19, 0.0, crack=True, dur=1.4, fade=0.6, name='congrats ding')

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
