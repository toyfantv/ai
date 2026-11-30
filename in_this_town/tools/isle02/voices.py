#!/usr/bin/env python3
"""isle02 (ISLE-002 "I've Built This Bridge Eleven Times"): the on-screen voices -> voice_samples/isle02/.

  - Brindle (tiger, m): TikTok en_us_006 (Joey), flat.
  - The mayor by day: TikTok en_uk_001 through the palm PA: band-limited, a little crunch, tape hiss and wow, and the tape SKIP
    on "res-resident" (the first syllable of "resident" played twice with a dropout: a real skip, never a spoken ellipsis).
    mayor_day.wav = the four-note rising chime + "good morning, res-resident. build the bridge."; mayor_cut.wav = the same
    clip cut after "resident" (the sepia wake hears the identical tape).
  - The mayor at night: LIVE, no hiss, close: a slow closed-mouth hummed lullaby (the chime's notes, falling, hummed) and a
    soft "yes, yes." on the breath. mayor_night.wav.
Every text goes out with no ellipsis (the user, 2026-11-29). The word timing comes from faster_whisper.

    PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isle02/voices.py [--fresh]
"""
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

sys.path.insert(0, 'D:/Claude/crash-sandbox/tools')
import tts as farm_tts  # noqa: E402  (crash-sandbox tools/tts.py: TikTok routes, never prints the session)

SR = 48000
OUT = pathlib.Path('voice_samples/isle02'); OUT.mkdir(parents=True, exist_ok=True)
RAW = OUT / 'raw'; RAW.mkdir(exist_ok=True)
rng = np.random.default_rng(902)
FRESH = '--fresh' in sys.argv


def load(p):
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(np.float64)


def tiktok(name, text, voice):
    assert '..' not in text and '…' not in text, text
    mp3 = RAW / f'{name}.mp3'
    if FRESH or not mp3.exists():
        print(name, 'via', farm_tts.tiktok(text, voice, mp3))
    return load(mp3)


def trim(a, th=0.01, pad=0.03):
    i = np.where(np.abs(a) > th)[0]
    return a[max(0, i[0] - int(pad * SR)): i[-1] + int(pad * SR)] if len(i) else a


def bp(a, lo, hi, o=4): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a)
def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a)


def tempo(a, k):
    """slower / faster without the pitch (ffmpeg atempo)"""
    p = RAW / '_t.wav'; sf.write(p, a.astype(np.float32), SR)
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-af', f'atempo={k}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).astype(np.float64)


def words(a):
    from faster_whisper import WhisperModel
    p = RAW / '_w.wav'; sf.write(p, a.astype(np.float32), SR)
    m = WhisperModel('small.en', device='cpu', compute_type='int8')
    segs, _ = m.transcribe(str(p), word_timestamps=True, language='en')
    return [(w.word.strip().lower(), w.start, w.end) for s in segs for w in s.words]


def pa(a, hiss=True):
    """the palm-tree horn: 300-3400 Hz, a soft crunch, the horn's honk resonance; by day the tape's hiss and wow"""
    x = bp(a, 300, 3400)
    x = x + 0.5 * bp(a, 900, 1500, 2)
    x = np.tanh(x * 3.2) / np.tanh(3.2)
    if hiss:
        n = len(x); tt = np.arange(n) / SR
        wow = 1 + 0.004 * np.sin(2 * np.pi * 0.7 * tt)   # the tape's wow, as a tiny time warp
        x = np.interp(np.clip(np.cumsum(wow) - 1, 0, n - 1), np.arange(n), x)
        x = x + 0.035 * hp(bp(rng.standard_normal(n), 2000, 9000), 1500)
    return x / (np.abs(x).max() + 1e-9) * 0.9


def chime(notes, d=0.34, gap=0.04):
    """the four-note PA chime (a soft vibraphone-like tone): notes in Hz"""
    out = []
    for f in notes:
        n = int(d * SR); tt = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) + 0.1 * np.sin(2 * np.pi * 3.98 * f * tt)) * np.exp(-tt / 0.32)
        x *= np.minimum(1, tt / 0.004)
        out += [x, np.zeros(int(gap * SR))]
    return np.concatenate(out + [np.zeros(int(0.5 * SR))])


def hum(notes, base=118):
    """a closed-mouth hummed lullaby: a voiced 'mm' (nasal formant), legato, a slow vibrato, breath between phrases"""
    out = []
    for semis, d in notes:
        f = base * 2 ** (semis / 12); n = int(d * SR); tt = np.arange(n) / SR
        fr = f * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * tt) * np.minimum(1, tt / 0.3))
        ph = 2 * np.pi * np.cumsum(fr) / SR
        x = sum(np.sin(k * ph) / k ** 1.3 for k in range(1, 16))
        x = bp(x, 160, 520, 2) * 1.5 + lp(x, 320) * 0.9 + 0.02 * bp(rng.standard_normal(n), 400, 3000)
        x *= np.minimum(1, tt / 0.08) * np.minimum(1, (d - tt) / 0.12)
        out.append(x)
    return np.concatenate(out)


def norm(a, peak=0.9): return a / (np.abs(a).max() + 1e-9) * peak


# ---- Brindle
br = trim(tiktok('brindle', "Bridges don't last here.", 'en_us_006'))
sf.write(OUT / 'brindle.wav', norm(tempo(br, 0.94)).astype(np.float32), SR)

# ---- the mayor by day: the tape, with the skip on "res-resident"
day = trim(tiktok('mayor_day', 'Good morning, resident. Build the bridge.', 'en_uk_001'))
day = tempo(day, 0.9)   # soft, slow
W = words(day); print('mayor day words', W)
res = next(w for w in W if w[0].startswith('resident'))
a0 = int(res[1] * SR); syl = int(0.17 * SR)   # "res-" (whisper's word ends run short: a fixed syllable)
skip = day[a0:a0 + syl].copy(); skip *= np.minimum(1, np.linspace(6, 0, len(skip)))[:]   # the syllable cut off by the dropout
dropout = np.zeros(int(0.07 * SR))
spliced = np.concatenate([day[:a0], skip, dropout, day[a0:]])
nxt = next(w for w in W if w[0].startswith('build'))
cut_at = int(nxt[1] * SR) + len(skip) + len(dropout) - int(0.22 * SR)   # after "resident", before "build"
c1 = chime([523.25, 659.25, 783.99, 1046.5])
full = np.concatenate([pa(c1, hiss=True) * 0.55, pa(spliced)])
cut = np.concatenate([pa(c1, hiss=True) * 0.55, pa(spliced[:cut_at] * np.r_[np.ones(cut_at - int(0.08 * SR)), np.linspace(1, 0, int(0.08 * SR))])])
sf.write(OUT / 'mayor_day.wav', norm(full).astype(np.float32), SR)
sf.write(OUT / 'mayor_cut.wav', norm(cut).astype(np.float32), SR)
sf.write(OUT / 'mayor_day_dry.wav', norm(spliced).astype(np.float32), SR)

# ---- the mayor at night: live and close, the hum then "yes, yes."
yes = trim(tiktok('mayor_yes', 'Yes, yes.', 'en_uk_001'))
yes = tempo(yes, 0.82)
yes = lp(hp(yes, 120), 7000) * 0.8 + 0.06 * lp(rng.standard_normal(len(yes)), 900) * np.abs(yes).max() * 0   # breathy, no hiss
lull = hum([(0, 0.55), (-3, 0.45), (-5, 0.8), (0.0, 0.0001), (-7, 0.5), (-5, 0.45), (-8, 0.95)])
night = np.concatenate([norm(lull, 0.55), np.zeros(int(0.35 * SR)), norm(yes, 0.8)])
night = 0.82 * night + 0.18 * pa(night, hiss=False)   # through the horn, but clean: live
sf.write(OUT / 'mayor_night.wav', norm(night).astype(np.float32), SR)

# the falling curfew chime for the mix
sf.write(OUT / 'chime_up.wav', norm(pa(c1, hiss=True)).astype(np.float32), SR)
sf.write(OUT / 'chime_down.wav', norm(pa(chime([1046.5, 783.99, 659.25, 523.25]), hiss=False)).astype(np.float32), SR)
for f in ('brindle', 'mayor_day', 'mayor_cut', 'mayor_night'):
    print(f, round(len(load(OUT / f'{f}.wav')) / SR, 2), 's')
