#!/usr/bin/env python3
"""Brightness per picture: mean luma (BT.709, 0-255), the share of pixels over 235 (clipped whites), the 99th percentile
and CIE L* (mean). For stills or for times in a video.
    python tools/ep769/bright.py <img.jpg> [...]
    python tools/ep769/bright.py --video <file.mp4> <t> [t ...]
"""
import subprocess, sys
import numpy as np
from PIL import Image


def stats(a):
    a = a.astype(np.float32)
    y = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    lin = (y / 255.0) ** 2.2
    L = np.where(lin > 0.008856, 116 * np.cbrt(lin) - 16, 903.3 * lin)
    return f'luma {y.mean():6.1f}  >235 {100 * (y > 235).mean():5.2f}%  p99 {np.percentile(y, 99):5.1f}  L* {L.mean():5.1f}'


def frame(video, t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', video],
                        capture_output=True, text=True, check=True).stdout.strip().split(',')
    w, h = int(pr[0]), int(pr[1])
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--video':
        for t in a[2:]:
            print(f'{a[1].split("/")[-1]} @{t}s  {stats(frame(a[1], t))}')
    else:
        for p in a:
            print(f'{p.split("/")[-1]:24s} {stats(np.asarray(Image.open(p).convert("RGB")))}')
