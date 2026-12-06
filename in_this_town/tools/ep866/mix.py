#!/usr/bin/env python3
"""ep866 (INV-059 Middle School Picture Day): the sound and the mix from build/ep866/events.json (the director's T)
and build/ep866/timeline.json. No music. The narrator (Brady J), gym tone, vortex wind, torches, runway wind, the jet;
real clips copied from older episodes' sfx folders into build/ep866/sfx (shutter ep776, jet ep857, grind ep813, kick ep806...).
    python tools/ep866/mix.py   -> build/ep866/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep866'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep866/sfx')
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
amb('gymamb', 0, T['tear'] + 0.2, -26, 3000)
amb('crowd', 0, T['tear'] + 0.1, -33, 2200)
amb('wind', T['tear'] + 0.15, T['egyptian'] - 0.12, -14)
amb('fire', T['egyptian'] - 0.12, T['straight'] - 0.02, -27, 2500)   # the torches
amb('room', T['egyptian'] - 0.12, T['straight'] - 0.02, -30)
amb('wind', T['straight'] - 0.02, T['retakes'] - 0.1, -27, 1800)
amb('wind', T['retakes'] - 0.1, T['buster'] + 0.35, -18)
amb('gymamb', T['buster'] + 0.35, T['blowing'] - 0.05, -27, 3000)
amb('wind', T['blowing'] - 0.05, DUR, -28, 1500)

# ---- picture day: the snap, the possessed proof, the strobe charge and the flash, the knock, the tear
put(W, T['click'] - 0.02, S('shutter', 1.0), -9, 0.0, crack=True, dur=0.5, name='SNAP')
put(W, T['click'], S('zap', 1.6), -20, 0.2, crack=True, dur=0.3, name='strobe pop')
put(W, T['midblink'] - 0.1, S('swish', 1.2), -18, 0.0, dur=0.4, fade=0.15, name='proof up')
put(W, T['possessed'] + 0.05, S('riser', 0.6), -24, 0.0, dur=0.7, fade=0.3, name='eerie')
put(W, T['strobe'] + 0.05, whine(T['flash'] - T['strobe'] - 0.05), -20, 0.3, dur=None, fade=0.02, name='strobe charge')
put(W, T['flash'] - 0.01, S('shutter', 0.8), -8, 0.2, crack=True, dur=0.5, name='FLASH click')
put(W, T['flash'], S('zap2', 0.9), -10, 0.2, crack=True, dur=0.6, fade=0.2, name='flash zap')
put(W, T['flash'] + 0.02, hiss(0.9), -22, 0.0, dur=None, fade=0.4, name='flash ring')
put(W, T['blast'] - 0.01, S('punch', 0.85), -6, 0.0, crack=True, dur=0.45, name='KNOCKED')
put(W, T['blast'], S('whoosh', 0.8), -11, 0.0, crack=True, dur=0.6, fade=0.2, name='blasted back')
put(W, T['tear'] - 0.01, S('crumple', 1.2), -9, 0.0, crack=True, dur=0.6, fade=0.2, name='PAPER TEAR')
put(W, T['tear'] + 0.05, S('gasp', 1.0), -20, -0.3, crack=True, dur=0.8, fade=0.3, name='classmates gasp')
put(W, T['tear'] + 0.2, S('whoosh2', 0.7), -12, 0.0, crack=True, dur=1.2, fade=0.5, name='vortex')
# ---- the pyramid
put(W, T['egyptian'] - 0.1, S('whoosh', 1.1), -13, 0.0, crack=True, dur=0.5, fade=0.2, name='out of the hole')
put(W, T['landP'] - 0.01, S('thud', 0.9), -7, 0.0, crack=True, dur=0.5, name='STONE THUD')
put(W, T['landP'], S('flop', 1.0), -12, 0.0, crack=True, dur=0.6, name='flop')
put(W, T['lid'] - 0.02, S('grind', 1.0), -11, -0.3, crack=True, dur=0.5, fade=0.15, name='lid grind')
put(W, T['lid'] + 0.25, S('clang1', 0.6), -12, -0.3, crack=True, dur=0.8, fade=0.3, name='lid slam')
put(W, T['lid'] + 0.05, S('roar', 0.8), -14, -0.3, crack=True, dur=1.0, fade=0.4, name='curse roar')
put(W, T['leap'], S('whoosh2', 1.1), -12, -0.2, crack=True, dur=0.5, fade=0.2, name='leap')
put(W, T['kick'] - 0.02, S('kick', 0.9), -5, 0.0, crack=True, dur=0.5, name='DROPKICK')
put(W, T['kick'], S('punch2', 0.8), -8, 0.0, crack=True, dur=0.5, name='chest')
put(W, T['kick'] + 0.03, S('whoosh', 0.85), -11, 0.2, crack=True, dur=0.8, fade=0.3, name='launched')
for k in range(5): put(W, T['booby'] - 0.05 + k * 0.06, S('swish', 1.6 + 0.1 * k), -15, 0.4, crack=True, dur=0.2, fade=0.05, name='dart')
put(W, T['booby'] - 0.08, S('latch', 1.1), -14, 0.4, crack=True, dur=0.3, name='trap click')
put(W, T['wallHit'] - 0.01, S('bigboom', 1.4), -9, 0.0, crack=True, dur=1.0, fade=0.4, name='WALL BURST')
put(W, T['wallHit'], S('debris', 1.0), -11, 0.0, crack=True, dur=1.3, fade=0.5, name='bricks')
# ---- the runway
put(W, T['straight'], S('whoosh2', 0.9), -12, -0.3, crack=True, dur=0.7, fade=0.3, name='incoming')
put(W, T['landR'] - 0.01, S('thud', 0.8), -6, 0.0, crack=True, dur=0.6, name='TARMAC')
put(W, T['landR'] + 0.02, S('screech', 1.3), -15, 0.0, dur=0.55, fade=0.2, name='skid')
for k in range(6):
    t = T['run'] + 0.05 + k * 0.16
    if t < T['inCock'] - 0.45: put(W, t, S('stepg', 1.0 + 0.06 * (k % 3)), -17, 0.0, crack=True, dur=0.2, name='steps')
put(W, T['inCock'] - 0.45, S('whoosh', 1.3), -14, 0.0, crack=True, dur=0.4, name='leap in')
put(W, T['inCock'], S('latch', 0.8), -11, 0.0, crack=True, dur=0.4, name='canopy shut')
put(W, T['inCock'] + 0.05, S('jetstart', 1.0), -10, 0.2, dur=T['roll'] - T['inCock'] + 0.8, fade=0.4, name='spool up')
put(W, T['roll'], S('jet', 1.0), -7, 0.2, dur=T['retakes'] - T['roll'] + 0.2, fade=0.4, fin=0.2, name='TAKE-OFF')
put(W, T['roll'] + 0.3, lp(S('drone', 0.8), 700), -10, 0.0, dur=T['retakes'] - T['roll'], fade=0.5, name='rumble')
put(W, T['retakes'] - 0.1, lp(S('jet', 0.8), 1500), -16, 0.0, dur=T['buster'] - T['retakes'] + 0.4, fade=0.3, name='cockpit hum')
put(W, T['oops'] - 0.01, S('click2', 1.0), -8, 0.3, crack=True, dur=0.3, name='BUTTON')
put(W, T['oops'] + 0.05, hum(0.6, 880), -20, 0.3, dur=None, fade=0.05, name='alarm beep')
put(W, T['drop'] - 0.3, S('grind', 1.4), -15, 0.0, crack=True, dur=0.4, fade=0.1, name='bay doors')
put(W, T['drop'] - 0.02, S('latch', 0.7), -10, 0.0, crack=True, dur=0.3, name='release')
fall = T['boom'] - T['drop']
put(W, T['drop'] + 0.05, S('whistle', max(0.6, 1.9 / fall)), -10, 0.0, dur=fall - 0.05, fade=0.02, fin=0.15, name='bomb whistle')
# ---- the gym: through the ceiling onto the photographer, the gym sky-high
put(W, T['boom'] - 0.24, S('crack', 0.8), -9, 0.0, crack=True, dur=0.4, name='ceiling breaks')
put(W, T['boom'] - 0.005, S('clang1', 0.7), -5, 0.0, crack=True, dur=0.5, name='BONK')
put(W, T['boom'], S('bigboom', 1.0), -3, 0.0, crack=True, dur=2.6, fade=0.9, name='BOOM')
put(W, T['boom'], S('deep', 0.85), -6, 0.0, crack=True, dur=2.0, fade=0.8, name='boom low end')
put(W, T['blowing'] - 0.05, S('nuke', 1.0), -6, 0.0, crack=True, dur=DUR - T['blowing'] + 0.05, fade=1.0, name='gym blast')
put(W, T['blowing'] + 0.2, S('debris', 0.9), -12, -0.2, crack=True, dur=1.8, fade=0.6, name='debris rain')
put(W, T['blowing'] + 0.5, S('fire', 0.8), -18, 0.0, dur=DUR - T['blowing'] - 0.5, fade=0.4, name='burning')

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
