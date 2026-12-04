#!/usr/bin/env python3
"""ep861 sound: Liam3d's original audio as it is (video-farm assets/youtube/SS6_ZxxokpM/orig.wav, 52.5 s: the narration and
its own bed), with real-sounding Foley under it at the story's beats (ProSoundEffects via Roblox, fetched with video-farm
tools/audio_peek.py --keep assets/sfx/math861): dirt scraping for the digging, a body thud on landing, the pouf's flop, the
cave-in, the scraping the teacher hears, a chair scrape as you sit, the push, her landing, the floor tile slammed (a door
slam), the backpacks thumping onto the tile, the door as the principal comes in, the desks crashing onto the pile.
Times follow the same word anchors as web/episodes/ep861.js (build/ep861/timeline.json "words").

    python tools/ep861/mix.py      -> build/ep861/mix.wav (48 kHz stereo float, before the final loudness step)
"""
import json
import subprocess
import numpy as np
import soundfile as sf

SR = 48000
DUR = 52.5
CS = 'D:/Claude/crash-sandbox'
REF = f'{CS}/assets/youtube/SS6_ZxxokpM'
FX = f'{CS}/assets/sfx/math861'
N = int(DUR * SR)


def load(path):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


words = [(s, e, w.lower().strip('.,!?')) for s, e, w in json.load(open('build/ep861/timeline.json'))['words']]


def at(w, n=1):
    k = 0
    for s, e, x in words:
        if x == w:
            k += 1
            if k == n: return s
    raise KeyError(w)


T = dict(to=at('to'), have=at('have'), but1=at('but', 1), walking=at('walking'), cave=at('cave'), so1=at('so', 1), but2=at('but', 2),
         straight=at('straight'), desk2=at('desk', 2), so2=at('so', 2), but3=at('but', 3), push=at('push'), slam=at('slam'),
         pile=at('pile'), top2=at('top', 2), but5=at('but', 5), stack=at('stack'), never1=at('never', 1), digging=at('digging'), so6=at('so', 6))
T.update(drop=1.18, plop=T['have'] + 0.25, fall=T['cave'] + 0.05, pushHit=T['push'] + 0.12, land=T['push'] + 0.62, slamHit=T['slam'] + 0.06,
         bagsT0=T['pile'] + 0.15, desksT0=T['stack'] + 0.1, seated=T['desk2'] - 0.15)

S = {k: load(f'{FX}/{k}.ogg') for k in ['9126137645', '9113480915', '9114129572', '9120396833', '9113774550', '9120839364']}
SCRAPE, THUD, SLAM, FLOP, METAL, CREAK = (S[k] for k in ['9126137645', '9113480915', '9114129572', '9120396833', '9113774550', '9120839364'])
OUT = np.zeros((N, 2), np.float32)
orig = load(f'{REF}/orig.wav')[:N]
OUT[:len(orig)] += orig
FX_BUS = np.zeros((N, 2), np.float32)


def put(x, t, db, dur=None, fade=0.08):
    i = int(t * SR)
    if i >= N: return
    if dur: x = x[:int(dur * SR)].copy(); f = min(len(x), int(fade * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
    x = x[:N - i]
    FX_BUS[i:i + len(x)] += x * 10 ** (db / 20)


def loop(x, t0, t1, db):
    t = t0
    while t < t1:
        put(x, t, db, dur=min(len(x) / SR, t1 - t)); t += len(x) / SR - 0.05


# digging the hole, the drop, the tunnel, the pouf
loop(SCRAPE, 0.1, T['drop'], -2)
put(THUD, T['to'] - 0.05, -4)
loop(SCRAPE, T['to'], T['have'] - 0.1, -6)
put(FLOP, T['plop'] - 0.02, -3)
# her steps overhead: dirt trickling (quiet scrape bits), then the cave-in
for k in range(7):
    ts = T['walking'] - 0.1 + k * 0.5
    if ts > T['fall']: break
    put(SCRAPE[int(0.5 * SR):], ts, -16, dur=0.35)
put(THUD, T['fall'], 2); put(SCRAPE, T['fall'] + 0.02, 0, dur=1.2); put(THUD, T['fall'] + 0.12, -3)
# the books (soft thuds), the scraping she hears, the chair as you sit
for k in range(8): put(THUD, T['so1'] + 0.4 + k * 0.45, -20)
loop(SCRAPE, T['but2'], T['straight'] - 0.4, -5)
put(METAL, T['seated'] - 0.2, -2, dur=0.9)
# digging the pit while the marker squeaks (her writing: 1.05 s on, 0.4 s off from so2 + 0.9)
t = T['so2'] + 0.9
while t < T['but3'] - 0.2:
    put(SCRAPE, t, -12, dur=1.0); t += 1.45
# the push, her landing on the pouf, the tile slammed
put(THUD, T['pushHit'], -2)
put(FLOP, T['land'], 0); put(THUD, T['land'] + 0.02, -6)
put(SLAM, T['slamHit'], 3)
# the backpacks thumping onto the tile
d = (T['top2'] + 0.2 - T['bagsT0']) / 6
for i in range(6): put(FLOP, T['bagsT0'] + i * d + d - 0.02, -5)
# the door as the principal walks in
put(CREAK, T['but5'] - 0.15, 6)
# her ruler scraping the roof, the desks crashing onto the pile
loop(SCRAPE, T['digging'] - 0.1, T['so6'] + 0.4, -12)
d = (T['never1'] + 0.2 - T['desksT0']) / 5
for i in range(5):
    tl = T['desksT0'] + i * d + d
    put(METAL, tl - 0.05, 0, dur=0.7); put(THUD, tl, -3)

# duck the Foley a little under the narration so the voice stays on top
env = np.abs(orig[:, 0]) + np.abs(orig[:, 1])
k = int(0.2 * SR); c = np.cumsum(np.concatenate([[0.0], env.astype(np.float64)])); i = np.arange(len(env))
env = ((c[np.clip(i + k, 0, len(env))] - c[np.clip(i - k, 0, len(env))]) / (2 * k)).astype(np.float32)
env = np.pad(env, (0, N - len(env)))
duck = 0.55 + 0.45 / (1 + (env / 0.03) ** 1.5)
OUT += FX_BUS * duck[:, None] * 10 ** (-6 / 20)
pk = float(np.abs(OUT).max())
sf.write('build/ep861/mix.wav', OUT, SR, subtype='FLOAT')
print(f'mix.wav {DUR}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS', {k: round(v, 2) for k, v in T.items()})
