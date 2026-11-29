"""sheet.py [times...]: the stills (only those times when given) in build/ep782/stills, in time order, tiled with their times -> build/ep782/sheet.jpg"""
import glob, os, re, sys
from PIL import Image, ImageDraw
TS = [float(a) for a in sys.argv[1:]]
fs = sorted([f for f in glob.glob('build/ep782/stills/t_*.jpg') if not TS or any(abs(float(re.search(r't_([\d.]+)\.jpg', f).group(1)) - x) < 1e-6 for x in TS)], key=lambda f: float(re.search(r't_([\d.]+)\.jpg', f).group(1)))
W = 270; Hh = W * 16 // 9; cols = min(6, len(fs)); rows = (len(fs) + cols - 1) // cols
out = Image.new('RGB', (cols * W, rows * Hh), 'black'); d = ImageDraw.Draw(out)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((W, Hh)); x, y = (i % cols) * W, (i // cols) * Hh; out.paste(im, (x, y))
    d.rectangle([x, y, x + 52, y + 16], fill='black'); d.text((x + 3, y + 2), re.search(r't_([\d.]+)', f).group(1), fill='yellow')
out.save('build/ep782/sheet.jpg', quality=88)
