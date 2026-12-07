"""frame-to-frame jumps that aren't at a cut (pops, stray frames)"""
import re, numpy as np
from PIL import Image
cuts = [float(x) for x in re.findall(r"^  S\(([\d.]+),", open('web/episodes/ep985.js', encoding='utf8').read(), re.M)]; cf = {int(np.ceil(c * 60 - 1e-6)) for c in cuts}
p = None; D = []
for f in range(4098):
    a = np.asarray(Image.open(f'build/ep985/frames/{f:05d}.jpg').convert('L').resize((90, 160)), float)[:, :]; a = np.delete(a, range(100, 115), 0)
    D.append(0 if p is None else np.abs(a - p).mean()); p = a
D = np.array(D)
for f in range(2, 4096):
    m = np.median(D[max(0, f - 6):f + 7])
    if D[f] > 2.5 and D[f] > 3 * m and not any(abs(f - c) <= 1 for c in cf): print(f, f'{f/60:.2f}', round(D[f], 1), round(m, 1))
