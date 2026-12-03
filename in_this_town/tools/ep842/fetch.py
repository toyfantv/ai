#!/usr/bin/env python3
"""ep842 (INV-042): the sound effects. Copies clips earlier episodes already fetched (Roblox Creator Store / ProSoundEffects,
as crash-sandbox's SoundPack.lua) into build/ep842/sfx, and fetches the classic oof with crash-sandbox's rbx_fetch (cached; the
key is read there, never printed).
    python tools/ep842/fetch.py"""
import glob, pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
C = pathlib.Path('build/ep842/sfx'); C.mkdir(parents=True, exist_ok=True)
WANT = ['thud', 'wood', 'slam', 'pour', 'gear1', 'gear2', 'click', 'click2', 'latch', 'latch2', 'glass', 'bigboom', 'deep', 'nuke',
        'whoosh', 'whrise', 'riser', 'murmur', 'crowd', 'room', 'creakw', 'creak', 'clang1', 'clang2', 'steam', 'pop', 'gulp', 'scrape',
        'scrape_m', 'debris', 'stepw', 'step', 'swish', 'spin', 'flop', 'ding', 'tink', 'shing', 'rev', 'shopbell']
for k in WANT:
    if (C / f'{k}.wav').exists(): continue
    src = sorted(glob.glob(f'build/*/sfx/{k}.wav'))
    if src: shutil.copy2(src[0], C / f'{k}.wav')
    else: print('missing', k)
import rbx_fetch  # noqa: E402
for k, i in {'oof': 5587013824, 'oof2': 17755696142, 'glassbig': 139826391278483}.items():
    wav = C / f'{k}.wav'
    if wav.exists(): continue
    try:
        b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True); print('ok', k)
    except Exception as e:
        print('FAILED', k, i, str(e)[:120])
print(sorted(p.stem for p in C.glob('*.wav')))
