#!/usr/bin/env python3
"""ep844: tightens the narration after narr.py (ep807's tighten): breath gaps inside a line over 0.14 s cut to 0.09 s, and the lines
narr.py left at native speed a further atempo (waveform splicing, never rubberband) so no line goes past x1.10 overall. The
untouched takes stay in build/ep844/narr_raw.
    python tools/ep844/tighten.py"""
import importlib.util, json, os, shutil
import soundfile as sf
spec = importlib.util.spec_from_file_location('n', 'tools/ep844/narr.py'); n = importlib.util.module_from_spec(spec); spec.loader.exec_module(n)
EPF = 'episodes/ep844_how_you_invented_the_microwave.json'; RAW = 'build/ep844/narr_raw'; os.makedirs(RAW, exist_ok=True)
EXTRA = {1: 1.06, 2: 1.06, 5: 1.06, 6: 1.07, 7: 1.05}   # narr.py's tempo was x1.00 / x1.028 on these
ep = json.load(open(EPF, encoding='utf8')); tot = 0.0
for i, ln in enumerate(ep['lines']):
    p = ln['audio']; r = f'{RAW}/{os.path.basename(p)}'
    if not os.path.exists(r): shutil.copy2(p, r)
    a, sr = sf.read(r, dtype='float32')
    b = n.squeeze(a, keep=0.09, longer=0.14, thr_db=-38)
    if i in EXTRA: b = n.stretch(b, EXTRA[i])
    sf.write(p, b, sr); tot += len(b) / sr
    print(f"{i:2d} {len(a) / sr:5.2f} -> {len(b) / sr:5.2f}s {len(ln['text'].split()) / (len(b) / sr):4.2f} w/s  {ln['speak']}")
ep['tail'] = 1.0
json.dump(ep, open(EPF, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(f"spoken {tot:.2f}s, about {ep['lead_in'] + tot + sum(l['pause'] for l in ep['lines']) + ep['tail']:.2f}s in all")
