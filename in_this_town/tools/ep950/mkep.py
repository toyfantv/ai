#!/usr/bin/env python3
"""ep950: the timeline (word captions as the Short has them: one or two words, the key word yellow; word times from
faster-whisper small.en on the Short's own audio, analysis/words.json) and the episode JSON. The audio is the Short's own
stream, copied unchanged by finish.py."""
import json, os
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
SRC = f'{VF}/assets/youtube/8yqGuA4wgNc/8yqGuA4wgNc.mp4'
D = 'build/ep950'; os.makedirs(D, exist_ok=True); DUR = 20.666
# (start, text, highlighted word or None): grouped and coloured as the original's captions
C = [(0.0, 'THIS GUN', 'GUN'), (0.64, 'FIRES', None), (1.08, 'STRAIGHT', None), (1.64, 'THROUGH', None), (1.90, 'ITS OWN', None),
     (2.24, 'SPINNING', None), (2.62, 'PROPELLER', 'PROPELLER'), (3.96, 'WITHOUT A', None), (4.40, 'TRICK', 'TRICK'),
     (4.84, 'IT WOULD', None), (5.10, 'SHOOT ITS', None), (5.48, 'OWN BLADES', 'BLADES'), (5.92, 'OFF', None),
     (6.78, 'THE SECRET', None), (7.14, 'IS A', None), (7.54, 'CAM ON', 'CAM'), (8.02, 'THE ENGINE', 'ENGINE'),
     (9.04, 'WHEN THE', None), (9.32, 'BLADE IS', 'BLADE'), (9.64, 'CLEAR', 'CLEAR'), (10.32, 'ITS BUMP', 'BUMP'),
     (10.68, 'KICKS A', None), (11.22, 'ROD THAT', 'ROD'), (11.66, 'PULLS THE', None), (12.04, 'TRIGGER', 'TRIGGER'),
     (12.80, 'ONE BULLET', 'BULLET'), (13.38, 'SLIPS', None), (13.72, 'THROUGH', None), (14.02, 'THE GAP', 'GAP'),
     (14.94, 'THE BLADES', 'BLADES'), (15.26, 'CROSS THE', None), (15.72, 'BARRELS', 'BARRELS'), (15.96, 'ALMOST A', None),
     (16.30, 'HUNDRED', 'HUNDRED'), (16.60, 'TIMES A', None), (17.00, 'SECOND', None), (17.68, 'MISS THE', 'MISS'),
     (18.16, 'TIMING BY', None), (18.76, 'A', None), (18.90, 'HUNDREDTH', 'HUNDREDTH'), (19.34, 'OF A', None),
     (19.56, 'SECOND', None), (20.04, 'AND', None)]
caps = []
for i, (s, txt, hl) in enumerate(C):
    e = C[i + 1][0] if i + 1 < len(C) else DUR
    c = {'text': txt, 'start': s, 'end': e}
    if hl: c['hl'] = hl; c['color'] = 'yellow'
    caps.append(c)
W = json.load(open(f'{VF}/assets/youtube/8yqGuA4wgNc/analysis/words.json', encoding='utf8'))
json.dump({'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(w['w'] for w in W), 'start': 0, 'end': DUR, 'file': None, 'whisper': False, 'fx': None}],
           'captions': caps, 'duration': DUR, 'words': W}, open(f'{D}/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep950', 'number': 950, 'title': 'How Did WW2 Guns Fire Through Propellers?', 'output': 'PROP950.mp4',
           'tts': 'none (the original audio)', 'reference': 'YouTube 8yqGuA4wgNc (Cutaway Lab): remade shot for shot on its original soundtrack',
           'models': ['sf950_spitfire (KojfDiscord, CC BY 4.0)', 'sf950_spandau (jkillgore, CC BY 4.0)'],
           'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep950_ww2_guns_through_propellers.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions')
