#!/usr/bin/env python3
"""ep947: the timeline (no captions: the Short has none) and the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/8uU4t4WPFRU/8uU4t4WPFRU.mp4'; D = 'build/ep947'; os.makedirs(D, exist_ok=True); DUR = 20.4
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep947', 'number': 947, 'title': "Wake Up, Someone's in the Closet", 'output': 'CLOSET947.mp4', 'tts': 'none (the original audio)',
           'reference': "YouTube 8uU4t4WPFRU (Skit Happens 3D): remade beat for beat on its original soundtrack", 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep947_closet_wake_up.json', 'w', newline='\n'), indent=1)
