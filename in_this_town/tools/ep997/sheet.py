#!/usr/bin/env python3
"""sheet.py out.jpg t... : a strip of build/ep997/stills with its luma (mean, % clipped)"""
import sys, numpy as np
from PIL import Image, ImageDraw
ts = [f'{float(x):.2f}' for x in sys.argv[2:]]; W = 380; ims = []
for t in ts:
    im = Image.open(f'build/ep997/stills/t_{t}.jpg').convert('RGB'); a = np.asarray(im).astype(float); l = a @ [.2126, .7152, .0722]
    im = im.resize((W, W * 16 // 9)); ImageDraw.Draw(im).text((6, 6), f'{t} L{l.mean():.0f} c{(l > 250).mean() * 100:.1f}%', fill='yellow', stroke_width=3, stroke_fill='black', font_size=20); ims.append(im)
N = min(5, len(ims)); H = W * 16 // 9; o = Image.new('RGB', (W * N, H * -(-len(ims) // N)))
for i, im in enumerate(ims): o.paste(im, (i % N * W, i // N * H))
o.save(sys.argv[1], quality=88)
