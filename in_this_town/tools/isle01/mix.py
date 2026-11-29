#!/usr/bin/env python3
"""isle01 (ISLE-001 "Today Is My First Day on This Island"): the sound design and the mix on the output timeline, from the
director's events (build/isle01/events.json, written by any render.js run) and the voices (build/isle01/voice).

World sound: ProSoundEffects from Roblox's library (tools/isle01/fetch.py -> build/isle01/sfx) and synthesised pieces (the
ticket's paper flip, the wave's rising roar, the ink burst's scratch hit and film-burn hum, the mayor's low "hm-hm" chuckle in the dark (the raccoon, 2026-11-28; it was an owl's hoo).
Music: Lyria 3 cues (crash-sandbox assets/music/isle01/: day_bed, night_bed, swim_cue, tent_cue): the too-cheerful day tune
on the beach and plaza; the swim cue warping into the wave's swell, cut on the rock; a detuned music box in the tent; heard muffled through the canvas while Dot talks at the flap; the night bed on
the hill. Silence (just the hum) between the hit and the wake. No laugh track, no meme sounds.

    python tools/isle01/fetch.py; python tools/isle01/mix.py      -> build/isle01/mix.wav (48 kHz stereo float, pre-loudness)
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
D = 'build/isle01'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(901)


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


def chuckle(f0=105):
    """a low, closed-mouth 'hm-hm': two short voiced pulses with a nasal formant, the second a touch lower and longer"""
    out = []
    for f, d, gap in ((f0, 0.16, 0.09), (f0 * 0.93, 0.24, 0.0)):
        n = int(d * SR); tt = np.arange(n) / SR
        ph = 2 * np.pi * np.cumsum(f * (1 - 0.06 * tt / d)) / SR
        x = sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 14))          # a buzzy glottal source
        x = bp(x, 180, 420) * 1.6 + lp(x, 300) * 0.8 + 0.04 * bp(rng.standard_normal(n), 300, 2500)   # a nasal 'mm'
        x *= np.minimum(1, tt / 0.02) * np.exp(-tt / (d * 0.55))
        out += [x, np.zeros(int(gap * SR))]
    return st(np.concatenate(out))


def hoo(f0=360):
    """an owl's 'hoo... hoo': a breathy low whistle, the second lower"""
    out = []
    for f, d, gap in ((f0, 0.42, 0.25), (f0 * 0.86, 0.6, 0.0)):
        n = int(d * SR); tt = np.arange(n) / SR
        fr = f * (1 + 0.04 * np.sin(np.pi * tt / d)) * (1 + 0.006 * np.sin(2 * np.pi * 6 * tt))
        x = np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(fr) / SR)
        x += 0.12 * bp(rng.standard_normal(n), f * 0.8, f * 3)
        x *= np.minimum(1, tt / 0.07) * np.minimum(1, (d - tt) / 0.18)
        out += [lp(x, 1400), np.zeros(int(gap * SR))]
    return st(np.concatenate(out))


# ------------------------------------------------------------------------------------------- the world
T_end = DUR
# the beach (gold): shore, gulls, small waves
bed(W, 'harbor', 0.0, E['s5'] + 0.4, -14, fi=0.05, fo=0.4)
bed(W, 'sealap', 0.0, E['s5'] + 0.4, -18, fi=0.05, fo=0.4)
put(W, E['flip'] + 0.2, paper_flip(), -18, 0.1, fade=0.02)
# the PA horn on its palm, then the plaza: birds, the town, the hammers
bed(W, 'harbor', E['s5'], E['s6'] + 0.3, -22, fi=0.2, fo=0.3)
bed(W, 'birds', E['s6'], E['s9'] + 0.3, -20, fi=0.3, fo=0.5)
bed(W, 'town', E['s6'], E['s9'] + 0.3, -24, fi=0.3, fo=0.5)
knock = S('knock'); k0 = onset(knock); one = knock[k0:k0 + int(0.12 * SR)]
for i, ph in enumerate((0.0, 0.37)):   # the ostriches' hammers: 9 rad/s strokes, silent while everyone looks up at "mayor"
    t = E['s6'] + 0.2
    while t < E['s9']:
        if not (E['mayor'] - 0.1 < t < E['mayor'] + 1.6):
            put(W, t + ph * 0.1, one, -21 - 3 * i, -0.4 + 0.8 * i, fade=0.03, filt=lambda x: lp(x, 2500))
        t += 2 * np.pi / 9
# walking into the surf, swimming (the strokes)
bed(W, 'harbor', E['s9'], E['s11'], -16, fi=0.3, fo=0.4)
bed(W, 'sealap', E['s9'], E['s11'] + 0.5, -16, fi=0.3, fo=0.6)
for j in range(5):
    put(W, E['s9'] + 0.4 + j * 0.3, S('splash'), -30, 0.0, crack=True, dur=0.2, fade=0.12, filt=lambda x: lp(x, 2500))
t = E['s10'] + 0.3
while t < E['s11'] - 0.2:
    put(W, t, S('splash'), -27, rng.uniform(-0.2, 0.2), crack=True, dur=0.35, fade=0.2, filt=lambda x: hp(lp(x, 4000), 300))
    t += 2 * np.pi / 5.2 / 2
# the wave: a roar swelling from the cut, the break, the throw, the rock
put(W, E['s11'] - 0.3, roar(E['hit'] - E['s11'] + 0.3), -9, 0.0, fade=0.05)
put(W, E['lift'], S('wind'), -16, 0.0, dur=E['hit'] - E['lift'], fade=0.05, fin=0.2)
put(W, E['lift'] + 0.15, S('splash'), -8, 0.0, crack=True, fade=0.6, dur=1.0)
put(W, E['lift'] + 0.1, S('boomd'), -10, 0.0, crack=True, fade=0.4, dur=1.0)
put(W, E['hit'], S('thud'), -4, -0.1, crack=True, dur=0.6, fade=0.25)
put(W, E['hit'], S('boomd'), -8, 0.0, crack=True, dur=0.9, fade=0.4, filt=lambda x: lp(x, 500))
# the ink burst: the scratch hit, then the burn's hum into black
put(W, E['ink'], scratch_hit(), -6, 0.0, fade=0.1)
put(W, E['ink'] + 0.1, burn_hum(E['wake'] - E['ink'] - 0.1), -20, 0.0, fade=0.3)
# the tent (sepia): room tone, the cot creaking as he jolts upright, the beach far off
bed(W, 'room', E['wake'], E['s17'] + 0.2, -20, fi=0.05, fo=0.4)
bed(W, 'harbor', E['wake'], E['s17'] + 0.2, -30, fi=0.6, fo=0.4, filt=lambda x: lp(x, 700))
put(W, E['wake'] + 0.05, S('creak'), -22, 0.2, src=0.2, dur=0.7, fade=0.3, fin=0.02)
# the night hill: crickets, the forest, the sea below, his steps up the path
bed(W, 'crickets', E['s17'], T_end, -20, fi=0.6, fo=1.2)
bed(W, 'forest', E['s17'], T_end, -22, fi=0.6, fo=1.2)
bed(W, 'sealap', E['s17'], T_end, -28, fi=0.8, fo=1.2, filt=lambda x: lp(x, 900))
t = E['s17'] + 0.3
for j in range(8):
    put(W, t, S('step'), -22 - (j % 2) * 2, -0.15 + 0.3 * (j % 2), crack=True, fade=0.05)
    t += 0.42
# the mayor in the trees: a low chuckle, half wind; grave 42's open pit
put(W, E['s20'] + 0.6, chuckle(), -16, 0.35, fade=0.1, filt=lambda x: lp(x, 1800))
put(W, E['s21'] + 1.3, chuckle(98), -23, 0.5, fade=0.1, filt=lambda x: lp(x, 900))

# ------------------------------------------------------------------------------------------- voices (dry, forward)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 7 if ln['role'] == 'mayor' else 0, 0, fade=0.03)   # the PA clips are band-limited: up 7 dB

# ------------------------------------------------------------------------------------------- music
day = load(f'{CS}/assets/music/isle01/day_bed.mp3')
night = load(f'{CS}/assets/music/isle01/night_bed.mp3')
swim = load(f'{CS}/assets/music/isle01/swim_cue.mp3')     # the island tune going wrong into the wave's swell (Lyria 3, 11-28)
tent = load(f'{CS}/assets/music/isle01/tent_cue.mp3')     # a detuned music-box lullaby: the wake in the tent (Lyria 3, 11-28)


def seg(m, t0, t1, fi, fo, g=0.0, src=None, filt=None):
    s = int((t0 if src is None else src) * SR)
    a = m[s:s + int((t1 - t0) * SR)].copy()
    if filt is not None:
        a = filt(a)
    put(M, t0, a * env(len(a), fi, fo), g, fade=0)


# (the user, 2026-11-28: "add the appropriate background music for the scenes": a cue for every scene, the beds louder)
seg(day, 0.0, E['s9'] + 0.6, 0.02, 0.9, src=11.0)                              # the day tune from its full band: beach, plaza
SW = E['hit'] - (E['s9'] - 0.3)                                                # the swim: the tune warps into the swell, cut on the rock
seg(swim, E['s9'] - 0.3, E['hit'] + 0.04, 0.9, 0.04, 1.0, src=24.85 - SW)
seg(tent, E['wake'] + 0.25, E['s16'] + 0.4, 1.2, 0.9, 0.0, src=0.0)            # the tent: the music box as he wakes
seg(day, E['s16'] - 0.2, E['s17'] + 0.1, 0.6, 0.5, -6, src=E['s16'] + 20,      # heard through the canvas while Dot talks at the flap
    filt=lambda x: lp(x, 600, 4))
seg(night, E['s17'], T_end, 1.0, 1.6, 0)                                        # the hill
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-8)))[:, None]
M *= db(-10.5)

OUT = W + V   # no music (the user, 2026-11-29: "actually, remove the background music"): world sound and voices only
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
