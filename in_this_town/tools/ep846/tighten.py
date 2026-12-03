#!/usr/bin/env python3
"""ep846: tightens the narration after narr.py: breath gaps inside lines (>0.14 s) cut to 0.09 s, the slower lines (1, 3: under
3 words a second) a further atempo x1.045 (x1.10 from narr.py -> about x1.15 overall, the narrator ceiling), pauses between lines
trimmed. The untouched takes stay in build/ep846/narr_raw.
    python tools/ep846/tighten.py"""
import importlib.util, json, os, shutil
import soundfile as sf
spec = importlib.util.spec_from_file_location('n', 'tools/ep846/narr.py'); n = importlib.util.module_from_spec(spec); spec.loader.exec_module(n)
EPF = 'episodes/ep846_how_you_invented_the_car_airbag.json'; RAW = 'build/ep846/narr_raw'; os.makedirs(RAW, exist_ok=True)
ep = json.load(open(EPF, encoding='utf8')); tot = 0.0
for i, ln in enumerate(ep['lines']):
    p = ln['audio']; r = f'{RAW}/{os.path.basename(p)}'
    if not os.path.exists(r): shutil.copy2(p, r)
    a, sr = sf.read(r, dtype='float32'); assert sr == n.SR
    b = n.squeeze(a, keep=0.09 if i != 7 else 0.2, longer=0.14 if i != 7 else 0.3, thr_db=-38)
    if i in (1, 3): b = n.stretch(b, 1.045)
    sf.write(p, b, sr); tot += len(b) / sr
    ln['pause'] = round(min(ln['pause'], 0.1), 2) if i != 6 else 0.25
    print(f"{i:2d} {len(a) / sr:5.2f} -> {len(b) / sr:5.2f}s  pause {ln['pause']}  {ln['speak']}")
json.dump(ep, open(EPF, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(f"spoken {tot:.2f}s, about {ep['lead_in'] + tot + sum(l['pause'] for l in ep['lines']) + ep['tail']:.2f}s in all")
