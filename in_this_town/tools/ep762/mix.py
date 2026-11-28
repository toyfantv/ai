#!/usr/bin/env python3
"""ep762 (UNH-003 "In the Event of a Pop Quiz"): the sound design and the mix on the output timeline, from the director's
events (build/ep762/events.json, written by render.js) and the narration (build/ep762/voice).

World sound: ProSoundEffects from Roblox's licensed library (crash-sandbox assets/sfx/fight001/<id>.ogg) and synthesised
pieces (the two-tone cabin chime, the mask panels and cords, the elastic snap, the villagers' wordless blips, cabin hum,
gulls, sea). No meme sounds, no laugh track (the script). Music: a synthesised light orchestral swell for the takeoff and
the landing only, each cut dead (the script); the briefing runs on cabin ambience.

    python tools/ep762/mix.py      -> build/ep762/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
SFX = f'{CS}/assets/sfx/fight001'
D = 'build/ep762'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(762)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(i, rate=1.0):
    k = (i, rate)
    if k not in _c:
        _c[k] = load(f'{SFX}/{i}.ogg', rate)
    return _c[k]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)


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


def st(x): return np.stack([x, x], 1)
def norm(x): return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------------------------------- synthesised pieces
def chime():
    """the airline cabin chime: two soft bell tones, high then low (bing - bong)"""
    out = np.zeros(int(2.2 * SR))
    for t0, f in ((0.0, 987.8), (0.55, 784.0)):
        n = int(1.6 * SR); tt = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / 0.25) + 0.12 * np.sin(2 * np.pi * 3.01 * f * tt) * np.exp(-tt / 0.12))
        x *= np.exp(-tt / 0.55) * np.minimum(1, tt / 0.004)
        i = int(t0 * SR); out[i:i + n] += x
    return norm(st(out))


def panel(k=0):
    """a mask panel popping open: a small plastic latch click and a flap knock"""
    n = int(0.12 * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 2500, 9000) * np.exp(-tt / 0.004) + 0.7 * np.sin(2 * np.pi * (520 + 60 * (k % 4)) * tt) * np.exp(-tt / 0.02)
    return norm(st(x))


def cord(k=0):
    """the mask falling on its cord: a light plastic cup knock and a rattle at the end of the drop"""
    n = int(0.25 * SR); tt = np.arange(n) / SR
    x = 0.8 * np.sin(2 * np.pi * (300 + 40 * (k % 5)) * tt) * np.exp(-tt / 0.03) + bp(rng.standard_normal(n), 1200, 5000) * np.exp(-tt / 0.05) * 0.4
    return norm(st(x))


def snap():
    """the elastic strap snapping back on the head"""
    n = int(0.22 * SR); tt = np.arange(n) / SR
    tw = np.sin(2 * np.pi * np.cumsum(220 + 900 * np.exp(-tt / 0.02)) / SR) * np.exp(-tt / 0.05)
    x = tw * 0.7 + bp(rng.standard_normal(n), 800, 4000) * np.exp(-tt / 0.006)
    return norm(st(x))


def blip(f0, n_syl, seed, dur=0.09, gap=0.035, shape='sq'):
    """a villager's wordless babble: short pitched syllables (square-ish + formant), pitch wandering a little"""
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


def clunk():
    """a landing-gear wheel folding into the body: a heavy steel clunk"""
    a = S(9116546593, 0.7)[:int(0.6 * SR)]
    n = int(0.35 * SR); tt = np.arange(n) / SR
    th = st(np.sin(2 * np.pi * 70 * tt) * np.exp(-tt / 0.06))
    b = np.zeros((max(len(a), n), 2)); b[:len(a)] += norm(a) * 0.6; b[:n] += th
    return norm(b)


def whine(d, f0=380, f1=1400):
    """the engines spooling up: a rising turbine whine with air"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = f0 + (f1 - f0) * (tt / d) ** 1.6
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.3 * np.sin(2 * ph + 0.3) + 0.2 * np.sin(3.02 * ph)
    x = x * 0.5 + bp(rng.standard_normal(n), 500, 5000) * (tt / d) * 0.5
    return norm(st(x)) * env(n, 0.3, 0.15)


def hum(d):
    """cabin ambience: the engine's low hum, a little road / air hiss"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = 0.6 * np.sin(2 * np.pi * 58 * tt) + 0.3 * np.sin(2 * np.pi * 116.5 * tt) + 0.2 * np.sin(2 * np.pi * 174 * tt)
    x *= 1 + 0.08 * np.sin(2 * np.pi * 0.7 * tt)
    h = bp(rng.standard_normal(n), 150, 900) * 0.5
    return norm(st(x + h))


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


def waves(d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal((n, 2)), 1400) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * tt) ** 2)[:, None]
    return norm(x) * env(n, 0.4, 0.4)


def step(k):
    n = int(0.14 * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * (110 + 15 * (k % 3)) * tt) * np.exp(-tt / 0.02) + bp(rng.standard_normal(n), 900, 3500) * np.exp(-tt / 0.025) * 0.5
    return norm(st(x))


def rung(k):
    """a foot on a wooden ladder rung"""
    n = int(0.16 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * (240 + 20 * (k % 4)) * tt) + 0.5 * np.sin(2 * np.pi * 610 * tt)) * np.exp(-tt / 0.03) + bp(rng.standard_normal(n), 1200, 5000) * np.exp(-tt / 0.01) * 0.5
    return norm(st(x))


def tray():
    """one cafeteria tray clattering on a table: a bright metal-plastic rattle"""
    out = np.zeros(int(0.9 * SR))
    for i, t0 in enumerate((0.0, 0.11, 0.19, 0.25, 0.3)):
        n = int(0.2 * SR); tt = np.arange(n) / SR
        x = (np.sin(2 * np.pi * 1180 * tt) + 0.7 * np.sin(2 * np.pi * 1730 * tt) + 0.5 * np.sin(2 * np.pi * 2610 * tt)) * np.exp(-tt / 0.05)
        x += bp(rng.standard_normal(n), 2000, 9000) * np.exp(-tt / 0.008)
        j = int(t0 * SR); out[j:j + n] += x * (0.85 ** i)
    return norm(st(out))


NOTES = {'C3': 130.81, 'G3': 196.0, 'C4': 261.63, 'E4': 329.63, 'G4': 392.0, 'C5': 523.25, 'E5': 659.25, 'G5': 783.99,
         'F3': 174.61, 'A3': 220.0, 'F4': 349.23, 'A4': 440.0, 'C2': 65.41, 'F2': 87.31, 'D4': 293.66, 'B3': 246.94}


def strings(chord, d, rise=0.8):
    """a small string section: detuned saws per note, vibrato, low-passed, a crescendo"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.zeros((n, 2))
    for k, nm in enumerate(chord):
        f = NOTES[nm]
        for v in range(5):
            det = f * (1 + rng.uniform(-0.004, 0.004)); vib = 1 + 0.005 * np.sin(2 * np.pi * (5.2 + 0.3 * v) * tt + v)
            ph = 2 * np.pi * np.cumsum(det * vib) / SR + rng.uniform(0, 6)
            s = 2 * ((ph / (2 * np.pi)) % 1) - 1
            p = (v - 2) / 3
            x[:, 0] += s * (1 - p) * 0.5; x[:, 1] += s * (1 + p) * 0.5
    x = lp(x, 2600, 2)
    cres = (tt / d) ** rise
    return norm(x) * (0.15 + 0.85 * cres)[:, None]


def brass(chord, d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.zeros(n)
    for nm in chord:
        f = NOTES[nm]; ph = 2 * np.pi * f * tt
        x += sum(np.sin(h * ph) / h ** 0.9 for h in range(1, 9))
    x = lp(x, 1800, 2) * np.minimum(1, tt / 0.06) * np.exp(-tt / 1.6)
    return norm(st(x))


def timp_roll(d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.zeros(n)
    hits = np.arange(0, d, 0.055)
    for i, h in enumerate(hits):
        j = int(h * SR); m = min(n - j, int(0.3 * SR)); u = np.arange(m) / SR
        x[j:j + m] += np.sin(2 * np.pi * 82 * u) * np.exp(-u / 0.12) * (0.3 + 0.7 * (h / d) ** 2)
    return norm(st(lp(x, 400)))


def cymbal_swell(d):
    n = int(d * SR); tt = np.arange(n) / SR
    x = hp(rng.standard_normal((n, 2)), 3500) * ((tt / d) ** 2.5)[:, None]
    return norm(x)


def swell(d_rise, d_hold, chord_a, chord_b):
    """the light orchestral swell: strings + timpani + cymbal rising for d_rise, a brass-and-strings hit held d_hold"""
    a = strings(chord_a, d_rise, 1.4) * 0.6 + timp_roll(d_rise) * 0.45 + cymbal_swell(d_rise) * 0.25
    b = strings(chord_b, d_hold, 0.01) * 0.6 + brass(chord_b, d_hold) * 0.55
    n = int(0.6 * SR); tt = np.arange(n) / SR
    boom = st(np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / 0.25))
    b[:n] += boom * 0.6
    return np.concatenate([a, b])


# ------------------------------------------------------------------------------------------- sample ids (fight001)
RUMB1, RUMB2, DEEP, RDEBRIS, QDEBRIS = 9112775165, 9112775181, 9125484367, 9118586292, 9114220835
MET1, MET4, MET8, BEND = 9116546325, 9116546593, 9116546968, 9126148043
THUN1, THUN2 = 9120016241, 9120016037
CRACKS = [9126082854, 9126083517, 9126083062, 9126083501, 9126083958]
WH1, WH4, WHGIANT, WHRISE = 9120718279, 9120716440, 9120727699, 9120733055
WINDHOWL, WINDDES, PAPER, WOOD5 = 9113286969, 9114057128, 9117232280, 9120961933
SUB1, GLASS3, ROCK1 = 9119661511, 9114614830, 9125869504

END = DUR
# ------------------------------------------------------------------------------------------- ambience
# the cabin hum under the briefing (to the takeoff), back for the cabin scenes in the air, quieter
put(A, 0.0, hum(E['s6'] + 0.2), -26, fade=0.3)
put(A, E['s6'], noise(E['fold'][0] - E['s6'] + 0.3, 200, 1500) * 0.6, -33, fin=0.2, fade=0.3)    # the street air
put(A, E['s7'] - 0.05, hum(E['s12'] - E['s7']), -24, fade=0.3, filt=lambda x: x + 0.0)
put(A, E['s7'] - 0.05, noise(E['s12'] - E['s7'], 400, 3000), -36, fade=0.3)                         # air rush past the windows
# the island: sea and gulls under the sail, the ladder, the door
put(A, E['sail'], waves(E['cafe'] - E['sail'] + 0.3), -22, fade=0.4)
for k, dt in enumerate((0.3, 1.5, 2.9, 4.6, 6.4, 8.3)):
    put(W, E['sail'] + dt, gull(k + 3), -25 - (k % 3) * 2, (-0.5, 0.3, 0.6, -0.2, 0.1, -0.6)[k], fade=0.05)
# the cafeteria: a room tone
put(A, E['cafe'], noise(END - E['cafe'], 150, 700) * 0.5, -34, fin=0.1, fade=0.05)

# ------------------------------------------------------------------------------------------- frame 0: chime + masks dropping
put(W, 0.0, chime(), -15, 0, fade=0.3)
offs = [(-1.55 + ((i * 7 + 2) * 0.6180339) % 1 * 1.75) for i in range(23)]   # approximate the drop spread; only drops >= 0 are heard
for i, o in enumerate(offs):
    if o >= -0.05:
        put(W, max(0.0, o), panel(i), -24 - (i % 3) * 2, rng.uniform(-0.6, 0.6), fade=0.02)
    put(W, max(0.0, o + 0.4), cord(i), -27 - (i % 4), rng.uniform(-0.6, 0.6), fade=0.02)
# the lead fits her mask, the elastic snaps
put(W, E['masks'] + 0.05, cord(9), -20, -0.1, fade=0.02)
put(W, E['mask'] + 0.42, snap(), -14, -0.05, fade=0.02)
# the substitute's flustered blips (low, gravelly), his tube rattling
put(W, E['alli'] + 0.25, blip(150, 5, 31, 0.085), -15, 0.25, fade=0.02)
put(W, E['minute'] + 0.2, blip(140, 6, 32, 0.08), -16, 0.25, fade=0.02)
put(W, E['alli'] + 0.2, cord(3), -24, 0.3)
# the exits: the horse's glow hums; he nods
put(W, E['horse1'] - 0.05, noise(1.0, 300, 900) * env(int(1.0 * SR), 0.2, 0.5), -30, 0.3)
# the cushions: a pillow squish each insert, the vote counted in blips by the ostrich
for t0 in (E['cushion'] + 0.05, E['hat1'] - 0.1, E['vote'] - 0.05):
    put(W, t0, noise(0.25, 200, 1500) * env(int(0.25 * SR), 0.02, 0.18), -22, 0)
for nn in range(4):
    put(W, E['vote'] - 0.1 + nn * 0.28, blip(520, 1, 40 + nn, 0.08, shape='sine'), -18, 0.2, fade=0.02)
put(W, E['vote'] + 0.05, blip(300, 3, 45, 0.07), -21, -0.3, fade=0.02)
# the driver turns: a seat creak, his cheerful blips with the thumbs-up
put(W, E['s5'] + 0.4, S(WOOD5, 1.3), -26, -0.2, dur=0.4, fade=0.2)
put(W, E['hat2'] + 0.05, blip(330, 5, 51, 0.075), -15, -0.2, fade=0.02)

# ------------------------------------------------------------------------------------------- takeoff (VFX beat 1)
for k, t0 in enumerate((E['fold'][0] + 0.12, E['fold'][0] + 0.32, E['fold'][1] - 0.25, E['fold'][1] - 0.05)):
    put(W, t0, clunk(), -12 - k % 2, (-0.3, 0.3)[k % 2], fade=0.05)
put(W, E['fold'][0], whine(E['lift'] - E['fold'][0] + 0.6), -15, 0, fade=0.2)
put(W, E['lift'] - 0.2, S(WHGIANT), -12, 0, crack=True, dur=2.0, fade=0.8)
put(W, E['lift'] - 0.1, S(WINDHOWL), -18, 0, dur=2.4, fade=1.0, fin=0.3)
put(W, E['lift'], S(RUMB1, 0.8), -13, 0, dur=3.0, fade=1.2, filt=lambda x: lp(x, 600))        # jet roar body
put(W, E['lift'], noise(2.6, 200, 3000) * env(int(2.6 * SR), 0.3, 1.2), -17, 0)
put(W, E['ecl'], S(SUB1), -8, 0, crack=True, dur=2.4, fade=1.2)                               # the eclipse: boom
put(W, E['ecl'], S(CRACKS[0]), -13, 0, crack=True, dur=1.2, fade=0.5)
put(W, E['shock'], S(RUMB2), -14, 0, dur=1.6, fade=0.9, filt=lambda x: lp(x, 800))
put(W, E['shock'] + 0.1, noise(1.5, 1500, 7000) * env(int(1.5 * SR), 0.05, 1.2), -26, 0)       # leaves in the trees

# ------------------------------------------------------------------------------------------- turbulence (VFX beat 2)
put(W, E['storm'][0] - 0.05, S(THUN1), -10, -0.3, crack=True, dur=2.5, fade=1.0)
put(W, E['storm'][0] + 0.9, S(CRACKS[2]), -14, 0.4, crack=True, dur=1.0, fade=0.5)
put(W, E['turb'], S(THUN2), -13, 0.3, crack=True, dur=2.0, fade=0.9)
put(W, E['storm'][0], S(WINDDES), -19, 0, dur=E['storm'][1] - E['storm'][0], fade=0.6, fin=0.2)
t = E['storm'][0] + 0.1; k = 0
while t < E['stormOut'] + 0.3:                                                                   # the rattle: seats, masks
    put(W, t, cord(k), -25 - (k % 3) * 2, rng.uniform(-0.7, 0.7), fade=0.02)
    if k % 3 == 0:
        put(W, t + 0.03, S(MET1, rng.uniform(1.3, 1.7)), -30, rng.uniform(-0.6, 0.6), dur=0.3, fade=0.1)
    t += rng.uniform(0.09, 0.16); k += 1
for k in range(6):                                                                               # fruit slices whooshing past
    put(W, E['storm'][0] + 0.35 + k * 0.38, S((WH1, WH4)[k % 2], rng.uniform(0.9, 1.2)), -19, (-0.6, 0.6)[k % 2], dur=0.5, fade=0.2)

# ------------------------------------------------------------------------------------------- the window, the teleport
put(W, E['tele'] - 0.04, S(WHRISE), -20, 0, dur=0.25, fade=0.05)
put(W, E['tele'], chime(), -14, 0, fade=0.3)
put(W, E['tele'] + 0.2, blip(330, 2, 61, 0.07), -24, 0.4, fade=0.02)                               # the dodo, content, in her seat

# ------------------------------------------------------------------------------------------- the roll and the loop
put(W, E['roll'][0] - 0.1, S(WHGIANT, 0.9), -13, -0.4, crack=True, dur=1.4, fade=0.6)
put(W, E['loop'][0], S(WHGIANT, 0.8), -13, 0.4, crack=True, dur=1.6, fade=0.7)
put(W, E['roll'][0], S(RUMB1, 0.9), -20, 0, dur=E['loop'][1] - E['roll'][0] + 0.4, fade=0.6, filt=lambda x: lp(x, 700))
put(W, E['dodo2'] - 0.1, blip(330, 3, 71, 0.07), -22, 0.3, fade=0.02)

# ------------------------------------------------------------------------------------------- CLIMAX: the landing (VFX beat 3)
put(W, E['dive'] - 0.15, S(WHRISE), -12, 0, dur=1.2, fade=0.1, fin=0.1)
put(W, E['dive'], S(RUMB2, 0.75), -12, 0, dur=E['fr0'] - E['dive'], fade=0.08, filt=lambda x: lp(x, 900))   # roar, cut on the freeze
put(W, E['dive'] + 0.1, noise(E['fr0'] - E['dive'] - 0.1, 300, 5000), -18, 0, fin=0.4, fade=0.05)
put(W, E['fr0'], noise(E['fr1'] - E['fr0'], 5500, 7000) * 0.3, -40, 0, fin=0.05, fade=0.05)                  # the held breath
put(W, E['touch'], S(SUB1), -5, 0, crack=True, dur=2.8, fade=1.4)                                             # touchdown
put(W, E['touch'], S(CRACKS[4]), -10, 0, crack=True, dur=1.4, fade=0.6)
put(W, E['touch'], S(GLASS3), -14, 0.1, crack=True, dur=1.8, fade=0.9)                                        # crystal fracture
put(W, E['touch'] + 0.02, S(BEND), -15, -0.2, crack=True, dur=1.5, fade=0.7)
put(W, E['touch'] + 0.05, S(MET8), -16, 0.2, crack=True, dur=1.2, fade=0.6)
put(W, E['touch'] + 0.15, S(RDEBRIS), -17, 0.2, dur=2.6, fade=1.2)
put(W, E['trays'] + 0.05, tray(), -13, 0.35, fade=0.05)                                                        # a single tray clatter
put(W, E['touch'] + 0.6, noise(2.2, 300, 2500) * env(int(2.2 * SR), 0.3, 1.5), -28, 0)                        # soft smoke settling
put(W, E['touch'] + 0.3, blip(260, 4, 81, 0.06), -22, -0.5, fade=0.02)                                         # the crowd inside

# ------------------------------------------------------------------------------------------- the island sails; the gull salutes
put(W, E['sail'], S(RUMB1, 1.4), -26, 0, dur=3.5, fade=1.5, filt=lambda x: lp(x, 300))                        # the island's slow engine
put(W, E['helm'] + 0.1, S(WOOD5, 0.9), -21, 0.2, crack=True, dur=0.6, fade=0.3)                                # the wheel turning
put(W, E['helm'] + 0.9, gull(91), -17, 0.2, fade=0.05)
put(W, E['stopI'] - 0.3, noise(1.2, 200, 1200) * env(int(1.2 * SR), 0.1, 0.9), -24, 0)                        # a big wash as it stops

# ------------------------------------------------------------------------------------------- the ladder, the door
for i in range(5):
    t0 = E['ladder'] - 0.8 + i * 0.62 if i < 4 else E['horseL'] - 1.2
    for j in range(4):
        tt = t0 + 0.2 + j * 0.37
        if E['ladder'] <= tt < E['door']:
            put(W, tt, rung(i * 4 + j), -24 - (j % 2), 0.3, fade=0.02)
t = E['horseL'] + 0.25; k = 0
while t < E['door']:
    put(W, t, step(k), -24, (-0.15, 0.15)[k % 2], fade=0.02); t += 0.27; k += 1
put(W, E['belongings'] + 0.0, blip(150, 3, 101, 0.08), -21, 0.2, fade=0.02)
put(W, E['door'] + 0.1, S(WOOD5), -20, -0.2, crack=True, dur=0.7, fade=0.3)                                   # the cafeteria door
for k in range(4):
    put(W, E['door'] + 0.6 + k * 0.42, blip((520, 280, 210, 360)[k], 2, 110 + k, 0.065), -25, rng.uniform(-0.5, 0.5), fade=0.02)

# ------------------------------------------------------------------------------------------- the cafeteria: quiz sheets, the last masks
put(W, E['cafe'] + 0.35, S(PAPER), -18, 0, dur=1.0, fade=0.4)
put(W, E['pop2'], chime(), -15, 0, fade=0.05)
for i, o in enumerate(offs):
    tt = END + o
    if tt < END:
        put(W, tt, panel(i + 30), -24 - (i % 3) * 2, rng.uniform(-0.6, 0.6), fade=0.02)
    if tt + 0.4 < END:
        put(W, tt + 0.4, cord(i + 30), -27 - (i % 4), rng.uniform(-0.6, 0.6), fade=0.02)

# ------------------------------------------------------------------------------------------- narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music: two swells, cut dead
sw1 = swell(E['ecl'] - (E['lift'] - 0.6), E['s7'] - 0.12 - E['ecl'], ['C3', 'G3', 'E4', 'G4'], ['C2', 'C3', 'G3', 'C4', 'E4', 'G4', 'C5'])
put(M, E['lift'] - 0.6, sw1, -6, fade=0.015)
sw2 = swell(E['fr0'] - (E['dive'] - 0.3), E['s13'] - 0.12 - E['fr1'], ['F3', 'C4', 'A4', 'C5'], ['F2', 'F3', 'C4', 'F4', 'A4', 'C5', 'E5'])
# the freeze: the swell holds its breath (cut at fr0), the hit lands on touchdown
nr = int((E['fr0'] - (E['dive'] - 0.3)) * SR)
put(M, E['dive'] - 0.3, sw2[:nr], -6, fade=0.015)
put(M, E['touch'], sw2[nr:], -4, fade=0.015)

OUT = W + V + M * db(-6) + A
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
