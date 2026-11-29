#!/usr/bin/env python3
"""ep766: fetches the Roblox audio the mix uses (free Creator Store audio, ProSoundEffects library) into build/ep766/sfx
with crash-sandbox's rbx_fetch (cached; the key is read there and never printed).
    python tools/ep766/fetch.py"""
import pathlib, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep766/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'tick': 98448773080489,    # clock tick-tock: the spine
    'splash': 9120585252,      # something big into the water: the drop
    'harbor': 9112791278,      # water against the quay, gulls: the terrace bed
    'lap': 9120572331,         # small waves slapping
    'sparkle': 9119447936,     # bell-tree shimmer: the glitter scales
    'boomd': 9125404320,       # deep distant boom: the eclipse
    'clothes': 106447205440153,  # cloth rustle: the umbrella canopy
    'click': 9070807695,       # a switch click: the heater's igniter
    'ding': 9125485591,        # desk-bell ding (TV row change, soft)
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
