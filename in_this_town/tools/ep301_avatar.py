#!/usr/bin/env python3
"""TWIST-001: Charlotte (black bob, white coat) as a real avatar, derived from farm_mia with no Studio capture.

Copies web/assets/avatars/farm_mia to farm_tw_charlotte and turns the lavender hoodie (upper torso, lower torso, upper
arms; the lower arms are a plain Kd colour) into an ivory coat: the hoodie's own shading is kept as soft folds, its
chest emblem is painted out. The coat's skirt, collar, belt and buttons are added in code (engine/bluetown.js wearCoat).
Run once: python tools/ep301_avatar.py
"""
import json, os, shutil
from PIL import Image, ImageFilter
SRC, DST = 'web/assets/avatars/farm_mia', 'web/assets/avatars/farm_tw_charlotte'
os.makedirs(DST, exist_ok=True)
for f in os.listdir(SRC):
    shutil.copy2(os.path.join(SRC, f), os.path.join(DST, f))
IVORY = (244, 241, 233)
def whiten(name, emblem=False):
    p = os.path.join(DST, name); im = Image.open(p).convert('RGB'); px = im.load(); w, h = im.size
    lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    lav = [lum(px[x, y]) for y in range(h) for x in range(w) if px[x, y][2] > 150 and px[x, y][0] > 110 and px[x, y][2] > px[x, y][1] + 25]
    ref = sorted(lav)[len(lav) // 2] if lav else 160
    out = Image.new('RGB', (w, h), IVORY); o = out.load()
    for y in range(h):
        for x in range(w):
            c = px[x, y]; L = lum(c)
            is_lav = c[2] > c[1] + 18 and c[0] > c[1] and L > 60          # the hoodie cloth
            k = 1.0
            if is_lav: k = max(0.80, min(1.04, 1.0 + (L - ref) / 255.0 * 0.9))   # folds, kept soft
            o[x, y] = tuple(max(0, min(255, int(v * k))) for v in IVORY)   # everything else (emblem, unused texels): plain ivory
    out = out.filter(ImageFilter.GaussianBlur(0.6))
    out.save(p, quality=93)
for n in ('t_UpperTorso.jpg', 't_LowerTorso.jpg', 't_LeftUpperArm.jpg', 't_RightUpperArm.jpg'):
    whiten(n)
mtl = open(os.path.join(DST, 'model.mtl'), encoding='utf8').read().replace('Kd 0.6549 0.5608 0.8627', 'Kd 0.9569 0.9451 0.9137')
open(os.path.join(DST, 'model.mtl'), 'w', encoding='utf8', newline='\n').write(mtl)
aj = json.load(open(os.path.join(DST, 'avatar.json'), encoding='utf8'))
aj['key'] = 'farm_tw_charlotte'
aj['source'] = {'route': 'derived from farm_mia by tools/ep301_avatar.py (no capture): hoodie textures recoloured ivory', 'from': 'farm_mia',
                'catalog_items': aj['source'].get('catalog_items', []),
                'label': 'Charlotte (TWIST-001, episode 301): white coat (the skirt, collar and belt are added in code), black pants, shoulder-length black bob'}
aj['fetched'] = '2026-11-22'
json.dump(aj, open(os.path.join(DST, 'avatar.json'), 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
ip = 'web/assets/avatars/index.json'; ix = json.load(open(ip, encoding='utf8'))
ix['farm_tw_charlotte'] = 'farm_tw_charlotte/avatar.json'
json.dump(dict(sorted(ix.items())), open(ip, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', DST)
