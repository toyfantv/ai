#!/usr/bin/env python3
"""ep1010 (remake of YouTube Tyi55f5h8Ik, KlassyVA "Sonic Became Her Vessel"): the timeline from the ORIGINAL Short.
The lines are timed from faster-whisper word times (base.en, analysis/words.json) and the original's text reveals (scene-change times of its chat bubbles: 1.12, 2.42, 4.30, 5.21,
6.07, 7.04, 9.88, 10.56, 11.31) and its waveform (crash-sandbox assets/youtube/Tyi55f5h8Ik/analysis). Captions are short
phrases (OddTilt style), swears censored with one *. The soundtrack -> build/ep1010/mix.wav, untouched.
    python tools/ep1010/mktl.py
"""
import json, os, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Tyi55f5h8Ik/Tyi55f5h8Ik.mp4'
D = 'build/ep1010'; os.makedirs(D, exist_ok=True)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
# (role, spoken text, start, end, [(caption, start, end)])
L = [('tess', 'Annie!', 0.02, 0.5, [('ANNIE!', 0.0, 1.12)]),
     ('annie', 'Tess, what happened?', 1.18, 2.16, [('TESS,', 1.12, 1.62), ('WHAT HAPPENED?', 1.62, 2.42)]),
     ('tess', "I've been banned for twenty four hours", 2.54, 4.14, [("I'VE BEEN BANNED", 2.42, 3.24), ('FOR 24 HOURS', 3.24, 4.3)]),
     ('tess', 'and my only means of', 4.4, 5.24, [('AND MY ONLY', 4.3, 4.8), ('MEANS OF', 4.8, 5.21)]),
     ('tess', 'communication', 5.24, 5.66, [('COMMUNICATION', 5.21, 5.85)]),
     ('tess', 'is Sonic.', 5.85, 6.62, [('IS SONIC.', 5.85, 7.04)]),
     ('tess', 'He is my vessel.', 7.06, 7.84, [('HE IS', 7.04, 7.36), ('MY VESSEL.', 7.36, 8.2)]),
     ('annie', 'Oh fuck, oh shit, oh my god', 8.22, 9.7, [('OH F*CK', 8.2, 8.7), ('OH SH*T', 8.7, 9.14), ('OH MY GOD', 9.14, 9.84)]),
     ('tess', 'So Annie, are you okay?', 9.84, 11.04, [('SO ANNIE,', 9.84, 10.6), ('ARE YOU OKAY?', 10.6, 11.31)]),
     ('tess', 'Are you okay, Annie?', 11.36, 12.2, [('ARE YOU OKAY,', 11.31, 12.0), ('ANNIE?', 12.0, dur)])]
TL = {'lines': [{'i': i, 'role': r, 'text': t, 'start': a, 'end': b, 'file': None, 'whisper': False, 'fx': None} for i, (r, t, a, b, _) in enumerate(L)],
      'captions': [{'text': c, 'hl': None, 'hls': [['*', r]], 'color': 'white', 'start': s, 'end': e} for (r, t, a, b, cs) in L for (c, s, e) in cs],
      'words': [], 'scenes': {str(i): x[2] for i, x in enumerate(L)}, 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
json.dump({'id': 'ep1010', 'number': 1010, 'title': 'Sonic Became Her Vessel', 'output': 'SONIC1010.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube Tyi55f5h8Ik (KlassyVA): remade beat for beat on its original soundtrack, as a parody', 'audio': SRC, 'fps': 60,
           'duration': round(dur, 3), 'lines': []}, open('episodes/ep1010_sonic_vessel.json', 'w', newline='\n'), indent=1)
print(len(L), 'lines,', len(TL['captions']), 'captions, duration', TL['duration'])
