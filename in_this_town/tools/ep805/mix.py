#!/usr/bin/env python3
"""ep805 (INV-014 How You Invented the Treehouse): the sound and the mix from build/ep805/events.json (the director's T) and
build/ep805/timeline.json. No music. The narrator (Brady J), the yard's birds and town air, the wind above the clouds, a hush in
orbit; real ProSoundEffects / Creator Store clips (tools/ep805/fetch.py) and synthesised ones (the impact driver, rotors, reverse
beeps, fuse hiss, tape). Two meme sounds at most: the deflating squeak on 'cute' and the deep boom on 'Hell no'.
    python tools/ep805/mix.py   -> build/ep805/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep805'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep805/sfx')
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
    """the impact driver: a motor whine (~420 Hz, rising) chopped by the hammer at ~25 Hz"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 120 * np.minimum(1, tt / 0.15); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= 0.6 + 0.4 * (np.sin(2 * np.pi * 25 * tt) > 0)
    return norm(lp(x, 5000) * env(n, 0.02, 0.06))


def rotor(d=3.0, rate=11.0):
    """helicopter blades: low noise thumps at the blade rate"""
    n = int(d * SR); tt = np.arange(n) / SR
    pulse = np.maximum(0, np.sin(2 * np.pi * rate * tt)) ** 6
    x = lp(rng.standard_normal(n), 450) * (0.25 + pulse) + 0.15 * bp(rng.standard_normal(n), 2000, 5000) * pulse
    return norm(x * env(n, 0.3, 0.4))


def beeps(d=1.2):
    """a truck reversing: 1.1 kHz beeps, 0.25 s on / off"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1100 * tt) * ((tt % 0.5) < 0.25)
    return norm(lp(x, 4000))


def fuse(d=3.0):
    """lit fuses: a hiss with crackles"""
    n = int(d * SR); x = 0.5 * bp(rng.standard_normal(n), 3000, 9000)
    for i in rng.integers(0, n - 400, int(d * 60)):
        x[i:i + 200] += bp(rng.standard_normal(200), 2000, 10000) * np.exp(-np.arange(200) / 40) * 2
    return norm(x * env(n, 0.05, 0.2))


def tape(d=0.45):
    """duct tape pulled off the roll: a rough rip"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 900, 7000) * (0.5 + 0.5 * (np.sin(2 * np.pi * 70 * tt) > 0.2))
    return norm(x * env(n, 0.01, 0.08))


def squeak(d=0.75):
    """MEME 1: a balloon-deflating squeak (falling pitch, wobble): her 'it's cute'"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 900 * np.exp(-tt / 0.5) + 260 + 40 * np.sin(2 * np.pi * 17 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = 0.6 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return norm(lp(x, 4500) * env(n, 0.01, 0.15))


def vboom(d=1.4):
    """MEME 2: the deep 'boom' sting (a sub drop with a thud and a long tail): 'Hell no.'"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 95 * np.exp(-tt / 0.25) + 42
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.45) + 0.5 * lp(rng.standard_normal(n), 300) * np.exp(-tt / 0.06)
    return norm(np.tanh(2.2 * x))


def click():
    n = int(0.04 * SR); return norm(bp(rng.standard_normal(n), 1500, 6000) * np.exp(-np.arange(n) / (0.004 * SR)))


# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None):
    src_ = S(name); L = len(src_); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')
amb('birds', 0, T['lift'], -27); amb('town', 0, T['lift'], -29)
amb('wind', T['clouds'][0] - 0.2, T['orbit'][0] + 0.3, -24, 2200)
n = int((DUR - T['orbit'][0]) * SR); amb_sp = lp(rng.standard_normal(n), 120) * 0.15
put(A, T['orbit'][0], norm(amb_sp), -36, dur=None, fade=1.0, fin=0.4, name='space hush')

# ------------------------------------------------------------------ effects
b0 = T['build'][0]
for k in range(5):                                                          # the deck parts drop in
    put(W, b0 + 0.25 + k * 0.62 + 0.15, S('knock', 1.0 + 0.06 * k), -19, 0.15 * (k % 2 * 2 - 1), crack=True, dur=0.35, name='deck')
put(W, b0 + 2.3, drill(0.45), -21, 0.2, name='drill'); put(W, T['braces'], drill(0.6), -19, 0.1, name='drill')
put(W, T['clever'][0] - 0.05, S('ding', 1.2), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='clever ding')
put(W, T['clever'][0], S('riser', 2.0), -26, 0, dur=0.3, fade=0.1, name='freeze')
put(W, T['bolt'][0] + 0.05, drill(1.3), -18, 0.0, name='bolt drive')
put(W, T['bolt'][0] + 2.05, S('swish', 1.1), -22, -0.3, dur=0.5, fade=0.2, name='nails away')
put(W, T['bolt'][0] + 2.4, S('creakw', 0.8), -22, 0.0, dur=1.4, fade=0.5, name='bark grows')
put(W, T['cute'][0] + 0.55, squeak(), -15, 0.0, name='MEME 1 deflate')                     # meme 1 of 2
put(W, T['graft'][0] + 1.3, tape(), -18, 0.1, name='tape')
put(W, T['truck'] - 0.05, beeps(1.2), -24, 0.4, name='reverse beeps')
put(W, T['pour'][0], lp(S('debris', 0.8), 2500), -15, 0.3, crack=True, dur=1.3, fade=0.4, name='fertilizer')
put(W, T['genius'][0] - 0.05, S('ding', 1.0), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='genius ding')
put(W, T['burst'] - 0.02, S('crack', 0.55), -9, 0.0, crack=True, dur=1.2, fade=0.4, name='trunk burst')
put(W, T['burst'], S('deep', 1.0), -11, 0.0, crack=True, dur=1.3, fade=0.6, name='burst thump')
put(W, T['burst'] + 0.1, S('whrise', 0.9), -14, 0.0, crack=True, dur=1.5, fade=0.4, name='shoots up')
put(W, T['burst'] + 0.3, S('creakw', 0.6), -17, -0.2, dur=1.4, fade=0.5, name='groan')
put(W, T['land'][0] - 0.3, rotor(3.0), -20, -0.3, dur=None, fade=0.3, name='rotors')
put(W, T['neigh'][0], S('swish', 0.8), -18, 0.0, dur=0.5, fade=0.2, name='whip pan')
put(W, T['neigh'][0] + 0.2, rotor(1.4, 12.5), -27, 0.4, name='his rotors')
put(W, T['hellno'] - 0.05, vboom(), -12, 0.0, name='MEME 2 boom')                         # meme 2 of 2
for k in range(3):
    put(W, T['seq'][0] + 0.25 + k * 0.45, lp(S('debris', 1.3), 1800), -24, -0.2, crack=True, dur=0.35, name='dig')
put(W, T['seed'] + 0.05, click(), -20, 0.0, name='seed')
put(W, T['sack'][0] + 0.25, lp(S('debris', 0.9), 2000), -20, 0.2, crack=True, dur=1.0, fade=0.3, name='sack pour')
put(W, T['lift'] - 0.05, S('crack', 0.45), -10, 0.0, crack=True, dur=1.3, fade=0.4, name='ground splits')
put(W, T['lift'], S('rumb1', 0.8), -8, -0.2, crack=True, dur=1.5, fade=0.5, name='town lifts')
put(W, T['lift'] + 0.2, S('rumb2', 0.7), -10, 0.2, crack=True, dur=1.45, fade=0.5, name='rumble')
put(W, T['lift'] + 0.3, S('debris', 0.7), -15, 0.0, crack=True, dur=1.3, fade=0.5, name='earth falls')
put(W, T['clouds'][0] - 0.05, S('whrise', 0.75), -15, 0.0, crack=True, dur=1.4, fade=0.5, name='through the clouds')
put(W, T['orbit'][0], S('sparkle', 0.6), -24, 0.0, dur=1.3, fade=0.6, name='orbit shimmer')
put(W, T['rise'][0] + 0.1, S('whrise', 0.6), -17, 0.3, crack=True, dur=1.5, fade=0.5, name='his rises')
put(W, T['rise'][0] + 0.4, rotor(1.4, 12), -30, 0.4, name='his rotors')
put(W, T['float'][0] - 0.05, S('swish', 0.7), -22, 0.2, dur=0.6, fade=0.2, name='basket push')
put(W, T['basket'][0] + 0.3, fuse(T['boom'] - T['basket'][0] - 0.3), -21, 0.3, dur=None, fade=0.02, name='fuse hiss')
put(W, T['press'] - 0.03, S('latch', 0.9), -14, -0.1, crack=True, dur=0.4, name='plunger')
put(W, T['boom'], S('bigboom'), -4, 0.15, crack=True, dur=1.5, fade=0.5, name='BOOM')
put(W, T['boom'] + 0.02, S('deep', 0.8), -6, 0.0, crack=True, dur=1.5, fade=0.7, name='boom body')
put(W, T['boom'] + 0.25, S('debris', 1.0), -13, 0.3, crack=True, dur=1.4, fade=0.5, name='planks')
put(W, T['boom'] + 0.15, S('whoosh', 0.85), -12, 0.4, crack=True, dur=1.2, fade=0.4, name='neighbour launched')
put(W, T['boom'] + 0.6, S('fire', 0.9), -18, 0.2, dur=1.4, fade=0.6, name='flames')
put(W, T['end'][0] + 0.05, S('ding', 0.9), -19, 0.0, crack=True, dur=1.4, fade=0.6, name='congrats ding')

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
