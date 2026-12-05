#!/usr/bin/env python3
"""ep853 ("You Asked an AI to Make You Go Viral"): the sound and the mix from build/ep853/events.json (the director's T) and
build/ep853/timeline.json. The voices dry; the room tone, a soft day/night bed of birds outside; effects (real clips copied
from the ep805 / ep852 sfx folders into build/ep853/sfx, plus synthesised typing, an alarm beep, a sizzle, counter ticks).

THE SONG: the source video's own music (YouTube JVskIm_HykQ), its talking removed with demucs (htdemucs, two stems), from
video-farm assets/youtube/JVskIm_HykQ/analysis/stems/htdemucs/tail360/no_vocals.wav (t = 0 is the source's 6:00):
  - the ending: the source's outro bed, 7:42.3 to its end at 8:02.2, from "But this isn't a failure" to the last frame,
    under the narrator's two last lines (ducked), then alone, ending where the source ends;
  - its time-lapse music (6:55-6:58.5, the source's own "4 AM ... 10 AM" jump) under "You woke up at ten".
    python tools/ep853/mix.py   -> build/ep853/mix.wav
"""
import json
import pathlib
import subprocess

import numpy as np
import soundfile as sf

SR = 48000
EP = 'ep853'
D = pathlib.Path(f'build/{EP}'); C = D / 'sfx'
STEM = 'D:/Claude/crash-sandbox/assets/youtube/JVskIm_HykQ/analysis/stems/htdemucs/tail360/no_vocals.wav'
STEM0 = 360.0                    # the stem's t = 0 in the source
SONG = (462.3, 482.2)            # the outro (source seconds)
LAPSE = (415.0, 418.6)           # the time-lapse music (source seconds)
T = json.load(open(D / 'events.json'))['events']
TL = json.load(open(D / 'timeline.json', encoding='utf8'))
DUR = TL['duration']
N = int(np.ceil(DUR * SR))
rng = np.random.default_rng(853)


def load(path, rate=1.0):
    sr = int(round(SR / rate))
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


_c = {}
def S(k, rate=1.0):
    if (k, rate) not in _c: _c[(k, rate)] = load(C / f'{k}.wav', rate)
    return _c[(k, rate)]


def _bw(a, mag):
    a = np.asarray(a, np.float64); n = a.shape[0]; F = np.fft.rfftfreq(n, 1 / SR); m = mag(np.maximum(F, 1e-6))
    X = np.fft.rfft(a, axis=0); X *= m[:, None] if a.ndim == 2 else m
    return np.fft.irfft(X, n, axis=0)
def lp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (F / f) ** (2 * o)))
def hp(a, f, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (f / F) ** (2 * o)))
def bp(a, lo, hi, o=2): return _bw(a, lambda F: 1 / np.sqrt(1 + (lo / F) ** (2 * o)) / np.sqrt(1 + (F / hi) ** (2 * o)))
def db(x): return 10 ** (x / 20)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x
def norm(x): return x / (np.abs(x).max() + 1e-9)
def onset(a, frac=0.25):
    m = np.abs(a).max(axis=1); return max(0, int(np.argmax(m > (m.max() + 1e-9) * frac)) - int(0.003 * SR))


W = np.zeros((N, 2)); V = np.zeros((N, 2)); MU = np.zeros((N, 2)); A = np.zeros((N, 2))


def put(bus, t, a, g=0.0, pan=0.0, dur=1.5, fade=0.05, fin=0.0, crack=False):
    a = st(a); s0 = onset(a) if crack else 0
    seg = a[s0:][:int(dur * SR)].copy() if dur else a[s0:].copy(); n = len(seg)
    if n == 0: return
    if fin > 0: k = min(n, int(fin * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade > 0: k = min(n, int(fade * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    Lg, Rg = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = int(round(t * SR))
    if i < 0: seg = seg[-i:]; n = len(seg); i = 0
    if i >= N: return
    m = min(n, N - i); bus[i:i + m, 0] += seg[:m, 0] * db(g) * Lg; bus[i:i + m, 1] += seg[:m, 1] * db(g) * Rg


def env(n, a, r):
    e = np.ones(n); ka, kr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr); return e


def clicks(d, rate=11, seed=0):   # keyboard typing
    n = int(d * SR); out = np.zeros(n + 2000); r = np.random.default_rng(seed); t = 0.0
    while t < d:
        i = int(t * SR); m = int(0.018 * SR); out[i:i + m] += bp(r.standard_normal(m), 1800, 7000) * np.exp(-np.arange(m) / (0.0025 * SR)) * (0.6 + 0.4 * r.random())
        t += (1 / rate) * (0.5 + r.random())
    return norm(out)


def beeps(d, f=2600, on=0.09, gap=0.07, group=4, pause=0.45):   # a digital alarm
    n = int(d * SR); out = np.zeros(n); t = 0.0; k = 0
    while t < d:
        i = int(t * SR); m = min(int(on * SR), n - i)
        if m > 0: tt = np.arange(m) / SR; out[i:i + m] += np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 * env(m, 0.004, 0.01)
        k += 1; t += on + (pause if k % group == 0 else gap)
    return lp(out, 6000)


def sizzle(d):
    n = int(d * SR); x = bp(rng.standard_normal(n), 2500, 9000) * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 37)))
    for i in rng.integers(0, n - 400, int(d * 60)): x[i:i + 200] += bp(rng.standard_normal(200), 3000, 10000) * 2
    return norm(x * env(n, 0.08, 0.2))


def ticks(d, n0=40):
    out = np.zeros(int(d * SR) + 2000)
    for k in range(n0):
        u = k / n0; t = d * (u ** 0.6); i = int(t * SR); m = int(0.012 * SR); out[i:i + m] += bp(rng.standard_normal(m), 3000, 9000) * np.exp(-np.arange(m) / (0.002 * SR))
    return norm(out)


def amb(name, a, b, g, cut=None):
    src_ = S(name); need = int((b - a) * SR) + 1
    while len(src_) < need: src_ = np.concatenate([src_, src_])
    off = int(a * 1.37 * SR) % max(1, len(src_) - need); piece = src_[off:off + need]
    if cut: piece = lp(piece, cut)
    put(A, a, piece, g, 0.0, dur=None, fade=0.3, fin=0.2)


# ---- the shots' sets: the town clips (the AI's videos) and the room
town = [(T['l3'] - 0.04, T['l4'] - 0.04), (T['l6'] - 0.04, T['l7'] - 0.04)]
room_spans = [(0, town[0][0]), (town[0][1], town[1][0]), (town[1][1], DUR)]
for a, b in room_spans: amb('room', a, b, -30)
amb('birds', 0, T['l10'] - 0.04, -36, 3500); amb('birds', T['l12'] - 0.04, T['song'], -33, 5000)
amb('rain', town[0][0], town[0][1], -24); amb('birds', town[1][0], town[1][1], -30)

# ---- the opening: typing, the pop, the sparkles
put(W, 0.05, clicks(0.32 + T['pop'] - 0.05, 12, 1), -26, 0.25)
put(W, T['pop'], S('pop', 0.9), -12, 0.2, crack=True, dur=0.4)
put(W, T['pop'] + 0.02, S('sparkle', 1.1), -22, 0.25, dur=1.2, fade=0.4)
put(W, T['l1'] + 0.1, S('whoosh', 1.2), -24, 0.0, dur=0.7)                # the cards start to orbit
put(W, T['l1'] + 0.2, clicks(T['hatOn'] - T['l1'] - 0.3, 9, 2), -28, 0.25)  # it reads the channels (screen chatter)
put(W, T['hatOn'] - 0.05, S('swish', 1.1), -20, 0.2, dur=0.6)
put(W, T['hatOn'] + 0.15, sizzle(T['toss'] - T['hatOn'] + 0.2), -21, 0.25)
put(W, T['toss'], S('whoosh2', 1.0), -18, 0.3, dur=0.7)
put(W, T['toss'] + 0.38, S('ding', 1.0), -16, 0.3, dur=1.5, fade=0.6)
# ---- the cartridges
put(W, T['swapOut'] - 0.05, S('latch', 1.15), -16, 0.2, crack=True, dur=0.5)
put(W, T['swapIn'] - 0.02, S('latch', 0.85), -14, 0.2, crack=True, dur=0.5)
put(W, T['swapIn'] + 0.05, S('riser', 1.0)[int(10.6 * SR):], -24, 0.0, dur=0.9, fade=0.4)
# ---- the banner
put(W, T['l7'] + 0.05, S('swish', 0.9), -22, 0.2, dur=0.6)
put(W, T['grab'], S('swish', 1.3), -18, 0.0, dur=0.4)
put(W, T['grab'] + 0.08, S('crumple', 1.0), -12, 0.0, crack=True, dur=1.0, fade=0.3)
put(W, T['crush'] + 0.55, S('thud', 1.7), -24, -0.3, crack=True, dur=0.3)
put(W, T['brickle'] - 0.05, S('ding', 1.25), -18, 0.2, dur=1.2, fade=0.5)
# ---- the counts: a tick-roll as the numbers change
put(W, T['l9'] - 0.02, S('pop', 1.3), -22, 0.2, crack=True, dur=0.3)
put(W, T['eight'] - 0.05, ticks(0.9), -22, 0.2)
put(W, T['l10'] + 0.05, clicks(2.8, 6, 3), -32, 0.25)                     # whisper-quiet typing at 11
put(W, T['l11'] - 0.02, ticks(0.6), -22, 0.2)
put(W, T['four'] - 0.05, S('knock', 2.6), -24, -0.5, crack=True, dur=0.12)   # he taps the alarm
# ---- the alarm at 4 (nobody hears it), 10 AM
put(W, T['l12'] - 0.05, beeps(T['ten'] - T['l12'] + 0.35), -24, -0.5)
put(W, T['ten'] + 0.02, S('swish', 0.8), -20, -0.3, dur=0.6)
put(W, T['l13'] - 0.02, ticks(0.7), -20, 0.2)
put(W, T['insane'] - 0.05, S('pop', 1.0), -22, 0.2, crack=True, dur=0.3)
# ---- the new one: loading, four views, the shadow
put(W, T['l14'] + 0.15, clicks(0.08, 4, 5), -20, 0.25)
put(W, T['l15'] - 0.03, S('thud', 0.8), -18, 0.0, crack=True, dur=0.6, fade=0.3)
put(W, T['stamp'] - 0.01, S('punch', 0.85), -9, 0.1, crack=True, dur=0.4)
put(W, T['stamp'] + 0.01, S('thud', 1.0), -14, 0.1, crack=True, dur=0.5)
for k in range(5): put(W, T['walkOff'] + 0.05 + k * 0.33, hp(S('knock', 2.4 + 0.15 * (k % 2)), 500), -28, 0.2 + 0.1 * k, crack=True, dur=0.1)
# ---- the upload, the climb, 100,000
put(W, T['click'] - 0.02, clicks(0.05, 4, 6), -16, 0.25)
put(W, T['climb'] + 0.1, ticks(T['hundred'] - T['climb'] - 0.1, 60), -24, 0.2)
put(W, T['hundred'] - 0.02, S('pop', 0.8), -10, 0.0, crack=True, dur=0.4)
put(W, T['hundred'] + 0.03, S('sparkle', 0.9), -16, 0.0, dur=2.5, fade=1.0)

# ---- the narration (dry)
for ln in TL['lines']:
    put(V, ln['start'], load(ln['file'].replace('\\', '/')), 0, 0, dur=None, fade=0.03)

# ---- the song (the source's own music, talking removed)
stem = load(STEM)
def src(a, b): return stem[int((a - STEM0) * SR):int((b - STEM0) * SR)]
def lufs_gain(x, target):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    i = float(p[p.rindex('I:'):].split()[1]); return target - i
song = src(*SONG); g_song = lufs_gain(song, -17.0)
put(MU, T['song'] - 0.05, song, g_song, 0.0, dur=None, fade=0.6, fin=0.25)
lapse = src(*LAPSE); g_lapse = lufs_gain(lapse, -20.0)
put(MU, T['l12'] - 0.25, lapse, g_lapse, 0.0, dur=None, fade=0.5, fin=0.15)
print(f'song: source {SONG[0]:.1f}-{SONG[1]:.1f} s at video {T["song"] - 0.05:.2f}-{T["song"] - 0.05 + SONG[1] - SONG[0]:.2f} (video ends {DUR:.2f}), gain {g_song:+.1f} dB; lapse gain {g_lapse:+.1f} dB')

# effects, music and ambience ducked under the voice so no word is masked (music 9 dB, effects 6 dB, ambience 4 dB)
vv = np.abs(V).max(axis=1); k = int(0.02 * SR); vv = np.convolve(vv, np.ones(k) / k, 'same'); on = (vv > 0.02).astype(float)
a_, r_ = 1 - np.exp(-1 / (0.04 * SR)), 1 - np.exp(-1 / (0.35 * SR)); gg = np.empty(N); y = 0.0
for i in range(N):
    x = on[i]; y += (a_ if x > y else r_) * (x - y); gg[i] = y
W *= (1 - gg * (1 - db(-6)))[:, None]; A *= (1 - gg * (1 - db(-4)))[:, None]; MU *= (1 - gg * (1 - db(-9)))[:, None]
OUT = W + V + A + MU
pk = np.abs(OUT).max()
sf.write(D / 'mix.wav', OUT.astype(np.float32), SR, subtype='FLOAT')
sf.write(D / 'music_bus.wav', MU.astype(np.float32), SR, subtype='FLOAT')
print(f'mix.wav {DUR:.2f}s, pre-norm peak {20 * np.log10(pk):.1f} dBFS')
