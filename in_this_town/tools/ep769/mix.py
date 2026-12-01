#!/usr/bin/env python3
"""ep769 (UNH-010 "Your Toaster Moves In With Your Neighbour") and ep770 (UNH-011 "There's a Cow in Your Bath"): the sound
and the mix on the output timeline, from the director's events (build/<ep>/events.json) and the narration (build/<ep>/timeline.json).

Music: one bouncy Lyria 3 Pro bed (crash-sandbox assets/music/your_toaster_moves_in/bed_a.mp3, 124 bpm): ep769 plays it
from 48.0 s (the first section, in full swing), ep770 from 108.135 s (the section after the break, a different part), so
each video has one continuous bed. Ducked 6 dB under the narrator.
Effects: one short effect per picture (none longer than 1.5 s): ProSoundEffects clips from Roblox's licensed library reused
from the sibling caches (build/ep76x/sfx -> build/ep769/sfx) plus synthesised ones (the iron's hiss, the zip, the whistle,
the trombone's notes, the cactus's claps, the sneeze, the snorkel honk). A sting (pop + sparkle) on each "you are now the".
No canned laughter, no meme sounds, no voice but the narrator's.

    python tools/ep769/mix.py [ep769|ep770]   -> build/<ep>/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = sys.argv[1] if len(sys.argv) > 1 else 'ep769'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep769/sfx')
EV = json.load(open(D / 'events.json'))['events']; CUT = EV['cuts']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(int(EP[2:]))
BED = 'D:/Claude/crash-sandbox/assets/music/your_toaster_moves_in/bed_a.mp3'


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}
def S(k, rate=1.0):
    if (k, rate) not in _c:
        _c[(k, rate)] = load(C / f'{k}.wav', rate)
    return _c[(k, rate)]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))
LONGEST = [0.0, '']


def put(bus, t, a, g=0.0, pan=0.0, dur=1.5, fade=0.05, fin=0.0, crack=False, name=''):
    a = st(a); s0 = onset(a) if crack else 0
    seg = a[s0:][:int(dur * SR)].copy() if dur else a[s0:].copy()
    n = len(seg)
    if fin > 0: k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0: k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    if bus is W and n / SR > LONGEST[0]: LONGEST[0], LONGEST[1] = n / SR, name
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i < 0: seg = seg[-i:]; n = len(seg); i = 0
    if i >= N: return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e


def norm(x): return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------------ synthesised pieces
def hiss(d=0.9):
    """the iron's steam: high band noise, a soft swell"""
    x = bp(rng.standard_normal(int(d * SR)), 2500, 9000) * env(int(d * SR), 0.08, 0.35)
    return norm(x)


def zip_(d=1.2):
    """a long zip: fast teeth clicks rising in rate and pitch"""
    n = int(d * SR); x = np.zeros(n); t = 0.0
    while t < d - 0.01:
        k = t / d; i = int(t * SR); m = int(0.006 * SR)
        x[i:i + m] += bp(rng.standard_normal(m), 1800 + 2500 * k, 7000 + 3000 * k) * np.exp(-np.arange(m) / (0.0015 * SR))
        t += 1 / (55 + 90 * k)
    return norm(x * env(n, 0.02, 0.06))


def whistle():
    """a two-note wolf whistle: up, then up-and-down"""
    def glide(f0, f1, d, bend=None):
        n = int(d * SR); tt = np.arange(n) / SR
        f = f0 + (f1 - f0) * (tt / d) ** 0.7 if bend is None else bend(tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.08 * np.sin(2 * ph)) * env(n, 0.02, 0.06) + 0.02 * bp(rng.standard_normal(n), 2000, 6000)
    a = glide(1100, 2300, 0.32); gap = np.zeros(int(0.12 * SR))
    b = glide(0, 0, 0.55, lambda u: 1400 + 1100 * np.sin(np.pi * np.minimum(1, u * 1.4)) - 600 * np.maximum(0, u - 0.7))
    return norm(np.concatenate([a, gap, b]))


def brass(f, d, slide=0.0, vib=5.0):
    """a cartoon trombone note: a buzzy saw through a soft low-pass, a little vibrato, a slide in pitch"""
    n = int(d * SR); tt = np.arange(n) / SR
    fr = f * 2 ** ((slide * tt / d) / 12) * (1 + 0.006 * np.sin(2 * np.pi * vib * tt) * np.minimum(1, tt / 0.25))
    ph = np.cumsum(fr) / SR
    x = sum(((-1) ** (k + 1)) / k * np.sin(2 * np.pi * k * ph) for k in range(1, 14))
    x = lp(x * env(n, 0.04, 0.12), 1800)
    return norm(x)


def wahwah():
    """the sad trombone, short: three falling notes"""
    parts = [brass(233, 0.28), brass(220, 0.28), brass(208, 0.55, slide=-1.2, vib=6)]
    return norm(np.concatenate(parts))


def clap():
    n = int(0.09 * SR); x = bp(rng.standard_normal(n), 900, 5000) * np.exp(-np.arange(n) / (0.012 * SR))
    return norm(x)


def sneeze():
    """'ah... CHOO': a rising breathy vowel-ish noise, then a sharp burst"""
    n1 = int(0.5 * SR); tt = np.arange(n1) / SR
    f = 300 + 500 * tt / 0.5
    ah = (bp(rng.standard_normal(n1), 400, 2400) * 0.5 + 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (tt / 0.5) ** 2 * 0.6
    n2 = int(0.28 * SR); t2 = np.arange(n2) / SR
    ch = bp(rng.standard_normal(n2), 1500, 8000) * np.exp(-t2 / 0.06) * np.minimum(1, t2 / 0.004)
    return norm(np.concatenate([ah, np.zeros(int(0.07 * SR)), ch * 1.6]))


def honk():
    """a snorkel honk: a nasal buzz through a tube"""
    n = int(0.42 * SR); tt = np.arange(n) / SR
    ph = np.cumsum(260 * (1 + 0.04 * np.sin(2 * np.pi * 7 * tt))) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * 0.6 + np.sin(4 * np.pi * ph) * 0.3
    x = bp(x, 400, 2600) * env(n, 0.02, 0.1)
    return norm(x)


def rumble(d=1.4):
    return norm(lp(rng.standard_normal(int(d * SR)), 120, 4) * env(int(d * SR), 0.2, 0.5))


E = EV
# ------------------------------------------------------------------ one effect per picture
if EP == 'ep769':
    put(W, CUT['f0'] + 0.0, S('cart', 1.3), -20, -0.3, dur=1.5, fade=0.3, name='roll')                 # the toaster's wheels on the path
    put(W, E['most1'] + 0.15, hiss(), -16, 0.1, name='hiss')                                             # the iron
    put(W, E['l1'] + 0.95, S('thud', 1.4), -18, 0.3, crack=True, dur=0.5, name='lasagne lands')          # the lasagne lands
    put(W, CUT['ship'], S('wind', 1.0), -26, -0.2, dur=1.5, fin=0.2, fade=0.5, name='sea air')          # the sea under the ship
    put(W, E['l2'] + 0.18, zip_(1.25), -15, 0.1, name='zip')                                             # the zip
    put(W, E['whistle'] - 0.05, whistle(), -15, 0.0, name='whistle')                                     # the whistle
    put(W, E['until1'] + 0.02, S('creak_s', 1.1), -16, -0.2, dur=1.2, fade=0.3, name='hatch')            # the lamp-room hatch
    put(W, E['l3'] + 0.12, brass(233, 1.25, slide=2), -15, 0.0, name='trombone')                        # he plays to the cactus
    put(W, E['standing'] + 0.1, wahwah(), -17, 0.0, name='wahwah')                                      # in a canoe
    for a in (E['claps'] + 0.11, E['claps'] + 0.46):
        put(W, a, clap(), -12, 0.0, name='clap')                                                         # clap-clap
    put(W, E['you4'] - 0.4, S('riser', 1.0), -22, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')      # the pop's anticipation
    put(W, E['you4'] - 0.01, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')                 # "you are now the neighbour"
    put(W, E['you4'] + 0.02, S('sparkle', 1.0), -19, 0.2, dur=1.2, fade=0.5, name='sting')
    for k in range(4):
        put(W, E['l5'] + 0.2 + k * 0.36, S('step', 1.1), -22 - k, 0.0, crack=True, dur=0.25, name='step')   # up the causeway
    put(W, E['post'] + 0.08, S('latch', 1.2), -17, 0.0, crack=True, dur=0.4, name='visor up')           # the visor up
    put(W, E['post'] + 1.08, S('clink', 0.8), -13, 0.0, crack=True, dur=0.6, name='visor clank')        # and shut
    put(W, CUT['home'] + 0.0, S('cart', 1.3), -20, 0.3, dur=1.5, fade=0.3, name='roll home')
    put(W, E['l7'] + 0.74, S('pop', 0.75), -9, 0.0, crack=True, dur=0.45, name='toaster pop')          # the last toaster pop
    put(W, E['l7'] + 0.76, S('ding', 1.25), -20, 0.0, crack=True, dur=0.9, fade=0.5, name='pop ding')
else:
    put(W, 0.1, S('bubbles', 1.0), -21, 0.0, dur=1.4, fin=0.1, fade=0.5, name='bubbles')               # the bubble bath
    put(W, E['ask'] + 0.0, S('crumple', 1.3), -18, 0.2, crack=True, dur=0.5, name='page')               # the page turn
    put(W, E['l1'] + 0.35, S('thud', 1.8), -24, -0.2, crack=True, dur=0.3, name='mic droop')             # the microphone droops
    put(W, E['butter'] + 0.0, S('scrape', 1.4), -20, 0.1, dur=1.0, fade=0.3, name='knife')              # the knife along the trombone
    put(W, E['and2'] + 0.25, S('scrape', 0.6), -15, -0.1, dur=1.4, fade=0.4, name='stone')             # the trombone under the pyramid
    put(W, E['until2'] + 0.0, S('creak', 0.9), -17, 0.2, dur=1.2, fade=0.4, name='door')                # the pyramid's door
    for k in range(3):
        put(W, E['climb'] + 0.25 + k * 0.32, S('step', 1.25), -20 - 2 * k, 0.0, crack=True, dur=0.25, name='rung')   # on the rungs
    put(W, E['swap'] + 0.05, S('swish', 1.2), -18, -0.3, dur=0.6, fade=0.2, name='swap')                # the swap on the cloud
    put(W, E['sneezes'] - 0.82, sneeze(), -12, 0.1, name='sneeze')                                      # the sneeze (its burst on the visor fog)
    put(W, E['you4'] - 0.4, S('riser', 1.0), -22, 0.0, dur=0.42, fin=0.3, fade=0.05, name='riser')
    put(W, E['you4'] - 0.01, S('pop', 0.9), -10, 0.0, crack=True, dur=0.4, name='pop')                 # "you are now the cow"
    put(W, E['you4'] + 0.02, S('sparkle', 1.0), -19, 0.2, dur=1.2, fade=0.5, name='sting')
    put(W, E['out'] + 0.6, S('splash', 1.5), -18, 0.0, crack=True, dur=0.8, fade=0.3, name='pineapple drop')   # the pineapple lands
    put(W, E['l6'] + 0.05, S('swish', 0.55), -13, 0.0, dur=1.45, fade=0.4, name='whoosh')             # the run down the volcano
    put(W, E['l6'] + 0.1, rumble(1.4), -14, 0.0, name='rumble')
    put(W, E['to6'] + 0.0, S('scrape', 1.1), -16, 0.2, dur=1.1, fade=0.4, name='skid')                 # the skid into the aisle
    put(W, E['object'] - 0.02, honk(), -13, 0.0, name='honk')                                            # the snorkel honk
    put(W, E['object'] + 0.75, S('clink', 1.3), -18, 0.25, crack=True, dur=0.5, name='ring')            # the ring drops
    put(W, E['towel'] - 0.2, S('swish', 1.6), -22, -0.2, dur=0.4, fade=0.15, name='towel')              # the towel handed over
    put(W, E['dry'] - 0.2, S('sparkle', 1.1), -18, 0.1, dur=1.2, fade=0.5, name='dry sparkle')          # dry
    put(W, CUT['beach'], S('wind', 0.8), -27, 0.0, dur=1.5, fin=0.3, fade=0.6, name='surf')             # the beach
    put(W, DUR - 0.75, S('ding', 1.5), -23, 0.1, crack=True, dur=0.7, fade=0.4, name='glint')           # the sunglasses' glint

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# ------------------------------------------------------------------ music: one continuous section of the bed per video
bed = load(BED)
B0 = 48.0 if EP == 'ep769' else 108.135
assert B0 + DUR < 106.2 or B0 > 107.5, 'the bed section crosses the break'
mus = bed[int(B0 * SR):int(B0 * SR) + N]
M[:len(mus)] += mus
k = int(0.5 * SR); M[N - k:] *= np.linspace(1, 0, k)[:, None]
k = int(0.02 * SR); M[:k] *= np.linspace(0, 1, k)[:, None]
M /= (np.abs(M).max() + 1e-9)
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-6)))[:, None]
M *= db(-14)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
r = [20 * np.log10(np.sqrt(np.mean(M[i:i + SR // 4] ** 2)) + 1e-12) for i in range(0, N - SR // 4, SR // 4)]
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; music quarter-second RMS min {min(r):.1f} dB (mean {np.mean(r):.1f}); '
      f'longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
