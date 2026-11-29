#!/usr/bin/env python3
"""ep766 (UNH-007 "Your Crush Looks Up in Ten Seconds"): the sound design and the mix on the output timeline, from the
director's events (build/ep766/events.json, written by render.js) and the narration (build/ep766/voice).

The script's sound: a light café bed (Lyria 3 pro, crash-sandbox assets/music/crush_looks_up/bed_a.mp3) that slows down
and drops in pitch like tape when time slows (6.8 s), stays slowed until "Zero", then snaps back with the colour; out for
the silent climax. The clock tick is the spine: one loud tick at frame 0, stretched ticks between, the same loud tick at 0.
Effects: the umbrella fwump, flutter growing to a roar of wings, a whistle and a tiny fanfare, a deep boom, the wave crash,
a falling whistle, a splash. Babble blips for the animals. No laugh track, no meme sounds.
World sound: ProSoundEffects from Roblox's library (assets/sfx/fight001 in crash-sandbox, build/ep766/sfx via fetch.py)
and synthesised pieces (wings, flip-clock flaps, the whistle, the fanfare, blips, the falling whistle, the burner).

    python tools/ep766/fetch.py; python tools/ep766/mix.py      -> build/ep766/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
CS = 'D:/Claude/crash-sandbox'
SFX = f'{CS}/assets/sfx/fight001'
D = 'build/ep766'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(766)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(i, rate=1.0):
    k = (i, rate)
    if k not in _c:
        _c[k] = load(f'{D}/sfx/{i[1:]}.wav' if isinstance(i, str) else f'{SFX}/{i}.ogg', rate)
    return _c[k]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1)
def norm(x): return x / (np.abs(x).max() + 1e-9)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2)); A = np.zeros((N, 2))   # world, voice, music, ambience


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
    if i < 0:
        seg = seg[-i:]; n = len(seg); i = 0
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


def verb(a, t60=1.6, mix=0.35):
    """a small synthetic room/plate tail (decaying noise impulse)"""
    n = int(t60 * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * tt / t60)[:, None]
    ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(a[:, c], ir[:, c]) for c in range(2)], 1)
    out = np.zeros_like(wet); out[:len(a)] += a * (1 - mix); out += wet * mix * 3
    return out


# ------------------------------------------------------------------------------------------- synthesised pieces
def tick(rate=1.0, loud=True):
    """the clock tick: the sample's first transient (tick, not tock); stretched = slowed down with a long tail"""
    a = S('@tick', rate)
    s0 = onset(a); n = int((0.16 / rate) * SR)
    x = a[s0:s0 + n].copy() * env(n, 0.001, 0.05 / rate)
    if loud:
        nn = int(0.12 * SR); tt = np.arange(nn) / SR
        body = st(np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt / 0.012) + 0.6 * np.sin(2 * np.pi * 150 * tt) * np.exp(-tt / 0.03))
        y = np.zeros((max(n, nn), 2)); y[:n] += norm(x); y[:nn] += body * 0.5; x = y
    return norm(verb(norm(x), 0.9 / rate ** 0.5, 0.25 if rate >= 1 else 0.45))


def flap(k=0, rate=1.0):
    """one split-flap card falling: a light plastic clack"""
    n = int(0.09 / rate * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 1500 * rate, 7000) * np.exp(-tt / (0.006 / rate)) + 0.6 * np.sin(2 * np.pi * (900 + 70 * (k % 3)) * rate * tt) * np.exp(-tt / (0.015 / rate))
    return norm(st(x))


def wings(d, layers=6, lo=500, hi=5000, rate=(14, 26), seed=0):
    """a flutter of wings: band-passed noise chopped by wing beats, several flyers out of phase"""
    r = np.random.default_rng(seed); n = int(d * SR); tt = np.arange(n) / SR
    x = np.zeros((n, 2))
    for i in range(layers):
        f = r.uniform(*rate) * (1 + 0.04 * np.sin(2 * np.pi * r.uniform(0.2, 0.7) * tt + r.uniform(0, 6)))
        ph = 2 * np.pi * np.cumsum(f) / SR + r.uniform(0, 6)
        beat = np.maximum(0, np.sin(ph)) ** r.uniform(2, 5)
        z = bp(r.standard_normal(n), lo * r.uniform(0.8, 1.2), hi * r.uniform(0.8, 1.1)) * beat
        p = r.uniform(-0.8, 0.8)
        x[:, 0] += z * (1 - p) * 0.5; x[:, 1] += z * (1 + p) * 0.5
    return norm(x)


def roar(d, seed=5):
    """a vast roar of wings: many flyers smeared into a rushing body, low wind + paper-thin highs"""
    a = wings(d, 28, 250, 6000, (10, 30), seed) * 0.8
    b = lp(rng.standard_normal((int(d * SR), 2)), 700) ; b = norm(b) * 0.6
    return norm(a + b)


def blip(f0, n_syl, seed, dur=0.09, gap=0.035, shape='sq'):
    """a villager's wordless babble: short pitched syllables, pitch wandering a little"""
    r = np.random.default_rng(seed)
    out = []
    for i in range(n_syl):
        d = dur * r.uniform(0.75, 1.25); n = int(d * SR); tt = np.arange(n) / SR
        f = f0 * r.choice([1.0, 1.12, 1.25, 0.9, 1.33]) * (1 + 0.15 * tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.tanh(3 * np.sin(ph)) if shape == 'sq' else np.sin(ph) + 0.4 * np.sin(2 * ph)
        x = bp(x, 300, 4200) * np.hanning(n) ** 0.6
        out.append(x); out.append(np.zeros(int(gap * r.uniform(0.6, 1.4) * SR)))
    return norm(st(np.concatenate(out)))


def hoo():
    """the owl: a soft low two-note hoo"""
    out = []
    for f, d in ((392, 0.16), (330, 0.28)):
        n = int(d * SR); tt = np.arange(n) / SR
        out.append((np.sin(2 * np.pi * f * tt) + 0.15 * np.sin(4 * np.pi * f * tt)) * np.hanning(n) ** 0.7); out.append(np.zeros(int(0.05 * SR)))
    return norm(st(lp(np.concatenate(out), 2000)))


def whistle(d=0.32):
    """a referee's pea whistle: ~2.9 kHz with the pea's fast warble"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 2900 * (1 + 0.035 * np.sign(np.sin(2 * np.pi * 34 * tt)) * 0.5 + 0.02 * np.sin(2 * np.pi * 34 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * env(n, 0.01, 0.06)[:, 0] + bp(rng.standard_normal(n), 2000, 7000) * 0.12
    return norm(st(x))


NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)


def brass_note(f, d, bright=9):
    n = int(d * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * h * f * tt * (1 + 0.003 * np.sin(2 * np.pi * 5.5 * tt))) / h ** 0.9 for h in range(1, bright))
    return lp(x, 2600) * np.minimum(1, tt / 0.03) * np.exp(-tt / (0.9 * d + 0.1))


def fanfare():
    """a tiny fanfare: two short pickups and a held chord, small and bright (a toy trumpet trio)"""
    seq = [(0.0, [72], 0.12), (0.14, [72], 0.12), (0.28, [72, 76, 79], 0.75)]
    out = np.zeros(int(1.3 * SR))
    for t0, ms, d in seq:
        x = sum(brass_note(NOTE(m), d) for m in ms)
        i = int(t0 * SR); out[i:i + len(x)] += x
    return norm(st(out))


def fall_whistle(d):
    """a falling whistle: a slide down from high to low"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 2200 * (420 / 2200) ** (tt / d)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.006 * np.sin(2 * np.pi * 6 * tt))) / SR
    x = (np.sin(ph) + 0.1 * np.sin(2 * ph)) * env(n, 0.05, 0.02)[:, 0]
    return norm(st(x))


def cloth_whoosh(d, up=False):
    """a canopy snapping shut / open: a cloth whoosh with a soft thump at the end"""
    n = int(d * SR); tt = np.arange(n) / SR
    sw = (tt / d) if not up else 1 - tt / d
    x = bp(rng.standard_normal(n), 250, 3500) * (sw ** 2.2)
    m = int(0.25 * SR); u = np.arange(m) / SR
    th = np.sin(2 * np.pi * 75 * u) * np.exp(-u / 0.05)
    y = np.zeros(n + m); y[:n] += x * 0.7
    if not up:
        y[n - int(0.01 * SR):n - int(0.01 * SR) + m] += th
    else:
        y[:m] += th * 0.8
    return norm(st(y))


def wheels(d):
    """a patio heater wheeled over the paving: a low roll with little squeaks"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 300) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt) ** 2)
    for k in range(int(d * 2.5)):
        j = int(rng.uniform(0, d - 0.15) * SR); m = int(0.1 * SR); u = np.arange(m) / SR
        x[j:j + m] += 0.3 * np.sin(2 * np.pi * rng.uniform(1800, 2600) * u) * np.hanning(m)
    return norm(st(x)) * env(n, 0.15, 0.2)


def burner(d):
    """the heater's flame: a gas whoomp, then a steady soft roar"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal((n, 2)), 900) * (0.35 + 0.65 * np.exp(-tt / 0.25))[:, None]
    m = int(0.4 * SR); u = np.arange(m) / SR
    x[:m] += st(np.sin(2 * np.pi * 60 * u) * np.exp(-u / 0.1)) * 1.2
    return norm(x) * env(n, 0.02, 0.4)


def gull(seed):
    r = np.random.default_rng(seed)
    out = []
    for _ in range(r.integers(2, 4)):
        d = r.uniform(0.18, 0.3); n = int(d * SR); tt = np.arange(n) / SR
        f = 1500 + 900 * np.sin(np.pi * tt / d) - 600 * tt / d
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sign(np.sin(3 * ph))) * np.hanning(n)
        out.append(bp(x, 900, 6000)); out.append(np.zeros(int(r.uniform(0.04, 0.1) * SR)))
    return norm(st(np.concatenate(out)))


def step(k):
    n = int(0.14 * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * (110 + 15 * (k % 3)) * tt) * np.exp(-tt / 0.02) + bp(rng.standard_normal(n), 900, 3500) * np.exp(-tt / 0.025) * 0.5
    return norm(st(x))


def scribble(d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 2500, 8000) * (0.3 + 0.7 * np.abs(np.sin(2 * np.pi * 6 * tt)) ** 2)
    return norm(st(x)) * env(n, 0.03, 0.08)


def loop(a, d):
    n = int(d * SR); reps = int(np.ceil(n / len(a))) + 1
    return np.concatenate([a] * reps)[:n]


SUB1, PAPER, WOOD5, WHGIANT, WHRISE, RUMB2, CRACK = 9119661511, 9117232280, 9120961933, 9120727699, 9120733055, 9112775181, 9126083958
SLOW, ZERO, END = E['slow'], E['zero'], DUR

# ------------------------------------------------------------------------------------------- ambience: the sea, slowed with time
harb = S('@harbor'); harb_slow = S('@harbor', 0.55)
put(A, 0.0, loop(harb, SLOW + 0.4), -17, fade=0.4)                                            # the terrace by the sea
put(A, SLOW, loop(harb_slow, ZERO - SLOW + 0.1), -25, fin=0.4, fade=0.05, filt=lambda x: lp(x, 700))   # time slowed: muffled, low
put(A, ZERO, loop(harb, END - ZERO), -17, fin=0.02, fade=0.6)
put(W, 1.7, gull(3), -24, 0.5, fade=0.05)
put(W, 4.9, gull(4), -26, -0.4, fade=0.05)
put(W, SLOW - 0.35, gull(5), -23, 0.3, dur=0.5, fade=0.02)                                   # a gull cut off as time slows...
put(W, SLOW + 0.1, S('@sparkle', 0.5), -40, 0, dur=1.2, fade=0.6)
nn = int(1.4 * SR); g5 = gull(5)
put(W, SLOW + 0.15, np.repeat(g5, 3, axis=0)[:nn] * 0.8, -27, 0.3, fade=0.6, filt=lambda x: lp(x, 1200))   # ...and stretched
put(W, ZERO + 0.3, gull(6), -22, -0.3, fade=0.05)
put(W, ZERO + 2.9, gull(7), -25, 0.5, fade=0.05)

# ------------------------------------------------------------------------------------------- the clock: the spine
put(W, 0.0, tick(1.0), -8, 0.1, fade=0.1)                                                     # one loud tick at frame 0
put(W, SLOW - 0.02, tick(0.45, False), -14, 0.1, fade=0.3)                                    # the stretched tick: time slows
for tt in (E['flip9'][0] + 0.05,):
    put(W, tt, flap(0, 0.35), -16, 0.1, fade=0.1)                                             # the slow flip to 9
put(W, E['flip9'][1] - 0.05, flap(1, 0.5), -18, 0.1, fade=0.1)
# stretched ticks between (quiet, under the narration, every ~3.2 s of slowed time), not inside the silent climax
t = SLOW + 3.6
while t < ZERO - 0.8:
    if not (E['vortex'] - 0.6 < t < E['heater']):
        put(W, t, tick(0.45, False), -24, 0.1, fade=0.3)
    t += 3.25
for k in range(3):
    put(W, E['six'] + k * 0.1, flap(k), -14, 0.1, fade=0.03)
    put(W, E['three'] + k * 0.1, flap(k + 3), -14, 0.1, fade=0.03)
put(W, ZERO, tick(1.0), -8, 0.1, fade=0.1)                                                    # the same loud tick at 0
for k in range(3):
    put(W, ZERO + 0.02 + k * 0.08, flap(k + 6), -17, 0.1, fade=0.03)
put(W, ZERO - 0.05, S('@sparkle'), -27, 0, dur=2.0, fade=1.0)                                 # the colour floods back

# ------------------------------------------------------------------------------------------- the opening: three butterflies, the napkin
put(W, 0.2, wings(2.2, 3, 1200, 6000, (18, 26), 1), -36, -0.2, fade=0.6, fin=0.3)
# ------------------------------------------------------------------------------------------- the umbrella
put(W, E['shut'] - 0.18, cloth_whoosh(0.2), -9, -0.1, fade=0.05)                             # the fwump
put(W, E['shut'] - 0.1, S('@clothes'), -19, -0.1, crack=True, dur=0.6, fade=0.2)
put(W, E['shut'] + 0.05, S(WOOD5, 1.4), -24, -0.1, crack=True, dur=0.3, fade=0.1)             # the frame's ribs clack
t = E['bob'] + 0.35; k = 0
while t < E['pop'] - 0.15:                                                                      # the barista's soft steps
    put(W, t, step(k), -30, 0.2, fade=0.02); t += 0.33; k += 1
put(W, E['pop'] - 0.02, cloth_whoosh(0.22, up=True), -11, -0.1, fade=0.05)                    # popped open
put(W, E['pop'], S('@clothes', 1.2), -20, -0.1, crack=True, dur=0.5, fade=0.2)
put(W, E['pop'] + 0.05, wings(1.6, 8, 700, 6000, (16, 26), 2), -17, -0.1, fin=0.05, fade=0.9)   # the puff of butterflies
put(W, E['pop'] + 0.45, blip(330, 3, 11, 0.075), -19, 0.2, fade=0.02)                         # the barista, pleased

# ------------------------------------------------------------------------------------------- butterflies: the stream, the swirl, the words
put(W, E['stream'], wings(E['swirl'] - E['stream'] + 0.5, 10, 600, 6000, (16, 28), 3) * env(int((E['swirl'] - E['stream'] + 0.5) * SR), 0.3, 0.3), -18, 0, fade=0.2)
put(W, E['forty'] - 0.3, roar(2.0, 4) * env(int(2.0 * SR), 0.8, 0.8), -20, 0, fade=0.5)     # forty thousand
bedd = E['vortex'] - E['swirl']
put(W, E['swirl'], wings(bedd, 14, 400, 5000, (12, 24), 6) * env(int(bedd * SR), 0.5, 0.4), -27, 0, fade=0.3)   # the swarm overhead
for k, tt in enumerate((E['hi'] + 0.1, E['lines'] + 0.1, E['lines'] + 0.8, E['lines'] + 1.4, E['big'])):
    put(W, tt, wings(1.0, 10, 800, 6000, (18, 28), 20 + k) * env(int(1.0 * SR), 0.2, 0.6), -22, 0, fade=0.3)   # words snapping in
put(W, E['lift'], wings(E['liftTop'] - E['lift'] + 0.5, 16, 300, 5000, (12, 22), 30) * env(int((E['liftTop'] - E['lift'] + 0.5) * SR), 0.4, 0.4), -17, 0, fade=0.3)
put(W, E['lift'] + 0.1, S(WHRISE, 0.8), -24, 0, dur=2.5, fade=1.0, fin=0.3)                   # a rising flutter

# ------------------------------------------------------------------------------------------- the transfer
put(W, E['eagle'] + 0.1, step(1), -28, -0.3); put(W, E['eagle'] + 0.42, step(2), -28, -0.3)
put(W, E['slap'], S(PAPER), -13, 0, crack=True, dur=0.45, fade=0.2)                           # the form slapped down
put(W, E['slap'], S(WOOD5, 1.1), -15, 0, crack=True, dur=0.3, fade=0.1)
put(W, E['slap'] + 0.05, blip(210, 3, 21, 0.08), -17, -0.2, fade=0.02)                        # the eagle, gruff
put(W, E['sign'][0], scribble(E['sign'][1] - E['sign'][0]), -23, 0.1)
put(W, E['whistle'] - 0.05, whistle(0.3), -17, -0.2, fade=0.04)                               # the whistle blip
put(W, E['up1'] + 0.32, fanfare(), -16, 0, fade=0.2)                                           # a tiny fanfare

# ------------------------------------------------------------------------------------------- the promenade, the owl
for k, (f, sd) in enumerate(((520, 41), (440, 42), (300, 43))):
    put(W, E['marry'] - 0.9 + k * 0.32, blip(f, 2, sd, 0.07), -21, (-0.4, 0.4, 0.1)[k], fade=0.02)
put(W, E['paper'], S(PAPER, 1.15), -19, 0.2, dur=0.6, fade=0.2)
put(W, E['paper'] + 0.45, hoo(), -18, 0.2, fade=0.03)

# ------------------------------------------------------------------------------------------- CLIMAX: the vortex, the heart, the eclipse
vd = E['hold'] - E['vortex'] + 0.05
put(W, E['vortex'] - 0.2, roar(vd + 0.2, 7) * np.linspace(0.35, 1, int((vd + 0.2) * SR))[:, None], -9, 0, fade=0.06)   # the roar, cut for the hold
put(W, E['vortex'] - 0.1, S(WHGIANT, 0.85), -15, 0, crack=True, dur=vd, fade=0.1)
put(W, E['hold'], noise(E['slide'] - E['hold'], 5500, 7000) * 0.3, -42, 0, fin=0.05, fade=0.05)   # half a second of stillness
put(W, E['slide'], S(WHRISE, 0.7), -16, 0, dur=E['ecl'] - E['slide'] + 0.05, fade=0.05, fin=0.2)   # the heart slides across the sun
put(W, E['ecl'], S(SUB1), -5, 0, crack=True, dur=3.0, fade=1.5)                               # a deep boom
put(W, E['ecl'], S('@boomd'), -8, 0, crack=True, dur=3.0, fade=1.4)
put(W, E['ecl'], S(CRACK), -16, 0, crack=True, dur=1.0, fade=0.5)
put(W, E['ecl'] + 0.08, S('@sparkle'), -16, 0, dur=4.0, fade=1.6)                             # the shockwave of glittering scales
put(W, E['unfreeze'], S('@splash', 0.75), -10, 0.2, crack=True, dur=3.4, fade=1.4, filt=lambda x: lp(x, 2500))   # the wave crashes
put(W, E['unfreeze'] + 0.05, S(RUMB2), -18, 0.2, dur=2.0, fade=1.0, filt=lambda x: lp(x, 600))
put(W, E['ecl'] + 0.5, wings(5.0, 18, 300, 4000, (10, 20), 9) * env(int(5.0 * SR), 1.0, 2.0), -27, 0, fade=0.5)   # the heart holds, far up
# ------------------------------------------------------------------------------------------- the heater
put(W, E['heater'] - 0.6, wheels(1.25), -21, 0.3)
put(W, E['lit'] - 0.05, S('@click'), -20, 0.3, crack=True, dur=0.3, fade=0.1)
put(W, E['lit'], burner(END - E['lit']), -25, 0.3, fade=0.5)
put(W, E['lit'] + 0.05, blip(330, 2, 61, 0.075), -19, 0.2, fade=0.02)                         # the barista, kindly

# ------------------------------------------------------------------------------------------- the wave back, the burst, the drop, the splash
put(W, E['s19'], wings(E['burst'] - E['s19'], 14, 300, 4500, (10, 20), 12) * env(int((E['burst'] - E['s19']) * SR), 0.5, 0.1), -26, 0, fade=0.05)
put(W, E['burst'], roar(1.8, 13) * env(int(1.8 * SR), 0.01, 1.4), -11, 0, fade=0.3)          # the heart bursts
put(W, E['burst'], S(WHGIANT), -17, 0, crack=True, dur=1.2, fade=0.6)
fd = E['splash'] - E['drop']
put(W, E['drop'], fall_whistle(fd), -15, 0, fade=0.02)                                         # a whistle of falling
put(W, E['splash'] - 0.01, S('@splash'), -6, 0, crack=True, dur=3.5, fade=1.5)                 # a tall white splash
put(W, E['splash'], S(SUB1, 1.4), -16, 0, crack=True, dur=1.2, fade=0.6)
put(W, E['splash'] + 0.4, noise(2.2, 1500, 8000) * env(int(2.2 * SR), 0.05, 1.8), -30, 0)    # the spray falling back
put(W, E['s20'] + 0.2, wings(0.9, 1, 1400, 6000, (20, 24), 14) * env(int(0.9 * SR), 0.2, 0.5), -30, 0.1)   # one butterfly lands

# ------------------------------------------------------------------------------------------- narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music: the café bed, tape-slowed with time
mus = load(f'{CS}/assets/music/crush_looks_up/bed_a.mp3')
tt = np.arange(N) / SR
rate = np.ones(N)
rs = 0.62
k1 = (tt >= SLOW) & (tt < SLOW + 0.7); rate[k1] = 1 - (1 - rs) * ((tt[k1] - SLOW) / 0.7) ** 0.7
rate[(tt >= SLOW + 0.7) & (tt < ZERO)] = rs
k2 = (tt >= ZERO) & (tt < ZERO + 0.12); rate[k2] = rs + (1 - rs) * (tt[k2] - ZERO) / 0.12
OFF = 2.0                                                                                       # skip the song's intro
pos = OFF * SR + np.concatenate([[0], np.cumsum(rate)[:-1]])
src = np.arange(len(mus))
bed = np.stack([np.interp(pos, src, mus[:, c]) for c in range(2)], 1)
slowk = np.clip((tt - SLOW) / 0.7, 0, 1) * (tt < ZERO)
bed = bed * (1 - slowk[:, None]) + lp(bed, 1600) * slowk[:, None]                              # a little duller while slowed
gm = np.ones(N)
gm *= np.clip((E['vortex'] - 0.15 - tt) / 0.35, 0, 1) + np.clip((tt - E['heater'] + 0.1) / 0.7, 0, 1) * (tt > E['heater'] - 0.1)   # out for the silent climax
dip = np.clip(np.minimum((tt - (E['burst'] - 0.1)) / 0.2, ((E['s20'] - 0.1) - tt) / 0.4), 0, 1)
gm *= 1 - dip * (1 - db(-14))                                                                    # the fall and the splash
gm *= np.clip((END - tt) / 1.2, 0, 1)
M += bed * gm[:, None]
# under the narrator: -7 dB while he speaks (60 ms attack, 300 ms release)
vv = np.abs(V).max(axis=1)
kk = int(0.02 * SR); vv = np.convolve(vv, np.ones(kk) / kk, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-7)))[:, None]
M *= db(-15)

OUT = W + V + M + A
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
