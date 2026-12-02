#!/usr/bin/env python3
"""ep812 check stills -> one labelled sheet: python tools/ep812/sheet.py [out.jpg] (all of build/ep812/stills, by time)"""
import glob, re, sys
from PIL import Image, ImageDraw
fs = sorted(glob.glob('build/ep812/stills/t_*.jpg'), key=lambda f: float(re.search(r't_([\d.]+)\.jpg', f).group(1)))
ims = [Image.open(f) for f in fs]; w, h = 270, 480; cols = min(8, len(ims)); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * w, rows * h), 'black'); d = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = i % cols * w, i // cols * h; S.paste(im.resize((w, h)), (x, y)); d.text((x + 6, y + 6), re.search(r't_([\d.]+)', f).group(1), fill='yellow')
S.save(sys.argv[1] if len(sys.argv) > 1 else 'build/ep812/sheet.jpg', quality=88)
