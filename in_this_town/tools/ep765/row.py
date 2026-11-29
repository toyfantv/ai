"""row.py <out> name1 name2 ... : tile build/ep765/dbg_<name>.jpg side by side"""
import sys
from PIL import Image
ims = [Image.open(f'build/ep765/dbg_{n}.jpg') for n in sys.argv[2:]]
w, h = ims[0].size; s = Image.new('RGB', (w * len(ims), h))
for i, im in enumerate(ims): s.paste(im, (i * w, 0))
k = min(1.0, 1900 / s.width); s.resize((int(s.width * k), int(s.height * k))).save(f'build/ep765/{sys.argv[1]}.jpg', quality=88)
