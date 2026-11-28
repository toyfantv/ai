#!/usr/bin/env python3
"""FIGHT-001 One Inch (ep801): the sound design and the mix, laid on the OUTPUT timeline from the director's events
(build/ep801/events.json: hit contacts, the flurry, walls, slabs, the H10 landing, the H12 snap...).

Every hit is four layers (the script's hit table): crack (a sharp transient, trimmed 3 ms before its attack, so it sits on
the contact frame) / sub (pitched lower as the scale rises) / material / tail. Samples are ProSoundEffects from Roblox's
licensed library (crash-sandbox assets/sfx/fight001/<id>.ogg, fetched by tools/audio_peek.py --keep).
Music: the original Lyria score (crash-sandbox assets/music/fight001/score_a.mp3), in on H2, ducked under every hit
(-12 dB, 5 ms attack, 250 ms release; H10 / H12 -24 dB, 600 ms), out for the stare, the sky beat, the lull, the pre-final
0.6 s and the ending. Voices: TikTok TTS, dry and forward. Tinnitus after H12 with everything else low-passed.

    python tools/ep801/mix.py            -> build/ep801/mix.wav (48 kHz stereo, before loudness)
"""
import json
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
DUR = 60.0
CS = 'D:/Claude/crash-sandbox'
SFX = f'{CS}/assets/sfx/fight001'
D = 'build/ep801'
E = json.load(open(f'{D}/events.json'))['events']
H = {h['n']: h for h in E['hits']}
N = int(DUR * SR)
rng = np.random.default_rng(801)


def load(path, rate=1.0):
    """decode to float stereo at SR; rate < 1 = slower and lower (a bigger thing)"""
    sr = int(round(SR / rate))
    a = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                     capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
    return a  # played back at SR: resampled to sr then read at SR = the rate change


_cache = {}


def S(i, rate=1.0):
    k = (i, round(rate, 3))
    if k not in _cache:
        _cache[k] = load(f'{SFX}/{i}.ogg', rate)
    return _cache[k]


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1); pk = m.max() + 1e-9
    return max(0, int(np.argmax(m > pk * frac)) - int(0.003 * SR))


def lp(a, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)


def hp(a, f, o=2):
    return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)


def bp(a, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)


def db(x):
    return 10 ** (x / 20)


A = np.zeros((N, 2), np.float32)    # world sound before the pre-final silence
B = np.zeros((N, 2), np.float32)    # H12 and everything after it
V = np.zeros((N, 2), np.float32)    # voices
M = np.zeros((N, 2), np.float32)    # music
LOG = []                             # (t, what) for the audit


def put(bus, t, a, gain_db=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False, tag=None):
    """place sample a at output time t. src = seconds into the sample; crack = align its attack to t"""
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.astype(np.float64).copy()
    if filt is not None:
        seg = filt(seg)
    n = len(seg)
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    g = db(gain_db); L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N:
        return
    m = min(n, N - i)
    bus[i:i + m, 0] += (seg[:m, 0] * g * L).astype(np.float32)
    bus[i:i + m, 1] += (seg[:m, 1] * g * R).astype(np.float32)
    if tag:
        LOG.append((round(t, 4), tag))


def tone(d, f0, f1=None, kind='sine'):
    t = np.arange(int(d * SR)) / SR; f = np.linspace(f0, f1 or f0, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph)
    return np.stack([x, x], 1)


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo and hi:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def env(n, a, r):
    e = np.ones(n); ka, kr = int(a * SR), int(r * SR)
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def breath(d=0.9, g=1.0):
    x = noise(d, 400, 2600) * env(int(d * SR), d * 0.35, d * 0.55)
    return x * g


# ----------------------------------------------------------------------------------------------- sample ids
CRACKS = [9126082854, 9126083517, 9126083062, 9126083501, 9126083958]   # synth thunder cracks: sharp + body
PUNCH, RIB = 9113564874, 9118167124
SUB1, SUB2, DEEP = 9119661511, 9119661508, 9125484367
GLASS3, SAFE1, SAFE2, SAFE3, WOODGLASS = 9114614830, 9118763679, 9118763003, 9118763317, 9113966327
MET1, MET4, MET8, SLEDGE, BEND = 9116546325, 9116546593, 9116546968, 9125672726, 9126148043
ROCK1, ROCK2, WALL, RDEBRIS, QDEBRIS, DEBMOVE = 9125869504, 9125869495, 9120479831, 9118586292, 9114220835, 9114033915
RUMB1, RUMB2, THUN1, THUN2 = 9112775165, 9112775181, 9120016241, 9120016037
WH1, WH4, WHGIANT, WHRISE = 9120718279, 9120716440, 9120727699, 9120733055
WINDHOWL, WINDDES, ALARM, FIREWH, PAPER, WOOD5, SPLINTER = 9113286969, 9114057128, 9113719335, 9114446852, 9117232280, 9120961933, 9120964098


def hit(n, crack_ids, crack_db, sub_db, pan=0.0):
    """the crack and the sub of hit n on its contact frame (scale s -> lower, longer)"""
    h = H[n]; t = h['t']; s = h['s']; rate = 1.0 - 0.035 * (s - 3)
    # the snap: a 6 ms high-passed burst exactly on the contact frame, so the attack is never soft or late
    k = int(0.03 * SR); sn = hp(rng.standard_normal((k, 2)), 2500, 4) * np.exp(-np.arange(k) / (0.004 * SR))[:, None]
    put(A if n < 12 else B, t, sn / np.abs(sn).max(), crack_db + 1, pan, fade=0.005)
    for k, cid in enumerate(crack_ids):
        put(A if n < 12 else B, t, S(cid, 1.0 + 0.04 * k), crack_db - 4 * k, pan, crack=True, dur=1.2 + 0.25 * s, fade=0.5,
            filt=(lambda x: hp(x, 140)), tag=f'H{n} crack' if k == 0 else None)
    put(A if n < 12 else B, t, S(SUB1, rate), sub_db, 0, crack=True, dur=0.8 + 0.12 * s, fade=0.4, filt=(lambda x: lp(x, 160)))


# ----------------------------------------------------------------------------------------------- the beats
# 0.0-1.0 H1: snap crack / short sub / glass burst / tinkle; 1-3 glass settling, a sign creaks and drops
hit(1, [PUNCH, CRACKS[2]], -4, -6, pan=0.2)
put(A, H[1]['t'] + 0.02, S(GLASS3), -4, -0.3, crack=True, dur=2.2, fade=0.6)
put(A, H[1]['t'] + 0.05, S(SAFE2), -7, 0.3, src=0.9, dur=2.6, fade=0.8)
put(A, 1.0, S(SAFE1), -14, -0.2, src=0.3, dur=2.4, fade=0.9, fin=0.2)
put(A, 1.55, S(BEND), -15, 0.4, src=0.2, dur=1.0, fade=0.3)
put(A, 2.45, S(SLEDGE), -17, 0.4, dur=0.9, fade=0.4, filt=lambda x: lp(x, 4000))
# 3.0-6.5 near silence: one car alarm, far off
put(A, 3.4, S(ALARM), -30, -0.6, src=0.15, dur=3.4, fade=1.4, fin=0.3, filt=lambda x: lp(x, 1800))
# 6.5-8.2 two whooshes, rising
put(A, 6.75, S(WH4), -9, -0.4, dur=1.4, fade=0.5)
put(A, 7.55, S(WHRISE), -10, 0.4, dur=1.0, fade=0.3)
# H2 8.2: palm clap crack / sub boom / the glass wave down the street / car alarms waking
hit(2, [CRACKS[0], PUNCH], -3, -4)
for k in range(7):
    put(A, H[2]['t'] + 0.06 + k * 0.16, S([GLASS3, SAFE2, SAFE3][k % 3], 1.0 + 0.05 * (k % 2)), -6 - k * 1.8, (-1) ** k * 0.5,
        src=[0.1, 0.9, 0.5][k % 3], dur=1.4, fade=0.6)
put(A, H[2]['t'] + 0.7, S(ALARM), -24, 0.5, src=0.15, dur=4.0, fade=1.5, filt=lambda x: lp(x, 2600))
# the flurry: ticks; H3 knuckle crack / sub / metal bend / the post's clang
for k, c in enumerate(E['flurry'][:-1]):
    put(A, c, S([PUNCH, RIB][k % 2]), -10, (-1) ** k * 0.25, crack=True, dur=0.4, fade=0.15, tag=f'flurry {k + 1}')
hit(3, [RIB, CRACKS[4]], -4, -6, pan=-0.2)
put(A, H[3]['t'] + 0.03, S(BEND), -8, -0.5, src=0.25, dur=1.4, fade=0.4)
put(A, H[3]['t'] + 0.35, S(SLEDGE), -8, -0.6, dur=1.1, fade=0.4)
# H4 kick crack / sub / brick burst (front wall, then back wall) / bricks rolling
hit(4, [PUNCH, CRACKS[1]], -3, -4, pan=0.2)
put(A, E['wallF'], S(WALL), -6, 0.3, src=0.25, dur=2.2, fade=0.8)
put(A, E['wallB'], S(WALL, 0.9), -10, 0.6, src=1.0, dur=1.8, fade=0.8)
put(A, E['wallF'] + 0.5, S(RDEBRIS), -12, 0.4, src=0.0, dur=2.6, fade=1.0)
# 15.5-18 a low drone swells (the music out)
dr = tone(2.6, 38, 44) * 0.6 + lp(noise(2.6), 120) * 0.5
put(A, 15.3, dr * env(len(dr), 1.9, 0.12), -12, 0)
# H5 HERO 1: air-slice crack / sub drop / metal shear + asphalt crack / car halves sliding, scraping
hit(5, [CRACKS[3], WHGIANT], -2, -2)
put(A, H[5]['t'], S(DEEP, 0.92), -4, 0, crack=True, dur=2.4, fade=0.9)
put(A, H[5]['t'] + 0.03, S(MET1), -6, -0.4, crack=True, dur=2.0, fade=0.8)
put(A, H[5]['t'] + 0.05, S(ROCK1), -4, 0.4, dur=1.2, fade=0.4)
put(A, H[5]['t'] + 0.45, S(MET8, 0.85), -12, 0.3, src=1.3, dur=2.2, fade=1.0)
put(A, H[5]['t'] + 0.6, S(BEND, 0.9), -12, -0.3, src=0.3, dur=1.8, fade=0.6)
# H6: the pull (metal creak rising), crush, fling, the hit
put(A, E['ballPull'], S(BEND, 0.8), -10, 0, src=0.2, dur=0.6 + H[6]['t'] - E['ballPull'], fade=0.2, fin=0.2)
hit(6, [MET4, CRACKS[0]], -3, -3)
put(A, H[6]['t'] + 0.02, S(MET1, 0.85), -5, 0, crack=True, dur=1.6, fade=0.6)
put(A, H[6]['t'] + 0.3, S(BEND, 0.75), -11, 0.2, src=1.6, dur=1.6, fade=0.6)
put(A, E['ballFling'], S(WHGIANT, 0.85), -6, 0, dur=1.6, fade=0.5)
put(A, E['ballHit'], S(MET8), -5, 0.2, crack=True, dur=1.8, fade=0.7, tag='ball hits')
put(A, E['ballHit'] + 0.02, S(WOODGLASS), -9, -0.2, crack=True, dur=1.8, fade=0.7)
# H7: crack / deep sub / glass sheet + steel frame / glass rain, long
hit(7, [CRACKS[1], PUNCH], -2, -2)
put(A, H[7]['t'], S(DEEP), -5, 0, crack=True, dur=2.2, fade=0.8)
put(A, H[7]['t'] + 0.03, S(WOODGLASS), -3, 0.1, crack=True, dur=2.0, fade=0.7)
put(A, H[7]['t'] + 0.05, S(GLASS3, 0.9), -6, -0.4, crack=True, dur=2.2, fade=0.8)
put(A, H[7]['t'] + 0.1, S(MET4), -10, 0.4, crack=True, dur=1.4, fade=0.6)
put(A, H[7]['t'] + 0.5, S(SAFE1), -10, 0, src=0.4, dur=2.6, fade=1.2)
# H8: elbow crack / sub / desks (wood) and the column (concrete) / paper blizzard
hit(8, [RIB, CRACKS[2]], -3, -3)
put(A, E['desks'], S(WOOD5), -6, -0.3, src=0.45, dur=1.2, fade=0.5)
put(A, E['desks'] + 0.15, S(SPLINTER), -11, 0.3, src=0.3, dur=1.6, fade=0.6)
put(A, E['column'], S(WALL, 0.85), -6, 0.2, src=0.35, dur=1.6, fade=0.7, tag='column')
put(A, H[8]['t'] + 0.2, S(PAPER), -12, 0, src=0.3, dur=2.0, fade=0.8, fin=0.2)
# H9: crack / sub / concrete x3 (the slabs) / wind roar
hit(9, [CRACKS[3], RIB], -2, -2)
for k, ts in enumerate(E['slabs']):
    put(A, ts, S([WALL, ROCK1, ROCK2, WALL][k], 0.92 - 0.04 * k), -5 - k, (-1) ** k * 0.3, src=[0.35, 0, 0, 1.1][k], dur=1.2, fade=0.5, tag=f'slab {k + 1}')
put(A, H[9]['t'] + 0.9, S(WINDHOWL), 12, 0, src=10.0, dur=3.0, fade=0.6, fin=0.8, filt=lambda x: hp(x, 120))
# 34.0-35.2 the sky: wind, a bass drop (bed out), a held breath; a sub swell under the silence
put(A, 33.9, S(WINDDES), 16, 0, src=36.0, dur=1.4, fade=0.4, fin=0.3)
sw = tone(1.25, 30, 52) * env(int(1.25 * SR), 1.1, 0.06)
put(A, 33.95, sw, -10, 0)
# H10 HERO 2: crack (in the sky) / the huge sub on the landing / stone + asphalt / dust wall rumble, debris patter
hit(10, [CRACKS[1], CRACKS[3], PUNCH], -1, -3)
L10 = E['land10']
put(A, L10, S(DEEP, 0.85), -1, 0, crack=True, dur=3.0, fade=1.2, tag='H10 landing')
put(A, L10, S(SUB2, 0.8), -3, 0, crack=True, dur=1.6, fade=0.8, filt=lambda x: lp(x, 120))
put(A, L10 + 0.02, S(WALL), -3, -0.2, src=1.2, dur=1.6, fade=0.7)
put(A, L10 + 0.05, S(ROCK2), -5, 0.3, dur=1.2, fade=0.4)
put(A, L10 + 0.15, S(RUMB1), -2, 0, src=2.4, dur=2.4, fade=1.4)
put(A, L10 + 0.4, S(QDEBRIS), -9, 0, src=0.1, dur=1.9, fade=0.8)
# 38-44.5 the lull: dust hiss, Sukuna's breathing, one pebble, his line
put(A, 38.0, S(WINDDES), 8, 0, src=20.0, dur=6.5, fade=1.2, fin=0.8, filt=lambda x: hp(x, 300))
for k in range(3):
    put(A, 38.9 + k * 0.72, breath(0.55, 0.5), -27 - k * 2, -0.2)
put(A, 39.6, S(ROCK1, 1.4), -24, 0.2, src=0.05, dur=0.5, fade=0.2, tag='pebble')
put(A, 39.95, S(ROCK2, 1.6), -30, 0.25, src=0.1, dur=0.35, fade=0.15)
# 44.5-47.4 the charge: two whooshes
put(A, 44.55, S(WH1), -8, -0.3, dur=1.2, fade=0.4)
put(A, 46.45, S(WH4), -8, 0.3, dur=1.3, fade=0.4)
# H11: air-slice crack / sub / stone shear / buildings grinding, collapsing
hit(11, [CRACKS[4], WHGIANT, CRACKS[0]], -1, -2)
put(A, H[11]['t'], S(DEEP, 0.9), -4, 0, crack=True, dur=2.0, fade=0.8)
put(A, H[11]['t'] + 0.05, S(WALL, 0.8), -4, -0.4, src=0.35, dur=1.8, fade=0.7)
put(A, H[11]['t'] + 0.3, S(RUMB2, 1.0), -6, 0.3, src=3.6, dur=2.0, fade=0.6)
# 47.4-50.4 the orb and the flame: a fire whoosh on his fist, the slow push; 49.8-51.0 a thin rising whine only
put(A, 48.0, S(FIREWH, 0.8), -11, 0.3, dur=0.9, fade=0.4)
put(A, 48.6, S(FIREWH, 0.7), -14, 0.3, dur=0.9, fade=0.4)
wh = tone(1.2, 900, 2600) * env(int(1.2 * SR), 1.0, 0.03)
put(B, 49.8, wh, -30, 0)
# H12 HERO 3: crack (layered, longest) on contact; the deepest sub + stone + glass + air pressure on the snap; the long tail
hit(12, [CRACKS[1], CRACKS[3], PUNCH, CRACKS[0]], 0, -2)
SN = E['snap12']
put(B, SN, S(DEEP, 0.75), 0, 0, crack=True, dur=3.6, fade=1.6, tag='H12 snap')
put(B, SN, tone(2.6, 34, 24) * env(int(2.6 * SR), 0.01, 2.0), -6, 0)
put(B, SN + 0.01, S(THUN1), -2, 0, src=0.3, dur=3.0, fade=1.4)
put(B, SN + 0.02, S(WALL, 0.75), -4, -0.3, src=0.3, dur=2.2, fade=1.0)
put(B, SN + 0.04, S(GLASS3, 0.8), -8, 0.4, crack=True, dur=2.0, fade=0.8)
put(B, SN + 0.3, S(RUMB2), -3, 0, src=36.0, dur=4.4, fade=2.2)
# the tinnitus: ~6 kHz for 3 s; the world creeps back under it (debris patter, wind)
TN = SN + 0.25
tn = (tone(3.4, 6050) + 0.25 * tone(3.4, 6120)) * env(int(3.4 * SR), 0.25, 2.4)
put(V, TN, tn, -28, 0, tag='tinnitus')     # (on the voice bus: not low-passed with the world)
put(B, 52.6, S(QDEBRIS), -14, 0.2, src=1.0, dur=3.0, fade=1.2, fin=0.6)
put(B, 53.2, S(WINDDES), 10, 0, src=50.0, dur=4.6, fade=1.6, fin=1.2, filt=lambda x: hp(x, 250))
# 55.5-58 silence, one breath (Gojo); the cheek; 58 his line
put(B, 56.7, breath(0.8, 0.6), -26, -0.1)

# ----------------------------------------------------------------------------------------------- voices (TikTok TTS)
sk = load(f'{CS}/assets/tts/fight001/sukuna_line.wav')
gj = load(f'{CS}/assets/tts/fight001/gojo_line.wav')
put(V, E['lines'][0][0] + 0.02, sk, -1.5, 0.05, fade=0.04, tag='Sukuna line')
put(V, E['lines'][1][0] - 0.05, gj, -1.5, -0.05, fade=0.04, tag='Gojo line')

# ----------------------------------------------------------------------------------------------- the score
mu = load(f'{CS}/assets/music/fight001/score_a.mp3')
off = 1.0 - (H[2]['t'] + 0.12)                      # score second = output second + off (in on H2)
t = np.arange(N) / SR
src = np.clip(((t + off) * SR).astype(int), 0, len(mu) - 1)
M[:] = mu[src]
g = np.zeros(N)


def seg(a, b, fi=0.01, fo=0.3, lvl=1.0):
    ia, ib = int(a * SR), int(b * SR); e = np.ones(ib - ia) * lvl
    ki, ko = int(fi * SR), int(fo * SR)
    if ki: e[:ki] *= np.linspace(0, 1, ki)
    if ko: e[-ko:] *= np.linspace(1, 0, ko)
    g[ia:ib] = np.maximum(g[ia:ib], e)


seg(H[2]['t'] - 0.004, 15.6, 0.004, 0.9)                # in on H2; ducks out under the drone
seg(H[5]['t'] - 0.004, 33.95, 0.004, 0.08)               # back on H5 (the bed fell away 10 frames before it); the bass drop
seg(H[10]['t'] - 0.004, 38.0, 0.004, 1.2)                # back on H10; out for the lull
seg(44.5, 49.8, 0.25, 0.25)                              # the charge to the orb; out for the pre-final silence
# the bass drop into H5: the bed is already out (15.6-18); into H10: out 34-35.2 (above)
# ducking, keyed on each hit: -12 dB / 5 ms / 250 ms; H10, H12 -24 dB / 600 ms
dk = np.ones(N)
for h in E['hits']:
    big = h['n'] in (10, 12); depth, rel = (db(-24), 0.6) if big else (db(-12), 0.25)
    i = int((h['t'] - 0.15) * SR); a = int(0.005 * SR)   # in 150 ms before the contact: no drum lands ahead of the crack
    e = np.concatenate([np.linspace(1, depth, a), np.full(int(0.145 * SR), depth), np.full(int(h['f'] / 60 * SR), depth), np.linspace(depth, 1, int(rel * SR))])
    if i < 0: e = e[-i:]; i = 0
    m = min(len(e), N - i); dk[i:i + m] = np.minimum(dk[i:i + m], e[:m])
for c in E['flurry'][:-1]:
    i = int(c * SR); e = np.concatenate([np.linspace(1, db(-6), int(0.005 * SR)), np.linspace(db(-6), 1, int(0.15 * SR))])
    m = min(len(e), N - i); dk[i:i + m] = np.minimum(dk[i:i + m], e[:m])
M *= (g * dk)[:, None].astype(np.float32) * db(-9)

# ----------------------------------------------------------------------------------------------- the buses
# A: out for the pre-final silence (49.8) for good; B: H12 on, low-passed while the tinnitus rings
ea = np.ones(N); i0, i1 = int(49.55 * SR), int(49.8 * SR); ea[i0:i1] = np.linspace(1, db(-30), i1 - i0); ea[i1:] = db(-30) * np.exp(-np.arange(N - i1) / SR * 3)
A *= ea[:, None].astype(np.float32)
W = A + B
wl = lp(W.astype(np.float64), 700, 2).astype(np.float32)
mix_k = np.zeros(N); a0, a1, a2 = int((TN - 0.05) * SR), int((TN + 0.3) * SR), int((TN + 3.2) * SR)
mix_k[a0:a1] = np.linspace(0, 1, a1 - a0); mix_k[a1:a2] = np.linspace(1, 0, a2 - a1) ** 1.5
W = W * (1 - mix_k)[:, None] + wl * mix_k[:, None]
OUT = W + M + V
pk = np.abs(OUT).max()
OUT = OUT / pk * db(-3)
import soundfile as sf  # noqa: E402
sf.write(f'{D}/mix.wav', OUT, SR, subtype='FLOAT')
json.dump({'cues': LOG, 'contacts': {f"H{h['n']}": h['t'] for h in E['hits']}}, open(f'{D}/mix_log.json', 'w'), indent=1)
print(f'mix.wav {DUR}s, {len(LOG)} logged cues, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
