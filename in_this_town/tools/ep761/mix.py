#!/usr/bin/env python3
"""ep761 (UNH-002 "What to Do If Homework Eats Your Dog"): the sound design and the mix on the output timeline, from the
director's events (build/ep761/events.json) and the narration (build/ep761/voice).

World sound: ProSoundEffects from Roblox's licensed library (crash-sandbox assets/sfx/fight001/<id>.ogg and the clips
tools/ep761/fetch.py caches in build/ep761/sfx), one CC0 meme sting (crash-sandbox assets/sfx/memes: the angelic choir on
the dog's rise) and synthesised pieces (the notebook's chomps, the muffled woofs and the happy barks, the burp, the
whinnies, hoof clops, footsteps, wind, the villagers' wordless babble blips). Music: a Lyria library-style bed
(crash-sandbox assets/music/homework_dog/bed_a.mp3), ducked under the narrator, dropped for the three silent VFX beats and
stopped dead before the last "This is a mistake."

    python tools/ep761/fetch.py; python tools/ep761/mix.py      -> build/ep761/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
SFX = f'{CS}/assets/sfx/fight001'
MEME = f'{CS}/assets/sfx/memes'
D = 'build/ep761'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(761)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(i, rate=1.0):
    k = (i, rate)
    if k not in _c:
        _c[k] = load(f'{SFX}/{i}.ogg' if isinstance(i, int) else (f'{D}/sfx/{i[1:]}.wav' if i.startswith('@') else f'{MEME}/{i}.wav'), rate)
    return _c[k]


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


def osc(f, d, kind='saw'):
    """an oscillator following the frequency curve f (Hz per sample, or a constant)"""
    n = int(d * SR); f = np.broadcast_to(np.asarray(f, float), (n,)) if np.ndim(f) == 0 else f[:n]
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == 'sine':
        return np.sin(ph)
    if kind == 'square':
        return np.tanh(4 * np.sin(ph))
    return 2 * ((ph / (2 * np.pi)) % 1.0) - 1


# ------------------------------------------------------------------------------------------- synthesised pieces
def chomp(k=0):
    """the notebook biting down: a papery crunch over a soft low thump"""
    n = int(0.22 * SR); tt = np.arange(n) / SR
    th = np.sin(2 * np.pi * (110 + 15 * (k % 3)) * tt) * np.exp(-tt / 0.035)
    cr = np.zeros(n)
    for j in range(7):
        i = int((0.004 + j * 0.012 + rng.uniform(0, 0.006)) * SR); m = int(0.02 * SR)
        cr[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (0.004 * SR)) * rng.uniform(0.5, 1)
    cr = bp(cr, 900, 5500)
    return st(th * 0.9 + cr * 0.8)


def bark(f0=420, muffled=False, d=0.2):
    """a dog's bark: a falling voiced yelp with breath; muffled = inside a closed notebook"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = f0 * (1.15 - 0.45 * (tt / d)) * (1 + 0.03 * np.sin(2 * np.pi * 30 * tt))
    x = osc(f, d) * 0.7 + 0.25 * rng.standard_normal(n)
    x = bp(x, 350, 2600) + 0.6 * bp(x, 900, 1400)
    e = np.minimum(1, tt / 0.012) * np.exp(-np.maximum(0, tt - 0.03) / 0.055)
    x = np.tanh(2.2 * x * e)
    if muffled:
        x = lp(x, 650, 4)
    return st(x)


def burp(d=1.25):
    """a huge, real-sounding burp: irregular low glottal pulses through an 'uh' formant, gritty, wobbling down"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 82 - 26 * (tt / d) + 6 * np.sin(2 * np.pi * 5.5 * tt)
    ph = np.cumsum(f * (1 + 0.18 * rng.standard_normal(n).clip(-2, 2) * 0.3)) / SR
    pulses = np.zeros(n); idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    pulses[idx] = 1 + 0.4 * rng.standard_normal(len(idx))
    src = np.convolve(pulses, np.exp(-np.arange(int(0.006 * SR)) / (0.0012 * SR)), 'same')
    x = 1.0 * bp(src, 380, 820) + 0.7 * bp(src, 950, 1500) + 0.5 * lp(src, 300) + 0.08 * bp(rng.standard_normal(n), 1500, 4000)
    e = np.minimum(1, tt / 0.03) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * tt)) * np.exp(-np.maximum(0, tt - 0.55) / 0.28)
    x = np.tanh(3.0 * x / (np.abs(x).max() + 1e-9) * e)
    return st(x)


def whinny(d=1.1, f0=1050, f1=560):
    """a horse's whinny: a bright falling call with a fast flutter"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = (f0 + (f1 - f0) * (tt / d) ** 0.8) * (1 + 0.07 * np.sin(2 * np.pi * 21 * tt))
    x = osc(f, d) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * tt + 1)) + 0.15 * rng.standard_normal(n)
    x = bp(x, 500, 4200) + 0.5 * bp(x, 1500, 2600)
    e = np.minimum(1, tt / 0.04) * np.exp(-np.maximum(0, tt - d * 0.6) / (d * 0.18))
    return st(np.tanh(1.8 * x * e))


def snort(d=0.35):
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 250, 1600) * (np.minimum(1, tt / 0.02) * np.exp(-tt / 0.12)) * (1 + 0.6 * np.sin(2 * np.pi * 38 * tt))
    return st(x)


def clop(bright=1.0):
    """a hoof on hard ground: a hollow knock"""
    n = int(0.16 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 380 * bright * tt) + 0.6 * np.sin(2 * np.pi * 640 * bright * tt)) * np.exp(-tt / 0.025) + bp(rng.standard_normal(n), 1500, 6000) * np.exp(-tt / 0.007) * 0.6
    return st(x)


def step(k, bright=1.0):
    n = int(0.16 * SR); tt = np.arange(n) / SR
    th = np.sin(2 * np.pi * (95 + 20 * (k % 3)) * tt) * np.exp(-tt / 0.025)
    sc = bp(rng.standard_normal(n), 900, 4000 * bright) * np.exp(-tt / 0.03) * 0.5
    return st(th + sc)


def breeze(d, lo=300, hi=2500):
    x = noise(d, lo, hi)
    sw = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * np.arange(len(x)) / SR + 1.0)[:, None]
    return x * sw * env(len(x), 0.6, 0.6)


def birds(d, k=9):
    x = np.zeros((int(d * SR), 2))
    for _ in range(k):
        i = rng.integers(0, len(x) - 9000); n = int(rng.uniform(0.05, 0.11) * SR); tt = np.arange(n) / SR
        f0 = rng.uniform(2800, 4200); ch = np.sin(2 * np.pi * np.cumsum(f0 + 1800 * np.sin(np.pi * tt / tt[-1])) / SR) * np.hanning(n)
        p = rng.uniform(-0.6, 0.6)
        x[i:i + n, 0] += ch * (1 - p) * 0.5; x[i:i + n, 1] += ch * (1 + p) * 0.5
    return x


def babble(d, f0, rate=8.5, seed=1):
    """wordless villager talk: short pitched blips, one per syllable"""
    r = np.random.default_rng(seed); n = int(d * SR); x = np.zeros(n); t = 0.0
    while t < d - 0.08:
        sd = r.uniform(0.06, 0.1); m = int(sd * SR); tt = np.arange(m) / SR
        f = f0 * r.choice([0.85, 1.0, 1.12, 1.26, 1.0]) * (1 + 0.25 * (tt / sd) * r.choice([-1, 1]))
        b = osc(f, sd, 'square') * 0.5 + osc(f * 2, sd, 'sine') * 0.3
        i = int(t * SR); x[i:i + m] += b[:len(x[i:i + m])] * np.hanning(m)[:len(x[i:i + m])]
        t += sd + r.uniform(0.015, 0.05) + (0.12 if r.random() < 0.12 else 0)
    return st(bp(x, 200, 5000))


def crowd(d):
    """a soft market murmur: band-limited noise with slow syllabic swells"""
    x = noise(d, 250, 1800)
    tt = np.arange(len(x)) / SR
    sw = 0.6 + 0.25 * np.sin(2 * np.pi * 2.7 * tt)[:, None] * np.sin(2 * np.pi * 0.31 * tt + 0.5)[:, None] + 0.15 * np.sin(2 * np.pi * 4.3 * tt)[:, None]
    return x * sw * env(len(x), 0.4, 0.4)


def jingle(k=0):
    """coins in a cloth bag"""
    n = int(0.25 * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for j in range(5):
        i = int(rng.uniform(0, 0.08) * SR); m = n - i; f = rng.uniform(3200, 5600)
        x[i:] += np.sin(2 * np.pi * f * tt[:m]) * np.exp(-tt[:m] / 0.04) * rng.uniform(0.3, 0.8)
    return st(x + 0.3 * bp(rng.standard_normal(n), 2000, 7000) * np.exp(-tt / 0.03))


def hum(d, f=110):
    """the beam's warm hum"""
    tt = np.arange(int(d * SR)) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt + 0.3) + 0.3 * np.sin(2 * np.pi * f * 2.01 * tt)
    x *= 0.8 + 0.2 * np.sin(2 * np.pi * 6 * tt)
    return st(x) * env(len(tt), 0.3, 0.4)


def roll_rumble(d):
    x = lp(noise(d), 160, 4) + 0.4 * bp(noise(d), 200, 700)
    tt = np.arange(len(x)) / SR
    x *= (0.8 + 0.2 * np.sin(2 * np.pi * 3.5 * tt))[:, None] * np.minimum(1, (tt / d) * 2.5 + 0.2)[:, None]
    return x / (np.abs(x).max() + 1e-9) * env(len(x), 0.1, 0.12)


# ------------------------------------------------------------------------------------------- sample ids (fight001)
RUMB1, RUMB2, DEEP, RDEBRIS = 9112775165, 9112775181, 9125484367, 9118586292
MET4, WOOD5, PAPER, WH1, WH4, WHRISE = 9116546593, 9120961933, 9117232280, 9120718279, 9120716440, 9120733055
PUNCH, SUB1, WHGIANT, SPLINTER = 9113564874, 9119661511, 9120727699, 9120964098

bite = lambda t: [0.299 + 0.598 * k for k in range(200) if 0.299 + 0.598 * k < t]   # the notebook's jaw closes (chomp() in the director)

# ---- S1 the bedroom (0 - s1): chomping, muffled woofs, room air
put(W, 0.0, noise(E['s1'] + 0.2, 150, 700) * 0.4, -36, fade=0.3)
for k, tb in enumerate([x for x in bite(E['s1'])]):
    put(W, tb - 0.02, chomp(k), -15 - (k % 2) * 2, 0.05, fade=0.04)
for tw, f0 in ((0.62, 430), (1.55, 470), (2.05, 400)):
    put(W, tw, bark(f0, True), -12, 0.05, fade=0.03)

# ---- S2-S4 the street: birds, breeze; the purple cat's peach bonks on the lawn; chewing again; the sunglasses glint
put(W, E['s1'] - 0.05, birds(E['s4'] - E['s1'] + 0.2, 12), -27, fade=0.6)
put(W, E['s1'], breeze(E['s4'] - E['s1'] + 0.1), -32)
put(W, E['peach'] + 0.12, babble(0.35, 520, seed=3), -24, 0.35)                     # the ostrich's little "mm-hm" nod
tb0 = E['mistake'] - 0.1 + 0.55
put(W, tb0, S('@knock'), -13, -0.2, crack=True, dur=0.5, fade=0.2, filt=lambda x: lp(x, 1800))
put(W, tb0 + 0.42, S('@knock'), -22, -0.2, crack=True, dur=0.3, fade=0.15, filt=lambda x: lp(x, 1500))
for k, tb in enumerate([x for x in bite(E['sung'] + 0.25) if x > E['s2'] - 0.05]):
    put(W, tb - 0.02, chomp(k), -19, -0.1, fade=0.04)
put(W, E['s2'] + 0.5, bark(440, True), -16, -0.1, fade=0.03)
put(W, E['sung'] + 0.1, S(PAPER), -20, 0.1, dur=0.4, fade=0.2)
put(W, E['sung'] + 0.18, S('@sparkle'), -12, 0.15, crack=True, dur=1.0, fade=0.5)

# ---- S5 the pear: the climb (scuffs, grunts of effort as soft breaths), the wind at the top
put(W, E['s4'] - 0.1, breeze(E['s8'] - E['s4'] + 0.3, 200, 1800), -27)
t = E['s4'] + 0.1; k = 0
while t < E['tallest'] - 0.4:
    put(W, t, step(k, 0.6), -22 - (k % 2) * 2, (-0.2, 0.2)[k % 2], fade=0.02); t += 0.34; k += 1
put(W, E['tallest'] - 0.25, S(WH4), -20, 0, dur=0.7, fade=0.3)

# ---- S6 the nine times table: the notebook trembles (a growing rumble), swells; the burp (VFX beat 1)
put(W, E['nine'], roll_rumble(E['swell'] - E['nine'] + 0.5) * np.linspace(0.2, 1, int((E['swell'] - E['nine'] + 0.5) * SR))[:, None], -20, fade=0.2)
put(W, E['swell'] - 0.1, S(WHRISE), -14, 0, dur=0.62, fade=0.06, fin=0.2)
put(W, E['burp'] - 0.02, burp(), -3, 0, fade=0.15)
put(W, E['burp'], S('@nuke'), -9, 0, crack=True, dur=3.2, fade=1.6, filt=lambda x: lp(x, 700))
put(W, E['burp'] + 0.02, S(WHGIANT), -13, 0, dur=1.2, fade=0.6)
put(W, E['burp'] + 0.1, S(RDEBRIS), -22, 0.3, dur=1.5, fade=0.8, filt=lambda x: lp(x, 3000))
put(W, E['horse'] + 0.02, S('@poof'), -12, -0.25, crack=True, dur=0.9, fade=0.3)
put(W, E['horse'] + 0.55, snort(), -17, -0.3, fade=0.1)

# ---- S8 keep the horse: a whinny, the pat; "the dog is next": a muffled woof under a low note
put(W, E['keep'] + 0.45, whinny(1.0), -14, -0.3, fade=0.15)
for k in range(2):
    put(W, E['keep'] + 0.2 + 0.11 * k, S(PUNCH), -27, -0.2, crack=True, dur=0.15, fade=0.05, filt=lambda x: lp(x, 900))
put(W, E['next'] - 0.15, S('@boomd'), -16, 0, crack=True, dur=2.0, fade=1.0, filt=lambda x: lp(x, 400))
put(W, E['next'] + 0.35, bark(380, True), -15, 0.1, fade=0.03)

# ---- S10 the whip pan to the tiger; her wordless reading; her pear rises (VFX beat 2, mono); the hat
put(W, E['whip'] - 0.05, S(WH1), -12, 0.2, dur=0.6, fade=0.2)
put(W, E['tiger'] + 0.1, babble(E['e8'] - E['tiger'] - 0.1, 560, rate=9, seed=7), -21, 0.3, fade=0.1)
put(W, E['rise'][0] - 0.05, roll_rumble(E['rise'][1] - E['rise'][0] + 0.5), -16, 0, fade=0.3)
put(W, E['rise'][0], S('@creak', 0.85), -15, 0.1, crack=True, dur=1.1, fade=0.4)
put(W, E['hatIn'] + 0.1, clop(0.9), -22, 0.3); put(W, E['hatIn'] + 0.35, clop(0.9), -23, 0.3)
put(W, E['hat'] + 0.05, S('@sparkle'), -11, 0.2, crack=True, dur=1.2, fade=0.6)
put(W, E['hat'] + 0.05, S(SUB1), -18, 0, crack=True, dur=0.8, fade=0.4)
put(W, E['better'] + 0.1, noise(0.25, 2000, 7000) * env(int(0.25 * SR), 0.05, 0.15), -28, 0.1)   # the shades slide down

# ---- S13 the market: murmur, the fox's babble, the bell bag, the apple, the small horse trotting in
put(W, E['s12'] - 0.05, crowd(E['e13'] - E['s12'] + 0.4), -30, fade=0.4)
put(W, E['s12'] - 0.05, birds(E['e13'] - E['s12'], 6), -31)
put(W, E['fox'] + 0.1, babble(0.5, 400, seed=11), -19, 0.2)
for k in range(4):
    put(W, E['apple'] - 0.25 + k * 0.085, jingle(k), -21, 0.25, fade=0.05)
put(W, E['apple'] + 0.1, roll_rumble(0.75), -20, 0.3, fade=0.2)
put(W, E['change'] - 0.1, babble(0.4, 420, seed=12), -20, 0.2)
t = E['s13'] + 0.12; k = 0
while t < E['change'] + 0.55:
    put(W, t, clop(1.35), -20 - (k % 2) * 2, (0.15, -0.15)[k % 2]); t += 0.13; k += 1
put(W, E['smaller'] + 0.35, whinny(0.55, 1500, 900), -18, 0.1, fade=0.1)

# ---- S14 the apple roll (VFX beat 3): the rolling rumble, the thock, the long creak, the tiger in the tub
put(W, E['push'] - 0.25, S(WOOD5, 1.3), -22, 0, crack=True, dur=0.3, fade=0.1)
put(W, E['push'], roll_rumble(E['hit'] - E['push']), -11, 0, fade=0.05)
put(W, E['push'] + 0.1, S(RUMB2), -19, 0, dur=E['hit'] - E['push'], fade=0.1, filt=lambda x: lp(x, 500))
put(W, E['hit'] - 0.06, S(WH4), -14, 0, dur=0.3, fade=0.1)
put(W, E['hit'], S(WOOD5), -6, 0, crack=True, dur=1.0, fade=0.4)
put(W, E['hit'], S(DEEP), -10, 0, crack=True, dur=1.6, fade=0.8, filt=lambda x: lp(x, 300))
put(W, E['hit'] + 0.05, S(SPLINTER), -18, 0.2, crack=True, dur=0.8, fade=0.4)
put(W, E['hit'] + 0.08, S('@creak', 0.7), -9, 0.1, crack=True, dur=1.6, fade=0.5)
put(W, E['hit'] + 0.3, S(WH1, 0.8), -15, -0.2, dur=0.8, fade=0.3)
put(W, E['land'], S('@thud'), -9, -0.2, crack=True, dur=0.8, fade=0.3)
put(W, E['land'], S(MET4, 0.6), -17, -0.2, crack=True, dur=0.7, fade=0.4, filt=lambda x: lp(x, 1200))
put(W, E['hit'] + 1.0, S(RUMB1), -22, 0, dur=1.6, fade=0.9, filt=lambda x: lp(x, 400))

# ---- S15 the ride: fast little hoofbeats, the wind; the school clock ticking down
put(W, E['s15'] - 0.1, breeze(E['e16'] - E['s15'] + 0.4, 250, 3000), -28)
t = E['s15'] - 0.05; k = 0
while t < E['five'] - 0.85:
    put(W, t, clop(1.3), -19 - (k % 2) * 2, (0.1, -0.1)[k % 2]); t += 0.11 + 0.02 * (k % 2); k += 1
put(W, E['s15'] + 0.25, whinny(0.5, 1400, 1000), -21, 0)
for k in range(5):
    tk = E['five'] + k
    if tk < E['s17']:
        put(W, tk, S('@tick'), -10, 0, crack=True, dur=0.45, fade=0.1)
put(W, E['five'] - 0.85, S('@tick'), -13, 0, crack=True, dur=0.45, fade=0.1)

# ---- S16 the classroom: room air, the notebook handed over; "don't make eye contact": nothing but the room
put(W, E['s17'] - 0.05, noise(DUR - E['s17'], 120, 600) * 0.5, -36, fade=0.3)
put(W, E['eagle'] + 0.15, S(PAPER), -16, 0.1, dur=0.6, fade=0.25)
put(W, E['e17'] + 0.25, S('@knock'), -20, 0.1, crack=True, dur=0.3, fade=0.1, filt=lambda x: lp(x, 2500))   # set down on the desk

# ---- S17 the climax (VFX beat 4): the pages open, light leaks, the vortex, the choir, the beam, the eclipse boom, the landing
put(W, E['open'], S(PAPER, 0.8), -16, 0, dur=0.7, fade=0.3)
put(W, E['open'] + 0.2, S('@sparkle', 0.8), -14, 0, crack=True, dur=1.5, fade=0.6)
put(W, E['open'] + 0.15, S('@riser'), -12, 0, src=13.55 - (E['peak'] - E['open'] - 0.15), dur=E['peak'] - E['open'] - 0.15, fade=0.02, fin=0.3)
put(W, E['vortex'], S(WHRISE), -14, 0, dur=1.0, fade=0.3)
put(W, E['vortex'] + 0.05, hum(E['drop'] - E['vortex'] + 0.4), -19, 0)
put(W, E['vortex'] + 0.1, S('angelic_choir'), -11, 0, crack=True, dur=2.0, fade=0.9)
put(W, E['vortex'] + 0.3, bark(520, False, 0.16), -15, 0.05, fade=0.03)
put(W, E['vortex'] + 0.75, bark(560, False, 0.14), -16, -0.05, fade=0.03)
put(W, E['peak'], S('@boomd'), -6, 0, crack=True, dur=2.6, fade=1.2)
put(W, E['peak'], S(DEEP), -9, 0, crack=True, dur=1.6, fade=0.8, filt=lambda x: lp(x, 260))
put(W, E['peak'] + 0.02, S(WHGIANT), -16, 0, dur=0.9, fade=0.4)
put(W, E['drop'] + 0.3, S('@knock'), -14, 0, crack=True, dur=0.4, fade=0.15, filt=lambda x: lp(x, 1500))
put(W, E['sticker'], S('@sparkle'), -10, 0.1, crack=True, dur=1.4, fade=0.6)
put(W, E['sticker'] + 0.02, jingle(), -22, 0.1)
for tb, f0 in ((E['s19'] + 0.6, 560), (E['s19'] + 0.95, 600), (E['dog3'] + 0.25, 580)):
    put(W, tb, bark(f0, False, 0.15), -13, 0.05, fade=0.03)

# ---- S18-S19 the eagle points; the corner: two tubs; one small creak of porcelain at the very end
put(W, E['A'] - 0.15, babble(0.45, 300, seed=21), -19, -0.2)
t = E['A'] + 0.3; k = 0
while t < E['s20'] - 0.15:
    put(W, t, step(k), -24 - (k % 2) * 2, (-0.1, 0.1)[k % 2], fade=0.02); t += 0.38; k += 1
put(W, E['s20'] - 0.1, S('@thud'), -20, 0.1, crack=True, dur=0.5, fade=0.2, filt=lambda x: lp(x, 900))
put(W, E['mistake2'] + 0.7, S('@knock'), -30, 0.2, crack=True, dur=0.3, fade=0.1, filt=lambda x: lp(x, 1200))

# ------------------------------------------------------------------------------------------- narration (dry, forward)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music
mus = load(f'{CS}/assets/music/homework_dog/bed_a.mp3')
off = 0.0


def seg(t0, t1, fi, fo, g=0.0):
    """the bed from the song's own running position (so the cuts feel like the same piece carrying on)"""
    a = mus[int(t0 * SR):int(t1 * SR)].copy()
    put(M, t0, a * env(len(a), fi, fo), g, fade=0)


seg(0.0, E['swell'] - 0.05, 0.02, 0.25)                      # out before the burp swell (the silent VFX beat)
seg(E['s6'] - 0.1, E['hit'] - 0.15, 0.4, 0.25)                # back for "keep the horse", out before the hit
seg(E['s15'] - 0.1, E['open'], 0.3, 0.6)                      # back for the ride, out as the pages open
seg(E['s19'] - 0.15, E['s20'] - 0.04, 0.25, 0.01)             # back for the A, stopped dead before "This is a mistake."
# under the narrator: -7 dB while he speaks (60 ms attack, 300 ms release); the mono beat (her pear rising) dips further
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-7)))[:, None]
tt = np.arange(N) / SR
dip = np.clip(np.minimum((tt - (E['rise'][0] - 0.2)) / 0.15, ((E['hat'] + 0.1) - tt) / 0.2), 0, 1)
M *= (1 - dip * (1 - db(-8)))[:, None]
M *= db(-13)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
