#!/usr/bin/env python3
"""GHOST-02 (ep602): the ghost's lines are Sofia's own takes, placed in the night. Run after tts.py (it rewrites the timeline).
Each line whose fx is one of ours gets a processed copy in build/ep602/vfx/ and the timeline points at it; audio2.py adds an
fx it doesn't know as it is. river: her voice from across the water (far, wide, wet); outside: through the window glass;
mimicriver: the woman, close now, with something a hair behind the voice; door: from behind Sofia's shut door."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample
D = 'build/ep602'; TLP = f'{D}/timeline.json'; TL = json.load(open(TLP, encoding='utf8')); os.makedirs(f'{D}/vfx', exist_ok=True)
def bp(a, lo, hi, sr, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=sr, output='sos'), a)
def verb(a, sr, t, wet, seed=602):
    r = np.random.default_rng(seed); n = int(t * sr); ir = r.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); ir = bp(ir, 200, 6000, sr)
    w = np.convolve(a, ir)[: len(a) + n]; w = np.pad(w, (0, len(a) + n - len(w))); w /= np.max(np.abs(w)) + 1e-9; d = np.pad(a, (0, n)); d /= np.max(np.abs(d)) + 1e-9
    return d * (1 - wet) + w * wet
def ghost(a, sr, k=0.22, rate=0.982, dl=0.022):
    y = resample(a, int(len(a) / rate)); y = np.concatenate([np.zeros(int(dl * sr)), y]); n = max(len(a), len(y))
    return np.pad(a, (0, n - len(a))) + np.pad(y, (0, n - len(y))) * k
FX = {'river': lambda a, sr: verb(bp(a, 240, 5200, sr), sr, 1.9, 0.42),
      'outside': lambda a, sr: verb(bp(a, 320, 3900, sr), sr, 1.3, 0.3),
      'mimicriver': lambda a, sr: verb(ghost(bp(a, 200, 6500, sr), sr), sr, 1.6, 0.34),
      'door': lambda a, sr: verb(ghost(bp(a, 180, 2400, sr), sr, 0.18), sr, 0.7, 0.22)}
n = 0
for i, ln in enumerate(TL['lines']):
    fx = ln.get('fx')
    if fx not in FX: continue
    src = ln.get('src_file') or ln['file']; a, sr = sf.read(src)
    if a.ndim > 1: a = a.mean(1)
    y = FX[fx](a, sr); y = y / (np.max(np.abs(y)) + 1e-9) * 0.8
    out = f'{D}/vfx/line_{i:02d}_{fx}.wav'; sf.write(out, y.astype(np.float32), sr)
    ln['src_file'] = src; ln['file'] = out; n += 1
json.dump(TL, open(TLP, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(n, 'lines placed')
