"""sheet.py [--ep ep770] <out> <cols> t1 t2 ...   tiles build/<ep>/stills/t_<t>.jpg into build/<ep>/<out>.jpg (ep769 by default)"""
import sys
from PIL import Image
a = sys.argv[1:]
EP = 'ep769'
if a[0] == '--ep': EP, a = a[1], a[2:]
out, cols, ts = a[0], int(a[1]), a[2:]
ims = [Image.open(f'build/{EP}/stills/t_{float(t):.2f}.jpg') for t in ts]
w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
k = min(1.0, 1900 / s.width); s.resize((int(s.width * k), int(s.height * k))).save(f'build/{EP}/{out}.jpg', quality=88)
