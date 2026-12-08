#!/usr/bin/env python3
"""ep997 sound: the ORIGINAL audio unchanged (build/ep997/orig.wav: a voice alone), with quiet effects well under it:
river birds, the submachine gun's burst (15.0-15.86), bullets and a body into the water, the crocodile's wake.
Sources: the Roblox audio cached by earlier episodes (isle01: birds, forest, splash, bubbles) and ep907's Freesound CC0 gunshots.
    python tools/ep997/sfx.py  -> build/ep997/mix.wav"""
import subprocess
import numpy as np
SR = 48000; D = 'build/ep997'


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


orig = load(f'{D}/orig.wav'); fx = np.zeros_like(orig); N = len(orig)
vr = np.sqrt((orig[np.abs(orig).max(1) > 0.02] ** 2).mean()); print('voice rms dB', 20 * np.log10(vr))


def add(y, t, db, dur=None, fade=0.1, at=None):   # db: relative to the voice's rms, for the clip's loudest 50 ms
    a = np.abs(y).max(1); i0 = int(np.argmax(a > 0.2 * a.max())) if at is None else int(at * SR); y = y[i0:].copy()
    if dur: y = y[:int(dur * SR)]
    f = min(len(y), int(fade * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None]
    w = SR // 20; e = np.sqrt(np.convolve((y ** 2).mean(1), np.ones(w) / w, 'same').max()); y *= vr / (e + 1e-9) * 10 ** (db / 20)
    i = int(t * SR); y = y[:max(0, N - i)]; fx[i:i + len(y)] += y


I = 'build/isle01/sfx/'; b, sp, bub = load(I + 'birds.wav'), load(I + 'splash.wav'), load(I + 'bubbles.wav')
bed = np.tile(b, (int(np.ceil(N / len(b))), 1))[:N]
add(bed, 0, -24, at=0, fade=0.4)
add(sp, 13.75, -17, dur=1.2, fade=0.6)
g1, g2 = load('build/ep907/sfx/src/402789.mp3'), load('build/ep907/sfx/src/147317.mp3')
k, t = 0, 15.0
while t < 15.86:
    add(g1 if k % 2 else g2, t, -7, dur=0.3, fade=0.22)
    add(sp, t + 0.13, -20, dur=0.3, fade=0.25); t += 0.105; k += 1
add(sp, 15.87, -10, dur=1.3, fade=0.6)
add(bub, 16.1, -20, dur=1.1, fade=0.5)
fx[-int(0.2 * SR):] *= np.linspace(1, 0, int(0.2 * SR))[:, None]
m = orig + fx; pk = np.abs(m).max(); print('peak', pk)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], input=m.astype('<f8').tobytes(), check=True)
