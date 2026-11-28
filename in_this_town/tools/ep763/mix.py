#!/usr/bin/env python3
"""ep763 (UNH-004 "Load the Dishwasher in Five Easy Steps"): the sound design and the mix on the output timeline, from the
director's events (build/ep763/events.json) and the narration (build/ep763/voice).

World sound: ProSoundEffects from Roblox's licensed library (fetched by id with crash-sandbox's rbx_fetch, cached in
build/ep763/sfx; the ep741 cache is reused for the clips it already has) and synthesised pieces (the villagers' wordless
blips, beeps, the end-of-cycle chime, the rinse's water roar, hums, steps, hoof clops, a glint shimmer). No meme sounds, no
canned laughter, no voices but the narrator's. Music: a Lyria clip (crash-sandbox assets/music/load_the_dishwasher/bed_a.mp3,
marimba + pizzicato), ducked under the narrator; it skips a beat on "no step three", drops out for the monochrome fork, cuts
to silence for the held breath before the wash, and is gone for Mum's walk-in (only her steps, the click and the ding).

    python tools/ep763/mix.py      -> build/ep763/mix.wav (48 kHz stereo float, before loudness)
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
D = pathlib.Path('build/ep763'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
E = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(763)

IDS = {
    'slam': 9114129572,      # door slam (wood, big)
    'click': 9120089181,     # ticket punch: a crisp metal click
    'click2': 9120089728,
    'crickets': 9112764546,  # crickets at night
    'room': 9114828616,      # a quiet building's air tone
    'scrape': 9126137645,    # Toy Wood Wagon Dragging (gritty scrape)
    'step': 139932856876296, # one step on a wooden floor
}
REUSE = ['cart', 'clink', 'creak', 'swish', 'throw', 'boomd', 'boom', 'pour', 'riser', 'fridge', 'grab']


def fetch():
    for k in REUSE:
        src = pathlib.Path('build/ep741/sfx') / f'{k}.wav'
        if not (C / f'{k}.wav').exists() and src.exists():
            shutil.copy(src, C / f'{k}.wav')
    need = [k for k in IDS if not (C / f'{k}.wav').exists()]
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
            except Exception as e:  # a missing clip is replaced by a synthesised stand-in below
                print('no', k, type(e).__name__)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}


def S(k, rate=1.0):
    if (k, rate) not in _c:
        p = C / f'{k}.wav'
        _c[(k, rate)] = load(p, rate) if p.exists() else None
    return _c[(k, rate)]


def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a, axis=0)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a, axis=0)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def db(x): return 10 ** (x / 20)


def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1)
    return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, src=0.0, dur=None, fade=0.05, fin=0.0, filt=None, crack=False, norm=False):
    if a is None:
        return
    s0 = onset(a) if crack else int(src * SR)
    seg = a[s0:]
    if dur is not None:
        seg = seg[:int(dur * SR)]
    seg = seg.copy()
    if filt is not None:
        seg = filt(seg)
    if norm:
        seg /= (np.abs(seg).max() + 1e-9)
    n = len(seg)
    if n == 0:
        return
    if fin > 0:
        k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0:
        k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    L, R = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i >= N or i + n <= 0:
        return
    if i < 0:
        seg = seg[-i:]; n = len(seg); i = 0
    m = min(n, N - i)
    bus[i:i + m, 0] += seg[:m, 0] * db(g) * L
    bus[i:i + m, 1] += seg[:m, 1] * db(g) * R


def env(n, a, r):
    e = np.ones(n); ka, kr = min(n, max(1, int(a * SR))), min(n, max(1, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr)
    return e[:, None]


def st(x): return np.stack([x, x], 1)
def tt(d): return np.arange(int(d * SR)) / SR


def noise(d, lo=None, hi=None):
    x = rng.standard_normal((int(d * SR), 2))
    if lo:
        x = bp(x, lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def loop(a, d):
    if a is None:
        return None
    n = int(d * SR); reps = int(np.ceil(n / len(a))) + 1
    return np.concatenate([a] * reps)[:n]


# ------------------------------------------------------------------------------------------- synthesised pieces
def blip(f0, d=0.075, bright=1.0):
    """one villager syllable: a short vowel-ish tone (a square-ish wave through two formant bands), pitch bent a little"""
    t = tt(d); f = f0 * (1 + 0.06 * np.sin(np.pi * t / d))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(2.2 * np.sin(ph)) + 0.25 * np.sin(2 * ph)
    x = bp(x, 400, 2600 * bright) * 1.0 + bp(x, 900, 1600) * 0.6
    x *= np.hanning(len(t)) ** 0.6
    return st(x / (np.abs(x).max() + 1e-9))


def babble(t0, t1, base, seed, bus=None, g=-17, pan=0.0):
    """wordless villager babble: syllables at a talking pace between t0 and t1 (pure: a fixed seed)"""
    r = np.random.default_rng(seed); t = t0
    while t < t1 - 0.06:
        d = r.uniform(0.055, 0.1); f = base * 2 ** (r.uniform(-4, 5) / 12)
        put(bus if bus is not None else W, t, blip(f, d), g + r.uniform(-2, 1), pan, fade=0.01)
        t += d + r.uniform(0.015, 0.06)


def beep(f=2100, d=0.11):
    t = tt(d); x = np.sin(2 * np.pi * f * t) * env(len(t), 0.004, 0.02)[:, 0]
    return st(x)


def chime():
    """the end-of-cycle chime: three soft descending sine-bell tones"""
    out = np.zeros((int(1.9 * SR), 2))
    for k, f in enumerate((1568, 1319, 1047)):
        t = tt(1.3); x = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.08)) * np.exp(-t / 0.45)
        x *= env(len(t), 0.006, 0.2)[:, 0]
        i = int(k * 0.28 * SR); out[i:i + len(t)] += st(x)[:len(out) - i]
    return out / np.abs(out).max()


def ting(f=2900, d=2.2):
    """a small bell far away (the moon): inharmonic partials, slow decay"""
    t = tt(d); x = np.zeros_like(t)
    for r, a, k in ((1.0, 1.0, 1.4), (2.32, 0.45, 2.2), (4.25, 0.2, 3.4), (5.4, 0.12, 4.0)):
        x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k)
    x *= env(len(t), 0.002, 0.4)[:, 0]
    return st(x / np.abs(x).max())


def shimmer(d=1.2):
    """a glint shimmer (clean things sparkling): a cluster of high sine pings"""
    out = np.zeros((int(d * SR), 2)); r = np.random.default_rng(31)
    for k in range(14):
        f = r.uniform(3200, 7200); t = tt(0.35); x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.07)
        i = int(r.uniform(0, d - 0.36) * SR); p = r.uniform(-0.7, 0.7)
        out[i:i + len(t), 0] += x * (1 - p) * 0.5; out[i:i + len(t), 1] += x * (1 + p) * 0.5
    return out / np.abs(out).max()


def hum(d, f=55, rise=0.0):
    """the dishwasher's motor: a low hum with harmonics, rising in pitch and level"""
    t = tt(d); fr = f * (1 + rise * (t / d) ** 2)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph) + 0.15 * np.sign(np.sin(ph))
    x *= (0.4 + 0.6 * (t / d))
    return st(x / np.abs(x).max()) * env(len(t), 0.15, 0.05)


def water(d):
    """the rinse: a roaring rush of water (shaped noise with surging bands)"""
    x = noise(d)
    lo = lp(x, 900) * 1.0; mid = bp(x, 900, 4000) * 0.55; hi = bp(x, 4000, 11000) * 0.25
    t = tt(d)[:, None]
    surge = 0.75 + 0.25 * np.sin(2 * np.pi * 1.7 * t) * np.sin(2 * np.pi * 0.43 * t + 1)
    y = (lo + mid + hi) * surge
    return y / np.abs(y).max() * env(len(y), 0.08, 0.9)


def hiss(d, lo=2500, hi=9000):
    x = noise(d, lo, hi)
    return x * env(len(x), 0.08, 0.3)


def pop():
    """a cartoonish-but-physical pop: a pitched thump with a short snap"""
    t = tt(0.5); x = np.sin(2 * np.pi * (180 * np.exp(-t / 0.05) + 55) * t) * np.exp(-t / 0.12)
    x += bp(np.random.default_rng(5).standard_normal(len(t)), 1500, 7000) * np.exp(-t / 0.012) * 0.7
    return st(x / np.abs(x).max())


def plaster(d=1.4):
    """plaster cracking and dust pattering down"""
    r = np.random.default_rng(9); out = noise(d, 300, 5000) * np.exp(-tt(d) / 0.25)[:, None] * 0.6
    for k in range(40):
        i = int(r.uniform(0.0, d - 0.05) * SR); n = int(0.012 * SR)
        out[i:i + n] += st(bp(r.standard_normal(n), 2000, 9000) * np.hanning(n)) * r.uniform(0.2, 0.7) * np.exp(-i / SR / 0.6)
    return out / np.abs(out).max()


def step(k, metal=0.0):
    """one shoe: a low thump plus a scuff (metal: the giant door's steel ringing a little)"""
    n = int(0.22 * SR); t = np.arange(n) / SR
    th = np.sin(2 * np.pi * (95 + 20 * (k % 3)) * t) * np.exp(-t / 0.025)
    sc = bp(np.random.default_rng(k).standard_normal(n), 900, 4000) * np.exp(-t / 0.03) * 0.5
    ring = (np.sin(2 * np.pi * 870 * t) + 0.6 * np.sin(2 * np.pi * 1410 * t)) * np.exp(-t / 0.07) * 0.35 * metal
    x = th + sc + ring
    return st(x / np.abs(x).max())


def clop(k=0):
    n = int(0.2 * SR); t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 420 * t) + 0.6 * np.sin(2 * np.pi * 690 * t)) * np.exp(-t / 0.03) + bp(np.random.default_rng(k).standard_normal(n), 1500, 6000) * np.exp(-t / 0.008) * 0.6
    return st(x / np.abs(x).max())


def engine(d):
    """a small hatchback creeping in reverse: a low idle with a gentle rev"""
    t = tt(d); f = 38 + 10 * np.sin(np.pi * np.clip(t / d, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(4 * ph) + 0.2 * bp(np.random.default_rng(2).standard_normal(len(t)), 200, 1200)
    return st(x / np.abs(x).max()) * env(len(t), 0.1, 0.25)


def drag(d):
    """a heavy sofa dragged up a steel ramp: rumble + grit"""
    x = lp(noise(d), 600) * 0.8 + bp(noise(d), 1200, 5000) * 0.3
    t = tt(d)[:, None]; x *= (0.7 + 0.3 * np.sin(2 * np.pi * 6 * t))
    return x / np.abs(x).max() * env(len(x), 0.05, 0.15)


def whoosh(d, lo=400, hi=4000):
    x = noise(d, lo, hi); t = tt(d)
    e = np.sin(np.pi * t / d) ** 2
    return x * e[:, None]


def ratchet(t0, t1, steps, g=-15):
    for k in range(steps):
        tk = t0 + (t1 - t0) * k / steps
        put(W, tk, S('click', 1.0 + 0.05 * (k % 3)), g, 0.1, crack=True, dur=0.12, fade=0.03)


# ------------------------------------------------------------------------------------------- the soundtrack
fetch()
e = E
kitchen = [(0.0, e['keep']), (e['s2'], e['s11'])]
street = [(e['keep'], e['s2']), (e['s11'], DUR)]

# ambience: room tone in the kitchen, crickets on the street (the mono fork shot is the kitchen too: room tone dips)
for a, b in kitchen:
    put(W, a, loop(S('room'), b - a + 0.1), -34, fade=0.08, fin=0.04)
for a, b in street:
    put(W, a, loop(S('crickets'), b - a + 0.1), -30, fade=0.08, fin=0.04)

# 0 - keep: the bottom rack, pulled out and out (wheels rattling on tiles, plates chattering)
put(W, 0.0, loop(S('cart', 1.1), e['keep'] + 0.05), -19, -0.1, fade=0.08, filt=lambda x: hp(x, 250))
for k in range(9):
    put(W, 0.12 + k * 0.27, S('clink', 1.0 + 0.07 * (k % 4)), -27 - (k % 3) * 2, (-0.3, 0.3)[k % 2], crack=True, dur=0.25, fade=0.08)
# the street: still rolling, across the road, to the neighbour's step (stops with a clunk)
stop = e['neighbour1'] + 0.4
put(W, e['keep'], loop(S('cart', 1.0), stop - e['keep']), -21, 0.1, fade=0.12, filt=lambda x: hp(x, 200))
put(W, stop - 0.02, S('boom', 1.6), -22, 0, crack=True, dur=0.35, fade=0.15, filt=lambda x: hp(x, 300))
# the neighbour comes out: the screen door creaks, then he babbles hello (wordless blips)
put(W, e['neighbour1'] - 0.65, S('creak', 1.15), -22, 0.2, crack=True, dur=0.7, fade=0.25)
babble(e['say'] + 0.02, e['s2'] - 0.15, 620, 4, g=-15, pan=0.1)

# step two: plates go in; Mum crosses (steps); the plates swivel to face her in a wave of clicks
for k in range(2):
    put(W, e['s2'] + 0.78 + k * 1.6, S('clink', 0.9), -21, -0.2, crack=True, dur=0.4, fade=0.12)
t = e['plate'] - 0.15; k = 0
while t < e['endWhy'] + 0.15:
    put(W, t, step(k), -24 - (k % 2) * 2, (-0.3, -0.2)[k % 2], fade=0.02); t += 0.48; k += 1
for k in range(16):
    put(W, e['plate'] - 0.1 + k * 0.03 + 0.004 * (k % 3), S('click' if k % 2 else 'click2', 1.15 + 0.03 * (k % 5)), -21 - (k % 4), (-0.5 + k / 15), crack=True, dur=0.1, fade=0.03)
put(W, e['she'] + 0.25, hiss(0.35, 500, 2500) * 0.6, -33, -0.3)     # a sip

# step four: a cup in the top rack; it falls UP (whoosh) and tinks on the ceiling; two more follow
put(W, e['cups'] - 0.05, S('clink', 1.0), -23, 0.1, crack=True, dur=0.35, fade=0.1)
for t0 in (e['cupDrop'], e['cup2'], e['cup3']):
    put(W, t0 + 0.02, whoosh(0.5, 900, 6000), -27, 0.1)
    put(W, t0 + 0.56, S('clink', 1.45), -19, 0.15, crack=True, dur=0.3, fade=0.1)

# the growth: a trembling rattle, then POP (shockwave), the fridge shoved along the tiles
for tp, g0 in ((e['pop1'], 0), (e['pop2'], 2)):
    put(W, tp - 0.9, loop(S('cart', 0.75), 0.9), -26 + g0, 0, fin=0.7, fade=0.03, filt=lambda x: lp(x, 1500))
    put(W, tp - 0.9, hum(0.92, 48, 0.6), -24 + g0, 0)
    put(W, tp, pop(), -9 - g0, 0)
    put(W, tp, S('boom', 0.8), -13 - g0 * 0.5, 0, crack=True, dur=1.6, fade=0.9)
    put(W, tp + 0.02, S('boomd'), -15, 0, crack=True, dur=1.4, fade=0.8)
put(W, e['pop1'] + 0.05, S('scrape', 1.2), -20, 0.4, dur=0.55, fade=0.2)
put(W, e['pop2'] + 0.04, plaster(1.5), -16, 0.0)
put(W, e['pop2'] + 0.02, S('boom', 0.6), -15, 0, crack=True, dur=1.8, fade=1.0, filt=lambda x: lp(x, 700))
put(W, e['mum2'] + 0.15, hiss(0.35, 500, 2500) * 0.6, -33, -0.2)     # Mum sips

# the stock pot: lifted, lowered, it won't go in (metal on wire, again and again)
put(W, e['s4b'] + 0.1, S('grab'), -22, 0.1, crack=True, dur=0.5, fade=0.2)
for k in range(4):
    put(W, e['pan'] + k * 0.35, S('boom', 2.2), -21 - (k % 2) * 2, 0.1, crack=True, dur=0.25, fade=0.1, filt=lambda x: hp(x, 600))
    put(W, e['pan'] + k * 0.35 + 0.01, S('clink', 0.8), -24, -0.1, crack=True, dur=0.25, fade=0.1)

# step eleven: the lawn; the sofa dragged up the door, the car reverses in (reversing beeps), the horse clops up and sits
put(W, e['s11'], hum(1.2, 41, 0.0) * 0.5, -32, 0)
put(W, e['sofa'] - 0.35, drag(0.85), -17, -0.15)
put(W, e['sofa'] + 0.45, S('boomd', 1.2), -20, 0, crack=True, dur=0.6, fade=0.3)
put(W, e['car'] - 0.32, engine(0.85), -17, 0.1)
for k in range(3):
    put(W, e['car'] - 0.3 + k * 0.28, beep(1250, 0.14), -25, 0.1)
put(W, e['car'] + 0.45, S('boomd', 1.3), -21, 0, crack=True, dur=0.5, fade=0.3)
for k, dt in enumerate((0.0, 0.18, 0.4, 0.58, 0.8, 0.98)):
    put(W, e['polite'] - 0.2 + dt, clop(k), -20 - (k % 2) * 2, (-0.2, 0.2)[k % 2], fade=0.03)
put(W, e['hes'] + 0.05, S('cart', 0.9), -27, 0, dur=0.35, fade=0.15)     # the rack takes his weight
babble(e['hes'] + 0.7, e['hes'] + 1.05, 260, 7, g=-19, pan=0.0)        # a polite little horse murmur
t = e['s_face'] - 0.35; k = 0
while t < e['mum3'] + 0.4:
    put(W, t, step(k), -25, -0.1, fade=0.02); t += 0.5; k += 1
for k in range(3):
    put(W, e['mum3'] - 0.05 + k * 0.16, S('click2', 1.6), -27, 0.2, crack=True, dur=0.08, fade=0.02)   # headlights flick

# Step B: the monochrome fork; the music is out; one low tone and a small ting
put(W, e['sB'], st(np.sin(2 * np.pi * 73.4 * tt(3.1)) * 0.6 + 0.4 * np.sin(2 * np.pi * 110 * tt(3.1))) * env(int(3.1 * SR), 0.4, 0.6), -30, 0)
put(W, e['fork1'] - 0.02, ting(3400, 1.4), -24, 0.1)
# the house-sized reveal: a deep boom
put(W, e['room'], S('boomd', 0.85), -11, 0, crack=True, dur=2.2, fade=1.2)
put(W, e['room'], S('boom', 0.5), -16, 0, crack=True, dur=2.0, fade=1.2, filt=lambda x: lp(x, 500))

# the throw: wind-up, the whoosh, a whistle across, CLINK in the basket, the giant door SLAMS
put(W, e['throwAt'] - 0.08, S('throw'), -13, 0.2, crack=True, dur=0.7, fade=0.2)
put(W, e['throwAt'] + 0.1, whoosh(e['land'] - e['throwAt'], 1500, 7000), -24, -0.1)
put(W, e['land'], S('clink', 1.2), -12, 0, crack=True, dur=0.5, fade=0.15)
put(W, e['slam'] - 0.01, S('slam', 0.8), -6, 0, crack=True, dur=1.4, fade=0.6)
put(W, e['slam'], S('boom', 0.55), -10, 0, crack=True, dur=1.6, fade=0.9, filt=lambda x: lp(x, 800))

# the dial: hauled round notch by notch (ratchet), past ECO and QUICK, CLUNK onto the lightning bolt
ratchet(e['choose'] + 0.2, e['bolt'], 9, -14)
put(W, e['bolt'], S('boom', 1.1), -8, 0, crack=True, dur=1.0, fade=0.6)
put(W, e['bolt'] - 0.18, whoosh(0.2, 1200, 8000), -20, 0)
# start: three beeps; then a hurried run across the street (fast steps)
for k in range(3):
    put(W, e['beep'] + k * 0.14, beep(2300, 0.09), -17 - k, 0.1)
t = e['stand'] - 0.15; k = 0
while t < e['nb2'] + 0.25:
    put(W, t, step(k), -22, (-0.2, 0.2)[k % 2], fade=0.02); t += 0.27; k += 1

# THE WASH: the motor hums up, lamps buzz, steam hisses at the seals; then a held breath (silence); then the rinse
put(W, e['climax'], hum(e['hold0'] - e['climax'] + 0.02, 44, 0.9), -12, 0, fade=0.02)
put(W, e['climax'], st(np.sign(np.sin(2 * np.pi * 120 * tt(e['hold0'] - e['climax']))) * 0.3) * env(int((e['hold0'] - e['climax']) * SR), 0.05, 0.02), -34, 0.3)
put(W, e['climax'] + 0.2, hiss(e['hold0'] - e['climax'] - 0.2), -24, -0.1, fade=0.02)
# (hold0 .. hold1: nothing at all)
put(W, e['hold1'], loop(S('riser'), e['hit'] - e['hold1']), -16, 0, fin=0.05, fade=0.01)
put(W, e['hold1'] + 0.05, water(e['hit'] - e['hold1']) * np.linspace(0.2, 1, int((e['hit'] - e['hold1']) * SR))[:, None], -18, 0)
put(W, e['hit'], S('boomd', 0.9), -5, 0, crack=True, dur=2.5, fade=1.4)
put(W, e['hit'], pop(), -10, 0)
put(W, e['hit'], water(2.6), -9, 0, fade=1.2)
put(W, e['hit'] + 0.03, S('pour', 0.8), -16, 0.2, dur=2.2, fade=1.0)
for k in range(4):
    put(W, e['hit'] + 0.35 + k * 0.12, S('swish', 0.9 + 0.08 * k), -12 - k, (-0.6, 0.6, -0.3, 0.3)[k], crack=True, dur=0.6, fade=0.2)
put(W, e['hit'] + 1.2, hiss(1.6, 1500, 7000), -22, 0, fade=0.8)
put(W, e['hit'] + 1.86, S('clink', 1.05), -17, 0.1, crack=True, dur=0.4, fade=0.12)    # the plate lands in his hands
babble(e['hit'] + 1.98, e['hit'] + 2.25, 700, 11, g=-17, pan=0.1)

# spotless: the giant door drops open (creak + thud), the inside gleams, the neighbour sparkles, a ting from the moon
put(W, e['doorOpen'] - 0.25, S('creak', 0.55), -15, 0, crack=True, dur=0.6, fade=0.2)
put(W, e['doorOpen'] + 0.42, S('boomd', 1.1), -12, 0, crack=True, dur=1.2, fade=0.7)
put(W, e['everything'] + 0.05, shimmer(1.3), -19, 0)
put(W, e['nb3'] + 0.25, shimmer(0.8), -21, 0.1)
put(W, e['moon'] + 0.05, ting(2600, 2.4), -17, 0)

# step five: Mum walks up the giant door (steel steps); she turns the fork round: click; the dead stare; ding
t = e['s5'] + 0.2; k = 0
while t < e['fork0'] - 0.05:
    put(W, t, step(k, metal=1.0), -21 - (k % 2), (-0.15, 0.15)[k % 2], fade=0.02); t += 0.45; k += 1
put(W, e['click'], S('click'), -12, 0.1, crack=True, dur=0.2, fade=0.05)
put(W, e['ding'], chime(), -13, 0)

# ------------------------------------------------------------------------------------------- narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, fade=0.03)

# ------------------------------------------------------------------------------------------- music
src = pathlib.Path(f'{CS}/assets/music/load_the_dishwasher/bed_a.mp3')
mus = load(src) if src.exists() else None
if mus is not None:
    def seg(t0, t1, s_off, fi=0.04, fo=0.04, g=0.0):
        a = mus[int(s_off * SR):int((s_off + t1 - t0) * SR)]
        if len(a):
            put(M, t0, a * env(len(a), fi, fo), g, fade=0)
    skip = e['three'] - 0.05
    seg(0.0, skip, 0.0)                                                # in from frame 0
    seg(skip + 0.42, e['sB'] - 0.02, skip + 0.42, 0.02, 0.25)          # a skipped beat on "no step three"
    seg(e['room'] + 0.05, e['hold0'] - 0.02, e['room'] + 0.05, 0.3, 0.04)   # out for the mono fork, back for the reveal; cut for the breath
    seg(e['open'] - 0.05, e['s5'] - 0.05, e['open'] - 0.05, 0.6, 0.5, -2)   # back softly after the wash; out for Mum
    vv = np.abs(V).max(axis=1)
    k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same')
    on = (vv > 0.02).astype(float)
    a_, r_ = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.3 * SR))
    g = np.empty(N); y = 0.0
    for i in range(N):
        x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
    M *= (1 - g * (1 - db(-7)))[:, None]
    M *= db(-14)
else:
    print('no music bed: mixing without it')

OUT = W + V + M
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS, music {"yes" if mus is not None else "no"}')
