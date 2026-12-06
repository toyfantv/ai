#!/usr/bin/env python3
"""ep907 sound: the ORIGINAL audio (build/ep907/mix.wav from mktl.py) with heavier, escalating gunshots layered on
each limb shot, a wet flesh impact, a sub thump and brass casings tinkling on the road.
Every sound is a Freesound CC0 preview in build/ep907/sfx/src (credits in tools/ep907/NOTES.md).

    python tools/ep907/mix.py     -> build/ep907/mix.wav (the original is kept as build/ep907/orig_mix.wav)
"""
import os
import shutil
import subprocess

import numpy as np

D = 'build/ep907'; SR = 48000; SRC = f'{D}/sfx/src'
if not os.path.exists(f'{D}/orig_mix.wav'):
    shutil.copy2(f'{D}/mix.wav', f'{D}/orig_mix.wav')


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def onset(x, k=0.25):
    a = np.abs(x).max(1)
    return int(np.argmax(a > k * a.max()))


def cut(name, dur, pre=0.004, at=None, k=0.25):
    x = load(f'{SRC}/{name}.mp3'); a0 = 0 if at is None else int(at * SR); i0 = max(0, a0 + onset(x[a0:], k) - int(pre * SR))
    y = x[i0:i0 + int(dur * SR)].copy(); n = len(y); f = min(n, int(0.08 * SR))
    y[n - f:] *= np.linspace(1, 0, f)[:, None]
    return y / (np.abs(y).max() + 1e-9)


def pitch(y, r):   # r < 1: slower and lower (heavier)
    n = int(len(y) / r); t = np.arange(n) * r
    return np.stack([np.interp(t, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1)


def thump(f0, dur, g):   # a pitch-falling sine: the body blow under the shot
    t = np.arange(int(dur * SR)) / SR; ph = 2 * np.pi * np.cumsum(f0 * (0.45 + 0.55 * np.exp(-t * 18))) / SR
    s = np.sin(ph) * np.exp(-t * 7) * g; s[:200] *= np.linspace(0, 1, 200)
    return np.stack([s, s], 1)


mix = load(f'{D}/orig_mix.wav')
mix = np.pad(mix, ((0, int(0.5 * SR)), (0, 0)))


def add(y, t, db):
    i = int(t * SR); y = y[:len(mix) - i]; mix[i:i + len(y)] += y * 10 ** (db / 20)


G = {k: cut(k, d) for k, d in (('402789', 0.9), ('147317', 1.1), ('427594', 1.1), ('127846', 0.75))}
HIT = cut('138481', 0.26, pre=0.002)
CAS = [cut('210102', 0.55, at=a) for a in (0.0, 2.0, 4.0, 6.0)] + [cut('580287', 0.6)]

SHOTS = [   # time, [(gunshot, dB, pitch)], impact (dB, pitch), thump (Hz, dB), casing (index, delay, dB)
    (4.84, [('402789', -9, 1.0)], (-10, 0.95), (70, -14), (0, 0.42, -16)),
    (8.26, [('147317', -8, 0.92), ('402789', -12, 0.9)], (-8, 0.85), (60, -11), (1, 0.45, -15)),
    (10.80, [('427594', -7, 0.88), ('147317', -10, 0.85)], (-7, 0.78), (52, -9), (2, 0.40, -15)),
    (11.02, [('427594', -6, 0.8), ('127846', -11, 0.85)], (-6, 0.7), (45, -7), (4, 0.50, -14)),
]
for t, guns, (hd, hp), (hz, td), (ci, cd, cdb) in SHOTS:
    for k, db, r in guns:
        add(pitch(G[k], r), t, db)
    add(pitch(HIT, hp), t + 0.025, hd)
    add(thump(hz, 0.5, 1.0), t + 0.02, td)
    add(CAS[ci], t + cd, cdb)
add(thump(40, 0.6, 1.0), 11.42, -9)   # the torso drops onto the road

pk = np.abs(mix).max(); print('peak before limiter', round(20 * np.log10(pk), 2), 'dB')
mix *= 0.9 / pk   # headroom only: finish.py sets the loudness and its limiter takes the shot peaks
mix = mix[:len(mix) - int(0.5 * SR)]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', f'{D}/mix.wav'],
               input=mix.astype('<f8').tobytes(), check=True)
print('wrote', f'{D}/mix.wav', round(len(mix) / SR, 3), 's')
