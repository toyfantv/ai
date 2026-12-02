#!/usr/bin/env python3
"""ep812 (ORIG-003 Your Planet Is Losing Air): gathers the real-sounding clips the mix uses into build/ep812/sfx from earlier
episodes' caches (free Creator Store / ProSoundEffects audio fetched there with crash-sandbox's rbx_fetch), fetching any
missing id with rbx_fetch (the key is read there, never printed).
    python tools/ep812/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
C = pathlib.Path('build/ep812/sfx'); C.mkdir(parents=True, exist_ok=True)
COPY = {  # name: (source episodes in order)
    'birds': ['ep805'], 'town': ['ep805'], 'wind': ['ep805'], 'rumb1': ['ep805'], 'rumb2': ['ep805'], 'deep': ['ep805'],
    'debris': ['ep805'], 'whrise': ['ep805'], 'bigboom': ['ep805'], 'nuke': ['ep805'], 'fire': ['ep805'], 'knock': ['ep805'],
    'crack': ['ep805'], 'creakw': ['ep805'], 'whoosh': ['ep805'], 'swish': ['ep805'], 'clink': ['ep805'], 'latch': ['ep805'],
    'sparkle': ['ep805'], 'riser': ['ep805'], 'thud': ['ep805'], 'scrape': ['ep805'], 'ding': ['ep805'], 'pop': ['ep805'],
    'clang1': ['ep808', 'ep774'], 'clang2': ['ep808', 'ep774'], 'steam': ['ep771', 'ep775'], 'thunder': ['ep808', 'ep774'],
    'crickets': ['ep763', 'ep772'], 'whoosh1': ['ep808'], 'whoosh2': ['ep808'], 'ice1': ['ep774'], 'ice2': ['ep774'],
    'tap': ['ep774'], 'boing': ['ep774'],
}
for k, srcs in COPY.items():
    if (C / f'{k}.wav').exists(): continue
    for e in srcs:
        s = pathlib.Path(f'build/{e}/sfx/{k}.wav')
        if s.exists(): shutil.copy2(s, C / f'{k}.wav'); break
    else: print('MISSING', k)
print(sorted(p.stem for p in C.glob('*.wav')))
