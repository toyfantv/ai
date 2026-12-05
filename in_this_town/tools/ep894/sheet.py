"""contact sheet of build/ep894/stills: python tools/ep894/sheet.py out.jpg t1 t2 ... (5 per row)"""
import sys
from PIL import Image, ImageDraw
out, ts = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'build/ep894/stills/t_{float(t):.2f}.jpg').convert('RGB').resize((270, 480)) for t in ts]
cols = 5; rows = (len(ims) + cols - 1) // cols
sh = Image.new('RGB', (cols * 270, rows * 480), 'black'); d = ImageDraw.Draw(sh)
for i, (im, t) in enumerate(zip(ims, ts)):
    x, y = (i % cols) * 270, (i // cols) * 480; sh.paste(im, (x, y)); d.rectangle([x, y, x + 60, y + 18], fill='black'); d.text((x + 3, y + 3), t, fill='yellow')
sh.save(out, quality=88)
