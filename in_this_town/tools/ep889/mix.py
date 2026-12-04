#!/usr/bin/env python3
"""ep889 (remake of "Why does school feel so much like prison?", AGFUDvNgLB0): the reference's own narration (orig.wav) with a
light layer of real-sounding effects under it, timed to the director's beats (web/episodes/ep889.js T). No music.
Effect clips are copied from earlier episodes' sfx folders (ProSoundEffects / Creator Store, see those episodes' fetch notes).
    python tools/ep889/mix.py   -> build/ep889/mix.wav"""
import pathlib, shutil, subprocess
import numpy as np, soundfile as sf
SR = 48000
D = pathlib.Path('build/ep889'); C = D / 'sfx'; C.mkdir(exist_ok=True)
SRC = {'bell': 'ep764', 'whistle': 'ep774', 'crowd': 'ep771', 'door_slam': 'ep806', 'clang1': 'ep774', 'clang2': 'ep774', 'step': 'ep763',
       'crumple': 'ep764', 'tick': 'ep761', 'room': 'ep763', 'birds': 'ep764', 'town': 'ep776', 'gymamb': 'ep774', 'latch': 'ep764',
       'swish': 'ep741', 'whoosh': 'ep776', 'ding': 'ep766', 'pop': 'ep764', 'thud': 'ep761', 'rev': 'ep808', 'murmur': 'ep813'}
for k, e in SRC.items():
    if not (C / f'{k}.wav').exists(): shutil.copy(f'build/{e}/sfx/{k}.wav', C / f'{k}.wav')
def load(p, rate=1.0):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-ac', '2', '-ar', str(int(round(SR / rate))), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
V = load(D / 'orig.wav'); DUR = 63.9; N = int(DUR * SR); V = np.pad(V, ((0, max(0, N - len(V))), (0, 0)))[:N]
A = np.zeros((N, 2)); E = np.zeros((N, 2))
_c = {}
def S(k, rate=1.0):
    if (k, rate) not in _c: _c[(k, rate)] = load(C / f'{k}.wav', rate)
    return _c[(k, rate)]
db = lambda x: 10 ** (x / 20)
def put(bus, t, k, g=0.0, dur=2.0, rate=1.0, pan=0.0, fin=0.0, fade=0.08, off=0.0):
    a = S(k, rate)[int(off * SR):][:int(dur * SR)].copy(); n = len(a)
    if fin > 0: a[:int(fin * SR)] *= np.linspace(0, 1, int(fin * SR))[:, None]
    f = min(n, int(fade * SR)); a[n - f:] *= np.linspace(1, 0, f)[:, None]
    a *= db(g) * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    i = int(t * SR); j = min(N, i + n)
    if j > i: bus[i:j] += a[:j - i]
# ambience per shot (crossfaded beds, quiet)
BEDS = [(0, 1.14, 'town', -24), (1.14, 5.38, 'birds', -26), (5.38, 8.02, 'room', -30), (8.02, 11.66, 'town', -24), (11.66, 23.9, 'murmur', -30),
        (23.9, 27.62, 'room', -28), (27.62, 29.72, 'room', -30), (29.72, 34.62, 'murmur', -27), (34.62, 37.78, 'gymamb', -24), (37.78, 46.7, 'room', -30),
        (46.7, 56.46, 'room', -34), (56.46, 61.34, 'birds', -26), (61.34, 63.9, 'room', -36)]
for a, b, k, g in BEDS: put(A, a, k, g, dur=b - a + 0.15, fin=0.12, fade=0.15, off=a % 20)
# effects at the beats
put(E, 0.0, 'rev', -16, dur=1.4, fade=0.5)                                   # the buses roll in
put(E, 5.42, 'bell', -9, dur=1.15, fade=0.12)                                # the alarm bell
put(E, 8.02, 'rev', -20, dur=3.2, off=1.5, fin=0.2, fade=0.4)                # the ride
put(E, 12.72, 'thud', -16, dur=0.5, rate=1.5)                                # the phone into the bin
put(E, 14.3, 'crumple', -18, dur=1.2)                                        # rummaging the bag
put(E, 15.5, 'latch', -14, dur=0.5)                                          # the locker opens
put(E, 15.55, 'clang1', -18, dur=0.7)
for i in range(7): put(E, 19.28 + i * 0.11, 'tick', -20, dur=0.2, rate=1.3)  # the clipboard ticks
for i in range(10): put(E, 20.8 + i * 0.45, 'step', -24, dur=0.35, pan=(-0.2 if i % 2 else 0.2))   # walking in line
put(E, 27.66, 'swish', -18, dur=0.6)                                         # the pass held up
put(E, 30.0, 'whoosh', -20, dur=0.8, rate=0.8)                               # the clock runs
for i in range(3): put(E, 32.0 + i * 0.22, 'thud', -24, dur=0.2, rate=1.8)   # poking the tray
for i in range(3): put(E, 32.93 + i * 0.27, 'pop', -20, dur=0.3, rate=0.7)   # the slop bubbles
put(E, 36.36, 'whistle', -8, dur=1.3, fade=0.2)                              # the whistle
put(E, 38.0, 'ding', -30, dur=0.5, rate=2.0)                                 # the camera turns (a small electronic beep)
put(E, 42.02, 'door_slam', -8, dur=1.1)                                      # the door slams
put(E, 45.36, 'latch', -15, dur=0.6, rate=0.9)                               # the exit doors
put(E, 45.4, 'whoosh', -22, dur=0.8)
for t in [50.48, 51.16, 51.6, 51.9, 52.15, 52.4, 52.6, 52.8, 53.0, 53.2, 53.4, 53.6]: put(E, t, 'swish', -22 if t > 51.5 else -16, dur=0.4, rate=1.3)   # pages
put(E, 51.75, 'latch', -15, dur=0.6, pan=0.4)                                # the cell door opens (prison half)
put(E, 54.38, 'thud', -12, dur=0.9, rate=0.8)                                # THIRTEEN
put(E, 58.54, 'latch', -16, dur=0.6)                                         # the gate opens
put(E, 58.6, 'crowd', -26, dur=2.4, off=5, fin=0.3, fade=0.8)                # a far cheer as he walks out
mix = V + A + E
pk = np.abs(mix).max(); mix /= max(1.0, pk / 0.98)
sf.write(D / 'mix.wav', mix.astype(np.float32), SR)
print('mix', round(len(mix) / SR, 2), 's peak', round(float(pk), 3))
