#!/usr/bin/env python3
"""ep776 (UNH-016): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects library ids from crash-sandbox's
SoundPack.lua) into build/ep776/sfx with crash-sandbox's rbx_fetch (cached; the key is read there and never printed), and copies
the shared clips from ep769 / ep771's caches.
    python tools/ep776/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep776/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'shutter': 9113678359,     # camera shutter: the photo / the retake
    'birds': 9112831284,       # morning bird chorus: the jungle and the field
    'insects': 9112764546,     # crickets: the jungle's insect bed
    'polar': 6544555787,       # howling wind: Antarctica
    'whoosh': 138890894929151, # a body thrown through the air: the vice-principal
    'draw': 5752235534,        # sword unsheathe: the samurai draws
    'roar': 133651202885353,   # a roar: the T-rex (short, pitched up)
    'bonk': 132937320140224,   # a cartoon bonk: the noodle on the helmet
    'groan': 9126149486,       # a ship's hull groaning: the ghost ship
    'punch': 9120089181,       # ticket punch: the raffle ticket
    'stepg': 135037154891351,  # a step on grass
    'town': 9112874053,        # quiet small town: the playing field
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
for src in ['build/ep771/sfx', 'build/ep769/sfx']:
    for k in ['pop', 'sparkle', 'riser', 'swish', 'swing', 'step', 'clink', 'ding', 'thud', 'creak_s', 'crumple', 'poof', 'wind', 'crowd', 'room', 'bell', 'boom', 'boomd', 'fire']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
