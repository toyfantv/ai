#!/usr/bin/env python3
"""ep877 (OddTilt remake "How you invented the massage gun!", YouTube Short TYlpPGNZWyY): the soundtrack is OddTilt's original audio
as it is (build/ep877/orig.wav: the narration, its timing, its own bed); under it a quiet layer of real foley timed to the picture:
cloth rubs, the stick grab, soft-ball thumps on the thigh, the board's wooden thud and the pin click, the crank's creak each turn,
the motor sliding on and latching, its whirr and the ball's rapid patter, the bonks against the tight spot, the head swaps, the
friend's jumps, garden birds. No music added, no canned laughter. Clips: ProSoundEffects / Creator Store audio already cached by
earlier episodes (build/ep844/sfx, fetched there with crash-sandbox's rbx_fetch), copied to build/ep877/sfx; the creak, whirr and
thumps are synthesised here.

    python tools/ep877/mix.py   -> build/ep877/mix.wav
"""
import json
import math
import pathlib
import shutil
import subprocess

import numpy as np
import soundfile as sf

SR = 48000
D = pathlib.Path('build/ep877'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
for k in ['swish', 'clink', 'thud', 'latch', 'punch', 'whoosh', 'birds', 'poof', 'slam', 'sparkle', 'scrape']:
    if not (C / f'{k}.wav').exists():
        for src in ['build/ep844/sfx', 'build/ep807/sfx', 'build/ep776/sfx']:
            s = pathlib.Path(src) / f'{k}.wav'
            if s.exists(): shutil.copy2(s, C / f'{k}.wav'); break
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']; N = int(math.ceil(DUR * SR))
rng = np.random.default_rng(877)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}
def S(k, rate=1.0):
    if (k, rate) not in _c: _c[(k, rate)] = load(C / f'{k}.wav', rate)
    return _c[(k, rate)]


# Butterworth magnitude responses applied in the frequency domain (numpy only: this PC's scipy doesn't load with numpy 2)
def _filt(a, H):
    a = np.asarray(a, float); n = a.shape[0]; f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(a, axis=0) * (H(f)[:, None] if a.ndim == 2 else H(f)), n, axis=0)
def lp(a, fc, o=2): return _filt(a, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
def hp(a, fc, o=2): return _filt(a, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))
def bp(a, lo, hi, o=2): return lp(hp(a, lo, o), hi, o)
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x
def norm(x): return x / (np.abs(x).max() + 1e-9)
def noise(n): return rng.standard_normal(n)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


F = np.zeros((N, 2)); A = np.zeros((N, 2)); LOG = []


def put(bus, t, a, g=0.0, pan=0.0, dur=1.5, fade=0.05, fin=0.0, crack=False, name=''):
    a = st(a); s0 = onset(a) if crack else 0
    seg = a[s0:][:int(dur * SR)].copy() if dur else a[s0:].copy()
    n = len(seg)
    if fin > 0: k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0: k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N: return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L; bus[i:i + m, 1] += seg[:m, 1] * db(g) * R
    if name: LOG.append((round(t, 2), name))


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e


# ---- synthesised foley
def thump(d=0.14, f=95):
    """a soft rubber ball on denim: a muffled low knock with a little cloth"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * (f + 60 * np.exp(-tt / 0.01)) * tt) * np.exp(-tt / 0.03) + 0.35 * lp(noise(n), 900) * np.exp(-tt / 0.02)
    return norm(x)


def creak(d=0.22, f0=None):
    """a wooden crank squeak: a stick-slip buzz sweeping up then down"""
    n = int(d * SR); tt = np.arange(n) / SR; f0 = f0 or rng.uniform(420, 560)
    f = f0 * (1 + 0.35 * np.sin(np.pi * tt / d)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sign(np.sin(ph)) * 0.5 + np.sin(2 * ph) * 0.3) * (0.6 + 0.4 * (np.sin(2 * np.pi * 33 * tt) > 0))
    return norm(bp(x, 300, 3200) * env(n, 0.03, 0.08))


def whirr(d, spin=6.2):
    """the little electric motor: a whining fundamental (rises in 0.15 s) with brush noise and the ball's patter at the spin rate"""
    n = int(d * SR); tt = np.arange(n) / SR; up = 1 - np.exp(-tt / 0.12)
    f = 95 + 125 * up; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(h * ph) / h ** 1.2 for h in range(1, 7)) / 2.5 + 0.18 * bp(noise(n), 2500, 7000) * (1 + 0.5 * np.sin(ph * 4))
    pat = np.zeros(n); per = int(SR / spin)
    for i in range(int(0.15 * SR), n, per):
        m = min(int(0.05 * SR), n - i); pat[i:i + m] += lp(noise(m), 500) * np.exp(-np.arange(m) / (0.008 * SR))
    return norm(x * up * env(n, 0.02, 0.15) + 1.2 * pat)


def boing(d=0.32):
    """the ball bonking off a too-tight gap: a rubbery thunk with a short pitch wobble"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * (150 + 40 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt / 0.1)) * tt) * np.exp(-tt / 0.09)
    return norm(x + 0.3 * lp(noise(n), 700) * np.exp(-tt / 0.02))


# ---- the director's times (copied from web/episodes/ep877.js T)
T = dict(knead=(0.0, 2.1), tired=(2.1, 3.35), leave=(3.4, 4.9), grab=(3.85, 4.4), attach=5.05, rub=(5.5, 10.9), clever=(6.96, 7.48),
         board=(11.3, 12.1), pin=12.55, crank=(13.9, 22.25), genius=(18.5, 19.35), slow=(19.5, 22.25), motorIn=(22.5, 23.95),
         motorClick=23.95, motorOn=24.3, lift=(25.55, 26.15), bonk=(26.25, 27.75), down=(27.75, 28.25), heads=(28.35, 28.95, 29.55),
         bullet=30.1, liftB=(30.35, 30.85), bliss=30.9, frHand=(12.3, 22.4), frJump=(25.4, 27.4), frJump2=(30.8, 32.4))


def crank_rev(x):
    """revolutions of the hand crank since T.crank[0] (the episode's crankTheta, without the motor)"""
    if x < 13.9: return 0.0
    s = lambda u: 0.9 * (u - 13.9) ** 2 / 0.5 if u < 14.4 else 0.225 + 1.8 * (u - 14.4)
    x1 = min(x, 19.5); base = s(max(13.9, x1))
    if x <= 19.5: return base
    u = min(x, 22.25) - 19.5; Dd = 2.75; return base + 1.8 * (u - u * u / (2 * Dd))


def rub_at(t):
    amp = 0.3 if t < 7.5 else 0.3 + (0.1 - 0.3) * min(1, max(0, (t - 7.5) / 3.1))
    f = 1.5 if t < 7.5 else 1.5 + (0.55 - 1.5) * min(1, max(0, (t - 7.5) / 3.1))
    sm = min(1, max(0, (t - 10.6) / 0.6)); sm = sm * sm * (3 - 2 * sm)
    return amp * math.sin((t - 5.5) * math.pi * 2 * f) * (1 - sm)


# ---- ambience: garden birds the whole way (quiet; the original's own bed stays on top)
b = S('birds'); reps = int(math.ceil(N / len(b))) + 1
put(A, 0, np.concatenate([b] * reps)[:N], -33, 0.0, dur=None, fade=0.4, fin=0.3)

# ---- 1 the friend kneads, gets tired, walks off
for k in range(int(T['knead'][1] / 0.42)):
    put(F, 0.1 + k * 0.42, lp(S('swish', 0.7), 2500), -31, (-0.2 if k % 2 else 0.2), crack=True, dur=0.3, fade=0.15, name='knead cloth' if k == 0 else '')
for k in range(5):
    put(F, T['leave'][0] + 0.15 + k * 0.29, lp(S('thud', 1.9), 1800), -33 - k, 0.3 + 0.08 * k, crack=True, dur=0.15, name='footsteps' if k == 0 else '')
# ---- 2 the stick and the ball, the rub
put(F, T['grab'][0], S('swish', 1.2), -22, -0.1, crack=True, dur=0.35, name='grab swish')
put(F, T['attach'] - 0.02, S('poof', 1.3), -22, 0.0, crack=True, dur=0.3, name='ball pushed on')
put(F, T['attach'], thump(0.12, 140), -18, 0.0, name='ball on')
ts = np.arange(T['rub'][0], 10.95, 0.001); ys = np.array([rub_at(x) for x in ts]); nth = 0
for i in range(1, len(ts) - 1):
    if ys[i] < ys[i - 1] and ys[i] <= ys[i + 1] and ys[i] < -0.05:
        put(F, ts[i] - 0.01, thump(), -16 - (6 if ts[i] > 8.5 else 0) - 4 * max(0, (ts[i] - 9.5)), 0.05, name='rub thump' if nth == 0 else ''); nth += 1
put(F, T['clever'][0] + 0.02, S('sparkle', 1.1), -27, 0.1, crack=True, dur=0.6, fade=0.3, name='clever sparkle')
# ---- 3 the board, the pin, the crank
put(F, T['board'][0], S('whoosh', 1.3), -25, -0.3, crack=True, dur=0.4, name='board swing')
put(F, T['board'][1] - 0.02, S('thud', 1.0), -16, 0.0, crack=True, dur=0.4, name='board on lap')
put(F, T['pin'] - 0.03, S('latch', 1.2), -15, 0.05, crack=True, dur=0.35, name='pin click')
put(F, T['pin'], S('punch', 1.5), -22, 0.05, crack=True, dur=0.2)
r0 = 0; nth = 0
for x in np.arange(13.9, 22.3, 0.002):
    r = crank_rev(x)
    if math.floor(r) > r0:
        r0 = math.floor(r); late = x > 19.5
        put(F, x, creak(0.16 if not late else 0.3), -24 + (2 if late else 0), 0.1, name='crank creak' if nth == 0 else '')
        nth += 1
    # the ball's thump at the bottom of each stroke (half a turn on from the creak)
    if math.floor(r + 0.5) > math.floor(crank_rev(x - 0.002) + 0.5) and x > 14.0:
        put(F, x, thump(), -18, 0.05)
put(F, T['genius'][0] + 0.02, S('sparkle', 0.9), -24, 0.0, crack=True, dur=0.7, fade=0.3, name='genius sparkle')
# ---- 4 the motor
put(F, T['motorIn'][0] + 0.2, S('scrape', 1.4), -27, 0.2, crack=True, dur=0.9, fade=0.3, name='motor slides on')
put(F, T['motorClick'] - 0.02, S('latch', 0.9), -13, 0.15, crack=True, dur=0.4, name='motor latch')
put(F, T['motorOn'] - 0.01, S('punch', 0.8), -17, 0.0, crack=True, dur=0.3, name='switch on / impact frame')
run_end = T['bullet'] + 0.05
put(F, T['motorOn'], whirr(run_end - T['motorOn']), -21, 0.1, dur=None, fade=0.08, name='motor whirr + ball patter')
put(F, T['bullet'] + 0.15, whirr(DUR - T['bullet'] - 0.15, spin=9.0), -22, 0.1, dur=None, fade=0.5, name='whirr (bullet head)')
# ---- 5 too big: the bonks; the friend's huge jump
for k in range(3):
    put(F, T['bonk'][0] + 0.02 + 0.5 * k, boing(), -15 - k, 0.0, name='bonk' if k == 0 else '')
put(F, T['frJump'][0] + 0.25, S('whoosh', 0.8), -27, -0.4, crack=True, dur=0.6, fade=0.3, name='friend launches')
put(F, T['frJump'][1], S('thud', 0.7), -24, -0.4, crack=True, dur=0.5, name='friend lands')
# ---- 6 the heads: off, on (a click and a pop each), the bullet
for i, th in enumerate([T['down'][1], *T['heads'], T['bullet']]):
    put(F, th - 0.02, S('punch', 1.6 + 0.1 * (i % 2)), -20, -0.1, crack=True, dur=0.15, name='head click' if i == 0 else '')
    put(F, th + 0.01, S('poof', 1.8), -27, -0.1, crack=True, dur=0.2)
put(F, T['liftB'][0], S('swish', 1.0), -24, 0.0, crack=True, dur=0.35, name='lift')
put(F, T['bliss'] + 0.05, S('sparkle', 0.8), -27, 0.0, crack=True, dur=0.8, fade=0.4, name='bliss shimmer')
put(F, T['frJump2'][0] + 0.2, S('whoosh', 0.7), -27, -0.4, crack=True, dur=0.6, fade=0.3, name='friend jumps again')

# ---- the mix: the original audio as it is, the foley and birds under it
O = load(D / 'orig.wav'); O = O[:N] if len(O) >= N else np.pad(O, ((0, N - len(O)), (0, 0)))
OUT = O + F + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, peak {20 * np.log10(pk):.1f} dBFS; foley rms {20 * np.log10(np.sqrt((F ** 2).mean()) + 1e-12):.1f} dB vs original '
      f'{20 * np.log10(np.sqrt((O ** 2).mean()) + 1e-12):.1f} dB; no music')
for t, n in LOG: print(f'  {t:6.2f} {n}')
