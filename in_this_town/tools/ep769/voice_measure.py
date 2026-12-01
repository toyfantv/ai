#!/usr/bin/env python3
"""Measure a narrator by ear-equivalent numbers: pitch (median F0, spread in semitones = how flat), pace (words a second
while speaking, from faster-whisper word times), pauses, and timbre (spectral centroid and the 1-4 kHz / 0-1 kHz balance
of voiced frames = how bright / chesty).
    python tools/ep769/voice_measure.py <wav|mp4> [more...] [--secs 40]
Prints one line per file. Reference audio is only measured here, never used to clone or train a voice.
"""
import re, subprocess, sys
import numpy as np

SR = 16000


def load(p, secs):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-t', str(secs), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def f0_track(a, lo=60, hi=320):
    """a plain normalised-autocorrelation pitch per 40 ms frame (10 ms hop); voiced when the peak > 0.55 and the frame is loud"""
    n, hop = int(0.04 * SR), int(0.01 * SR)
    rms_all = np.sqrt(np.mean(a ** 2)) + 1e-9
    out = []
    for i in range(0, len(a) - n, hop):
        x = a[i:i + n] - np.mean(a[i:i + n])
        r = np.sqrt(np.mean(x ** 2))
        if r < 0.5 * rms_all: out.append(np.nan); continue
        c = np.correlate(x, x, 'full')[n - 1:]
        c = c / (c[0] + 1e-9)
        k0, k1 = SR // hi, SR // lo
        k = k0 + int(np.argmax(c[k0:k1]))
        out.append(SR / k if c[k] > 0.55 else np.nan)
    return np.array(out)


def timbre(a, f0):
    n, hop = 1024, int(0.01 * SR)
    win = np.hanning(n)
    cents, tilts = [], []
    for j, f in enumerate(f0):
        if np.isnan(f): continue
        i = j * hop
        if i + n > len(a): break
        s = np.abs(np.fft.rfft(a[i:i + n] * win)) ** 2
        fr = np.fft.rfftfreq(n, 1 / SR)
        cents.append(np.sum(fr * s) / (np.sum(s) + 1e-12))
        lo = np.sum(s[(fr > 80) & (fr < 1000)]); mid = np.sum(s[(fr > 1000) & (fr < 4000)])
        tilts.append(10 * np.log10((mid + 1e-12) / (lo + 1e-12)))
    return float(np.median(cents)), float(np.median(tilts))


WH = None
def words(p, secs):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('small', device='cpu', compute_type='int8')
    segs, _ = WH.transcribe(p, language='en', word_timestamps=True, clip_timestamps=[0, secs], vad_filter=False)
    return [(w.start, w.end, w.word) for s in segs for w in s.words]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    secs = 40
    if '--secs' in sys.argv: secs = float(sys.argv[sys.argv.index('--secs') + 1])
    for p in args:
        a = load(p, secs)
        f0 = f0_track(a)
        v = f0[~np.isnan(f0)]
        v = v[(v > np.percentile(v, 5)) & (v < np.percentile(v, 95))]
        med = float(np.median(v)); st = 12 * np.log2(v / med)
        cent, tilt = timbre(a, f0)
        w = words(p, secs)
        if len(w) > 3:
            gaps = np.array([w[i + 1][0] - w[i][1] for i in range(len(w) - 1)])
            speak = (w[-1][1] - w[0][0]) - np.sum(gaps[gaps > 0.35])
            wps = len(w) / speak
            pauses = int(np.sum(gaps > 0.35))
        else:
            wps, pauses = float('nan'), 0
        name = re.sub(r'.*[\\/]((?:[^\\/]+[\\/])?[^\\/]+)$', r'\1', p)
        print(f'{name:60s} F0 {med:5.1f} Hz  spread {np.std(st):4.2f} st  pace {wps:4.2f} w/s ({len(w)} words, {pauses} pauses>0.35s)  '
              f'centroid {cent:6.0f} Hz  mid/low {tilt:+5.1f} dB', flush=True)


if __name__ == '__main__':
    main()
