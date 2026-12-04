#!/usr/bin/env python3
"""ep851 (INV-051 Silent High School Finals): the sound and the mix from build/ep851/events.json (the director's T) and
build/ep851/timeline.json. No music. The narrator (Brady J), a dead-silent exam room (a faint room tone, the clock's tick, pencil
scratches) and the garage's air; real effect clips (tools/ep851/fetch.py). One meme sound: the Roblox oof on the face-plant.
    python tools/ep851/mix.py   -> build/ep851/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep851'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep851/sfx')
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



# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.2, fin=0.1, name='amb')
amb('room', 0, T['garage'], -31, 4000); amb('room', T['click'], DUR, -31, 4000); amb('room', T['garage'], T['click'], -27, 2500)
# the clock ticks in the silence (louder while nothing else plays), the pencil scratches
for k in range(int(T['crack'])):
    put(W, k + 0.3, S('tick'), -24 if k < 4 else -20, 0.4, crack=True, dur=0.3, name='tick')
for k in range(6):
    put(W, 0.25 + k * 0.62, S('scratch', 1.2), -27, -0.1, crack=True, dur=0.35, fade=0.1, name='scratch')
put(W, T['bubble'] + 0.05, S('scratch', 1.4), -24, 0.0, crack=True, dur=0.5, fade=0.1, name='scratch bubble C')

# ------------------------------------------------------------------ effects
put(W, T['crack'] - 0.01, S('snap', 1.3), -6, 0.0, crack=True, dur=0.6, fade=0.2, name='LEAD SNAPS')
put(W, T['crack'], S('crack', 1.5), -12, 0.0, crack=True, dur=0.5, fade=0.2, name='crack tail')
put(W, T['crack'] + 0.35, S('gasp', 1.0), -15, 0.2, crack=True, dur=0.9, fade=0.3, name='class gasps')
put(W, T['dash'], S('whoosh1', 0.9), -12, -0.2, crack=True, dur=0.8, fade=0.2, name='teacher charges')
for k in range(4):
    put(W, T['dash'] + 0.08 + k * 0.15, S('thud', 1.3), -20, -0.1, crack=True, dur=0.25, name='footsteps')
put(W, T['grab'], S('punch1', 0.9), -11, 0.0, crack=True, dur=0.6, name='grab')
put(W, T['grab'] + 0.05, S('clang1', 0.85), -14, 0.0, crack=True, dur=0.6, name='desk rattles')
put(W, T['lift'] + 0.1, S('swish', 0.8), -11, 0.0, crack=True, dur=0.8, fade=0.2, name='suplex swing')
put(W, T['release'] + 0.85, S('crash', 0.9), -10, 0.3, crack=True, dur=1.1, fade=0.4, name='desk lands')
put(W, T['release'], S('whoosh', 1.1), -12, -0.2, crack=True, dur=0.7, fade=0.2, name='you fly')
put(W, T['hit'] - 0.01, S('punch2', 0.8), -5, 0.0, crack=True, dur=0.8, fade=0.3, name='SPINE INTO BOARD')
put(W, T['hit'], S('crack', 0.9), -8, 0.0, crack=True, dur=1.0, fade=0.4, name='board cracks')
put(W, T['hit'] + 0.02, S('debris', 1.0), -15, 0.0, crack=True, dur=1.2, fade=0.5, name='chalk debris')
put(W, T['hit'] + 0.05, S('poof', 0.8), -13, 0.0, crack=True, dur=0.9, fade=0.3, name='chalk dust')
put(W, T['peel'] + 0.05, S('scrape_m', 1.3), -18, 0.0, crack=True, dur=0.4, fade=0.2, name='peel')
put(W, T['flop'], S('flop', 0.9), -9, 0.0, crack=True, dur=0.7, name='face-plant')
put(W, T['flop'] + 0.08, S('oof'), -9, 0.0, crack=True, dur=None, fade=0.05, name='MEME oof')
# the garage
put(W, T['snap'] - 0.02, S('snap', 1.0), -7, 0.0, crack=True, dur=0.6, fade=0.2, name='pencil snapped')
put(W, T['drill'] + 0.12, S('drill', 1.0), -11, 0.0, crack=True, dur=T['load'] - T['drill'] - 0.2, fade=0.15, name='drill')
put(W, T['load'] + 0.35, S('scrape_m', 1.0), -15, 0.2, crack=True, dur=0.9, fade=0.3, name='rod slides')
put(W, T['rodIn'], S('clink', 1.0), -13, 0.2, crack=True, dur=0.5, name='rod seats')
put(W, T['ti'], S('shing', 1.1), -15, 0.0, crack=True, dur=1.0, fade=0.5, name='titanium glint')
put(W, T['tiny'] - 0.1, S('boing', 1.8), -16, 0.0, crack=True, dur=0.5, name='tiny spring')
put(W, T['flick'], S('boing', 1.5), -12, -0.3, crack=True, dur=0.7, name='flicked away')
put(W, T['whack'] - 0.02, S('clang2', 0.9), -8, -0.2, crack=True, dur=1.0, fade=0.4, name='bar on the shaft')
put(W, T['whack'] + 0.05, S('boing', 0.7), -10, -0.2, crack=True, dur=0.9, fade=0.3, name='coil springs off')
put(W, T['slam'] + 0.2, S('door_slam', 0.8), -6, 0.0, crack=True, dur=1.1, fade=0.4, name='DOOR SLAMS')
put(W, T['slam'] + 0.22, S('metal', 1.0), -12, 0.0, crack=True, dur=1.0, fade=0.5, name='door rattle')
put(W, T['cram'] + 0.1, S('scrape_m', 0.7), -14, 0.0, crack=True, dur=0.4, fade=0.15, name='cram')
put(W, T['cram'] + 0.18, S('poof', 1.1), -11, 0.0, crack=True, dur=0.7, fade=0.3, name='poof')
put(W, T['cram'] + 0.25, S('shing', 1.3), -14, 0.0, crack=True, dur=0.9, fade=0.4, name='glint')
# the payoff
put(W, T['clk'] - 0.02, S('click', 0.9), -7, 0.0, crack=True, dur=0.4, name='CLICK')
put(W, T['clk'] + 0.05, S('whrise', 1.0), -14, 0.0, crack=True, dur=T['fire'] - T['clk'], fade=0.05, fin=0.2, name='coil charges')
put(W, T['fire'] - 0.01, S('bigboom', 1.3), -6, 0.0, crack=True, dur=0.9, fade=0.4, name='DART FIRES')
put(W, T['fire'], S('nitro', 1.4), -10, 0.0, crack=True, dur=0.5, fade=0.2, name='dart hiss')
put(W, T['ceil'] - 0.01, S('crack', 1.2), -7, 0.0, crack=True, dur=0.9, fade=0.4, name='CEILING PIERCED')
put(W, T['ceil'] + 0.05, S('debris', 1.1), -12, 0.0, crack=True, dur=2.0, fade=0.6, name='ceiling debris')
put(W, T['fire'] + 0.4, S('crash', 1.1), -11, 0.3, crack=True, dur=0.9, fade=0.3, name='you tip over')
put(W, T['fire'] + 0.45, S('bonk', 1.0), -14, 0.3, crack=True, dur=0.6, name='head bonk')
put(W, T['ceilShot'] + 0.5, S('chain', 1.0), -18, 0.0, crack=True, dur=1.2, fade=0.5, name='chain creak')
put(W, T['chain1'] - 0.02, S('clang1', 1.2), -9, -0.3, crack=True, dur=0.6, name='chain 1 snaps')
put(W, T['chain1'], S('zap', 1.0), -13, -0.3, crack=True, dur=0.8, fade=0.3, name='zap')
put(W, T['chain1'] + 0.05, S('chain', 1.2), -14, -0.2, crack=True, dur=1.4, fade=0.5, name='rig swings')
put(W, T['chain1'] + 0.3, S('sizzle', 1.0), -24, 0.0, crack=True, dur=T['chain2'] - T['chain1'], fade=0.3, name='buzz')
put(W, T['chain2'] - 0.02, S('clang1', 1.0), -9, 0.3, crack=True, dur=0.6, name='chain 2 snaps')
put(W, T['chain2'] + 0.05, S('whoosh2', 0.8), -12, 0.0, crack=True, dur=0.6, fade=0.2, name='rig falls')
put(W, T['smash'] - 0.01, S('crash', 0.8), -4, 0.0, crack=True, dur=1.2, fade=0.4, name='RIG SMASH')
put(W, T['smash'], S('glassbig', 1.0), -7, 0.0, crack=True, dur=1.8, fade=0.6, name='tubes burst')
put(W, T['smash'] + 0.02, S('punch2', 0.7), -10, 0.0, crack=True, dur=0.8, name='body thump')
put(W, T['smash'] + 0.1, S('zap2', 1.0), -13, 0.0, crack=True, dur=1.6, fade=0.5, name='sparks')
put(W, T['smash'] + 0.3, S('sizzle', 1.0), -20, 0.0, crack=True, dur=DUR - T['smash'] - 0.3, fade=0.3, name='crackle')
put(W, T['smash'] + 0.45, S('crowd', 1.0), -17, 0.0, crack=False, dur=DUR - T['smash'] - 0.45, fade=0.4, fin=0.2, name='class cheers')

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
