#!/usr/bin/env python3
"""ep1003 (remake of YouTube Y12g6uaIchY, Roblox Captain "What Would You Say To The Next Person?!"): the timeline from
the ORIGINAL Short. The word captions and the chat bubbles are timed from the original's own frames (read at 6 fps,
crash-sandbox assets/youtube/Y12g6uaIchY/analysis/s6_*.png); the soundtrack -> build/ep1003/mix.wav, untouched.
    python tools/ep1003/mktl.py
"""
import json, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Y12g6uaIchY/Y12g6uaIchY.mp4'
D = 'build/ep1003'
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
# the word captions (one word on screen at a time, as in the original)
CAP = [('I', 4.95, 5.95), ('Ew.', 5.95, 7.6), ('How', 7.6, 8.3), ('dare', 8.3, 8.95), ('you?', 8.95, 9.42), ('What?', 9.42, 10.6),
       ('Nothing.', 10.6, 12.1), ('Bro,', 12.1, 12.45), ('you', 12.45, 12.62), ('suck.', 12.62, 13.42), ('Bro,', 13.42, 13.95),
       ('you', 13.95, 14.12), ('suck.', 14.12, 15.42),
       ('Wait,', 16.42, 17.75), ('no,', 17.75, 17.95), ('I', 17.95, 18.12), ("didn't", 18.12, 18.3), ('actually', 18.3, 18.6),
       ('mean', 18.6, 18.95), ('that.', 18.95, 19.3), ('Like', 19.3, 19.6), ('this', 19.6, 19.78), ('video', 19.78, 20.28),
       ('you', 20.28, 20.45), ('still', 20.45, 20.78), ('care', 20.78, 20.95), ('about', 20.95, 21.3), ('the', 21.3, 21.45),
       ('whale.', 21.45, 21.85)]
TL = {'lines': [], 'captions': [{'text': t, 'hl': None, 'color': 'white', 'start': a, 'end': b} for (t, a, b) in CAP],
      'words': [], 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
json.dump({'id': 'ep1003', 'number': 1003, 'title': 'What Would You Say To The Next Person?!', 'output': 'NEXT1003.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube Y12g6uaIchY (Roblox Captain): remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60,
           'duration': TL['duration'], 'lines': []}, open('episodes/ep1003_next_person.json', 'w', newline='\n'), indent=1)
print(len(CAP), 'captions, duration', TL['duration'])
