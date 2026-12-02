#!/usr/bin/env python3
"""ep816 (LITE-001 Nine Ships Have Died on This Rock): fetches the Roblox audio the mix uses (free Creator Store /
ProSoundEffects ids, found with crash-sandbox's tools/audio_find.py) into build/ep816/sfx with crash-sandbox's rbx_fetch
(cached; the key is read there, never printed).
    python tools/ep816/fetch.py"""
import pathlib, shutil, subprocess, sys
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402
C = pathlib.Path('build/ep816/sfx'); C.mkdir(parents=True, exist_ok=True)
IDS = {
    'rain': 9112854469,        # Rain On Water 1: the storm bed
    'surf': 9126201576,        # Waves Long Rolling In, Heavy Surf
    'wash': 9112871350,        # Ship Stern Wash 2: the tide rushing, the wall of water
    'wind': 6544555787,        # howling wind
    'thunder': 139319051979882,# a thunderclap
    'gulls': 9118858002,       # Seagulls 1: the grey days
    'lap': 9120572331,         # small waves lapping: the calm Sunday
    'groan': 9126149486,       # a ship's hull groaning
    'rock': 9118608146,        # Rock Hits Rock: the blocks
    'thud': 9113480915,        # a heavy thud
    'horn': 6462092268,        # a steamship's horn: the supply boat
    'tink': 9114619433,        # Glass Tinks 6: the lens
    'light': 9120192302,       # Torch Lighter 1: the lamp
    'crack': 9120818969,       # Wood Crack Splintering 3: the ship's hull
    'crash': 9125819216,       # a big crash
    'deep': 9125404320,        # a deep distant boom
    'metal': 9116695504,       # Metal Impacts 5: the gates
    'creak': 9120829478,       # wood creak: the derrick, the gate hinges
    'heart': 139481207162657,  # a heartbeat
    'breath': 6814463121,      # heavy breathing: the rock breathes
    'rumb1': 9112775165,       # earthquake rumble
    'rumb2': 9112775181,
    'falls': 9120549625,       # Waterfall Background Water Roar 2: the island rising
    'drone': 9125485274,       # Deep Synth Drone Sub Rumble
    'growl': 9114628818,       # Goliath Vocal Deep Growling 22 (pitched down: the thing under the water)
    'splash': 9120585252,      # a splash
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
for src, k in [('build/ep774/sfx', 'ring')]:
    s = pathlib.Path(src) / f'{k}.wav'
    if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
for p in sorted(C.glob('*.wav')):
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)], capture_output=True, text=True).stdout.strip()
    print(f'{p.stem:8s} {d}')
