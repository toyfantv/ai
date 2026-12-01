#!/usr/bin/env python3
"""ep772 (UNH-013 "Your Crush Sits Next to You at Lunch"): the sound and the mix on the output timeline, from the director's
events (build/ep772/events.json) and the narration (build/ep772/timeline.json).

Music: the UNH-012 bed (its pair: crash-sandbox assets/music/your_crush_asks_to_borrow_a_pencil/bed_a.mp3, Lyria via OpenRouter,
made for ep771) from 60.0 s, a later and fuller section than ep771 plays, so no new spend. Ducked 6 dB under the narrator.
Effects, one per picture, none over 1.5 s: ProSoundEffects clips (Roblox's licensed library) reused from the sibling caches
(build/ep769|ep771|ep763/sfx -> build/ep772/sfx), plus synthesised ones (the coil whirr, the band's one bar, the polisher's
motor, the goldfish's lap). Ambience under its shots: lunch-hall walla, the corridor's room tone, field crickets, the prom
crowd. No canned laughter, no meme sounds, no voice but the narrator's.

    python tools/ep772/mix.py   -> build/ep772/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep772'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep772/sfx')
EV = json.load(open(D / 'events.json'))['events']; CUT = EV['cuts']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(int(EP[2:]))
BED = 'D:/Claude/crash-sandbox/assets/music/your_crush_asks_to_borrow_a_pencil/bed_a.mp3'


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


# ------------------------------------------------------------------ synthesised pieces
def hiss(d=0.9):
    """the iron's steam: high band noise, a soft swell"""
    x = bp(rng.standard_normal(int(d * SR)), 2500, 9000) * env(int(d * SR), 0.08, 0.35)
    return norm(x)


def zip_(d=1.2):
    """a long zip: fast teeth clicks rising in rate and pitch"""
    n = int(d * SR); x = np.zeros(n); t = 0.0
    while t < d - 0.01:
        k = t / d; i = int(t * SR); m = int(0.006 * SR)
        x[i:i + m] += bp(rng.standard_normal(m), 1800 + 2500 * k, 7000 + 3000 * k) * np.exp(-np.arange(m) / (0.0015 * SR))
        t += 1 / (55 + 90 * k)
    return norm(x * env(n, 0.02, 0.06))


def whistle():
    """a two-note wolf whistle: up, then up-and-down"""
    def glide(f0, f1, d, bend=None):
        n = int(d * SR); tt = np.arange(n) / SR
        f = f0 + (f1 - f0) * (tt / d) ** 0.7 if bend is None else bend(tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.08 * np.sin(2 * ph)) * env(n, 0.02, 0.06) + 0.02 * bp(rng.standard_normal(n), 2000, 6000)
    a = glide(1100, 2300, 0.32); gap = np.zeros(int(0.12 * SR))
    b = glide(0, 0, 0.55, lambda u: 1400 + 1100 * np.sin(np.pi * np.minimum(1, u * 1.4)) - 600 * np.maximum(0, u - 0.7))
    return norm(np.concatenate([a, gap, b]))


def brass(f, d, slide=0.0, vib=5.0):
    """a cartoon trombone note: a buzzy saw through a soft low-pass, a little vibrato, a slide in pitch"""
    n = int(d * SR); tt = np.arange(n) / SR
    fr = f * 2 ** ((slide * tt / d) / 12) * (1 + 0.006 * np.sin(2 * np.pi * vib * tt) * np.minimum(1, tt / 0.25))
    ph = np.cumsum(fr) / SR
    x = sum(((-1) ** (k + 1)) / k * np.sin(2 * np.pi * k * ph) for k in range(1, 14))
    x = lp(x * env(n, 0.04, 0.12), 1800)
    return norm(x)


def wahwah():
    """the sad trombone, short: three falling notes"""
    parts = [brass(233, 0.28), brass(220, 0.28), brass(208, 0.55, slide=-1.2, vib=6)]
    return norm(np.concatenate(parts))


def clap():
    n = int(0.09 * SR); x = bp(rng.standard_normal(n), 900, 5000) * np.exp(-np.arange(n) / (0.012 * SR))
    return norm(x)


def sneeze():
    """'ah... CHOO': a rising breathy vowel-ish noise, then a sharp burst"""
    n1 = int(0.5 * SR); tt = np.arange(n1) / SR
    f = 300 + 500 * tt / 0.5
    ah = (bp(rng.standard_normal(n1), 400, 2400) * 0.5 + 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (tt / 0.5) ** 2 * 0.6
    n2 = int(0.28 * SR); t2 = np.arange(n2) / SR
    ch = bp(rng.standard_normal(n2), 1500, 8000) * np.exp(-t2 / 0.06) * np.minimum(1, t2 / 0.004)
    return norm(np.concatenate([ah, np.zeros(int(0.07 * SR)), ch * 1.6]))


def honk():
    """a snorkel honk: a nasal buzz through a tube"""
    n = int(0.42 * SR); tt = np.arange(n) / SR
    ph = np.cumsum(260 * (1 + 0.04 * np.sin(2 * np.pi * 7 * tt))) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * 0.6 + np.sin(4 * np.pi * ph) * 0.3
    x = bp(x, 400, 2600) * env(n, 0.02, 0.1)
    return norm(x)


def rumble(d=1.4):
    return norm(lp(rng.standard_normal(int(d * SR)), 120, 4) * env(int(d * SR), 0.2, 0.5))



def loop(a, d):
    n = int(d * SR); reps = int(np.ceil(n / len(a))) + 1
    return np.concatenate([a] * reps)[:n]


def whirr(d=0.45):
    """the vending coil turning: a geared motor buzz with a ratchet"""
    n = int(d * SR); tt = np.arange(n) / SR
    ph = np.cumsum(140 + 30 * tt / d) / SR
    x = 0.5 * np.sign(np.sin(2 * np.pi * ph)) + 0.4 * bp(rng.standard_normal(n), 800, 3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * tt)))
    return norm(bp(x, 150, 4000) * env(n, 0.02, 0.06))


def band_bar():
    """one bar of marching band: a brass chord stab, then two shorter ones and a held one, on a bass drum and snare"""
    out = np.zeros(int(1.4 * SR))
    hits = [(0.0, 0.22), (0.3, 0.12), (0.45, 0.12), (0.62, 0.7)]
    chord = [196, 247, 294, 392]
    for k, (t0, d) in enumerate(hits):
        up = 2 ** ((2 if k == 3 else 0) / 12)
        x = sum(brass(f * up, d, vib=5.5) * (0.9 if j == 0 else 0.6) for j, f in enumerate(chord))
        i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
        m = int(0.25 * SR); tt = np.arange(m) / SR
        kick = np.sin(2 * np.pi * np.cumsum(55 + 60 * np.exp(-tt / 0.03)) / SR) * np.exp(-tt / 0.12)
        out[i:i + m] += 1.2 * kick[:len(out) - i]
        s = int(0.12 * SR); sn = bp(rng.standard_normal(s), 1500, 7000) * np.exp(-np.arange(s) / (0.03 * SR))
        out[i:i + s] += 0.5 * sn[:len(out) - i]
    return norm(out * env(len(out), 0.005, 0.25))


def motor(d):
    """the floor polisher: a low motor hum with the pad's brush swirl"""
    n = int(d * SR); tt = np.arange(n) / SR
    ph = np.cumsum(98 * (1 + 0.01 * np.sin(2 * np.pi * 3 * tt))) / SR
    x = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 9)) * 0.6 + 0.35 * bp(rng.standard_normal(n), 300, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * tt))
    return norm(lp(x, 2500) * env(n, 0.15, 0.3))


def spin_down(d=0.9):
    """the polisher spinning to a stop: the motor's pitch falls"""
    n = int(d * SR); tt = np.arange(n) / SR
    ph = np.cumsum(98 * (1 - 0.6 * tt / d)) / SR
    x = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 9)) * (1 - tt / d) ** 1.5
    return norm(lp(x, 2000) * env(n, 0.01, 0.1))


E = EV
# ------------------------------------------------------------------ one effect per picture
put(W, 0.55, S('clink', 0.8), -18, 0.25, crack=True, dur=0.4, name='tray down')                        # 1 the crush's tray on the table
put(W, 0.62, S('thud', 1.6), -24, 0.25, crack=True, dur=0.3, name='tray thud')
put(W, CUT['mistake'] - 0.02, S('swish', 1.3), -21, 0.0, dur=0.45, fade=0.15, name='mistake cut')       # 3 the flat backdrop
put(W, CUT['vending'] + 0.05, S('latch', 1.0), -22, 0.1, crack=True, dur=0.35, name='glass')            # 4 the machine's glass
put(W, E['wizard2'] - 0.25, S('sparkle', 1.2), -19, -0.2, dur=1.1, fade=0.4, name='staff sparkle')     # 5 the staff
put(W, E['coin'], S('clink', 1.6), -14, 0.15, crack=True, dur=0.3, name='coin')                        # the coin
put(W, E['vend'], whirr(0.45), -16, 0.1, name='coil')                                                   # the coil turns
put(W, E['drop'] + 0.02, S('thud', 1.2), -12, 0.1, crack=True, dur=0.45, name='drop')                 # the lead drops in the tray
put(W, E['drop'] + 0.03, S('clink', 0.7), -20, 0.1, crack=True, dur=0.35, name='drop flap')
put(W, E['l3'] + 0.2, S('sparkle', 0.9), -21, -0.1, dur=0.9, fade=0.4, name='point sparkle')          # 6 the staff points
put(W, E['conduct'] + 0.1, band_bar(), -12, 0.0, name='band bar')                                      # 7 one bar of the band
put(W, E['thud'] - 0.02, S('thud', 0.85), -9, 0.0, crack=True, dur=0.6, name='faint thud')            # 8 the mascot faints flat
put(W, E['you4'] - 0.4, S('riser', 1.0), -22, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')        # 9 the role swap
put(W, E['pop'] + 0.04, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')
put(W, E['pop'] + 0.06, S('sparkle', 1.0), -19, 0.2, dur=1.2, fade=0.5, name='sting')
put(W, E['doorsOpen'] - 0.05, S('swish', 0.9), -15, 0.0, dur=0.6, fade=0.2, name='doors')            # 11 through the doors
put(W, E['doorsOpen'] + 0.02, S('thud', 1.5), -21, 0.0, crack=True, dur=0.3, name='doors bang')
put(W, E['holding'] - 0.3, S('swish', 1.4), -17, -0.2, dur=0.7, fade=0.2, name='spin')               # 12 the spin to a stop
put(W, E['stop'] - 0.55, spin_down(0.9), -19, 0.0, name='spin down')
put(W, E['confetti'] + 0.05, S('poof', 1.1), -16, 0.0, crack=True, dur=0.6, fade=0.2, name='confetti')
put(W, E['goldfish'] + 0.05, S('bubbles', 1.3), -24, 0.2, dur=0.7, fin=0.05, fade=0.25, name='fish lap')
put(W, E['hand'] - 0.1, S('swish', 1.8), -24, -0.2, dur=0.35, fade=0.1, name='crown out')            # 13 the crown held out
put(W, E['crownOn'] - 0.02, S('ding', 1.0), -15, 0.0, crack=True, dur=1.2, fade=0.6, name='crown chime')   # 14 the crown on
put(W, E['crownOn'] + 0.02, S('sparkle', 0.8), -18, 0.1, dur=1.4, fade=0.6, name='glitter')
put(W, E['wizard7'] - 0.45, S('crumple', 1.6) if (C / 'crumple.wav').exists() else S('clink', 1.4), -22, 0.25, crack=True, dur=0.35, name='chip')   # 15 the chip offered

# ------------------------------------------------------------------ ambience under its shots (lunch walla, corridor tone, crickets, prom crowd)
def amb(key, a, b, g, rate=1.0, filt=None, off=0.0):
    x = S(key, rate); x = x[int(off * SR):]
    seg = loop(x, b - a + 0.1)
    if filt: seg = filt(seg)
    put(W, a, seg, g, 0.0, dur=None, fade=0.08, fin=0.06, name='')
amb('crowd', 0.0, CUT['mistake'], -27, 1.0, lambda s: lp(s, 3500), off=3.0)                    # the lunch hall
amb('crowd', CUT['end'], DUR, -27, 1.0, lambda s: lp(s, 3500), off=17.0)
amb('room', CUT['vending'], CUT['point'], -30)                                                 # the corridor
amb('room', CUT['polish'], CUT['doors'], -30, off=6.0)
amb('crickets', CUT['point'], CUT['polish'], -29)                                              # the field at dusk
amb('crowd', CUT['doors'], CUT['end'], -24, 1.05, lambda s: hp(s, 200), off=24.0)            # the prom
put(W, CUT['polish'], motor(CUT['spin'] - CUT['polish'] + 0.3), -24, 0.0, dur=None, fade=0.25, name='')   # the polisher's motor under its ride
# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# ------------------------------------------------------------------ music: one continuous section of the bed per video
bed = load(BED)
B0 = 60.0
assert B0 + DUR < 95.0, 'the bed section runs into the tail'
mus = bed[int(B0 * SR):int(B0 * SR) + N]
M[:len(mus)] += mus
k = int(0.5 * SR); M[N - k:] *= np.linspace(1, 0, k)[:, None]
k = int(0.02 * SR); M[:k] *= np.linspace(0, 1, k)[:, None]
M /= (np.abs(M).max() + 1e-9)
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-6)))[:, None]
M *= db(-14)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
r = [20 * np.log10(np.sqrt(np.mean(M[i:i + SR // 4] ** 2)) + 1e-12) for i in range(0, N - SR // 4, SR // 4)]
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; music quarter-second RMS min {min(r):.1f} dB (mean {np.mean(r):.1f}); '
      f'longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
