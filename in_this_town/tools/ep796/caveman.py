"""ep796: two caveman avatars from farm avatars (real Roblox bodies): a hide tunic painted over the clothes, bare arms and
shins, accessories dropped by name. Writes web/assets/avatars/<key>/ and adds it to index.json.
  python tools/ep796/caveman.py"""
import json, math, os, random, re, shutil
from PIL import Image, ImageDraw, ImageFilter
AV = 'web/assets/avatars'
SPECS = [
  # key, source, drop accessories, skin, hide base, hide dark, spots
  ('farm_caveman_ug', 'farm_isle_castaway', ['acc_Accessory_Straw_Hat'], (205, 146, 104), (176, 128, 82), (112, 74, 42), True),
  ('farm_caveman_tall', 'farm_jake', [], (226, 172, 128), (138, 98, 62), (78, 52, 30), False),
]
FUR = {'UpperTorso', 'LowerTorso', 'LeftUpperLeg', 'RightUpperLeg'}
SKIN = {'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot'}

def hide(size, base, dark, spots, seed):
    R = random.Random(seed); w, h = size
    im = Image.new('RGB', size, base); d = ImageDraw.Draw(im)
    for _ in range(int(w * h / 18)):   # fur strands
        x, y = R.uniform(0, w), R.uniform(0, h); L = R.uniform(3, 9); a = math.pi / 2 + R.uniform(-0.35, 0.35); k = R.uniform(-0.18, 0.22)
        c = tuple(int(max(0, min(255, base[i] * (1 + k)))) for i in range(3))
        d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=c, width=1)
    if spots:
        for _ in range(int(w * h / 900)):
            x, y, r = R.uniform(0, w), R.uniform(0, h), R.uniform(4, 9)
            d.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=dark)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    return im

def stitch_edges(im, mask, dark):
    # a darker rim along the painted region's edge reads as a stitched hide border
    e = mask.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(3))
    rim = Image.new('RGB', im.size, dark)
    return Image.composite(rim, im, e)

for key, src, drop, skin, base, dark, spots in SPECS:
    s, o = f'{AV}/{src}', f'{AV}/{key}'
    if os.path.isdir(o): shutil.rmtree(o)
    shutil.copytree(s, o)
    # drop accessories: their faces go, the vertex list stays (OBJ indices are global)
    lines, cur, out = open(f'{o}/model.obj').read().split('\n'), None, []
    for ln in lines:
        if ln.startswith('o '): cur = ln[2:].strip()
        if cur in drop and ln.startswith('f '): continue
        out.append(ln)
    open(f'{o}/model.obj', 'w', newline='\n').write('\n'.join(out))
    info = json.load(open(f'{o}/avatar.json'))
    info['key'] = key; info['groups'] = [g for g in info['groups'] if g not in drop]
    info['source'] = {'derived_from': src, 'route': 'tools/ep796/caveman.py (hide tunic repaint)'}
    json.dump(info, open(f'{o}/avatar.json', 'w'), indent=1)
    for i, part in enumerate(sorted(FUR | SKIN)):
        p = f'{o}/t_{part}.jpg'
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGB')
        mask = im.convert('L').point(lambda v: 255 if v > 12 else 0)
        if part in FUR:
            paint = hide(im.size, base, dark, spots, hash((key, part)) & 0xffff)
            if part.endswith('UpperLeg'):   # the hide skirt reaches mid-thigh: the lower part of the leg is skin (ragged hem)
                sk = Image.new('RGB', im.size, skin); R = random.Random(i); m2 = Image.new('L', im.size, 0); dd = ImageDraw.Draw(m2)
                W, H = im.size; pts = [(0, H)] + [(x, H * 0.55 + R.uniform(-8, 8)) for x in range(0, W + 8, 8)] + [(W, H)]
                dd.polygon(pts, fill=255); paint = Image.composite(sk, paint, m2)
            paint = stitch_edges(paint, mask, dark)
        else:
            paint = Image.new('RGB', im.size, skin)
            n = hide(im.size, skin, skin, False, 7).filter(ImageFilter.GaussianBlur(3)); paint = Image.blend(paint, n, 0.35)
        Image.composite(paint, im, mask).save(p, quality=92)
    idx = json.load(open(f'{AV}/index.json')); idx[key] = f'{key}/avatar.json'
    json.dump(idx, open(f'{AV}/index.json', 'w'), indent=1)
    print('made', key)
