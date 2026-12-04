"""Ghosting scan of a render: every frame at 60 fps (small greyscale). A frame blended across a cut sits half-way between its
neighbours (d(a,b) ~ d(b,c) ~ d(a,c)/2, all large); a hard cut has one big jump and a near-zero other side. Prints the cuts found
and any frame that looks blended."""
import subprocess, sys, numpy as np
src = sys.argv[1]; W, H = 108, 192
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
d = lambda a, b: float(np.abs(F[a] - F[b]).mean())
cuts, blends = [], []
for i in range(1, len(F) - 1):
    ab, bc, ac = d(i - 1, i), d(i, i + 1), d(i - 1, i + 1)
    if bc > 12 and bc > 4 * max(ab, 0.5): cuts.append((i + 1, round(bc, 1)))
    if ac > 10 and min(ab, bc) > 0.3 * ac and max(ab, bc) < 0.75 * ac: blends.append((i, round(ab, 1), round(bc, 1), round(ac, 1)))
print(f'{len(F)} frames; hard cuts at', ', '.join(f'{f / 60:.2f}s' for f, _ in cuts))
print('blend-like frames:', blends if blends else 'none')
