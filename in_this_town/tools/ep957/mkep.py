#!/usr/bin/env python3
"""ep957 "The Super Football Built by Soldiers": a remake of YouTube m2Gtkt-rbvI (The Gmod Player, 16.8 s, 9:16) on its ORIGINAL
audio. Captions: the source's own phrases and times (read off its frames at 10 fps). build/ep957/mix.wav is its soundtrack, untouched."""
import json, os, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/m2Gtkt-rbvI/src/m2Gtkt-rbvI.mp4'
D = 'build/ep957'; os.makedirs(D, exist_ok=True); DUR = 16.75
C = [(0, 'American soldiers'), (.5, 'would paint'), (1.4, 'footballs'), (1.7, 'to look like'), (2.4, 'watermelons'), (3.0, 'cut the top off'), (3.7, 'and hide three'),
     (4.4, 'or four grenades'), (5.0, 'inside'), (5.8, 'then place those'), (6.7, 'fake watermelons'), (7.5, 'out in real melon'), (8.0, 'fields'), (8.3, "each grenade's pin"),
     (9.0, 'was tied to'), (9.6, 'a thin wire'), (10.0, 'anchored to the'), (10.8, 'ground'), (11.1, 'so when hungry'), (11.8, 'enemy soldiers'), (12.6, 'grabbed a melon'),
     (13.4, 'and lifted it'), (13.9, 'the wires would'), (14.6, 'yank the'), (15.0, 'pins free'), (15.3, 'and the grenades'), (15.8, 'would'), (16.0, 'explode')]
HL = {'watermelons': 'green', 'or four grenades': 'red', 'fake watermelons': 'green', 'a thin wire': 'yellow', 'explode': 'red'}
caps = [{'text': w, 'hl': '', 'hls': [['*', HL[w]]] if w in HL else None, 'color': 'white', 'start': t, 'end': (C[i + 1][0] if i + 1 < len(C) else DUR)} for i, (t, w) in enumerate(C)]
TL = {'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(w for _, w in C), 'start': 0, 'end': DUR, 'file': None, 'whisper': False, 'fx': None}], 'captions': caps, 'scenes': {'0': 0}, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
json.dump({'id': 'ep957', 'number': 957, 'title': 'The Super Football Built by Soldiers', 'output': 'MELON957.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube m2Gtkt-rbvI (The Gmod Player), remade shot for shot on its original audio', 'audio': SRC, 'fps': 60, 'duration': DUR,
           'lines': [{'voice': 'narrator (original audio)', 'text': TL['lines'][0]['text']}]}, open('episodes/ep957_super_football.json', 'w', encoding='utf8', newline='\n'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/mix.wav'], check=True)
