#!/usr/bin/env python3
"""ep894 ("The Strange Spider from Spain"): frames -> the 9:16 cut with the source's original audio UNCHANGED (only
encoded to AAC: no compressor, no loudnorm, no limiter), a QC audit and a take folder for crash-sandbox's finalize.py
(from ep853's finish).

    python tools/ep894/mktl.py      (mix.wav = the source's audio, decoded)
    python tools/ep894/finish.py
    (crash-sandbox) python tools/finalize.py the_strange_spider_from_spain --take recordings/the_strange_spider_from_spain/ep894 --recipe story --cuts 9x16
"""
import json
import os
import re
import shutil
import subprocess
import sys

EP = 'ep894'; D = f'build/{EP}'; OUT = 'output/Story_Shorts'
STEM, STORY, RECIPE = 'SPIDER894_StrangeSpiderFromSpain', 'the_strange_spider_from_spain', 'story'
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

# the original audio, as it is (the user: use the original audio)
shutil.copy2(f'{D}/mix.wav', f'{D}/master.wav')

enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart']
files = {'9x16': f'{OUT}/{STEM}_9x16.mp4'}
ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-map', '0:v', '-map', '1:a', *enc, files['9x16'])

A = {}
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
