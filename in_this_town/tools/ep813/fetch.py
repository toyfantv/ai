#!/usr/bin/env python3
"""ep813 (ORIG-004 Your Castle Just Stood Up): fetches the Roblox audio the mix uses (Creator Store ids, mostly
ProSoundEffects) into build/ep813/sfx with crash-sandbox's rbx_fetch (cached; the key is read there, never printed),
and copies shared clips from earlier episodes' caches.  No music: the bell is the motif.
    python tools/ep813/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep813/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'bell': 9113804436,        # Church Bell Tolling 1: the DONG (and, pitched down, the headbutt BONG)
    'bell2': 9113804573,       # Church Bell Tolling 2
    'roar': 122225901664901,   # dragon roar
    'roar2': 133651202885353,  # a monster roar (the house roar)
    'wings': 80323355151711,   # dragon wings flapping
    'wings2': 9125386815,      # wings bursts
    'grind': 4331052561,       # stone grind / sliding: towers, keep
    'grind2': 1334583496,      # stone grind
    'chain': 119946234357295,  # chains rattle
    'gear1': 9116494033,       # gear grinds
    'gear2': 9116493803,
    'anvil1': 9113445305,      # blacksmith anvil hits
    'anvil2': 9113446419,
    'crowd': 9120974911,       # a crowd cheering
    'murmur': 9114011314,      # crowd murmur
    'fire': 135097195613949,   # fire whoosh
    'creakw': 9120829478,      # wood creak: scaffolds, cranes
    'crack': 9114858583,       # a block cracking: impacts
    'rumb1': 9112775165,       # rumble: the castle standing
    'rumb2': 9112775181,
    'deep': 9125484367,        # deep boom
    'debris': 9118586292,      # rubble debris
    'wood': 9120961933,        # wood hit: the scaffolds landing
    'whoosh': 138890894929151, # a body through the air: the dragon flung
    'swing': 9120972321,       # a swing: the fists
    'thud': 9113480915,        # a heavy thud: the slam, the sit-down
    'birds': 9112831284,       # morning birds
    'wind': 6544555787,        # wind: the dark beat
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
for src in ['build/ep805/sfx', 'build/ep771/sfx', 'build/ep769/sfx', 'build/ep776/sfx']:
    for k in ['pop', 'sparkle', 'riser', 'swish', 'clink', 'ding', 'poof', 'crumple', 'latch', 'scrape', 'whrise', 'bigboom', 'knock']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
