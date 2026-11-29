"""sheet.py <out> <cols> t1 t2 ...   tiles build/ep767/stills/t_<t>.jpg into build/ep767/<out>.jpg"""
import sys
from PIL import Image
out, cols, ts = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
import os
ims = [Image.open(f'build/ep767/stills/t_{float(t):.2f}.jpg') if os.path.exists(f'build/ep767/stills/t_{float(t):.2f}.jpg') else Image.new('RGB', (270, 480), (255, 0, 255)) for t in ts]
w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
k = min(1.0, 1900 / s.width); s.resize((int(s.width * k), int(s.height * k))).save(f'build/ep767/{out}.jpg', quality=88)
