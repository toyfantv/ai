#!/usr/bin/env python3
"""ep775 (UNH-015): gathers the effect clips the mix uses into build/ep775/sfx from the sibling caches (ep771 / ep772 / ep769:
Roblox Creator Store audio from the ProSoundEffects library, fetched there with crash-sandbox's rbx_fetch). No new downloads,
no spend. Run tools/ep771/fetch.py first if those caches are gone.
    python tools/ep775/fetch.py"""
import pathlib
import shutil

C = pathlib.Path('build/ep775/sfx'); C.mkdir(parents=True, exist_ok=True)
NAMES = ['tick', 'room', 'crowd', 'fire', 'thud', 'pop', 'boom', 'boomd', 'swish', 'creak_s', 'latch', 'clink', 'poof', 'sparkle',
         'riser', 'scrape', 'wind', 'crumple', 'step', 'ding', 'swing', 'steam', 'bubbles', 'splash']
for n in NAMES:
    for d in ('ep771', 'ep772', 'ep769'):
        f = pathlib.Path(f'build/{d}/sfx/{n}.wav')
        if f.exists():
            shutil.copy(f, C / f.name); break
    else:
        raise SystemExit(f'missing {n}.wav in the sibling caches')
print('sfx ->', C, len(NAMES))
