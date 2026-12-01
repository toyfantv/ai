"""sheet.py [out]: build/ep796/stills/*.jpg -> one labelled strip (build/ep796/sheet.jpg)"""
import glob, sys
from PIL import Image, ImageDraw
fs = sorted(glob.glob('build/ep796/stills/t_*.jpg'), key=lambda f: float(f.split('t_')[-1][:-4]))
ims = [Image.open(f) for f in fs]; w, h = ims[0].size; cols = min(8, len(ims)); rows = (len(ims) + cols - 1) // cols
out = Image.new('RGB', (w * cols, (h + 24) * rows), 'white'); d = ImageDraw.Draw(out)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = i % cols * w, i // cols * (h + 24); out.paste(im, (x, y + 24)); d.text((x + 5, y + 5), f.split('t_')[-1][:-4], fill='black')
out.save(sys.argv[1] if len(sys.argv) > 1 else 'build/ep796/sheet.jpg', quality=88)
