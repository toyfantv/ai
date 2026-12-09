#!/usr/bin/env python3
"""ep943: the timeline (no captions: the Short has none, and no speech), the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/2UnkUY28ySw/2UnkUY28ySw.mp4'; D = 'build/ep943'; os.makedirs(D, exist_ok=True); DUR = 14.07
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep943', 'number': 943, 'title': 'Upside-Down Umbrella', 'output': 'UMBRELLA943.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 2UnkUY28ySw (MindFlip Stories): a 2D stickman gag remade beat for beat in 3D on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep943_upside_down_umbrella.json', 'w', newline='\n'), indent=1)
