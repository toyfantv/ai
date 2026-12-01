#!/usr/bin/env python3
"""ep774 (UNH-014): fetches the Roblox audio the mix uses (free Creator Store audio, ProSoundEffects = Roblox's licensed library)
into build/ep774/sfx with crash-sandbox's rbx_fetch (cached; the key is read there and never printed), and copies the shared clips
from ep769's / ep771's caches.
    python tools/ep774/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep774/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'ring': 9117305259,        # a phone ringing (SoundPack phone_ring)
    'ring2': 9114566732,       # German phone, constant ringing (the earpiece blast, the croissant's phone)
    'clang1': 9119072660,      # shield clang, a metal sword hit (the duel's clashes)
    'clang2': 9119072674,
    'helm': 9116554603,        # a metal crown hit: the trout on the helmet
    'ice1': 9112796414,        # ice cracking and splintering
    'ice2': 9114858583,        # ice crackle, a large block cracks
    'whistle': 9118114334,     # referee whistle, interior gymnasium
    'whistle2': 9118113825,    # referee whistle (the baker's whistle, pitched)
    'shopbell': 9125935023,    # shop door bell
    'glass': 9114590297,       # glass (SoundPack glass)
    'crash': 9125819216,       # big crash (SoundPack crash)
    'pound': 9114148905,       # door pounds: the springboard thump, the stamp
    'boing': 92357564819100,   # boing (SoundPack boing)
    'oven': 9117180396,        # oven door
    'creakw': 9120829478,      # wood creak: the longship
    'gymamb': 9114872503,      # reverberant interior ambience: the gym
    'crowd': 9114011314,       # crowd murmur
    'room': 9114828616,        # room tone
    'fire': 135097195613949,   # fire whoosh: the lava
    'bubbles': 9112752570,     # bubbles: the lava bubbling
    'thunder': 139319051979882,  # a thunderclap: the floor gives way
    'yelp': 9125652432,        # a short yelp (SoundPack scream_short)
    'punch1': 132504023010884, 'punch2': 82235785832022,
    'whoosh1': 138890894929151, 'whoosh2': 137081214744553,
    'spin': 79436225943098,    # spin whoosh
    'splat': 90416226721742,   # splat
    'flop': 9120396833,        # cushion flop: the croissant kneels
    'gasp': 102628992340278,   # crowd gasp (the bakery customers)
    'stepw': 139932856876296,  # footstep, wood
    'tap': 94859356677805,     # phone tap
    'wind': 6544555787,        # wind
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
for k in ['pop', 'sparkle', 'riser', 'swish', 'step', 'clink', 'latch', 'ding', 'thud', 'creak_s', 'scrape', 'crumple', 'poof', 'boomd']:
    s = pathlib.Path('build/ep769/sfx') / f'{k}.wav'
    if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.name for p in C.glob('*.wav')))
