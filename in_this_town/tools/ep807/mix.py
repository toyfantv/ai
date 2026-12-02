#!/usr/bin/env python3
"""ep807 (UNH-018 "How to Boil an Egg"): the sound and the mix on the output timeline, from the director's events
(build/ep807/events.json) and the narration (build/ep807/timeline.json). NO music (the UNH spec): Brady J, each place's ambience
(the kitchen's room tone, the bathroom's, the sea's harbour water and gulls) and short effects, none longer than 1.5 s:
ProSoundEffects / Creator Store clips (build/ep807/sfx, tools/ep807/fetch.py) and synthesised ones (the stamp thump, the egg crack,
the tiny bugle, the hob click). No canned laughter, no voice but the narrator's.

    python tools/ep807/mix.py   -> build/ep807/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep807'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep807/sfx')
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




def crack():
    """an eggshell cracking: two or three dry tiny snaps over a soft crunch"""
    n = int(0.22 * SR); tt = np.arange(n) / SR; x = 0.35 * bp(rng.standard_normal(n), 1500, 7000) * np.exp(-tt / 0.06)
    for k, t0 in enumerate([0.0, 0.035, 0.08]):
        i = int(t0 * SR); m = int(0.012 * SR); x[i:i + m] += bp(rng.standard_normal(m), 2500, 10000) * np.exp(-np.arange(m) / (0.0015 * SR)) * (1 - 0.25 * k)
    return norm(x)


def bugle(notes=((0, 0.11), (4, 0.11), (7, 0.11), (12, 0.38)), f0=880):
    """a tiny general's bugle call: a thin brass-like square-ish tone, high (he is 4 cm tall)"""
    out = []
    for semi, d in notes:
        n = int(d * SR); tt = np.arange(n) / SR; f = f0 * 2 ** (semi / 12) * (1 + 0.004 * np.sin(2 * np.pi * 6 * tt))
        ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(h * ph) / h ** 0.8 for h in range(1, 8))
        out.append(lp(x, 6000) * env(n, 0.01, 0.03)); out.append(np.zeros(int(0.02 * SR)))
    return norm(np.concatenate(out))


def stamp():
    """the step card stamping in: a low thump with a short paper slap"""
    n = int(0.18 * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * (70 + 90 * np.exp(-tt / 0.02)) * tt) * np.exp(-tt / 0.05) + 0.5 * bp(rng.standard_normal(n), 1200, 6000) * np.exp(-tt / 0.012)
    return norm(x)


def click():
    """the hob knob: a ratchet of three clicks then a gas 'whump'"""
    n = int(0.6 * SR); x = np.zeros(n)
    for t0 in [0.0, 0.07, 0.14]:
        i = int(t0 * SR); m = int(0.006 * SR); x[i:i + m] += bp(rng.standard_normal(m), 2000, 8000) * np.exp(-np.arange(m) / (0.001 * SR))
    i = int(0.25 * SR); m = n - i; tt = np.arange(m) / SR
    x[i:] += 0.6 * lp(rng.standard_normal(m), 500) * env(m, 0.03, 0.25)
    return norm(x)


E = EV; FX = EV['fx']
# ------------------------------------------------------------------ ambience per place (not effects)
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
SETS = {'bath': 'bath', 'bathEnd': 'bath', 'sea': 'sea'}
AMB = {'kit': [('room', -31, None)], 'bath': [('room', -33, 3000)], 'sea': [('harbor', -20, None)]}
for k, a, b in seg:
    for name, g, cut in AMB[SETS.get(k, 'kit')]:
        src_ = S(name); L = len(src_); off = int((a * 1.37 * SR)) % max(1, L - int((b - a) * SR) - 1)
        piece = src_[off:off + int((b - a) * SR) + 1]
        if cut: piece = lp(piece, cut)
        put(A, a, piece, g, 0.0, dur=None, fade=0.04, fin=0.03, name='amb')

# ------------------------------------------------------------------ effects
for ts in FX['steps']:
    put(W, ts + 0.02, stamp(), -14, 0.0, name='step stamp')                                                    # every step card
put(W, E['steps'][5] - 0.6, S('swish', 1.2), -24, 0.0, dur=0.4, name='-')
put(W, CUT['tap'] + 0.1, S('faucet'), -21, -0.2, dur=1.45, fade=0.4, fin=0.05, name='faucet')               # water. in a pot
put(W, CUT['bath'] + 0.25, S('splash', 1.4), -20, 0.1, crack=True, dur=0.7, fade=0.3, name='bath splash')     # not the bath
put(W, CUT['sea'] + 0.05, S('splash', 0.9), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='sea splash')      # not the sea
put(W, E['walnut'] - 0.25, S('swish', 1.5), -24, 0.0, dur=0.25, name='fall')
put(W, E['walnut'] + 0.06, S('bonk'), -12, 0.0, crack=True, dur=0.6, fade=0.2, name='walnut')                  # you absolute walnut
put(W, E['l3'] + 0.1, click(), -17, 0.2, name='hob')                                                         # heat
put(W, E['dragon'] - 0.05, S('roar', 1.25), -15, 0.3, crack=True, dur=1.0, fade=0.4, name='dragon roar')    # not a dragon
put(W, E['dragon'] + 0.15, S('fire', 1.0), -15, 0.2, crack=True, dur=1.3, fade=0.5, name='fire')
put(W, E['in4'] - 0.3, S('thud', 0.6), -18, 0.3, crack=True, dur=0.6, name='wing bump')                       # who let a dragon in
put(W, E['steps'][2] + 0.6, S('swish', 1.4), -26, 0.0, dur=0.35, name='egg up')
put(W, FX['slip'], S('swish', 1.8), -22, 0.1, dur=0.3, name='slip')                                            # gently
put(W, FX['hit'], crack(), -9, 0.1, name='crack')                                                              # you've cracked it
put(W, FX['hit'] + 0.33, S('tick', 1.0), -22, 0.15, crack=True, dur=0.2, name='land')
put(W, E['general'] - 0.2, S('crumple', 1.6), -22, 0.0, crack=True, dur=0.5, name='shell')                     # the general climbs out
put(W, E['war'] - 0.45, bugle(), -17, 0.1, name='bugle')                                                       # declared war
put(W, FX['flag'], S('thud', 1.6), -20, 0.1, crack=True, dur=0.3, name='flag in butter')
put(W, E['spatula'] + 0.1, S('clink', 0.8), -18, -0.2, crack=True, dur=0.4, name='spatula')                   # grab a spatula
for i in range(10):                                                                                              # the toaster launches toast
    t0 = E['toaster'] - 0.1 + i * 0.32
    if t0 < CUT['battle'] or t0 > CUT['hold']: continue
    put(W, t0, S('pop', 1.0 + 0.1 * (i % 3)), -19 - (i % 2), (0.3 if i % 2 else -0.1), crack=True, dur=0.3, name='toast pop')
    put(W, t0 + 0.02, S('whoosh', 1.6), -28, 0.0, crack=True, dur=0.4, name='toast fly')
put(W, E['bacon'] - 0.2, S('sizzle'), -22, -0.2, dur=1.45, fade=0.5, fin=0.1, name='bacon sizzle')            # the bacon switched sides
put(W, E['switched'] + 0.05, S('swish', 1.3), -21, -0.2, dur=0.35, name='turn')
for i in range(9):                                                                                               # the sausages charge
    put(W, E['sausages'] + 0.1 + i * 0.16, S('thud', 1.4 + 0.15 * (i % 3)), -25, 0.4 - 0.1 * i, crack=True, dur=0.2, name='sausage steps')
put(W, FX['crash'] - 0.02, S('boomd', 1.2), -10, 0.0, crack=True, dur=0.9, fade=0.4, name='line breaks')    # hold the line
put(W, FX['crash'], S('dishes', 1.1), -16, 0.1, crack=True, dur=0.8, fade=0.3, name='clatter')
put(W, E['surrender'] + 0.05, S('swish', 0.8), -22, 0.0, dur=0.5, name='towel')                               # surrender
put(W, E['egg14'], bugle(((12, 0.09), (7, 0.09), (12, 0.3))), -20, 0.1, name='bugle 2')                      # you work for the egg now
put(W, CUT['bathEnd'] + 0.25, S('splash', 2.2), -21, 0.0, crack=True, dur=0.5, fade=0.2, name='tiny splash')  # he wants a bath
put(W, E['boil'] + 0.6, S('thud', 1.1), -20, 0.0, crack=True, dur=0.4, name='pot down')                        # boil the damn water
put(W, E['water'] - 0.1, S('fire', 1.1), -15, 0.3, crack=True, dur=1.2, fade=0.5, name='fire 2')
put(W, E['water'] + 0.3, S('bubbles', 1.0), -19, 0.0, dur=1.2, fade=0.4, name='boil')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# effects and ambience ducked under the narrator (7 dB / 4 dB) so no word is masked
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.25 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
W *= (1 - g * (1 - db(-7)))[:, None]; A *= (1 - g * (1 - db(-4)))[:, None]
OUT = W + V + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; effects ducked 7 dB under the voice; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
