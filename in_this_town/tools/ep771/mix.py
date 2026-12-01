#!/usr/bin/env python3
"""ep771 (UNH-012 "Your Crush Asks to Borrow a Pencil"): the sound and the mix on the output timeline, from the director's
events (build/ep771/events.json) and the narration (build/ep771/timeline.json). Music: the Lyria 3 Pro bed
(crash-sandbox assets/music/your_crush_asks_to_borrow_a_pencil/bed_a.mp3) from 5 s, one continuous section, ducked 6 dB under the
narrator. School ambience (room tone, corridor / gym murmur, a distant bell) per picture. One short effect per picture (none
longer than 1.5 s): ProSoundEffects clips from Roblox's licensed library (build/ep771/sfx, tools/ep771/fetch.py) and synthesised
ones (the pencil snap, the crank, the tuba, the clock). No canned laughter, no voice but the narrator's.

    python tools/ep771/mix.py   -> build/ep771/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep771'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep771/sfx')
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


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2)); A = np.zeros((N, 2))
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

def snap():
    """a pencil snapping: a dry crack (a click and a short splintery noise)"""
    n = int(0.12 * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 1800, 9000) * np.exp(-tt / 0.012) + 0.6 * bp(rng.standard_normal(n), 600, 3000) * np.exp(-tt / 0.03)
    return norm(x)


def crank(d=1.5, rate=11.0):
    """the crank sharpener: ratchet clicks at the turning rate over a grinding wood noise"""
    n = int(d * SR); x = 0.35 * bp(rng.standard_normal(n), 300, 2600) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.45 * np.arange(n) / SR) ** 2)
    t = 0.0
    while t < d - 0.01:
        i = int(t * SR); m = int(0.008 * SR); x[i:i + m] += bp(rng.standard_normal(m), 2500, 8000) * np.exp(-np.arange(m) / (0.0012 * SR)) * 1.6; t += 1 / rate
    return norm(x * env(n, 0.03, 0.15))


def tuba(d=1.25, f=58.27, radio=False):
    """a tuba blast: a low brassy saw with a bright attack (blat), a slight fall; radio = through a PA speaker"""
    n = int(d * SR); tt = np.arange(n) / SR
    fr = f * (1 + 0.04 * np.exp(-tt / 0.05)) * 2 ** (-0.5 * np.maximum(0, tt - d * 0.6) / d / 12 * 12 / 6) * (1 + 0.005 * np.sin(2 * np.pi * 5 * tt))
    ph = np.cumsum(fr) / SR
    x = sum(((-1) ** (k + 1)) / k * np.sin(2 * np.pi * k * ph) for k in range(1, 40))
    bright = 900 + 2200 * np.exp(-tt / 0.12)
    x = lp(x, 1600) * 0.6 + hp(x, 600) * 0.25 * np.exp(-tt / 0.15)
    x = np.tanh(2.2 * x) * env(n, 0.015, 0.2); del bright
    if radio: x = np.tanh(4 * bp(x, 350, 3200))
    return norm(x)


def tick():
    n = int(0.03 * SR); return norm(bp(rng.standard_normal(n), 2000, 7000) * np.exp(-np.arange(n) / (0.003 * SR)))


E = EV
# ------------------------------------------------------------------ school ambience (not effects): room tone indoors, the corridor / gym murmur
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
room, crowd = load(C / 'room.wav'), load(C / 'crowd.wav')
for k, a, b in seg:
    src_, g = (crowd, -27) if k in ('post', 'janitor', 'carry', 'speakers') else (crowd, -25) if k in ('fair', 'erupt') else (None, 0) if k == 'mistake' else (room, -30)
    if src_ is None: continue
    off = int((a * 1.37 % 20) * SR); piece = src_[off:off + int((b - a) * SR) + 1]
    put(A, a, piece, g, 0.0, dur=None, fade=0.04, fin=0.03, name='amb')
put(A, E['post'] - 0.15, S('bell', 1.0), -29, 0.3, dur=1.5, fade=0.6, crack=True, name='bell')        # a distant school bell in the corridor

# ------------------------------------------------------------------ one effect per picture
put(W, 0.35, S('sparkle', 1.35), -27, 0.1, dur=0.9, fade=0.4, name='blush')                            # the blush
put(W, E['give'] - 0.1, S('swish', 1.4), -21, -0.2, dur=0.5, fade=0.15, name='hand over')             # most people hand it over
put(W, CUT['mistake'] + 0.31, snap(), -12, 0.0, name='snap')                                            # the pencil snaps
put(W, CUT['mistake'] + 0.72, S('clink', 1.7), -24, 0.1, crack=True, dur=0.35, name='half lands')
put(W, CUT['sharpen'] + 0.08, crank(1.5), -15, 0.15, name='crank')                                     # the crank sharpener
put(W, E['post'] + 0.05, S('scrape', 1.5), -18, -0.25, dur=1.2, fade=0.35, name='through the vent')  # the baguette through the slots
put(W, E['until'] - 0.04, S('latch2', 1.0), -15, -0.25, crack=True, dur=0.5, name='locker opens')     # the locker opens from inside
put(W, E['until'] + 0.05, S('creak_s', 1.25), -20, -0.25, dur=0.9, fade=0.3, name='hinge')
put(W, E['hands'] - 0.05, S('swing', 0.8), -21, 0.0, dur=0.6, fade=0.2, name='wings')               # the swan handed over
for k in range(3):
    put(W, CUT['carry'] + 0.12 + k * 0.42, S('step', 1.15), -22 - k, 0.0, crack=True, dur=0.25, name='step')
put(W, E['l4'] - 0.02, bp(S('steam', 1.6), 1500, 9000), -16, 0.0, dur=0.55, fin=0.04, fade=0.2, name='swan hiss')   # one swan hiss
put(W, E['l4'] + 0.1, S('boom', 1.0), -11, 0.0, crack=True, dur=1.45, fade=0.6, name='eruption')      # the eruption
put(W, E['l4'] + 0.15, S('fire', 1.0), -17, 0.0, dur=1.4, fin=0.05, fade=0.5, name='lava')
put(W, E['you4'] - 0.4, S('riser', 1.0), -22, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')       # the role swap
put(W, E['you4'] - 0.01, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')
put(W, E['you4'] + 0.02, S('sparkle', 1.0), -19, 0.2, dur=1.2, fade=0.5, name='sting')
put(W, E['cancel'] + 0.02, S('crumple', 1.15), -14, 0.25, crack=True, dur=0.5, fade=0.15, name='tear')   # Tuesday torn off
put(W, E['cancel'] + 0.3, S('swish', 0.6), -21, 0.0, dur=1.0, fade=0.35, name='day skip')
put(W, E['announce'] + 0.12, tuba(1.25), -9, 0.0, name='tuba')                                          # one tuba blast
put(W, CUT['speakers'] + 0.0, tuba(0.75, radio=True), -14, 0.2, name='speakers')                       # ...through every speaker
put(W, CUT['speakers'] + 0.12, S('crumple', 1.6), -22, -0.2, dur=0.5, fade=0.2, name='papers')
put(W, CUT['door'] + 0.0, S('creak_s', 0.9), -21, -0.3, dur=1.0, fade=0.35, name='door')
put(W, E['have7'] - 0.08, S('ding', 1.3), -17, 0.1, crack=True, dur=0.9, fade=0.5, name='glint')       # the pencil's glint
put(W, E['have7'] - 0.05, S('sparkle', 1.2), -22, 0.1, dur=0.9, fade=0.4, name='glint sparkle')
for k in range(4):
    put(W, CUT['detention'] + 0.25 + k * 0.5, tick(), -27, 0.25, name='clock')                         # the detention clock
put(W, CUT['stare'] + 0.05, bp(S('steam', 2.0), 2500, 9000), -27, -0.2, dur=0.35, fin=0.05, fade=0.15, name='tiny hiss')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# ------------------------------------------------------------------ music: one continuous section of the bed per video
bed = load(BED)
B0 = 5.0
assert B0 + DUR < 100.0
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

OUT = W + V + M + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
r = [20 * np.log10(np.sqrt(np.mean(M[i:i + SR // 4] ** 2)) + 1e-12) for i in range(0, N - SR // 4, SR // 4)]
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; music quarter-second RMS min {min(r):.1f} dB (mean {np.mean(r):.1f}); '
      f'longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
