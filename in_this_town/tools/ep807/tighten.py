#!/usr/bin/env python3
"""ep807: tightens the narration to the script's 30-36 s after narr.py: the breath gaps inside each shouted line (>0.14 s) cut to
0.09 s, the longer lines (4+ words) a further atempo x1.045 (x1.10 from narr.py -> about x1.15 overall, the narrator ceiling),
and the pauses between lines trimmed in the episode file. The untouched takes are kept in build/ep807/narr_raw.
Line 2 stays as narr.py made it (any extra tightening makes Whisper hear "a POT" as "apart"); line 15's raw copy is narr.py's
take 0 (take 1 slurred "Boil the" into "Boils a"), written there by hand on 12-02.
    python tools/ep807/tighten.py"""
import importlib.util, json, os, shutil, sys
import soundfile as sf
spec = importlib.util.spec_from_file_location('n', 'tools/ep807/narr.py'); n = importlib.util.module_from_spec(spec); spec.loader.exec_module(n)
EPF = 'episodes/ep807_how_to_boil_an_egg.json'; RAW = 'build/ep807/narr_raw'; os.makedirs(RAW, exist_ok=True)
ep = json.load(open(EPF, encoding='utf8')); tot = 0.0
for i, ln in enumerate(ep['lines']):
    p = ln['audio']; r = f'{RAW}/{os.path.basename(p)}'
    if not os.path.exists(r): shutil.copy2(p, r)
    a, sr = sf.read(r, dtype='float32'); assert sr == n.SR
    if i == 2: b = a
    else:
        b = n.squeeze(a, keep=0.09, longer=0.14, thr_db=-38)
        if len(ln['speak'].split()) >= 4: b = n.stretch(b, 1.045)
    sf.write(p, b, sr); tot += len(b) / sr
    ln['pause'] = round(min(ln['pause'], 0.12) if ln['pause'] < 0.25 else 0.2, 2)
    print(f"{i:2d} {len(a) / sr:5.2f} -> {len(b) / sr:5.2f}s  pause {ln['pause']}  {ln['speak']}")
json.dump(ep, open(EPF, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(f"spoken {tot:.2f}s, about {ep['lead_in'] + tot + sum(l['pause'] for l in ep['lines']) + ep['tail']:.2f}s in all")
