#!/usr/bin/env python3
"""ep846 (INV-046 "How You Invented the Car Airbag"): the sound and the mix on the output timeline, from the director's events
(build/ep846/events.json) and the narration (build/ep846/timeline.json). NO music (the INV house rule): Brady J, an outdoor air bed
per place and short effects: ProSoundEffects / Creator Store clips (build/ep846/sfx, tools/ep846/fetch.py) and synthesised ones (a
plain two-tone car horn: the goofy klaxons stay banned; the straw slurp; the x-ray hum). No canned laughter, no voice but the narrator's.

    python tools/ep846/mix.py   -> build/ep846/mix.wav
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
EP = 'ep846'
D = pathlib.Path(f'build/{EP}'); C = pathlib.Path('build/ep846/sfx')
EV = json.load(open(D / 'events.json'))['events']; CUT = EV['cuts']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(int(EP[2:]))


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


W = np.zeros((N, 2)); V = np.zeros((N, 2)); M = np.zeros((N, 2)); A = np.zeros((N, 2))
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




def horn(d=0.32):
    """a plain car horn: two detuned tones (~400 / 500 Hz), a little growl; a short honk"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt) for f in (405, 508))
    return norm(lp(x, 2600) * env(n, 0.01, 0.05))


def slurp(d=0.9):
    """a straw at the bottom of a cup: gurgling band noise with bubbly amplitude"""
    n = int(d * SR); tt = np.arange(n) / SR
    am = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (14 + 6 * np.sin(2 * np.pi * 1.3 * tt)) * tt))
    x = bp(rng.standard_normal(n), 300, 2200) * am * env(n, 0.05, 0.2)
    return norm(x)


def hum(d):
    """the x-ray cutaway's low electric hum"""
    n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 60 * tt) + 0.5 * np.sin(2 * np.pi * 120 * tt) + 0.2 * bp(rng.standard_normal(n), 2000, 6000)
    return norm(x * env(n, 0.1, 0.2))


def wind(d):
    """an open-air bed: low filtered noise"""
    n = int(d * SR); return norm(st(lp(rng.standard_normal(n), 400)) * 0.7 + st(bp(rng.standard_normal(n), 800, 3000)) * 0.08)


E = EV
# ------------------------------------------------------------------ air per place
sh = sorted(CUT.items(), key=lambda kv: kv[1]); seg = [(k, a, (sh[i + 1][1] if i + 1 < len(sh) else DUR)) for i, (k, a) in enumerate(sh)]
for k, a, b in seg:
    if k == 'xray': put(A, a, hum(b - a), -30, 0.0, dur=None, fade=0.05, fin=0.05, name='hum')
    elif k in ('bonk', 'flat', 'air', 'slow'): put(A, a, lp(wind(b - a), 300), -34, 0.0, dur=None, fade=0.04, fin=0.03, name='cabin')
    else: put(A, a, wind(b - a), -32, 0.0, dur=None, fade=0.04, fin=0.03, name='air')

# ------------------------------------------------------------------ effects (the script's cues)
put(W, 0.0, S('screech'), -12, 0.1, dur=1.4, fade=0.3, name='screech')                                              # 1 hook: mid-skid
put(W, E['brakes'] - 0.1, S('screech2'), -14, -0.1, crack=True, dur=max(0.4, E['stop'] - E['brakes'] + 0.25), fade=0.2, name='screech 2')
put(W, E['bonk'], S('bonk'), -9, 0.0, crack=True, dur=0.6, fade=0.2, name='bonk')                                  # the forehead on the horn
put(W, E['bonk'] + 0.01, horn(0.55), -17, 0.0, name='horn')
put(W, E['bonk'] + 0.12, S('oof'), -14, 0.0, crack=True, dur=0.5, name='oof')
put(W, E['pillow'] - 0.15, S('swish'), -24, 0.2, dur=0.3, name='pillow in')                                          # 2 naive fix
put(W, E['pillow'] + 0.2, S('scrape', 1.6), -24, 0.2, dur=0.4, name='tape')
put(W, E['hit2'] - 0.25, S('screech', 1.1), -18, 0.0, dur=0.3, fade=0.1, name='brake 2')
put(W, E['hit2'], S('cushion'), -13, 0.0, crack=True, dur=0.5, name='feather poof')
put(W, E['hit2'] + 0.03, S('bonk', 0.9), -13, 0.0, crack=True, dur=0.4, name='flat bonk')
put(W, E['hit3'] - 0.25, S('screech', 0.95), -18, 0.0, dur=0.3, fade=0.1, name='brake 3')
put(W, E['hit3'], S('thud'), -11, 0.0, crack=True, dur=0.4, name='impact thud')
put(W, E['hit3'] + 0.02, horn(0.25), -21, 0.0, name='horn 2')
put(W, E['bag3'], S('steam', 0.7), -16, 0.0, dur=min(1.6, E['l3'] - E['bag3']), fade=0.3, name='late balloon hiss')  # pathetic late bag
put(W, E['ball'] + 0.3, S('click'), -13, 0.1, crack=True, dur=0.3, name='sensor click')                           # 3 true science
put(W, E['fire'] + 0.15, S('pop', 0.8), -10, 0.0, crack=True, dur=0.4, name='ignition pop')
put(W, E['gas'] - 0.02, S('whoosh', 1.3), -11, 0.0, crack=True, dur=0.6, fade=0.2, name='whoosh')
put(W, E['vent'], S('click', 0.7), -20, 0.2, crack=True, dur=0.2, name='punch 1')                                 # 4 vent holes
put(W, E['vent'] + 0.22, S('click', 0.75), -20, 0.2, crack=True, dur=0.2, name='punch 2')
put(W, E['slow'] + 0.15, S('cushion', 0.55), -12, 0.0, crack=True, dur=1.0, fade=0.4, name='slow catch')
put(W, E['slow'] + 0.5, S('steam2', 0.6), -15, 0.0, dur=1.5, fade=0.5, fin=0.2, name='vented psssh')
put(W, E['hub'] - 0.6, S('crumple', 0.8), -20, 0.1, dur=0.6, name='pour')                                         # 5 overkill
put(W, E['tap'], S('glass_tap', 1.4), -12, 0.1, crack=True, dur=0.25, name='tink')                                # 6 climax: tink
put(W, E['boom'], S('bigboom'), -4, 0.0, crack=True, dur=1.5, fade=0.6, name='cannon boom')
put(W, E['boom'], S('boom2', 0.8), -10, 0.0, crack=True, dur=1.2, fade=0.5, name='boom low')
put(W, E['boom'] + 0.05, S('spin'), -16, -0.4, crack=True, dur=0.8, name='door 1')
put(W, E['boom'] + 0.08, S('spin', 1.1), -16, 0.4, crack=True, dur=0.8, name='door 2')
put(W, E['boom'] + 0.2, S('boing', 0.8), -14, 0.0, crack=True, dur=0.8, name='boing')
put(W, E['land'], S('thud', 0.7), -8, 0.0, crack=True, dur=0.6, name='roof thud')
put(W, E['land'] + 0.05, S('boing', 0.9), -18, 0.0, crack=True, dur=0.5, name='bounce')
put(W, E['l7'] + 0.1, S('steam', 0.5), -18, 0.0, dur=1.5, fade=0.6, fin=0.3, name='deflate')                    # 7 payoff
put(W, E['soda'] + 0.35, slurp(), -14, 0.15, name='slurp')

# ------------------------------------------------------------------ narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# effects and ambience ducked under the narrator (7 dB / 4 dB) so no word is masked
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.03 * SR)), 1 - np.exp(-1 / (0.25 * SR)); g = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); g[i] = y
W *= (1 - g * (1 - db(-7)))[:, None]; A *= (1 - g * (1 - db(-4)))[:, None]
OUT = W + V + A
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS; no music; effects ducked 7 dB under the voice; longest effect {LONGEST[0]:.2f}s ({LONGEST[1]})')
