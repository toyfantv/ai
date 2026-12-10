#!/usr/bin/env python3
"""ep1007: the timeline (no captions: the Short has none) and the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/tX0nhDCQs0c/tX0nhDCQs0c.mp4'; D = 'build/ep1007'; os.makedirs(D, exist_ok=True); DUR = 16.9
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1007', 'number': 1007, 'title': 'Lil Bro Sam is Home Alone', 'output': 'SAM1007.mp4', 'tts': 'none (the original audio)',
           'reference': "YouTube tX0nhDCQs0c (ARUmotion): remade beat for beat on its original soundtrack", 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1007_sam_home_alone.json', 'w', newline='\n'), indent=1)
