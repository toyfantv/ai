#!/usr/bin/env python3
"""ep765 (UNH-006 "How to Politely Return a Late Library Book"): the sound design and the mix on the output timeline, from
the director's events (build/ep765/events.json) and the narration (build/ep765/timeline.json).

World sound: ProSoundEffects from Roblox's licensed library (Creator Store ids from crash-sandbox src/shared/SoundPack.lua,
fetched with crash-sandbox's rbx_fetch into build/ep765/sfx; a few from crash-sandbox assets/sfx/fight001) and synthesised
pieces made here: the beacon's soft siren, flip-board clacks, the hum, the animals' wordless babble blips, apple thocks,
the long-rolling apple, hooves. No meme sounds, no laugh track. Music: a Lyria clip (crash-sandbox
assets/music/late_library_book/bed_a.mp3), ducked under the narrator, out for the avalanche and for the last shot.

    python tools/ep765/mix.py      -> build/ep765/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
D = pathlib.Path('build/ep765'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, f'{CS}/tools/blender')
import rbx_fetch  # noqa: E402

E = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(765)

IDS = {   # SoundPack.lua categories (ProSoundEffects via the Creator Store)
    'siren': 9056622054, 'glass': 9114590297, 'glass2': 139826391278483, 'gtap': 9119918881, 'gtap2': 9119919639,
    'ding': 9125485591, 'thud': 9113480915, 'thud2': 9113480917, 'room': 9114828616, 'town': 9112874053, 'birds': 9112831284,
    'pop': 9113263649, 'sparkle': 9119447936, 'clothes': 106447205440153, 'harbor': 9112791278, 'click': 9120089181,
}
FIGHT = {'RUMB1': 9112775165, 'RUMB2': 9112775181, 'DEEP': 9125484367, 'RDEBRIS': 9118586292, 'WOOD5': 9120961933,
         'PAPER': 9117232280, 'WH1': 9120718279, 'WHRISE': 9120733055}


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(name, rate=1.0):
    k = (name, rate)
    if k in _c:
        return _c[k]
    if name in FIGHT:
        p = f'{CS}/assets/sfx/fight001/{FIGHT[name]}.ogg'
    else:
        p = C / f'{name}.bin'
        if not p.exists():
            try:
                p.write_bytes(rbx_fetch.download(IDS[name], rbx_fetch.api_key()))
            except Exception as e:   # a missing clip leaves silence rather than stopping the mix
                print('could not fetch', name, IDS[name], type(e).__name__)
                _c[k] = np.zeros((10, 2)); return _c[k]
    _c[k] = load(p, rate)
    return _c[k]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False, norm=True):
    """g = the clip's peak in dBFS (clips are peak-normalised first, so levels mean the same for every source)"""
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.copy()
    if filt is not None:
        seg = filt(seg)
    if norm:
        seg /= np.abs(seg).max() + 1e-9
    n = len(seg)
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
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def st(x): return np.stack([x, x], 1)


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------------------------------- synthesised pieces
def siren(d, t_calm0, t_calm1):
    """the book's little police beacon: a soft two-tone wail that winds down (pitch and level) between calm0 and calm1"""
    t = np.arange(int(d * SR)) / SR
    k = np.clip((t - t_calm0) / (t_calm1 - t_calm0), 0, 1)
    f = (720 + 260 * np.sin(2 * np.pi * 0.85 * t)) * (1 - 0.55 * k ** 1.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    x *= (1 - k) ** 1.3
    return st(lp(x, 2500)) * env(len(t), 0.05, 0.05)


def chirp_blip():
    """the beacon's last blink: one short whoop"""
    n = int(0.22 * SR); t = np.arange(n) / SR
    f = 600 + 500 * np.sin(np.pi * t / t[-1])
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(n)
    return st(x)


def clack(bright=1.0):
    """one split flap falling: a hard plastic tick and its echo off the frame"""
    n = int(0.07 * SR); t = np.arange(n) / SR
    a = bp(rng.standard_normal(n), 1800, 7000 * bright) * np.exp(-t / 0.006)
    b = np.zeros(n); j = int(0.022 * SR); b[j:] = a[:n - j] * 0.55
    body = np.sin(2 * np.pi * 820 * t) * np.exp(-t / 0.01) * 0.5
    return st(a + b + body)


def hum(d, seed=1):
    """her soft closed-mouth hum: a slow lullaby phrase, vibrato, nasal formants"""
    r = np.random.default_rng(seed)
    notes = [0, 2, 4, 2, 0, -3, 0, 2, 4, 5, 4, 2, 0]
    t = np.arange(int(d * SR)) / SR
    step = 0.48
    idx = np.minimum((t / step).astype(int), len(notes) - 1) % len(notes)
    f = 392 * 2 ** (np.array(notes)[idx] / 12)
    f = np.convolve(f, np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same')
    f *= 1 + 0.008 * np.sin(2 * np.pi * 5.2 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.08 * np.sin(4 * ph)
    x = bp(x, 180, 1400) + 0.3 * bp(x, 2200, 2800)
    breath = (0.75 + 0.25 * np.sin(2 * np.pi * t / (step * 4)))
    x *= breath
    _ = r
    return st(x) * env(len(t), 0.25, 0.4)


def babble(n_syl, f0, seed, rate=11.0, bright=1.0):
    """a villager's wordless blips: short pitched syllables through a vowel-ish formant"""
    r = np.random.default_rng(seed)
    out = []
    for i in range(n_syl):
        d = r.uniform(0.055, 0.085); n = int(d * SR); t = np.arange(n) / SR
        f = f0 * 2 ** (r.integers(-3, 5) / 12) * (1 + 0.15 * t / d)
        ph = 2 * np.pi * np.cumsum(np.full(n, 1.0) * f) / SR
        x = np.sign(np.sin(ph)) * 0.4 + np.sin(ph)
        fm = r.choice([700, 1100, 1600, 2300]) * bright
        x = bp(x, fm * 0.6, min(fm * 1.6, 9000)) * np.hanning(n)
        out.append(x); out.append(np.zeros(int(SR / rate - n)) if SR / rate > n else np.zeros(1))
    x = np.concatenate(out)
    return st(x)


def squawk():
    """the gull: one short raspy call"""
    n = int(0.28 * SR); t = np.arange(n) / SR
    f = 950 + 650 * np.sin(np.pi * t / t[-1]) - 400 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * (1 + 0.6 * rng.standard_normal(n) * 0.3)
    x = bp(x, 900, 4200) * np.hanning(n) ** 0.6
    return st(x)


def step(k, bright=1.0, soft=1.0):
    n = int(0.16 * SR); t = np.arange(n) / SR
    th = np.sin(2 * np.pi * (95 + 20 * (k % 3)) * t) * np.exp(-t / 0.025)
    sc = bp(rng.standard_normal(n), 900, 4000 * bright) * np.exp(-t / 0.03) * 0.5 * soft
    return st(th + sc)


def clop(wood=True):
    n = int(0.2 * SR); t = np.arange(n) / SR
    f1, f2 = (420, 690) if wood else (560, 910)
    x = (np.sin(2 * np.pi * f1 * t) + 0.6 * np.sin(2 * np.pi * f2 * t)) * np.exp(-t / 0.03) + bp(rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.008) * 0.6
    return st(x)


def thock(f=180):
    """one big apple landing on apples or a floor: a soft woody knock with a little thump"""
    n = int(0.18 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.035) + 0.6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / 0.012)
    x += bp(rng.standard_normal(n), 800, 3500) * np.exp(-t / 0.006) * 0.45
    return st(x)


def roll(d, f0=55):
    """an apple rolling over boards: a low rumble with the board joints ticking, slowing down"""
    t = np.arange(int(d * SR)) / SR
    spd = np.exp(-t / (d * 0.45))
    x = lp(rng.standard_normal(len(t)), 260) * (0.5 + 0.5 * spd)
    ph = np.cumsum(9 * spd) / SR
    ticks = (np.abs(np.sin(np.pi * ph)) ** 40)
    x = x + bp(rng.standard_normal(len(t)), 600, 2400) * ticks * 0.5
    x += np.sin(2 * np.pi * f0 * t) * 0.2 * spd
    return st(x) * env(len(t), 0.05, 0.6)


def jingle():
    """a money bag of bells: a few small bright bell tones"""
    n = int(0.6 * SR); x = np.zeros(n)
    for i in range(7):
        j = int(rng.uniform(0, 0.18) * SR); m = n - j; t = np.arange(m) / SR; f = rng.uniform(2200, 4200)
        x[j:] += np.sin(2 * np.pi * f * t) * np.exp(-t / 0.09) * rng.uniform(0.4, 1)
    return st(x)


def cart(d):
    """the trolley: wooden wheels rumbling on paving, a squeak now and then"""
    t = np.arange(int(d * SR)) / SR
    x = lp(rng.standard_normal(len(t)), 400) * (0.7 + 0.3 * np.sin(2 * np.pi * 2.1 * t))
    x += bp(rng.standard_normal(len(t)), 1200, 3000) * (np.abs(np.sin(np.pi * 3.3 * t)) ** 30) * 0.6
    return st(x) * env(len(t), 0.3, 0.3)


# ------------------------------------------------------------------------------------------- the world
fl = E['flips']
# 0 - 7.4 the bedroom: night room tone, the beacon's siren (a soft whoop at frame 0, the little wail, winding down)
put(W, 0.0, S('room'), -38, dur=E['s2'], fade=0.3)
put(W, 0.0, S('siren'), -15, crack=True, dur=1.3, fade=0.5, filt=lambda x: lp(x, 3200))
put(W, 0.0, siren(E['calm1'] + 0.05, E['calm0'], E['calm1']), -27, fade=0.05)
put(W, E['lastBlink'], chirp_blip(), -26)
put(W, 0.9, squawk(), -27, -0.5)
put(W, 3.9, squawk(), -31, -0.5)
put(W, E['s1'] + 0.72, S('WOOD5'), -24, -0.15, crack=True, dur=0.4, fade=0.2, filt=lambda x: lp(x, 2500))
# 7.4 - 15.66 the street: town and birds, her slow steps, the hum, the cats' little blips, the gull, the trolley
put(W, E['s2'], S('town'), -33, dur=E['s5'] - E['s2'] + 0.1, fade=0.3, fin=0.1)
put(W, E['s2'], S('birds'), -32, dur=E['s5'] - E['s2'] + 0.1, fade=0.3, fin=0.1)
t = E['s2'] + 0.15; k = 0
while t < E['s5'] - 0.1:
    put(W, t, step(k, 0.8, 0.6), -27 - (k % 2) * 2, (-0.1, 0.1)[k % 2], fade=0.02); t += 0.62; k += 1
put(W, E['baby'] + 0.5, hum(E['s5'] - E['baby'] - 0.6), -28, 0.05)
for i, tb in enumerate((E['s2'] + 1.2, E['s2'] + 3.3)):
    put(W, tb, babble(2, 620 + 90 * i, 30 + i, bright=1.3), -27, 0.25 - 0.4 * i)
put(W, E['s3'] + 0.12, squawk(), -24, -0.2)
put(W, E['s4'] - 0.1, cart(E['s5'] - E['s4'] + 0.1), -26, -0.25)
# 15.66 - 30.5 the desk: room tone, the cover and a page, the stare, the clacks, the taps, the bell
put(W, E['s5'], S('room'), -36, dur=E['s11'] - E['s5'], fade=0.2, fin=0.2)
put(W, E['s5'] + 0.45, S('PAPER'), -24, 0.1, crack=True, dur=0.6, fade=0.3)
put(W, E['s5'] + 0.95, S('PAPER'), -27, 0.1, src=0.6, dur=0.5, fade=0.3)
put(W, E['date'] + 0.25, S('pop'), -26, 0, crack=True, dur=0.3, fade=0.1)                    # the owl's eyes snap wide
put(W, E['s7'] + 0.02, babble(1, 380, 7), -30)                                                  # her blink: a tiny blip
for i, tf in enumerate(fl):
    put(W, tf, clack(1.0 + i * 0.03), -12 - (3 if i >= 4 else 0) + min(i, 8) * 0.25, 0.25)
    if i < 4:
        put(W, tf + 0.045, clack(), -19, 0.25)
put(W, E['doubles'] - 0.12, S('WOOD5', 1.4), -22, 0.2, crack=True, dur=0.25, fade=0.1, filt=lambda x: hp(x, 500))
put(W, E['doubles'] + 0.14, S('WOOD5', 1.4), -24, 0.2, crack=True, dur=0.25, fade=0.1, filt=lambda x: hp(x, 500))
put(W, E['land'] + 0.03, S('ding'), -11, 0.1, crack=True)
# 30.5 - 37.6 the yard: birds, the fox's hop and his sly blip, the bag of bells
put(W, E['s11'], S('birds'), -31, dur=E['c0'] - E['s11'], fade=0.2, fin=0.2)
put(W, E['s11'], S('town'), -38, dur=E['c0'] - E['s11'], fade=0.2, fin=0.2)
put(W, E['s12'] + 0.45, step(1), -24)
put(W, E['fair'] + 0.15, babble(3, 240, 11, rate=8, bright=0.8), -22, 0)
put(W, E['fair'] - 0.1, S('sparkle'), -27, 0, crack=True, dur=0.8, fade=0.4)
put(W, E['s13'] + 0.05, jingle(), -22, 0.2)
put(W, E['all'] + 0.1, jingle(), -25, -0.1)
# 37.6 - 41.5 the avalanche: silence; a tap; a second tap and a crack; the dome goes; a thunder of apples; one rolls on
put(W, E['c0'], S('room'), -36, dur=E['s14'] - E['c0'] + 0.5, fade=0.3)
put(W, E['tap1'], S('gtap'), -12, 0, crack=True, dur=0.8, fade=0.3)
put(W, E['tap2'], S('gtap2'), -10, 0, crack=True, dur=0.8, fade=0.3)
put(W, E['tap2'] + 0.06, S('glass2'), -22, 0, crack=True, dur=0.5, fade=0.3, filt=lambda x: hp(x, 1500))
put(W, E['brk'] - 0.42, S('WHRISE'), -20, 0, dur=0.45, fade=0.05, fin=0.2)
put(W, E['brk'], S('glass'), -2, 0, crack=True, dur=2.6, fade=1.0)
put(W, E['brk'] + 0.02, S('glass2'), -6, 0.3, crack=True, dur=2.0, fade=0.8)
put(W, E['brk'], S('DEEP'), -6, 0, crack=True, dur=2.0, fade=1.0)
put(W, E['brk'] + 0.25, S('RUMB1', 0.85), -4, 0, dur=3.2, fade=1.6, filt=lambda x: lp(x, 800))
put(W, E['brk'] + 0.4, S('RUMB2', 0.9), -8, -0.3, dur=2.6, fade=1.2, filt=lambda x: lp(x, 600))
put(W, E['brk'] + 0.3, S('RDEBRIS'), -12, 0.2, dur=2.2, fade=1.0)
for i in range(170):   # the apples landing: dense, then thinning out
    u = rng.beta(1.6, 3.2)
    put(W, E['brk'] + 0.28 + u * 1.7, thock(rng.uniform(120, 260)), -14 - rng.uniform(0, 10) - u * 6, rng.uniform(-0.8, 0.8), fade=0.02)
put(W, E['brk'] + 1.5, roll(3.4), -20, -0.6, fade=0.6)                        # the hero apple rolling off across the boards
put(W, E['brk'] + 1.05, babble(2, 520, 3, bright=0.5), -30, 0.4, filt=lambda x: lp(x, 900))   # the bunny, muffled under apples
# 41.5 - 46.2 the owl in the pile; the stamps
put(W, E['s14'] + 0.15, babble(3, 330, 21, rate=9), -24, -0.1)
for tt, g in ((E['thunk1'], -4), (E['thunk2'], -3)):
    put(W, tt, S('thud'), g, 0, crack=True, dur=0.6, fade=0.25)
    put(W, tt, S('WOOD5', 0.8), g - 8, 0, crack=True, dur=0.4, fade=0.2, filt=lambda x: lp(x, 1800))
# 46.2 - 52.98 the teleport; the stacks; the horse; the street home
put(W, E['s16'] - 0.2, S('WH1'), -16, 0, dur=0.6, fade=0.2)
put(W, E['s16'], S('sparkle'), -22, 0, crack=True, dur=0.8, fade=0.4)
put(W, E['s16'], S('room'), -37, dur=E['s18'] - E['s16'], fade=0.2)
t = E['s17'] - 0.1; k = 0
while t < E['s18'] - 0.2:
    if not (E['grab'] - 0.3 < t < E['grab'] + 0.4):
        put(W, t, clop(True), -25 - (k % 2) * 2, 0.3, fade=0.03)
    t += 0.34; k += 1
put(W, E['grab'] + 0.02, S('clothes'), -18, 0.1, crack=True, dur=0.7, fade=0.3)
put(W, E['grab'] - 0.05, babble(2, 300, 41, rate=7), -26, 0.2)                                 # the horse's polite nod
put(W, E['s18'], S('town'), -32, dur=E['s19'] - E['s18'] + 0.1, fade=0.2, fin=0.1)
put(W, E['s18'], S('birds'), -33, dur=E['s19'] - E['s18'] + 0.1, fade=0.2, fin=0.1)
t = E['s18'] + 0.05; k = 0
while t < E['s19'] - 0.1:
    put(W, t, clop(False), -24 - (k % 2) * 2, (-0.2, 0.2)[k % 2], fade=0.03); t += 0.34; k += 1
put(W, E['two'] - 0.3, babble(2, 330, 22), -29, -0.4)                                          # the owl at the door
# 52.98 - end the horse's house: room tone, a hush of tiny beacon whirs, the slotting, the beacon pops up, the whoop
put(W, E['s19'], S('room'), -36, dur=DUR - E['s19'], fade=0.6)
tw = np.arange(int((E['slot'] - E['s19']) * SR)) / SR
whir = st(np.sin(2 * np.pi * (900 + 120 * np.sin(2 * np.pi * 1.3 * tw)) * tw) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 1.7 * tw))))
put(W, E['s19'], lp(whir, 2000) * env(len(tw), 0.6, 0.6), -40, 0.0)
t = E['s19'] + 0.1; k = 0
while t < E['slot'] - 0.5:
    put(W, t, clop(True), -26 - (k % 2) * 2, 0.2, fade=0.03); t += 0.36; k += 1
put(W, E['not'] - 0.04, S('DEEP'), -20, 0, crack=True, dur=1.2, fade=0.7, filt=lambda x: lp(x, 300))
put(W, E['slot'] - 0.05, S('WOOD5'), -17, 0, crack=True, dur=0.5, fade=0.25)
t = E['leave'] + 0.1; k = 0
while t < E['leave'] + 1.6:
    put(W, t, clop(True), -27 - k * 1.2, 0.5, fade=0.03); t += 0.36; k += 1
put(W, E['pop'] - 0.02, S('pop'), -14, 0, crack=True, dur=0.4, fade=0.15)
put(W, E['pop'] + 0.12, S('siren'), -14, 0, crack=True, dur=1.4, fade=0.5, filt=lambda x: lp(x, 3200))
put(W, E['pop'] + 0.12, siren(DUR - E['pop'] - 0.1, 99, 100), -28, fade=0.3)

# ------------------------------------------------------------------------------------------- narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03, norm=False)

# ------------------------------------------------------------------------------------------- music
src = f'{CS}/assets/music/late_library_book/bed_a.mp3'
mus = load(src)


def seg(t0, t1, s_off, fi, fo, g=0.0):
    a = mus[int(s_off * SR):int((s_off + t1 - t0) * SR)]
    put(M, t0, a * env(len(a), fi, fo), g, fade=0, norm=False)


seg(0.0, E['land'] - 0.02, 0.0, 0.3, 0.04)                                     # stops dead on 4,096 (the freeze)
seg(E['land'] + 1.0, E['c0'] - 0.05, E['land'] + 1.0, 0.3, 0.12)               # back after the freeze, out before the tap
seg(E['s14'] - 0.1, E['slot'] - 0.2, E['s14'] - 0.1, 0.5, 0.6)                 # back after the avalanche, out for the last shot
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
gg = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); gg[i] = y
M *= (1 - gg * (1 - db(-7)))[:, None]
M *= db(-14)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(str(D / 'mix.wav'), OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; voice peak {20 * np.log10(np.abs(V).max()):.1f}')
