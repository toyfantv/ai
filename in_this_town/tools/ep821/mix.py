#!/usr/bin/env python3
"""ep821 sound: Glopsicle's original audio as it is (video-farm assets/youtube/rBttX9PrOR4/orig.wav, 63.0 s: the voices, the
grab whoosh at 53.95 s and the splash at 54.45 s are in it), with a quiet open-sea bed under it: small waves lapping the hull
(ProSoundEffects 9120572331 / 9120572579) and distant gulls (9118858002) on the wide shots. Fetched with video-farm
tools/audio_peek.py --keep assets/sfx/boat821. The bed ducks under the dialogue and drops out while he is under water.

    python tools/ep821/mix.py      -> build/ep821/mix.wav (48 kHz stereo float, before the final loudness step)
"""
import subprocess
import numpy as np
import soundfile as sf

SR = 48000
DUR = 63.0
CS = 'D:/Claude/crash-sandbox'
REF = f'{CS}/assets/youtube/rBttX9PrOR4'
FX = f'{CS}/assets/sfx/boat821'


def load(path):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


N = int(DUR * SR)


def movavg(x, k):
    c = np.cumsum(np.concatenate([[0.0], x.astype(np.float64)]))
    i = np.arange(len(x)); lo = np.clip(i - k // 2, 0, len(x)); hi = np.clip(i + k // 2 + 1, 0, len(x))
    return ((c[hi] - c[lo]) / np.maximum(hi - lo, 1)).astype(np.float32)


OUT = np.zeros((N, 2), np.float32)
orig = load(f'{REF}/orig.wav')[:N]
OUT[:len(orig)] += orig
# the bed: two lapping loops end to end (crossfaded), long enough for the video
a, b = load(f'{FX}/9120572331.ogg'), load(f'{FX}/9120572579.ogg')
xf = int(1.0 * SR); ramp = np.linspace(0, 1, xf)[:, None]
bed = np.concatenate([a[:-xf], a[-xf:] * (1 - ramp) + b[:xf] * ramp, b[xf:]])
while len(bed) < N: bed = np.concatenate([bed, bed])
bed = bed[:N] * 10 ** (4 / 20)
# gulls, faint, on the wide shots (1.2-3, 13.2-17, 27.5-29.5, 44-47.7, 59.4-63)
g = load(f'{FX}/9118858002.ogg')
gm = np.zeros(N, np.float32)
for t0, t1 in [(1.2, 3.0), (13.2, 17.2), (27.4, 29.5), (44.0, 47.7), (59.4, 63.0)]:
    i0, i1 = int(t0 * SR), int(t1 * SR); gm[i0:i1] = 1
k = int(0.4 * SR); gm = movavg(gm, k)
gull = g[:N] if len(g) >= N else np.concatenate([g, g])[:N]
# duck the bed under the voices (the original's own envelope), and out while he is under the water (the sink shot's last part)
env = np.abs(orig[:, 0]) + np.abs(orig[:, 1]); w = int(0.25 * SR)
env = movavg(env, w); env = np.pad(env, (0, N - len(env)))
duck = 1 / (1 + (env / 0.02) ** 1.2)
t = np.arange(N) / SR
under = np.clip((t - 58.4) / 0.3, 0, 1) * np.clip((59.4 - t) / 0.2, 0, 1)
gain = (0.45 + 0.55 * duck) * (1 - 0.8 * under)
OUT += bed * gain[:, None] * 10 ** (-17 / 20)
OUT += gull * (gm * (0.4 + 0.6 * duck))[:, None] * 10 ** (-14 / 20)
pk = float(np.abs(OUT).max())
sf.write('build/ep821/mix.wav', OUT, SR, subtype='FLOAT')
print(f'mix.wav {DUR}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
