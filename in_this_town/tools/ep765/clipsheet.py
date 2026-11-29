"""clipsheet.py <out> t1 t2 ...   pairs build/ep765/clip/A_<t>.jpg (shot camera) over B_<t>.jpg (orbited) per column."""
import sys
from PIL import Image
out, ts = sys.argv[1], sys.argv[2:]
w, h = 324, 576
s = Image.new('RGB', (w * len(ts), h * 2))
for i, t in enumerate(ts):
    for r, tag in enumerate('AB'):
        try:
            s.paste(Image.open(f'build/ep765/clip/{tag}_{float(t):.2f}.jpg').resize((w, h)), (i * w, r * h))
        except FileNotFoundError:
            pass
s.save(f'build/ep765/{out}.jpg', quality=88)
