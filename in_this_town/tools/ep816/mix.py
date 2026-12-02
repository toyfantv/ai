#!/usr/bin/env python3
"""ep816 (LITE-001 Nine Ships Have Died on This Rock): the sound and the mix from build/ep816/events.json and
build/ep816/timeline.json. No music: the storm (rain, wind, surf, thunder on the bolts), grey days with gulls, the strike,
the frozen ring, the rock breathing, a heartbeat, the rise. Real ProSoundEffects / Creator Store clips (tools/ep816/fetch.py)
and synthesised ones (the lamp whump and roar, the sub).
    python tools/ep816/mix.py   -> build/ep816/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep816'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep816/sfx')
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
def whump(d=0.9):
    """the gas lamp catching: a low soft burst"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 260) * np.exp(-tt / 0.18) + 0.6 * np.sin(2 * np.pi * (70 * np.exp(-tt / 0.3) + 38) * tt) * np.exp(-tt / 0.3)
    return norm(x * env(n, 0.01, 0.2))


def hum(d, f=55.0):
    """the lamp's / the beam's low electric-ish hum (a gas mantle's roar, really): a soft drone"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * 2 * f * tt) + 0.15 * lp(rng.standard_normal(n), 400)
    return norm(x * env(n, 0.6, 0.6))


def sub(d=1.6):
    """a sub drop: the island lifting, the eye"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-tt / 0.6) + 28) / SR) * np.exp(-tt / 0.9)
    return norm(np.tanh(2 * x))


def muffle(a, f=600): return lp(a, f, 3)


# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None, rate=1.0, fin=0.2, fout=0.3):
    src_ = S(name, rate); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=fout, fin=fin, name='amb')

DAY = [(T['supply'], T['lapse']), (T['fort'], T['tide']), (T['sunday'], T['wave']), (T['gates'], T['loop'])]
FRZ = T['mono1']
storm = [(0, T['supply']), (T['lapse'], T['lens']), (T['beam'], FRZ[0]), (FRZ[1], T['fort']), (T['had'], T['climax']), (T['wave'], T['gates']), (T['loop'], DUR)]
for a, b in storm:
    amb('rain', a, b, -25, fin=0.15, fout=0.2); amb('wind', a, b, -29, 2500, fin=0.15, fout=0.2); amb('surf', a, b, -24, fin=0.15, fout=0.2)
for a, b in [(T['lens'], T['beam'])]:                              # inside the lantern room: the storm through glass
    amb('rain', a, b, -31, 1200); amb('wind', a, b, -33, 900)
amb('rain', FRZ[0], FRZ[1], -36, 500); amb('surf', FRZ[0], FRZ[1], -34, 400)   # the freeze: the world muffled
for a, b in DAY:
    amb('gulls', a, b, -30); amb('surf', a, b, -28, 4000); amb('lap', a, b, -30)
amb('surf', T['tide'], T['had'], -27, 3500); amb('wind', T['tide'], T['had'], -34, 1500)
amb('drone', T['herd'], T['climax'] + 0.3, -27, fin=0.5, fout=0.4); amb('rain', T['climax'], T['sunday'], -34, 900)
amb('surf', T['climax'], T['sunday'], -30, 1500)

# ------------------------------------------------------------------ effects
BOLTS = [0.22, 1.55, 3.9, 24.95, 29.9, 31.6, 42.9, 50.15, 50.55, 50.85, 58.88]
for i, b in enumerate(BOLTS):
    put(W, b + 0.05, S('thunder', [1.0, 0.85, 0.92][i % 3]), [-10, -13, -12][i % 3], [-0.3, 0.3, 0.0][i % 3], crack=True, dur=3.2, fade=1.2, name='thunder')
put(W, 0.0, S('drone', 1.0), -26, 0, dur=4.6, fin=0.05, fade=1.2, name='hook drone')
put(W, 0.9, S('groan', 0.7), -16, -0.3, dur=2.6, fade=0.8, name='hull groan (wrecks)')
put(W, 2.3, S('growl', 0.45), -20, 0.2, dur=2.4, fade=0.9, name='the shadow under')
put(W, T['set'] + 0.1, S('rock', 0.8), -12, 0.1, crack=True, dur=0.9, name='block set')
put(W, T['set'] + 0.12, S('thud', 0.8), -16, 0.1, crack=True, dur=0.6, name='block thud')
put(W, T['supply'] + 0.4, S('horn', 0.9), -21, 0.4, dur=2.6, fade=1.0, name='supply horn')
c0, c1 = T['courses']
for k in range(14):                                                   # the time-lapse courses
    put(W, c0 + k * (c1 - c0) / 14, S('rock', 1.0 + 0.04 * (k % 5)), -19 - (k % 3), 0.3 * ((k % 3) - 1), crack=True, dur=0.25, fade=0.08, name='courses')
put(W, T['lower'][0], S('creak', 0.8), -19, 0.2, dur=1.0, fade=0.3, name='derrick')
put(W, T['lens'] + 0.15, S('tink', 0.9), -18, 0.0, crack=True, dur=2.4, fade=1.2, name='lens glass')
put(W, T['lens'] + 1.6, S('tink', 0.75), -24, 0.2, crack=True, dur=2.0, fade=1.0, name='prisms')
put(W, T['ignite'] - 0.25, S('light', 1.0), -17, 0.0, crack=True, dur=0.6, fade=0.2, name='lighter')
put(W, T['ignite'], whump(), -13, 0.0, name='lamp whump')
put(W, T['ignite'] + 0.3, hum(T['hit'] - T['ignite']), -33, 0.0, dur=None, fade=0.5, name='lamp roar')
put(W, T['ship'] + 0.2, S('groan', 0.85), -14, 0.3, dur=2.4, fade=0.6, name='ship groans')
put(W, T['hit'] - 0.02, S('crash', 0.8), -6, 0.0, crack=True, dur=1.1, fade=0.3, name='STRIKE')
put(W, T['hit'], S('crack', 0.8), -8, 0.1, crack=True, dur=0.9, fade=0.3, name='hull splits')
put(W, T['hit'] + 0.02, S('deep', 0.9), -8, 0.0, crack=True, dur=1.5, fade=0.8, name='strike body')
put(W, FRZ[0] + 0.05, S('ring', 0.8), -26, 0.0, dur=FRZ[1] - FRZ[0] - 0.05, fin=0.3, fade=0.6, name='freeze ring')
put(W, T['walls'][0], S('rumb1', 0.9), -13, -0.2, crack=True, dur=2.4, fade=0.8, name='walls rise')
for k in range(8):
    put(W, T['walls'][0] + 0.15 + k * 0.27, S('rock', 0.7 + 0.05 * (k % 3)), -18, 0.4 * ((k % 3) - 1), crack=True, dur=0.4, fade=0.1, name='walls')
put(W, T['gate'][0] + 0.1, S('creak', 0.65), -18, 0.0, dur=0.8, fade=0.3, name='gate hinge')
put(W, T['gate'][1] - 0.1, S('metal', 0.6), -15, 0.0, crack=True, dur=1.0, fade=0.4, name='gate set')
for cyc in T['tideK']:
    put(W, cyc[0] - 0.1, S('wash', 1.2), -18, -0.2, dur=cyc[1] - cyc[0] + 0.4, fin=0.1, fade=0.3, name='tide out')
    put(W, cyc[2] - 0.05, S('wash', 1.0), -15, 0.2, dur=cyc[3] - cyc[2] + 0.5, fin=0.05, fade=0.4, name='tide in')
put(W, T['touch'] - 0.1, S('breath', 0.55), -15, 0.0, dur=2.2, fin=0.3, fade=0.6, name='the rock breathes')
put(W, T['touch'] + 0.4, S('heart', 0.6), -15, 0.0, dur=2.0, fin=0.1, fade=0.5, name='heartbeat')
put(W, T['herd'] + 0.3, muffle(S('growl', 0.4), 900), -16, -0.2, dur=2.6, fade=1.0, name='under the ship')
put(W, T['sweep'] - 0.1, S('splash', 0.7), -10, 0.0, crack=True, dur=1.8, fade=0.6, name='the wall of water')
put(W, T['sweep'] + 0.05, S('wash', 0.85), -13, 0.2, dur=2.0, fin=0.05, fade=0.8, name='water falls')
put(W, T['turn'], S('heart', 0.55), -17, 0.0, dur=T['climax'] - T['turn'] + 0.2, fin=0.1, fade=0.3, name='heartbeat')
put(W, T['rise'][0], S('rumb2', 0.75), -7, -0.2, crack=True, dur=2.5, fade=0.8, name='island rises')
put(W, T['rise'][0] + 0.1, sub(2.0), -9, 0.0, name='rise sub')
put(W, T['rise'][0] + 0.3, S('groan', 0.5), -10, 0.2, dur=2.2, fade=0.8, name='stone groan')
put(W, T['flood'][0] - 0.3, S('falls', 1.0), -12, 0.0, dur=T['sunday'] - T['flood'][0] + 0.3, fin=0.3, fade=0.3, name='waterfalls')
put(W, T['eyeT'] - 0.03, S('deep', 0.7), -6, 0.0, crack=True, dur=1.4, fade=0.6, name='EYE boom')
put(W, T['eyeT'], S('growl', 0.35), -9, 0.0, dur=1.25, fade=0.3, name='EYE growl')
put(W, T['shut'][0], S('creak', 0.55), -15, 0.0, dur=0.8, fade=0.3, name='gates swing')
put(W, T['shut'][1] - 0.02, S('metal', 0.5), -8, 0.0, crack=True, dur=1.2, fade=0.5, name='GATES SHUT')
put(W, T['shut'][1], S('deep', 0.8), -9, 0.0, crack=True, dur=1.0, fade=0.5, name='gates boom')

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
