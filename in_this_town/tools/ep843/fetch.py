#!/usr/bin/env python3
"""ep843 (INV-043 How You Invented the Revolving Door): gathers the clips the mix uses into build/ep843/sfx from earlier
episodes' caches (free Creator Store / ProSoundEffects audio fetched there by rbx_fetch).
    python tools/ep843/fetch.py"""
import pathlib, shutil
C = pathlib.Path('build/ep843/sfx'); C.mkdir(parents=True, exist_ok=True)
NEED = ['oof', 'yelp', 'glass', 'glassbig', 'door_slam', 'wind', 'fire', 'ice2', 'metal', 'clang1', 'clang2', 'room', 'spin',
        'whoosh1', 'whoosh2', 'boomd', 'crash', 'thud', 'poof', 'clink', 'scratch', 'latch', 'latch2', 'punch', 'swish', 'riser',
        'ding', 'whrise', 'deep', 'debris', 'sparkle', 'pop', 'knock', 'town', 'rumb1', 'bigboom']
srcs = sorted(pathlib.Path('build').glob('ep*/sfx'))
for k in NEED:
    if (C / f'{k}.wav').exists(): continue
    hit = next((s / f'{k}.wav' for s in srcs if (s / f'{k}.wav').exists() and s != C), None)
    if hit: shutil.copy2(hit, C / f'{k}.wav')
    else: print('MISSING', k)
print(sorted(p.stem for p in C.glob('*.wav')))
