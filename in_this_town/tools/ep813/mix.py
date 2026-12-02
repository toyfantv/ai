#!/usr/bin/env python3
"""ep813 (ORIG-004 Your Castle Just Stood Up): the sound and the mix from build/ep813/events.json (the director's T) and
build/ep813/timeline.json. No music: the bell is the motif (the DONG that wakes the castle, the BONG of the headbutt). The narrator
(Antoni) and the King (TikTok), morning birds, a village crowd, wind in the dark beat; real Creator Store / ProSoundEffects clips
(tools/ep813/fetch.py: stone grinding, chains, gears, anvil, the dragon's roar / wings / fire, impacts) and a few synthesised
ones (the rope creak, the smoke hiss, the quill). No meme sounds.
    python tools/ep813/mix.py   -> build/ep813/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep813'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep813/sfx')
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




def norm(x): return x / (np.abs(x).max() + 1e-9)


def hiss(d=2.5):
    """smoke venting from the arrow slits: a breathy hiss"""
    n = int(d * SR); return norm(bp(rng.standard_normal(n), 1800, 7000) * env(n, 0.08, 0.9))


def quill(d=0.7):
    """a quill scratching parchment: short rough strokes"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 2500, 9000) * (np.sin(2 * np.pi * 7 * tt) > 0.1)
    return norm(x * env(n, 0.02, 0.1))


def ropecreak(d=0.6):
    """a thick rope pulled taut: a low rubbing creak"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 300, 1400) * (0.4 + 0.6 * (np.sin(2 * np.pi * 31 * tt) > 0.3))
    return norm(x * env(n, 0.05, 0.2))


def amb(name, a, b, g, cut=None):
    src_ = S(name); L = len(src_); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')

# ------------------------------------------------------------------ ambience
amb('birds', 0, T['dark'], -28); amb('murmur', 0, T['flash'], -27)
amb('wind', T['flash'], T['table'], -24, 3000)                                     # the flashback: wind on the hill
amb('wind', T['dark'] - 0.3, T['stand'], -21, 2500)
amb('birds', T['sit'], DUR, -27)

# ------------------------------------------------------------------ the hook: the castle half risen
put(W, 0.0, S('rumb1', 0.8), -12, 0.0, crack=True, dur=2.4, fade=0.6, name='hook rumble')
put(W, 0.3, S('wood', 1.0), -18, 0.3, crack=True, dur=1.6, fade=0.5, name='hook scaffolds')
put(W, 0.6, lp(S('debris', 0.9), 2500), -20, -0.2, crack=True, dur=1.6, fade=0.5, name='hook debris')

# ------------------------------------------------------------------ the flashback: the north tower burns
f0 = T['flash']
put(W, f0 + 0.05, S('wings', 0.85), -18, -0.3, dur=2.8, fade=0.6, name='wings')
put(W, f0 + 0.6, S('roar', 0.9), -12, -0.2, crack=True, dur=2.6, fade=0.6, name='roar')
put(W, f0 + 0.9, S('fire', 0.95), -11, 0.0, crack=True, dur=2.2, fade=0.5, name='fire breath')
put(W, f0 + 2.3, S('crack', 0.6), -12, 0.0, crack=True, dur=1.5, fade=0.5, name='tower cracks')
put(W, f0 + 2.45, lp(S('debris', 0.75), 3000), -13, 0.1, crack=True, dur=1.9, fade=0.6, name='tower falls')
put(W, f0 + 2.5, S('deep', 0.8), -14, 0.0, crack=True, dur=1.5, fade=0.6, name='tower boom')

# ------------------------------------------------------------------ the war table, the build
put(W, T['slam'] - 0.02, S('thud', 0.9), -10, 0.0, crack=True, dur=0.8, fade=0.2, name='slam')
put(W, T['build'], S('creakw', 0.9), -18, -0.3, crack=True, dur=1.8, fade=0.5, name='scaffolds creak')
for k in range(6):
    put(W, T['build'] + 0.15 + k * 0.34, S('knock', 1.0 + 0.06 * (k % 3)), -22, (k % 2) * 0.6 - 0.3, crack=True, dur=0.25, name='planks')
put(W, T['knees'] + 0.2, S('chain', 0.9), -17, -0.3, crack=True, dur=1.8, fade=0.5, name='chains')
put(W, T['knees'] + 0.35, S('grind', 0.8), -14, 0.2, crack=True, dur=2.2, fade=0.6, name='towers lifted')
put(W, T['knees'] + 1.2, S('gear1', 0.85), -16, -0.2, crack=True, dur=2.0, fade=0.5, name='foot gears')
put(W, T['knees'] + 1.7, S('gear2', 0.8), -17, 0.3, crack=True, dur=1.6, fade=0.5, name='foot gears 2')
for k in range(4):
    put(W, T['knees'] + 1.25 + k * 0.42, S('anvil1' if k % 2 else 'anvil2', 1.0), -19, 0.45, crack=True, dur=0.6, fade=0.2, name='anvil')
for i in (0, 1):
    put(W, T['knees'] + 2.9 + i * 0.5, S('thud', 0.7), -14, (i * 2 - 1) * 0.4, crack=True, dur=0.9, fade=0.3, name='tower set down')
put(W, T['king'] + 0.05, S('grind2', 0.7), -16, 0.0, crack=True, dur=1.3, fade=0.4, name='the room tilts')
put(W, T['king'] + 0.25, S('scrape', 0.8), -18, -0.3, crack=True, dur=1.2, fade=0.4, name='bed slides')
put(W, T['chest'] + 0.15, S('grind', 0.65), -13, 0.0, crack=True, dur=2.4, fade=0.6, name='keep hoisted')
put(W, T['chest'] + 0.2, S('chain', 0.8), -18, 0.3, crack=True, dur=2.0, fade=0.5, name='keep chains')
put(W, T['chest'] + 0.5, S('creakw', 0.8), -19, -0.3, crack=True, dur=1.8, fade=0.5, name='cranes creak')
put(W, T['chest'] + 2.15, S('deep', 0.9), -13, 0.0, crack=True, dur=1.1, fade=0.4, name='keep lands')
put(W, T['jaw'] - 0.02, S('thud', 0.75), -9, 0.0, crack=True, dur=0.9, fade=0.3, name='JAW slam')
put(W, T['jaw'], S('latch', 0.7), -14, 0.0, crack=True, dur=0.5, fade=0.2, name='jaw latch')
put(W, T['fists'] + 0.1, S('grind2', 0.8), -15, -0.3, crack=True, dur=1.5, fade=0.4, name='arm left')
put(W, T['fists'] + 0.45, S('grind2', 0.72), -15, 0.3, crack=True, dur=1.5, fade=0.4, name='arm right')
put(W, T['fistsW'] - 0.05, S('gear2', 1.0), -16, 0.0, crack=True, dur=0.9, fade=0.3, name='fists fold')
put(W, T['fistsW'] + 0.3, S('clink', 0.8), -18, 0.0, crack=True, dur=0.5, name='fists lock')
put(W, T['head'], S('chain', 0.75), -17, 0.0, crack=True, dur=1.4, fade=0.5, name='head craned')
put(W, T['head'] + 1.25, S('thud', 0.8), -15, 0.0, crack=True, dur=0.8, fade=0.3, name='head seated')

# ------------------------------------------------------------------ the dark, the bell
put(W, T['darkW'] + 0.2, lp(S('roar2', 0.75), 2500), -17, -0.4, crack=True, dur=2.0, fade=0.6, name='distant roar')
put(W, T['darkW'] + 0.5, lp(S('wings2', 0.8), 3000), -22, -0.4, dur=1.4, fade=0.5, name='distant wings')
put(W, T['ring'] + 0.15, ropecreak(0.65), -18, 0.2, name='rope')
put(W, T['dong'] - 0.02, S('bell', 1.0), -3, 0.0, crack=True, dur=6.0, fade=2.0, name='DONG')
put(W, T['dong'] + 0.01, S('deep', 0.7), -14, 0.0, crack=True, dur=1.5, fade=0.7, name='dong body')
put(W, T['open'] - 0.1, S('creakw', 0.6), -19, 0.0, crack=True, dur=1.2, fade=0.4, name='shutters')
put(W, T['eyes'] - 0.05, S('sparkle', 0.7), -22, 0.0, dur=1.2, fade=0.5, name='eyes ignite')

# ------------------------------------------------------------------ it stands
put(W, T['stand'], S('rumb1', 0.7), -8, -0.2, crack=True, dur=2.6, fade=0.7, name='it stands')
put(W, T['stand'] + 0.1, S('rumb2', 0.65), -10, 0.2, crack=True, dur=2.5, fade=0.7, name='stand rumble')
put(W, T['stand'] + 0.25, S('grind', 0.55), -12, 0.0, crack=True, dur=2.0, fade=0.6, name='stone joints')
put(W, T['stand'] + 0.5, S('debris', 0.85), -13, 0.3, crack=True, dur=2.0, fade=0.6, name='earth falls')
put(W, T['stand'] + 1.0, S('wood', 0.85), -13, -0.4, crack=True, dur=1.8, fade=0.5, name='scaffolds fall')
put(W, T['stand'] + 1.2, S('crowd', 1.0), -14, 0.0, crack=True, dur=2.6, fade=0.8, name='village cheers')

# ------------------------------------------------------------------ the battle
put(W, T['fire'] - 0.4, S('wings', 1.0), -17, 0.4, dur=1.6, fade=0.5, name='swoop wings')
put(W, T['fire'] + 0.05, S('roar', 1.0), -10, 0.3, crack=True, dur=2.0, fade=0.5, name='roar')
put(W, T['fireW'] - 0.28, S('fire', 1.0), -9, 0.2, crack=True, dur=1.5, fade=0.4, name='FIRE')
put(W, T['swallow'] - 0.03, S('thud', 0.6), -8, 0.0, crack=True, dur=1.0, fade=0.3, name='jaw clamps')
put(W, T['swallow'] + 0.05, lp(S('deep', 0.6), 900), -12, 0.0, crack=True, dur=1.3, fade=0.5, name='gulp')
put(W, T['swallow'] + 0.45, hiss(2.4), -20, 0.0, name='smoke from the slits')
put(W, T['hit'] - 0.3, S('grind2', 1.2), -15, 0.0, crack=True, dur=0.5, fade=0.15, name='wind-up')
put(W, T['hit'] - 0.22, S('swing', 0.7), -12, 0.2, crack=True, dur=0.5, name='uppercut swing')
put(W, T['hit'] - 0.01, S('bigboom', 1.0), -5, 0.0, crack=True, dur=1.4, fade=0.5, name='UPPERCUT')
put(W, T['hit'], S('crack', 0.8), -8, 0.0, crack=True, dur=1.2, fade=0.4, name='uppercut crack')
put(W, T['hit'] + 0.15, S('roar2', 1.25), -12, -0.3, crack=True, dur=1.2, fade=0.4, name='dragon yelps')
put(W, T['hit'] + 0.2, S('whoosh', 0.8), -13, -0.4, crack=True, dur=1.0, fade=0.3, name='dragon flips')
put(W, T['swing'] + 0.05, S('chain', 1.1), -16, 0.0, crack=True, dur=0.7, name='tail grabbed')
for k in range(4):
    put(W, T['swing'] + 0.4 + k * 0.62, S('whoosh', 0.75 + 0.05 * k), -11 - k, (k % 2) * 1.2 - 0.6, crack=True, dur=0.9, fade=0.3, name='swing whoosh')
put(W, T['swing'] + 0.35, S('grind', 0.6), -15, 0.0, crack=True, dur=2.6, fade=0.8, name='castle turns')
put(W, T['butt'] - 0.2, S('whoosh', 0.65), -11, 0.3, crack=True, dur=0.6, name='flung in')
put(W, T['bong'] - 0.01, S('bell2', 0.72), -2, 0.0, crack=True, dur=4.0, fade=1.6, name='BONG')
put(W, T['bong'], S('bigboom', 0.85), -9, 0.0, crack=True, dur=1.2, fade=0.5, name='headbutt boom')
put(W, T['bong'] + 0.02, S('crack', 0.7), -11, 0.0, crack=True, dur=1.0, fade=0.4, name='headbutt crack')
put(W, T['bong'] + 0.6, S('wings2', 0.7), -21, 0.4, dur=1.3, fade=0.5, name='dazed wings')

# ------------------------------------------------------------------ it sits back down; the autograph
put(W, T['sit'], S('grind', 0.55), -13, 0.0, crack=True, dur=2.4, fade=0.7, name='sits')
put(W, T['sit'] + 1.55, S('thud', 0.6), -10, 0.0, crack=True, dur=1.1, fade=0.4, name='sit thud')
put(W, T['sit'] + 1.6, lp(S('debris', 0.8), 2500), -16, 0.2, crack=True, dur=1.6, fade=0.6, name='sit dust')
put(W, T['sit'] + 2.0, S('creakw', 0.7), -20, 0.4, crack=True, dur=1.3, fade=0.5, name='crooked creak')
put(W, T['end'] + 0.2, S('wings2', 0.6), -22, -0.3, dur=1.6, fade=0.6, name='perched wings')
put(W, T['end'] + 1.6, quill(0.8), -20, -0.2, name='quill')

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
