#!/usr/bin/env python3
"""ep842 (INV-042 How You Invented the Escalator): the sound and the mix from build/ep842/events.json (the director's T) and
build/ep842/timeline.json. No music. The narrator (Brady J), mall murmur and room tone, a hush in orbit; real ProSoundEffects /
Creator Store clips (tools/ep842/fetch.py) and synthesised ones (the belt motor, the escalator hum, hinge ratchets, the impact
driver, the jet spool, rail zaps, a satellite beep). Two meme sounds at most: the Roblox oof on his face-slide and on Bro's faceplant.
    python tools/ep842/mix.py   -> build/ep842/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep842'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep842/sfx')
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
    """the impact driver: a motor whine chopped by the hammer at ~25 Hz"""
    n = int(d * SR); tt = np.arange(n) / SR
    f = 380 + 120 * np.minimum(1, tt / 0.15); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.3 * bp(rng.standard_normal(n), 1500, 6000)
    x *= 0.6 + 0.4 * (np.sin(2 * np.pi * 25 * tt) > 0)
    return norm(lp(x, 5000) * env(n, 0.02, 0.06))


def hum(d, f0=55.0, a=0.3, r=0.4):
    """an electric motor / escalator drive: mains hum with a little grit"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * 2 * f0 * tt) + 0.2 * np.sin(2 * np.pi * 3 * f0 * tt) + 0.15 * lp(rng.standard_normal(n), 900)
    return norm(lp(x, 1500) * env(n, a, r))


def ratchet(d=0.7, rate=14.0):
    """the steps hinging flat: a run of metal clicks"""
    n = int(d * SR); x = np.zeros(n)
    for k in range(int(d * rate)):
        i = int(k / rate * SR + rng.integers(0, 200)); m = min(n - i, 600)
        if m > 0: x[i:i + m] += bp(rng.standard_normal(m), 2500, 9000) * np.exp(-np.arange(m) / 90)
    return norm(x * env(n, 0.01, 0.1))


def spool(d):
    """the jet turbine spooling up: a rising whine over a roar"""
    n = int(d * SR); tt = np.arange(n) / SR; u = tt / d
    f = 400 + 3200 * u ** 1.6
    x = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) + (0.2 + 0.8 * u) * (lp(rng.standard_normal(n), 1500) * (1 - u) + lp(rng.standard_normal(n), 4200) * u)
    return norm(x * env(n, 0.3, 0.05) * (0.3 + 0.7 * u))


def zap(d=0.45):
    """electric arcs on the handrails"""
    n = int(d * SR); x = bp(rng.standard_normal(n), 1800, 9000) * (rng.random(n) < 0.35)
    x += 0.4 * np.sign(np.sin(2 * np.pi * 120 * np.arange(n) / SR)) * lp(rng.standard_normal(n), 2000)
    return norm(x * env(n, 0.005, 0.15))


def beep(d=1.8):
    """a satellite's telemetry chirps"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1800 * tt) * ((tt % 0.6) < 0.08) + 0.6 * np.sin(2 * np.pi * 2400 * tt) * (((tt + 0.3) % 0.6) < 0.05)
    return norm(lp(x, 6000) * env(n, 0.01, 0.2))


# ------------------------------------------------------------------ ambience (not effects)
def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need)
    piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2, name='amb')
amb('murmur', 0, T['boom'] + 0.6, -29); amb('room', 0, T['boom'] + 0.6, -31)
amb('murmur', T['mall'], DUR, -29); amb('room', T['mall'], DUR, -31)
n = int((T['mall'] - T['ceil']) * SR); put(A, T['ceil'] + 0.3, norm(lp(rng.standard_normal(n), 120) * 0.15), -36, dur=None, fade=0.4, fin=0.6, name='sky / space hush')
put(A, T['flat'], hum(T['boom'] - T['flat'], 50, 0.4, 0.2), -33, 0.0, dur=None, fade=0.1, name='escalator hum')
put(A, T['mall'] + 0.1, hum(DUR - T['mall'] - 0.1, 50, 0.6, 0.8), -35, 0.0, dur=None, name='escalator hum (end)')

# ------------------------------------------------------------------ effects
put(W, T['step'], S('stepw', 1.0), -18, 0.0, crack=True, dur=0.5, name='wood step')
put(W, T['step'] + 0.55, S('creakw', 1.2), -22, 0.0, dur=0.7, fade=0.3, name='stair creak')
put(W, T['fall'] + 0.05, S('swish', 1.2), -22, 0.0, dur=0.4, name='falls back')
put(W, T['fall'] + 0.42, S('thud', 1.0), -13, 0.0, crack=True, dur=0.6, name='lands')
put(W, T['fall'] + 0.47, S('flop', 1.0), -17, 0.1, crack=True, dur=0.5, name='flop')
put(W, T['slap'] - 0.05, S('slam', 1.0), -11, 0.0, crack=True, dur=0.9, fade=0.3, name='ramp slap')
put(W, T['slap'], S('wood', 0.9), -15, 0.1, crack=True, dur=0.8, fade=0.3, name='plank')
put(W, T['pour'][0] + 0.1, S('pour', 1.0), -15, 0.2, dur=T['pour'][1] - T['pour'][0], fade=0.3, name='oil glug')
for k in range(4):
    put(W, T['run'] + 0.05 + k * 0.17, S('step', 1.0 + 0.05 * k), -19, -0.1 + 0.07 * k, crack=True, dur=0.25, name='steps up the ramp')
put(W, T['flip'], S('whoosh', 1.2), -16, 0.0, crack=True, dur=0.6, fade=0.2, name='slips')
put(W, T['flip'] + 0.35, lp(S('scrape', 0.8), 3000), -18, 0.0, dur=T['face'] - T['flip'] - 0.3, fade=0.15, name='slides down')
put(W, T['face'] - 0.02, S('thud', 0.9), -12, 0.0, crack=True, dur=0.6, name='face plant')
put(W, T['face'] + 0.05, S('oof', 1.0), -13, 0.0, crack=True, dur=0.8, name='MEME 1 oof')                    # meme 1 of 2
put(W, T['belt'] - 0.05, S('swish', 0.9), -21, 0.2, dur=0.5, name='belt in')
put(W, T['motor'] - 0.1, S('click', 1.0), -16, 0.3, crack=True, dur=0.2, name='switch')
put(W, T['motor'], hum(T['flat'] - T['motor'], 60, 0.25, 0.2), -24, 0.2, dur=None, fade=0.1, name='belt motor')
put(W, T['motor'] + 0.1, S('gear1', 1.0), -25, 0.0, dur=1.2, fade=0.5, name='rollers start')
put(W, T['board'], S('stepw', 1.1), -20, 0.0, crack=True, dur=0.4, name='steps on')
put(W, T['clever'][0] - 0.05, S('ding', 1.2), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='clever ding')
put(W, T['clever'][0], S('riser', 2.0), -26, 0, dur=0.3, fade=0.1, name='freeze')
put(W, T['ankles'] + 0.2, S('creak', 1.4), -15, 0.0, crack=True, dur=0.5, fade=0.2, name='ankle crack')
put(W, T['flat'] - 0.05, S('clang1', 1.0), -17, 0.0, crack=True, dur=0.8, fade=0.3, name='steps in')
put(W, T['hinge'], ratchet(0.75), -18, 0.0, name='steps hinge flat')
put(W, T['hinge'] + 0.1, S('gear2', 1.0), -22, 0.1, dur=1.0, fade=0.4, name='chain')
put(W, T['genius'][0] - 0.05, S('ding', 1.0), -17, 0.0, crack=True, dur=0.9, fade=0.4, name='genius ding')
put(W, T['genius'][0], S('riser', 2.0), -26, 0, dur=0.3, fade=0.1, name='freeze')
put(W, T['lace'] - 0.05, S('scrape', 1.6), -14, 0.0, crack=True, dur=0.45, fade=0.1, name='lace caught')
put(W, T['lace'] + 0.1, S('swish', 1.1), -19, 0.0, dur=0.4, name='yanked')
put(W, T['eaten'] + 0.02, S('thud', 1.0), -12, 0.0, crack=True, dur=0.6, name='faceplant')
put(W, T['eaten'] + 0.07, S('oof2', 1.0), -13, 0.0, crack=True, dur=0.8, name='MEME 2 oof')                   # meme 2 of 2
put(W, T['safety'] + 0.05, S('latch', 1.0), -18, 0.2, crack=True, dur=0.3, name='toolbox')
put(W, T['bolt1'], S('clang1', 1.1), -14, 0.2, crack=True, dur=0.7, fade=0.3, name='comb bolt 1')
put(W, T['bolt1'] + 0.1, drill(0.45), -21, 0.2, name='driver')
put(W, T['bolt2'], S('clang2', 1.0), -14, 0.2, crack=True, dur=0.7, fade=0.3, name='comb bolt 2')
put(W, T['bolt2'] + 0.1, drill(0.45), -21, 0.2, name='driver')
put(W, T['rail'] - 0.05, S('shing', 1.0), -17, 0.0, crack=True, dur=0.8, fade=0.3, name='handrail on')
put(W, T['rail'], zap(0.5), -20, -0.2, name='rail zap')
put(W, T['wire'] + 0.15, S('thud', 0.8), -13, 0.3, crack=True, dur=0.7, name='turbine drops in')
put(W, T['wire'] + 0.18, S('clang2', 0.8), -16, 0.3, crack=True, dur=0.8, fade=0.3, name='turbine clang')
put(W, T['wire'] + 0.5, drill(0.6), -19, 0.3, name='bolting the turbine')
put(W, T['spool'], spool(T['boom'] - T['spool']), -13, 0.2, dur=None, fade=0.02, name='jet spool')
put(W, T['spool'] + 0.3, S('rev', 1.0), -20, 0.2, crack=True, dur=T['boom'] - T['spool'] - 0.3, fade=0.05, name='rev')
put(W, T['boom'], S('bigboom'), -4, 0.0, crack=True, dur=1.5, fade=0.5, name='BOOM')
put(W, T['boom'] + 0.02, S('deep', 0.8), -6, 0.0, crack=True, dur=1.5, fade=0.7, name='boom body')
put(W, T['boom'] + 0.05, S('whoosh', 0.8), -10, 0.0, crack=True, dur=0.9, fade=0.4, name='launched')
put(W, T['ceil'] - 0.02, S('glassbig', 1.0), -7, 0.0, crack=True, dur=1.6, fade=0.6, name='skylight')
put(W, T['ceil'] + 0.3, S('glass', 1.1), -15, 0.3, crack=True, dur=1.2, fade=0.5, name='shards rain')
put(W, T['ceil'] + 0.6, S('whrise', 0.7), -17, 0.0, crack=True, dur=1.4, fade=0.6, name='into the sky')
put(W, T['orbit'] + 0.3, beep(1.4), -26, 0.4, name='satellite beeps')
put(W, T['mall'] - 0.05, S('swish', 0.8), -21, 0.0, dur=0.4, name='back in the mall')
put(W, T['sip'] - 0.3, S('pop', 1.0), -17, 0.2, crack=True, dur=0.3, name='can opens')
put(W, T['sip'] + 0.25, S('gulp', 1.0), -15, 0.2, crack=True, dur=0.7, fade=0.2, name='sip')
put(W, T['congr'] + 0.05, S('ding', 0.9), -19, 0.0, crack=True, dur=1.4, fade=0.6, name='congrats ding')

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
