#!/usr/bin/env python3
"""ep776 (UNH-016 "Your School Photo Blinks"): the sound and the mix on the output timeline, from the director's events
(build/ep776/events.json) and the narration (build/ep776/timeline.json). NO music (the UNH spec): the narrator, each place's
ambience (the hall's murmur and room tone, the field's town air and birds, the jungle's birds and insects, the polar wind) and one
or two short effects per picture, none longer than 1.5 s: ProSoundEffects / Creator Store clips (build/ep776/sfx,
tools/ep776/fetch.py) and synthesised ones (the blink blip, the noodle slices, the referee's whistle, snowball hits, the comb).
No canned laughter, no voice but the narrator's.

    python tools/ep776/mix.py   -> build/ep776/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep776'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep776/sfx')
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
def blip():
    """the portrait's blink: a tiny soft 'plip' (a falling sine with a click)"""
    n = int(0.09 * SR); tt = np.arange(n) / SR
    f = 1700 * np.exp(-tt / 0.05) + 700
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.025))


def slice_():
    """the katana through foam: a quick bright 'shk' with a soft squeak"""
    n = int(0.16 * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 3000, 11000) * np.exp(-tt / 0.02) + 0.5 * np.sin(2 * np.pi * (900 + 1400 * tt / 0.16) * tt) * np.exp(-tt / 0.05)
    return norm(x)


def whistle(d=0.6):
    """a referee's pea whistle: a ~2.9 kHz tone trilled ~28 Hz by the pea, a breathy edge"""
    n = int(d * SR); tt = np.arange(n) / SR
    tr = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 28 * tt))
    f = 2900 * (1 + 0.025 * np.sin(2 * np.pi * 28 * tt))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * tr + 0.25 * bp(rng.standard_normal(n), 2500, 6000)
    return norm(lp(x, 7000) * env(n, 0.02, 0.08))


def splat(big=1.0):
    """a snowball landing: a soft low 'pff' with crunchy snow"""
    d = 0.18 + 0.35 * (big - 1) / 6; n = int(d * SR); tt = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 900 / big ** 0.5) * np.exp(-tt / (0.035 * big ** 0.6)) + 0.4 * bp(rng.standard_normal(n), 1500, 6000) * np.exp(-tt / (0.05 * big ** 0.5))
    return norm(x)


def comb(d=1.1, teeth=60):
    """a comb drawn through hair: a fast run of tiny ticks over a soft rustle"""
    n = int(d * SR); x = 0.3 * bp(rng.standard_normal(n), 2000, 9000) * env(n, 0.05, 0.2)
    for k in range(teeth):
        i = int((0.05 + 0.9 * d * k / teeth) * SR); m = int(0.004 * SR)
        x[i:i + m] += bp(rng.standard_normal(m), 3000, 9000) * np.exp(-np.arange(m) / (0.0008 * SR)) * 0.8
    return norm(x)


E = EV; FX = EV['fx']
# ------------------------------------------------------------------ ambience per place (not effects)
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
SETS = {'hook': 'hall', 'retake': 'hall', 'mistake': 'teal', 'trade': 'field', 'launch': 'field', 'ring': 'sky', 'raffle': 'jungle', 'buy': 'jungle',
        'fight': 'jungle', 'bow': 'jungle', 'pop': 'jungle', 'ice': 'ice', 'war': 'ice', 'ship': 'ice', 'comb': 'ice', 'gleam': 'ice', 'wall': 'hall', 'penguinP': 'hall'}
AMB = {'hall': [('crowd', -27, None), ('room', -31, None)], 'field': [('town', -27, None), ('birds', -29, None)], 'sky': [('polar', -27, 2500)],
       'jungle': [('birds', -26, None), ('insects', -30, None)], 'ice': [('polar', -22, 1800)], 'teal': []}
for k, a, b in seg:
    for name, g, cut in AMB[SETS[k]]:
        src_ = S(name); L = len(src_); off = int((a * 1.37 * SR)) % max(1, L - int((b - a) * SR) - 1)
        piece = src_[off:off + int((b - a) * SR) + 1]
        if cut: piece = lp(piece, cut)
        put(A, a, piece, g, 0.0, dur=None, fade=0.04, fin=0.03, name='amb')

# ------------------------------------------------------------------ effects, one or two per picture
for tb in [1.35, 4.75, 28.55, 30.25]:
    put(W, tb, blip(), -24, 0.15, name='blink')                                                           # the portrait blinks
put(W, FX['flash'] - 0.02, S('shutter'), -15, -0.2, crack=True, dur=0.45, fade=0.12, name='shutter')     # the retake
put(W, E['backpack'] - 0.05, S('swish', 1.3), -20, 0.1, dur=0.5, fade=0.15, name='backpack')             # traded for a catapult
put(W, E['catapult'] + 0.05, S('creak_s', 1.1), -19, -0.1, dur=0.9, fade=0.3, name='rope creak')
put(W, FX['launch'] + 0.1, S('boomd', 1.3), -15, 0.0, crack=True, dur=0.7, fade=0.3, name='arm')          # the arm slams the crossbar
put(W, FX['launch'] + 0.12, S('whoosh', 0.9), -13, 0.0, crack=True, dur=0.85, fade=0.2, name='launch')
put(W, FX['ring'] - 0.05, S('poof', 0.8), -15, 0.0, crack=True, dur=0.9, fade=0.3, name='cloud ring')       # through the cloud ring
put(W, FX['ring'] - 0.15, S('whoosh', 1.15), -18, 0.2, crack=True, dur=0.7, fade=0.2, name='dive')
put(W, E['raffle'] + 0.05, S('punch'), -15, 0.15, crack=True, dur=0.4, name='ticket')                      # raffle tickets
put(W, E['l3'] + 0.33, S('clink', 1.4), -19, 0.1, crack=True, dur=0.35, name='coin')                         # buy one
put(W, FX['gong'] + 0.02, S('bell', 0.5), -12, 0.25, crack=True, dur=1.45, fade=0.6, name='gong')            # the tail hits the gong
put(W, E['samurai'] - 0.22, S('draw'), -14, -0.2, crack=True, dur=0.9, fade=0.3, name='draw')               # the samurai draws
for i, ts in enumerate(FX['slash']):
    put(W, ts - 0.1, S('swing', 1.1 + 0.08 * i), -17, -0.15, crack=True, dur=0.35, name='swing')           # three cuts
    put(W, ts + 0.05, slice_(), -15, 0.0, name='slice')
    put(W, ts + 0.5, splat(0.6), -28, 0.3 - 0.3 * i, name='piece lands')
put(W, FX['bop'] - 0.01, S('bonk'), -14, 0.0, crack=True, dur=0.6, fade=0.2, name='bop')                    # the stub bops the helmet
put(W, FX['bop'] + 0.08, S('sparkle', 1.4), -24, 0.1, dur=0.6, fade=0.3, name='bop stars')
put(W, E['bows'] - 0.1, S('swish', 0.75), -24, 0.0, dur=0.6, fade=0.2, name='bow')                          # the samurai bows
put(W, FX['pop'] - 0.4, S('riser'), -22, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')                    # you are now the T-rex
put(W, FX['pop'] - 0.01, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')
put(W, FX['pop'] + 0.02, S('sparkle'), -19, 0.2, dur=1.1, fade=0.5, name='sting')
put(W, E['you4'] + 0.45, S('roar', 1.35), -17, 0.0, crack=True, dur=0.95, fade=0.35, name='little roar')
for k in range(3):
    put(W, CUT['ice'] + 0.25 + k * 0.45, S('thud', 0.7), -21 - k, -0.1, crack=True, dur=0.4, name='rex step')     # the referee arrives
put(W, FX['whistle'] + 0.05, whistle(0.6), -16, 0.1, name='whistle')                                      # the whistle
th = 0
for i in range(26):                                                                                        # the snowball war
    t0 = E['snowball'] - 0.2 + i * 0.075 + 0.03 * ((i * 0.618) % 1)
    if t0 < CUT['war'] or t0 > CUT['comb']: continue
    put(W, t0, S('swish', 1.6 + 0.2 * ((i * 0.37) % 1)), -30, (0.6 if i % 2 else -0.6), dur=0.25, fade=0.1, name='throw')
    put(W, t0 + 0.62, splat(1.0), -24 - 2 * ((i * 0.41) % 1), (-0.5 if i % 2 else 0.5), name='hit')
put(W, E['ghost'] - 0.05, S('groan', 0.85), -19, 0.35, dur=1.4, fade=0.5, name='ghost ship')                # the ghost ship
put(W, FX['fire'], S('boomd', 1.0), -9, 0.3, crack=True, dur=1.2, fade=0.5, name='cannon')                  # the cannon fires the giant snowball
put(W, FX['fire'] + 0.6, splat(7.0), -10, -0.3, name='giant hit')
put(W, FX['fire'] + 0.62, S('poof', 0.7), -16, -0.3, crack=True, dur=0.8, fade=0.3, name='giant poof')
put(W, E['hand'] - 0.05, S('swish', 1.2), -22, -0.1, dur=0.4, fade=0.15, name='flipper')                   # a penguin hands you a comb
put(W, E['comb'] + 0.05, S('clink', 2.0), -24, -0.1, crack=True, dur=0.3, name='comb tick')
put(W, E['l7'] + 0.15, comb(1.05), -17, 0.0, name='comb stroke')                                            # one stroke
put(W, FX['perfect'] + 0.3, S('ding', 1.2), -15, 0.1, crack=True, dur=1.0, fade=0.5, name='gleam ding')   # perfect hair
put(W, FX['perfect'] + 0.3, S('sparkle', 1.1), -21, 0.1, dur=1.0, fade=0.4, name='gleam sparkle')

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
