#!/usr/bin/env python3
"""GHOST-01 (ep601): the samples audio2's `sample` cue plays, written to build/ep601/samples/.
crossing: a Japanese level crossing far down the line (two bell strikes alternating, kan-kan, ~2.4 a second, in a street of reverb);
brakes:   a commuter train's brakes (a steel squeal sliding down, an air-brake hiss at the stop);
clacks:   the wheels over the rail joints, slowing to a stop (pairs of clacks, the interval stretching);
score:    the Lyria score (video-farm assets/music/ghost01_noppera_score.mp3), as wav.
"""
import os, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; OUT = 'build/ep601/samples'; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(601)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def verb(x, sec=1.6, wet=0.4):
    n = int(sec * SR); ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n)); ir = lp(ir, 5000)
    y = fftconvolve(x, ir)[: len(x) + n] / 30; z = np.zeros(len(y)); z[: len(x)] = x
    return z * (1 - wet) + y * wet
def norm(x, p=0.8): return x / (np.max(np.abs(x)) + 1e-9) * p
def bellhit(f, d=0.5):
    t = np.arange(int(d * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 9), (2.76, 0.5, 14), (5.4, 0.25, 22), (8.9, 0.1, 30)))
    return x * np.minimum(1, t / 0.0015)
# crossing: 7 s
d = 7.0; x = np.zeros(int(d * SR)); t = 0.0; i = 0
while t < d - 0.5:
    h = bellhit(760 if i % 2 == 0 else 690); j = int(t * SR); x[j:j + len(h)] += h[: len(x[j:j + len(h)])]; t += 1 / 2.4 * 0.5 * 2; i += 1
x = lp(x, 3500); sf.write(f'{OUT}/crossing.wav', norm(verb(x, 2.2, 0.55)), SR)
# brakes: 3.6 s squeal gliding 2600 -> 1700 Hz with wobble, swelling, then the hiss
d = 3.6; t = np.arange(int(d * SR)) / SR
f = 2600 - 900 * (t / d) ** 1.4 + 40 * np.sin(2 * np.pi * 6.3 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
sq = (np.sin(ph) + 0.35 * np.sin(2 * ph + 0.3) + 0.15 * np.sin(3.01 * ph)) * (0.25 + 0.75 * np.clip(t / 2.2, 0, 1)) * (1 - np.clip((t - 3.05) / 0.2, 0, 1))
sq *= 0.7 + 0.3 * np.sin(2 * np.pi * 11 * t) ** 2
grind = bp(rng.standard_normal(len(t)), 300, 1800) * 0.25 * np.clip(t / 1.0, 0, 1) * (1 - np.clip((t - 3.0) / 0.25, 0, 1))
hiss = hp(rng.standard_normal(len(t)), 2500) * 0.45 * np.clip((t - 3.0) / 0.05, 0, 1) * np.exp(-np.clip(t - 3.0, 0, None) * 4.5)
sf.write(f'{OUT}/brakes.wav', norm(verb(sq * 0.6 + grind + hiss, 1.4, 0.35)), SR)
# clacks: 6 s; train from ~34 u/s to 0 (a joint every 25 m-ish, two bogies)
d = 6.0; x = np.zeros(int(d * SR)); t = 0.0; gap = 0.42
def clack():
    n = int(0.09 * SR); s = bp(rng.standard_normal(n), 180, 1400) * np.exp(-np.linspace(0, 9, n)) + 0.6 * np.sin(2 * np.pi * 95 * np.arange(n) / SR) * np.exp(-np.linspace(0, 7, n)); return s
while t < d - 0.4 and gap < 1.6:
    for off in (0, 0.11):
        s = clack(); j = int((t + off) * SR); x[j:j + len(s)] += s[: len(x[j:j + len(s)])] * (0.6 + 0.4 * rng.random())
    t += gap; gap *= 1.09
body = lp(rng.standard_normal(int(d * SR)), 140) * 0.3 * np.clip(1 - np.arange(int(d * SR)) / SR / d, 0, 1)
sf.write(f'{OUT}/clacks.wav', norm(verb(x + body, 1.2, 0.3)), SR)
# score
mp3 = r'D:\Claude\crash-sandbox\assets\music\ghost01_noppera_score.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', str(SR), '-ac', '1', f'{OUT}/score.wav'], check=True)
print('samples:', sorted(os.listdir(OUT)))
