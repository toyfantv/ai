"""ep851 (INV-051): copies the real-sounding effect clips the mix uses from earlier episodes' sfx folders (ProSoundEffects /
Creator Store downloads made there) into build/ep851/sfx.
    python tools/ep851/fetch.py"""
import pathlib, shutil
C = pathlib.Path('build/ep851/sfx'); C.mkdir(parents=True, exist_ok=True)
SRC = {'ep761': ['tick', 'thud', 'poof'], 'ep741': ['scratch', 'swish', 'clink', 'riser'], 'ep845': ['snap', 'drill', 'rattle', 'nitro', 'purge', 'weld'],
       'ep805': ['crack', 'debris', 'whrise', 'bigboom'], 'ep776': ['whoosh', 'punch', 'bonk'], 'ep774': ['whoosh1', 'whoosh2', 'punch1', 'punch2', 'crash', 'glass', 'gasp', 'flop', 'boing', 'clang1', 'clang2'],
       'ep763': ['slam', 'click', 'click2', 'room'], 'ep816': ['metal'], 'ep842': ['glassbig', 'oof'], 'ep813': ['chain'], 'ep844': ['zap', 'zap2'],
       'ep807': ['sizzle'], 'ep771': ['crowd', 'scrape_m'], 'ep806': ['shing', 'door_slam']}
for ep, ks in SRC.items():
    for k in ks:
        s = pathlib.Path(f'build/{ep}/sfx/{k}.wav')
        if s.exists() and not (C / f'{k}.wav').exists(): shutil.copy2(s, C / f'{k}.wav')
print(sorted(p.stem for p in C.glob('*.wav')))
