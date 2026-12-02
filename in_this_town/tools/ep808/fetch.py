#!/usr/bin/env python3
"""ep808 (UNH-019 "Your GPS Has Had Enough"): the Roblox audio for the mix (free Creator Store / ProSoundEffects ids, as
crash-sandbox's SoundPack.lua) fetched into build/ep808/sfx with crash-sandbox's rbx_fetch (cached; the key is read there,
never printed), plus clips copied from earlier episodes' caches. The car horn, the satnav chime and the indicator are
synthesised in mix.py (a plain two-tone horn: never the banned klaxons).
    python tools/ep808/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep808/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'lap': 9120572331,         # water lapping: the lake shore
    'rev': 79422194935865,     # engine rev: the swerve, the battle drive
    'screech': 8763693960,     # tyre screech: the swerve
    'shout1': 9125905021,      # real yells: the knights
    'shout2': 9125905831,
    'creakd': 9120839364,      # a door slowly opening: the car door by itself
    'shing': 5752235534,       # a sword drawn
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
COPY = {'build/ep774/sfx': ['clang1', 'clang2', 'crash', 'glass', 'crowd', 'whoosh1', 'whoosh2', 'thud', 'wind', 'thunder'],
        'build/ep775/sfx': ['splash', 'bubbles', 'boomd', 'swish', 'poof'],
        'build/ep805/sfx': ['birds', 'town', 'creakw', 'wood', 'debris', 'deep', 'whrise', 'fire', 'ding'],
        'build/ep776/sfx': ['stepg', 'room']}
for src, ks in COPY.items():
    for k in ks:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
