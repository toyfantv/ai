#!/usr/bin/env python3
"""ep846 (INV-046 "How You Invented the Car Airbag"): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects ids
from crash-sandbox's SoundPack.lua) into build/ep846/sfx with crash-sandbox's rbx_fetch (cached; the key is read there and never
printed), and copies shared clips from earlier episodes' caches.
    python tools/ep846/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep846/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'screech': 8763693960,      # tyre screech: the brakes
    'screech2': 84068277750091,
    'bonk': 132937320140224,    # a hollow bonk: the forehead on the wheel
    'oof': 17755696142,         # the classic oof (comedy shorts: short yelps)
    'thud': 9113480915,         # impact thud
    'cushion': 9120396833,      # a cushion flop: the pillow, the bag catch
    'steam': 4772620521,        # a hiss: the late bag, the vents, the deflating mega-bag
    'steam2': 8585781328,
    'click': 9120089181,        # a crisp metal click: the sensor
    'pop': 9113263649,          # a pop: the igniter
    'whoosh': 138890894929151,  # whoosh: the gas, the flight
    'spin': 79436225943098,     # the doors spinning off
    'bigboom': 139900006476219, # the cannon boom
    'boom2': 126462172690929,
    'boing': 2772396665,        # the rubber bounce
    'glass_tap': 9119918881,    # the cart's tink
    'ding': 9125485591,
    'gulp': 120043778768093,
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
for src in ['build/ep807/sfx', 'build/ep776/sfx', 'build/ep771/sfx', 'build/ep769/sfx']:
    for k in ['swish', 'swing', 'clink', 'room', 'crumple', 'poof', 'boomd', 'tick', 'latch', 'scrape']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
