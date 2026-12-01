#!/usr/bin/env python3
"""ep769 (UNH-010 "Your Toaster Moves In With Your Neighbour") / ep770 (UNH-011 "There's a Cow in Your Bath"): frames -> the 9:16 main cut and a 16:9 (the 9:16 picture at
full height over a blurred, darkened fill of itself) with the mastered mix, a QC audit and a take folder for
crash-sandbox's finalize.py (a copy of ep751's finish).

    python tools/ep769/mix.py <ep>
    python tools/ep769/finish.py <ep>
    (crash-sandbox) python tools/finalize.py your_toaster_moves_in_with_your_neighbour --take recordings/your_toaster_moves_in_with_your_neighbour/ep769 --recipe toaster --cuts 9x16,16x9
    (crash-sandbox) python tools/finalize.py theres_a_cow_in_your_bath --take recordings/theres_a_cow_in_your_bath/ep770 --recipe cow --cuts 9x16,16x9
"""
import json
import os
import re
import shutil
import subprocess
import sys

EP = sys.argv[1] if len(sys.argv) > 1 else 'ep769'; D = f'build/{EP}'; OUT = 'output/Relatable_Originals'
STEM, STORY, RECIPE = {'ep769': ('TOAST769_YourToasterMovesInWithYourNeighbour', 'your_toaster_moves_in_with_your_neighbour', 'toaster'),
                       'ep770': ('COW770_TheresACowInYourBath', 'theres_a_cow_in_your_bath', 'cow')}[EP]
FPS = 60
DUR = json.load(open(f'{D}/timeline.json', encoding='utf8'))['duration']
NF = int(-(-DUR * FPS // 1))
TAKE = f'D:/Claude/crash-sandbox/recordings/{STORY}/{EP}'
os.makedirs(OUT, exist_ok=True)


def ff(*a):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-loglevel', 'error', *a], capture_output=True, text=True, check=True)


n = len([f for f in os.listdir(f'{D}/frames') if re.fullmatch(r'\d{5}\.jpg', f)])
print('frames', n, 'of', NF)
if n != NF:
    sys.exit('frame count is off')
if not os.path.exists(f'{D}/video_gpu.mp4') or os.path.getmtime(f'{D}/video_gpu.mp4') < os.path.getmtime(f'{D}/frames/{NF - 1:05d}.jpg'):
    ff('-framerate', str(FPS), '-i', f'{D}/frames/%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{D}/video_gpu.mp4')

# master: a light glue, a static gain to -14 LUFS from a loudnorm measurement, then a true-peak-safe limiter
ff('-i', f'{D}/mix.wav', '-af', 'acompressor=threshold=0.1:ratio=2.5:attack=10:release=150:makeup=1.5', '-c:a', 'pcm_f32le', f'{D}/mix_glue.wav')
p1 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/mix_glue.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
m = json.loads(p1[p1.rindex('{'):p1.rindex('}') + 1])
G = -13.8 - float(m['input_i'])
ff('-i', f'{D}/mix_glue.wav', '-af', f'volume={G:.2f}dB,aresample=192000,alimiter=limit=0.70:attack=1:release=60:level=false,aresample=48000',
   '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', f'{D}/master.wav')

enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart']
FILL = ('[0:v]split[a][b];[a]scale=1920:3414,crop=1920:1080:0:1167,boxblur=40:3,eq=brightness=-0.10:saturation=0.85[bg];'
        '[b]scale=608:1080:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:0[v]')
files = {'9x16': f'{OUT}/{STEM}_9x16.mp4', '16x9': f'{OUT}/{STEM}_16x9.mp4'}
ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-map', '0:v', '-map', '1:a', *enc, files['9x16'])
ff('-i', f'{D}/video_gpu.mp4', '-i', f'{D}/master.wav', '-filter_complex', FILL, '-map', '[v]', '-map', '1:a', *enc, files['16x9'])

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
