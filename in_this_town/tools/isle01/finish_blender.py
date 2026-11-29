#!/usr/bin/env python3
"""isle01 rendered in Blender (the user, 2026-11-28: "actually use blender instead, based on your learnings from the flicky
video"): the Blender frames -> the Flicky finish -> the 9:16 main cut and a 16:9 (blur fill), the mastered mix, an audit and the
take folder for crash-sandbox's finalize.py. The three.js-render version is finish.py; this one differs in:
  - the frames: crash-sandbox shots/blender/isle01_three/full/frames/%05d.png, 30 fps, frame f = t * 30 (three_take.py);
  - the captions: drawn here after the grade and the ink (Gochi Hand, lower case, the renderer's size and place), from the
    bake's caption track (build/isle01/bake/bake.json `extra.captions`);
  - the take folder: recordings/island_that_keeps_me_ep1/isle01_blender.

    python tools/isle01/finish_blender.py
    (crash-sandbox) python tools/finalize.py island_that_keeps_me_ep1 --take recordings/island_that_keeps_me_ep1/isle01_blender --recipe isle --cuts 9x16,16x9
"""
import json
import os
import re
import shutil
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

EP = 'isle01'; D = f'build/{EP}'; BD = f'{D}/blender'; OUT = 'output/Island_That_Keeps_Me'; STEM = 'ISLE01_TodayIsMyFirstDay_blender'
CS = 'D:/Claude/crash-sandbox'
FR = f'{CS}/shots/blender/isle01_three/full/frames'
B = json.load(open(f'{D}/bake/bake.json', encoding='utf8'))
FPS, N = B['fps'], B['frames']
T = B['extra']['T']
TAKE = f'{CS}/recordings/island_that_keeps_me_ep1/isle01_blender'
os.makedirs(OUT, exist_ok=True); os.makedirs(BD, exist_ok=True)


def ff(*a):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-loglevel', 'error', *a], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-2000:])


def py(*a):
    r = subprocess.run([sys.executable, *a], cwd=CS, capture_output=True, text=True)
    print(r.stdout[-1500:], r.stderr[-1500:])
    if r.returncode:
        sys.exit(f'failed: {a[0]}')


n = len([f for f in os.listdir(FR) if re.fullmatch(r'\d{5}\.png', f)])
print('frames', n, 'of', N)
if n != N:
    sys.exit('frame count is off')
here = os.path.abspath(BD).replace('\\', '/')
if not os.path.exists(f'{BD}/video.mp4') or os.path.getmtime(f'{BD}/video.mp4') < os.path.getmtime(f'{FR}/{N - 1:05d}.png'):
    ff('-framerate', str(FPS), '-i', f'{FR}/%05d.png', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{BD}/video.mp4')
# the grade per beat (warm, sepia from the wake, night on the hill), then the ink burst on the rock hit (the lead's mask from
# the renderer's ?mask=1 pass at the same camera: crash-sandbox shots/blender/isle01/full/masks)
py('tools/edit/flicky_grade.py', f'{here}/video.mp4', f'{here}/video_graded.mp4',
   '--seg', '0:warm', '--seg', f"{T['wake']:.2f}:sepia", '--seg', f"{T['s17']:.2f}:night")
py('tools/edit/inkframes.py', 'burst', f'{here}/video_graded.mp4', '--at', f"{T['ink']:.2f}", '--take', EP, '--who', 'lead',
   '--recipe', 'wind', '--burn', f"{min(2.4, T['wake'] - T['ink'] - 0.05):.2f}", '--out', f'{here}/video_ink.mp4')

# the captions: static hand lettering (no pop), lower case, white with a soft dark shadow, centred at y 1330
font = ImageFont.truetype('web/fonts/GochiHand-Regular.ttf', 86)
caps = [c for c in B['extra']['captions'] if c['text'].strip()]
os.makedirs(f'{BD}/caps', exist_ok=True)
for i, c in enumerate(caps):
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
    txt = c['text'].lower()
    words, lines, cur = txt.split(), [], ''
    for w in words:   # wrap inside 60..1020
        t2 = (cur + ' ' + w).strip()
        if font.getlength(t2) > 960 and cur:
            lines.append(cur); cur = w
        else:
            cur = t2
    lines.append(cur)
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(im)
    for j, ln in enumerate(lines):
        x = 540 - font.getlength(ln) / 2; y = 1330 + j * 86
        ds.text((x, y + 3), ln, font=font, fill=(0, 0, 0, 235))
    sh = sh.filter(ImageFilter.GaussianBlur(7))
    for j, ln in enumerate(lines):
        x = 540 - font.getlength(ln) / 2; y = 1330 + j * 86
        ds2 = ImageDraw.Draw(sh); ds2.text((x, y + 3), ln, font=font, fill=(0, 0, 0, 200))
    im = Image.alpha_composite(sh, im)
    d = ImageDraw.Draw(im)
    for j, ln in enumerate(lines):
        x = 540 - font.getlength(ln) / 2; y = 1330 + j * 86
        d.text((x, y), ln, font=font, fill=(255, 255, 255, 255))
    im.save(f'{BD}/caps/c{i:03d}.png')
args, chain, last = [], [], '0:v'
for i, c in enumerate(caps):
    args += ['-i', f'{BD}/caps/c{i:03d}.png']
    o = f'v{i}'
    chain.append(f"[{last}][{i + 1}:v]overlay=0:0:enable='between(t,{c['start']:.3f},{c['end'] - 0.001:.3f})'[{o}]")
    last = o
open(f'{BD}/caps.txt', 'w').write(';'.join(chain))
ff('-i', f'{BD}/video_ink.mp4', *args, '-filter_complex_script', f'{BD}/caps.txt', '-map', f'[{last}]', '-c:v', 'libx264', '-preset', 'medium',
   '-crf', '14', '-pix_fmt', 'yuv420p', f'{BD}/video_caps.mp4')

# master: the same mix as the three.js cut (build/isle01/mix.wav: the timeline is the same), -14 LUFS
if not os.path.exists(f'{D}/master.wav'):
    ff('-i', f'{D}/mix.wav', '-af', 'acompressor=threshold=0.1:ratio=2.5:attack=10:release=150:makeup=1.5', '-c:a', 'pcm_f32le', f'{D}/mix_glue.wav')
    p1 = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/mix_glue.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'],
                        capture_output=True, text=True).stderr
    m = json.loads(p1[p1.rindex('{'):p1.rindex('}') + 1])
    G = -13.8 - float(m['input_i'])
    ff('-i', f'{D}/mix_glue.wav', '-af', f'volume={G:.2f}dB,aresample=192000,alimiter=limit=0.70:attack=1:release=60:level=false,aresample=48000',
       '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', f'{D}/master.wav')

enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart']
FILL = ('[0:v]split[a][b];[a]scale=1920:3414,crop=1920:1080:0:1167,boxblur=40:3,eq=brightness=-0.10:saturation=0.85[bg];'
        '[b]scale=608:1080:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:0[v]')
files = {'9x16': f'{OUT}/{STEM}_9x16.mp4', '16x9': f'{OUT}/{STEM}_16x9.mp4'}
ff('-i', f'{BD}/video_caps.mp4', '-i', f'{D}/master.wav', '-map', '0:v', '-map', '1:a', *enc, files['9x16'])
ff('-i', f'{BD}/video_caps.mp4', '-i', f'{D}/master.wav', '-filter_complex', FILL, '-map', '[v]', '-map', '1:a', *enc, files['16x9'])

A = {}
eb = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', files['9x16'], '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'],
                    capture_output=True, text=True).stderr
summ = eb[eb.rindex('Summary:'):]
A['lufs'] = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1))
A['true_peak_dbtp'] = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1))
for c, o in files.items():
    pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
                                    'stream=codec_type,width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', o],
                                   capture_output=True, text=True).stdout)
    v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]
    dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', o, '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
    A[c] = {'size': f"{v['width']}x{v['height']}", 'rate': v['r_frame_rate'], 'frames': int(v['nb_read_frames']),
            'duration': float(pr['format']['duration']), 'clean': dec == ''}
json.dump(A, open(f'{BD}/audit.json', 'w'), indent=1)
print(json.dumps(A, indent=1))
ff('-i', files['9x16'], '-vf', 'fps=1.5,scale=216:-1,tile=10x10', '-frames:v', '1', f'{BD}/final_sheet.jpg')
os.makedirs(TAKE, exist_ok=True)
for c, o in files.items():
    shutil.copy2(o, f'{TAKE}/isle_{c}.mp4')
print('take folder', TAKE)
