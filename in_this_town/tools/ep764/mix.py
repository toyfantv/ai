#!/usr/bin/env python3
"""ep764 (UNH-005 "The Terms and Conditions of Snooze"): the sound design and the mix on the output timeline, from the
director's events (build/ep764/events.json) and the narration (build/ep764/voice).

World sound: ProSoundEffects from Roblox's licensed library (crash-sandbox assets/sfx/fight001 where we have them, the rest
fetched by id with crash-sandbox's rbx_fetch into build/ep764/sfx, reusing ep763 / ep765's caches), plus synthesised pieces:
the twin-bell alarm (small, giant, the morning one), the ear-ringing, the paper (unrolling, rustling, the page rip), the pen,
the ratchet of the hammer drawing back, the Wednesday glitch, and the villagers' wordless blips. No meme sounds, no canned
laughter, no voices but the narrator's.

Music: a procedural music box (an original four-bar lullaby in 3/4), the same four bars a notch faster (and a hair higher,
like a wound-up box) with each snooze; it plays under the sea; cut dead before the ring; back, drowsy, for the sentence;
cut by the glitch; then brighter for the picnic, until the loop.

    python tools/ep764/mix.py      -> build/ep764/mix.wav (48 kHz stereo float, before loudness)
"""
import json
import pathlib
import shutil
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
CS = 'D:/Claude/crash-sandbox'
FIGHT = f'{CS}/assets/sfx/fight001'
D = pathlib.Path('build/ep764'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
E = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(764)

IDS = {   # SoundPack.lua names in the comments
    'click': 9120089181,       # punch_click: a crisp click (the snooze button)
    'latch': 9119197255,       # latch: the window catch
    'scrape': 9126137645,      # scrape: a wooden thing dragged (the sash, the bed on the ramp)
    'creak': 9120839364,       # door_creak (long): the wall swinging open
    'creak_s': 9120839174,     # door_creak_short: the rope, the bed
    'floor': 9114493567,       # floor_creak
    'slam': 9114129572,        # door_slam: the wall landing as a ramp
    'splash': 9120585252,      # splash
    'harbor': 9112791278,      # harbor ambience: water, gulls
    'lap': 9120572331,         # sea_lap: waves on a hull
    'bell': 9113584861,        # hand_bell: the ship's bell
    'clothes': 106447205440153,  # clothes rustle: feathers, the duvet pull
    'birds': 9112831284,       # morning birds
    'pop': 9113263649,         # pop: the owl's eyes snapping wide
    'thud': 9113480915,        # body fall: the giant clock landing
    'tick': 98448773080489,    # clock_tick: the face flipping
    'cushion': 9120396833,     # cushion flop: the pillow-lawyer
    'crumple': 9117206340,     # paper crush: the page folded into the sack
}
SAME = {'click': 'build/ep763/sfx', 'scrape': 'build/ep763/sfx', 'slam': 'build/ep763/sfx',   # the same ids in siblings' caches
        'birds': 'build/ep765/sfx', 'clothes': 'build/ep765/sfx', 'pop': 'build/ep765/sfx', 'thud': 'build/ep765/sfx'}


def fetch():
    need = []
    for k in IDS:
        if (C / f'{k}.wav').exists():
            continue
        src = pathlib.Path(SAME.get(k, '-')) / f'{k}.bin'
        if src.exists() and not (C / f'{k}.bin').exists():
            shutil.copy(src, C / f'{k}.bin')
        need.append(k)
    if need:
        sys.path.insert(0, f'{CS}/tools/blender')
        import rbx_fetch  # noqa: E402
        key = rbx_fetch.api_key()
        for k in need:
            b = C / f'{k}.bin'
            try:
                if not b.exists():
                    b.write_bytes(rbx_fetch.download(IDS[k], key))
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(b), '-ar', str(SR), '-ac', '2', str(C / f'{k}.wav')], check=True)
            except Exception as e:  # a missing clip is left out (the synthesised layers carry the moment)
                print('no', k, type(e).__name__)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(k, rate=1.0):
    if (k, rate) not in _c:
        p = pathlib.Path(f'{FIGHT}/{k}.ogg') if isinstance(k, int) else C / f'{k}.wav'
        _c[(k, rate)] = load(p, rate) if p.exists() else None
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


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False):
    if a is None:
        return
    a = st(a)
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.copy()
    if filt is not None:
        seg = filt(seg)
    n = len(seg)
    if n == 0:
        return
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i < 0:
        seg = seg[-i:]; n = len(seg); i = 0
    if i >= N:
        return
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def smooth_noise(n, rate):
    """slow random amplitude (0..1), `rate` changes a second"""
    k = max(2, int(n / SR * rate) + 2)
    pts = rng.random(k)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), pts)


# ------------------------------------------------------------------------------------------- synthesised pieces
def bell_hit(f, n, dec=0.22, bright=1.0):
    tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * tt) * np.exp(-tt / dec) + 0.55 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / (dec * 0.6))
         + 0.35 * bright * np.sin(2 * np.pi * f * 5.40 * tt) * np.exp(-tt / (dec * 0.35)) + 0.2 * bright * np.sin(2 * np.pi * f * 8.93 * tt) * np.exp(-tt / (dec * 0.2)))
    return x


def alarm(d, f1=2350.0, f2=2620.0, rate=17.0, dec=0.2, bright=1.0):
    """a twin-bell alarm: the hammer flicking between two bells `rate` times a second"""
    n = int(d * SR); L = np.zeros(n + SR); R = np.zeros(n + SR)
    k = 0; t = 0.0
    while t < d:
        i = int(t * SR); hit = bell_hit(f1 if k % 2 == 0 else f2, int(min(1.0, dec * 5) * SR), dec, bright) * (0.85 + 0.15 * ((k * 7919) % 13) / 13)
        (L if k % 2 == 0 else R)[i:i + len(hit)] += hit; (R if k % 2 == 0 else L)[i:i + len(hit)] += hit * 0.55
        k += 1; t += 1.0 / rate
    x = np.stack([L, R], 1)[:n + int(dec * 4 * SR)]
    return x / (np.abs(x).max() + 1e-9)


def tinnitus(d):
    tt = np.arange(int(d * SR)) / SR
    x = (np.sin(2 * np.pi * 5600 * tt) + 0.4 * np.sin(2 * np.pi * 5643 * tt)) * np.exp(-tt / (d * 0.45)) * np.minimum(1, tt / 0.03)
    return st(x / np.abs(x).max())


def paper(d, lo=900, hi=6500, rate=9):
    """paper moving: band noise with a fluttering, uneven amplitude"""
    x = noise(d, lo, hi)
    a = smooth_noise(len(x), rate) ** 1.6
    return x * a[:, None] * env(len(x), 0.08, 0.2)


def rip(d=0.32):
    """a page tearing: dense crackle, rising"""
    n = int(d * SR); x = np.zeros(n)
    t = 0
    while t < n:
        w = int(SR * (0.004 + 0.006 * rng.random())); x[t:t + w] += rng.standard_normal(min(w, n - t)) * (0.4 + rng.random())
        t += int(SR * (0.003 + 0.006 * rng.random()))
    x = bp(x, 1200, 7500) * np.linspace(0.6, 1.0, n) * np.hanning(n * 2)[n:] ** 0.3
    return st(x / np.abs(x).max())


def scribble(d, strokes=5):
    """a felt pen on a clipboard: short strokes, each a scratchy noise with a 15-20 Hz grain"""
    n = int(d * SR); x = np.zeros(n); seg = n // strokes
    for s in range(strokes):
        m = int(seg * (0.6 + 0.3 * rng.random())); tt = np.arange(m) / SR
        g = bp(rng.standard_normal(m), 2200, 7000) * (0.6 + 0.4 * np.sin(2 * np.pi * (15 + 5 * rng.random()) * tt) ** 2) * np.hanning(m)
        x[s * seg:s * seg + m] += g
    return st(x / np.abs(x).max())


def ratchet(d, n_clicks=9):
    """the hammer drawing back: clicks closing up"""
    x = np.zeros(int(d * SR) + 2000)
    for k in range(n_clicks):
        t = d * (1 - (1 - k / n_clicks) ** 1.6); i = int(t * SR); m = 900; tt = np.arange(m) / SR
        c = (np.sin(2 * np.pi * 3100 * tt) * 0.6 + rng.standard_normal(m) * 0.5) * np.exp(-tt / 0.004)
        x[i:i + m] += c
    return st(hp(x, 1200))


def glitch(d=0.32):
    """a digital tear: bit-crushed noise and square bursts"""
    n = int(d * SR); tt = np.arange(n) / SR
    sq = np.sign(np.sin(2 * np.pi * (180 + 900 * (tt > d * 0.4)) * tt)) * 0.5
    nz = rng.standard_normal(n)
    x = np.round((sq + nz * 0.6) * 4) / 4
    x *= (np.sin(2 * np.pi * 23 * tt) > -0.3)
    x = hp(x, 300) * env(n, 0.002, 0.05)[:, 0]
    return st(x / np.abs(x).max())


def blips(f0, syll, seed, spread=0.25, dur=(0.06, 0.10), gap=0.035, shape=0.5):
    """wordless villager babble: little pitched syllables with a formant, a glide on each"""
    r = np.random.default_rng(seed); out = []
    for k in range(syll):
        d = r.uniform(*dur); m = int(d * SR); tt = np.arange(m) / SR
        f = f0 * (1 + spread * (r.random() - 0.4)) * (1 + 0.18 * (r.random() - 0.5) * tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        tri = 2 / np.pi * np.arcsin(np.sin(ph))
        y = (shape * tri + (1 - shape) * np.sin(ph)) * np.sin(np.pi * tt / d) ** 0.6
        out.append(y); out.append(np.zeros(int(gap * r.uniform(0.6, 1.4) * SR)))
    x = np.concatenate(out)
    x = bp(x, 180, 4200) + 0.25 * x
    return st(x / np.abs(x).max())


# villager voices (base pitch, timbre)
VO = {'boar': (210, 0.7), 'eagle': (330, 0.55), 'ostrich': (430, 0.45), 'owl': (260, 0.3), 'raccoon': (520, 0.6)}


def babble(who, syll, seed, **k):
    f, sh = VO[who]
    return blips(f, syll, seed, shape=sh, **k)


# ------------------------------------------------------------------------------------------- the music box
# an original four-bar lullaby in 3/4: eighths, an arpeggio melody with a bass note on each bar's downbeat
BARS = [
    ([76, 79, 84, 79, 76, 79], 48),
    ([74, 79, 83, 79, 74, 79], 47),
    ([72, 76, 81, 76, 72, 76], 45),
    ([69, 72, 77, 76, 74, 67], 43),
]
BARS2 = [   # the second pass of the phrase resolves home
    ([76, 79, 84, 79, 76, 79], 48),
    ([74, 79, 83, 79, 74, 79], 47),
    ([72, 76, 81, 79, 77, 76], 41),
    ([74, 77, 79, 74, 71, 72], 43),
]
PHRASE = BARS + BARS2


def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)


def tine(f, vel=1.0, dec=1.5):
    n = int(dec * 2.2 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * tt) * np.exp(-tt / dec) + 0.28 * np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt / (dec * 0.5))
         + 0.16 * np.sin(2 * np.pi * f * 5.43 * tt) * np.exp(-tt / (dec * 0.12)) + 0.06 * np.sin(2 * np.pi * f * 8.2 * tt) * np.exp(-tt / (dec * 0.06)))
    x[:int(0.003 * SR)] += rng.standard_normal(int(0.003 * SR)) * 0.08
    return x * vel


def music_box(t0, t1, factor, pitch, gain=0.0, eighth=0.25, bright=False):
    """the phrase from its start at t0, until t1; factor(t) the tempo, pitch(t) the transposition ratio"""
    t = t0; k = 0
    while t < t1:
        bar, beat = divmod(k, 6)
        notes, bass = PHRASE[bar % len(PHRASE)]
        p = pitch(t); f = mtof(notes[beat]) * p
        if bright:
            f *= 2 ** (0 / 12)
        v = 0.55 + (0.25 if beat == 0 else 0.1 if beat == 3 else 0)
        pan = -0.35 + 0.7 * ((notes[beat] - 64) / 24)
        put(M, t, st(tine(f, v)), gain, pan, fade=0.02)
        if beat == 0:
            put(M, t, st(tine(mtof(bass) * p, 0.5, 2.2)), gain - 2, -0.1, fade=0.02)
        if beat == 3 and bar % 2 == 1:
            put(M, t, st(tine(mtof(bass + 7) * p, 0.3, 1.6)), gain - 4, 0.1, fade=0.02)
        t += eighth / factor(t); k += 1


def cut(bus, t, fade=0.02):
    i = int(t * SR); k = int(fade * SR)
    if i >= N:
        return
    bus[i:i + k] *= np.linspace(1, 0, min(k, N - i))[:, None]
    bus[i + k:] = 0


# ------------------------------------------------------------------------------------------- the world
fetch()
SL = [x for x in E['slap'] if x >= 0]
cuts = E.get('cuts', {})
water = E.get('water', E['launch'] + 1.6)
ring = E['ring']

# room tone, birds at dawn (in the room scenes)
put(W, 0.0, paper(DUR, 150, 700, 0.4) * 0.25, -38)
put(W, 0.0, S('birds'), -30, 0.2, dur=E['launch'], fade=1.0, fin=0.3)

# 0.0: the click, the contract unrolling over the duvet and out of the door
put(W, 0.02, S('click'), -12, -0.2, crack=True)
put(W, 0.05, paper(3.9, 900, 6500, 11), -19, 0.1, fade=0.6)
put(W, 0.3, S(9117232280), -24, 0.2, dur=1.6, fade=0.6)
put(W, E['nobody'] - 0.1, paper(1.3, 1200, 6000, 8), -27, -0.5, fade=0.5)

# every snooze: the alarm rings a moment, the hand slaps the button, the face flips
for k, a in enumerate(SL):
    put(W, a - 0.55, alarm(0.55), -16, -0.15, fade=0.02, fin=0.02)
    put(W, a, S('click'), -9, -0.15, crack=True)
    put(W, a, S('thud'), -20, -0.15, crack=True, dur=0.25, fade=0.1, filt=lambda x: lp(x, 600))
    put(W, a + 0.05, S('tick'), -16, -0.1, crack=True, dur=0.4, fade=0.1)

# snooze one: the window slides up, the boar climbs in (blips), tears the page (rip), folds it, nods (a blip), climbs out
s1 = E['s1']
put(W, s1 + 0.92, S('latch'), -17, 0.4, crack=True)
put(W, s1 + 0.95, S('scrape', 1.6), -21, 0.4, dur=0.6, fade=0.2, filt=lambda x: hp(x, 500))
put(W, s1 + 1.7, babble('boar', 3, 1), -17, 0.35)
put(W, s1 + 2.3, S('clothes'), -22, 0.35, dur=0.6, fade=0.2)
b = E['boar']
put(W, b + 0.05, rip(0.32), -12, 0.25)
put(W, b + 0.4, S('crumple'), -18, 0.25, dur=0.6, fade=0.2)
put(W, b + 0.95, babble('boar', 2, 2), -16, 0.3)
put(W, b + 2.55, S('scrape', 1.6), -22, 0.4, dur=0.45, fade=0.15, filt=lambda x: hp(x, 500))
put(W, b + 2.95, S('latch'), -19, 0.4, crack=True)

# snooze two: the eagle (a ruffle of feathers, a curious blip), the pen
put(W, E['s2'] + 0.95, S('clothes'), -19, 0.2, dur=0.7, fade=0.3)
put(W, E['eagle'] + 0.3, babble('eagle', 2, 3), -19, 0.2)
put(W, E['l5'] + 0.45, scribble(1.15, 5), -15, 0.1)
put(W, E['bad'], S(9125484367), -15, 0, crack=True, dur=1.0, fade=0.5, filt=lambda x: lp(x, 220))   # the drop to grey
# the terms rewrite themselves: rustling, longer and louder down the hall
put(W, E['these'] + 0.15, paper(2.6, 1000, 7000, 16), -16, -0.3, fade=0.7, fin=0.2)
put(W, E['these'] + 0.6, S(9117232280), -21, -0.4, dur=1.6, fade=0.6)

# snooze three: the floor ripples, the bed lurches (creaks); the crew (a proud blip)
put(W, E['s3'] + 0.9, S('floor'), -14, 0.0, crack=True, dur=1.6, fade=0.5)
put(W, E['bed'] - 0.1, S('creak_s', 0.8), -16, 0.1, crack=True, fade=0.3)
put(W, E['boat'] + 0.1, S(9112775165, 1.3), -24, 0, dur=1.6, fade=0.8, filt=lambda x: lp(x, 300))
put(W, E['crew'] - 0.25, babble('eagle', 3, 4), -17, 0.2)

# the launch (silent): the wall swings out and lands as a ramp, a water vortex churns, the bed slides, a splash; gulls, waves
L0 = E['launch']
put(W, L0 - 0.05, S('creak', 1.2), -13, 0.3, crack=True, dur=0.7, fade=0.2)
put(W, L0 + 0.5, S('slam', 0.8), -9, 0.3, crack=True, fade=0.4)
put(W, L0 + 0.15, S(9120733055), -15, 0, dur=0.9, fade=0.3, fin=0.1)
put(W, L0 + 0.2, noise(1.8, 120, 900) * env(int(1.8 * SR), 0.4, 0.8), -18, 0)
put(W, L0 + 0.6, S('scrape', 0.9), -15, 0.2, dur=max(0.3, water - L0 - 0.6), fade=0.15)
put(W, water - 0.02, S('splash'), -6, 0.1, crack=True, fade=0.6)
put(W, water, S(9120718279), -18, 0.1, dur=0.6, fade=0.3)
SEA0, SEA1 = water - 0.3, E['s5'] + 0.75
put(W, SEA0, S('harbor'), -18, 0, dur=SEA1 - SEA0 + 0.3, fade=0.8, fin=0.6)
put(W, SEA0, S('lap'), -20, 0.2, dur=SEA1 - SEA0 + 0.3, fade=0.8, fin=0.4)
# snooze four: the clock grows (a rising whoosh, a groan of size), lands (thud), the hat; a ship's bell
put(W, E['alarm'] - 0.15, S(9120733055, 0.7), -16, 0, dur=1.0, fade=0.3, fin=0.1)
put(W, E['alarm'] + 0.4, S('thud', 0.7), -12, 0, crack=True, fade=0.3)
put(W, E['captain'] - 0.05, S('bell'), -11, 0.2, crack=True, dur=1.6, fade=0.9)
put(W, E['captain'] + 0.42, S('bell'), -13, 0.2, crack=True, dur=2.2, fade=1.4)
# the anchor: the rope creaks as he swings
put(W, E['anchor'] - 0.6, S('creak_s', 1.3), -21, 0.3, crack=True, fade=0.3)
put(W, E['l11'] + 0.4, S('creak_s', 1.1), -23, 0.3, crack=True, fade=0.3)
put(W, E['l11'] + 0.2, S('lap', 1.1), -17, 0, src=1.0, dur=1.8, fade=0.6, fin=0.2)   # a wave under his loafers

# snooze five: the bed-boat runs up the sand; a gavel
put(W, E['s5'] + 0.8, S('scrape', 0.7), -15, 0, dur=1.2, fade=0.5, filt=lambda x: lp(x, 2500))
put(W, E['s5'] + 0.8, S('lap'), -26, 0, dur=DUR, fade=1.0, fin=0.5)       # the beach's waves under the court
put(W, E['s5'] + 0.8, S('birds'), -33, 0.4, dur=E['wake'] - E['s5'] - 0.9, fade=0.5, fin=0.5)
for k, dt in enumerate((0.0, 0.22)):
    put(W, E['court'] + 0.15 + dt, S(9120961933), -12 - 3 * k, 0.1, crack=True, dur=0.45, fade=0.2)
# the jury (heads tilting together: one shared warble), the pillow, the owl's eyes snapping wide
put(W, E['ostriches'] - 0.15, babble('ostrich', 3, 5, spread=0.05), -18, 0.3)
put(W, E['ostriches'] - 0.15, babble('ostrich', 3, 5, spread=0.05), -21, -0.2)
put(W, E['pillow'] + 0.05, S('cushion'), -18, -0.1, crack=True, dur=0.6, fade=0.2)
put(W, E['wide'] - 0.12, S('pop'), -17, 0, crack=True)
put(W, E['reading'] + 0.4, babble('owl', 2, 6), -20, 0)   # an innocent little hoot after "Just reading."
# the clock shuffles into the witness box: five hops, a little jingle each
for k in range(5):
    tk = E['l16'] + 0.1 + (k + 0.5) * 1.4 / 5
    put(W, tk, S(9116546325), -24, -0.3, crack=True, dur=0.25, fade=0.12, filt=lambda x: lp(x, 2500))
    put(W, tk, alarm(0.06, 1900, 2150, 40, 0.05, 0.6), -26, -0.3, fade=0.02)

# THE RING: ratchet as the hammer draws back; a held half second of nothing; the loudest alarm ever recorded, a blast, then
# everything muffled under a thin ear-ringing tone
put(W, E['l16e'] + 0.1, ratchet(0.65, 9), -14, -0.1)
put(W, ring - 0.5, S(9120733055), -26, 0, dur=0.45, fade=0.1, fin=0.3, filt=lambda x: lp(x, 800))   # air sucked in (very low)
BIG = alarm(1.05, 620, 700, 15, 0.35, 1.4)
put(W, ring, BIG, -1, 0, fade=0.06)
put(W, ring, alarm(1.05, 1240, 1400, 15, 0.2), -6, 0, fade=0.06)
put(W, ring, S(9125484367), -4, 0, crack=True, dur=2.4, fade=1.0)
put(W, ring, S(9119661511), -6, 0, crack=True, dur=1.8, fade=0.9)
put(W, ring + 0.02, S(9120727699), -10, 0, dur=1.2, fade=0.5)
put(W, ring + 0.2, S(9118586292), -16, 0.2, dur=2.2, fade=1.0)                       # sand falling back
put(W, ring + 1.2, S(9125869495, 0.8), -24, -0.3, dur=0.5, fade=0.2)               # the Moai's brows: stone on stone
TIN = 3.0
# muffle the world after the ring (all but the tinnitus), recovering over TIN s
i0, i1 = int((ring + 1.05) * SR), int((ring + 1.05 + TIN) * SR)
if i1 < N:
    seg = W[i0:i1].copy(); mu = lp(seg, 700, 2); k = np.linspace(1, 0, i1 - i0)[:, None] ** 0.7
    W[i0:i1] = mu * k + seg * (1 - k)
put(W, ring + 1.0, tinnitus(TIN + 0.4), -24, 0)

# the verdict: the gavel bang; the twins and the jury nod as one
put(W, E['gavel'] - 0.02, S(9120961933), -6, 0.05, crack=True, dur=0.6, fade=0.3)
put(W, E['gavel'] - 0.02, S('thud'), -16, 0.05, crack=True, dur=0.3, fade=0.1)
put(W, E['l17'] + 1.3, babble('raccoon', 2, 7, spread=0.04), -21, 0.35)
put(W, E['sleeping2'] + 0.15, babble('ostrich', 2, 8, spread=0.04), -20, 0.3)
# the silent beat: the invisible duvet pulled to his chin
put(W, E['l17e'] + 0.1, S('clothes'), -15, 0, dur=0.8, fade=0.3)

# Wednesday: the RGB glitch, the bedroom, the clock ringing at 7:00 (it stops after "Wednesday"); the calendar
wk = E['wake']; stop = E.get('stop', E['wed'] + 0.6)
put(W, wk - 0.03, glitch(0.3), -11, 0)
put(W, wk, alarm(stop - wk + 0.02), -12, -0.2, fade=0.015)
put(W, stop, S('click'), -13, -0.2, crack=True)
put(W, wk, S('birds'), -27, 0.3, dur=DUR - wk, fade=0.3, fin=0.4)
put(W, E['wed'] - 0.1, S(9117232280), -23, 0.2, dur=0.6, fade=0.2)
# the picnic seen through the window: distant party blips, a cheer of blips, waves
pic = cuts.get('picnic', E['wed'] + 0.95)
far = lambda x: lp(x, 2600)   # noqa: E731
for k, (who, at, sy) in enumerate([('boar', 0.0, 3), ('ostrich', 0.25, 3), ('eagle', 0.55, 2), ('owl', 0.8, 2), ('ostrich', 1.1, 4), ('boar', 1.35, 2)]):
    put(W, pic - 0.2 + at, babble(who, sy, 20 + k), -24, -0.4 + 0.16 * k, filt=far)
# under the creep: the alarm rings again; frame 0's click closes the loop
put(W, E.get('reRing', DUR - 0.6), alarm(0.62), -16, -0.15, fade=0.01, fin=0.02)

# ------------------------------------------------------------------------------------------- narration (dry, forward)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music
SN = [0.0] + SL
def nsnz(t): return sum(1 for a in SL if t >= a)                     # snoozes so far
music_box(0.0, ring - 0.55, lambda t: 1 + 0.085 * nsnz(t), lambda t: 1 + 0.028 * nsnz(t))
cut(M, ring - 0.55, 0.012)                                             # cut dead before the ring
music_box(E['gavel'] + 0.35, wk - 0.04, lambda t: 0.86, lambda t: 0.985, gain=-1)   # drowsy, for the sentence
cut(M, wk - 0.03, 0.01)                                                # the glitch cuts it
music_box(stop + 0.15, DUR, lambda t: 1.0, lambda t: 1.0, gain=0, bright=True)       # Wednesday: the picnic, to the loop
k = int(0.12 * SR); M[N - k:] *= np.linspace(1, 0, k)[:, None]
M /= (np.abs(M).max() + 1e-9)
# under the narrator: -6 dB while he speaks (60 ms attack, 300 ms release)
vv = np.abs(V).max(axis=1)
k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
M *= (1 - g * (1 - db(-6)))[:, None]
M *= db(-15)

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
