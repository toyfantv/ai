#!/usr/bin/env python3
"""The Island That Keeps Me, the reboot (ISLE-R01..R06): the shared voice + sound helpers every episode's voices.py / mix.py
imports (sys.path.insert(0, 'tools/isler'); import sound as S).

  S.eleven(outdir, name, text, voice)   ElevenLabs (OpenRouter, eleven-v4): the series' voices, S.VOICES (young, by gender;
                                        the user 2026-12-01: no TikTok voices). Cached in build/tts_cache.
  S.tiktok(outdir, name, text, voice)   (old, not used since 12-01) TikTok TTS through crash-sandbox tools/tts.py (proxy first, then the other routes; the
                                        session cookie is never printed), cached as <outdir>/raw/<name>.mp3 (--fresh re-asks)
  S.mayor_tape(text, outdir)            the mayor's DAY voice through the palm PA: VOICES['mayor'] (ElevenLabs), slow, band-limited, tape hiss
                                        and wow, the four rising chime notes first, and the tape SKIP on "res-resident" (the
                                        first syllable of "resident" played twice with a dropout: a real skip, never a spoken
                                        ellipsis). Returns (full, dry) arrays.
  S.chime(up=True)                      the PA's four notes (rising = morning, falling = lights out at eight), through the horn
  S.pa(a, hiss=True)                    any clip through the palm-tree horn
  S.words(a)                            faster_whisper word timings (checks: no "dot" anywhere, the skip landed)
No "..." ever goes to a TTS (the user, 2026-11-29): S.tiktok asserts it.

    PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/<ep>/voices.py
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
FRESH = '--fresh' in sys.argv
rng = np.random.default_rng(1201)
UP = [523.25, 659.25, 783.99, 1046.5]          # the chime: C E G C, the same four notes every episode
DOWN = UP[::-1]


def load(p, sr=SR):
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(np.float64)


def save(p, a, peak=0.9):
    pathlib.Path(p).parent.mkdir(parents=True, exist_ok=True)
    sf.write(p, norm(a, peak).astype(np.float32), SR)


def norm(a, peak=0.9): return a / (np.abs(a).max() + 1e-9) * peak


def tiktok(outdir, name, text, voice):
    assert '..' not in text and '\u2026' not in text, text   # no spoken ellipsis, ever
    raw = pathlib.Path(outdir) / 'raw'; raw.mkdir(parents=True, exist_ok=True)
    mp3 = raw / f'{name}.mp3'
    if FRESH or not mp3.exists():
        print(name, 'via', farm_tts.tiktok(text, voice, mp3))
    return load(mp3)


# the series' character voices (the user, 2026-12-01: "more natural sounding ElevenLabs voices, don't use any of the Tiktok
# voices. Use young voices only"): ElevenLabs library voices, all young, gender-matched, none of them Antoni (the narrator's)
VOICES = {
    'noa': 'cgSgspJ2msm6clMCkdW9',      # Jessica: young American woman, playful, warm
    'celeste': 'XB0fDUnXU5powFXDhCwa',  # Charlotte: young woman, polished, clipped
    'milo': 'IKne3meq5aSn9XLyUdCD',     # Charlie: young Australian man, casual, friendly
    'tyler': 'TX3LPaxmHKxFdv7VOQHJ',    # Liam: young American man (ep3+)
    'pilot': 'bVMeCyTHy58xNoL34h3p',    # Jeremy: young man, excited (the dodo pilot)
    'mayor': 'bIHbv24MWmeRgasZH58o',    # Will: young man, soft and chill, slowed through the palm PA
}
EL_MODEL = 'elevenlabs/eleven-v4'


def eleven(outdir, name, text, voice, tag='', take=0, model=EL_MODEL):
    """ElevenLabs through OpenRouter (itt-renderer tools/tts.py: the key from the env / ~/.env, never printed; mp3s cached in
    build/tts_cache by voice + text + take). `voice` = a VOICES key or a voice id; `tag` = an eleven-v4 audio tag like [softly]."""
    assert '..' not in text and '…' not in text, text   # no spoken ellipsis, ever
    import importlib.util   # the renderer's tools/tts.py (a crash-sandbox `tts` is already imported under that name)
    sp = importlib.util.spec_from_file_location('itt_tts', pathlib.Path(__file__).resolve().parents[1] / 'tts.py')
    itt_tts = importlib.util.module_from_spec(sp); sp.loader.exec_module(itt_tts)
    o = {'model': model, 'voice': VOICES.get(voice, voice)}
    data = itt_tts.OpenRouterTTS().raw(o, (tag + ' ' + text).strip(), take)
    raw = pathlib.Path(outdir) / 'raw'; raw.mkdir(parents=True, exist_ok=True)
    (raw / f'{name}_el.mp3').write_bytes(data)
    return load(raw / f'{name}_el.mp3')


def trim(a, th=0.01, pad=0.03):
    i = np.where(np.abs(a) > th)[0]
    return a[max(0, i[0] - int(pad * SR)): i[-1] + int(pad * SR)] if len(i) else a


def bp(a, lo, hi, o=4): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a)
def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a)
def hp(a, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), a)


def tempo(a, k, tmp=None):
    """slower / faster without the pitch (ffmpeg atempo)"""
    import tempfile
    p = tmp or pathlib.Path(tempfile.gettempdir()) / '_isler_t.wav'; sf.write(p, a.astype(np.float32), SR)
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-af', f'atempo={k}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).astype(np.float64)


_WM = None


def words(a):
    global _WM
    import tempfile
    from faster_whisper import WhisperModel
    p = pathlib.Path(tempfile.gettempdir()) / '_isler_w.wav'; sf.write(p, a.astype(np.float32), SR)
    _WM = _WM or WhisperModel('small.en', device='cpu', compute_type='int8')
    segs, _ = _WM.transcribe(str(p), word_timestamps=True, language='en')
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


def chime_raw(notes, d=0.34, gap=0.04, tail=0.5):
    """the four-note PA chime (a soft vibraphone-like tone): notes in Hz"""
    out = []
    for f in notes:
        n = int(d * SR); tt = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) + 0.1 * np.sin(2 * np.pi * 3.98 * f * tt)) * np.exp(-tt / 0.32)
        x *= np.minimum(1, tt / 0.004)
        out += [x, np.zeros(int(gap * SR))]
    return np.concatenate(out + [np.zeros(int(tail * SR))])


def chime(up=True, hiss=None):
    """rising (morning) through the horn with the tape hiss; falling (lights out) clean"""
    return pa(chime_raw(UP if up else DOWN), hiss=up if hiss is None else hiss)


CHIME_NOTE = 0.38   # one note + its gap (s): the heads turn on note 1, at the clip's start


def mayor_tape(outdir, text='Good morning, resident. Welcome home.', name='mayor_day', speed=0.9, skip_word='resident'):
    """-> (full, dry): the rising chime then the tape: the mayor's ElevenLabs voice (VOICES['mayor']), slow, the skip on the
    first syllable of `skip_word`"""
    day = trim(eleven(outdir, name, text, 'mayor', tag='[calm, warm]'))
    day = tempo(day, speed)
    W = words(day); print(name, 'words', W)
    res = next(w for w in W if w[0].startswith(skip_word[:5]))
    a0 = int(res[1] * SR); syl = int(0.17 * SR)            # "res-" (whisper's word ends run short: a fixed syllable)
    skip = day[a0:a0 + syl].copy(); skip *= np.minimum(1, np.linspace(6, 0, len(skip)))   # cut off by the dropout
    spliced = np.concatenate([day[:a0], skip, np.zeros(int(0.07 * SR)), day[a0:]])
    full = np.concatenate([pa(chime_raw(UP), hiss=True) * 0.55, pa(spliced)])
    return full, spliced


def check_no_dot(a, label):
    """whisper must not hear 'dot' (a spoken ellipsis) anywhere"""
    W = words(a); txt = ' '.join(w[0] for w in W)
    assert 'dot' not in txt.split(), (label, txt)
    return txt
