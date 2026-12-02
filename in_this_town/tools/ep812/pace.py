#!/usr/bin/env python3
"""ep812: bring fast narrator lines nearer the series pace (2.8-3.0 words/s) after tools/ep812/narr.py.

Antoni on eleven-v3-conversational came back at 4-5.7 words/s even at tempo 0.85. Rather than slow the voice further (it
drags), the pauses inside a line (at its commas and full stops) are lengthened, up to 0.38 s each, then a last gentle
atempo (no lower than 0.9) if the line is still fast. The first run keeps the original as line_NN_raw.wav; reruns start from it.
    python tools/ep812/pace.py
"""
import json, os, subprocess, shutil
import numpy as np
import soundfile as sf

SR = 44100
JSON = 'episodes/ep812_your_planet_is_losing_air.json'
TARGET, MAXGAP, MINT = 3.1, 0.38, 0.9


def gaps(a, k):
    """the k longest inner silences (k = the line's inner punctuation marks), in time order"""
    hop = int(SR * 0.01); n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    thr = max(rms.max() * 0.04, 1e-4); quiet = rms < thr
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if i > 5 and j < n - 5 and j - i >= 4: out.append((j - i, ((i + j) // 2) * hop))   # inner silence >= 40 ms
            i = j
        else: i += 1
    return sorted(c for _, c in sorted(out, reverse=True)[:k])


def atempo(a, t):
    sf.write('build/ep812/_p.wav', a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'build/ep812/_p.wav', '-af', f'atempo={t:.4f}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def main():
    ep = json.load(open(JSON, encoding='utf8'))
    for i, l in enumerate(ep['lines']):
        if l['voice'] != 'narrator': continue
        p = l['audio']; raw = p.replace('.wav', '_raw.wav')
        if not os.path.exists(raw): shutil.copy(p, raw)
        a, _ = sf.read(raw, dtype='float32'); words = len(l['speak'].split()); d0 = len(a) / SR
        if words < 4 or words / d0 <= TARGET + 0.1:
            sf.write(p, a, SR); print(f'{i:2d} {words / d0:4.2f} w/s  kept  {l["speak"]}'); continue
        need = words / TARGET - d0; g = gaps(a, sum(1 for w in l['speak'].split()[:-1] if w[-1] in ',.?!')); add = min(MAXGAP, need / len(g)) if g else 0
        if g:
            parts, last = [], 0
            for c in g: parts += [a[last:c], np.zeros(int(add * SR), np.float32)]; last = c
            a = np.concatenate(parts + [a[last:]])
        d1 = len(a) / SR
        if words / d1 > TARGET + 0.1: a = atempo(a, max(MINT, d1 * TARGET / words))
        sf.write(p, a, SR)
        print(f'{i:2d} {words / d0:4.2f} -> {words / (len(a) / SR):4.2f} w/s  {len(g)} gaps +{add:.2f}s  {l["speak"]}')


if __name__ == '__main__':
    main()
