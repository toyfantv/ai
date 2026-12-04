#!/usr/bin/env python3
"""ep838 sound: the reference's original audio as it is (video-farm assets/youtube/8c0mgXiBZrA/orig.wav, 67.78 s: the voice and
its own effects), with a quiet field bed under it: a distant crowd murmur for the two armies (ProSoundEffects 9114011314) and a
morning bird chorus (9112831284), fetched with video-farm tools/audio_peek.py --keep assets/sfx/field838. The bed ducks under the
voice (the original's own envelope).

    python tools/ep838/mix.py      -> build/ep838/mix.wav (48 kHz stereo float, before the final loudness step)
"""
import subprocess
import numpy as np
import soundfile as sf

SR = 48000
DUR = 67.78
CS = 'D:/Claude/crash-sandbox'
REF = f'{CS}/assets/youtube/8c0mgXiBZrA'
FX = f'{CS}/assets/sfx/field838'
N = int(DUR * SR)


def load(path):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


def movavg(x, k):
    c = np.cumsum(np.concatenate([[0.0], x.astype(np.float64)]))
    i = np.arange(len(x)); lo = np.clip(i - k // 2, 0, len(x)); hi = np.clip(i + k // 2 + 1, 0, len(x))
    return ((c[hi] - c[lo]) / np.maximum(hi - lo, 1)).astype(np.float32)


def loop(x, xf_s=1.5):
    xf = int(xf_s * SR); ramp = np.linspace(0, 1, xf)[:, None]; out = x.copy()
    while len(out) < N: out = np.concatenate([out[:-xf], out[-xf:] * (1 - ramp) + x[:xf] * ramp, x[xf:]])
    return out[:N]


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


OUT = np.zeros((N, 2), np.float32)
orig = load(f'{REF}/orig.wav')[:N]
OUT[:len(orig)] += orig
v = rms_db(orig)
crowd, birds = loop(load(f'{FX}/9114011314.ogg')), loop(load(f'{FX}/9112831284.ogg'))
env = movavg(np.abs(orig[:, 0]) + np.abs(orig[:, 1]), int(0.25 * SR)); env = np.pad(env, (0, N - len(env)))
duck = 1 / (1 + (env / 0.02) ** 1.2)
g = (0.5 + 0.5 * duck)[:, None]
OUT += crowd * g * 10 ** ((v - 22 - rms_db(crowd)) / 20)
OUT += birds * g * 10 ** ((v - 24 - rms_db(birds)) / 20)

sf.write('build/ep838/mix.wav', OUT, SR, subtype='FLOAT')
print('mix', round(len(OUT) / SR, 2), 's peak', round(float(np.abs(OUT).max()), 3), 'voice rms', round(v, 1))
