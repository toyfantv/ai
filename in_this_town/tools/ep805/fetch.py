#!/usr/bin/env python3
"""ep805 (INV-014): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects ids, as crash-sandbox's
SoundPack.lua and earlier episodes) into build/ep805/sfx with crash-sandbox's rbx_fetch (cached; the key is read there, never
printed), and copies shared clips from earlier episodes' caches.
    python tools/ep805/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep805/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'birds': 9112831284,       # morning birds: the backyard
    'town': 9112874053,        # quiet small town air
    'knock': 138990412937492,  # knocking: the deck's boards going on
    'creakw': 9120829478,      # wood creak: the trunk straining, the deck
    'crack': 9114858583,       # a large block cracking (pitched down): the trunk bursts
    'rumb1': 9112775165,       # rumble: the town lifting
    'rumb2': 9112775181,
    'deep': 9125484367,        # deep boom
    'debris': 9118586292,      # rubble debris: fertilizer, the plate's earth, the blast's planks
    'wood': 9120961933,        # wood hit
    'whoosh': 138890894929151, # a body thrown through the air: the neighbour
    'whrise': 9120733055,      # whoosh rise: the trunk shooting up
    'bigboom': 139900006476219,# big fireball explosion
    'nuke': 8631442563,        # a heavier explosion tail
    'fire': 135097195613949,   # fire whoosh after the blast
    'wind': 6544555787,        # howling wind: above the clouds
    'thud': 9113480915,        # body fall: the sack, the seed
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
for src in ['build/ep771/sfx', 'build/ep769/sfx', 'build/ep776/sfx']:
    for k in ['pop', 'sparkle', 'riser', 'swish', 'swing', 'clink', 'ding', 'poof', 'crumple', 'latch', 'scrape']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
