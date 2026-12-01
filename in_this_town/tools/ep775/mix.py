#!/usr/bin/env python3
"""ep775 (UNH-015 "You Need the Toilet During a Maths Test"): the sound and the mix on the output timeline, from the
director's events (build/ep775/events.json) and the narration (build/ep775/timeline.json).

No music (UNH series rule, 2026-12-01). Effects, one or two per picture, none over 1.5 s: Roblox Creator Store clips
(ProSoundEffects library) from the sibling caches (tools/ep775/fetch.py), plus synthesised ones (the wrong buzzer, the
copier's drive, rain, the sub's engine, a gallop, a deflating bubble). Ambience per place: the exam room's clock, the
corridor's room tone, the sea floor's muffled swell, the joust crowd and wind, a near-silent moon. No canned laughter,
no meme sounds, no voice but the narrator's.

    python tools/ep775/fetch.py && python tools/ep775/mix.py   -> build/ep775/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep775'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep775/sfx')
EV = json.load(open(D / 'events.json'))['events']; CUT = EV['cuts']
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


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))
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



def rumble(d=1.4):
    return norm(lp(rng.standard_normal(int(d * SR)), 120, 4) * env(int(d * SR), 0.2, 0.5))



def loop(a, d):
    n = int(d * SR); reps = int(np.ceil(n / len(a))) + 1
    return np.concatenate([a] * reps)[:n]



def motor(d, f0=98, f1=98):
    """a motor hum (the photocopier's drive, the submarine's engine) with a little brush noise"""
    n = int(d * SR); tt = np.arange(n) / SR
    ph = np.cumsum((f0 + (f1 - f0) * tt / d) * (1 + 0.01 * np.sin(2 * np.pi * 3 * tt))) / SR
    x = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 9)) * 0.6 + 0.3 * bp(rng.standard_normal(n), 300, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * tt))
    return norm(lp(x, 2500) * env(n, 0.12, 0.25))


def copier(d):
    """the photocopier at speed: the drive hum plus the scan lamp's sweep clacks"""
    x = motor(d, 120, 160); n = len(x); tt = np.arange(n) / SR
    clack = bp(rng.standard_normal(n), 1500, 5000) * (np.sin(2 * np.pi * 3.2 * tt) > 0.97)
    return norm(x + 0.5 * clack)


def buzzer(d=0.42):
    """the quiz-show 'wrong' buzz: two low square tones"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * 92 * tt)) * 0.6 + np.sign(np.sin(2 * np.pi * 97 * tt)) * 0.4
    return norm(bp(x, 80, 2200) * env(n, 0.01, 0.06))


def rain(d):
    """a small cloud's rain: band noise with droplet ticks"""
    n = int(d * SR); x = bp(rng.standard_normal(n), 1800, 8000) * 0.35
    k = rng.random(n) > 0.9993; x += bp(k.astype(float), 2500, 9000) * 6
    return norm(x * env(n, 0.15, 0.2))


def underwater(d):
    """the sea floor: a low muffled swell, slow pressure movement and a far bubble burble"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 220, 4) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.23 * tt))
    x += 0.25 * bp(rng.standard_normal(n), 300, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.6 * tt + 1)) ** 4
    return norm(x * env(n, 0.3, 0.3))


def hooves(d, rate=7.0):
    """a gallop on turf: three-beat thuds"""
    n = int(d * SR); x = np.zeros(n); m = int(0.06 * SR); hit = lp(rng.standard_normal(m), 400) * np.exp(-np.arange(m) / (0.012 * SR))
    t = 0.0
    while t < d:
        for o in (0, 0.07, 0.14):
            i = int((t + o) * SR)
            if i + m < n: x[i:i + m] += hit
        t += 1 / rate * 2.2
    return norm(x)


def deflate(d=0.7):
    """a big bubble wobbling away: a falling blub"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 420 * (1 - 0.55 * tt / d) * (1 + 0.15 * np.sin(2 * np.pi * 14 * tt))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.2) * (1 - 0.6 * tt / d))


E = EV
# ------------------------------------------------------------------ one effect (or two) per picture, none over 1.5 s
put(W, E['raise'] - 0.08, S('swish', 1.5), -24, 0.2, dur=0.35, fade=0.1, name='hand up')                 # 2 the hand goes up
put(W, E['mistake'] - 0.05, buzzer(), -17, 0.0, name='wrong buzzer')                                      # 3 a mistake
put(W, E['staple'] - 0.02, S('latch', 1.5), -13, 0.1, crack=True, dur=0.25, name='staple')                # 4 the stapler bites
put(W, E['staple'], S('clink', 1.8), -20, 0.1, crack=True, dur=0.2, name='staple clink')
put(W, E['cloud'] - 0.05, S('boomd', 1.4), -22, -0.2, crack=True, dur=0.9, fade=0.4, name='thunder')        # the cloud rumbles
put(W, E['cloud'] + 0.15, rain(CUT['copier'] - E['cloud'] - 0.1), -26, -0.1, dur=None, fade=0.15, name='rain')
put(W, CUT['copier'], copier(E['burst'] - CUT['copier'] + 0.05), -15, 0.0, dur=None, fade=0.04, name='copier drive')  # 5 the ride
put(W, E['ride'] + 0.05, S('crumple', 1.3), -21, 0.2, crack=True, dur=0.5, fade=0.2, name='paper spray')
put(W, E['burst'] - 0.25, S('riser', 1.2), -24, 0.0, dur=0.26, fin=0.2, fade=0.03, name='pre-burst')        # 6 the wall bursts into water
put(W, E['burst'], S('boom', 1.0), -10, 0.0, crack=True, dur=1.1, fade=0.5, name='wall burst')
put(W, E['burst'] + 0.03, S('splash', 0.9), -11, 0.0, crack=True, dur=1.3, fade=0.5, name='water burst')
put(W, E['burst'] + 0.05, S('crumple', 0.7), -18, 0.2, crack=True, dur=0.6, fade=0.3, name='plaster')
put(W, CUT['sink'] + 0.05, S('bubbles', 0.9), -15, 0.0, dur=1.2, fin=0.05, fade=0.4, name='sink bubbles')   # 7 the sea floor
put(W, E['octo'] - 0.1, S('bubbles', 1.3), -22, 0.25, dur=0.6, fade=0.3, name='octopus blub')               # 8 detention
for i, s in enumerate(E['slams']):                                                                         # 9 eight slams
    big = i == 7
    put(W, s - 0.01, S('thud', 1.15 - 0.02 * i), -9 if big else -13, 0.0, crack=True, dur=0.4, name='slam')
    put(W, s, S('clink', 1.1), -22, 0.0, crack=True, dur=0.15, name='desk rattle')
    if big: put(W, s, S('boomd', 1.0), -15, 0.0, crack=True, dur=0.9, fade=0.4, name='slam 8')
put(W, CUT['defeat'] + 0.05, S('thud', 0.8), -14, 0.0, crack=True, dur=0.5, name='lead down')           # 10 lying on the sand
put(W, E['lose'] - 0.05, deflate(0.7), -22, 0.0, name='blub')
put(W, E['now'] - 0.45, S('riser', 1.0), -22, 0.0, dur=0.45, fin=0.3, fade=0.04, name='swap riser')         # 11 the role swap
put(W, E['now'] - 0.03, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')
put(W, E['now'] + 0.0, S('sparkle', 1.0), -19, 0.2, dur=1.2, fade=0.5, name='swap sting')
put(W, CUT['rise'], motor(CUT['breach'] - CUT['rise'] + 0.15, 70, 95), -21, 0.0, dur=None, fade=0.2, name='')   # 12 the sub's engine
put(W, CUT['rise'] + 0.1, S('bubbles', 1.0), -18, -0.1, dur=1.4, fade=0.5, name='rise bubbles')
put(W, CUT['breach'], hooves(E['breach'] - CUT['breach'] + 0.05), -16, 0.0, dur=None, fade=0.05, name='')   # 13 the joust: the charge
put(W, E['breach'] - 0.02, S('boomd', 1.1), -11, 0.0, crack=True, dur=1.0, fade=0.4, name='turf breach')
put(W, E['breach'], S('splash', 1.1), -15, 0.0, crack=True, dur=0.9, fade=0.4, name='breach water')
put(W, E['breach'] + 0.03, S('scrape', 0.8), -18, 0.1, crack=True, dur=0.6, fade=0.3, name='turf')
put(W, E['breach'] + 0.32, S('crumple', 0.55), -13, 0.0, crack=True, dur=0.5, fade=0.2, name='lances splinter')
put(W, E['breach'] + 0.34, S('thud', 1.3), -17, 0.0, crack=True, dur=0.3, name='lance thud')
put(W, CUT['stand'] - 0.06, S('swish', 1.0), -15, 0.0, dur=0.5, fade=0.15, name='whip pan')                 # 14 to the dragon
put(W, E['dragon5'] - 0.1, S('fire', 1.3), -21, 0.1, crack=True, dur=0.6, fade=0.3, name='dragon snort')
put(W, E['pillow'] - 0.25, S('swing', 1.2), -18, -0.2, crack=True, dur=0.35, name='pillow swing')          # 15 the pillow fight
put(W, E['hitA'], S('thud', 0.9), -11, -0.1, crack=True, dur=0.35, name='pillow A')
put(W, E['hitA'] + 0.01, S('poof', 1.0), -14, -0.1, crack=True, dur=0.6, fade=0.25, name='feathers A')
put(W, E['hitB'] - 0.18, S('swing', 1.0), -18, 0.2, crack=True, dur=0.3, name='pillow swing B')
put(W, E['hitB'], S('thud', 0.8), -8, 0.1, crack=True, dur=0.4, name='pillow B')
put(W, E['hitB'] + 0.01, S('poof', 0.85), -11, 0.1, crack=True, dur=0.8, fade=0.3, name='feathers B')
put(W, E['fire'] - 0.05, S('fire', 1.0), -11, 0.0, crack=True, dur=1.3, fade=0.5, name='dragon fire')
put(W, E['hand6'] - 0.12, S('swish', 1.7), -22, 0.15, dur=0.3, fade=0.1, name='pass out')                  # 16 the hall pass
put(W, E['pass6'] - 0.05, S('ding', 1.2), -18, 0.0, crack=True, dur=1.0, fade=0.5, name='pass ding')
put(W, E['l7'] - 0.45, S('riser', 1.1), -23, 0.0, dur=0.42, fin=0.3, fade=0.04, name='pass riser')          # 17 the pop away
put(W, E['l7'] - 0.03, S('pop', 1.05), -11, 0.0, crack=True, dur=0.4, name='pass pop')
put(W, E['toilet7'] - 0.05, S('sparkle', 1.2), -21, 0.0, dur=1.0, fade=0.4, name='toilet sparkle')
put(W, CUT['moon'] - 0.08, S('swish', 0.7), -17, 0.0, dur=0.6, fade=0.3, name='to the moon')               # 18 the moon
put(W, E['moon'] + 0.1, S('creak_s', 0.8), -27, 0.2, crack=True, dur=0.9, fade=0.4, name='door creak')
for i in range(4):                                                                                         # 19 the walk: soft moon steps
    put(W, E['l9'] + i * 0.42 + 0.05, lp(S('step', 0.8), 900), -17 - 2 * (i % 2), 0.1 if i % 2 else -0.1, crack=True, dur=0.3, name='moon step')

# ------------------------------------------------------------------ ambience under its shots
def amb(key, a, b, g, rate=1.0, filt=None, off=0.0):
    x = S(key, rate); x = x[int(off * SR):]
    seg = loop(x, b - a + 0.1)
    if filt: seg = filt(seg)
    put(W, a, seg, g, 0.0, dur=None, fade=0.08, fin=0.06, name='')
amb('tick', 0.0, CUT['staple'], -24)                                                         # the exam room's clock
amb('room', 0.0, CUT['staple'], -33)
amb('room', CUT['staple'], CUT['sink'], -29, off=4.0)                                       # the corridor
put(W, CUT['sink'], underwater(CUT['breach'] - CUT['sink'] + 0.1), -20, 0.0, dur=None, fade=0.1, name='')   # the sea floor
amb('crowd', CUT['breach'], CUT['moon'], -23, 1.0, lambda s: hp(s, 180), off=8.0)            # the joust crowd
amb('wind', CUT['breach'], CUT['moon'], -33, 1.0, lambda s: lp(s, 1500))
amb('room', CUT['moon'], DUR, -42, 0.8, lambda s: lp(s, 400))                                 # the moon: nearly silent

# ------------------------------------------------------------------ narration (dry); no music in this series
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

OUT = W + V
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
