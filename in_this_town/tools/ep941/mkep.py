#!/usr/bin/env python3
"""ep941: the timeline (no captions: the Short has none), the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/uY3boilc6Nk/uY3boilc6Nk.mp4'; D = 'build/ep941'; os.makedirs(D, exist_ok=True); DUR = 12.85
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep941', 'number': 941, 'title': 'Purple Dinosaur Parody', 'output': 'DINO941.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube uY3boilc6Nk (animunch): remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep941_purple_dinosaur_parody.json', 'w', newline='\n'), indent=1)
