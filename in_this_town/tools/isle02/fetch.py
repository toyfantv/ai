#!/usr/bin/env python3
"""isle02: the Roblox library audio the mix uses (free Creator Store audio, ProSoundEffects) -> build/isle02/sfx. ep1's cached
copies are reused; anything missing comes through crash-sandbox's rbx_fetch (the key is read there and never printed).
    python tools/isle02/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
C = pathlib.Path('build/isle02/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'sealap': 9120572331,     # small waves lapping: under the stream, the sea far off
    'birds': 9112831284,      # morning birds
    'knock': 138990412937492, # knocking: his hammer, the planks
    'splash': 9120585252,     # into water: the planks dropping off the bridge
    'thud': 9113480915,       # body fall: the sledgehammer hit
    'boomd': 9125404320,      # deep boom under the hit
    'wind': 6544555787,       # the swing's whoosh layer
    'crickets': 9112764546,   # night
    'forest': 7274920568,     # night forest bed
    'room': 9114828616,       # room tone: the tent
    'step': 135037154891351,  # one step on grass
    'creak': 9120839364,      # creak: the crowbars, the cart, the cot
}
for k, i in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists():
        continue
    ep1 = pathlib.Path(f'build/isle01/sfx/{k}.wav')
    if ep1.exists():
        shutil.copy2(ep1, wav); print('copied', k); continue
    import rbx_fetch  # noqa: E402
    try:
        b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
        print('ok', k)
    except Exception as e:
        print('FAILED', k, i, str(e)[:120])
