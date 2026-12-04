"""chk.py <outdir> name:t:x,y,z,lx,ly,lz,fov ... : close-up debug stills (dbgcam) -> <outdir>/<name>_<t>.jpg + <outdir>/sheet.jpg"""
import glob, os, shutil, subprocess, sys
from PIL import Image, ImageDraw
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
env = dict(os.environ); fs = []
for spec in sys.argv[2:]:
    name, t, cam = spec.split(':')
    for f in glob.glob('build/ep851/stills/*.jpg'): os.remove(f)
    env['RENDER_QUERY'] = f'dbgcam={cam}&nocm=1'
    subprocess.run(['node', 'render.js', 'stills', 'ep851', '0.35', t], env=env, capture_output=True)
    for f in glob.glob('build/ep851/stills/*.jpg'): d = os.path.join(out, f'{name}_{t}.jpg'); shutil.copy(f, d); fs.append(d)
ims = [Image.open(f) for f in fs]; w, h = ims[0].size; cols = min(6, len(ims)); rows = (len(ims) + cols - 1) // cols
sh = Image.new('RGB', (w * cols, (h + 24) * rows), 'white'); dr = ImageDraw.Draw(sh)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = i % cols * w, i // cols * (h + 24); sh.paste(im, (x, y + 24)); dr.text((x + 5, y + 5), os.path.basename(f), fill='black')
sh.save(os.path.join(out, 'sheet.jpg'), quality=88)
