#!/usr/bin/env python3
"""isleR01: the Roblox library audio the mix uses (free Creator Store audio, ProSoundEffects) -> build/isleR01/sfx. The old
series' cached copies (build/isle01|isle02/sfx) are reused; anything missing comes through crash-sandbox's rbx_fetch (the key is
read there and never printed).
    python tools/isleR01/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
C = pathlib.Path('build/isleR01/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'sealap': 9120572331,     # small waves lapping: the dock, the point
    'birds': 9112831284,      # daytime birds
    'knock': 138990412937492, # knocking: the coconut on the rock, the lamp crate
    'splash': 9120585252,     # into water: the coconut, the plane's floats
    'wind': 6544555787,       # the plane's slipstream, the point's breeze
    'crickets': 9112764546,   # dusk
    'forest': 7274920568,     # the night bed outside the house
    'room': 9114828616,       # room tone: the house
    'step': 135037154891351,  # one step
    'creak': 9120839364,      # the cot
}
for k, i in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists():
        continue
    for old in ('isle02', 'isle01'):
        p = pathlib.Path(f'build/{old}/sfx/{k}.wav')
        if p.exists():
            shutil.copy2(p, wav); print('copied', k, 'from', old); break
    else:
        import rbx_fetch  # noqa: E402
        try:
            b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
            print('ok', k)
        except Exception as e:
            print('FAILED', k, i, str(e)[:120])
