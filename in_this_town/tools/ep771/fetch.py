#!/usr/bin/env python3
"""ep771 (UNH-012): fetches the Roblox audio the mix uses (free Creator Store audio, ProSoundEffects library) into build/ep771/sfx
with crash-sandbox's rbx_fetch (cached; the key is read there and never printed), and copies the shared clips from ep769's cache.
    python tools/ep771/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep771/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'crowd': 9114011314,       # crowd murmur: corridor / science fair walla
    'room': 9114828616,        # room tone
    'bell': 9113584861,        # brass hand bell: the distant school bell
    'boom': 139900006476219,   # fireball: the eruption
    'fire': 135097195613949,   # fire whoosh: lava roar
    'crumple': 9117206340,     # paper: the calendar page torn off
    'scrape_m': 9113774550,    # metal legs scrape
    'latch2': 9119197255,      # a slide lock: the locker opens from inside
    'steam': 4772620521,       # steam hiss (the swan's hiss, filtered)
    'swing': 9120972321,       # a swing: the baguette posted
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
for k in ['pop', 'sparkle', 'riser', 'swish', 'step', 'clink', 'latch', 'ding', 'thud', 'creak_s', 'scrape', 'crumple', 'poof', 'wind']:
    s = pathlib.Path('build/ep769/sfx') / f'{k}.wav'
    if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
