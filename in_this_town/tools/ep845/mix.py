#!/usr/bin/env python3
"""ep845 (INV-045 How You Invented the Shopping Cart): the sound and the mix from build/ep845/events.json (the director's T)
and build/ep845/timeline.json. No music. The narrator (Brady J), the store's air tone and murmur, the lot's town air; real
ProSoundEffects / Creator Store clips (tools/ep845/fetch.py) and a synthesised rubber stretch. One meme sound: the Roblox oof.
    python tools/ep845/mix.py   -> build/ep845/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep845'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep845/sfx')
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
def stretch(d=0.75):
    """rubber arms stretching: a falling, wobbling creak"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 520 * np.exp(-tt / 0.35) + 110 + 25 * np.sin(2 * np.pi * 13 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sign(np.sin(ph)) * 0.3 + 0.4 * np.sin(ph) + 0.25 * bp(rng.standard_normal(n), 400, 2500)
    return norm(lp(x, 3500) * env(n, 0.03, 0.15))


# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.25, fin=0.15, name='amb')
amb('room', 0, T['lot'], -26); amb('murmur', 0, T['lot'], -33, 3000)
amb('town', T['lot'], DUR, -28); amb('birds', T['lot'], DUR, -31)

# ------------------------------------------------------------------ effects
put(W, T['snap'] - 0.02, S('snap'), -8, 0.0, crack=True, dur=0.8, fade=0.2, name='handle snaps')
for k in range(7):                                                          # jugs and boxes land across the aisle
    put(W, 0.42 + k * 0.09 + 0.03 * (k % 3), S('thud', 1.0 + 0.08 * (k % 4)), -14 - (k % 3) * 2, (k % 3 - 1) * 0.5, crack=True, dur=0.5, name='groceries')
put(W, T['rip'] - 0.05, stretch(0.75), -14, 0.0, name='arms stretch')
put(W, T['off'], S('pop', 0.8), -12, -0.3, crack=True, dur=0.4, name='pop'); put(W, T['off'] + 0.05, S('pop', 0.7), -12, 0.3, crack=True, dur=0.4, name='pop')
put(W, T['off'] + 0.1, S('oof'), -10, 0.0, crack=True, dur=None, fade=0.05, name='MEME oof')                # the one meme sound
put(W, T['off'] + 0.32, S('thud', 1.2), -13, -0.3, crack=True, dur=0.5, name='arm lands'); put(W, T['off'] + 0.34, S('thud', 1.1), -13, 0.3, crack=True, dur=0.5, name='arm lands')
for k in range(4):                                                          # a caster pops on each time
    put(W, T['wheels'] - 0.08 + k * 0.18, S('drill', 1.0 + 0.04 * k), -17, 0.2, crack=True, dur=0.17, fade=0.03, name='drill')
    put(W, T['wheels'] + 0.08 + k * 0.18, S('clink', 1.1), -22, 0.2, crack=True, dur=0.3, name='caster on')
put(W, T['baskets'] - 0.1, S('clang1', 1.1), -16, -0.1, crack=True, dur=0.6, name='basket'); put(W, T['baskets'] + 0.15, S('clang1', 1.25), -17, 0.1, crack=True, dur=0.6, name='basket')
put(W, T['great'], S('roll', 1.0), -21, 0.0, crack=True, dur=0.85, fade=0.3, name='chair rolls')
put(W, T['forty'] - 0.6, S('clatter', 1.0), -11, 0.0, crack=True, dur=2.4, fade=0.6, name='forty chairs jam')
put(W, T['forty'] + 0.2, S('crash', 0.9), -14, -0.3, crack=True, dur=1.0, name='jam crash')
put(W, T['taper'], S('ding', 1.3), -24, 0.0, crack=True, dur=0.6, fade=0.3, name='taper glint')
put(W, T['hinge'], S('clang2', 1.3), -18, 0.0, crack=True, dur=0.4, name='gate up'); put(W, T['hinge'] + 0.8, S('clang2', 1.15), -19, 0.0, crack=True, dur=0.4, name='gate down')
for k in range(1, 6):                                                       # shhhk-clack: each cart nests
    a = T['nest'] + (k - 1) * 0.2
    put(W, a - 0.05, S('swish', 1.5), -24, -0.4, dur=0.25, fade=0.1, name='slide')
    put(W, a + 0.24, S('cart2', 1.0 + 0.05 * k), -13, -0.1 + 0.05 * k, crack=True, dur=0.35, fade=0.1, name='clack')
put(W, T['seat'], S('pop', 1.2), -17, 0.2, crack=True, dur=0.3, name='kid seat')
put(W, T['casters'], S('roll', 0.95), -16, 0.0, crack=True, dur=T['wobble'] - T['casters'] + 0.4, fade=0.4, name='smooth roll')
r = S('rattle'); rr = np.concatenate([r, r, r])                             # the possessed wheel: the rattle builds to the lot
put(W, T['wobble'] - 0.03, rr, -13, -0.2, crack=True, dur=T['lot'] - T['wobble'] + 0.05, fade=0.15, fin=0.1, name='possessed rattle')
put(W, T['vib'], S('cart2', 0.85), -17, 0.1, crack=True, dur=1.5, fade=0.4, name='shaking')
put(W, T['shove'], S('rollby', 1.0), -15, -0.2, crack=True, dur=T['bump'] - T['shove'] + 0.2, fade=0.2, name='shove')
put(W, T['bump'], S('clang1', 0.8), -14, 0.3, crack=True, dur=0.6, name='hits the bump')
for k in range(4):
    put(W, T['weld'] + 0.1 + k * 0.5, S('weld', 1.0 + 0.05 * k), -16, 0.1, crack=True, dur=0.45, fade=0.08, name='weld')
put(W, T['nitrous'] - 0.05, S('clang2', 0.9), -18, 0.0, crack=True, dur=0.5, name='bottles on')
put(W, T['grab'], S('clink', 0.9), -20, 0.0, crack=True, dur=0.4, name='grab')
put(W, T['ignite'] - 0.15, S('purge'), -13, 0.0, crack=True, dur=None, fade=0.05, name='NOS hiss')
put(W, T['launch'], S('nitro'), -6, 0.0, crack=True, dur=2.6, fade=0.8, name='NITROUS')
put(W, T['launch'], S('bigboom', 1.1), -7, 0.0, crack=True, dur=1.2, fade=0.5, name='launch boom')
put(W, T['launch'] + 0.1, S('roar', 1.0), -12, 0.0, crack=True, dur=T['land'] - T['launch'] - 0.1, fade=0.4, name='roar')
put(W, T['air'] - 0.05, S('screech', 1.2), -18, -0.3, crack=True, dur=0.5, fade=0.2, name='wheelie')
put(W, T['air'] + 0.15, S('whoosh1', 0.8), -13, 0.0, crack=True, dur=0.9, fade=0.3, name='over the sedans')
put(W, T['land'] - 0.4, S('whoosh', 1.0), -14, 0.3, crack=True, dur=0.5, fade=0.2, name='dive')
put(W, T['land'], S('cartcrash'), -5, 0.0, crack=True, dur=1.6, fade=0.5, name='SLAM-DUNK')
put(W, T['land'] + 0.02, S('crash', 0.8), -9, 0.2, crack=True, dur=1.0, fade=0.4, name='crash body')
put(W, T['lock'] - 0.02, S('slam', 1.1), -9, 0.0, crack=True, dur=0.7, fade=0.3, name='CRASH-LOCK')
put(W, T['lock'], S('clang1', 0.9), -12, 0.0, crack=True, dur=0.6, name='lock clang')
put(W, T['drape'] + 0.05, S('thud', 0.85), -12, 0.3, crack=True, dur=0.6, name='draped')
put(W, T['quarter'] - 0.03, S('clink', 1.3), -16, -0.2, crack=True, dur=0.4, name='quarter pops')
put(W, T['quarter'] + 0.08, S('kaching'), -12, 0.0, crack=True, dur=1.3, fade=0.4, name='cha-ching')
put(W, T['congr'] + 0.05, S('ding', 0.9), -19, 0.0, crack=True, dur=1.4, fade=0.6, name='congrats ding')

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
