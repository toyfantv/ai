#!/usr/bin/env python3
"""isle02 (ISLE-002 "I've Built This Bridge Eleven Times"): the sound design and the mix on the output timeline, from the
director's events (build/isle02/events.json) and the voices (build/isle02/voice; the mayor / Brindle clips in voice_samples/isle02).

World sound only (the series rule, the user 2026-11-29: no background music, no laugh track): ProSoundEffects from Roblox's
library (tools/isle02/fetch.py -> build/isle02/sfx) and synthesised pieces: the stream under the bridge, his hammer, the
chalk, the tent flap, the falling curfew chime, the wreckers' crowbars and nail squeals, the planks splashing into the river,
the cart, the sledgehammer's whoosh, the ink burst's scratch hit and the film-burn hum into black, the cot, the pocket.

    python tools/isle02/fetch.py; PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isle02/mix.py   -> build/isle02/mix.wav
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
D = 'build/isle02'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(902)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(name, rate=1.0):
    if (name, rate) not in _c:
        _c[(name, rate)] = load(f'{D}/sfx/{name}.wav', rate)
    return _c[(name, rate)]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False):
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.copy()
    if filt is not None:
        seg = filt(seg)
    n = len(seg)
    if n == 0:
        return
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N or i < 0:
        return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def bed(bus, name, t0, t1, g, fi=0.6, fo=0.6, filt=None, src=0.0):
    """a loop of `name` from t0 to t1 (crossfaded repeats), faded in / out"""
    a = S(name)
    if filt is not None:
        a = filt(a)
    n = int((t1 - t0) * SR); out = np.zeros((n, 2)); i = 0; s = int(src * SR) % len(a); xf = int(0.5 * SR)
    while i < n:
        seg = a[s:].copy(); s = 0
        if i > 0:
            k = min(xf, len(seg)); seg[:k] *= np.linspace(0, 1, k)[:, None]
        m = min(len(seg), n - i); out[i:i + m] += seg[:m]
        if i + m >= n:
            break
        seg_end = i + m
        out[seg_end - xf:seg_end] *= np.linspace(1, 0, xf)[:, None]   # the tail crossfades into the next repeat
        i = seg_end - xf
    out *= env(n, fi, fo)
    put(bus, t0, out, g, fade=0)


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def st(x): return np.stack([x, x], 1) / (np.abs(x).max() + 1e-9)


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------------------------------- synthesised pieces
def paper_flip(d=0.35):
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 1200, 7000) * np.sin(np.pi * tt / d) ** 2 * (1 + 0.5 * np.sin(2 * np.pi * 26 * tt))
    snap = bp(rng.standard_normal(n), 2000, 8000) * np.exp(-np.maximum(0, tt - d * 0.7) / 0.01) * (tt > d * 0.7)
    return st(x + 1.5 * snap)


def roar(d):
    """the wave rising: low rumble and hiss swelling to the break"""
    n = int(d * SR); tt = np.arange(n) / SR; k = (tt / d) ** 1.6
    lo = lp(rng.standard_normal(n), 180, 4) * 3.0; hi = bp(rng.standard_normal(n), 600, 5000) * 0.6
    x = (lo * (0.3 + 0.7 * k) + hi * k) * k
    return np.stack([x, np.roll(x, 300)], 1) / (np.abs(x).max() + 1e-9)


def scratch_hit(d=0.5):
    """the ink burst: a dry pen-scratch crack over a sub thump"""
    n = int(d * SR); tt = np.arange(n) / SR
    th = np.sin(2 * np.pi * (60 * np.exp(-tt / 0.15) + 38) * tt) * np.exp(-tt / 0.12)
    sc = np.zeros(n)
    for j in range(14):
        i = int(rng.uniform(0, 0.25) * SR); m = int(rng.uniform(0.01, 0.04) * SR)
        if i + m < n:
            sc[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (0.008 * SR)) * rng.uniform(0.4, 1)
    sc = bp(sc, 1500, 9000)
    return st(1.2 * th + 0.8 * sc)


def burn_hum(d):
    """the film burn: a projector-ish hum and crackle that dies away"""
    n = int(d * SR); tt = np.arange(n) / SR
    hum = (np.sin(2 * np.pi * 50 * tt) + 0.4 * np.sin(2 * np.pi * 100 * tt)) * 0.25
    cr = np.zeros(n); idx = rng.integers(0, n, int(d * 40)); cr[idx] = rng.uniform(-1, 1, len(idx))
    cr = bp(np.convolve(cr, np.exp(-np.arange(200) / 30.0), 'same'), 800, 6000) * 2
    x = (hum + cr) * np.exp(-tt / (d * 0.5))
    return st(x)



def brook(d):
    """the stream: band-limited burble with little bubble chirps"""
    n = int(d * SR); x = bp(rng.standard_normal((n, 2)), 250, 2600) * 0.5
    am = lp(np.abs(rng.standard_normal(n)), 6) ; am = 0.6 + 0.8 * am / (am.max() + 1e-9)
    x *= am[:, None]
    for _ in range(int(d * 9)):
        i = int(rng.uniform(0, d - 0.1) * SR); m = int(rng.uniform(0.02, 0.06) * SR); tt = np.arange(m) / SR
        f = rng.uniform(500, 1400); c = np.sin(2 * np.pi * (f + f * 0.8 * tt / tt[-1]) * tt) * np.exp(-tt / 0.012) * rng.uniform(0.3, 0.9)
        x[i:i + m, int(rng.integers(0, 2))] += c
    return x / (np.abs(x).max() + 1e-9)


def squeal(d=0.45, f0=2200):
    """a nail drawn out of wood: a rising metal squeal with grain"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = f0 * (1 + 0.5 * tt / d) * (1 + 0.02 * np.sin(2 * np.pi * 37 * tt))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 23 * tt)))
    x += 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= np.minimum(1, tt / 0.03) * np.minimum(1, (d - tt) / 0.08)
    return st(x)


def chalk(d=0.5):
    """chalk on a post: two short dry strokes"""
    n = int(d * SR); tt = np.arange(n) / SR; x = bp(rng.standard_normal(n), 2500, 9000)
    e = ((tt > 0.02) & (tt < 0.2)) * np.sin(np.pi * (tt - 0.02) / 0.18) + ((tt > 0.27) & (tt < 0.45)) * np.sin(np.pi * (tt - 0.27) / 0.18)
    return st(x * e * (1 + 0.6 * np.sin(2 * np.pi * 60 * tt)))


def swish(d=0.35, lo=300, hi=2500):
    """cloth: the tent flap, the pocket"""
    n = int(d * SR); tt = np.arange(n) / SR
    return st(bp(rng.standard_normal(n), lo, hi) * np.sin(np.pi * tt / d) ** 2)


def whoosh(d=0.5):
    """the sledgehammer's arc"""
    n = int(d * SR); tt = np.arange(n) / SR; k = tt / d
    x = bp(rng.standard_normal(n), 200, 1800) * (k ** 2) * np.exp(-np.maximum(0, k - 0.8) * 20)
    return st(x)


def rustle(d=0.25):
    """a handful of weeds pulled"""
    n = int(d * SR); tt = np.arange(n) / SR
    return st(bp(rng.standard_normal(n), 900, 6000) * np.exp(-tt / 0.07) * (1 + np.sin(2 * np.pi * 40 * tt)))


# ------------------------------------------------------------------------------------------- the world
T_end = DUR
BRK = brook(DUR + 1)
def brook_bed(t0, t1, g, fi=0.4, fo=0.6, filt=None):
    a = BRK[int(t0 * SR):int(t1 * SR)].copy()
    if filt is not None:
        a = filt(a)
    put(W, t0, a * env(len(a), fi, fo), g, fade=0)

# day one (gold): the stream under the bridge, birds, the sea far off
brook_bed(0.0, E['s8'] + 0.5, -21, fi=0.03)
bed(W, 'birds', 0.0, E['s8'] + 0.4, -22, fi=0.03, fo=0.8)
bed(W, 'sealap', 0.0, E['s8'] + 0.6, -30, fi=0.03, fo=0.6, filt=lambda x: lp(x, 900))
knock = S('knock'); k0 = onset(knock); one = knock[k0:k0 + int(0.12 * SR)]
t = 0.25                                   # S1: he hammers the last plank
while t < E['s2'] - 0.25:
    put(W, t, one, -12, -0.1, fade=0.03, filt=lambda x: lp(x, 3000)); t += 0.62
for j in range(5):                          # S2: walking in on the grass
    put(W, E['s2'] + 0.1 + j * 0.3, S('step'), -22 - (j % 2) * 2, 0.0, crack=True, fade=0.05)
t = E['s3'] + 0.2                           # S3/S4: Brindle's weeds
while t < E['s5'] - 0.2:
    put(W, t, rustle(), -20, 0.25, fade=0.03); t += 1 / 1.6
t = E['s6'] + 0.15                          # S6: building it again: the hammer and the planks laid down
while t < E['s6b'] - 0.1:
    put(W, t, one, -13, 0.1, fade=0.03, filt=lambda x: lp(x, 2600)); t += 0.38
put(W, E['s6'] + 0.4, S('knock'), -16, 0.0, crack=True, dur=0.3, fade=0.1, filt=lambda x: lp(x, 900))
put(W, E['s6b'] + 0.05, chalk(), -14, 0.15, fade=0.03)
put(W, E['s7'] + 0.1, swish(0.25, 1200, 6000), -26, 0.0)      # the board's paper in the breeze
# dusk: the stream softer, the first crickets, Dot's flap; the falling curfew chime
brook_bed(E['s8'], E['s9'] + 0.3, -24, fi=0.4)
bed(W, 'crickets', E['s8'] + 0.4, E['s9'] + 0.4, -28, fi=1.0, fo=0.3)
put(W, E['flap'], swish(0.4), -17, 0.2, fade=0.05)
put(W, E['s9'] - 0.15, load('voice_samples/isle02/chime_down.wav'), -15, -0.2, fade=0.2)
# the night: crickets, the forest, the stream, the sea
bed(W, 'crickets', E['s9'], E['wake'] - 0.1, -21, fi=0.3, fo=0.3)
bed(W, 'forest', E['s9'], E['wake'] - 0.1, -24, fi=0.3, fo=0.3)
brook_bed(E['s9'], E['ink'], -24, fi=0.3, fo=0.05)
put(W, E['s9'] + 0.3, swish(0.5, 300, 3000), -22, -0.1, fade=0.05)          # into the bush
# the wreckers: a slow shuffle out of the tents
t = E['s11'] - 0.1
while t < E['s13'] - 0.2:
    put(W, t, S('step'), -27 - rng.uniform(0, 4), rng.uniform(-0.5, 0.5), crack=True, fade=0.05, filt=lambda x: lp(x, 2500)); t += rng.uniform(0.16, 0.3)
# taking it apart: crowbars, squealing nails, planks thrown down, splashes into the river
t = E['s13'] + 0.1
while t < E['s15'] - 0.1:
    if not (E['s13b'] - 0.05 < t < E['s14']):
        put(W, t, S('creak'), -22, rng.uniform(-0.5, 0.5), src=0.2, dur=0.35, fade=0.15, fin=0.02)
        put(W, t + 0.18, squeal(0.3, rng.uniform(1800, 2600)), -27, rng.uniform(-0.5, 0.5), fade=0.05)
        put(W, t + 0.55, one, -18, rng.uniform(-0.4, 0.4), fade=0.03, filt=lambda x: lp(x, 1200))
    t += rng.uniform(0.55, 0.8)
put(W, E['s13b'] + 0.25, S('creak'), -13, 0.0, src=0.2, dur=0.5, fade=0.2, fin=0.02)    # the insert: crowbar, the nail bending out
put(W, E['s13b'] + 0.35, squeal(0.55, 2100), -12, 0.0, fade=0.05)
for tt in (E['s13'] + 0.5, E['s13'] + 1.0, E['s14'] + 0.35):
    put(W, tt, S('splash'), -12, 0.1, crack=True, dur=0.7, fade=0.35)
# the hill: the cart's wheel, carriers' steps
t = E['s15']
while t < E['s16']:
    put(W, t, S('creak'), -24, 0.2, src=0.25, dur=0.25, fade=0.1, fin=0.02); t += 0.7
for j in range(6):
    put(W, E['s15'] + 0.2 + j * 0.33, S('step'), -25, -0.2, crack=True, fade=0.05)
# out of the bush, the grab, the swing, the hit
put(W, E['step'] - 0.1, swish(0.45, 300, 3000), -20, 0.0)
for j in range(3):
    put(W, E['step'] + 0.1 + j * 0.2, S('step'), -20, 0.0, crack=True, fade=0.05)
put(W, E['grab'], one, -13, 0.1, fade=0.03, filt=lambda x: lp(x, 1500))
put(W, E['hit'] - 0.42, whoosh(0.45), -9, -0.2, fade=0.02)
put(W, E['hit'] - 0.4, S('wind'), -22, 0.0, dur=0.42, fade=0.05, fin=0.2)
put(W, E['hit'], S('thud'), -3, 0.0, crack=True, dur=0.6, fade=0.25)
put(W, E['hit'], S('boomd'), -7, 0.0, crack=True, dur=0.9, fade=0.4, filt=lambda x: lp(x, 500))
# the ink burst: the scratch hit, the burn's hum into black (silence under it but the hum)
put(W, E['ink'], scratch_hit(), -6, 0.0, fade=0.1)
put(W, E['ink'] + 0.1, burn_hum(E['wake'] - E['ink'] - 0.1), -20, 0.0, fade=0.3)
# the tent (sepia), the white emoji insert: room tone, the cot, the stream far off
bed(W, 'room', E['wake'], E['s22'] + 0.2, -20, fi=0.05, fo=0.4)
brook_bed(E['wake'], E['s22'] + 0.2, -32, fi=0.6, fo=0.4, filt=lambda x: lp(x, 700))
put(W, E['wake'] + 0.05, S('creak'), -20, 0.2, src=0.2, dur=0.7, fade=0.3, fin=0.02)
# the next morning: the stream, birds; the palms, the pocket, the nail
brook_bed(E['s22'], T_end, -21, fi=0.4, fo=1.0)
bed(W, 'birds', E['s22'], T_end, -23, fi=0.5, fo=1.0)
put(W, E['s24'] + 0.2, swish(0.5, 400, 4000), -16, 0.0)
put(W, E['s25'] + 0.3, squeal(0.12, 3800), -30, 0.0, fade=0.03)          # the nail's tiny glint of a sound

# ------------------------------------------------------------------------------------------- voices (dry, forward)
for ln in TL['lines']:
    f = ln['file'].replace('\\', '/')
    g = {4: 7, 17: 7, 9: 3}.get(ln['i'], 0)   # the mayor's PA clips (day tape, the cut) are band-limited; the night one is near clean
    put(V, ln['start'], load(f), g, 0, fade=0.03)

OUT = W + V   # no music: world sound and voices only (the series rule)
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
