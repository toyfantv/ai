#!/usr/bin/env python3
"""ep850 (INV-050 High School Cafeteria Pizza): the sound and the mix from build/ep850/events.json (the director's T) and
build/ep850/timeline.json. No music. The narrator (Brady J), a lunchroom murmur bed; real clips copied from sibling
episodes' sfx folders into build/ep850/sfx, plus a synthesised frost hiss and weld arc.
    python tools/ep850/mix.py   -> build/ep850/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep850'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep850/sfx')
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



amb('murmur', 0, DUR, -27)
amb('room', 0, DUR, -33)

# ------------------------------------------------------------------ 1 hook: the slice thunks on the table, flops, springs flat
put(W, 0.1, S('dishes', 1.0), -28, 0.2, dur=1.5, fade=0.6, name='trays')
put(W, T['knock'] - 0.01, S('thud', 1.3), -10, 0.0, crack=True, dur=0.4, name='THUNK')
put(W, T['knock'], S('knock', 0.7), -14, 0.0, crack=True, dur=0.3, name='thunk wood')
put(W, T['fold'] - 0.05, S('flop', 0.9), -15, 0.0, crack=True, dur=0.5, name='fold')
put(W, T['flat'], S('flop', 1.4), -13, 0.0, crack=True, dur=0.4, name='springs flat')
# ------------------------------------------------------------------ 2 frisbee, pillar, freshman over three tables
put(W, T['rel'] - 0.12, S('throw', 1.0), -12, -0.2, crack=True, dur=0.6, name='throw')
for k in range(4): put(W, T['rel'] + 0.05 + k * (T['pil'] - T['rel']) / 4, S('whoosh1', 1.2 + 0.1 * k), -19 + k, 0.2 * k - 0.3, crack=True, dur=0.5, fade=0.15, name='spin')
put(W, T['pil'] - 0.01, S('clang1', 0.8), -9, 0.3, crack=True, dur=0.7, fade=0.3, name='pillar ring')
put(W, T['pil'], S('crack', 1.3), -12, 0.3, crack=True, dur=0.5, fade=0.2, name='concrete chips')
put(W, T['pil'] + 0.05, S('debris', 1.4), -20, 0.3, crack=True, dur=0.8, fade=0.3, name='grit')
put(W, T['pil'] + 0.05, S('whoosh2', 1.3), -18, 0.0, crack=True, dur=0.5, name='ricochet')
put(W, T['fhit'] - 0.01, S('punch1', 0.9), -8, 0.0, crack=True, dur=0.6, name='face hit')
put(W, T['fhit'], S('splat', 1.1), -13, 0.0, crack=True, dur=0.5, name='face splat')
put(W, T['fhit'] + 0.05, S('yelp', 1.0), -15, 0.0, crack=True, dur=0.8, fade=0.2, name='freshman yelp')
for k, key in enumerate(['b1', 'b2', 'b3']):
    put(W, T[key] - 0.01, S('crash', 1.0 + 0.08 * k), -10, -0.2 * k, crack=True, dur=0.9, fade=0.3, name='table')
    put(W, T[key], S('clatter', 1.1), -16, 0.1, crack=True, dur=0.9, fade=0.4, name='trays fly')
    put(W, T[key] + 0.02, S('thud', 1.0 - 0.1 * k), -11, 0.0, crack=True, dur=0.4, name='body on table')
put(W, T['fland'] - 0.01, S('thud', 0.8), -8, 0.0, crack=True, dur=0.6, name='floor')
put(W, T['fland'] + 0.05, S('groan', 1.1), -18, 0.0, crack=True, dur=1.0, fade=0.4, name='groan')
put(W, T['fhit'] + 0.35, S('gasp', 1.0), -17, 0.4, crack=True, dur=1.2, fade=0.4, name='crowd gasp')
# ------------------------------------------------------------------ 3 Kevlar: fork bends, mask down, welding, armour knock
put(W, T['stab'] - 0.01, S('clang2', 1.6), -15, 0.0, crack=True, dur=0.5, fade=0.2, name='fork bends')
put(W, T['maskDn'], S('slam', 1.6), -16, 0.0, crack=True, dur=0.3, name='mask down')
put(W, T['torch'] - 0.15, S('weld', 1.0), -15, 0.0, crack=True, dur=0.4, name='torch lights')
put(W, T['torch'], S('sizzle', 1.2), -15, 0.0, dur=T['reveal'] - T['torch'], fade=0.1, name='weld sizzle')
put(W, T['torch'], S('sparkle', 1.0), -20, 0.1, dur=T['reveal'] - T['torch'], fade=0.1, name='weld sparks')
put(W, T['reveal'] - 0.05, S('whoosh', 1.0), -18, 0.0, crack=True, dur=0.5, name='stands up')
put(W, T['reveal'] + 0.05, S('clatter', 0.9), -22, 0.0, crack=True, dur=0.4, fade=0.2, name='armour settles')
for k in range(2): put(W, T['knockA'] + k * 0.22, S('knock', 0.65), -11, 0.0, crack=True, dur=0.3, name='plate knock')
# ------------------------------------------------------------------ 4 linebacker
n_ = int((T['lhit'] - T['run']) / 0.26)
for k in range(n_): put(W, T['run'] + k * 0.26, S('step', 0.75 + 0.03 * (k % 3)), -14 + min(6, k * 0.8), 0.3 - 0.05 * k, crack=True, dur=0.3, name='stomp')
put(W, T['run'] + 0.2, S('shout1', 0.85), -16, 0.3, crack=True, dur=1.4, fade=0.4, name='war cry')
put(W, T['lhit'] - 0.02, S('punch2', 0.8), -6, 0.0, crack=True, dur=0.8, fade=0.3, name='HIT')
put(W, T['lhit'], S('bigboom', 1.5), -11, 0.0, crack=True, dur=0.7, fade=0.3, name='hit boom')
put(W, T['lhit'], S('clang2', 0.7), -12, 0.0, crack=True, dur=0.9, fade=0.4, name='plate ring')
put(W, T['lhit'] + 0.05, S('whoosh2', 0.8), -16, -0.2, crack=True, dur=0.6, name='cartwheel')
put(W, T['lland'] - 0.01, S('crash', 0.85), -9, -0.2, crack=True, dur=0.9, fade=0.3, name='bench')
put(W, T['lland'], S('thud', 0.7), -9, 0.0, crack=True, dur=0.6, name='lb lands')
put(W, T['lland'] + 0.1, S('groan', 0.8), -17, 0.0, crack=True, dur=1.2, fade=0.4, name='lb groan')
put(W, T['lhit'] + 0.3, S('gasp', 0.9), -18, -0.4, crack=True, dur=1.2, fade=0.4, name='crowd gasp 2')
# ------------------------------------------------------------------ 5 NO REFUNDS: the calzone cannon, the vending machine
put(W, T['no'] - 0.05, S('slam', 1.0), -12, 0.0, crack=True, dur=0.5, name='fist on counter')
put(W, T['lift'] - 0.15, S('rattle', 0.9), -14, 0.0, crack=True, dur=0.7, fade=0.2, name='cannon up')
put(W, T['lift'] + 0.2, S('clang1', 0.7), -12, 0.0, crack=True, dur=0.6, fade=0.2, name='cannon on counter')
put(W, T['lift'] + 0.3, S('steam', 1.0), -24, 0.0, dur=T['fire'] - T['lift'] - 0.3, fade=0.1, name='LN2 hiss')
put(W, T['fire'] - 0.1, S('knock', 1.6), -16, 0.0, crack=True, dur=0.2, name='trigger')
put(W, T['fire'] - 0.01, S('boom', 1.1), -5, 0.0, crack=True, dur=1.2, fade=0.5, name='CANNON')
put(W, T['fire'], S('deep', 1.2), -9, 0.0, crack=True, dur=1.0, fade=0.5, name='cannon body')
put(W, T['fire'] + 0.02, S('ice2', 1.0), -13, 0.0, crack=True, dur=0.8, fade=0.3, name='frost blast')
put(W, T['fire'] + 0.05, S('whoosh', 0.8), -14, 0.0, crack=True, dur=0.5, name='calzone flies')
put(W, T['chit'] - 0.01, S('punch1', 0.7), -6, 0.0, crack=True, dur=0.6, name='calzone hit')
put(W, T['chit'], S('crack', 1.6), -12, 0.0, crack=True, dur=0.4, name='ice cracks')
put(W, T['chit'] + 0.03, S('whoosh1', 0.7), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='launch')
put(W, T['chit'] + 0.08, S('yelp', 0.85), -15, 0.0, crack=True, dur=0.9, fade=0.3, name='you yelp')
put(W, T['vhit'] - 0.01, S('cartcrash', 1.0), -8, 0.0, crack=True, dur=1.0, fade=0.4, name='into machine')
put(W, T['vhit'], S('metal', 1.1), -13, 0.0, crack=True, dur=0.6, fade=0.3, name='machine rings')
put(W, T['tip'] - 0.15, S('creak', 1.0), -13, 0.0, crack=True, dur=T['crush'] - T['tip'] + 0.15, fade=0.05, name='machine tips')
put(W, T['crush'] - 0.01, S('bigboom', 1.0), -5, 0.0, crack=True, dur=1.4, fade=0.5, name='CRUSH')
put(W, T['crush'], S('crash', 0.7), -8, 0.0, crack=True, dur=1.0, fade=0.4, name='machine slam')
put(W, T['crush'] + 0.03, S('tink', 1.0), -13, 0.2, crack=True, dur=1.6, fade=0.6, name='cans')
put(W, T['crush'] + 0.1, S('roll', 1.0), -18, -0.2, dur=1.6, fade=0.6, name='cans roll')
put(W, T['crush'] + 0.15, S('debris', 1.0), -18, 0.0, crack=True, dur=1.2, fade=0.5, name='dust')
put(W, T['crush'] + 0.5, S('gasp', 1.05), -18, 0.3, crack=True, dur=1.2, fade=0.4, name='crowd gasp 3')
put(W, T['crush'] + 0.95, S('rattle', 1.4), -20, 0.0, crack=True, dur=0.4, fade=0.2, name='leg twitch')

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
