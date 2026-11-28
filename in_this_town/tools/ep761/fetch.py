#!/usr/bin/env python3
"""ep761: fetches the Roblox audio the mix uses (free Creator Store audio: ProSoundEffects / APM library) into build/ep761/sfx
with crash-sandbox's rbx_fetch (cached; the key is read there and never printed).
    python tools/ep761/fetch.py"""
import pathlib, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep761/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'music': 1841186424,      # Mambo Lite (APM): pizzicato library bed
    'creak': 9120839364,      # door creak (long): the pear toppling
    'tick': 98448773080489,   # clock tick-tock
    'sparkle': 9119447936,    # bell-tree shimmer: the sunglasses glint
    'gulp': 120043778768093,  # a gulp (the notebook swallowing)
    'thud': 9113480915,       # body fall: the tiger lands in the tub
    'poof': 108027013482326,  # cartoon smoke poof: the horse appears
    'nuke': 8631442563,       # nuke: the burp's blast layer
    'riser': 1837834556,      # digital riser (APM): the beam
    'boomd': 9125404320,      # deep distant boom
    'knock': 9125819216,      # small knock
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
