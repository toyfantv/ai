#!/usr/bin/env python3
"""ep868 (INV-058 High School Group Projects): the sound and the mix from build/ep868/events.json (the director's T)
and build/ep868/timeline.json. No music. The narrator (Brady J); classroom tone, the shaft, the underground station, Everest wind
and the avalanche; real clips copied from earlier episodes' sfx folders into build/ep868/sfx, synthesised ones (beam hum, alarm).
    python tools/ep868/mix.py   -> build/ep868/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep868'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep868/sfx')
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




def alarm(d):
    n = int(d * SR); tt = np.arange(n) / SR; f = 700 + 250 * np.sign(np.sin(2 * np.pi * 3 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR; return norm(lp(np.sign(np.sin(ph)) * 0.6 + np.sin(ph), 3000) * env(n, 0.02, 0.1))



def thorn(d):
    """a two-tone bullet-train horn"""
    n = int(d * SR); tt = np.arange(n) / SR; x = 0
    for f in (311, 392, 466):
        x = x + np.sign(np.sin(2 * np.pi * f * tt)) * 0.4 + np.sin(2 * np.pi * f * tt)
    return norm(lp(x, 2600) * env(n, 0.04, 0.2))


def squeak(d, rate=7):
    n = int(d * SR); tt = np.arange(n) / SR; f = 1900 + 500 * np.sin(2 * np.pi * rate * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; am = 0.5 + 0.5 * np.sin(2 * np.pi * rate * tt)
    return norm(np.sin(ph) * am * env(n, 0.03, 0.05))


CL1 = T['fall0'] - 0.04                    # classroom
SH1 = T['sub'] - 0.04                      # the shaft
CH1 = T['out'] - 0.02                      # underground China
EV1 = T['burst'] - 0.04                    # Everest
amb('room', 0, CL1, -27)
amb('drone', SH1, CH1, -24, 1500)
amb('wind', CH1, EV1, -19)
amb('room', EV1, DUR, -29)
amb('wind', EV1, DUR, -30, 1200)

# ---- third-period history
for k in range(9):
    put(W, 0.25 + k * 0.17 + 0.03 * (k % 3), S('knock', 2.6 + 0.2 * (k % 2)), -30, -0.2, crack=True, dur=0.06, name='typing')
put(W, T['squeeze'], S('splat', 1.8), -18, 0.25, crack=True, dur=0.35, name='glue squeeze')
put(W, T['glue'] - 0.1, S('gulp', 1.0), -13, 0.25, crack=True, dur=0.5, name='GULP')
put(W, T['glue'] + 0.35, S('gulp', 0.85), -16, 0.25, crack=True, dur=0.5, name='gulp 2')
put(W, T['ask'] + 0.2, S('scrape_m', 1.4), -24, -0.2, dur=0.35, name='chair back')
put(W, T['grab'], S('latch', 1.1), -16, 0.2, crack=True, dur=0.3, name='board grab')
put(W, T['grab'] + 0.1, S('roll', 1.1), -16, 0.1, dur=T['hit'] - T['grab'] - 0.05, fade=0.05, fin=0.1, name='casters')
put(W, T['grab'] + 0.15, squeak(T['hit'] - T['grab'] - 0.2), -27, 0.1, dur=None, name='caster squeak')
put(W, T['push'] - 0.05, S('whoosh1', 1.0), -13, 0.0, crack=True, dur=0.4, name='shove')
put(W, T['hit'] - 0.01, S('punch2', 0.85), -5, 0.0, crack=True, dur=0.5, name='WHITEBOARD SLAM')
put(W, T['hit'], S('slam', 1.0), -9, 0.0, crack=True, dur=0.6, fade=0.2, name='board body')
put(W, T['hit'] + 0.03, S('yelp', 1.0), -14, -0.1, crack=True, dur=0.5, name='yelp')
put(W, T['hit'] + 0.05, S('whoosh2', 0.95), -14, -0.4, crack=True, dur=0.6, fade=0.3, name='flung back')
put(W, T['inE'] - 0.12, S('ding', 1.0), -15, -0.4, crack=True, dur=0.9, fade=0.4, name='elevator ding')
put(W, T['inE'], S('clang1', 1.0), -16, -0.4, crack=True, dur=0.5, fade=0.2, name='through the doors')

# ---- the shaft and the station
put(W, T['fall0'], S('riser', 0.8), -14, 0.0, dur=SH1 - T['fall0'] + 0.6, fade=0.1, name='falling whistle')
put(W, T['fall0'], S('wind', 1.3), -15, 0.0, dur=T['land'] - T['fall0'], fade=0.1, fin=0.2, name='fall wind')
put(W, T['land'] - 0.01, S('thud', 0.85), -7, 0.0, crack=True, dur=0.5, name='LAND')
put(W, T['land'], S('debris', 1.1), -16, 0.0, crack=True, dur=0.7, fade=0.3, name='gravel')
put(W, T['land'] + 0.02, S('metal', 1.2), -18, 0.0, crack=True, dur=0.5, fade=0.2, name='rail clank')
put(W, T['up'] - 0.4, thorn(0.7), -12, 0.3, dur=None, name='TRAIN HORN')
put(W, T['up'] - 0.3, S('rollby', 1.25), -11, 0.3, dur=T['clip'] - T['up'] + 1.2, fade=0.4, fin=0.3, name='train rush')
put(W, T['clip'] - 0.02, S('punch1', 0.9), -5, 0.0, crack=True, dur=0.4, name='CLIP')
put(W, T['clip'], S('screech', 1.2), -11, 0.0, crack=True, dur=0.8, fade=0.3, name='steel')
put(W, T['clip'] + 0.02, S('crash', 1.3), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='sparks crash')
put(W, T['clip'] + 0.05, S('whoosh', 0.9), -12, -0.3, crack=True, dur=1.0, fade=0.4, name='flung down the tunnel')

# ---- Mount Everest
put(W, T['out'] - 0.02, S('whoosh2', 0.8), -11, 0.0, crack=True, dur=0.8, fade=0.3, name='out of the tunnel')
put(W, T['out'] + 0.05, thorn(0.5), -18, 0.0, dur=None, name='horn echo')
put(W, T['plow'] - 0.01, S('thud', 1.0), -8, 0.0, crack=True, dur=0.4, name='face plant')
put(W, T['plow'], S('ice2', 0.7), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='snow crunch')
put(W, T['plow'] + 0.05, S('scrape_m', 0.7), -16, 0.0, dur=0.7, fade=0.3, name='snow plough')
put(W, T['rumble'], S('rumb1', 1.0), -14, 0.0, dur=EV1 - T['rumble'], fade=0.2, fin=0.8, name='avalanche rumble')
put(W, T['rumble'] + 0.4, S('thunder', 0.8), -16, 0.0, dur=EV1 - T['rumble'] - 0.4, fade=0.3, fin=0.3, name='avalanche roar')
put(W, T['hopOn'] - 0.05, S('thud', 1.3), -14, 0.0, crack=True, dur=0.3, name='hop on the boulder')
put(W, T['hopOn'], S('rock', 1.0), -16, 0.0, dur=EV1 - T['hopOn'], fade=0.2, name='boulder rolling')
put(W, T['hopOn'] + 0.1, S('wind', 1.5), -18, 0.0, dur=EV1 - T['hopOn'], fade=0.2, name='speed wind')

# ---- back in history
put(W, T['burst'] - 0.02, S('crash', 0.9), -5, 0.3, crack=True, dur=1.2, fade=0.5, name='WALL BURST')
put(W, T['burst'], S('bigboom', 1.4), -10, 0.3, crack=True, dur=1.0, fade=0.4, name='burst boom')
put(W, T['burst'] + 0.05, S('debris', 0.9), -12, 0.3, crack=True, dur=1.2, fade=0.5, name='bricks')
put(W, T['burst'] + 0.05, S('glassbig', 1.0), -14, 0.4, crack=True, dur=1.0, fade=0.4, name='window glass')
put(W, T['burst'] + 0.1, S('gasp', 1.0), -18, -0.3, crack=True, dur=0.6, name='class gasps')
put(W, T['crush'] - 0.35, S('whrise', 1.4), -15, 0.0, dur=0.35, fade=0.02, name='drop')
put(W, T['crush'] - 0.005, S('bigboom', 1.0), -3, 0.0, crack=True, dur=1.8, fade=0.7, name='CRUSH')
put(W, T['crush'], S('deep', 0.8), -6, 0.0, crack=True, dur=1.6, fade=0.7, name='crush body')
put(W, T['crush'] + 0.02, S('splat', 0.8), -11, 0.0, crack=True, dur=0.6, fade=0.2, name='squish')
put(W, T['crush'] + 0.05, S('debris', 1.2), -15, 0.0, crack=True, dur=1.0, fade=0.4, name='settling')
put(W, T['flat'] + 0.6, S('sparkle', 1.1), -21, 0.0, dur=1.0, fade=0.4, name='victory')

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
