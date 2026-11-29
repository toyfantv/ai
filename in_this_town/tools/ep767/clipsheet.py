"""clipsheet.py <out> <t...>: the clipping review sheet, one row of three per time (as shot, +90, -90 degrees) -> build/ep767/<out>.jpg"""
import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2] / 'build' / 'ep767'
out, ts = sys.argv[1], sys.argv[2:]
W = 216
rows = []
for t in ts:
    f = 't_%.2f.jpg' % float(t)
    ims = []
    for tag in os.environ.get('TAGS', 'shot,a90,am90').split(','):   # TAGS=mshot,m90,mm90 for another review set
        p = ROOT / 'clip' / tag / f
        im = Image.open(p).convert('RGB') if p.exists() else Image.new('RGB', (W, 384), (255, 0, 255))
        ims.append(im.resize((W, int(W * im.height / im.width))))
    h = max(i.height for i in ims)
    row = Image.new('RGB', (W * 3, h))
    for k, i in enumerate(ims):
        row.paste(i, (k * W, 0))
    ImageDraw.Draw(row).text((4, 4), t, fill=(255, 255, 0))
    rows.append(row)
cols = 3
per = (len(rows) + cols - 1) // cols
H = max(r.height for r in rows)
sheet = Image.new('RGB', (W * 3 * cols + 8 * (cols - 1), H * per), (20, 20, 20))
for i, r in enumerate(rows):
    sheet.paste(r, ((i // per) * (W * 3 + 8), (i % per) * H))
sheet.save(ROOT / f'{out}.jpg', quality=88)
print(ROOT / f'{out}.jpg')
