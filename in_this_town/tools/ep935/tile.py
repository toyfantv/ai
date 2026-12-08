"""tile.py <out.jpg> <t...>: tile build/ep935 stills, 7 across"""
import sys
from PIL import Image
B = 'build/ep935/'
im = [Image.open(f'{B}stills/t_{float(t):.2f}.jpg').resize((324, 576)) for t in sys.argv[2:]]
n = 7
o = Image.new('RGB', (n * 328, -(-len(im) // n) * 580))
for i, m in enumerate(im):
    o.paste(m, (i % n * 328, i // n * 580))
o.save(B + sys.argv[1], quality=88)
