#!/usr/bin/env python3
"""ep997 "The Soldier Inside the Crocodile": a remake of YouTube 9gRBglSRFPQ (The Gmod Player, 17.6 s, 9:16) on its ORIGINAL audio.
Captions = the source's own phrases at its word times (faster-whisper). mix.wav = the source's soundtrack (+ quiet effects: sfx.py).
    python tools/ep997/mkep.py"""
import json, os, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/9gRBglSRFPQ/9gRBglSRFPQ.mp4'; D = 'build/ep997'; os.makedirs(D, exist_ok=True)
DUR = 17.5
C = [(0, 'A soldier attaches'), (0.86, 'a fake'), (1.24, "crocodile's eye"), (2.08, 'and paints'), (2.58, 'the skin'), (2.98, 'to look alive'), (3.9, 'He hides near'), (4.48, 'a river'), (4.78, 'filled with real'), (5.48, 'crocodiles'),
     (6.36, 'waiting as'), (6.76, 'the enemy passes'), (7.46, 'by'), (8.0, 'The American'), (8.38, 'soldier'), (8.8, 'slips inside with an'), (9.86, 'M3 Grease Gun'), (11.0, 'Days later'), (11.76, 'Vietnamese'), (12.0, 'soldiers arrive by'), (12.98, 'raft'),
     (13.54, 'Suddenly one'), (14.24, 'crocodile moves'), (14.96, 'gunfire'), (15.42, 'erupts'), (16.08, 'an ambush'), (16.48, 'no one escapes')]
GAPS = {'to look alive': 3.8, 'crocodiles': 6.3, 'by': 7.95, 'M3 Grease Gun': 10.95, 'raft': 13.45, 'erupts': 16.05, 'no one escapes': 17.3}
caps = [{'text': x, 'hl': '', 'hls': None, 'color': 'white', 'start': s, 'end': GAPS.get(x, C[i + 1][0] if i + 1 < len(C) else DUR)} for i, (s, x) in enumerate(C)]
json.dump({'lines': [{'i': 0, 'role': 'narrator', 'text': ' '.join(x for _, x in C), 'start': 0, 'end': 17.2, 'file': None, 'whisper': False, 'fx': None}], 'captions': caps, 'words': [], 'scenes': {'0': 0}, 'duration': DUR}, open(f'{D}/timeline.json', 'w', newline='\n'), indent=1)
json.dump({'id': 'ep997', 'number': 997, 'title': 'The Soldier Inside the Crocodile', 'output': 'CROC997_SoldierInsideCrocodile.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 9gRBglSRFPQ (The Gmod Player), remade shot for shot on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': x} for _, x in C]},
          open('episodes/ep997_soldier_inside_the_crocodile.json', 'w', newline='\n'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/orig.wav'], check=True)
