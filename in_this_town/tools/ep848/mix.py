#!/usr/bin/env python3
"""ep848 (INV-047 How You Invented the Pop-Up Toaster): the sound and the mix from build/ep848/events.json (the director's T)
and build/ep848/timeline.json. No music. The narrator (Brady J), classroom / stairwell room tone; real clips copied from
earlier episodes' sfx folders into build/ep848/sfx (kick, punch, glass, metal, splash, drill, rev, falls...), and synthesised
ones (the beacon's alarm beeps, the laminator whirr, the flush swirl, the bowl's creak).
    python tools/ep848/mix.py   -> build/ep848/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep848'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep848/sfx')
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
def beeps(n_, d, f=1800):
    out = np.zeros(int(d * SR) + 4000)
    for k in range(n_):
        i = int(k * d / n_ * SR); m = int(0.09 * SR); tt = np.arange(m) / SR; out[i:i + m] += np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 * env(m, 0.005, 0.02)
    return norm(lp(out, 6000))


def whirr(d, f=95):
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * 2 * f * tt) + 0.3 * bp(rng.standard_normal(n), 400, 3000)
    return norm(x * env(n, 0.08, 0.1))


def swirl(d):
    n = int(d * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n)
    x = bp(x, 250, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.5 * tt)) * np.minimum(1, tt / 0.15)
    return norm(x * env(n, 0.05, 0.2))


def creak(d):
    n = int(d * SR); tt = np.arange(n) / SR; f = 120 + 90 * np.sin(2 * np.pi * 0.7 * tt) + 40 * tt / d
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sign(np.sin(ph)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * tt)) + 0.3 * bp(rng.standard_normal(n), 800, 4000)
    return norm(lp(x, 3000) * env(n, 0.05, 0.1))


def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')




# cuts between the classroom and the stairwell (from the director's shot list)
HALL = [(T['hall'] - 0.12, T['l4'] - 0.04)]
inHall = lambda a, b: [(max(a, x), min(b, y)) for x, y in HALL if min(b, y) > max(a, x)]
amb('room', 0, HALL[0][0], -30); amb('room', HALL[0][0], HALL[0][1], -27, cut=3500); amb('room', HALL[0][1], DUR, -30)

# ------------------------------------------------------------------ effects
# 1. the nuclear case: alarm beeps on "nuclear codes"
put(W, T['nuclear'] - 0.1, beeps(4, 0.9), -22, -0.1, dur=None, fade=0.02, name='beacon beeps')
put(W, T['codes'], S('riser', 2.2), -28, 0, dur=0.6, fade=0.2, name='tension')
# 2. the hubcap: footsteps, the clank in your hands
for k in range(4): put(W, T['l1'] + 0.35 + k * 0.28, S('knock', 2.4), -27, -0.2, crack=True, dur=0.12, name='steps')
put(W, T['give'] - 0.02, S('clang1', 0.85), -12, 0.1, crack=True, dur=0.7, fade=0.3, name='hubcap clank')
put(W, T['rusty'] + 0.1, S('rattle', 1.3), -22, 0.1, crack=True, dur=0.5, fade=0.2, name='rust rattle')
# 3. the laminator, the glint; the dropkick, the tumble, the trophy case
put(W, T['lamIn'] - 0.05, whirr(0.9), -20, 0, dur=None, fade=0.08, name='laminator')
put(W, T['lamOut'] + 0.4, S('sparkle', 1.4), -20, 0, dur=0.7, fade=0.3, name='glint')
for k in range(2): put(W, T['kick'] - 0.42 + k * 0.2, S('knock', 2.0), -22, 0, crack=True, dur=0.12, name='run-up')
put(W, T['kick'] - 0.22, S('whoosh', 1.1), -16, 0, crack=True, dur=0.4, fade=0.1, name='leap')
put(W, T['kick'] - 0.01, S('kick', 0.9), -6, 0, crack=True, dur=0.5, name='DROPKICK')
put(W, T['kick'], S('punch', 0.8), -8, 0, crack=True, dur=0.6, fade=0.2, name='kick body')
put(W, T['kick'] + 0.01, S('deep', 1.3), -11, 0, crack=True, dur=0.8, fade=0.4, name='kick boom')
for k in range(1, 6):
    tb = T['kick'] + (T['bottom'] - T['kick']) * k / 5
    put(W, tb - 0.01, S('thud', 0.9 + 0.08 * k), -9, 0.15 * (-1) ** k, crack=True, dur=0.4, name='stair thump')
    put(W, tb, S('punch', 1.1 + 0.07 * k), -15, 0, crack=True, dur=0.3, name='stair smack')
put(W, T['kick'] + 0.3, S('swish', 0.9), -22, 0, dur=0.5, fade=0.2, name='tumble air')
put(W, T['smash'] - 0.01, S('glassbig', 0.95), -5, 0, crack=True, dur=2.0, fade=0.6, name='CASE SHATTERS')
put(W, T['smash'] + 0.02, S('glass', 1.0), -10, 0.2, crack=True, dur=2.5, fade=0.8, name='glass rain')
put(W, T['smash'] + 0.05, S('clatter', 1.1), -11, -0.2, crack=True, dur=1.6, fade=0.6, name='trophies clatter')
put(W, T['smash'] + 0.03, S('thud', 0.7), -9, 0, crack=True, dur=0.5, name='body in case')
put(W, T['settle'] + 0.05, S('clink', 0.8), -11, 0, crack=True, dur=0.6, fade=0.3, name='trophy on head')
# 4. the toilet chair: the drill, the motor's pull start and putter, rolling
put(W, T['bolt'] - 0.05, S('drill', 1.0), -15, 0.2, dur=T['motorized'] - T['bolt'] + 0.1, fade=0.1, name='drill')
put(W, T['rev'] - 0.15, S('swish', 1.6), -16, 0.2, crack=True, dur=0.3, name='pull cord')
put(W, T['rev'], S('rev', 1.6), -14, 0.2, dur=T['swivel'] - T['rev'] + 0.2, fade=0.4, name='motor rev')
put(W, T['roll0'] + 0.3, S('roll', 1.2), -20, 0.1, dur=T['roll1'] - T['roll0'], fade=0.2, name='casters')
put(W, T['wired'], S('latch', 1.6), -18, 0.3, crack=True, dur=0.3, name='hose clamps')
put(W, T['water'] + 0.1, swirl(1.0), -22, 0.3, dur=None, fade=0.3, name='water main in')
put(W, T['swivel'], S('whoosh', 1.6), -20, 0, crack=True, dur=0.3, name='swivel')
# 5. the spite flush, the bulge, the frag blast; the AC unit and the crush; the hose fountain
put(W, T['flush'] - 0.02, S('latch', 1.2), -12, -0.1, crack=True, dur=0.3, name='lever')
put(W, T['flush'], swirl(T['boom'] - T['flush']), -15, 0, dur=None, fade=0.05, name='flush swirl')
put(W, T['handle'] + 0.3, creak(T['boom'] - T['handle'] - 0.3), -16, 0, dur=None, fade=0.02, name='porcelain creak')
put(W, T['handle'] + 0.4, S('rattle', 1.0), -18, 0, crack=True, dur=T['boom'] - T['handle'] - 0.4, fade=0.02, name='tank rattle')
put(W, T['boom'], S('bigboom', 1.0), -3, 0, crack=True, dur=2.2, fade=0.7, name='BOWL DETONATES')
put(W, T['boom'] + 0.01, S('deep', 0.8), -6, 0, crack=True, dur=2.0, fade=0.8, name='blast body')
put(W, T['boom'] + 0.02, S('glass', 0.8), -10, 0.1, crack=True, dur=2.2, fade=0.7, name='porcelain shards')
put(W, T['boom'] + 0.03, S('splash', 0.9), -8, 0, crack=True, dur=2.0, fade=0.6, name='water burst')
put(W, T['boom'] + 0.75, S('thud', 0.8), -10, 0.3, crack=True, dur=0.5, name='you hit the wall')
put(W, T['boom'] + 0.82, S('crumple', 0.9), -16, 0.3, crack=True, dur=0.5, name='desk scrape')
put(W, T['drop'] - 0.4, creak(0.4), -18, 0, dur=None, fade=0.02, name='ceiling creak')
put(W, T['drop'], S('crack', 1.3), -11, 0, crack=True, dur=0.5, fade=0.2, name='ceiling gives')
put(W, T['drop'] + 0.05, S('whoosh', 0.8), -16, 0, crack=True, dur=0.3, name='drop')
put(W, T['crush'] - 0.01, S('metal', 0.9), -5, 0, crack=True, dur=2.0, fade=0.7, name='AC CRUSH')
put(W, T['crush'], S('thud', 0.6), -6, 0, crack=True, dur=0.8, name='crush body')
put(W, T['crush'] + 0.05, S('debris', 1.0), -14, 0, crack=True, dur=1.6, fade=0.6, name='tiles and dust')
amb('falls', T['boom'] + 0.15, DUR, -20)
put(W, T['crush'] + 1.1, S('ding', 0.8), -24, 0, crack=True, dur=1.4, fade=0.6, name='tiny ding')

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
