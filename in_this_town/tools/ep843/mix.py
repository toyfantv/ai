#!/usr/bin/env python3
"""ep843 (INV-043 How You Invented the Revolving Door): the sound and the mix from build/ep843/events.json (the director's T)
and build/ep843/timeline.json. No music. The narrator (Brady J), a blizzard outside and a lobby's air inside; real clips (tools/ep843/fetch.py) and
synthesised ones (the drill, the turbine whine, the seal zip). Two meme sounds at most: the record scratch on 'until' and the
deflating squeak on 'cardio'.
    python tools/ep843/mix.py   -> build/ep843/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep843'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep843/sfx')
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
def drill(d=0.5):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 120 * np.minimum(1, tt / 0.15); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= 0.6 + 0.4 * (np.sin(2 * np.pi * 25 * tt) > 0)
    return norm(lp(x, 5000) * env(n, 0.02, 0.06))


def turbine(d, f0=180, f1=2600, curve=3.0):
    """the turboshaft spooling up: a rising whine (with harmonics) over jet roar"""
    n = int(d * SR); tt = np.arange(n) / SR; u = tt / d
    f = f0 + (f1 - f0) * u ** curve; ph = 2 * np.pi * np.cumsum(f) / SR
    tone = 0.5 * np.sin(ph) + 0.25 * np.sin(2.02 * ph) + 0.12 * np.sin(3.1 * ph)
    roar = lp(rng.standard_normal(n), 900) * (0.3 + 1.2 * u)
    return norm((tone * (0.3 + 0.7 * u) + roar) * env(n, 0.3, 0.05))


def zip_(d=0.35):
    """the rubber seal pressed in: a rising zip"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 1200, 7000) * (0.5 + 0.5 * (np.sin(2 * np.pi * (60 + 160 * tt / d) * tt) > 0))
    return norm(x * env(n, 0.01, 0.06))


def squeak(d=0.75):
    """MEME 2: a balloon-deflating squeak: 'too much cardio'"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 900 * np.exp(-tt / 0.5) + 260 + 40 * np.sin(2 * np.pi * 17 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = 0.6 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return norm(lp(x, 4500) * env(n, 0.01, 0.15))


def click():
    n = int(0.04 * SR); return norm(bp(rng.standard_normal(n), 1500, 6000) * np.exp(-np.arange(n) / (0.004 * SR)))


# ------------------------------------------------------------------ ambience
def amb(name, a, b, g, cut=None, hi=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    if hi: piece = hp(piece, hi)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')
amb('wind', 0, T['build'][0], -18)                                   # the blizzard through the open door
amb('room', 0, T['sling'], -30, 3000)                                # the lobby's air
amb('wind', T['build'][0], T['spin0'], -30, 1500)                    # muffled outside
amb('wind', T['street'], T['pay'], -20, hi=200)                      # the street: blizzard
amb('room', T['pay'], DUR, -30, 3000)
amb('fire', T['pay'], DUR, -27, 5000)                                # the fireplace

# ------------------------------------------------------------------ effects
put(W, 0.1, S('door_slam', 1.15), -18, 0.3, crack=True, dur=0.6, name='door bangs open')
put(W, T['freeze'][0] + 0.4, S('ice2', 1.0), -15, 0.0, crack=True, dur=1.4, fade=0.4, name='ice crackle')
put(W, 2.0, S('whoosh1', 0.7), -14, -0.3, crack=True, dur=0.8, name='gust')
b0 = T['build'][0]
put(W, b0 + 0.15, drill(0.55), -20, 0.2, name='drill'); put(W, b0 + 0.95, drill(0.5), -20, -0.2, name='drill')
put(W, b0 + 1.6, S('latch', 1.0), -18, 0.0, crack=True, dur=0.4, name='door hung')
put(W, T['open'] - 0.05, S('latch2', 1.1), -17, 0.3, crack=True, dur=0.4, name='outer door')
put(W, T['open'] + 0.35, S('latch2', 0.95), -17, -0.2, crack=True, dur=0.4, name='inner door')
put(W, T['open'] + 0.3, S('wind', 1.0), -10, 0.0, dur=T['blast'] - T['open'] + 1.4, fade=0.5, fin=0.3, name='wind tunnel')
put(W, T['blast'] - 0.05, S('whoosh2', 0.75), -10, 0.0, crack=True, dur=0.8, name='blast')
put(W, T['wall'] - 0.03, S('punch', 0.8), -9, -0.2, crack=True, dur=0.4, name='wall splat')
put(W, T['wall'] - 0.02, S('thud', 0.9), -11, -0.2, crack=True, dur=0.8, name='wall thud')
put(W, T['wall'] + 0.04, S('oof', 1.0), -10, -0.2, crack=True, dur=0.5, name='oof')
put(W, T['slide'][0] + 0.1, lp(S('scratch', 0.6), 1500), -22, -0.2, crack=True, dur=0.8, fade=0.3, name='slide down')
put(W, T['core'] - 0.05, S('clang1', 0.8), -16, 0.0, crack=True, dur=0.6, name='shaft drops')
for k, tw in enumerate(T['wings']):
    put(W, tw, S('clang2', 1.0 + 0.07 * k), -19, 0.3 * (k % 2 * 2 - 1), crack=True, dur=0.45, name='wing')
    put(W, tw, S('glass', 1.3 + 0.05 * k), -27, 0.0, crack=True, dur=0.4, fade=0.15, name='wing glass')
put(W, T['drum'][0], S('whrise', 1.0), -19, 0.0, crack=True, dur=0.7, fade=0.3, name='drum walls')
put(W, T['drum'][1], S('metal', 0.9), -20, 0.0, crack=True, dur=0.6, fade=0.3, name='drum seats')
put(W, T['spin0'], S('spin', 0.8), -20, 0.0, dur=0.9, name='door spins')
put(W, T['block'][0] - 0.05, S('riser', 2.0), -24, 0, dur=0.3, fade=0.1, name='freeze')
put(W, T['block'][0], S('ding', 1.1), -19, 0.0, crack=True, dur=0.8, fade=0.4, name='blocked ding')
put(W, 18.62 - 0.03, S('scratch', 1.0), -13, 0.0, crack=True, dur=0.7, fade=0.2, name='MEME 1 scratch')   # meme 1 of 2
put(W, T['heel'] - 0.02, S('glass', 1.6), -14, 0.2, crack=True, dur=0.35, name='wing hits heel')
put(W, T['heel'], S('punch', 1.2), -12, 0.2, crack=True, dur=0.3, name='heel clip')
put(W, T['heel'] + 0.06, S('yelp', 1.0), -11, 0.2, crack=True, dur=0.9, fade=0.2, name='yelp')
for k, ts in enumerate(T['seals']):
    put(W, ts + 0.1, zip_(), -18, 0.2 * (k - 1), name='seal')
for th in T['hinges']:
    put(W, th + 0.05, S('latch', 1.2), -17, 0.0, crack=True, dur=0.35, name='hinge')
put(W, T['fold'][0] + 0.05, S('swish', 1.0), -18, 0.0, dur=0.5, fade=0.2, name='wing folds')
put(W, T['fold'][0] + 0.25, S('clink', 0.7), -21, 0.0, crack=True, dur=0.5, name='breakaway')
put(W, 26.45 + 0.05, squeak(), -15, 0.0, name='MEME 2 deflate')                                    # meme 2 of 2
put(W, T['turbo'] - 0.2, S('whoosh1', 0.6), -16, 0.0, crack=True, dur=0.8, name='turbine falls')
put(W, T['land'], S('boomd', 1.0), -10, 0.0, crack=True, dur=1.0, fade=0.4, name='roof landing')
put(W, T['land'] + 0.02, S('clang2', 0.6), -12, 0.0, crack=True, dur=0.8, name='landing clang')
put(W, T['land'] + 0.1, S('debris', 1.2), -20, 0.0, crack=True, dur=0.8, fade=0.3, name='snow off the roof')
for k in range(4):
    put(W, T['boltsIn'][0] + k * 0.17, drill(0.14), -22, 0.4 * (k % 2 * 2 - 1), name='bolts')
put(W, T['intake'], turbine(T['spin'] - T['intake'] + 0.3, 120, 700, 1.5), -19, 0.0, name='turbine start')
put(W, T['spin'], turbine(T['sling'] - T['spin'] + 0.05, 700, 3200, 2.2), -12, 0.0, fade=0.03, name='turbine ramp')
put(W, T['blur'] - 0.1, S('wind', 1.6), -16, 0.0, dur=T['sling'] - T['blur'] + 0.1, fade=0.05, fin=0.4, name='vortex suck')
put(W, T['sling'] - 0.01, S('bigboom', 1.1), -6, 0.0, crack=True, dur=1.4, fade=0.5, name='SONIC BOOM')
put(W, T['sling'], S('deep', 0.8), -7, 0.0, crack=True, dur=1.4, fade=0.6, name='boom body')
put(W, T['sling'] + 0.02, S('glassbig', 1.0), -9, 0.0, crack=True, dur=1.6, fade=0.5, name='glass burst')
put(W, T['street'], S('whoosh2', 0.55), -10, -0.6, crack=True, dur=1.0, fade=0.3, name='doppler zip')
put(W, T['blocks'][0], S('whoosh1', 0.9), -13, 0.5, crack=True, dur=0.6, name='past the blocks')
put(W, T['blocks'][1], S('whoosh2', 1.1), -13, -0.5, crack=True, dur=0.6, name='past the blocks')
put(W, T['crash'] - 0.02, S('poof', 0.8), -8, 0.0, crack=True, dur=1.0, fade=0.4, name='snowbank poof')
put(W, T['crash'], S('thud', 0.7), -9, 0.0, crack=True, dur=0.9, fade=0.4, name='crash thud')
put(W, T['tieT'][0], S('swish', 0.9), -20, 0.3, dur=0.5, fade=0.2, name='tie past')
put(W, T['tieT'][0] + 0.25, S('whoosh1', 1.2), -16, -0.3, crack=True, dur=0.6, name='gojo zips')
put(W, T['pay'] + 1.5, S('clink', 1.0), -19, -0.2, crack=True, dur=0.6, name='mug clink')
put(W, T['end'] - 1.2, S('ding', 0.9), -21, 0.0, crack=True, dur=1.1, fade=0.6, name='end ding')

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
