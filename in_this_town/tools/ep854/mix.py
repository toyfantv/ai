#!/usr/bin/env python3
"""ep854 (INV-054 Fifth-Period Dodgeball): the sound and the mix from build/ep854/events.json (the director's T) and
build/ep854/timeline.json. No music. The narrator (Brady J); gym room tone + crowd, the sea, Mars wind, the rumble of re-entry;
real clips copied into build/ep854/sfx from ep852 / ep774 (gym, whistle, crowd, boing) / ep775 (splash, bubbles, wind) /
ep767 (sea lap) / ep741 (throw), and synthesised ones (sneaker squeaks, air hiss).
    python tools/ep854/mix.py   -> build/ep854/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep854'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep854/sfx')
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



def squeak(d=0.12, f=2600):
    n = int(d * SR); tt = np.arange(n) / SR; ff = f * (1 + 0.25 * np.sin(2 * np.pi * 18 * tt))
    return norm(np.sin(2 * np.pi * np.cumsum(ff) / SR) * env(n, 0.005, 0.05) * (0.7 + 0.3 * rng.random(n)))


# ambience per set from the shot times
gym_a = [(0, T['hit'] + (T['wall'] - T['hit']) + 0.55), (T['crush'] - 0.55, DUR)]
for a, b in gym_a:
    amb('gymamb', a, b, -24)
    amb('crowd', a, b, -30)
sea_a, sea_b = T['sp'] - 0.5, T['mars'] - 0.6
amb('sealap', sea_a, sea_b, -20); amb('wind', sea_a, sea_b, -32, 2500)
amb('wind', T['mars'] - 0.6, T['reenter'] - 0.04, -26, 900)

# ---- the gym
put(W, T['l0'] + 0.15, S('whistle', 1.0), -18, 0.3, dur=0.9, fade=0.2, name='coach whistle')
put(W, T['give'], S('boing', 1.3), -22, 0.2, crack=True, dur=0.4, name='ball bounce off the hand')
put(W, T['got'] - 0.02, S('punch', 1.5), -18, 0.2, crack=True, dur=0.2, name='ball slapped into the palm')
for k in range(5):
    t = T['silver'] - 0.05 + k * 0.21
    if t < T['l1'] - 0.35: put(W, t, lp(S('punch', 0.7 + 0.05 * (k % 2)), 900), -15, 0.1 * (k % 2), crack=True, dur=0.25, name='chest beat')
put(W, T['gorillas'], lp(S('roar', 0.8), 1200), -22, 0.0, dur=0.9, fade=0.4, name='hulks grunt')
put(W, T['wind'], squeak(0.16, 2400), -26, 0.2, dur=None, name='sneaker squeak')
put(W, T['rel'] - 0.05, S('throw', 1.0), -12, 0.2, crack=True, dur=0.5, name='throw')
put(W, T['rel'], S('whoosh', 1.2), -14, 0.0, crack=True, dur=0.4, name='ball whoosh')
put(W, T['hit'] - 0.005, S('punch', 0.85), -5, 0.0, crack=True, dur=0.4, name='BALL TO THE CHEST')
put(W, T['hit'], S('boing', 0.8), -13, 0.0, crack=True, dur=0.6, name='rubber boing')
put(W, T['hit'] + 0.02, S('whoosh2', 0.9), -15, -0.2, crack=True, dur=0.6, name='flung')
for i, k in enumerate(['sk1', 'sk2', 'sk3']):
    put(W, T[k] - 0.01, S('thud', 1.2 + 0.1 * i), -13, -0.2 - 0.15 * i, crack=True, dur=0.35, name='skip')
    put(W, T[k], squeak(0.14, 2900 - 200 * i), -22, -0.2 - 0.15 * i, dur=None, name='floor squeak')
put(W, T['hit'] + 0.1, S('crowd', 1.0)[int(12 * SR):], -24, 0.0, dur=T['wall'] - T['hit'] + 0.4, fade=0.3, fin=0.2, name='crowd oohs')
put(W, T['wall'] - 0.01, S('crack', 1.0), -7, -0.5, crack=True, dur=0.9, fade=0.3, name='drywall bursts')
put(W, T['wall'], S('crumple', 0.7), -11, -0.5, crack=True, dur=0.8, name='gypsum')
put(W, T['wall'] + 0.05, S('debris', 1.1), -15, -0.5, crack=True, dur=1.0, fade=0.4, name='chunks fall')

# ---- the sea
put(W, T['sp'] - 0.5, S('whoosh2', 0.6), -14, -0.4, crack=True, dur=0.6, fade=0.1, name='falling in')
put(W, T['sp'] - 0.01, S('splash', 1.0), -6, 0.0, crack=True, dur=2.2, fade=0.6, name='SPLASH')
put(W, T['sp'] + 0.3, S('bubbles', 1.0), -20, 0.0, dur=1.5, fade=0.5, name='bubbles')
put(W, T['scoops'] - 0.6, S('bubbles', 0.7), -14, 0.2, dur=1.2, fade=0.4, name='sub surfacing')
put(W, T['scoops'] - 0.2, lp(S('splash', 0.7), 1500), -10, 0.2, crack=True, dur=1.8, fade=0.6, name='hull breaks the surface')
put(W, T['scoop'], S('metal', 1.3), -17, 0.0, crack=True, dur=0.4, name='you land on the hull')
put(W, T['fire'] - 0.25, S('latch', 1.0), -16, 0.2, crack=True, dur=0.25, name='tube hatch')
put(W, T['fire'] - 0.01, S('bigboom', 1.3), -6, 0.0, crack=True, dur=1.4, fade=0.5, name='TUBE FIRES')
put(W, T['fire'], S('nitro', 1.1), -11, 0.0, crack=True, dur=1.2, fade=0.6, name='air blast')
put(W, T['fire'] + 0.05, S('whoosh', 0.7), -12, 0.2, crack=True, dur=0.8, fade=0.3, name='launched')

# ---- Mars
put(W, T['land'] - 0.55, S('riser', 1.4), -18, 0.0, dur=0.55, fade=0.03, name='incoming')
put(W, T['land'] - 0.01, S('deep', 0.9), -5, 0.0, crack=True, dur=1.6, fade=0.6, name='MARS IMPACT')
put(W, T['land'], S('thud', 0.8), -9, 0.0, crack=True, dur=0.6, name='body in the dust')
put(W, T['land'] + 0.05, S('debris', 0.8), -16, 0.0, crack=True, dur=1.5, fade=0.6, name='dust and rocks')
for k in range(3): put(W, T['l4'] + 0.05 + k * 0.13, lp(S('knock', 1.5), 2000), -20, 0.1, crack=True, dur=0.12, name='running steps')
put(W, T['onR'] - 0.02, S('metal', 1.0), -11, 0.2, crack=True, dur=0.5, name='lands on the rover')
put(W, T['lift'] - 0.15, S('nitro', 0.9), -8, 0.0, crack=True, dur=T['reenter'] - T['lift'] + 0.15, fade=0.2, name='rockets')
put(W, T['lift'] - 0.1, S('rev', 0.9), -14, 0.0, dur=T['reenter'] - T['lift'], fade=0.2, name='rover engine')

# ---- re-entry
put(W, T['reenter'] - 0.04, S('fire', 1.0), -9, 0.0, dur=T['crush'] - T['reenter'] - 0.5, fade=0.2, fin=0.05, name='plasma')
put(W, T['reenter'] - 0.04, lp(S('roar', 0.6), 700), -8, 0.0, dur=T['crush'] - T['reenter'] - 0.5, fade=0.2, name='re-entry rumble')
put(W, T['reenter'] - 0.04, S('nitro', 0.75), -14, 0.0, crack=True, dur=T['crush'] - T['reenter'] - 0.5, fade=0.2, name='rockets in space')

# ---- the crash
put(W, T['crush'] - 0.55, S('riser', 1.1), -16, 0.0, dur=T['roof'] - T['crush'] + 0.55, fade=0.03, name='falling whistle')
put(W, T['roof'] - 0.01, S('crack', 0.8), -8, 0.0, crack=True, dur=0.9, fade=0.3, name='roof bursts')
put(W, T['roof'], S('debris', 1.0), -13, 0.1, crack=True, dur=1.2, fade=0.4, name='roof debris')
put(W, T['roof'], S('fire', 0.9), -13, 0.0, dur=T['boom'] - T['roof'] + 0.1, fade=0.05, name='flaming rover')
put(W, T['boom'] - 0.005, S('bigboom', 1.0), -3, 0.0, crack=True, dur=2.4, fade=0.8, name='BOOM')
put(W, T['boom'], S('deep', 0.8), -5, 0.0, crack=True, dur=2.0, fade=0.8, name='boom body')
put(W, T['boom'] + 0.01, S('metal', 0.7), -9, 0.1, crack=True, dur=1.2, fade=0.4, name='titanium crunch')
put(W, T['boom'] + 0.02, S('punch', 0.6), -10, 0.0, crack=True, dur=0.4, name='Chad squashed')
put(W, T['boom'] + 0.25, S('debris', 0.9), -13, -0.2, crack=True, dur=1.8, fade=0.6, name='debris rain')
put(W, T['boom'] + 0.35, S('fire', 0.8), -17, 0.0, dur=DUR - T['boom'] - 0.35, fade=0.5, name='burning rover')
put(W, T['boom'] + 0.4, S('crowd', 1.0)[int(2 * SR):], -15, 0.0, dur=DUR - T['boom'] - 0.4, fade=0.6, fin=0.3, name='crowd cheers')
put(W, T['flat'] + 0.5, S('whistle2', 1.0), -15, 0.3, dur=1.0, fade=0.3, name='coach whistle (late)')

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
