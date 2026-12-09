#!/usr/bin/env python3
"""ep949 (remake of YouTube dI7RBsasmPM, Raze24 "Coolkidd Ragebaits Elliot"): the timeline from the ORIGINAL Short.
Elliot's lines and their captions are timed from the original's own on-screen captions (read frame by frame at 10 fps,
crash-sandbox assets/youtube/dI7RBsasmPM/analysis/cap10.png) and its waveform; the sign's words from the sign itself.
Captions only on Elliot's shots, as in the original. The soundtrack -> build/ep949/mix.wav, untouched.
    python tools/ep949/mktl.py
"""
import json, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/dI7RBsasmPM/dI7RBsasmPM.mp4'
D = 'build/ep949'
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
# (text, voice start, voice end, caption start, caption end)
L = [('Wait.', 6.0, 6.4, 6.0, 7.3),
     ('OH MY GOD!', 11.4, 12.3, 11.4, 12.5),
     ('OHHHHH', 12.5, 13.05, 12.5, 13.1),
     ("HE'S TROLLING!", 13.15, 13.6, 13.1, 13.7),
     ('This kid is trolling.', 13.7, 14.3, 13.7, 14.4),
     ('This kid is trolling!', 14.4, 14.95, 14.4, 15.0),
     ('Oh my god.', 15.1, 15.7, 15.05, 15.9),
     ('WAIT!', 17.0, 17.45, 16.95, 17.8),
     ('OH MY-', 17.8, 18.25, 17.8, 18.5),
     ('GRR', 18.55, 19.0, 18.5, 19.2),
     ('GODDDD!!!', 19.3, 20.05, 19.2, 20.12)]
TL = {'lines': [{'i': i, 'role': 'elliot', 'text': t, 'start': a, 'end': b, 'file': None, 'whisper': False, 'fx': None} for i, (t, a, b, c, d) in enumerate(L)],
      'captions': [{'text': t, 'hl': None, 'hls': [['*', 'raze']], 'color': 'white', 'start': c, 'end': d} for (t, a, b, c, d) in L],
      'words': [], 'scenes': {str(i): x[1] for i, x in enumerate(L)}, 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print(len(L), 'lines, duration', TL['duration'])
