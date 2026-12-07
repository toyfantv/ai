"""sheet.py <episode> <t ...>: those stills in one strip, build/<episode>/sheet.jpg"""
import sys
from PIL import Image, ImageDraw
ep, ts = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'build/{ep}/stills/t_{float(t):.2f}.jpg') for t in ts]; w, h = ims[0].size; C = min(6, len(ims)); R = (len(ims) + C - 1) // C
o = Image.new('RGB', (w * C, (h + 14) * R), 'white'); d = ImageDraw.Draw(o)
for i, (t, m) in enumerate(zip(ts, ims)): o.paste(m, (i % C * w, i // C * (h + 14) + 14)); d.text((i % C * w + 4, i // C * (h + 14) + 1), t, fill='black')
o.save(f'build/{ep}/sheet.jpg', quality=90)
