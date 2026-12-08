# tile.py <out.jpg> <t...>   tiles build/ep933/stills/t_<t>.jpg, 6 a row, 216x384 each
import sys
from PIL import Image
out, ts = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'build/ep933/stills/t_{float(t):.2f}.jpg').resize((400, 711)) for t in ts]
cols = min(5, len(ims)); rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (400 * cols, 711 * rows))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * 400, (i // cols) * 711))
s.save(out)
