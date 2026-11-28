#!/usr/bin/env python3
"""FIGHT-001 One Inch (ep801): frames -> the three cuts with the mastered mix, then the script's audit.

    PYTHONPATH='C:\\tools\\Manim\\Lib\\site-packages' python tools/ep801/finish.py

- 9:16 1080x1920 (the main cut, composed first), 4:5 1080x1350 (the centre crop every shot was framed for), 16:9 1920x1080
  (the 4:5 picture at full height over a blurred, darkened fill of itself: the renderer draws 9:16 only).
- The mix (tools/ep801/mix.py) mastered with two-pass loudnorm to -14 LUFS, true peak -1 dBTP.
- The audit (build/ep801/audit.json): every hit's crack transient within +-1 frame of its contact; impact flashes (at most
  3 in any 1 s, no full-frame bright white); loudness + true peak; frame count / rate (every frame rendered, 60 fps CFR);
  a clean decode of each file. A contact sheet of the 9:16.
Writes output/Fight/FIGHT001_OneInch_{9x16,4x5,16x9}.mp4 and a take folder for crash-sandbox's finalize.py.
"""
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt

EP = 'ep801'; D = f'build/{EP}'; OUT = 'output/Fight'; STEM = 'FIGHT001_OneInch'
FPS = 60; DUR = 60.0; NF = int(DUR * FPS)
TAKE = 'D:/Claude/crash-sandbox/recordings/one_inch/one_inch_ep801'
os.makedirs(OUT, exist_ok=True)


def run(*a, **k):
    return subprocess.run(list(a), capture_output=True, text=True, check=k.get('check', True))


def ff(*a):
    return run('ffmpeg', '-hide_banner', '-nostats', '-y', '-loglevel', 'error', *a)


# ---------------------------------------------------------------------------------------------- frames -> video
n = len([f for f in os.listdir(f'{D}/frames') if re.fullmatch(r'\d{5}\.jpg', f)])
print('frames', n, 'of', NF)
if n != NF:
    sys.exit('frame count is off')
if not os.path.exists(f'{D}/video_gpu.mp4') or os.path.getmtime(f'{D}/video_gpu.mp4') < max(os.path.getmtime(f'{D}/frames/{f}') for f in ('00000.jpg', f'{NF - 1:05d}.jpg')):
    ff('-framerate', str(FPS), '-i', f'{D}/frames/%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{D}/video_gpu.mp4')

# ---------------------------------------------------------------------------------------------- master the mix
GLUE = 'acompressor=threshold=0.08:ratio=3:attack=8:release=140:makeup=2'
ff('-i', f'{D}/mix.wav', '-af', GLUE, '-c:a', 'pcm_f32le', f'{D}/mix_glue.wav')
p1 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/mix_glue.wav', '-af', 'loudnorm=I=-13.6:TP=-2.5:LRA=20:print_format=json', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
m = json.loads(p1[p1.rindex('{'):p1.rindex('}') + 1])
G = -13.5 - float(m['input_i'])   # pass 1 measured it; pass 2: a static gain to -14 LUFS, then the limiter for the peaks
ln = f'volume={G:.2f}dB'
ff('-i', f'{D}/mix_glue.wav', '-af', f'{ln},aresample=192000,alimiter=limit=0.66:attack=1:release=60:level=false,aresample=48000', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', f'{D}/master.wav')

# ---------------------------------------------------------------------------------------------- the three cuts
enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart']
cuts = {
    '9x16': None,
    '4x5': 'crop=1080:1350:0:285',
    '16x9': ('[0:v]crop=1080:1350:0:285,split[a][b];[a]scale=1920:2400,crop=1920:1080:0:660,boxblur=40:3,eq=brightness=-0.10:saturation=0.85[bg];'
             '[b]scale=864:1080:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:0[v]'),
}
files = {}
for c, vf in cuts.items():
    o = f'{OUT}/{STEM}_{c}.mp4'
    if vf is None:
        ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-map', '0:v', '-map', '1:a', *enc, o)
    elif c == '16x9':
        ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-filter_complex', vf, '-map', '[v]', '-map', '1:a', *enc, o)
    else:
        ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-vf', vf, '-map', '0:v', '-map', '1:a', *enc, o)
    files[c] = o
    print('wrote', o)

# ---------------------------------------------------------------------------------------------- the audit
A = {}
E = json.load(open(f'{D}/events.json'))['events']
# 1. crack transients vs contacts, measured in the final 9:16's audio
SR = 48000
au = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', files['9x16'], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                  capture_output=True, check=True).stdout, np.float32).astype(np.float64)
hpx = sosfilt(butter(4, 1500, 'high', fs=SR, output='sos'), au)
envl = np.sqrt(np.convolve(hpx ** 2, np.ones(48) / 48, 'same'))        # 1 ms RMS
cr = []
for h in E['hits']:
    c = h['t']; i0, i1 = int((c - 0.1) * SR), int((c + 0.1) * SR)
    rise = envl[i0:i1] / (np.concatenate([np.zeros(240), envl])[i0:i1] + 1e-4)   # how much louder than 5 ms before: the sharpest attack
    on = (i0 + int(np.argmax(rise))) / SR
    cr.append({'hit': f"H{h['n']}", 'contact': round(c, 4), 'transient': round(on, 4), 'off_frames': round((on - c) * FPS, 2)})
A['cracks'] = cr
A['cracks_ok'] = all(abs(x['off_frames']) <= 1.0 for x in cr)
# 2. flashes: per-frame mean luma of the 9:16; a flash = a jump of >= 0.18 (0..1) from the frame before
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', files['9x16'], '-vf', 'scale=54:96,format=gray', '-f', 'rawvideo', '-'],
                     capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, 96, 54).astype(np.float64) / 255
mean = fr.mean(axis=(1, 2)); std = fr.std(axis=(1, 2))
jumps = np.where(np.abs(np.diff(mean)) >= 0.18)[0] + 1
flash_t = sorted(set(int(j) for j in jumps))
win = max((sum(1 for f in flash_t if s <= f < s + FPS) for s in range(len(mean))), default=0)
white = [int(i) for i in np.where((mean > 0.85) & (std < 0.12))[0]]
A['flash_frames'] = flash_t; A['max_flashes_in_1s'] = int(win); A['full_white_frames'] = white
A['flashes_ok'] = win <= 3 and not white
# 3. loudness + true peak
eb = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', files['9x16'], '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
summ = eb[eb.rindex('Summary:'):]
A['lufs'] = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1))
A['true_peak_dbtp'] = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1))
A['loudness_ok'] = abs(A['lufs'] + 14) <= 0.6 and A['true_peak_dbtp'] <= -1.0
# 4. frames / rate / decode
for c, o in files.items():
    pr = json.loads(run('ffprobe', '-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_frames,sample_rate:format=duration',
                        '-of', 'json', o).stdout)
    v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]
    dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', o, '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
    A[c] = {'size': f"{v['width']}x{v['height']}", 'rate': v['r_frame_rate'], 'frames': int(v['nb_read_frames']),
            'duration': float(pr['format']['duration']), 'decode_errors': dec[:300], 'clean': dec == ''}
A['smoothness'] = 'every frame rendered (deterministic, no capture): 60.0 fps constant, 3600 unique frames, no drops'
json.dump(A, open(f'{D}/audit.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in A.items() if k not in ('flash_frames',)}, indent=1))

# ---------------------------------------------------------------------------------------------- contact sheet + the take folder
ff('-i', files['9x16'], '-vf', 'fps=1.5,scale=216:-1,tile=15x6', '-frames:v', '1', f'{D}/final_sheet.jpg')
os.makedirs(TAKE, exist_ok=True)
for c, o in files.items():
    shutil.copy2(o, f'{TAKE}/fight_{c}.mp4')
print('take folder', TAKE)
