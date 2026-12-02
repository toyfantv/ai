#!/usr/bin/env python3
"""ep808 (UNH-019 "Your GPS Has Had Enough"): the sound and the mix from build/ep808/events.json (the director's T) and
build/ep808/timeline.json. No music. The satnav (Brady J), a place ambience per set (the street and the lake shore, a muffled
lake bed, the battle, the wind above the clouds, a hush on the moon, the suburb), and short effects (under 1.5 s): a soft
satnav chime before each calm instruction, the indicator's ticks, tyres, the fence, the splash, clangs and arrows, the lance
through the glass, the catapult, a plain two-tone car horn (synthesised: never the banned klaxons), re-entry, the landing
thud, the car door and Gary on the drive. Real ProSoundEffects / Creator Store clips (tools/ep808/fetch.py).
    python tools/ep808/mix.py   -> build/ep808/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep808'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep808/sfx')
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
def chime():
    """the satnav's soft two-note chime (E6 then B5), bell-like partials"""
    out = np.zeros(int(0.5 * SR))
    for k, (f, t0) in enumerate([(1318.5, 0.0), (987.8, 0.11)]):
        n = len(out) - int(t0 * SR); tt = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.76 * f * tt) * np.exp(-tt / 0.05)) * np.exp(-tt / 0.16)
        out[int(t0 * SR):] += x * (0.8 if k else 1.0)
    return norm(out * env(len(out), 0.004, 0.05))


def tick(hi=True):
    """the indicator relay: a short plastic click"""
    n = int(0.035 * SR); x = bp(rng.standard_normal(n), 1800 if hi else 1200, 6500) * np.exp(-np.arange(n) / (0.003 * SR))
    return norm(x)


def horn(d=0.55):
    """a plain car horn: two detuned tones (~415 + 520 Hz), a little buzz, lowpassed"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt) for f in (415, 523))
    return norm(lp(x, 2600, 3) * env(n, 0.015, 0.05))


def hum(d, f0=55.0):
    """an engine at a steady cruise: a low rumble with firing harmonics"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f0 * k * tt + k) / k for k in range(1, 6)) * (1 + 0.15 * np.sin(2 * np.pi * 7 * tt)) + 0.4 * lp(rng.standard_normal(n), 300)
    return norm(lp(x, 900))


def gallop(d):
    """horses at a charge: a three-beat hoof pattern, many horses, lowpassed thuds"""
    n = int(d * SR); x = np.zeros(n); k = np.arange(int(0.05 * SR)); hit = lp(rng.standard_normal(len(k)), 500) * np.exp(-k / (0.012 * SR))
    for h in range(9):
        per = 0.42 + 0.06 * rng.random(); ph = rng.random() * per
        for t0 in np.arange(ph, d, per):
            for off in (0.0, 0.09, 0.17):
                i = int((t0 + off + 0.01 * rng.random()) * SR)
                if i + len(hit) < n: x[i:i + len(hit)] += hit * (0.5 + 0.5 * rng.random())
    return norm(x)


def rustle(d=0.45):
    n = int(d * SR); x = bp(rng.standard_normal(n), 1500, 9000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * np.arange(n) / SR)))
    return norm(x * env(n, 0.02, 0.15))


def hush(d):
    n = int(d * SR); return norm(lp(rng.standard_normal(n), 140))


# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None, rate=1.0):
    src_ = S(name, rate) if isinstance(name, str) else name; need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.25, fin=0.15, name='amb')


L = TL['lines']; ls = lambda i: L[i]['start']; le = lambda i: L[i]['end']
t_under, t_batt, t_sky, t_moon, t_home = T['we'] - 0.04, T['l5'] - 0.04, T['l11'] - 0.15, T['l12'] - 0.04, T['l16'] - 0.04
amb('town', 0, T['splash'] + 0.3, -28); amb('birds', 0, T['splash'] + 0.3, -30); amb('lap', 0, t_under, -27)
put(A, 0, hum(T['splash']), -29, dur=None, fade=0.2, name='engine')
amb('lap', t_under, t_batt, -30, cut=500, rate=0.6); put(A, t_under, hush(t_batt - t_under), -31, dur=None, fade=0.3, fin=0.2, name='lake bed')
amb('bubbles', t_under, t_batt, -33, cut=2500)
amb('crowd', t_batt, t_sky, -30); amb('wind', t_batt, t_sky, -36)
put(A, t_batt, gallop(T['ring0'] - t_batt + 0.5), -26, dur=None, fade=0.6, name='gallop')
put(A, t_batt, hum(T['cup'] - t_batt), -30, dur=None, fade=0.3, name='engine')
amb('wind', t_sky, t_moon, -23, cut=3000)
put(A, t_moon, hush(t_home - t_moon), -34, dur=None, fade=0.4, fin=0.3, name='space hush')
amb('birds', t_home, DUR, -29); amb('town', t_home, DUR, -30)

# ------------------------------------------------------------------ effects (each under 1.5 s)
for i, ln in enumerate(L):                                                  # the chime before each calm instruction
    if i in (0, 3, 8, 12, 14, 16): put(W, max(0.0, ln['start'] - 0.2), chime(), -21, 0.1, dur=None, name='chime')
def ticks(a, b, g=-27):
    for k, t0 in enumerate(np.arange(a, b, 1 / 3)): put(W, t0, tick(k % 2 == 0), g, 0.15, dur=None, name='tick')
ticks(T['l0'] + 1.25, T['swerve'] + 0.4, -22)                               # the dash: Gary indicates RIGHT
ticks(T['l7'] - 0.1, T['l8'], -25)                                          # he does indicate, after the shout
put(W, T['swerve'] - 0.05, S('screech'), -18, -0.2, crack=True, dur=1.2, fade=0.4, name='swerve')
put(W, T['swerve'], S('rev'), -21, 0, crack=True, dur=1.1, fade=0.4, name='rev')
put(W, T['fence'], S('wood'), -11, 0.1, crack=True, dur=0.9, fade=0.3, name='fence')
put(W, T['fence'] + 0.02, S('debris', 1.2), -17, 0.1, crack=True, dur=1.0, fade=0.4, name='boards')
put(W, T['splash'], S('splash'), -9, 0, crack=True, dur=1.45, fade=0.5, name='splash')
put(W, t_under + 0.05, S('bubbles'), -18, 0, crack=True, dur=1.4, fade=0.5, name='sinking bubbles')
put(W, T['married'] + 0.05, rustle(), -21, -0.3, dur=None, name='newspaper')
put(W, T['burst'] - 0.08, S('splash', 1.15), -13, 0, crack=True, dur=1.2, fade=0.4, name='out of the river')
put(W, T['burst'], S('rev'), -17, 0, crack=True, dur=1.3, fade=0.4, name='rev')
put(W, T['why'] - 0.02, S('swish', 0.8), -19, 0.2, dur=0.5, fade=0.2, name='whip pan')
for k in range(6):                                                          # the charge: blades and shields near the car
    put(W, T['why'] + 0.5 + k * 0.48, S('clang1' if k % 2 else 'clang2', 1.0 + 0.05 * k), -23, 0.5 * (k % 2 * 2 - 1), crack=True, dur=0.6, fade=0.2, name='clang')
put(W, T['why'] + 0.3, S('shout1'), -24, -0.4, crack=True, dur=1.2, fade=0.4, name='knight yell')
put(W, T['l7'] + 0.6, S('shout2'), -25, 0.4, crack=True, dur=1.2, fade=0.4, name='knight yell')
for k, tt in enumerate([T['why'] + 0.9, T['why'] + 1.4, T['l7'] - 0.1]):    # arrows into the roof
    put(W, tt - 0.25, S('whoosh2', 1.4), -24, 0.3, crack=True, dur=0.3, fade=0.1, name='arrow')
    put(W, tt, S('wood', 1.6), -17, 0.1, crack=True, dur=0.4, fade=0.15, name='thunk')
put(W, T['l7'] + 0.2, S('glass'), -14, 0, crack=True, dur=1.0, fade=0.4, name='lance through the windows')
put(W, T['l7'] + 0.22, S('crash', 1.2), -20, 0, crack=True, dur=0.8, fade=0.3, name='lance hit')
put(W, T['cup'], S('wood', 0.8), -15, 0, crack=True, dur=0.8, fade=0.3, name='into the cup')
put(W, T['cup'] + 0.05, S('creakw', 0.9), -20, 0, dur=1.2, fade=0.5, name='arm creak')
put(W, T['fire'] - 0.01, S('wood', 0.6), -8, 0, crack=True, dur=0.8, fade=0.3, name='CATAPULT')
put(W, T['fire'], S('deep', 1.1), -11, 0, crack=True, dur=1.2, fade=0.5, name='catapult thump')
put(W, T['fire'] + 0.1, S('whrise', 0.9), -14, 0, crack=True, dur=1.4, fade=0.5, name='launched')
put(W, t_sky + 0.05, S('whoosh1', 0.8), -19, 0, crack=True, dur=1.0, fade=0.4, name='through the clouds')
put(W, T['touch'], lp(S('thud', 0.8), 900), -11, 0, crack=True, dur=1.0, fade=0.5, name='moon landing')
put(W, T['touch'] + 0.02, lp(S('debris', 0.6), 1200), -21, 0, crack=True, dur=1.4, fade=0.6, name='moon dust')
put(W, T['uturn'] - 0.6, lp(S('screech', 0.7), 1500), -27, 0, crack=True, dur=1.2, fade=0.5, name='u-turn')
put(W, le(15) + 0.03, horn(0.6), -12, 0, dur=None, name='HORN')                  # the plain horn, right after HONK
put(W, le(15) + 0.4, S('poof', 0.7), -24, 0, dur=0.8, fade=0.3, name='cow drifts')
put(W, t_home, S('fire', 0.9), -15, 0, dur=1.45, fade=0.5, name='re-entry flames')
put(W, t_home + 0.1, S('thunder', 1.3), -19, 0, crack=True, dur=1.4, fade=0.6, name='re-entry roar')
put(W, T['drop'] - 0.4, S('whoosh1', 1.0), -16, 0, crack=True, dur=0.5, fade=0.2, name='drop')
put(W, T['drop'], S('crash', 0.9), -12, 0, crack=True, dur=1.0, fade=0.4, name='onto the drive')
put(W, T['drop'] + 0.02, S('deep', 1.3), -14, 0, crack=True, dur=0.9, fade=0.4, name='thud')
put(W, T['fW'] - 0.15, S('creakd', 1.3), -18, -0.2, crack=True, dur=1.0, fade=0.3, name='the door opens itself')
put(W, T['tip'] + 0.45, S('thud'), -12, -0.2, crack=True, dur=0.9, fade=0.3, name='Gary on the drive')

# ------------------------------------------------------------------ narration (dry)
def vrms(a):                                                               # dB of the voiced part (20 ms frames over 15% of the max)
    m = a.mean(1); hop = int(0.02 * SR); fr = m[:len(m) // hop * hop].reshape(-1, hop); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    return 20 * np.log10(np.sqrt((r[r > r.max() * 0.15] ** 2).mean()) + 1e-9)
for ln in L:                                                                # the calm lines lifted part-way toward the shouts (+0..4 dB)
    a = load(ln['file'].replace('\\', '/')); g = float(np.clip((-16 - vrms(a)) * 0.5, 0, 4))
    put(V, ln['start'], a, g, 0, dur=None, fade=0.03)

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
