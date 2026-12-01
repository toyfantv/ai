#!/usr/bin/env python3
"""glbinfo.py <file.glb> [...]: nodes with mesh names, materials (alpha/transmission), and the rough bounds (POSITION
accessor min/max, node scales ignored) - to pick and fit Sketchfab models without opening a viewer."""
import json, struct, sys
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    lo, hi = [1e9] * 3, [-1e9] * 3
    for m in j.get('meshes', []):
        for p in m['primitives']:
            a = j['accessors'][p['attributes']['POSITION']]
            lo = [min(x, y) for x, y in zip(lo, a['min'])]; hi = [max(x, y) for x, y in zip(hi, a['max'])]
    print(f, f'{len(b) / 1e6:.1f} MB', 'meshes', len(j.get('meshes', [])), 'anims', len(j.get('animations', [])), 'skins', len(j.get('skins', [])))
    print('  bounds', [round(x, 3) for x in lo], [round(x, 3) for x in hi])
    print('  mats', [(m.get('name'), m.get('alphaMode', ''), 'transm' if 'KHR_materials_transmission' in m.get('extensions', {}) else '') for m in j.get('materials', [])][:20])
    print('  nodes', [nd.get('name') for nd in j.get('nodes', []) if 'mesh' in nd][:40])
