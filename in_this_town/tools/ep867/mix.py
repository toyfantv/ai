#!/usr/bin/env python3
"""ep867 (INV-056 Middle School Recorder Practice): the sound and the mix from build/ep867/events.json (the director's T)
and build/ep867/timeline.json. No music. The narrator (Brady J); a band room of out-of-tune recorders (synthesised: Hot
Cross Buns, detuned and late), the sour squeak, a torch-lit dungeon, the rig's sea and gulls, the gas pipe, the blast;
real clips copied from earlier episodes' sfx folders into build/ep867/sfx.
    python tools/ep867/mix.py   -> build/ep867/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep867'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep867/sfx')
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



# ------------------------------------------------------------------ recorders
def rec_note(f, d, det=0.0, breath=0.25, vib=0.004):
    """a plastic recorder: a near-sine with a little 2nd/3rd, breath noise, a chiff at the start"""
    n = int(d * SR); tt = np.arange(n) / SR; ff = f * (1 + det) * (1 + vib * np.sin(2 * np.pi * 5.5 * tt + rng.random() * 6))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    x += breath * bp(rng.standard_normal(n), f * 0.8, f * 3) * 0.5
    ch = min(n, int(0.03 * SR)); x[:ch] += bp(rng.standard_normal(ch), 2000, 8000) * np.linspace(1, 0, ch) * 0.8
    return x * env(n, 0.02, 0.05)


def squeak(d, f0=2300, f1=3100, harsh=0.6):
    """the sour overblown squeak: a shrill wobbling whistle with a cracked edge"""
    n = int(d * SR); tt = np.arange(n) / SR
    ff = f0 + (f1 - f0) * np.clip(tt / (0.2 * d + 1e-3), 0, 1) + 90 * np.sin(2 * np.pi * 13 * tt) + 40 * np.sin(2 * np.pi * 31 * tt)
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.sin(ph) + 0.5 * np.sin(1.5 * ph) * harsh + 0.3 * np.sign(np.sin(ph)) * harsh
    x += 0.35 * bp(rng.standard_normal(n), 3000, 9000)
    return norm(np.tanh(1.8 * x) * env(n, 0.01, 0.06))


B4, A4, G4 = 493.9, 440.0, 392.0
HCB = [(B4, 1), (A4, 1), (G4, 2), (B4, 1), (A4, 1), (G4, 2), (G4, .5), (G4, .5), (G4, .5), (G4, .5), (A4, .5), (A4, .5), (A4, .5), (A4, .5), (B4, 1), (A4, 1), (G4, 2)]


def band(d):
    """six kids at Hot Cross Buns, each detuned, late and at their own tempo, plus stray squeaks"""
    n = int(d * SR); out = np.zeros(n)
    for kid in range(6):
        det = rng.uniform(-0.045, 0.05); beat = rng.uniform(0.27, 0.36); t = rng.uniform(0, 0.25)
        while t < d:
            for f, b in HCB:
                if t >= d: break
                dd = b * beat * rng.uniform(0.8, 1.15); i = int(t * SR)
                x = rec_note(f * (2 if rng.random() < 0.08 else 1), dd * 0.92, det + rng.uniform(-0.01, 0.01))
                m = min(len(x), n - i); out[i:i + m] += x[:m] * rng.uniform(0.6, 1.0)
                t += dd
            t += rng.uniform(0.1, 0.5)
    for _ in range(int(d * 0.8)):
        i = int(rng.uniform(0, d - 0.3) * SR); x = squeak(rng.uniform(0.12, 0.25), rng.uniform(1700, 2600), rng.uniform(2200, 3000), 0.4) * 0.5
        m = min(len(x), n - i); out[i:i + m] += x[:m]
    return norm(out)


BAND1 = T['wallHit']; DUN0 = T['burst'] - 0.08; ST0 = T['st0']; RIG0 = T['straight'] + 0.02; SCH0 = T['det'] - 0.12; ORB0 = T['wing'] + 0.3
amb('room', 0, BAND1, -30)
put(A, 0, band(BAND1 + 0.2), -15, 0.0, dur=None, fade=0.15, name='band')
amb('room', DUN0, ST0, -26, 900)
amb('fire', DUN0, ST0, -27)
amb('room', ST0, RIG0, -28, 700)
amb('sealap', RIG0, SCH0, -21)
amb('gulls', RIG0 + 0.5, SCH0, -27)
amb('drone', RIG0, SCH0, -34, 600)
amb('drone', ORB0, DUR, -32, 400)

# ---- the band room
put(W, T['lean'], S('swish', 1.2), -24, 0.2, crack=True, dur=0.3, name='leans in')
put(W, T['sq'], squeak(T['violent'] - T['sq'] - 0.1), -9, 0.3, dur=None, fade=0.08, name='SOUR SQUEAK')
put(W, T['violent'] + 0.3, squeak(T['blast'] - T['violent'] - 0.3, 2600, 3600, 0.9), -6, 0.25, dur=None, fade=0.02, fin=0.05, name='the squeak builds')
put(W, T['blast'] - 0.01, S('bigboom', 1.6), -6, 0.0, crack=True, dur=0.7, fade=0.3, name='SHOCKWAVE')
put(W, T['blast'], S('whoosh2', 1.0), -11, -0.3, crack=True, dur=0.5, fade=0.2, name='blasted sideways')
put(W, T['blast'] + 0.03, S('yelp', 1.0), -15, -0.3, crack=True, dur=0.5, name='yelp')
put(W, T['wallHit'] - 0.01, S('crash', 1.0), -5, -0.4, crack=True, dur=1.0, fade=0.4, name='THROUGH THE WALL')
put(W, T['wallHit'] + 0.02, S('debris', 1.1), -12, -0.4, crack=True, dur=1.0, fade=0.4, name='drywall bits')

# ---- the dungeon
put(W, T['burst'] - 0.02, S('crash', 0.8), -5, 0.3, crack=True, dur=1.0, fade=0.4, name='STONE WALL BURST')
put(W, T['burst'], S('deep', 1.0), -10, 0.3, crack=True, dur=0.8, fade=0.3, name='burst body')
put(W, T['burst'] + 0.05, S('debris', 0.9), -11, 0.3, crack=True, dur=1.2, fade=0.4, name='stones')
put(W, T['burst'] + 0.35, S('thud', 1.0), -12, 0.0, crack=True, dur=0.35, name='lands')
put(W, T['burst'] + 0.4, S('scrape_m', 0.9), -18, 0.0, dur=T['rest'] - T['burst'] - 0.3, fade=0.2, name='skid on flagstones')
put(W, T['l2'] - 0.05, S('chain', 1.0), -24, 0.5, dur=1.4, fade=0.4, name='chains')
put(W, T['wind'] - 0.2, S('swish', 0.7), -18, 0.2, crack=True, dur=0.5, name='mace up')
put(W, T['hitM'] - 0.3, S('whoosh1', 0.8), -10, 0.2, crack=True, dur=0.4, name='mace swing')
put(W, T['hitM'] - 0.01, S('punch2', 0.8), -4, 0.0, crack=True, dur=0.5, name='MACE HIT')
put(W, T['hitM'], S('metal', 1.0), -12, 0.0, crack=True, dur=0.6, fade=0.3, name='spikes clang')
put(W, T['hitM'] + 0.02, S('deep', 1.2), -9, 0.0, crack=True, dur=0.6, name='hit body')
put(W, T['hitM'] + 0.05, S('whoosh2', 0.9), -14, 0.0, crack=True, dur=0.6, fade=0.3, name='flung')

# ---- the spiral stair: bump bump bump up the steps
k, tb = 0, T['st0'] + 0.08
while tb < T['pop'] - 0.15:
    put(W, tb, S('thud', 1.1 + 0.07 * (k % 4)), -11 - (k % 2) * 3, 0.4 * np.sin(k * 1.9), crack=True, dur=0.3, name='step bump')
    if k % 3 == 1: put(W, tb + 0.02, S('knock', 1.0), -20, 0.0, crack=True, dur=0.12, name='knock')
    k += 1; tb += 0.21 + 0.03 * np.sin(k)
put(W, T['st0'], S('whoosh', 1.2), -17, 0.0, crack=True, dur=T['pop'] - T['st0'], fade=0.2, name='spinning')

# ---- the rig
put(W, T['pop'] - 0.02, S('clang1', 0.85), -6, 0.0, crack=True, dur=0.8, fade=0.3, name='HATCH BANGS OPEN')
put(W, T['pop'] + 0.02, S('whoosh1', 1.1), -14, 0.0, crack=True, dur=0.4, name='pops out')
put(W, T['landR'] - 0.01, S('thud', 0.85), -7, 0.0, crack=True, dur=0.5, name='lands on the deck')
put(W, T['landR'], S('metal', 0.8), -13, 0.0, crack=True, dur=0.6, fade=0.3, name='steel deck')
put(W, T['l3'] - 0.1, S('swish', 1.0), -22, 0.0, crack=True, dur=0.3, name='up on a knee')
put(W, T['jamIn'] - 0.01, S('latch', 1.0), -10, 0.2, crack=True, dur=0.3, name='JAMMED IN')
put(W, T['jamIn'], S('metal', 1.4), -15, 0.2, crack=True, dur=0.4, name='clink')
put(W, T['jamIn'] + 0.1, S('steam', 0.8), -28, 0.2, dur=T['blowA'] - T['jamIn'] - 0.1, fade=0.2, name='pipe hiss')
put(W, T['blowA'] - 0.1, S('swish', 1.4), -22, 0.0, crack=True, dur=0.2, name='inhale')
nb = T['det'] - T['blowA']
put(W, T['blowA'], norm(rec_note(B4, nb, 0.0, 0.15, 0.002) * np.linspace(0.7, 1.0, int(nb * SR))), -10, 0.0, dur=None, fade=0.03, name='ONE NOTE')
put(W, T['blowA'] + 0.15, whine(nb - 0.15, 400, 3800), -19, 0.2, dur=None, fade=0.03, name='pressure rising')
put(W, T['blowA'] + 0.1, S('steam', 1.1), -16, 0.2, dur=nb - 0.1, fade=0.05, name='gas venting')
put(W, T['blowA'] + 0.25, S('screech', 1.4) if (C / 'screech.wav').exists() else hiss(0.5), -22, 0.2, dur=0.6, fade=0.2, name='needle')

# ---- the school + orbit
put(W, T['boom'] - 0.01, S('bigboom', 0.9), -2, 0.0, crack=True, dur=2.2, fade=0.9, name='MUSIC WING DETONATES')
put(W, T['boom'], S('deep', 0.8), -5, 0.0, crack=True, dur=2.0, fade=0.8, name='boom body')
put(W, T['boom'] + 0.05, S('glass', 0.9), -12, 0.3, crack=True, dur=1.0, fade=0.4, name='windows')
put(W, T['boom'] + 0.1, S('debris', 0.8), -11, -0.2, crack=True, dur=1.8, fade=0.6, name='debris')
put(W, T['boom'] + 0.3, S('whrise', 0.75), -14, 0.0, dur=ORB0 - T['boom'] - 0.25, fade=0.15, name='rockets up')
put(W, ORB0 + 0.1, S('sparkle', 1.1), -19, 0.0, dur=1.2, fade=0.4, name='space twinkle')
for i, tq in enumerate([ORB0 + 0.45, ORB0 + 1.05]):
    if tq < DUR - 0.2:
        put(W, tq, squeak(0.28, 2100 + 200 * i, 2700 + 300 * i, 0.5), -21, 0.15, dur=None, fade=0.05, name='still squeaking in orbit')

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
