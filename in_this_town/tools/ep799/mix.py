#!/usr/bin/env python3
"""ep799 sound: OddTilt's original audio as it is (0-35.21 s), then the added end scene: the line "And then you bazooka the
neighbor." (ElevenLabs Brady J via OpenRouter, take 0, at 35.00 s, raised to the original narration's loudness) and the bazooka's
real-sounding SFX (ProSoundEffects from Roblox's licensed library, fetched by video-farm tools/audio_peek.py --keep; no cartoon
booms, no cartoony fall, no yells). Event times = T in web/episodes/ep799.js.

    python tools/ep799/mix.py      -> build/ep799/mix.wav (48 kHz stereo float, before the final loudness step)
"""
import subprocess
import numpy as np
import soundfile as sf

SR = 48000
DUR = 41.5
CS = 'D:/Claude/crash-sandbox'
REF = f'{CS}/assets/youtube/eQTERMssO0U'
F1, F2 = f'{CS}/assets/sfx/fight001', f'{CS}/assets/sfx/bridge799'
T = {'line': 35.0, 'draw': 37.30, 'fire': 37.50, 'hit': 37.80, 'land': 39.95, 'bounce': 40.30}


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


OUT = np.zeros((int(DUR * SR), 2), np.float32)


def put(a, t, db=0.0, fade_in=0.0, pan=0.0, lp=None):
    a = a * (10 ** (db / 20))
    if fade_in > 0:
        n = min(len(a), int(fade_in * SR)); a[:n] *= np.linspace(0, 1, n)[:, None]
    if lp:   # a one-pole low-pass (muffled / distant)
        k = np.exp(-2 * np.pi * lp / SR); y = np.zeros_like(a); acc = np.zeros(2, np.float32)
        for i in range(len(a)): acc = (1 - k) * a[i] + k * acc; y[i] = acc
        a = y
    if pan: a = a * np.array([1 - max(0, pan), 1 + min(0, pan)], np.float32)
    i0 = int(round(t * SR)); i1 = min(len(OUT), i0 + len(a))
    if i0 < 0: a = a[-i0:]; i1 = min(len(OUT), len(a)); i0 = 0
    OUT[i0:i1] += a[:i1 - i0]


orig = load(f'{REF}/orig.wav'); put(orig, 0)
put(load(f'{REF}/brady/take0.mp3'), T['line'], db=+6.5)
# the draw: a quick metal clack (no anticipation)
put(load(f'{F1}/9116546325.ogg', 1.25), T['draw'] - 0.02, db=-14)
# the launch: the rocket motor + a sharp crack on the shot, the backblast's whoosh
put(load(f'{F2}/12222065.ogg'), T['fire'] - 0.10, db=-1)
put(load(f'{F1}/9126082854.ogg', 1.3), T['fire'] - 0.004, db=-9)
put(load(f'{F1}/9120718279.ogg', 1.15), T['fire'] + 0.02, db=-8, pan=0.2)
# the hit: crack + two subs + the fireball whoosh + rumble + debris rain
put(load(f'{F1}/9126083517.ogg', 0.9), T['hit'] - 0.004, db=-2)
put(load(f'{F1}/9119661511.ogg', 0.85), T['hit'], db=-1)
put(load(f'{F1}/9125484367.ogg'), T['hit'] + 0.01, db=-4)
put(load(f'{F1}/9114446852.ogg'), T['hit'] + 0.02, db=-6)
put(load(f'{F1}/9112775165.ogg'), T['hit'] + 0.08, db=-9)
put(load(f'{F1}/9118586292.ogg'), T['hit'] + 0.25, db=-9)
put(load(f'{F1}/9114220835.ogg'), T['hit'] + 1.1, db=-13)
# her flight: a body whoosh past, the landing (a real body fall) and one small bounce
put(load(f'{F1}/9120716440.ogg', 0.9), T['hit'] + 0.45, db=-12)
put(load(f'{F2}/9113480915.ogg'), T['land'] - 0.05, db=+3)
put(load(f'{F1}/9118167124.ogg', 0.8), T['land'] - 0.004, db=-10)
put(load(f'{F2}/9113480917.ogg'), T['bounce'] - 0.10, db=-2)
pk = float(np.abs(OUT).max())
sf.write('build/ep799/mix.wav', OUT, SR, subtype='FLOAT')
print(f'mix.wav {DUR}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
