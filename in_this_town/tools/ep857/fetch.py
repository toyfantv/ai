#!/usr/bin/env python3
"""ep857 (INV-057 The Bathroom Hand Dryer): the Roblox audio the mix uses (Creator Store ids, found with crash-sandbox
tools/audio_find.py) into build/ep857/sfx with crash-sandbox's rbx_fetch (cached; the key is read there, never printed), and
shared clips copied from earlier episodes' sfx folders.
    python tools/ep857/fetch.py"""
import glob, pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep857/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'jet': [80026122002509, 140491345824898, 82496091617037],    # jet engine full throttle: the dryer's roar
    'dryer': [130370359304025, 106593526813937, 138634086098479], # a real Xlerator hand dryer (the start)
    'moo': [138223429, 138037895676585],                          # the cow in the tornado
    'cannon': [116903055851663],                                  # battleship cannons: the sixteen-inch shot
    'carboom': [846518756, 109989099924192],                      # car explosion: the principal's sedan
    'carboom2': [109989099924192, 133646667478757],               # the chain across the lot
    'tornado': [123731555496199, 134811453767381, 138466406484615],  # the tornado's roar
    'jetstart': [91642277034911],                                 # jet engine starting: the button's spin-up
}
for k, ids in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists(): continue
    for i in ids:
        try:
            b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
            print('ok', k, i); break
        except Exception as e:
            print('fail', k, i, str(e)[:120])
SHARED = ['thud', 'wind', 'bigboom', 'splash', 'clang1', 'clang2', 'crack', 'metal', 'boom', 'sealap', 'door_slam', 'wood', 'whistle', 'gulls', 'boom2',
          'punch', 'punch1', 'punch2', 'whoosh', 'whoosh1', 'whoosh2', 'whrise', 'riser', 'deep', 'debris', 'fire', 'yelp', 'gasp', 'glass', 'glassbig',
          'screech', 'scrape_m', 'throw', 'knock', 'latch', 'room', 'drone', 'poof', 'creakw', 'slam', 'crash', 'nitro', 'sparkle', 'swish', 'crowd', 'horn', 'cartcrash']
for k in SHARED:
    if (C / f'{k}.wav').exists(): continue
    src = sorted(glob.glob(f'build/*/sfx/{k}.wav'))
    if src: shutil.copy2(src[-1], C / f'{k}.wav')
    else: print('missing shared', k)
for f in C.glob('*.bin'): f.unlink()
print(sorted(p.stem for p in C.glob('*.wav')))
