"""strip.py <glob> <out>: images side by side with their file names (close-up checks)"""
import glob, os, sys
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1])); ims = [Image.open(f) for f in fs]; w, h = ims[0].size
out = Image.new('RGB', (w * len(ims), h + 24), 'white'); d = ImageDraw.Draw(out)
for i, (f, im) in enumerate(zip(fs, ims)): out.paste(im, (i * w, 24)); d.text((i * w + 4, 4), os.path.basename(f), fill='black')
out.save(sys.argv[2], quality=88)
