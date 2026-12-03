#!/usr/bin/env python3
"""ep844 (INV-044 "How You Invented the Microwave"): the sound and the mix on the output timeline, from the director's word
times (T, copied from web/episodes/ep844.js) and the narration (build/ep844/timeline.json). NO music (the INV spec): Brady J dry,
the kitchen's room tone (the yard's birds after the wall goes) and short effects: ProSoundEffects / Creator Store clips
(build/ep844/sfx, tools/ep844/fetch.py) and synthesised ones (the ice crunch, the blowtorch roar, the magnetron hum, the chocolate
splat, the microwave hum, the keypad beeps). No canned laughter.

    python tools/ep844/mix.py   -> build/ep844/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep844'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep844/sfx')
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





T = dict(crack=0.06, waiting=2.22, l1=4.91, blast=5.13, ash=7.55, cut=7.9, middle1=8.29, frozen1=8.91, l2=9.70, radar=10.06,
         melts=11.0, pocket=12.06, vibrating=12.64, l3=14.93, box=16.37, spinning=17.35, plate=17.91, mesh=18.69, eyeballs=20.49,
         l4=21.25, impatient=22.11, tosses=23.07, fork=23.68, demands=24.45, instant=24.84, l5=25.87, wire=26.35, airport=27.19,
         dish=27.93, l6=28.66, plasma=29.38, vaporizes=29.92, kitchen=31.1, seconds=32.3, l7=33.83, lava=34.41, middle7=35.38,
         still=35.83, cold=36.2)
T['boom'] = T['plasma'] + 0.02; T['ding'] = T['seconds'] + 0.55; T['lever'] = T['dish'] + 0.05
CUT = dict(bite=0, timer=T['waiting'] - 0.06, glare=T['waiting'] + 1.15, torch=T['l1'] - 0.06, slice=T['cut'], mag=T['l2'] - 0.06,
           pocket=T['melts'] - 0.06, rings=T['vibrating'] - 0.06, box=T['l3'] - 0.06, plate=T['spinning'] - 0.2, door=T['mesh'] - 0.15,
           bro=T['l4'] - 0.06, roof=T['l5'] - 0.06, lever=T['dish'] - 0.4, climax=T['l6'] - 0.06, yard=T['kitchen'] - 0.25,
           gawk=T['seconds'] - 0.25, payoff=T['l7'] - 0.06)


def noise(n): return rng.standard_normal(n)


def icecrunch(d=0.32):
    """biting a frozen brick: a dense crackle of tiny snaps over a low crunch"""
    n = int(d * SR); tt = np.arange(n) / SR; x = 0.5 * bp(noise(n), 800, 5000) * np.exp(-tt / 0.09)
    for k in range(14):
        i = int(rng.uniform(0, d * 0.7) * SR); m = int(0.006 * SR)
        if i + m < n: x[i:i + m] += bp(noise(m), 2500, 11000) * np.exp(-np.arange(m) / (0.0012 * SR)) * rng.uniform(0.5, 1)
    x += 0.6 * lp(noise(n), 300) * np.exp(-tt / 0.05)
    return norm(x)


def torch(d=1.4):
    """a blowtorch: a hissing roar with a breathy rumble, a pop at the start"""
    n = int(d * SR); tt = np.arange(n) / SR
    roar = bp(noise(n), 300, 3500) * (1 + 0.15 * np.sin(2 * np.pi * 9 * tt)) + 0.7 * lp(noise(n), 180) + 0.25 * hp(noise(n), 5000)
    x = roar * env(n, 0.05, 0.3); m = int(0.04 * SR); x[:m] += 2 * lp(noise(m), 600) * np.exp(-np.arange(m) / (0.008 * SR))
    return norm(x)


def hum(d=1.4, f=120, fan=0.25):
    """mains hum with harmonics and a fan's air: the magnetron, the microwave running"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * tt) / h ** 1.3 for h in range(1, 9)) * (1 + 0.08 * np.sin(2 * np.pi * 3 * tt))
    x = x / 3 + fan * lp(noise(n), 1500)
    return norm(x * env(n, 0.08, 0.2))


def splat(d=0.25):
    """chocolate splat: a wet low squelch"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(noise(n), 900) * np.exp(-tt / 0.05) + 0.6 * np.sin(2 * np.pi * (220 - 300 * tt) * tt) * np.exp(-tt / 0.06)
    return norm(x)


def beep(f=2400, d=0.07):
    n = int(d * SR); tt = np.arange(n) / SR
    return norm(np.sign(np.sin(2 * np.pi * f * tt)) * 0.4 * env(n, 0.003, 0.01))


def ash(d=0.6):
    """charcoal crumbling: dry gritty crumble"""
    n = int(d * SR); tt = np.arange(n) / SR; x = 0.3 * bp(noise(n), 1500, 7000) * env(n, 0.02, 0.3)
    for k in range(30):
        i = int(rng.uniform(0, d * 0.8) * SR); m = int(0.004 * SR)
        if i + m < n: x[i:i + m] += bp(noise(m), 1000, 6000) * rng.uniform(0.2, 0.8)
    return norm(x)


def crackle(d=0.75, grow=True):
    """electric arcs: buzzing snaps that thicken"""
    n = int(d * SR); tt = np.arange(n) / SR; x = 0.25 * np.sign(np.sin(2 * np.pi * 100 * tt)) * hp(noise(n), 3000) * 0.5
    for k in range(60):
        u = rng.uniform(0, 1) ** (0.5 if grow else 1); i = int(u * d * SR); m = int(0.01 * SR)
        if i + m < n: x[i:i + m] += hp(noise(m), 1500) * np.exp(-np.arange(m) / (0.002 * SR)) * (0.4 + 0.6 * u)
    return norm(x * (np.linspace(0.3, 1, n) if grow else 1))


def sub(d=1.2):
    """the plasma ball's sub drop under the boom"""
    n = int(d * SR); tt = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (35 + 60 * np.exp(-tt / 0.15)) * tt) * np.exp(-tt / 0.4))


# ------------------------------------------------------------------ ambience: the kitchen's room tone, the roof's / yard's birds
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
for k, a, b in seg:
    out = k in ('roof',) or (k in ('climax', 'yard', 'gawk', 'payoff') and a >= T['boom'] - 0.1)
    for name, g in ([('birds', -30)] if out else [('room', -32)]):
        src_ = S(name); L = len(src_); off = int((a * 1.37 * SR)) % max(1, L - int((b - a) * SR) - 1)
        put(A, a, src_[off:off + int((b - a) * SR) + 1], g, 0.0, dur=None, fade=0.04, fin=0.03, name='amb')
put(A, T['boom'] + 0.3, S('birds'), -30, 0.0, dur=CUT['yard'] - T['boom'] - 0.3, fin=0.5, fade=0.05, name='amb')   # the sky pours in

# ------------------------------------------------------------------ 1 hook: the bite, the timer
put(W, T['crack'], icecrunch(), -8, 0.0, name='bite crunch')
for i in range(4):
    put(W, CUT['timer'] + 0.1 + i * 0.55, S('tick', 0.85), -16, 0.15, crack=True, dur=0.45, name='slow tick')
# ------------------------------------------------------------------ 2 the naive fix: torches, ash, the ice core
put(W, T['blast'] - 0.08, S('fire', 1.3), -18, -0.1, crack=True, dur=0.5, fade=0.2, name='torch light')
put(W, T['blast'], torch(2.2), -13, -0.1, dur=2.2, fade=0.3, name='torch roar')
put(W, T['blast'] + 0.03, torch(2.2), -16, 0.15, dur=2.2, fade=0.3, name='torch roar 2')
put(W, T['ash'] - 0.1, ash(), -15, 0.0, name='ash crumble')
put(W, T['cut'] + 0.05, S('swish', 1.4), -22, 0.0, dur=0.3, name='knife')
put(W, T['cut'] + 0.3, S('clink', 1.3), -14, 0.0, crack=True, dur=0.45, name='ice clink')
# ------------------------------------------------------------------ 3 the true science: magnetron hum, chocolate
put(W, CUT['mag'], hum(CUT['box'] - CUT['mag'], f=120, fan=0.1), -21, 0.0, dur=None, fade=0.2, fin=0.15, name='em hum')
put(W, T['melts'] + 0.35, splat(), -14, 0.1, name='choc splat')
put(W, T['melts'] + 0.75, splat(0.18), -19, 0.1, name='drip')
# ------------------------------------------------------------------ 4 the Faraday box
for i in range(4):
    put(W, CUT['box'] + 0.15 + i * 0.22, S('slam', 1.5 + 0.1 * i), -15 - i, (-0.2 + 0.13 * i), crack=True, dur=0.35, name='panel slam')
put(W, CUT['box'] + 1.05, S('crash', 1.6), -19, 0.0, crack=True, dur=0.4, fade=0.2, name='box clang')
put(W, CUT['plate'] + 0.35, S('clink', 1.0), -13, 0.0, crack=True, dur=0.6, fade=0.3, name='plate chime')
put(W, CUT['plate'] + 0.38, S('sparkle', 1.2), -24, 0.0, crack=True, dur=0.6, fade=0.3, name='glass shimmer')
put(W, CUT['door'] + 0.2, S('latch', 1.0), -15, 0.1, crack=True, dur=0.4, name='door latch')
put(W, CUT['door'] + 0.3, hum(CUT['bro'] - CUT['door'] - 0.3, f=60, fan=0.35), -22, 0.0, dur=None, fade=0.2, fin=0.2, name='mw hum')
# ------------------------------------------------------------------ 5 the mistake: foil, fork, +30, the dish, the breaker
put(W, T['impatient'] + 0.1, S('crumple', 1.3), -19, -0.1, crack=True, dur=0.4, name='foil')
put(W, T['tosses'] + 0.1, S('whoosh', 1.7), -22, 0.0, crack=True, dur=0.35, name='fork toss')
put(W, T['fork'], S('dishes', 1.3), -13, 0.0, crack=True, dur=0.5, fade=0.2, name='fork clatter')
put(W, T['fork'] + 0.5, S('latch', 0.9), -17, 0.0, crack=True, dur=0.35, name='door shut')
for i in range(3):
    put(W, T['demands'] + 0.02 + i * 0.13, beep(2600 - 200 * (i == 2)), -20, 0.1, name='keypad')
put(W, T['instant'], hum(CUT['roof'] - T['instant'], f=60, fan=0.35), -20, 0.0, dur=None, fade=0.1, fin=0.1, name='mw hum 2')
put(W, CUT['roof'] + 0.3, S('scrape', 0.7), -24, 0.2, crack=True, dur=1.0, fade=0.4, name='cable')
put(W, T['wire'] + 0.1, S('steam', 0.6), -27, 0.0, dur=1.2, fade=0.4, fin=0.2, name='dish servo')
put(W, T['lever'] - 0.02, S('punch', 0.55), -6, 0.2, crack=True, dur=0.5, name='breaker CLACK')
put(W, T['lever'] + 0.01, S('thud', 0.9), -12, 0.2, crack=True, dur=0.4, name='breaker thud')
put(W, T['lever'] + 0.05, hum(T['l6'] - T['lever'] + 0.1, f=50, fan=0.1), -16, 0.0, dur=None, fade=0.05, fin=0.1, name='power surge')
# ------------------------------------------------------------------ 6 the climax: arcs, plasma, the wall, the DING
put(W, T['l6'] - 0.05, crackle(T['boom'] - T['l6'] + 0.05), -12, 0.0, dur=None, fade=0.01, name='arc crackle')
put(W, T['l6'] + 0.1, S('zap2', 1.1), -14, 0.1, crack=True, dur=T['boom'] - T['l6'] - 0.1, fade=0.02, name='zap')
put(W, T['boom'] - 0.02, S('bigboom', 1.0), -4, 0.0, crack=True, dur=2.2, fade=0.9, name='plasma boom')
put(W, T['boom'], sub(1.4), -6, 0.0, name='sub')
put(W, T['boom'] + 0.02, S('zap', 0.8), -12, 0.0, crack=True, dur=0.8, fade=0.3, name='plasma zap')
put(W, T['boom'] + 0.08, S('glass', 1.1), -16, -0.3, crack=True, dur=1.0, fade=0.4, name='window')
for i in range(7):
    put(W, T['boom'] + 0.55 + i * 0.21, S('crash' if i % 2 else 'thud', 1.2 + 0.12 * (i % 3)), -17 - (i % 3), (-0.4 + 0.13 * i), crack=True, dur=0.4, name='blocks land')
put(W, T['ding'], S('ding', 1.0), -9, 0.0, crack=True, dur=1.4, fade=0.6, name='DING')
# ------------------------------------------------------------------ 7 the payoff: the lava plate, the cold middle
put(W, CUT['payoff'], S('sizzle', 1.2), -24, 0.0, dur=T['lava'] - CUT['payoff'] + 0.4, fade=0.3, fin=0.1, name='plate sizzle')
put(W, T['lava'] - 0.02, S('sizzle', 1.6), -14, -0.1, crack=True, dur=0.4, fade=0.2, name='touch')
put(W, T['lava'] + 0.02, S('yelp', 1.0), -9, -0.1, crack=True, dur=0.9, fade=0.25, name='OW')
put(W, T['middle7'] + 0.12, icecrunch(0.35), -8, 0.1, name='icy crunch')
put(W, T['still'] - 0.1, S('sparkle', 1.6), -24, 0.1, crack=True, dur=0.6, fade=0.3, name='frost')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# effects and ambience ducked under the narrator (6 dB / 4 dB) so no word is masked; the boom and DING duck less
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.25 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
W *= (1 - g * (1 - db(-6)))[:, None]; A *= (1 - g * (1 - db(-4)))[:, None]
OUT = W + V + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; effects ducked 6 dB under the voice; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
