#!/usr/bin/env python3
"""ep1022 "Cinema Seat Kicker -> Hard Techno": a remake of YouTube Short 1uPSwkGqPG8 (HOZONE, 25.02 s, 9:16) on its ORIGINAL audio.
No TTS, no DOM captions: the English word captions are drawn by the episode's overlay; the Korean subtitle line is drawn by
tools/ep1022/finish.py (ffmpeg, a Hangul font: the pods have none). The audio is the Short's own stream, copied by finish.py.
    python tools/ep1022/mkep.py"""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/1uPSwkGqPG8'
EP, D, DUR = 'ep1022', 'build/ep1022', 25.02
os.makedirs(D, exist_ok=True)
LINES = ['If a kid keeps kicking your seat at the movies,', 'most people politely ask them to stop,', 'but you are a producer,',
         'so you sample the kick,', 'add bass,', 'add hi-hats,', 'add vocals and FX,', 'and make hard techno.']
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
json.dump({'id': EP, 'number': 1022, 'title': 'Cinema Seat Kicker to Hard Techno', 'output': 'TECH1022_SeatKickerTechno.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube 1uPSwkGqPG8 (HOZONE): a producer samples the kid kicking his cinema seat into hard techno; remade shot for shot on its original audio',
           'audio': f'{SRC}/1uPSwkGqPG8.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio, Korean)', 'text': l} for l in LINES]},
          open('episodes/ep1022_seat_kicker_techno.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('ok', DUR)
