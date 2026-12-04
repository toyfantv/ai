#!/usr/bin/env python3
"""ep852 (INV-052 The 7:00 AM School Bus): the sound and the mix from build/ep847/events.json (the director's T)
and build/ep847/timeline.json. No music. The narrator (Brady J), the kitchen room tone, outdoor air on the roof shot; real
clips copied from the ep805 / ep807 sfx folders into build/ep852/sfx, and synthesised ones (gas hiss, coil hum and crackle,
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
EP = 'ep852'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep852/sfx')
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



# shot sets from the director's times
sets = [(0, T['l2'] + 1.95, 'street'), (T['l3'] - 0.04, T['l4'] - 0.04, 'yard'), (T['l4'] - 0.04, DUR, 'school')]
def amb_set(name, a, b, g, cut=None):
    if b > a + 0.05: amb(name, a, b, g, cut)
st_end = T['l3'] - 0.04
amb_set('rain', 0, st_end, -21)
amb_set('rain', 0, st_end, -27, 900)
amb_set('birds', st_end, DUR, -27)
room_a = T['homeroom'] - 0.02
amb_set('room', room_a, T['flaming'] - 0.04, -28); amb_set('room', T['e4'] + 0.35, DUR, -28)

# ---- the street
put(W, 0.0, S('rollby', 1.0), -17, 0.4, dur=T['busStop'] + 0.4, fade=0.4, fin=0.2, name='bus rolls in')
put(W, T['busStop'] - 0.35, S('screech', 1.25), -22, 0.3, dur=0.6, fade=0.25, name='air brakes squeal')
put(W, T['busStop'] + 0.05, hiss(0.7), -22, 0.3, dur=None, fade=0.3, name='air brake hiss')
put(W, T['busStop'] + 0.3, lp(S('roar', 0.7), 600), -24, 0.2, dur=T['go'] - T['busStop'] - 0.3, fade=0.1, name='idle')
for k in range(9):
    t = T['l1'] + 0.08 + k * 0.29
    if t < T['turn']: put(W, t, hp(S('knock', 2.2 + 0.1 * (k % 3)), 300), -26, 0.0, crack=True, dur=0.12, name='splashing steps')
put(W, T['go'] - 0.04, S('rev', 1.0), -10, 0.2, dur=2.0, fade=0.6, name='he floors it')
put(W, T['go'], S('screech', 0.95), -16, 0.1, dur=0.9, fade=0.3, name='tyres spin')
put(W, T['hook'] - 0.01, S('punch', 0.9), -8, 0.0, crack=True, dur=0.4, name='mirror thwack')
put(W, T['hook'], S('metal', 1.4), -15, 0.0, crack=True, dur=0.4, fade=0.15, name='mirror clang')
put(W, T['hook'] + 0.02, S('whoosh', 0.9), -16, -0.2, crack=True, dur=0.6, fade=0.2, name='flung')
put(W, T['rel'] + 0.2, S('rollby', 1.3), -20, -0.6, dur=1.6, fade=0.8, name='bus speeds off')
for i in range(6):
    t = T[f'bin{i}']; pan = 0.3 - 0.12 * i
    put(W, t - 0.01, S('punch', 1.1 + 0.05 * i), -11, pan, crack=True, dur=0.3, name='body hits bin')
    off = [0.4, 3.1, 6.2, 9.0, 12.4, 15.5][i]
    put(W, t, S('clatter')[int(off * SR):], -10, pan, crack=False, dur=0.7, fade=0.25, name='plastic bin clatter')
    put(W, t + 0.03, S('crumple', 1.0 + 0.08 * i), -17, pan, crack=True, dur=0.4, name='garbage')
    put(W, t + 0.35, S('thud', 1.3 + 0.1 * i), -19, pan, crack=True, dur=0.3, name='bin lands')
put(W, T['restAt'] - 0.02, S('thud', 0.9), -11, -0.3, crack=True, dur=0.5, name='lands in the heap')
put(W, T['restAt'], S('crumple', 0.8), -14, -0.3, crack=True, dur=0.6, name='bags')

# ---- the yard
for k in range(3):
    put(W, T['strapW'] + 0.25 + k * 0.45, S('latch', 1.0 + 0.1 * k), -18, 0.1, crack=True, dur=0.25, name='strap cinch')
put(W, T['mattressW'] + 0.15, S('drill', 0.9), -18, 0.0, dur=0.45, fade=0.1, name='blowers rev')
put(W, T['go2'] - 0.02, S('drill', 1.0), -11, 0.0, dur=T['l4'] - T['go2'], fade=0.2, name='four blowers')
put(W, T['go2'], S('nitro', 0.9), -9, 0.0, crack=True, dur=T['l4'] - T['go2'], fade=0.3, name='jet roar')
put(W, T['go2'] + 0.1, S('fire', 1.0), -15, 0.0, dur=T['l4'] - T['go2'], fade=0.3, name='fire trail')
put(W, T['lip'] - 0.03, S('knock', 0.6), -13, 0.0, crack=True, dur=0.35, name='ramp bump')
put(W, T['lip'], S('whoosh2', 0.8), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='off the lip')

# ---- the school
put(W, T['l4'] - 0.04, S('fire', 0.9), -15, 0.2, dur=T['leap'] - T['l4'] + 0.4, fade=0.3, name='flaming bed passes')
put(W, T['l4'] - 0.04, lp(S('nitro', 0.8), 2500), -16, 0.2, dur=T['leap'] - T['l4'] + 0.3, fade=0.3, name='blowers overhead')
put(W, T['leap'] - 0.02, S('whoosh', 1.1), -14, -0.2, crack=True, dur=0.6, fade=0.2, name='the dive')
put(W, T['inWin'] + 0.05, S('swish', 1.0), -16, 0.0, dur=0.4, fade=0.1, name='through the window')
put(W, T['seat'] - 0.03, S('thud', 1.4), -12, 0.0, crack=True, dur=0.4, name='lands in the chair')
put(W, T['seat'], S('knock', 1.3), -17, 0.0, crack=True, dur=0.3, name='chair knock')
put(W, T['flaming'] - 0.04, S('fire', 0.85), -16, 0.0, dur=T['boom'] - T['flaming'] + 0.05, fade=0.05, name='bed burning')
put(W, T['plunge'], S('riser', 1.2), -18, 0.0, dur=T['boom'] - T['plunge'], fade=0.03, name='falling whistle')
put(W, T['plunge'], S('whoosh2', 0.7), -14, 0.0, crack=True, dur=T['boom'] - T['plunge'], fade=0.05, name='plunge')
put(W, T['boom'] - 0.005, S('bigboom', 1.0), -3, 0.0, crack=True, dur=2.2, fade=0.8, name='BOOM')
put(W, T['boom'], S('deep', 0.85), -5, 0.0, crack=True, dur=2.0, fade=0.8, name='boom body')
put(W, T['boom'] + 0.01, S('metal', 0.8), -10, 0.15, crack=True, dur=1.2, fade=0.4, name='bus crunch')
put(W, T['boom'] + 0.2, S('debris', 1.0), -12, -0.2, crack=True, dur=1.8, fade=0.6, name='debris rain')
put(W, T['boom'] + 0.9, S('crack', 0.7), -14, 0.2, crack=True, dur=0.8, fade=0.3, name='bus lands on its roof')
put(W, T['boom'] + 0.3, S('fire', 0.8), -18, 0.0, dur=DUR - T['boom'] - 0.3, fade=0.4, name='burning wreck')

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
