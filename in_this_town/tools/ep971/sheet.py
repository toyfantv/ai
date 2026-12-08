"""sheet.py out t...: build/ep971/stills/t_<t>.jpg -> one labelled strip"""
import sys
from PIL import Image, ImageDraw
ts = sys.argv[2:]
ims = [Image.open(f'build/ep971/stills/t_{float(t):.2f}.jpg') for t in ts]
for im in ims: im.thumbnail((540, 960))
w, h = ims[0].size; cols = min(4, len(ims)) if len(ims) < 9 else 6; rows = -(-len(ims) // cols)
o = Image.new('RGB', (w * cols, (h + 20) * rows), 'white'); d = ImageDraw.Draw(o)
for i, (t, im) in enumerate(zip(ts, ims)):
    x, y = i % cols * w, i // cols * (h + 20); o.paste(im, (x, y + 20)); d.text((x + 5, y + 4), t, fill='black')
o.save(sys.argv[1], quality=88)
