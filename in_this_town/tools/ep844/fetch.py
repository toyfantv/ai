#!/usr/bin/env python3
"""ep844 (INV-044 "How You Invented the Microwave"): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects
ids from crash-sandbox's SoundPack.lua) into build/ep844/sfx with crash-sandbox's rbx_fetch (cached; the key is read there and
never printed), and copies shared clips from earlier episodes' caches.
    python tools/ep844/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep844/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'zap': 9114277757,          # electric zap: the arcs off the fork
    'zap2': 9114277402,
    'bigboom': 139900006476219, # the plasma ball
    'crash': 9116546593,        # metal crunch: the wall blocks landing
    'glass': 9114590297,        # the window going
    'tick': 98448773080489,     # one clock tick-tock: the oven timer
    'punch': 9120089181,        # a crisp metal click: keypad beeps' click, the box panels
    'ding': 9125485591,         # the desk-bell DING
    'yelp': 9125652432,         # a short male yelp: OW
    'fire': 135097195613949,    # fire whoosh: the blowtorches lighting
    'slam': 9114129572,         # a door slam: the steel box shutting
    'whoosh': 138890894929151,  # the fork toss
}
for k, i in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists(): continue
    for src in ['build/ep807/sfx', 'build/ep776/sfx']:
        s = pathlib.Path(src) / f'{k}.wav'
        if k in ('whoosh', 'punch') and s.exists(): shutil.copy2(s, wav); break
    if wav.exists(): continue
    try:
        b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
        print('ok', k)
    except Exception as e:
        print('FAILED', k, i, str(e)[:120])
for src in ['build/ep807/sfx', 'build/ep776/sfx', 'build/ep771/sfx', 'build/ep769/sfx']:
    for k in ['room', 'swish', 'clink', 'thud', 'crumple', 'poof', 'latch', 'scrape', 'steam', 'sizzle', 'dishes', 'birds', 'sparkle']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
