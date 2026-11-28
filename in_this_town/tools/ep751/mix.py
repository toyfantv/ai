#!/usr/bin/env python3
"""ep751 (remake of RelatableDZack's "What to do if your neighbour builds a nuclear power plant"): the sound design and the
mix on the output timeline, from the director's events (build/ep751/events.json) and the narration (build/ep751/voice).

World sound: ProSoundEffects from Roblox's licensed library (crash-sandbox assets/sfx/fight001/<id>.ogg), CC0 meme stings
(crash-sandbox assets/sfx/memes, see its INDEX.md) and a few synthesised pieces (the clipper's buzz, footsteps, a breeze,
hoof clops, the whisper's air). Music: a Lyria clip (crash-sandbox assets/music/nuclear_neighbour/bed_a.*), ducked under the
narrator, cut by the record scratch into the "mistake" limbo, back after it, drained for the horse reveal.

    python tools/ep751/mix.py      -> build/ep751/mix.wav (48 kHz stereo float, before loudness)
"""
import glob
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
SFX = f'{CS}/assets/sfx/fight001'
MEME = f'{CS}/assets/sfx/memes'
D = 'build/ep751'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(751)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(i, rate=1.0):
    k = (i, rate)
    if k not in _c:
        _c[k] = load(f'{SFX}/{i}.ogg' if isinstance(i, int) else f'{MEME}/{i}.wav', rate)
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
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N:
        return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------------------------------- synthesised pieces
def clipper(d):
    """hair clippers: a 120 Hz buzz rich in odd harmonics, a little wobble, band-limited like a small motor"""
    t = np.arange(int(d * SR)) / SR
    f = 120 * (1 + 0.006 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.6 + np.sin(3 * ph) * 0.3 + 0.15 * rng.standard_normal(len(t))
    x = bp(x, 250, 5000) * (0.85 + 0.15 * np.sin(2 * np.pi * 3.1 * t))
    x = np.stack([x, x], 1)
    return x / np.abs(x).max() * env(len(t), 0.05, 0.12)


def step(k, bright=1.0):
    """one shoe on pavement: a short low thump plus a scuff"""
    n = int(0.16 * SR); tt = np.arange(n) / SR
    th = np.sin(2 * np.pi * (95 + 20 * k % 3) * tt) * np.exp(-tt / 0.025)
    sc = bp(rng.standard_normal(n), 900, 4000 * bright) * np.exp(-tt / 0.03) * 0.5
    x = th + sc
    return np.stack([x, x], 1) / np.abs(x).max()


def clop():
    """a hoof on a roof: a hollow knock"""
    n = int(0.2 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 420 * tt) + 0.6 * np.sin(2 * np.pi * 690 * tt)) * np.exp(-tt / 0.03) + bp(rng.standard_normal(n), 1500, 6000) * np.exp(-tt / 0.008) * 0.6
    return np.stack([x, x], 1) / np.abs(x).max()


def breeze(d):
    x = noise(d, 300, 2500)
    sw = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * np.arange(len(x)) / SR + 1.0)[:, None]
    return x * sw * env(len(x), 0.6, 0.6)


def birds(d):
    """a couple of little chirps far off (a quiet garden before the plant)"""
    x = np.zeros((int(d * SR), 2))
    for _ in range(9):
        i = rng.integers(0, len(x) - 9000); n = int(rng.uniform(0.05, 0.11) * SR); tt = np.arange(n) / SR
        f0 = rng.uniform(2800, 4200); ch = np.sin(2 * np.pi * np.cumsum(f0 + 1800 * np.sin(np.pi * tt / tt[-1])) / SR) * np.hanning(n)
        p = rng.uniform(-0.6, 0.6)
        x[i:i + n, 0] += ch * (1 - p) * 0.5; x[i:i + n, 1] += ch * (1 + p) * 0.5
    return x


# ------------------------------------------------------------------------------------------- sample ids (fight001 INDEX)
RUMB1, RUMB2, DEEP, RDEBRIS = 9112775165, 9112775181, 9125484367, 9118586292
MET4, WOOD5, PAPER, WH1, WH4, WHRISE = 9116546593, 9120961933, 9117232280, 9120718279, 9120716440, 9120733055

# 0 - s3: the garden; the plant erupts on "nuclear"
put(W, 0.0, birds(5.6), -26, fade=0.8)
put(W, 0.0, breeze(5.8), -30)
put(W, E['nuclear'] - 0.35, S(WHRISE), -16, 0, dur=0.5, fade=0.15, fin=0.1)
put(W, E['nuclear'], S('vine_boom'), -5, 0, crack=True, fade=0.6)
put(W, E['nuclear'], S(RUMB1, 0.85), -6, 0, dur=4.0, fade=1.8, filt=lambda x: lp(x, 900))
put(W, E['nuclear'] + 0.12, S(RDEBRIS), -16, 0.3, dur=2.0, fade=0.9)
put(W, E['rise'][1], S(DEEP, 0.9), -12, 0, crack=True, dur=2.0, fade=1.0)
# the shave: clippers on, buzzing across the scalp, off
put(W, E['shave'][0] - 0.12, clipper(E['shave'][1] - E['shave'][0] + 0.3), -15, -0.1)
put(W, E['shave'][0] - 0.15, S('whip_crack'), -22, 0, crack=True, dur=0.4, fade=0.15, filt=lambda x: hp(x, 800))
# "This is a mistake": the scratch stops everything, the red X lands with a buzzer
put(W, E['s3'] - 0.05, S('record_scratch'), -7, 0, crack=True)
put(W, E['mistake'], S('wrong_buzzer_short'), -11, 0, crack=True)
put(W, E['mistake'], S(DEEP), -14, 0, crack=True, dur=1.2, fade=0.6, filt=lambda x: lp(x, 200))
# the mailbox: the door creaks open, the fish goes in, clank
put(W, E['put'] - 0.1, S(MET4, 1.25), -24, 0.2, src=0.0, dur=0.5, fade=0.2, filt=lambda x: hp(x, 1500))
put(W, E['fish'] + 0.05, S('squeak'), -18, 0.15, crack=True)
put(W, E['mailbox'] + 0.15, S(MET4), -13, 0.2, crack=True, dur=1.0, fade=0.5)
# walking backwards down the street: steps (a hair too fast: he is going backwards)
t = E['walk'] - 0.05; k = 0
while t < E['s6'] - 0.1:
    put(W, t, step(k), -17 - (k % 2) * 2, (-0.15, 0.15)[k % 2], fade=0.02); t += 0.36; k += 1
put(W, E['s5'], breeze(E['s6'] - E['s5'] + 0.3), -32)
# the clinic door: wood + a shop bell
put(W, E['s6'] - 0.05, S(WOOD5), -16, -0.2, crack=True, dur=0.7, fade=0.3)
put(W, E['s6'], S('ding'), -16, 0.2, crack=True)
# the whisper: room air, a breath before "tuesday"
put(W, E['s6b'], noise(E['s7'] - E['s6b'], 200, 900) * 0.4, -34, fade=0.4, fin=0.3)
put(W, E['tues'] - 0.12, noise(0.7, 1800, 7000) * env(int(0.7 * SR), 0.25, 0.4), -26, 0.1)
# the dentist whispers back ... "you are now the dentist": the transformation
put(W, E['whispers'] - 0.1, noise(0.8, 1800, 7000) * env(int(0.8 * SR), 0.3, 0.45), -26, -0.1)
put(W, E['now'] - 0.45, S(WHRISE), -13, 0, dur=0.5, fade=0.1, fin=0.05)
put(W, E['now'], S('sparkle'), -9, 0, crack=True)
put(W, E['now'], S('boom_808'), -13, 0, crack=True)
put(W, E['now'] + 0.05, S('angelic_choir'), -17, 0, crack=True, dur=1.4, fade=0.8)
# the task sheet: a whoosh in, paper
put(W, E['s8'] - 0.25, S(WH1), -15, 0, dur=0.6, fade=0.2)
put(W, E['s8'] + 0.05, S(PAPER), -14, 0, dur=1.2, fade=0.5)
# back in the yard; the horse on the roof, then the drain on "house."
put(W, E['s9'], birds(3.4), -28, fade=0.6)
put(W, E['s9'], breeze(DUR - E['s9']), -31)
for k, dt in enumerate((0.25, 0.55, 1.4, 1.62)):
    put(W, E['s10'] + dt, clop(), -20 - k, 0.25, fade=0.03)
put(W, E['house'], S('vine_boom_alt'), -6, 0, crack=True, fade=0.8)

# ------------------------------------------------------------------------------------------- narration (dry, forward)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music
src = sorted(glob.glob(f'{CS}/assets/music/nuclear_neighbour/bed_a.*'))
if src:
    mus = load(src[0])
    def seg(t0, t1, s_off, fi, fo, g=0.0):
        a = mus[int(s_off * SR):int((s_off + t1 - t0) * SR)]
        put(M, t0, a * env(len(a), fi, fo), g, fade=0)
    seg(0.0, E['s3'] - 0.02, 0.0, 0.05, 0.04)                       # cut by the record scratch
    seg(E['s4'] - 0.1, E['house'] - 0.05, E['s3'] - 0.02 + 0.4, 0.35, 0.25)   # back after the limbo, out before the reveal
    # under the narrator: -7 dB while he speaks (60 ms attack, 300 ms release)
    vv = np.abs(V).max(axis=1)
    k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
    on = (vv > 0.02).astype(float)
    a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
    g = np.empty(N); y = 0.0
    for i in range(N):
        x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
    M *= (1 - g * (1 - db(-7)))[:, None]
    M *= db(-13)
else:
    print('no music bed yet: mixing without it')

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS, music {"yes" if src else "no"}')
