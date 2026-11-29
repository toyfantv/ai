#!/usr/bin/env python3
"""ep768 (UNH-009 "Your Crush Doesn't Know You're His Hedge"): the sound design and the mix on the output timeline, from the
director's events (build/ep768/events.json) and the narration (build/ep768/timeline.json).

World sound: ProSoundEffects clips from Roblox's licensed library, reused from the sibling episodes' caches (build/ep76x/sfx
-> build/ep768/sfx) and crash-sandbox assets/sfx/fight001, plus synthesised pieces: the shears' snips, the hose, the leaf
rustles, the camera shutter, the typewriter, the paper tear, the lamp's electric hum and its click, and the villagers'
wordless blips (no words). No meme sounds, no canned laughter, no voices but the narrator's.

Music (procedural, original): a sneaky plucked "detective" bed in D minor (pizzicato bass, plucked melody, ukulele strums,
104 bpm). It stops dead for the hedge's stare, comes back marching for the union, stops for the climax (silence, one leaf,
the whomp), returns small and sad for the eviction, stops for the reveal (only the lamp's hum), plays the lamp-post section,
and gives way at dusk to one held electric-piano chord.

    PYTHONPATH='C:\\tools\\Manim\\Lib\\site-packages' python tools/ep768/mix.py   -> build/ep768/mix.wav
"""
import json
import pathlib

import numpy as np
import soundfile as sf
import subprocess
from scipy.signal import butter, sosfilt

SR = 48000
FIGHT = 'D:/Claude/crash-sandbox/assets/sfx/fight001'
D = pathlib.Path('build/ep768'); C = D / 'sfx'
E = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(768)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(k, rate=1.0):
    if (k, rate) not in _c:
        p = pathlib.Path(f'{FIGHT}/{k}.ogg') if isinstance(k, int) else C / f'{k}.wav'
        _c[(k, rate)] = load(p, rate) if p.exists() else None
        if _c[(k, rate)] is None:
            print('missing', k)
    return _c[(k, rate)]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False):
    if a is None:
        return
    a = st(a)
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
    if i < 0:
        seg = seg[-i:]; n = len(seg); i = 0
    if i >= N:
        return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def smooth_noise(n, rate):
    k = max(2, int(n / SR * rate) + 2)
    pts = rng.random(k)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), pts)


# ------------------------------------------------------------------------------------------- synthesised pieces
def snip():
    """garden shears closing: two metal ticks and a short scrape of blade on blade"""
    n = int(0.12 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 3900 * tt) + 0.6 * np.sin(2 * np.pi * 6100 * tt)) * np.exp(-tt / 0.012) * 0.6
    sc = bp(rng.standard_normal(n), 3000, 9000) * np.exp(-tt / 0.03) * np.minimum(1, tt / 0.01) * 0.5
    x += sc
    j = int(0.045 * SR); x[j:] += (np.sin(2 * np.pi * 4700 * tt[:n - j]) * np.exp(-tt[:n - j] / 0.008)) * 0.8
    return st(x / np.abs(x).max())


def snips(d, rate=6.0):
    out = np.zeros((int(d * SR) + SR // 4, 2)); t = 0.0; k = 0
    while t < d:
        s = snip() * (0.7 + 0.3 * ((k * 37) % 7) / 7); i = int(t * SR); out[i:i + len(s)] += s
        t += 1.0 / rate; k += 1
    return out


def leaves(d, lo=1500, hi=9000, rate=14):
    """leaves rustling: band noise with a fast uneven flutter"""
    x = noise(d, lo, hi)
    a = smooth_noise(len(x), rate) ** 2.2
    return x * a[:, None] * env(len(x), 0.05, 0.2)


def hose_spray(d):
    x = noise(d, 1800, 11000) * (0.75 + 0.25 * smooth_noise(int(d * SR), 6))[:, None]
    return x * env(len(x), 0.15, 0.3)


def shutter():
    n = int(0.09 * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for t0, f in ((0.0, 2600), (0.05, 2100)):
        j = int(t0 * SR); m = n - j
        x[j:] += (rng.standard_normal(m) * 0.6 + np.sin(2 * np.pi * f * tt[:m])) * np.exp(-tt[:m] / 0.006)
    return st(hp(x, 900) / np.abs(x).max())


def keys(d, rate=11.0):
    """a typewriter: key strikes, uneven"""
    out = np.zeros(int(d * SR) + 3000); t = 0.0
    while t < d:
        m = 1600; tt = np.arange(m) / SR
        c = (rng.standard_normal(m) * 0.6 + np.sin(2 * np.pi * (1300 + 300 * rng.random()) * tt)) * np.exp(-tt / 0.005)
        c += np.sin(2 * np.pi * 180 * tt) * np.exp(-tt / 0.012) * 0.5
        i = int(t * SR); out[i:i + m] += c; t += (1.0 / rate) * (0.6 + 0.8 * rng.random())
    return st(out / np.abs(out).max())


def rip(d=0.4):
    n = int(d * SR); x = np.zeros(n); t = 0
    while t < n:
        w = int(SR * (0.004 + 0.006 * rng.random())); x[t:t + w] += rng.standard_normal(min(w, n - t)) * (0.4 + rng.random())
        t += int(SR * (0.003 + 0.006 * rng.random()))
    x = bp(x, 1200, 7500) * np.linspace(0.6, 1.0, n) * np.hanning(n * 2)[n:] ** 0.3
    return st(x / np.abs(x).max())


def hum(d, f=120.0):
    tt = np.arange(int(d * SR)) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * 2 * f * tt) + 0.25 * np.sign(np.sin(2 * np.pi * f * tt)) * 0.3
    x *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * tt)
    return st(lp(x, 900) / 1.6) * env(len(tt), 0.3, 0.4)


def stamp_thunk():
    n = int(0.25 * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 110 * tt) * np.exp(-tt / 0.04) + bp(rng.standard_normal(n), 300, 2500) * np.exp(-tt / 0.015) * 0.8
    return st(x / np.abs(x).max())


def blips(f0, syll, seed, spread=0.25, dur=(0.06, 0.10), gap=0.035, shape=0.5):
    """wordless villager babble: little pitched syllables with a glide on each"""
    r = np.random.default_rng(seed); out = []
    for k in range(syll):
        d = r.uniform(*dur); m = int(d * SR); tt = np.arange(m) / SR
        f = f0 * (1 + spread * (r.random() - 0.4)) * (1 + 0.18 * (r.random() - 0.5) * tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        tri = 2 / np.pi * np.arcsin(np.sin(ph))
        y = (shape * tri + (1 - shape) * np.sin(ph)) * np.sin(np.pi * tt / d) ** 0.6
        out.append(y); out.append(np.zeros(int(gap * r.uniform(0.6, 1.4) * SR)))
    x = np.concatenate(out)
    x = bp(x, 180, 4200) + 0.25 * x
    return st(x / np.abs(x).max())


VO = {'alpaca': (300, 0.4), 'gull': (520, 0.8), 'cat': (470, 0.5), 'hedgehog': (390, 0.45), 'ostrich': (430, 0.45)}


def babble(who, syll, seed, **k):
    f, sh = VO[who]
    return blips(f, syll, seed, shape=sh, **k)


# ------------------------------------------------------------------------------------------- the music
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)


def pluck(f, d=0.6, bright=1.0, body=1.0):
    """a plucked string (pizzicato / ukulele): harmonics, the higher ones dying faster"""
    n = int(d * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for k in range(1, 9):
        if f * k > 9000:
            break
        x += (bright ** (k - 1)) / k ** 1.1 * np.sin(2 * np.pi * f * k * tt + k) * np.exp(-tt * (3.0 + 2.2 * k) / body)
    x[:int(0.002 * SR)] += rng.standard_normal(int(0.002 * SR)) * 0.05
    return x * np.minimum(1, tt / 0.002)


def epiano(f, d=4.0, vel=1.0):
    n = int(d * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * tt) * np.exp(-tt / 2.6) + 0.35 * np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt / 1.2)
         + 0.12 * np.sin(2 * np.pi * f * 7.1 * tt) * np.exp(-tt / 0.05)) * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * tt))
    return x * vel * np.minimum(1, tt / 0.004)


BEAT = 60 / 104
# i - VI - iv - V in D minor: (bass root midi, chord midi notes, melody eighths: midi or None)
BARS = [
    (38, [62, 65, 69], [62, None, 65, 69, None, 68, 69, None]),
    (34, [58, 62, 65], [70, None, 69, 65, None, 62, None, 65]),
    (31, [55, 58, 62], [67, None, 70, 74, None, 72, 70, None]),
    (33, [57, 61, 64, 67], [69, 68, 69, None, 64, None, 61, None]),
]


def score(t0, t1, gain=0.0, march=False, sparse=False):
    """the bed from bar 0 at t0 until t1"""
    t = t0; b = 0
    while t < t1:
        root, chord, mel = BARS[b % 4]
        for beat in range(4):
            tb = t + beat * BEAT
            if tb >= t1:
                break
            # pizzicato bass: root on 1, fifth on 3 (walking on 2 and 4 when marching)
            if beat in (0, 2) or march:
                nn = root + (7 if beat == 2 else 0) + (12 if (march and beat in (1, 3)) else 0)
                put(M, tb, st(pluck(mtof(nn), 0.5, 0.55, 0.8)), gain - 1, -0.15, fade=0.03)
            # ukulele strum on the off-beats (not in the sparse section)
            if not sparse and beat in (1, 3):
                for k, nn in enumerate(chord):
                    put(M, tb + 0.012 * k, st(pluck(mtof(nn + 12), 0.35, 0.7, 0.6)), gain - 9, 0.35, fade=0.03)
            for h in (0, 1):
                nm = mel[beat * 2 + h]
                if nm is None or (sparse and h == 1):
                    continue
                put(M, tb + h * BEAT / 2, st(pluck(mtof(nm), 0.45, 0.8, 0.7)), gain - 3, 0.1, fade=0.03)
            if march and beat in (0, 1, 2, 3):   # a brushed tap on each beat
                put(M, tb, noise(0.06, 2500, 9000) * env(int(0.06 * SR), 0.002, 0.05), gain - 18, -0.3, fade=0.01)
        t += 4 * BEAT; b += 1


def cut(bus, t, fade=0.02):
    i = int(t * SR); k = int(fade * SR)
    if i >= N:
        return
    bus[i:i + k] *= np.linspace(1, 0, min(k, N - i))[:, None]
    bus[i + k:] = 0


# ------------------------------------------------------------------------------------------- the world
cuts = E['cuts']
ST = E['strokes']
# the morning: birds, a soft suburban air
put(W, 0.0, S('birds'), -27, 0.2, dur=E['l10'], fade=1.0, fin=0.05)
put(W, 0.0, noise(DUR, 150, 600) * 0.3, -40)
# frame 0: the shears snipping by her face (until he walks off)
put(W, 0.0, snips(E['l1'] + 0.55, 6.5), -15, -0.25, fade=0.05)
put(W, E['hedge1'] - 0.3, leaves(0.6), -22, 0.0)
# the walk along the hedge (steps), the wave, the cat's watering can, the cat's blip
for k in range(8):
    put(W, E['l1'] + 0.7 + k * 0.42, S('step'), -27, -0.3, crack=True, dur=0.2, fade=0.08)
put(W, E['l1'] + 0.2, hose_spray(E['l3'] - E['l1'] - 0.2), -38, -0.6, filt=lambda x: lp(x, 3500))
put(W, E['l2'] + 0.7, babble('cat', 3, 1), -18, -0.4)
# "budget": the hedge rustles
put(W, E['budget'] - 0.3, leaves(0.9, 1200, 8000, 18), -15, 0.0)

# the flashback: a soft whoosh in, the alpaca's pitch, the sign, the bell bag (a jingle), the stamp
put(W, E['l3'] - 0.25, S('swish'), -21, 0, crack=True, dur=0.6, fade=0.2, filt=lambda x: lp(x, 3000))
put(W, E['l3'] + 0.3, babble('alpaca', 4, 2), -17, -0.1)
put(W, E['apples1'] + 0.3, S('clothes'), -20, 0.1, dur=0.4, fade=0.15)
put(W, E['apples1'] + 0.35, S(9116546325), -22, 0.1, crack=True, dur=0.4, fade=0.15)
put(W, E['week'] + 0.18, stamp_thunk(), -11, 0)
put(W, E['week'] + 0.55, babble('alpaca', 2, 3), -19, -0.1)

# the hose: a squeak of the tap, the spray, the water on her; then the trim
put(W, E['l5'] + 0.05, S('latch'), -22, -0.2, crack=True)
put(W, E['l5'] + 0.2, hose_spray(E['l6'] - E['l5'] - 0.2), -17, -0.2)
put(W, E['l5'] + 0.3, S('splash', 1.3), -24, 0.1, dur=1.5, fade=0.6)
put(W, E['l6'] - 0.05, S('scrape', 1.8), -22, -0.2, dur=0.3, fade=0.1, filt=lambda x: hp(x, 1500))   # shears up: a metal glint
for k, a in enumerate(ST):
    put(W, a - 0.08, S('swish', 1.0 + 0.12 * k), -10, -0.3 + 0.3 * k, crack=True, dur=0.5, fade=0.15)
    put(W, a, snip(), -9, -0.3 + 0.3 * k)
    put(W, a + 0.02, leaves(0.8, 1500, 9000, 22), -14, -0.3 + 0.3 * k)
put(W, ST[2] + 0.45, S('sparkle'), -20, 0, dur=1.2, fade=0.5)     # she glows
# he goes in (steps, the door); the hedge wiggles with joy
for k in range(5):
    put(W, E['l7'] + 0.2 + k * 0.4, S('step'), -27, 0.2, crack=True, dur=0.2, fade=0.08)
put(W, E['l7'] + 2.3, S('latch'), -24, 0.3, crack=True)
put(W, E['feelings'] - 0.6, leaves(1.6, 1300, 8000, 20), -15, 0)

# the private eye: wings, a squawk blip, the hat, the camera; the shutter and photos falling
put(W, E['l8'] - 0.1, S('clothes', 1.3), -17, 0.2, dur=1.1, fade=0.3)
put(W, E['seagull1'], babble('gull', 3, 4, spread=0.4), -15, 0.2)
put(W, E['eye'] + 0.4, leaves(0.5), -21, 0)
for k in range(5):
    put(W, E['l9'] + k * 0.45, shutter(), -15, 0.15)
for k in range(10):
    put(W, E['l9'] + 0.4 + k * 0.12, S('crumple'), -30, rng.uniform(-0.4, 0.4), dur=0.12, fade=0.06)

# the office: a door, paper, the typewriter (keys and a ding at the end of the line)
put(W, E['l10'] + 0.15, S('scrape', 1.2), -22, 0, dur=0.8, fade=0.3)   # the typewriter slid across
put(W, E['l10'] + 0.4, babble('hedgehog', 3, 5), -19, -0.3)
put(W, E['horoscope'] - 0.15, keys(E['l11'] - E['horoscope'] - 0.25), -14, 0.1)
put(W, E['l11'] - 0.3, S('ding'), -18, 0.1, crack=True, dur=0.8, fade=0.4)
# the kitchen: the paper, a spoon on the bowl
put(W, E['l11'] + 0.05, S('crumple', 0.8), -21, 0, dur=0.6, fade=0.3)
put(W, E['l11'] + 1.6, S(9116546325, 1.4), -27, 0.2, crack=True, dur=0.2, fade=0.1)
put(W, E['sayhi'] + 0.1, S('crumple', 0.9), -19, 0, dur=0.6, fade=0.3)   # he lowers it
# the stare: silence but a clock
for k in range(3):
    put(W, E['l11e'] + 0.05 + k * 0.42, S('tick'), -17, 0.2, crack=True, dur=0.25, fade=0.08)

# the union: a rustling crowd of hedges marching (root-feet thumps), the ostrich's surprised blip
put(W, E['l12'] - 0.1, leaves(E['l13e'] - E['l12'] + 0.2, 900, 7000, 9), -15, -0.2, fade=0.3)
for k in range(int((E['l13'] - E['l12']) / 0.36)):
    put(W, E['l12'] + k * 0.36, S('step', 0.8), -21, -0.3 + 0.2 * (k % 4), crack=True, dur=0.25, fade=0.08, filt=lambda x: lp(x, 1500))
put(W, E['union'] + 0.6, babble('ostrich', 2, 6, spread=0.5), -17, 0.3)
put(W, E['l13'] + 0.5, leaves(0.5, 900, 5000), -18, 0)   # the hard hat's branch up

# THE CLIMAX (silent): the seal hums up, one leaf falling in silence, then WHOMP, the leaf gale, she lands
cl, ho, sp, la = E['climax'], E['hold'], E['spit'], E['land']
put(W, cl, S('riser'), -20, 0, dur=ho - cl, fade=0.15, fin=0.3)
put(W, cl, hum(ho - cl, 80.0), -24, 0)
put(W, ho + 0.15, leaves(0.6, 3000, 9000, 4), -32, 0.2)   # the one leaf: a whisper
put(W, sp, S('boomd'), -5, 0, crack=True, fade=0.6)
put(W, sp, S(9125484367), -9, 0, crack=True, dur=1.6, fade=0.8)
put(W, sp, S('poof'), -11, 0, crack=True, fade=0.4)
put(W, sp + 0.02, S('wind'), -12, 0.2, dur=2.4, fade=1.0, fin=0.05)
put(W, sp + 0.05, leaves(2.4, 700, 9000, 26), -10, 0.3, fade=1.0)
put(W, sp + 0.1, S('swish', 0.7), -14, -0.2, crack=True, dur=0.8, fade=0.3)
put(W, la, S('thud'), -9, -0.1, crack=True, fade=0.2)
put(W, la + 0.02, leaves(0.7, 900, 6000, 16), -16, -0.1)
put(W, la + 0.4, S(9118586292), -24, 0, dur=1.6, fade=0.8)   # leaves settling

# the eviction: the alpaca's blip, the lease torn, confetti
put(W, E['l14'] + 0.1, babble('alpaca', 2, 7), -19, 0.2)
put(W, E['l14'] + 0.3, rip(0.4), -11, 0.1)
put(W, E['l14'] + 0.75, S('crumple', 1.3), -24, 0, dur=0.8, fade=0.4)

# the reveal: the lamp's electric hum (only that); the blink
rv = E['reveal']
put(W, rv - 0.02, hum(E['l15'] + 2.2 - rv, 120.0), -23, 0.2)
put(W, rv + 1.0, S('pop', 1.4), -27, 0.2, crack=True)
# the seagull lands on the lamp with a second camera; a shutter
put(W, E['l16'] + 0.2, S('clothes', 1.3), -19, 0.3, dur=0.9, fade=0.3)
put(W, E['l16'] + 1.4, shutter(), -18, 0.3)
put(W, E['too'] + 0.3, babble('gull', 2, 8, spread=0.4), -18, 0.3)
# dusk: the lamp clicks on (a buzz), the invoices flutter down, two paper slaps
put(W, E['dusk'], noise(DUR - E['dusk'], 120, 500) * 0.4, -36, 0, fin=0.5)
put(W, E['click'], S('click'), -12, 0.1, crack=True)
put(W, E['click'] + 0.03, hum(DUR - E['click'], 120.0), -26, 0.1)
for a in (E['inv1'], E['inv2']):
    put(W, a - 0.45, leaves(0.45, 1500, 7000, 10), -22, 0.1)
    put(W, a, S('crumple', 1.5), -18, 0.1, dur=0.15, fade=0.06)

# ------------------------------------------------------------------------------------------- narration (dry, forward)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music
score(0.0, E['l11e'])
cut(M, E['l11e'] + 0.02, 0.015)                     # the stare: dead
score(E['l12'] - 0.05, E['l13e'] + 0.1, march=True)
cut(M, E['l13e'] + 0.12, 0.012)                      # the climax: silence
score(E['l14'] + 0.35, E['l14e'], gain=-3, sparse=True)
cut(M, E['l14e'] + 0.02, 0.02)                       # the reveal: only the hum
score(E['l15'] + 0.05, E['dusk'] - 0.05)
cut(M, E['dusk'], 0.05)
for k, nn in enumerate([50, 57, 60, 64, 65, 69]):     # Dm9 (add 11's flavour), held under the dusk ending
    put(M, E['click'] + 0.05 + 0.03 * k, st(epiano(mtof(nn), DUR - E['click'] + 0.5, 0.7)), -4, -0.3 + 0.12 * k, fade=0.4)
k = int(0.25 * SR); M[N - k:] *= np.linspace(1, 0, k)[:, None]
M /= (np.abs(M).max() + 1e-9)
# under the narrator: -6 dB while he speaks (60 ms attack, 300 ms release)
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-6)))[:, None]
M *= db(-15)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
