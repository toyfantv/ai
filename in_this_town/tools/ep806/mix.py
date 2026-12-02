#!/usr/bin/env python3
"""ep806 (UNH-017 A Pigeon Owes Me Twelve Dollars): the sound and the mix from build/ep806/events.json (the director's T) and
build/ep806/timeline.json. No music. The narrator (Brady J, furious); place ambience (the street, the lobby's and the
boardroom's air, the wind down the tower, the sea); short real effects (ProSoundEffects / Creator Store clips, tools/ep806/fetch.py):
the smash zoom thump, notes, wings, the desk bell, the papers, the door kicked in, the sword drawn, the clashes, the window,
the fall, the splash and the whale's groan, the shoe, the crumbs, the gulp.
    python tools/ep806/mix.py   -> build/ep806/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep806'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep806/sfx')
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


def flaps(d=0.6, rate=9.0):
    """pigeon wings: soft noise beats"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 300, 2500) * np.maximum(0, np.sin(2 * np.pi * rate * tt)) ** 3
    return norm(x * env(n, 0.02, 0.1))


def coo(d=0.55):
    """a pigeon's 'hrrroo': a low throaty warble"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 330 + 60 * np.sin(2 * np.pi * 2.0 * tt) - 80 * tt
    ph = 2 * np.pi * np.cumsum(f) / SR; x = (np.sin(ph) + 0.5 * np.sin(2 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * tt))
    return norm(lp(x, 1800) * env(n, 0.05, 0.2))


def honk(d=0.35):
    """the goose secretary's honk"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 520 - 120 * tt / d; ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + 0.5 * np.sin(2 * ph) + 0.2 * bp(rng.standard_normal(n), 800, 3000)
    return norm(bp(x, 300, 3500) * env(n, 0.01, 0.08))


def amb(name, a, b, g, cut=None, rate=1.0):
    src_ = S(name, rate); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.15, fin=0.1, name='amb')


# ------------------------------------------------------------------ ambience (by place)
amb('town', 0, T['office3'], -27); amb('birds', 0, T['l2'], -31)
amb('harbor', T['office3'], T['l6'], -25)
amb('room', T['l6'], T['glass'], -30)
n = int((T['l9'] - T['l6']) * SR); put(A, T['l6'], norm(lp(rng.standard_normal(n), 200)), -40, dur=None, fade=0.3, name='lobby hush')
amb('wind', T['glass'], T['land'] + 0.4, -18, 3000)
amb('harbor', T['land'] - 0.3, DUR, -24); amb('sealap', T['land'], DUR, -26)

# ------------------------------------------------------------------ effects
put(W, T['l1'] - 0.02, S('punch', 0.8), -12, 0.0, crack=True, dur=0.6, fade=0.2, name='TWELVE thump')
put(W, T['l1'] - 0.1, S('swish', 1.3), -20, 0.0, dur=0.3, fade=0.1, name='zoom')
put(W, 0.9, coo(), -22, -0.2, name='coo')
for k in range(6):                                                              # the notes counted out
    put(W, T['bank'] - 0.4 + k * 0.32, S('crumple', 1.5), -25, 0.2, crack=True, dur=0.18, fade=0.05, name='note')
put(W, T['idiot'] + 0.3, flaps(1.0), -16, 0.3, name='takes off')
put(W, T['followed'], flaps(1.6, 8), -22, 0.2, name='flight')
for k in range(5): put(W, T['followed'] + k * 0.34, S('step', 1.2), -22, -0.1, crack=True, dur=0.2, name='run')
put(W, T['office4'] - 0.05, S('punch', 0.7), -18, 0.0, crack=True, dur=0.5, fade=0.2, name='OFFICE hit')
put(W, T['l5'] - 0.05, S('whoosh', 0.7), -18, 0.0, crack=True, dur=1.4, fade=0.5, name='crane up')
put(W, T['l6'] + 0.05, S('ding', 1.0), -18, 0.0, crack=True, dur=0.9, fade=0.4, name='desk bell')
put(W, T['goose'] + 0.35, honk(), -17, -0.1, name='honk')
put(W, T['l8'] + 0.05, S('crumple', 1.0), -16, 0.2, crack=True, dur=0.6, fade=0.2, name='papers')
put(W, T['l8'] + 0.1, S('swish', 0.8), -18, 0.0, dur=0.6, fade=0.2, name='papers blow')
put(W, T['l8'] + 0.35, honk(0.25), -20, -0.2, name='honk 2')
put(W, T['kick'] - 0.02, S('kick', 0.9), -10, 0.0, crack=True, dur=0.4, name='kick')
put(W, T['kick'], S('crash', 1.0), -9, 0.0, crack=True, dur=1.2, fade=0.4, name='doors burst')
put(W, T['kick'] + 0.02, S('door_slam', 0.8), -11, -0.2, crack=True, dur=0.8, fade=0.3, name='door slam')
put(W, T['kick'] + 0.7, S('wood', 0.9), -17, 0.3, crack=True, dur=0.5, name='leaf lands')
put(W, T['pulled'] + 0.05, S('shing', 1.0), -11, 0.2, crack=True, dur=1.0, fade=0.3, name='sword drawn')
cl = T['clashes'] + T['wallClash']
for i, b in enumerate(cl):
    put(W, b, S('clang1' if i % 2 else 'clang2', 1.0 + 0.05 * (i % 3)), -13 + (i % 2), 0.25 * (1 if i % 2 else -1), crack=True, dur=0.55, fade=0.2, name='clash')
    put(W, b - 0.12, S('swing', 1.2), -22, 0.0, dur=0.25, fade=0.1, name='swing')
put(W, T['l11'] + 0.2, flaps(1.2, 11), -24, 0.3, name='wings')
put(W, T['glass'] - 0.02, S('glass', 1.0), -8, 0.0, crack=True, dur=1.4, fade=0.5, name='WINDOW')
put(W, T['glass'] + 0.05, S('whoosh', 0.9), -13, 0.2, crack=True, dur=1.2, fade=0.4, name='out')
put(W, T['leap'], S('whoosh', 1.1), -14, -0.2, crack=True, dur=0.9, fade=0.3, name='leap')
put(W, T['land'] - 0.02, S('thud', 0.8), -11, 0.0, crack=True, dur=0.6, fade=0.2, name='land')
put(W, T['land'], S('splash', 1.0), -10, 0.1, crack=True, dur=1.4, fade=0.5, name='splash')
put(W, T['land'] + 0.4, S('groan', 0.55), -13, 0.0, crack=True, dur=1.5, fade=0.6, name='whale groan')
put(W, T['passing12'] + 0.05, S('groan', 0.45), -17, 0.0, crack=True, dur=1.4, fade=0.6, name='whale eye groan')
put(W, T['passing12'] + 0.08, S('pop', 0.7), -22, 0.0, crack=True, dur=0.3, name='eye slide')
put(W, T['won'] - 0.02, S('thud', 1.2), -15, 0.0, crack=True, dur=0.4, name='shoe')
put(W, T['won'] + 0.1, coo(0.4), -20, -0.2, name='squawk')
for i, b in enumerate(T['crumbT']):
    put(W, b, S('pop', 1.6 + 0.04 * i), -25, 0.1, crack=True, dur=0.12, fade=0.05, name='crumb')
put(W, T['crumbT'][-1] + 0.05, S('ding', 1.2), -20, 0.0, crack=True, dur=0.8, fade=0.4, name='twelfth')
for b in T['bites']: put(W, b + 0.15, lp(S('crumple', 1.9), 3000), -18, 0.0, crack=True, dur=0.25, fade=0.08, name='crunch')
put(W, T['bites'][-1] + 0.55, S('gulp', 1.0), -15, 0.0, crack=True, dur=0.8, fade=0.3, name='gulp')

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
