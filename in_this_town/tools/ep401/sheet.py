import sys
from PIL import Image, ImageDraw
out, cols, *files = sys.argv[1:]; cols = int(cols)
ims = [Image.open(f).convert('RGB') for f in files]; w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (cols * w, rows * h), 'black')
for i, (im, f) in enumerate(zip(ims, files)):
    im = im.resize((w, h)); d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 16], fill='black'); d.text((4, 2), f.split('/')[-1], fill='white')
    S.paste(im, ((i % cols) * w, (i // cols) * h))
S.save(out, quality=88); print(out, S.size)
