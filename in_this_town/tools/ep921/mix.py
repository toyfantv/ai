#!/usr/bin/env python3
"""ep921 (OddTilt remake "How you invented the massage chair!", YouTube Short SUNMSpg2gf4): the soundtrack is OddTilt's original
audio as it is (build/ep921/orig.wav: the narration, its timing, its own bed); under it a quiet layer of real foley timed to the
picture: the friend's two stomps on your back, the jump whoosh and the landing slam with a spine crack, the hop off, the wheelchair
rolling in, the kneading cloth, the cover swing and latch, the rollers popping in and rolling, the motor going in and whirring, the
grind on the same spot, the button clicks and the slider, garden birds. No music added, no canned laughter. Clips: ProSoundEffects /
Creator Store audio cached by earlier episodes (build/ep844/sfx); the whirr, roller rumble and thumps are synthesised here.

    python tools/ep921/mix.py   -> build/ep921/mix.wav
"""
import json
import math
import pathlib
import shutil
import subprocess

import numpy as np
import soundfile as sf

SR = 48000
D = pathlib.Path('build/ep921'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
for k in ['swish', 'clink', 'thud', 'latch', 'punch', 'whoosh', 'birds', 'poof', 'slam', 'sparkle', 'scrape', 'crumple', 'tick', 'steam']:
    if not (C / f'{k}.wav').exists():
        for src in ['build/ep844/sfx', 'build/ep807/sfx', 'build/ep776/sfx']:
            s = pathlib.Path(src) / f'{k}.wav'
            if s.exists(): shutil.copy2(s, C / f'{k}.wav'); break
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']; N = int(math.ceil(DUR * SR))
rng = np.random.default_rng(921)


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


# ---- the director's times (copied from web/episodes/ep921.js T)
T = dict(stomp=((2.95, 3.3), (3.45, 3.72)), crouch=(4.2, 4.6), launch=4.6, land=5.2, snap=(5.34, 5.8), hop=(5.25, 5.48), chair=6.56,
         rub=(8.45, 10.45), clever=(9.6, 10.42), tired=(10.45, 12.3), coverOpen=(12.62, 12.98), rollersIn=13.28, barely=(15.6, 17.6),
         motorIn=18.74, push=19.36, genius=(21.62, 22.46), dig=(22.46, 25.5), digHit=23.42, shit=24.84, ctrlIn=26.18, btnG=26.62,
         slide=(26.95, 27.4), move=(27.3, 27.9), cheer=28.0)


def rumble(d, rate=7.0):
    """knobbly rollers turning against cloth: a low lumpy rumble at the knob rate with a little squeak of the bar"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = lp(noise(n), 260) * (0.6 + 0.4 * np.sin(2 * np.pi * rate * tt)) + 0.15 * bp(noise(n), 1500, 4000) * (np.sin(2 * np.pi * rate * tt) > 0.7)
    return norm(x * env(n, 0.05, 0.12))


# ---- ambience: garden birds the whole way (quiet; the original's own bed stays on top)
b = S('birds'); reps = int(math.ceil(N / len(b))) + 1
put(A, 0, np.concatenate([b] * reps)[:N], -33, 0.0, dur=None, fade=0.4, fin=0.3)

# ---- 1 the floor: two stomps on your back, the crouch, the jump, the landing (the impact frame), the spine crack, the hop off
for i, (a, d) in enumerate(T['stomp']):
    put(F, a + 0.05, S('swish', 1.3), -29, 0.1, crack=True, dur=0.2, fade=0.1)
    put(F, d - 0.01, S('thud', 1.0), -14, 0.0, crack=True, dur=0.35, name='stomp' if i == 0 else '')
    put(F, d, thump(0.16, 80), -16, 0.0)
put(F, T['crouch'][0] + 0.1, lp(S('swish', 0.6), 2000), -30, 0.0, crack=True, dur=0.35, fade=0.2, name='crouch cloth')
put(F, T['launch'] - 0.03, S('whoosh', 0.85), -20, 0.0, crack=True, dur=0.7, fade=0.3, name='jump whoosh')
put(F, T['land'] - 0.02, S('slam', 0.9), -12, 0.0, crack=True, dur=0.6, fade=0.3, name='landing slam (impact frame)')
put(F, T['land'], thump(0.2, 70), -12, 0.0)
put(F, T['snap'][0] - 0.02, S('crumple', 1.5), -16, 0.0, crack=True, dur=0.35, fade=0.15, name='spine crack')
put(F, T['snap'][0] + 0.03, S('punch', 1.6), -19, 0.0, crack=True, dur=0.18)
put(F, T['hop'][1], lp(S('thud', 1.6), 2000), -24, 0.3, crack=True, dur=0.2, name='hop off')
# ---- 2 the chair: rolls in, the kneading, the friend steps away tired
put(F, T['chair'] - 0.05, S('poof', 1.1), -24, 0.0, crack=True, dur=0.35, name='chair pop-in')
put(F, T['chair'], rumble(0.9, 5.0), -26, 0.0, name='wheels settle')
for k in range(int((T['rub'][1] - T['rub'][0]) / 0.38)):
    put(F, T['rub'][0] + k * 0.38, lp(S('swish', 0.7), 2500), -29 - (3 if k > 3 else 0), (-0.2 if k % 2 else 0.2), crack=True, dur=0.3, fade=0.15, name='knead cloth' if k == 0 else '')
put(F, T['clever'][0] + 0.02, S('sparkle', 1.1), -26, 0.1, crack=True, dur=0.6, fade=0.3, name='clever sparkle')
for k in range(4):
    put(F, T['tired'][0] + 0.2 + k * 0.33, lp(S('thud', 1.9), 1800), -32 - k, 0.3, crack=True, dur=0.15, name='footsteps' if k == 0 else '')
# ---- 3 the cover, the rollers
put(F, T['coverOpen'][0], S('latch', 1.1), -18, 0.2, crack=True, dur=0.3, name='cover unlatch')
put(F, T['coverOpen'][0] + 0.04, S('whoosh', 1.4), -26, 0.2, crack=True, dur=0.4, fade=0.2, name='cover swing')
put(F, T['coverOpen'][1], S('clink', 0.9), -22, 0.3, crack=True, dur=0.3)
put(F, T['rollersIn'] - 0.03, S('poof', 1.0), -21, 0.0, crack=True, dur=0.3, name='rollers in')
put(F, T['rollersIn'], S('clink', 1.2), -18, 0.0, crack=True, dur=0.35)
put(F, T['rollersIn'] + 0.3, rumble(T['motorIn'] - T['rollersIn'] - 0.4, 4.0), -29, 0.0, name='rollers (slow, by hand)')
# ---- 4 the motor: in, running, pushing the rollers up and down, the grind on the same spot
put(F, T['motorIn'] - 0.03, S('poof', 0.9), -21, 0.0, crack=True, dur=0.3, name='motor in')
put(F, T['motorIn'], S('latch', 0.8), -15, 0.0, crack=True, dur=0.4)
put(F, T['push'] - 0.02, S('punch', 0.9), -20, 0.0, crack=True, dur=0.25, name='switch on')
put(F, T['push'], whirr(T['dig'][0] - T['push'], spin=7.0), -21, 0.1, dur=None, fade=0.1, name='motor whirr + rollers')
put(F, T['genius'][0] + 0.02, S('sparkle', 0.9), -24, 0.0, crack=True, dur=0.7, fade=0.3, name='genius sparkle')
put(F, T['dig'][0], whirr(T['ctrlIn'] - T['dig'][0], spin=11.0), -19, 0.1, dur=None, fade=0.2, name='whirr digging in')
put(F, T['digHit'] - 0.02, S('crumple', 1.1), -14, 0.0, crack=True, dur=0.4, fade=0.2, name='dig hit (impact frame)')
put(F, T['digHit'], S('punch', 0.75), -15, 0.0, crack=True, dur=0.3)
for k in range(6):
    put(F, T['digHit'] + 0.35 + 0.22 * k, thump(0.12, 85), -17 - 0.5 * k, 0.0, name='grind' if k == 0 else '')
put(F, T['shit'] - 0.05, S('punch', 1.3), -20, 0.0, crack=True, dur=0.2, name='jolt')
# ---- 5 the controls
put(F, T['ctrlIn'] - 0.02, S('poof', 1.3), -23, 0.3, crack=True, dur=0.3, name='controls in')
put(F, T['ctrlIn'] + 0.02, S('latch', 1.5), -20, 0.3, crack=True, dur=0.25)
put(F, T['btnG'], S('tick', 1.0), -14, 0.3, crack=True, dur=0.15, name='button click')
put(F, T['btnG'] + 0.02, S('latch', 2.0), -22, 0.3, crack=True, dur=0.12)
put(F, T['slide'][0], lp(S('scrape', 1.8), 4000), -24, 0.3, crack=True, dur=T['slide'][1] - T['slide'][0], fade=0.08, name='slider')
put(F, T['move'][0], whirr(T['move'][1] - T['move'][0] + 0.2, spin=8.0), -23, 0.0, dur=None, fade=0.15, name='rollers move up')
put(F, T['cheer'], S('sparkle', 0.8), -26, 0.0, crack=True, dur=0.8, fade=0.4, name='cheer shimmer')
put(F, T['cheer'] + 0.4, whirr(DUR - T['cheer'] - 0.4, spin=7.0), -27, 0.0, dur=None, fade=0.6, name='chair hums on')

# ---- the mix: the original audio as it is, the foley and birds under it
O = load(D / 'orig.wav'); O = O[:N] if len(O) >= N else np.pad(O, ((0, N - len(O)), (0, 0)))
OUT = O + F + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, peak {20 * np.log10(pk):.1f} dBFS; foley rms {20 * np.log10(np.sqrt((F ** 2).mean()) + 1e-12):.1f} dB vs original '
      f'{20 * np.log10(np.sqrt((O ** 2).mean()) + 1e-12):.1f} dB; no music')
for t, n in LOG: print(f'  {t:6.2f} {n}')
