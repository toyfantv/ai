#!/usr/bin/env python3
"""isleR01 (ISLE-R01 "I Won a One-Way Ticket to Paradise"): the sound design and the mix on the output timeline, from the
director's events (build/isleR01/events.json) and the voices (build/isleR01/voice; the PA chimes in voice_samples/isleR01).

World sound only (the series rule: no background music, no laugh track, no meme sounds): ProSoundEffects from Roblox's library
(tools/isleR01/fetch.py -> build/isleR01/sfx) and synthesised pieces: the seaplane's prop (inside the cabin, then outside at the
dock), the floats' wash, the welcome desk's paper, the cot, the flaps and lamp clicks at dusk, the rising / falling PA chimes.

    python tools/isleR01/fetch.py; PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isleR01/mix.py   -> build/isleR01/mix.wav
"""
import json
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
D = 'build/isleR01'
E = json.load(open(f'{D}/events.json'))['events']
TL = json.load(open(f'{D}/timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(1301)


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



def swish(d=0.35, lo=300, hi=2500):
    n = int(d * SR); tt = np.arange(n) / SR
    return st(bp(rng.standard_normal(n), lo, hi) * np.sin(np.pi * tt / d) ** 2)


def click(d=0.06, f=2600):
    n = int(d * SR); tt = np.arange(n) / SR
    return st(np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.006) + 0.4 * bp(rng.standard_normal(n), 2000, 8000) * np.exp(-tt / 0.004))


def prop(d, rpm=1900, blades=3, cabin=True):
    """a small seaplane's piston + prop: the blade-pass buzz over a low engine rumble; in the cabin muffled and loud"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = rpm / 60 * blades * (1 + 0.01 * np.sin(2 * np.pi * 0.3 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    buzz = sum(np.sin(k * ph) / k for k in range(1, 9))
    rum = lp(rng.standard_normal(n), 140, 4) * 4 + 0.6 * np.sin(ph / 3)
    x = 0.5 * buzz + rum + 0.25 * bp(rng.standard_normal(n), 400, 3000)
    if cabin:
        x = lp(x, 900, 3)
    return np.stack([x, np.roll(x, 240)], 1) / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------------------------------- the world
# S1-S2: in the seaplane: the cabin drone, the wind on the window
put(W, 0.0, prop(E['s3'] + 0.3) * env(int((E['s3'] + 0.3) * SR), 0.03, 0.35), -14, 0.0, fade=0)
bed(W, 'wind', 0.0, E['s3'] + 0.2, -26, fi=0.03, fo=0.3, filt=lambda x: lp(x, 2000))
# S3: the dock: the plane idling behind the pilot, the floats' wash, then it taxis off
dk = E['s4'] + 2.5 - E['s3']
o = prop(dk, rpm=1100, cabin=False); e = np.linspace(1, 0.25, len(o)) ** 1.5
put(W, E['s3'], hp(o, 120) * e[:, None] * env(len(o), 0.15, 1.2), -24, 0.35, fade=0)
put(W, E['s3'] + 0.05, S('splash'), -24, 0.35, crack=True, dur=0.8, fade=0.4, filt=lambda x: lp(x, 1500))
# the day: the sea, birds; steps on the dock and the path
bed(W, 'sealap', E['s3'], E['s6'] + 0.5, -20, fi=0.3, fo=0.8)
bed(W, 'birds', E['s3'], E['s8'] + 0.3, -23, fi=0.6, fo=0.4)
bed(W, 'sealap', E['s6'], E['s8'] + 0.3, -31, fi=0.5, fo=0.4, filt=lambda x: lp(x, 900))
for j in range(5):
    put(W, E['s3'] + 0.3 + j * 0.34, S('step'), -22 - (j % 2) * 2, 0.1, crack=True, fade=0.05, filt=lambda x: lp(x, 1800))   # dock planks
put(W, E['s4'] + 0.6, swish(0.3, 1500, 7000), -24, -0.1)              # the desk's paper: the ticket
put(W, E['s5'] + 0.4, swish(0.4, 300, 2500), -20, 0.0)                # the hat on
t = E['s6'] + 0.1
while t < E['s7'] + 1.2:                                              # up the path: Kai, Milo walking backwards
    put(W, t, S('step'), -24 - rng.uniform(0, 3), rng.uniform(-0.3, 0.3), crack=True, fade=0.05); t += 0.36
put(W, E['s7'] + 0.3, swish(0.45, 400, 3000), -18, 0.2)               # Milo holds the flap open
# S8: inside: room tone, the cot's bounce; the PA's rising chime (heads turn), then the tape
bed(W, 'room', E['s8'], E['s9'] + 0.2, -24, fi=0.2, fo=0.3)
bed(W, 'birds', E['s8'], E['s9'] + 0.2, -33, fi=0.3, fo=0.3, filt=lambda x: lp(x, 2500))
put(W, E['s8'] + 0.35, S('creak'), -17, 0.0, src=0.2, dur=0.5, fade=0.2, fin=0.02)
put(W, E['s8'] + 0.85, S('creak'), -22, 0.0, src=0.35, dur=0.35, fade=0.15, fin=0.02)
put(W, E['chime'], load('voice_samples/isleR01/chime_up.wav'), -17, -0.15, fade=0.2)
# S9-S12: the plaza: birds, the sea far off, the crowd's shuffle
bed(W, 'birds', E['s9'], E['s13'] + 0.3, -23, fi=0.3, fo=0.5)
bed(W, 'sealap', E['s9'], E['s13'] + 0.3, -30, fi=0.3, fo=0.5, filt=lambda x: lp(x, 900))
t = E['s9'] + 0.2
while t < E['s10'] + 1.0:
    put(W, t, S('step'), -29 - rng.uniform(0, 4), rng.uniform(-0.6, 0.6), crack=True, fade=0.05, filt=lambda x: lp(x, 2200)); t += rng.uniform(0.25, 0.5)
put(W, E['s11'] + 0.4, swish(0.3, 1500, 7000), -26, 0.1)              # the noticeboard's paper
t = E['s12'] + 0.1
while t < E['s13'] - 0.1:                                             # out to the point
    put(W, t, S('step'), -25, 0.0, crack=True, fade=0.05); t += 0.4
# sunset on the point: the surf close, the breeze, the first crickets; the coconut into the pool
bed(W, 'sealap', E['s13'], E['s18'] + 1.0, -17, fi=0.4, fo=0.8)
bed(W, 'wind', E['s13'], E['s18'] + 1.0, -30, fi=0.6, fo=0.8, filt=lambda x: lp(x, 1200))
bed(W, 'crickets', E['s16'], E['s21'], -29, fi=2.0, fo=0.5)
put(W, E['drop'] + 0.58, S('splash'), -11, 0.1, crack=True, dur=0.9, fade=0.4)
put(W, E['s17'] + 0.3, swish(0.4, 300, 2500), -24, 0.0)               # she sits closer
put(W, E['chime2'], load('voice_samples/isleR01/chime_down.wav'), -14, -0.2, fade=0.2)
for dt in (0.0, 0.24):                                                # the two taps on his brim
    put(W, E['tap'] + 0.09 + dt, S('knock'), -26, 0.1, crack=True, dur=0.08, fade=0.04, filt=lambda x: lp(x, 1400))
put(W, E['s19'] + 0.2, S('step'), -24, -0.1, crack=True, fade=0.05)
for j in range(4):
    put(W, E['s19'] + 0.55 + j * 0.3, S('step'), -27 - j * 1.5, -0.3, crack=True, fade=0.05)   # Noa going
# S20: everyone in at once: steps, the flaps, the lamps going out one by one
bed(W, 'crickets', E['s20'], E['s21'] + 0.3, -23, fi=0.2, fo=0.3)
t = E['s20'] + 0.05
while t < E['s20'] + 1.6:
    put(W, t, S('step'), -27 - rng.uniform(0, 4), rng.uniform(-0.7, 0.7), crack=True, fade=0.05); t += rng.uniform(0.09, 0.18)
for j, dt in enumerate((0.4, 0.95, 1.4, 1.8, 2.2)):
    pn = (-0.6, 0.4, -0.2, 0.6, 0.0)[j]
    put(W, E['s20'] + dt - 0.25, swish(0.3, 400, 3000), -22 - j, pn)
    put(W, E['s20'] + dt, click(), -24 - j, pn, fade=0.02)
# S21-S24: the house at night: room tone, crickets through the walls, the cot, the bag, the hat
bed(W, 'room', E['s21'], DUR, -20, fi=0.1, fo=1.0)
bed(W, 'crickets', E['s21'], DUR, -31, fi=0.2, fo=1.0, filt=lambda x: lp(x, 1800))
bed(W, 'forest', E['s21'], DUR, -33, fi=0.2, fo=1.0, filt=lambda x: lp(x, 1500))
put(W, E['s21'] + 0.3, swish(0.6, 200, 1800), -20, 0.0)               # the bag shoved under
put(W, E['s21'] + 1.0, S('knock'), -22, 0.0, crack=True, dur=0.15, fade=0.08, filt=lambda x: lp(x, 700))   # it hits something
put(W, E['s22'] + 0.2, S('creak'), -24, 0.0, src=0.25, dur=0.3, fade=0.15, fin=0.02)
put(W, E['s22'] + 0.5, swish(0.5, 600, 4000), -20, 0.0)               # the old straw hat drawn out
put(W, E['s23'] + 0.1, swish(0.25, 1500, 6000), -28, 0.0)             # turned over

# ------------------------------------------------------------------------------------------- voices (dry, forward)
PA = {7}                                                             # the mayor's tape through the palm horn
for ln in TL['lines']:
    f = ln['file'].replace('\\', '/')
    put(V, ln['start'], load(f), -3 if ln['i'] in PA else 0, 0, fade=0.03)

OUT = W + V   # no music: world sound and voices only (the series rule)
pk = np.abs(OUT).max()
sf.write(f'{D}/mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
