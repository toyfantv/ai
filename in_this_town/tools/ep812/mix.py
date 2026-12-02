#!/usr/bin/env python3
"""ep812 (ORIG-003 Your Planet Is Losing Air): the sound and the mix from build/ep812/events.json (the director's T) and
build/ep812/timeline.json. No music. The narrator (Antoni), Bolt (TikTok c3po); the field's birds and air, crickets at the weld,
wind under the cloud dome, a hush in orbit; real ProSoundEffects / Creator Store clips (tools/ep812/fetch.py) and synthesised
ones (the impact wrench, the crane's motor, the welding arc, the venting, the rocket's roar, the air leak, the inflation).
One meme sound: the balloon squeak on "beach ball".
    python tools/ep812/mix.py   -> build/ep812/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep812'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep812/sfx')
T = json.load(open(D / 'events.json'))['events']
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


def _bw(a, mag):
    """zero-phase filtering in the frequency domain (|Butterworth| response): numpy only (no scipy here)"""
    a = np.asarray(a, np.float64); n = a.shape[0]; F = np.fft.rfftfreq(n, 1 / SR); m = mag(np.maximum(F, 1e-6))
    X = np.fft.rfft(a, axis=0); X *= m[:, None] if a.ndim == 2 else m
    return np.fft.irfft(X, n, axis=0)
def lp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (F / f) ** (2 * o)))
def hp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (f / F) ** (2 * o)))
def bp(a, lo, hi, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (lo / F) ** (2 * o)) / np.sqrt(1 + (F / hi) ** (2 * o)))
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
def drill(d=0.5):
    """the impact driver: a motor whine (~420 Hz, rising) chopped by the hammer at ~25 Hz"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 120 * np.minimum(1, tt / 0.15); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= 0.6 + 0.4 * (np.sin(2 * np.pi * 25 * tt) > 0)
    return norm(lp(x, 5000) * env(n, 0.02, 0.06))


def rotor(d=3.0, rate=11.0):
    """helicopter blades: low noise thumps at the blade rate"""
    n = int(d * SR); tt = np.arange(n) / SR
    pulse = np.maximum(0, np.sin(2 * np.pi * rate * tt)) ** 6
    x = lp(rng.standard_normal(n), 450) * (0.25 + pulse) + 0.15 * bp(rng.standard_normal(n), 2000, 5000) * pulse
    return norm(x * env(n, 0.3, 0.4))


def beeps(d=1.2):
    """a truck reversing: 1.1 kHz beeps, 0.25 s on / off"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1100 * tt) * ((tt % 0.5) < 0.25)
    return norm(lp(x, 4000))


def fuse(d=3.0):
    """lit fuses: a hiss with crackles"""
    n = int(d * SR); x = 0.5 * bp(rng.standard_normal(n), 3000, 9000)
    for i in rng.integers(0, n - 400, int(d * 60)):
        x[i:i + 200] += bp(rng.standard_normal(200), 2000, 10000) * np.exp(-np.arange(200) / 40) * 2
    return norm(x * env(n, 0.05, 0.2))


def tape(d=0.45):
    """duct tape pulled off the roll: a rough rip"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 900, 7000) * (0.5 + 0.5 * (np.sin(2 * np.pi * 70 * tt) > 0.2))
    return norm(x * env(n, 0.01, 0.08))


def squeak(d=0.75):
    """MEME 1: a balloon-deflating squeak (falling pitch, wobble): her 'it's cute'"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 900 * np.exp(-tt / 0.5) + 260 + 40 * np.sin(2 * np.pi * 17 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = 0.6 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return norm(lp(x, 4500) * env(n, 0.01, 0.15))


def vboom(d=1.4):
    """MEME 2: the deep 'boom' sting (a sub drop with a thud and a long tail): 'Hell no.'"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 95 * np.exp(-tt / 0.25) + 42
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.45) + 0.5 * lp(rng.standard_normal(n), 300) * np.exp(-tt / 0.06)
    return norm(np.tanh(2.2 * x))


def click():
    n = int(0.04 * SR); return norm(bp(rng.standard_normal(n), 1500, 6000) * np.exp(-np.arange(n) / (0.004 * SR)))


def hum(d, f0=95.0, f1=None):
    """the crane's slewing motor: a geared whine over a low drone"""
    n = int(d * SR); tt = np.arange(n) / SR; f = f0 + ((f1 or f0) - f0) * tt / d
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = 0.5 * np.sin(ph) + 0.25 * np.sign(np.sin(3 * ph)) * 0.4 + 0.2 * bp(rng.standard_normal(n), 200, 900)
    return norm(lp(x, 1800) * env(n, 0.25, 0.4))


def arc(d):
    """the welding arc: a buzzing crackle"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = 0.35 * bp(rng.standard_normal(n), 2500, 9000) * (0.6 + 0.4 * np.sin(2 * np.pi * 100 * tt))
    for i in rng.integers(0, n - 600, int(d * 45)):
        x[i:i + 500] += bp(rng.standard_normal(500), 1500, 9000) * np.exp(-np.arange(500) / 70) * 2.5
    return norm(x * env(n, 0.03, 0.2))


def hiss(d, lo=1200, hi=7000, a=0.4, r=0.5):
    n = int(d * SR); return norm(bp(rng.standard_normal(n), lo, hi) * env(n, a, r))


def roar(d):
    """the engines: a deep crackling roar"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 180) * 2.2 + 0.6 * bp(rng.standard_normal(n), 300, 1600) * (0.7 + 0.3 * np.abs(np.sin(2 * np.pi * 7.3 * tt)))
    for i in rng.integers(0, n - 2000, int(d * 25)):
        x[i:i + 1800] += lp(rng.standard_normal(1800), 900) * np.exp(-np.arange(1800) / 300) * 3
    return norm(np.tanh(1.6 * norm(x)) * env(n, 0.05, 0.8))


def inflate(d):
    """a huge balloon filling: rising filtered air"""
    n = int(d * SR); tt = np.arange(n) / SR; out = np.zeros(n); seg = int(0.05 * SR)
    noise = rng.standard_normal(n)
    for k in range(0, n, seg):
        c = 200 + 2200 * (k / n) ** 1.3; out[k:k + seg] = bp(noise[k:k + seg], c * 0.6, c * 1.6)
    return norm(lp(out, 6000) * env(n, 0.3, 0.6) * (0.4 + 0.6 * tt / d))


def servo(d=0.35, up=True):
    n = int(d * SR); tt = np.arange(n) / SR; f = (700 + 500 * tt / d) if up else (1200 - 500 * tt / d)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + 0.2 * bp(rng.standard_normal(n), 2000, 6000)
    return norm(lp(x, 3500) * env(n, 0.02, 0.05))


def drill(d=0.5):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 120 * np.minimum(1, tt / 0.15); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= 0.6 + 0.4 * (np.sin(2 * np.pi * 25 * tt) > 0)
    return norm(lp(x, 5000) * env(n, 0.02, 0.06))


def squeak(d=0.6):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 700 * (1 - np.exp(-tt / 0.3)) + 40 * np.sin(2 * np.pi * 15 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = 0.6 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return norm(lp(x, 4500) * env(n, 0.01, 0.12))


def s(k): return T[k][0]
def e(k): return T[k][1]


# ------------------------------------------------------------------ ambience
def amb(name, a, b, g, cut=None, src=None):
    src_ = S(name) if src is None else src; need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')
amb('birds', 0, e('flick'), -27); amb('town', 0, e('timelapse'), -31)
amb('birds', s('stage1'), s('fuel'), -30)
amb('crickets', s('weld'), e('weld'), -28)
amb('wind', s('fuel'), s('cd1'), -25, 2500); amb('wind', e('cd1'), s('orbit'), -22, 3000)
n = int((DUR - s('orbit')) * SR); put(A, s('orbit'), norm(lp(rng.standard_normal(n), 120)), -36, dur=None, fade=1.0, fin=0.4, name='space hush')

# ------------------------------------------------------------------ effects
put(W, 0.0, hiss(e('curve') + 0.3, 2000, 8000, 0.2, 0.6), -27, -0.3, dur=None, name='air leaking')
put(W, 0.15, S('creakw', 0.5), -16, 0.0, crack=True, dur=1.6, fade=0.6, name='ground groans')
put(W, 0.5, S('rumb2', 0.8), -20, 0.0, crack=True, dur=1.5, fade=0.5, name='wrinkle rolls')
put(W, s('hook') + 1.0, S('wood', 1.0) if (C / 'wood.wav').exists() else S('thud'), -18, -0.4, crack=True, dur=0.6, name='tree tips')
put(W, s('curve') + 0.3, lp(S('whoosh', 0.6), 1500), -16, 0.2, crack=True, dur=1.4, fade=0.5, name='lake sloshes')
put(W, s('curve') + 0.75, squeak(), -17, 0.0, name='MEME balloon squeak')            # the one meme sound
put(W, s('yard') + 0.1, hp(S('scrape', 1.4), 900), -20, 0.0, crack=True, dur=0.8, fade=0.2, name='blueprint unrolls')
put(W, s('yard') + 1.6, servo(0.9, True), -25, 0.4, name='Bolt rolls in')
put(W, s('patch') - 0.05, S('clink', 1.2), -19, 0.2, crack=True, dur=0.4, name='tin up')
put(W, s('flick') + 0.2, S('swish', 1.3), -18, 0.0, dur=0.4, name='flick')
put(W, s('flick') + 0.55, S('clink', 0.9), -18, -0.3, crack=True, dur=0.5, name='tin lands')
put(W, s('flick') + 0.6, servo(0.3, False), -24, 0.3, name='Bolt droops')
tl0, tl1 = s('timelapse'), e('timelapse')
put(W, tl0, hp(S('debris', 0.9), 300), -20, 0.0, crack=True, dur=1.3, fade=0.4, name='pad pours')
for k in range(6): put(W, tl0 + 1.5 + k * (tl1 - tl0 - 1.6) / 6, S('clang1' if k % 2 else 'clang2', 0.9 + 0.05 * k), -21, 0.2 * (k % 3 - 1), crack=True, dur=0.5, name='tower clangs')
for k in range(3): put(W, tl0 + k * (tl1 - tl0) / 3 + 0.4, S('swish', 0.7), -26, 0.0, dur=0.5, name='day/night')
put(W, tl0 + 1.2, hum(tl1 - tl0 - 1.2, 85, 110), -27, 0.3, dur=None, name='crane')
put(W, s('weld'), arc(e('weld') - s('weld') + 0.25), -17, 0.1, dur=None, name='weld arc')
put(W, s('stage1'), hum(e('stage1') - s('stage1') + 0.2, 90, 125), -21, 0.2, dur=None, name='crane slews')
put(W, s('stage1') + 0.3, S('creakw', 0.7), -20, 0.0, crack=True, dur=1.5, fade=0.5, name='cable strain')
put(W, s('stage1') + 0.8, S('rumb1', 0.7), -19, -0.2, crack=True, dur=1.8, fade=0.6, name='ground ripples')
for i, b in enumerate(T['bells']): put(W, b - 0.25, drill(0.32), -20, 0.15 * (i % 3 - 1), name='wrench')
for i, b in enumerate(T['bells']): put(W, b, S('clink', 0.8 + 0.03 * i), -24, 0.0, crack=True, dur=0.3, name='bell seats')
put(W, s('stack') + 0.45, S('deep', 1.1), -15, 0.0, crack=True, dur=1.0, fade=0.4, name='stage 1 seats')
put(W, s('stack') + 0.45, S('clang2', 0.7), -17, 0.0, crack=True, dur=0.8, name='stage 1 clang')
put(W, s('stack') + 1.15, S('clang1', 0.75), -18, 0.0, crack=True, dur=0.8, name='stage 2')
put(W, s('stack') + 2.0, S('clang1', 0.9), -19, 0.0, crack=True, dur=0.6, name='capsule')
put(W, s('andme') + 0.05, servo(0.35, True), -22, -0.2, name='Bolt turns')
put(W, s('seats') + 0.15, S('latch', 1.1), -16, 0.0, crack=True, dur=0.4, name='seat drops in')
put(W, s('seats') + 0.4, drill(0.4), -21, 0.1, name='seat bolted')
put(W, s('seats') + 0.6, S('sparkle', 1.2), -25, -0.2, dur=0.8, fade=0.3, name='hearts')
put(W, s('fuel') + 0.1, hiss(e('fuel') - s('fuel') + 0.6, 800, 5000, 0.6, 0.6), -20, 0.0, dur=None, name='venting')
put(W, s('fuel') + 0.6, S('ice1', 0.8), -21, 0.3, crack=True, dur=0.8, name='frost crackle')
put(W, s('fuel') + 1.6, S('ice2', 0.8), -22, -0.3, crack=True, dur=0.8, name='frost crackle')
put(W, s('fuel') + 0.3, S('thunder', 0.8), -24, 0.0, crack=True, dur=2.5, fade=1.0, name='sky lowers')
put(W, s('cd3') - 0.1, S('riser', 0.7), -24, 0.0, dur=e('cd1') - s('cd3'), fade=0.05, name='countdown riser')
put(W, s('cd1') + 0.05, S('latch', 0.7), -14, 0.0, crack=True, dur=0.4, name='freeze tick')
ig = T['ign']
put(W, ig - 0.02, S('bigboom', 0.85), -4, 0.0, crack=True, dur=2.0, fade=0.8, name='IGNITION')
put(W, ig, S('deep', 0.7), -6, 0.0, crack=True, dur=2.0, fade=0.8, name='ignition body')
put(W, ig + 0.05, S('nuke', 0.8), -10, 0.0, crack=True, dur=2.0, fade=0.8, name='ignition tail')
put(W, ig + 0.1, roar(s('orbit') - ig + 0.1), -8, 0.0, dur=None, fade=0.25, name='roar')
put(W, ig + 0.2, S('rumb1', 0.6), -11, -0.3, crack=True, dur=2.5, fade=1.0, name='pad shakes')
put(W, ig + 0.4, S('rumb2', 0.55), -12, 0.3, crack=True, dur=2.5, fade=1.0, name='pad shakes')
put(W, s('liftoff') + 2.55, S('whrise', 0.8), -11, 0.0, crack=True, dur=1.5, fade=0.5, name='through the clouds')
put(W, s('orbit') + 0.1, S('sparkle', 0.6), -26, 0.0, dur=1.2, fade=0.6, name='orbit shimmer')
put(W, s('orbit') + 2.1, hiss(T['plug'] - s('orbit') - 2.1, 600, 6000, 0.4, 0.05), -21, 0.2, dur=None, name='air jet')
put(W, s('toldyou') + 0.1, S('tap', 1.0), -18, 0.0, crack=True, dur=0.3, name='tin on glass')
put(W, T['flip'] + 0.05, S('whoosh1', 0.9), -15, -0.3, crack=True, dur=1.0, fade=0.3, name='flip')
put(W, T['flip'] + 0.3, roar(1.2), -15, 0.0, dur=None, fade=0.2, name='dive burn')
put(W, T['flip'] + 0.9, lp(S('fire', 1.0), 3000), -14, 0.0, dur=T['plug'] - T['flip'] - 0.9, fade=0.05, name='re-entry')
put(W, T['plug'] - 0.02, S('clang1', 0.5), -6, 0.0, crack=True, dur=1.2, fade=0.5, name='PLUG clang')
put(W, T['plug'], S('deep', 0.8), -6, 0.0, crack=True, dur=1.6, fade=0.7, name='plug body')
put(W, T['plug'] + 0.05, S('crack', 0.6), -12, 0.0, crack=True, dur=1.0, fade=0.4, name='ice cracks')
put(W, T['plug'] + 0.25, roar(e('inflate') - T['plug']), -17, 0.0, dur=None, fade=0.6, name='full throttle')
put(W, s('inflate') + 0.05, inflate(e('inflate') - s('inflate') + 0.4), -12, 0.0, dur=None, fade=0.4, name='inflating')
put(W, s('inflate') + 0.3, S('riser', 0.9), -22, 0.0, dur=e('inflate') - s('inflate'), fade=0.3, name='riser')
put(W, e('inflate') - 0.1, S('sparkle', 0.8), -18, 0.0, dur=1.4, fade=0.6, name='colour burst')
put(W, s('end') + 0.2, servo(0.8, True), -25, 0.2, name='Bolt rolls')
for k in range(3): put(W, e('end') - 0.85 + k * 0.22, S('tap', 0.9), -17, 0.1, crack=True, dur=0.25, name='pat pat')
put(W, e('end') + 0.05, S('ding', 1.0), -20, 0.0, crack=True, dur=1.2, fade=0.6, name='patched ding')

# ------------------------------------------------------------------ voices (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# effects and ambience ducked under the voices (7 dB / 4 dB), less over the ignition so the roar still hits
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.25 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
W *= (1 - g * (1 - db(-7)))[:, None]; A *= (1 - g * (1 - db(-4)))[:, None]
# the freeze on "One": the world goes quiet
f0, f1 = int(s('cd1') * SR), int(ig * SR); A[f0:f1] *= 0.15
OUT = W + V + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; effects ducked 7 dB under the voice; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
