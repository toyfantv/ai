#!/usr/bin/env python3
"""ep807 (UNH-018 "How to Boil an Egg"): fetches the Roblox audio the mix uses (free Creator Store / ProSoundEffects ids from
crash-sandbox's SoundPack.lua) into build/ep807/sfx with crash-sandbox's rbx_fetch (cached; the key is read there and never printed),
and copies the shared clips from ep776 / ep771 / ep769's caches.
    python tools/ep807/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep807/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'faucet': 9113368238,      # a tap running into a sink: step one
    'splash': 9120585252,      # something into the water: the bath, the sea
    'harbor': 9112791278,      # water against a quay, gulls: the sea
    'sizzle': 6377822658,      # frying: the bacon
    'dishes': 9117656067,      # plates clinking: the spatula, the toaster
    'punch': 9120089181,       # a crisp metal click: the step cards stamp in
    'bonk': 132937320140224,   # a cartoon bonk: the walnut
    'roar': 133651202885353,   # a roar: the dragon (short)
    'whoosh': 138890894929151, # the toast launching
}
for k, i in IDS.items():
    wav = C / f'{k}.wav'
    if wav.exists(): continue
    src = pathlib.Path('build/ep776/sfx') / f'{k}.wav'
    if src.exists(): shutil.copy2(src, wav); continue
    try:
        b = rbx_fetch.download(i, rbx_fetch.api_key()); (C / f'{k}.bin').write_bytes(b)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(C / f'{k}.bin'), '-ar', '48000', '-ac', '2', str(wav)], check=True)
        print('ok', k)
    except Exception as e:
        print('FAILED', k, i, str(e)[:120])
for src in ['build/ep776/sfx', 'build/ep771/sfx', 'build/ep769/sfx']:
    for k in ['pop', 'sparkle', 'riser', 'swish', 'swing', 'step', 'clink', 'ding', 'thud', 'crumple', 'poof', 'room', 'boomd', 'fire', 'steam', 'bubbles', 'tick', 'latch', 'scrape']:
        s = pathlib.Path(src) / f'{k}.wav'
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
