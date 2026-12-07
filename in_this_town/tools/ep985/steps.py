"""steps.py <out.jpg> <first frame> <step> [<first> <step> ...]: rows of 12 frames each, for the ghosting / clipping frame-step check"""
import sys
from PIL import Image
a = sys.argv[2:]; R = [(int(a[i]), int(a[i + 1])) for i in range(0, len(a), 2)]; w, h = 165, 293
o = Image.new('RGB', (w * 12, (h + 3) * len(R)))
for j, (f, s) in enumerate(R):
    for i in range(12): o.paste(Image.open(f'build/ep985/frames/{min(4097, f + i * s):05d}.jpg').resize((w, h)), (i * w, j * (h + 3)))
o.save(sys.argv[1], quality=88)
