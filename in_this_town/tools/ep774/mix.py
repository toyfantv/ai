#!/usr/bin/env python3
"""ep774 (UNH-014 "Your Locker Starts Ringing"): the sound and the mix on the output timeline, from the director's events
(build/ep774/events.json) and the narration (build/ep774/timeline.json). NO music (the UNH rule since 12-01): the narrator,
an ambience per place (corridor murmur, gym echo, lava rumble and bubbling, the moon's quiet office, the bakery) and short effects
(none longer than 1.5 s): ProSoundEffects clips from Roblox's licensed library (build/ep774/sfx, tools/ep774/fetch.py) and a
synthesised clipboard tick. No canned laughter, no voice but the narrator's.

    python tools/ep774/mix.py   -> build/ep774/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep774'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep774/sfx')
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


# ------------------------------------------------------------------ synthesised pieces

def tick():
    n = int(0.03 * SR); return norm(bp(rng.standard_normal(n), 2000, 7000) * np.exp(-np.arange(n) / (0.003 * SR)))


def tile(a, n, off=0):
    """a loop of `a` n samples long from offset off (crossfaded at the seams)"""
    out = np.zeros((n, 2)); i = 0; k = int(0.05 * SR); p = off % max(1, len(a) - k)
    while i < n:
        seg = a[p:].copy(); m = min(len(seg), n - i)
        if i > 0: seg[:k] *= np.linspace(0, 1, k)[:, None]; out[max(0, i - k):i] *= 1.0
        out[i:i + m] += seg[:m]; i += m - k if m == len(seg) else m; p = 0
    return out


E = EV; T = E
# ------------------------------------------------------------------ ambience per place
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
SET = {'ring': 'hall', 'answer': 'hall', 'mistake': 'teal', 'register': 'gym', 'vault': 'gym', 'crater': 'gym', 'viking': 'volc', 'duel': 'volc',
       'moon': 'moon', 'trophy': 'moon', 'pop': 'volc', 'sail': 'volc', 'crash': 'bake', 'unfold': 'bake', 'combat': 'bake', 'tray': 'bake',
       'foryou': 'hall', 'split': 'hall', 'medal': 'gym'}
AMB = {'hall': [('crowd', -27, None), ('room', -32, None)], 'gym': [('gymamb', -24, None), ('crowd', -33, 3000)],
       'volc': [('fire', -21, 900), ('bubbles', -24, None), ('wind', -30, 600)], 'moon': [('room', -33, 2500)],
       'bake': [('room', -29, None), ('crowd', -34, None)], 'teal': []}
for k, a, b in seg:
    for i, (nm, g, f) in enumerate(AMB[SET[k]]):
        src_ = S(nm); n = int((b - a) * SR) + 1; piece = tile(src_, n, int((a * 1.37 + i * 3.1) % 7 * SR))
        if f: piece = lp(piece, f)
        if SET[k] == 'volc' and nm == 'fire': piece = piece + 0.8 * lp(tile(S('boomd', 0.6), n), 160)   # the lava's low rumble
        put(A, a, piece, g, 0.0, dur=None, fade=0.04, fin=0.03, name='amb')

# ------------------------------------------------------------------ effects
C0 = CUT
# 1-2: the locker rings (bursts), he opens it and lifts the receiver
put(W, 0.0, S('ring'), -13, -0.2, dur=1.45, fade=0.1, name='ring')
put(W, E['most'] - 0.05, S('latch'), -17, -0.2, crack=True, dur=0.4, name='latch')
put(W, E['most'] + 0.02, S('creak_s', 1.2), -21, -0.2, dur=0.7, fade=0.3, name='door')
put(W, E['most'] + 0.4, S('clink', 1.3), -22, -0.1, crack=True, dur=0.3, name='pick up')
# 3: the mistake: the earpiece blasts (a ring through a tiny speaker, distorted)
blast = np.tanh(5 * bp(S('ring2'), 900, 4200)); put(W, E['l1'] + 0.18, blast, -11, 0.0, dur=0.8, fade=0.2, name='blast')
put(W, E['l1'] + 0.18, S('boing', 1.0), -22, 0.0, crack=True, dur=0.6, fade=0.2, name='boing')
# 4: the register: the whistle, the clipboard ticks
put(W, E['l2'] + 0.12, S('whistle'), -20, 0.25, crack=True, dur=0.75, fade=0.2, name='whistle')
for k in range(3): put(W, E['enrol'] + 0.3 + k * 0.17, tick(), -24, 0.3, name='tick')
# 5: the run, the springboard, the vault
vt = E['vault'] + 0.06
for k in range(3): put(W, C0['vault'] + 0.04 + k * 0.08, S('stepw', 1.2), -20, 0.0, crack=True, dur=0.15, name='steps')
put(W, vt - 0.01, S('pound', 0.85), -12, 0.0, crack=True, dur=0.45, fade=0.2, name='springboard')
put(W, vt, S('boing', 0.8), -21, 0.0, crack=True, dur=0.6, fade=0.25, name='spring')
put(W, vt + 0.08, S('whoosh1', 1.0), -18, 0.0, crack=True, dur=0.6, fade=0.2, name='flight')
# 6: the floor opens: a crack, the rumble, he drops (a short yelp)
put(W, E['into'] + 0.04, S('thunder', 1.0), -12, 0.0, crack=True, dur=1.3, fade=0.6, name='floor gives')
put(W, E['into'] + 0.06, S('crumple', 0.7), -16, 0.0, crack=True, dur=0.6, fade=0.2, name='boards')
put(W, E['into'] + 0.42, S('yelp', 1.0), -15, 0.0, crack=True, dur=0.8, fade=0.2, name='yelp')
put(W, E['into'] + 0.5, S('whoosh2', 0.8), -19, 0.0, crack=True, dur=0.6, fade=0.3, name='fall')
# 7: he lands on the ledge; the homework
put(W, E['where'] + 0.12, S('thud'), -12, 0.0, crack=True, dur=0.5, fade=0.2, name='land')
put(W, E['homework'] - 0.05, S('crumple', 1.3), -21, 0.2, crack=True, dur=0.4, fade=0.15, name='book')
# 8: THE DUEL: whooshes, two clashes (clang + ice), a spin, the trout on the helmet
a = E['l3']; c1, c2, h = a + 0.45, a + 0.85, E['trout'] - 0.02
put(W, c1 - 0.16, S('whoosh1', 1.2), -20, 0.1, crack=True, dur=0.25, name='w1')
put(W, c1, S('clang1'), -11, 0.1, crack=True, dur=0.9, fade=0.4, name='clash 1')
put(W, c1 + 0.01, S('ice1', 1.1), -17, 0.1, crack=True, dur=0.6, fade=0.2, name='ice 1')
put(W, c2 - 0.18, S('whoosh2', 1.2), -20, -0.1, crack=True, dur=0.25, name='w2')
put(W, c2, S('clang2', 1.08), -11, -0.1, crack=True, dur=0.9, fade=0.4, name='clash 2')
put(W, c2 + 0.01, S('ice2', 1.15), -17, -0.1, crack=True, dur=0.6, fade=0.2, name='ice 2')
put(W, c2 + 0.12, S('spin', 1.1), -18, 0.0, crack=True, dur=0.6, fade=0.2, name='spin')
put(W, h, S('helm', 0.9), -8, 0.0, crack=True, dur=1.2, fade=0.5, name='helmet')
put(W, h + 0.01, S('ice2', 0.9), -13, 0.0, crack=True, dur=0.8, fade=0.3, name='ice 3')
put(W, h, S('punch1'), -14, 0.0, crack=True, dur=0.4, name='smack')
# 9-10: the moon stamps the complaint; the trophy
put(W, E['until'] + 0.25, S('swish', 1.4), -24, 0.0, dur=0.35, fade=0.1, name='stamp lift')
put(W, E['complaint'] + 0.02, S('pound', 1.25), -10, 0.0, crack=True, dur=0.4, fade=0.15, name='stamp')
put(W, E['l4'] + 0.15, S('sparkle', 1.1), -18, 0.2, dur=1.0, fade=0.4, name='trophy')
put(W, E['l4'] + 0.2, S('ding', 1.2), -20, 0.2, crack=True, dur=0.9, fade=0.5, name='trophy ding')
# 11: the pop
put(W, E['you4'] - 0.45, S('riser'), -21, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')
put(W, E['you4'] - 0.05, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')
put(W, E['you4'] - 0.02, S('sparkle'), -20, 0.2, dur=1.1, fade=0.5, name='sting')
# 12: the longship across the lava
put(W, E['l5'] + 0.1, S('creakw', 0.9), -18, -0.2, dur=1.4, fade=0.5, name='hull')
put(W, E['l5'] + 0.05, S('whoosh2', 0.6), -24, 0.2, dur=1.2, fade=0.4, name='sail wind')
# 13: through the bakery window: glass, the crash, the shop bell, bread thumps, the customers gasp
b0 = E['invade'] + 0.02
put(W, b0, S('crash'), -11, 0.0, crack=True, dur=1.3, fade=0.6, name='crash')
put(W, b0 + 0.01, S('glass'), -9, 0.1, crack=True, dur=1.3, fade=0.5, name='glass')
put(W, b0 + 0.04, S('shopbell'), -17, -0.3, crack=True, dur=1.0, fade=0.5, name='shop bell')
for k in range(4): put(W, b0 + 0.45 + k * 0.16 + 0.03 * k * k, S('thud', 1.6 + 0.1 * k), -22 - k, -0.3 + 0.2 * k, crack=True, dur=0.25, name='bread')
put(W, b0 + 0.25, S('gasp'), -21, -0.4, crack=True, dur=1.2, fade=0.5, name='gasp')
# 14: the baker whistles, the oven opens, the croissant unfolds
put(W, E['defeat'] + 0.0, S('whistle2', 1.25), -18, 0.3, crack=True, dur=0.6, fade=0.15, name='baker whistle')
put(W, E['defeat'] + 0.18, S('oven'), -17, 0.3, crack=True, dur=0.7, fade=0.3, name='oven')
put(W, E['defeat'] + 0.3, S('creak_s', 0.7), -20, 0.3, dur=0.8, fade=0.3, name='unfold')
put(W, E['defeat'] + 0.25, S('poof', 0.9), -21, 0.3, crack=True, dur=0.7, fade=0.3, name='flour puff')
# 15: THE COMBAT: the charge (heavy steps), hit 1, the whip pan, the big hit (flour whump), it kneels
a = E['croissant5']; h1, h2 = a + 0.55, E['combat'] + 0.04
for k in range(4): put(W, a + 0.1 + k * 0.09, S('pound', 0.7), -21 + k, 0.2 - 0.12 * k, crack=True, dur=0.2, name='charge')
put(W, h1 - 0.12, S('whoosh1', 1.0), -18, -0.1, crack=True, dur=0.3, name='swing 1')
put(W, h1, S('punch2'), -12, 0.0, crack=True, dur=0.5, name='hit 1')
put(W, h1 + 0.01, S('splat', 1.1), -17, 0.0, crack=True, dur=0.5, fade=0.15, name='dough 1')
put(W, h2 - 0.15, S('whoosh2', 1.1), -17, 0.0, crack=True, dur=0.3, name='swing 2')
put(W, h2, S('punch1', 0.85), -8, 0.0, crack=True, dur=0.6, fade=0.2, name='hit 2')
put(W, h2 + 0.01, S('poof', 0.75), -11, 0.0, crack=True, dur=1.0, fade=0.4, name='flour whump')
put(W, h2 + 0.02, S('splat', 0.9), -14, 0.0, crack=True, dur=0.6, fade=0.2, name='dough 2')
put(W, h2 + 0.3, S('flop', 0.8), -14, 0.1, crack=True, dur=0.6, fade=0.2, name='kneel')
# 16: the tray: the phone rings (bursts), he takes it
put(W, E['l6'] + 0.05, S('ring2', 1.05), -17, 0.1, dur=1.4, fade=0.15, name='ring tray')
put(W, E['phone'] + 0.25, S('tap'), -18, 0.0, crack=True, dur=0.3, name='take')
# 17: the corridor: one last ring, then "it is for you"
put(W, E['l7'] + 0.02, S('ring2', 1.05), -18, 0.0, dur=min(1.4, E['you7'] - E['l7'] - 0.3), fade=0.12, name='ring corridor')
# 18-19: the split frame (a payphone click), the medal
put(W, C0['split'] + 0.02, S('swish', 1.6), -21, 0.0, dur=0.3, fade=0.1, name='split wipe')
put(W, C0['split'] + 0.25, S('latch', 1.4), -22, 0.3, crack=True, dur=0.3, name='payphone')
put(W, E['gym9'] - 0.05, S('ding', 1.1), -16, 0.1, crack=True, dur=1.2, fade=0.6, name='medal')
put(W, E['gym9'] - 0.03, S('sparkle', 1.1), -20, 0.1, dur=1.2, fade=0.6, name='medal sparkle')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# the ambience ducks 4 dB under the narrator
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
A *= (1 - g * (1 - db(-4)))[:, None]
k = int(0.4 * SR); A[N - k:] *= np.linspace(1, 0, k)[:, None]

OUT = W + V + M + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
