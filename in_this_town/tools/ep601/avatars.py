#!/usr/bin/env python3
"""Ghost Stories 01 (ep601, The Woman With No Face): the three cast avatars, recoloured copies of farm avatars (no Studio capture).

  farm_ep601_ren       from farm_ep34_eli: black jacket -> navy gakuran, grey trousers -> navy, the tan boots -> black school shoes
  farm_ep601_woman     from farm_ep33_quinn: purple jacket -> cream coat (skirt, lapels, belt added in code: bluetown.js wearCoat), emblem painted out
  farm_ep601_attendant from farm_prison_guard: blue police shirt -> navy station uniform, the R.P.D lettering painted out, skin a lighter tan
Their own faces never show: every head is an Alti Wyre sheet over plain skin (and the faceless ones have no sheet at all).
Run once: python tools/ep601/avatars.py
"""
import json, os, shutil
from PIL import Image, ImageFilter
A = 'web/assets/avatars'
def copy(src, dst, label):
    S, D = f'{A}/{src}', f'{A}/{dst}'
    os.makedirs(D, exist_ok=True)
    for f in os.listdir(S): shutil.copy2(f'{S}/{f}', f'{D}/{f}')
    aj = json.load(open(f'{D}/avatar.json', encoding='utf8')); aj['key'] = dst
    aj['source'] = {'route': f'derived from {src} by tools/ep601/avatars.py (no capture)', 'from': src, 'catalog_items': aj.get('source', {}).get('catalog_items', []), 'label': label}
    aj['fetched'] = '2026-11-23'
    json.dump(aj, open(f'{D}/avatar.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    return D
lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
def remap(path, fn, blur=0.0):
    im = Image.open(path).convert('RGB'); px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w): px[x, y] = tuple(max(0, min(255, int(v))) for v in fn(px[x, y], x / w, y / h))
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    im.save(path, quality=93)
def tint(base, k): return tuple(b * k for b in base)

# ---- Ren ----
D = copy('farm_ep34_eli', 'farm_ep601_ren', 'Ren (ep601): 17, short black hair, navy gakuran school uniform and trousers, black shoes')
NAVY = (34, 44, 78)
def gakuran(c, u, v):
    L = lum(c)
    if c[2] > c[0] + 40 and c[2] > 120: return (226, 230, 236)            # the blue shirt panel: a white shirt collar
    return tint(NAVY, 0.55 + L / 255 * 2.6) if L < 90 else c               # the black cloth: navy, its folds kept
for n in ('UpperTorso', 'LowerTorso', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm'):
    remap(f'{D}/t_{n}.jpg', gakuran)
def trousers(c, u, v):
    L = lum(c)
    if c[0] > c[2] + 25 or L > 200: return (24, 22, 26)                    # tan suede and fur: black shoes
    return tint(NAVY, 0.45 + L / 255 * 0.9)
for n in ('LeftUpperLeg', 'RightUpperLeg', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot'):
    remap(f'{D}/t_{n}.jpg', trousers)

# ---- the woman ----
D = copy('farm_ep33_quinn', 'farm_ep601_woman', 'The woman (ep601): about 30, long straight black hair, cream coat over a white blouse, dark trousers')
CREAM = (233, 222, 198)
def coat(c, u, v):
    L = lum(c)
    if c[0] > 200 and c[1] > 180 and c[2] < 120: return tint(CREAM, 0.97)   # the smiley emblem
    if c[2] > c[1] + 10 and c[0] > c[1] + 4: return tint(CREAM, max(0.8, min(1.03, 0.66 + L / 255 * 1.3)))   # purple cloth
    return c
for n in ('UpperTorso', 'LowerTorso', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand'):
    remap(f'{D}/t_{n}.jpg', coat, 0.4)

# ---- the attendant ----
D = copy('farm_prison_guard', 'farm_ep601_attendant', 'Station attendant (ep601): about 60, navy uniform and peaked cap, grey hair (added in code)')
UNI = (30, 40, 70)
def uniform(c, u, v):
    L = lum(c)
    if c[2] > c[0] + 60 and c[2] > 110: return tint(UNI, 0.6 + L / 255 * 1.0)   # the blue shirt
    return c
def skin(c, u, v):
    if c[0] > 110 and c[0] > c[1] + 25 and c[1] > c[2] + 10: return (226, 182, 142)   # brown skin -> a warm light tan
    return c
for n in ('UpperTorso', 'LowerTorso', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm'):
    remap(f'{D}/t_{n}.jpg', lambda c, u, v: skin(uniform(c, u, v), u, v))
for n in ('Head', 'LeftHand', 'RightHand'):
    remap(f'{D}/t_{n}.jpg', skin)
# the R.P.D lettering on the back (upper torso, right part): plain navy
im = Image.open(f'{D}/t_UpperTorso.jpg').convert('RGB'); px = im.load(); w, h = im.size
for y in range(int(h * 0.35), int(h * 0.62)):
    for x in range(int(w * 0.55), int(w * 0.92)):
        if lum(px[x, y]) < 60: px[x, y] = tuple(int(v) for v in tint(UNI, 0.87))
im.save(f'{D}/t_UpperTorso.jpg', quality=93)

ip = f'{A}/index.json'; ix = json.load(open(ip, encoding='utf8'))
for k in ('farm_ep601_ren', 'farm_ep601_woman', 'farm_ep601_attendant'): ix[k] = f'{k}/avatar.json'
json.dump(dict(sorted(ix.items())), open(ip, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('ok')
