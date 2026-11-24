#!/usr/bin/env python3
"""GHOST-04 (ep604): lay the Lyria bed (video-farm assets/music/ghost04/bed_1.mp3, google/lyria-3-clip-preview) under
audio2's mix (build/ep604/mix.wav) -> build/ep604/mix_music.wav.

The bed sits about 10 dB under the voices and ducks a further 7 dB under every line; it fades in over the cold open, is held
down over its own swell in the last seconds (the clip rises ~8 dB at its end), drops almost to nothing under the last line and
is gone by the cut. No stings: the bed is the only music.
"""
import json, subprocess, numpy as np, soundfile as sf
BED = 'D:/Claude/crash-sandbox/assets/music/ghost04/bed_1.mp3'
tl = json.load(open('build/ep604/timeline.json', encoding='utf8'))
mix, sr = sf.read('build/ep604/mix.wav', always_2d=True)
n = len(mix); t = np.arange(n) / sr
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', BED, '-f', 'f32le', '-ac', '2', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
bed = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
bed = np.vstack([bed, np.zeros((max(0, n - len(bed)), 2))])[:n]
db = lambda x: 10 ** (x / 20)
# level: the bed's RMS (first 20 s) to -27 dBFS
ref = np.sqrt(np.mean(bed[: int(20 * sr)] ** 2)) + 1e-9
g = np.full(n, db(-27) / ref)
# duck under the voices (a 0.15 s attack before each line, 0.45 s release after)
duck = np.zeros(n)
for ln in tl['lines']:
    a, b = ln['start'] - 0.15, ln['end'] + 0.45
    k = np.clip(np.minimum((t - a) / 0.15, (b - t) / 0.45), 0, 1)
    duck = np.maximum(duck, k)
g *= db(-7 * duck)
# fade in over the open; hold the clip's own end swell down; nearly gone under the last line; out by the cut
last = tl['lines'][-1]
g *= np.clip(t / 0.8, 0, 1)
g *= db(-8 * np.clip((t - (n / sr - 9.0)) / 4.0, 0, 1))
g *= db(-14 * np.clip((t - (last['start'] - 0.6)) / 0.5, 0, 1))
g *= np.clip((n / sr - t) / 0.35, 0, 1)
out = mix + bed * g[:, None]
pk = np.max(np.abs(out))
if pk > 0.98: out *= 0.98 / pk
sf.write('build/ep604/mix_music.wav', out, sr, subtype='PCM_16')
print(f'mix_music.wav {n / sr:.2f} s, bed gain {20 * np.log10(db(-27) / ref):.1f} dB, peak {pk:.2f}')
