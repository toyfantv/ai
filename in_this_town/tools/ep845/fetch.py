#!/usr/bin/env python3
"""ep845 (INV-045): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects ids) into build/ep845/sfx with
crash-sandbox's rbx_fetch (cached; the key is read there, never printed), and copies shared clips from earlier episodes.
    python tools/ep845/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep845/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'snap': 9117458008,        # plastic crack: the basket handle snaps
    'drill': 9117875538,       # power drill: casters onto the chair
    'clatter': 9118065714,     # rattling banging metal cart: forty chairs jam the entrance
    'rattle': 9116797024,      # metal rattle thick shake: the possessed wheel
    'roll': 9119092604,        # shopping cart roll: the casters cornering
    'rollby': 9119096873,      # shopping cart roll by: the shove across the lot
    'cartcrash': 9119089452,   # shopping cart crash: the slam-dunk into the corral
    'cart2': 9119088927,       # shopping cart bang: the nesting clacks
    'weld': 5724656469,        # welding
    'nitro': 88196296459887,   # nitrous burst: the launch
    'purge': 124426517852093,  # nitrous purge: the NOS hiss before ignition
    'kaching': 101396758527961,# cash register cha-ching: the quarter
}
for k, i in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists(): continue
    try:
        b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
        print('ok', k)
    except Exception as e:
        print('FAILED', k, i, str(e)[:120])
SHARED = {'build/ep842/sfx': ['oof'], 'build/ep774/sfx': ['whoosh1', 'clang1', 'clang2', 'crash'], 'build/ep805/sfx': ['bigboom', 'thud', 'pop', 'riser', 'swish', 'ding', 'whoosh'],
          'build/ep776/sfx': ['roar'], 'build/ep763/sfx': ['room', 'slam'], 'build/ep761/sfx': ['thud'], 'build/ep813/sfx': ['murmur'], 'build/ep808/sfx': ['screech'],
          'build/ep741/sfx': ['clink', 'boom'], 'build/ep805/sfx ': []}
for src, ks in SHARED.items():
    for k in ks:
        s = pathlib.Path(src.strip()) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
