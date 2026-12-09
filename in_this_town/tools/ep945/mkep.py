#!/usr/bin/env python3
"""ep945: the timeline (the Short's word captions: chunks with the spoken word in red, times read off the source's own
highlight changes, tools/ep945/NOTES.md) and the episode JSON; the audio is the Short's own stream, copied by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/eKneO_Vq964/eKneO_Vq964.mp4'; D = 'build/ep945'; os.makedirs(D, exist_ok=True); DUR = 26.7
# chunk: [(word, start)...], end (None = the next chunk's start)
C = [([('IF', 0.0), ('YOU', 0.167), ('EVER', 0.3)], None), ([('GOT', 0.5), ('STABBED', 0.667), ('WITH', 1.067)], None),
     ([('A', 1.3), ('PEN', 1.467), ('IN', 1.7)], None), ([('SCHOOL', 1.9)], 2.467),
     ([('THAT', 2.567), ('BLUE', 2.7), ('DOT', 3.0)], None), ([('IS', 3.3), ('A', 3.567), ('REAL', 3.867)], None), ([('TATTOO', 4.067)], 4.767),
     ([('PEN', 4.867), ('INK', 5.0), ("ISN'T", 5.2)], None), ([('WATERY', 5.7)], None), ([("IT'S", 6.3), ('A', 6.467), ('THICK', 6.567)], None),
     ([('OIL', 6.867), ('PACKED', 7.267), ('WITH', 7.667)], None), ([('BLUE', 7.933), ('DYE', 8.233)], 8.833),
     ([('AND', 8.967), ('THE', 9.2), ('TINY', 9.367)], None), ([('METAL', 9.633), ('BALL', 9.9), ('AT', 10.2)], None),
     ([('THE', 10.367), ('TIP', 10.5), ('ROLLED', 10.733)], None), ([('IT', 11.067), ('STRAIGHT', 11.267), ('INTO', 11.7)], None),
     ([('YOUR', 11.967), ('SKIN', 12.167)], 12.7), ([('YOUR', 12.733), ('IMMUNE', 12.867), ('CELLS', 13.133)], None),
     ([('SWALLOWED', 13.467), ('IT', 13.9)], None), ([('BUT', 14.2), ('THEY', 14.367), ("CAN'T", 14.6)], None),
     ([('BREAK', 14.933), ('IT', 15.033), ('DOWN', 15.2)], None), ([('SO', 15.667), ('THEY', 15.967), ('HOLD', 16.267)], None),
     ([('ONTO', 16.533), ('IT', 16.8), ('FOREVER', 17.1)], 17.733), ([('AND', 17.767)], None),
     ([('IF', 17.9), ('YOUR', 18.033), ('DOT', 18.2)], None), ([('FADED', 18.4)], None), ([('THAT', 19.033)], None),
     ([('INK', 19.3), ("DIDN'T", 19.667), ('LEAVE', 20.067)], None), ([('YOUR', 20.567)], None),
     ([('CELLS', 20.7), ('CARRIED', 21.033), ('IT', 21.467)], None), ([('UP', 21.6), ('TO', 21.733), ('THE', 21.9)], None),
     ([('LYMPH', 22.033), ('NODES', 22.233), ('IN', 22.533)], None), ([('YOUR', 22.7), ('ARMPIT', 22.833), ('WHICH', 23.467)], None),
     ([('MEANS', 23.633), ('YOU', 23.933), ('GOT', 24.333)], None), ([('A', 24.467), ('PRISON', 24.633), ('TATTOO', 24.933)], None),
     ([('IN', 25.4), ('THIRD', 25.667), ('GRADE', 25.933)], 26.533)]
chunks = []
for i, (ws, end) in enumerate(C):
    chunks.append({'ws': [w for w, _ in ws], 'ts': [t for _, t in ws], 'start': ws[0][1], 'end': end if end is not None else C[i + 1][0][0][1]})
json.dump({'lines': [], 'captions': [], 'chunks': chunks, 'duration': DUR}, open(f'{D}/timeline.json', 'w'), indent=0)
json.dump({'id': 'ep945', 'number': 945, 'title': 'Remember the Pen Fights in School?', 'output': 'PEN945.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube eKneO_Vq964 (Classic Film Rewinds): remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60,
           'duration': DUR, 'lines': []}, open('episodes/ep945_pen_fights.json', 'w', newline='\n'), indent=1)
print(len(chunks), 'chunks', sum(len(c['ws']) for c in chunks), 'words')
