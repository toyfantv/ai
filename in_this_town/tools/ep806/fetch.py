#!/usr/bin/env python3
"""ep806 (UNH-017 "A Pigeon Owes Me Twelve Dollars"): the Roblox audio the mix uses (free Creator Store / ProSoundEffects ids, as
crash-sandbox's SoundPack.lua and earlier episodes) -> build/ep806/sfx, with crash-sandbox's rbx_fetch (cached; the key is read
there, never printed); clips already in earlier episodes' caches are copied.
    python tools/ep806/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep806/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'town': 9112874053,        # quiet town air: the street outside the bank
    'room': 9114828616,        # a quiet building's air tone: the lobby, the boardroom
    'harbor': 9112791278,      # water, gulls: the sea round the tower
    'sealap': 9120572331,      # small waves lapping: the whale's back
    'wind': 6544555787,        # howling wind: down the tower's face
    'kick': 119801699610817,   # a kick landing: the doors
    'crash': 9116546593,       # a big crash: the doors bursting
    'wood': 9120961933,        # wood hit: the door leaves landing
    'shing': 5752235534,       # a sword drawn
    'clang1': 9119072660,      # metal sword hits: the clashes
    'clang2': 9119072674,
    'glass': 9114590297,       # the window
    'whoosh': 138890894929151, # bodies through the air: out of the window, the leap
    'swing': 9120972321,       # swings
    'splash': 9120585252,      # onto the whale
    'groan': 9126149486,       # a hull's groan, pitched down: the whale
    'crumple': 9117206340,     # paper: the notes, the desk's papers
    'thud': 9113480915,        # body fall: the landing, the shoe
    'ding': 9125485591,        # desk-bell ding: the lobby, the twelfth crumb
    'gulp': 120043778768093,   # the gulp after the crumbs
    'punch': 132504023010884,  # a thump: the smash zoom on TWELVE, the shoe
    'door_slam': 9114129572,   # a wooden door slam (layered into the kick)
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
for src in ['build/ep805/sfx', 'build/ep776/sfx', 'build/ep774/sfx', 'build/ep771/sfx']:
    for k in ['pop', 'swish', 'clink', 'poof', 'riser', 'step', 'birds', 'deep', 'boomd', 'debris']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
