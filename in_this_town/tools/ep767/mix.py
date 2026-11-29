#!/usr/bin/env python3
"""ep767 (UNH-008 "You've Rowed Four Thousand Miles"): the sound design and the mix on the output timeline, from the director's
events (build/ep767/events.json) and the narration (build/ep767/voice).

World sound: ProSoundEffects from Roblox's licensed library, reused from the sibling episodes' caches (ep763 / ep764 / ep761 /
isle01 build/<ep>/sfx, fetched there by id with crash-sandbox's rbx_fetch), plus synthesised pieces (the villagers' wordless
blips, steps, the seaplane's engine, oar strokes, the whirlpool's roar, a pen scribble). No meme sounds, no canned laughter, no
voices but the narrator's. Music: a Lyria song (crash-sandbox assets/music/rowed_four_thousand_miles/bed_a.mp3, ukulele +
nylon guitar + glockenspiel), ducked under the narrator; it plays from frame 0, cuts dead on "round", leaves the circle and the
whirlpool to the storm, and comes back on the song's own ending for the second card.

    python tools/ep767/mix.py      -> build/ep767/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import pathlib
import shutil
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
D = pathlib.Path('build/ep767'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
E = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(767)

# (clip, the sibling cache it comes from)
REUSE = {'harbor': 'ep764', 'lap': 'ep764', 'splash': 'ep764', 'birds': 'ep764', 'thud': 'ep764', 'creak': 'ep764', 'creak_s': 'ep764',
         'clothes': 'ep764', 'crumple': 'ep764', 'latch': 'ep764', 'pop': 'ep764', 'scrape': 'ep764', 'cushion': 'ep764',
         'boom': 'ep763', 'boomd': 'ep763', 'swish': 'ep763', 'throw': 'ep763', 'riser': 'ep763', 'clink': 'ep763', 'click': 'ep763',
         'grab': 'ep763', 'pour': 'ep763', 'sparkle': 'ep761', 'poof': 'ep761', 'wind': 'isle01', 'bubbles': 'isle01', 'sealap': 'isle01'}


def fetch():
    for k, ep in REUSE.items():
        s = pathlib.Path(f'build/{ep}/sfx/{k}.wav')
        if not (C / f'{k}.wav').exists() and s.exists():
            shutil.copy(s, C / f'{k}.wav')
    miss = [k for k in REUSE if not (C / f'{k}.wav').exists()]
    if miss:
        print('missing (synth stand-ins or silence):', miss)




def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(k, rate=1.0):
    if (k, rate) not in _c:
        p = C / f'{k}.wav'
        _c[(k, rate)] = load(p, rate) if p.exists() else None
    return _c[(k, rate)]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False, norm=False):
    if a is None:
        return
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.copy()
    if filt is not None:
        seg = filt(seg)
    if norm:
        seg /= (np.abs(seg).max() + 1e-9)
    n = len(seg)
    if n == 0:
        return
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N or i + n <= 0:
        return
    if i < 0:
        seg = seg[-i:]; n = len(seg); i = 0
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = min(n, max(1, int(a * SR))), min(n, max(1, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def st(x): return np.stack([x, x], 1)
def tt(d): return np.arange(int(d * SR)) / SR


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def loop(a, d):
    if a is None:
        return None
    n = int(d * SR); reps = int(np.ceil(n / len(a))) + 1
    return np.concatenate([a] * reps)[:n]


# ------------------------------------------------------------------------------------------- synthesised pieces
def blip(f0, d=0.075, bright=1.0):
    """one villager syllable: a short vowel-ish tone (a square-ish wave through two formant bands), pitch bent a little"""
    t = tt(d); f = f0 * (1 + 0.06 * np.sin(np.pi * t / d))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(2.2 * np.sin(ph)) + 0.25 * np.sin(2 * ph)
    x = bp(x, 400, 2600 * bright) * 1.0 + bp(x, 900, 1600) * 0.6
    x *= np.hanning(len(t)) ** 0.6
    return st(x / (np.abs(x).max() + 1e-9))


def babble(t0, t1, base, seed, bus=None, g=-17, pan=0.0):
    """wordless villager babble: syllables at a talking pace between t0 and t1 (pure: a fixed seed)"""
    r = np.random.default_rng(seed); t = t0
    while t < t1 - 0.06:
        d = r.uniform(0.055, 0.1); f = base * 2 ** (r.uniform(-4, 5) / 12)
        put(bus if bus is not None else W, t, blip(f, d), g + r.uniform(-2, 1), pan, fade=0.01)
        t += d + r.uniform(0.015, 0.06)


def beep(f=2100, d=0.11):
    t = tt(d); x = np.sin(2 * np.pi * f * t) * env(len(t), 0.004, 0.02)[:, 0]
    return st(x)


def chime():
    """the end-of-cycle chime: three soft descending sine-bell tones"""
    out = np.zeros((int(1.9 * SR), 2))
    for k, f in enumerate((1568, 1319, 1047)):
        t = tt(1.3); x = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.08)) * np.exp(-t / 0.45)
        x *= env(len(t), 0.006, 0.2)[:, 0]
        i = int(k * 0.28 * SR); out[i:i + len(t)] += st(x)[:len(out) - i]
    return out / np.abs(out).max()


def ting(f=2900, d=2.2):
    """a small bell far away (the moon): inharmonic partials, slow decay"""
    t = tt(d); x = np.zeros_like(t)
    for r, a, k in ((1.0, 1.0, 1.4), (2.32, 0.45, 2.2), (4.25, 0.2, 3.4), (5.4, 0.12, 4.0)):
        x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k)
    x *= env(len(t), 0.002, 0.4)[:, 0]
    return st(x / np.abs(x).max())


def shimmer(d=1.2):
    """a glint shimmer (clean things sparkling): a cluster of high sine pings"""
    out = np.zeros((int(d * SR), 2)); r = np.random.default_rng(31)
    for k in range(14):
        f = r.uniform(3200, 7200); t = tt(0.35); x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.07)
        i = int(r.uniform(0, d - 0.36) * SR); p = r.uniform(-0.7, 0.7)
        out[i:i + len(t), 0] += x * (1 - p) * 0.5; out[i:i + len(t), 1] += x * (1 + p) * 0.5
    return out / np.abs(out).max()


def hum(d, f=55, rise=0.0):
    """the dishwasher's motor: a low hum with harmonics, rising in pitch and level"""
    t = tt(d); fr = f * (1 + rise * (t / d) ** 2)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph) + 0.15 * np.sign(np.sin(ph))
    x *= (0.4 + 0.6 * (t / d))
    return st(x / np.abs(x).max()) * env(len(t), 0.15, 0.05)


def water(d):
    """the rinse: a roaring rush of water (shaped noise with surging bands)"""
    x = noise(d)
    lo = lp(x, 900) * 1.0; mid = bp(x, 900, 4000) * 0.55; hi = bp(x, 4000, 11000) * 0.25
    t = tt(d)[:, None]
    surge = 0.75 + 0.25 * np.sin(2 * np.pi * 1.7 * t) * np.sin(2 * np.pi * 0.43 * t + 1)
    y = (lo + mid + hi) * surge
    return y / np.abs(y).max() * env(len(y), 0.08, 0.9)


def hiss(d, lo=2500, hi=9000):
    x = noise(d, lo, hi)
    return x * env(len(x), 0.08, 0.3)


def pop():
    """a cartoonish-but-physical pop: a pitched thump with a short snap"""
    t = tt(0.5); x = np.sin(2 * np.pi * (180 * np.exp(-t / 0.05) + 55) * t) * np.exp(-t / 0.12)
    x += bp(np.random.default_rng(5).standard_normal(len(t)), 1500, 7000) * np.exp(-t / 0.012) * 0.7
    return st(x / np.abs(x).max())


def plaster(d=1.4):
    """plaster cracking and dust pattering down"""
    r = np.random.default_rng(9); out = noise(d, 300, 5000) * np.exp(-tt(d) / 0.25)[:, None] * 0.6
    for k in range(40):
        i = int(r.uniform(0.0, d - 0.05) * SR); n = int(0.012 * SR)
        out[i:i + n] += st(bp(r.standard_normal(n), 2000, 9000) * np.hanning(n)) * r.uniform(0.2, 0.7) * np.exp(-i / SR / 0.6)
    return out / np.abs(out).max()


def step(k, metal=0.0):
    """one shoe: a low thump plus a scuff (metal: the giant door's steel ringing a little)"""
    n = int(0.22 * SR); t = np.arange(n) / SR
    th = np.sin(2 * np.pi * (95 + 20 * (k % 3)) * t) * np.exp(-t / 0.025)
    sc = bp(np.random.default_rng(k).standard_normal(n), 900, 4000) * np.exp(-t / 0.03) * 0.5
    ring = (np.sin(2 * np.pi * 870 * t) + 0.6 * np.sin(2 * np.pi * 1410 * t)) * np.exp(-t / 0.07) * 0.35 * metal
    x = th + sc + ring
    return st(x / np.abs(x).max())


def clop(k=0):
    n = int(0.2 * SR); t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 420 * t) + 0.6 * np.sin(2 * np.pi * 690 * t)) * np.exp(-t / 0.03) + bp(np.random.default_rng(k).standard_normal(n), 1500, 6000) * np.exp(-t / 0.008) * 0.6
    return st(x / np.abs(x).max())


def engine(d):
    """a small hatchback creeping in reverse: a low idle with a gentle rev"""
    t = tt(d); f = 38 + 10 * np.sin(np.pi * np.clip(t / d, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(4 * ph) + 0.2 * bp(np.random.default_rng(2).standard_normal(len(t)), 200, 1200)
    return st(x / np.abs(x).max()) * env(len(t), 0.1, 0.25)


def drag(d):
    """a heavy sofa dragged up a steel ramp: rumble + grit"""
    x = lp(noise(d), 600) * 0.8 + bp(noise(d), 1200, 5000) * 0.3
    t = tt(d)[:, None]; x *= (0.7 + 0.3 * np.sin(2 * np.pi * 6 * t))
    return x / np.abs(x).max() * env(len(x), 0.05, 0.15)


def whoosh(d, lo=400, hi=4000):
    x = noise(d, lo, hi); t = tt(d)
    e = np.sin(np.pi * t / d) ** 2
    return x * e[:, None]


def ratchet(t0, t1, steps, g=-15):
    for k in range(steps):
        tk = t0 + (t1 - t0) * k / steps
        put(W, tk, S('click', 1.0 + 0.05 * (k % 3)), g, 0.1, crack=True, dur=0.12, fade=0.03)



def scribble(d, seed=3):
    """a pen on card: scratchy little strokes"""
    r = np.random.default_rng(seed); out = np.zeros((int(d * SR), 2)); t = 0.0
    while t < d - 0.12:
        L = r.uniform(0.05, 0.14); n = int(L * SR)
        x = bp(r.standard_normal(n), 2500, 8000) * np.hanning(n) ** 0.5 * (0.6 + 0.4 * np.sin(np.linspace(0, r.uniform(6, 14), n)))
        i = int(t * SR); out[i:i + n] += st(x)[:len(out) - i]; t += L + r.uniform(0.02, 0.08)
    return out / (np.abs(out).max() + 1e-9)


def oar(k=0):
    """one oar stroke: the blade in (a soft plunge), the pull (a watery swish), a drip"""
    r = np.random.default_rng(100 + k); d = 0.75; t = tt(d)
    x = bp(r.standard_normal(len(t)), 300, 2500) * np.exp(-t / 0.05) * 0.7
    sw = bp(r.standard_normal(len(t)), 500, 3500) * np.sin(np.pi * np.clip((t - 0.05) / 0.55, 0, 1)) ** 2 * 0.5
    y = x + sw
    for j in range(3):
        i = int(r.uniform(0.45, 0.7) * SR); n = int(0.03 * SR); f = r.uniform(900, 1600)
        y[i:i + n] += np.sin(2 * np.pi * f * np.arange(n) / SR * (1 + np.arange(n) / n)) * np.exp(-np.arange(n) / (0.008 * SR)) * 0.4
    return st(y / np.abs(y).max())


def prop_engine(d, rpm=1.0):
    """the seaplane at idle on the water: a buzzy low prop drone with blade chop"""
    t = tt(d); f = 62 * rpm
    ph = 2 * np.pi * f * t
    x = np.tanh(2.5 * np.sin(ph)) + 0.4 * np.sin(2 * ph) + 0.25 * bp(np.random.default_rng(4).standard_normal(len(t)), 150, 1500)
    x *= 0.75 + 0.25 * np.sin(2 * np.pi * 31 * rpm * t)
    return st(x / np.abs(x).max()) * env(len(t), 0.3, 0.3)


def thunder(seed=0, d=3.0):
    r = np.random.default_rng(seed); x = lp(r.standard_normal((int(d * SR), 2)), 250) * 1.0 + bp(r.standard_normal((int(d * SR), 2)), 250, 1800) * 0.25
    t = tt(d)[:, None]; e = np.exp(-t / 0.9) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.1 * t + r.uniform(0, 3))))
    crack = bp(r.standard_normal((int(0.25 * SR), 2)), 1500, 7000) * np.exp(-tt(0.25)[:, None] / 0.04)
    y = x * e; y[:len(crack)] += crack * 0.6
    return y / np.abs(y).max()


def roar(d):
    """the whirlpool: a deep turning roar that rises"""
    x = lp(noise(d), 400) * 1.0 + bp(noise(d), 400, 2500) * 0.4
    t = tt(d)[:, None]; x *= (0.3 + 0.7 * (t / d)) * (0.8 + 0.2 * np.sin(2 * np.pi * 1.3 * t))
    return x / np.abs(x).max() * env(len(x), 0.4, 0.1)


def whistle(d, f0=1900, f1=700):
    """a falling slide whistle (a cartoon drop, kept soft)"""
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))) / SR
    x = np.sin(ph) + 0.15 * np.sin(2 * ph)
    return st(x / np.abs(x).max()) * env(len(t), 0.03, 0.05)


def grass(d, k=0):
    """a racket raked across grass: a dry swishy scrape"""
    x = bp(np.random.default_rng(200 + k).standard_normal((int(d * SR), 2)), 1800, 7500)
    t = tt(d)[:, None]; x *= np.sin(np.pi * t / d) ** 1.5 * (0.7 + 0.3 * np.abs(np.sin(2 * np.pi * 23 * t)))
    return x / np.abs(x).max()


def drips(d, seed=8, rate=5.0):
    r = np.random.default_rng(seed); out = np.zeros((int(d * SR), 2)); t = 0.0
    while t < d - 0.05:
        n = int(0.04 * SR); f = r.uniform(1100, 2200); a = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * a * (1 + 8 * a)) * np.exp(-a / 0.008); p = r.uniform(-0.6, 0.6)
        i = int(t * SR); out[i:i + n, 0] += x * (1 - p) * 0.5; out[i:i + n, 1] += x * (1 + p) * 0.5; t += r.exponential(1 / rate)
    return out / (np.abs(out).max() + 1e-9)


# ------------------------------------------------------------------------------------------- the soundtrack
fetch()
e = E
garden1 = (e['s1'] - 0.08, e['s8'])            # the flashback (mono): the garden
street = (e['s8'], e['s9'] - 0.05)             # the tigers carry the house
bay = (e['s9'] - 0.05, e['s11'])               # the pier, the seaplane, the drop
sea0 = (0.0, e['s1'] - 0.08)                   # the opening at sea
sea1 = (e['s11'], e['circle'] - 0.55)          # rowing on
storm = (e['circle'] - 0.55, e['land'])        # the circle, the whirlpool, the beam, the flight
garden2 = (e['land'], DUR)                     # back in the fountain
globe = (e['but'] - 0.1, e['s15'])             # the planet seen from space: the sea drops away

# ---- ambience
def amb(span, k, g, rate=1.0, filt=None, fin=0.06, fade=0.08):
    a, b = span; put(W, a, loop(S(k, rate), b - a + 0.1), g, fade=fade, fin=fin, filt=filt)


amb(sea0, 'sealap', -24); amb(sea0, 'wind', -32)
amb(garden1, 'birds', -31); amb(garden1, 'pour', -36, 1.3, lambda x: lp(hp(x, 400), 3000))      # the fountain trickling
amb(street, 'birds', -34)
amb(bay, 'harbor', -25)
amb((sea1[0], globe[0]), 'sealap', -25); amb((globe[1], sea1[1]), 'sealap', -25); amb(sea1, 'wind', -34)
amb(globe, 'wind', -30, 0.6, lambda x: lp(x, 900))                                              # high-altitude air
amb(storm, 'wind', -18, 0.85); amb(storm, 'sealap', -22, 0.8)
amb(garden2, 'birds', -32); amb(garden2, 'pour', -34, 1.3, lambda x: lp(hp(x, 400), 3000))

# ---- 0: at sea, rowing (o_row from 1.3)
for k, t0 in enumerate(np.arange(0.25, e['s1'] - 0.5, 1.15)):
    put(W, t0, oar(k), -21 - (k % 2), (-0.25, 0.25)[k % 2])
put(W, e['no1'] + 0.05, S('creak_s', 0.8), -30, 0.1, crack=True, dur=0.6, fade=0.2)            # the boat creaks on "no"

# ---- the flashback: he walks up with the bouquet, offers it (rustle); she writes a card (scribble), hands it over, he opens it
t = e['walk0']; k = 0
while t < e['walk1'] - 0.1:
    put(W, t, step(k), -27 - (k % 2), (-0.1, 0.1)[k % 2], fade=0.02); t += 0.42; k += 1
put(W, e['offer'] - 0.05, S('clothes', 1.1), -22, 0.15, crack=True, dur=0.7, fade=0.2)
put(W, e['write0'], scribble(e['write1'] - e['write0'], 3), -27, -0.15)
put(W, e['hand'] - 0.05, S('crumple', 1.5), -27, 0, dur=0.25, fade=0.1)                       # card across the table
put(W, e['card'] - 0.1, S('clothes', 1.6), -26, 0.1, crack=True, dur=0.35, fade=0.12)          # opened
put(W, e['wave0'] + 0.25, S('clothes', 1.3), -31, -0.3, crack=True, dur=0.3, fade=0.1)          # she waves to the horse
babble(e['about'] + 0.1, e['about'] + 0.55, 270, 11, g=-22, pan=-0.35)                          # the horse calls back
for k in range(6):                                                                              # his shears, snipping
    put(W, e['hedges'] + 0.2 + k * 0.19, S('click', 1.5 + 0.06 * (k % 3)), -33, -0.35, crack=True, dur=0.06, fade=0.02)
put(W, e['sip0'] + 0.3, hiss(0.4, 500, 2500) * 0.6, -33, -0.2)                                 # she sips
put(W, e['sip1'] - 0.1, S('clink', 1.25), -30, -0.2, crack=True, dur=0.2, fade=0.06)            # cup back on the saucer
# the precise shuffle: chair scrape back, two small steps, scrape in, sit
put(W, e['shuf0'], S('scrape', 1.3), -24, 0.15, dur=0.4, fade=0.12)
put(W, e['shufUp'] + 0.15, step(1), -27, 0.1, fade=0.02); put(W, e['shufUp'] + 0.45, step(2), -27, 0.0, fade=0.02)
put(W, e['shufAt'] - 0.05, S('scrape', 1.15), -25, 0.0, dur=0.35, fade=0.12)
put(W, e['shufSit'] - 0.05, S('cushion', 1.2), -27, 0.0, crack=True, dur=0.4, fade=0.15)
put(W, e['pwave'], S('clothes', 1.4), -32, -0.2, crack=True, dur=0.3, fade=0.1)

# ---- move house: the tigers' heavy stomps, the house's timbers creaking, a cheerful tiger grunt
t = e['s8'] + 0.05; k = 0
while t < e['s9'] - 0.15:
    put(W, t, S('thud', 1.25 + 0.05 * (k % 2)), -25 - (k % 2) * 2, (-0.2, 0.2)[k % 2], crack=True, dur=0.35, fade=0.12, filt=lambda x: lp(x, 900)); t += 0.29; k += 1
put(W, e['s8'] + 0.2, S('creak', 0.7), -26, 0, crack=True, dur=1.6, fade=0.5)
babble(e['tigers'] + 0.1, e['tigers'] + 0.45, 190, 21, g=-23, pan=0.2)

# ---- move country: the pier (gulls), a colour burst, the crisps, the seaplane's door, the drop, THUNK into the boat
put(W, e['burst'] - 0.04, shimmer(0.9), -24, 0)
put(W, e['burst'] - 0.08, whoosh(0.35, 1500, 8000), -27, 0)
t = e['s9'] + 0.05; k = 0
while t < e['snacks'] + 0.1:
    put(W, t, step(k), -27, (-0.1, 0.1)[k % 2], fade=0.02, filt=lambda x: lp(x, 2500)); t += 0.4; k += 1
put(W, e['snacks'] + 0.02, S('crumple', 1.2), -22, 0.15, dur=0.45, fade=0.15)                  # a crisp packet
put(W, e['s9'], prop_engine(e['door'] - e['s9'] + 0.2, 1.0), -27, 0.25, fade=0.2)
put(W, e['s10'] - 0.3, prop_engine(e['drop'] - e['s10'] + 0.6, 1.25), -20, 0, fin=0.3, fade=0.4)  # airborne, louder
babble(e['country'] + 0.1, e['country'] + 0.4, 520, 31, g=-23, pan=0.3)                         # the pilot's salute
put(W, e['door'] - 0.05, S('latch'), -21, 0.1, crack=True, dur=0.3, fade=0.1)
put(W, e['door'], whoosh(0.6, 300, 3000), -26, 0)                                               # wind through the door
put(W, e['drop'], whoosh(e['thunk'] - e['drop'], 800, 6000), -21, 0, fade=0.03)
put(W, e['drop'] + 0.05, whistle(e['thunk'] - e['drop'] - 0.05), -24, 0, fade=0.03)              # the falling whistle
put(W, e['thunk'], S('thud'), -9, 0, crack=True, dur=0.8, fade=0.3)
put(W, e['thunk'], S('boomd', 1.4), -15, 0, crack=True, dur=0.8, fade=0.4)
put(W, e['thunk'] + 0.03, S('splash', 1.1), -15, 0, crack=True, dur=1.2, fade=0.4)
put(W, e['thunk'] + 0.1, S('creak_s', 0.9), -22, 0.1, crack=True, dur=0.6, fade=0.2)

# ---- rowing on: "not a rebound" (a beat on the boat's name), the rackets, the strokes, the fish
put(W, e['rebound'] + 0.4, S('clink', 0.6), -30, 0, crack=True, dur=0.4, fade=0.15)
put(W, e['pick0'], S('grab'), -21, 0.15, crack=True, dur=0.4, fade=0.15)
put(W, e['pick1'] - 0.05, S('clink', 1.4), -26, 0.15, crack=True, dur=0.2, fade=0.06)
for k, t0 in enumerate(np.arange(e['row0'], globe[0] - 0.4, 0.95)):
    put(W, t0, oar(k + 10), -21 - (k % 2), (-0.25, 0.25)[k % 2])
for k, t0 in enumerate((e['fish1'] + 0.1, e['fish1'] + 0.45, e['fish1'] + 0.7, e['fish2'] + 0.05, e['fish2'] + 0.4)):
    put(W, t0, S('splash', 1.6 + 0.15 * (k % 3)), -25 - (k % 2) * 2, (-0.4, 0.3, 0.0, 0.4, -0.3)[k], crack=True, dur=0.45, fade=0.15)
    put(W, t0 + 0.05, S('bubbles', 1.3), -31, 0, dur=0.4, fade=0.15)
# the world is round: up and out, a soft cosmic swell, then straight back down to hard rowing
put(W, globe[0], whoosh(0.8, 300, 3000), -25, 0)
put(W, globe[0] + 0.2, st(np.sin(2 * np.pi * 110 * tt(1.9)) * 0.5 + 0.35 * np.sin(2 * np.pi * 164.8 * tt(1.9))) * env(int(1.9 * SR), 0.5, 0.8), -33, 0)
put(W, e['s15'] - 0.25, whoosh(0.35, 500, 5000), -25, 0)
for k, t0 in enumerate(np.arange(e['s15'] + 0.05, sea1[1], 0.62)):                             # rowing hard, faster
    put(W, t0, oar(k + 30), -18 - (k % 2), (-0.3, 0.3)[k % 2])

# ---- do not row in a circle: the sky turns, thunder, the whirlpool opens and roars, the lip, the plunge, the BEAM, the flight
put(W, storm[0], whoosh(1.0, 200, 2000), -24, 0)
for k, t0 in enumerate((e['circle'] - 0.1, e['ant'] + 0.5, e['lip'] - 0.2)):
    put(W, t0, thunder(k), -12 - k, (-0.4, 0.4, 0.0)[k], fade=0.5)
put(W, e['ant'] - 0.3, roar(e['plunge'] - e['ant'] + 0.3), -13, 0, fade=0.05)
put(W, e['ant'], loop(S('riser'), e['plunge'] - e['ant']), -20, 0, fin=0.2, fade=0.02)
put(W, e['lip'], S('creak', 1.1), -20, 0.2, crack=True, dur=0.5, fade=0.15)                    # the boat tips at the lip
put(W, e['plunge'], S('boomd', 0.8), -6, 0, crack=True, dur=1.5, fade=0.8)                     # (the impact frame)
put(W, e['plunge'], S('pop'), -14, 0, crack=True, dur=0.4, fade=0.15)
put(W, e['plunge'] + 0.02, S('splash', 0.75), -10, 0, crack=True, dur=1.0, fade=0.4)
put(W, e['beam'] - 0.08, S('boom', 0.7), -7, 0, crack=True, dur=1.6, fade=0.9)
put(W, e['beam'], water(e['arcEnd'] - e['beam'] + 0.3), -10, 0, fade=0.5)
put(W, e['beam'] + 0.02, S('swish', 0.8), -15, 0, crack=True, dur=0.6, fade=0.2)
put(W, e['arc'] - 0.05, whoosh(e['land'] - e['arc'] + 0.05, 600, 7000), -17, 0, fade=0.05)
put(W, e['arc'] + 0.1, S('sparkle', 1.0), -22, 0, dur=0.8, fade=0.3)

# ---- back in the garden: the boat lands in the fountain (SPLASH), then drips; her card; the horse's thumbs-up
put(W, e['land'], S('splash', 0.85), -6, 0, crack=True, dur=1.6, fade=0.6)
put(W, e['land'], S('thud', 0.9), -11, 0, crack=True, dur=0.6, fade=0.25)
put(W, e['land'] + 0.02, S('boomd', 1.2), -16, 0, crack=True, dur=0.8, fade=0.4)
put(W, e['land'] + 0.6, drips(e['s17'] - e['land'] - 0.6, 8, 6), -29, 0, fade=0.5)
put(W, e['turnG'], S('clothes', 1.2), -29, -0.2, crack=True, dur=0.4, fade=0.12)
put(W, e['write2'], scribble(e['give'] - 0.35 - e['write2'], 5), -27, -0.2)
put(W, e['give'], S('crumple', 1.5), -27, 0, dur=0.22, fade=0.1)
put(W, e['got2'], S('clothes', 1.6), -28, 0.1, crack=True, dur=0.3, fade=0.1)
for k in range(5):
    put(W, e['s18'] + 0.1 + k * 0.21, S('click', 1.55 + 0.05 * (k % 2)), -31, -0.3, crack=True, dur=0.06, fade=0.02)
put(W, e['thumb'] - 0.05, S('pop', 1.3), -24, -0.2, crack=True, dur=0.3, fade=0.1)
put(W, e['thumb'] + 0.02, shimmer(0.6), -27, -0.2)
babble(e['thumb'] + 0.15, e['thumb'] + 0.45, 280, 41, g=-23, pan=-0.2)
put(W, e['tuck'] - 0.1, S('clothes', 1.3), -29, 0.1, crack=True, dur=0.35, fade=0.1)
# move on, the other way: she waves, he rows out over the rim (a scrape on the stone), strokes away
put(W, e['out0'] + 0.4, S('clothes', 1.4), -31, -0.2, crack=True, dur=0.3, fade=0.1)
put(W, e['spin1'] - 0.2, oar(50), -21, 0)
put(W, e['rim0'], S('scrape', 0.9), -19, 0, dur=0.7, fade=0.25)
put(W, e['rim0'] + 0.55, S('thud', 1.2), -20, 0, crack=True, dur=0.4, fade=0.15)
lawn = e['spin1'] + (8.1 - 3.9) / 3.0                                                            # the hull leaves the rim for the grass
for k, t0 in enumerate(np.arange(e['rim0'] + 0.75, DUR - 0.4, 0.8)):                           # rackets scraping stone, then grass
    put(W, t0, S('scrape', 1.5 + 0.1 * (k % 2)), -26 - 0.5 * k, (-0.3, 0.3)[k % 2], dur=0.35, fade=0.12) if t0 < lawn else put(W, t0, grass(0.5, k), -22 - 0.5 * k, (-0.3, 0.3)[k % 2])
put(W, lawn, S('thud', 1.4), -23, 0, crack=True, dur=0.35, fade=0.12)

# ------------------------------------------------------------------------------------------- narration (dry)
# ------------------------------------------------------------------------------------------- narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)


# ------------------------------------------------------------------------------------------- music
src = pathlib.Path(f'{CS}/assets/music/rowed_four_thousand_miles/bed_a.mp3')
mus = load(src) if src.exists() else None
if mus is not None:
    def seg(t0, t1, s_off, fi=0.04, fo=0.04, g=0.0, filt=None):
        a = mus[int(s_off * SR):int((s_off + t1 - t0) * SR)]
        if len(a):
            put(M, t0, a * env(len(a), fi, fo), g, fade=0, filt=filt)
    ML = len(mus) / SR
    seg(0.0, e['s1'] - 0.08, 0.0, 0.02, 0.15)
    # the flashback: the same song, softer and duller (a memory)
    seg(e['s1'] - 0.08, e['s8'], e['s1'] - 0.08, 0.15, 0.1, -2, lambda x: lp(x, 2600))
    seg(e['s8'], e['round'] + 0.02, e['s8'], 0.1, 0.01)                          # cuts dead on "round"
    seg(e['s17'] - 0.3, DUR, ML - (DUR - e['s17'] + 0.3), 0.6, 0.6, -1)            # back with the song's own ending
    vv = np.abs(V).max(axis=1)
    k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
    on = (vv > 0.02).astype(float)
    a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
    g = np.empty(N); y = 0.0
    for i in range(N):
        x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
    M *= (1 - g * (1 - db(-7)))[:, None]
    M *= db(-15)
else:
    print('no music bed: mixing without it')

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS, music {"yes" if mus is not None else "no"}')
