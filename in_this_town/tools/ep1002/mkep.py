#!/usr/bin/env python3
"""ep1002: the timeline (no captions: the Short has none) and the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/XnTBXfpcrtQ/XnTBXfpcrtQ.mp4'; D = 'build/ep1002'; os.makedirs(D, exist_ok=True); DUR = 15.6
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1002', 'number': 1002, 'title': "Real Life vs Roblox: Don't Steal a Toddler's Chair", 'output': 'CHAIR1002.mp4', 'tts': 'none (the original audio)',
           'reference': "YouTube XnTBXfpcrtQ (Black Bacon Motion): remade beat for beat on its original soundtrack", 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1002_toddler_chair.json', 'w', newline='\n'), indent=1)
