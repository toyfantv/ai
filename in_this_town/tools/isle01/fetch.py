#!/usr/bin/env python3
"""isle01: fetches the Roblox library audio the mix uses (free Creator Store audio, ProSoundEffects) into build/isle01/sfx with
crash-sandbox's rbx_fetch (cached; the key is read there and never printed).   python tools/isle01/fetch.py"""
import pathlib, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/isle01/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'harbor': 9112791278,     # water against the shore, gulls: the beach
    'sealap': 9120572331,     # small waves lapping
    'birds': 9112831284,      # morning birds: the plaza
    'town': 9112874053,       # small town by day, under the plaza
    'knock': 138990412937492, # knocking: the ostriches' hammers (lowpassed, one knock each)
    'splash': 9120585252,     # a body into water: the strokes (cut short), the wave's break
    'thud': 9113480915,       # body fall: the rock
    'boomd': 9125404320,      # deep distant boom: the wave's weight
    'wind': 6544555787,       # howling wind: the wave's roar layer
    'crickets': 9112764546,   # the night hill
    'forest': 7274920568,     # night forest bed
    'room': 9114828616,       # room tone: inside the tent
    'step': 135037154891351,  # one step on grass
    'creak': 9120839364,      # door creak: the cot as he jolts up
    'bubbles': 9113604777,    # the wave pulling him under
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
