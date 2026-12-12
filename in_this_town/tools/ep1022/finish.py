#!/usr/bin/env python3
"""ep1022: the RunPod video + the original audio stream (copied) -> the 9:16 cut and the take folder for finalize.py"""
import json
import os
import re
import shutil
import subprocess
import sys

EP = 'ep1022'; D = f'build/{EP}'; OUT = 'output/Story_Shorts'
STEM, STORY, RECIPE = 'TECH1022_SeatKickerTechno', 'cinema_seat_kicker_hard_techno', 'story'
FPS = 60
DUR = json.load(open(f'{D}/timeline.json', encoding='utf8'))['duration']
NF = int(-(-DUR * FPS // 1))
TAKE = f'D:/Claude/crash-sandbox/recordings/{STORY}/{EP}'
os.makedirs(OUT, exist_ok=True)


def ff(*a):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-loglevel', 'error', *a], capture_output=True, text=True, check=True)


if not os.path.isdir(f'{D}/frames'):   # rendered on RunPod: the pod's video (tools/runpod_render.py fetch)
    pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'json', f'{D}/video_gpu.mp4'], capture_output=True, text=True).stdout)
    print('RunPod video frames', pr['streams'][0]['nb_read_frames'], 'of', NF)
elif not os.path.exists(f'{D}/video_gpu.mp4') or os.path.getmtime(f'{D}/video_gpu.mp4') < os.path.getmtime(f'{D}/frames/{NF - 1:05d}.jpg'):
    n = len([f for f in os.listdir(f'{D}/frames') if re.fullmatch(r'\d{5}\.jpg', f)])
    if n != NF: sys.exit(f'frame count is off: {n} of {NF}')
    ff('-framerate', str(FPS), '-i', f'{D}/frames/%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{D}/video_gpu.mp4')

# the Short's own audio stream, copied bit for bit
SRC = 'D:/Claude/crash-sandbox/assets/youtube/1uPSwkGqPG8/1uPSwkGqPG8.mp4'
enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
       '-c:a', 'copy', '-movflags', '+faststart']
FILL = ('[0:v]split[a][b];[a]scale=1920:3414,crop=1920:1080:0:1167,boxblur=40:3,eq=brightness=-0.10:saturation=0.85[bg];'
        '[b]scale=608:1080:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:0[v]')
files = {'9x16': f'{OUT}/{STEM}_9x16.mp4'}
# the warm-light rule: mean luma ~118. Measure the render, then a gamma that lands it there
st = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/video_gpu.mp4', '-vf', 'fps=4,scale=270:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
ys = [float(v) for v in re.findall(r'YAVG=([\d.]+)', st)]; Y0 = sum(ys) / len(ys)
import math
GAM = max(0.7, min(1.45, math.log(Y0 / 255) / math.log(118 / 255)))
print(f'mean luma {Y0:.1f} -> gamma {GAM:.3f}')
# the Korean subtitle line under the English word (the Short's own, read off it at 5 fps); a Hangul font only here, not on the pods
KO = [(0.0, 0.4, '만약'), (0.4, 0.8, '아이가'), (0.8, 1.4, '영화관에서'), (1.4, 1.8, '계속'), (1.8, 2.0, '의자를'), (2.0, 2.6, '찬다면'), (2.6, 3.2, '대부분은'),
      (3.2, 3.8, '정중하게'), (3.8, 4.4, '그만해 달라고'), (4.4, 5.0, '부탁합니다'), (5.0, 5.4, '하지만'), (5.4, 5.6, '당신은'), (5.6, 6.55, '프로듀서에요'),
      (6.55, 6.8, '그래서'), (6.8, 7.4, '그 킥을'), (7.4, 8.15, '샘플링합니다'), (8.15, 8.8, '베이스를'), (8.8, 9.9, '추가합니다'), (11.6, 12.0, '하이햇을'),
      (12.0, 12.95, '추가합니다'), (14.8, 15.6, '보컬과 FX를'), (15.6, 16.95, '추가합니다'), (17.6, 18.0, '그리고'), (18.0, 18.95, '하드 테크노를 만듭니다')]
FONT = 'C\\:/Windows/Fonts/malgunbd.ttf'
dt = ','.join(f"drawtext=fontfile='{FONT}':text='{k}':fontsize=50:fontcolor=white:borderw=6:bordercolor=black:x=(w-text_w)/2:y=1562:enable='between(t,{a:.2f},{b - 0.001:.3f})'" for a, b, k in KO)
ff('-i', f'{D}/video_gpu.mp4', '-i', SRC, '-map', '0:v', '-map', '1:a', '-vf', f'eq=gamma={GAM:.3f}:saturation=1.02,{dt}', *enc, files['9x16'])

A = {'luma_in': round(Y0, 1), 'gamma': round(GAM, 3)}
eb = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', files['9x16'], '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
summ = eb[eb.rindex('Summary:'):]
A['lufs'] = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1))
A['true_peak_dbtp'] = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1))
vd = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', files['9x16'], '-af', 'volumedetect', '-vn', '-f', 'null', '-'], capture_output=True, text=True).stderr
A['volumedetect'] = ' '.join(re.findall(r'(mean_volume: \S+ dB|max_volume: \S+ dB)', vd))
for c, o in files.items():
    pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
                                    'stream=codec_type,width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', o],
                                   capture_output=True, text=True).stdout)
    v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]
    dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', o, '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
    A[c] = {'size': f"{v['width']}x{v['height']}", 'rate': v['r_frame_rate'], 'frames': int(v['nb_read_frames']),
            'duration': float(pr['format']['duration']), 'clean': dec == ''}
json.dump(A, open(f'{D}/audit.json', 'w'), indent=1)
print(json.dumps(A, indent=1))
ff('-i', files['9x16'], '-vf', 'fps=1.5,scale=216:-1,tile=9x4', '-frames:v', '1', f'{D}/final_sheet.jpg')
os.makedirs(TAKE, exist_ok=True)
for c, o in files.items():
    shutil.copy2(o, f'{TAKE}/{RECIPE}_{c}.mp4')
print('take folder', TAKE)
