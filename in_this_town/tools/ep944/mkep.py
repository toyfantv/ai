#!/usr/bin/env python3
"""ep944: the timeline (no captions: the Short's only text is its end card, drawn by the episode), the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/1hBaDWGw49Y/1hBaDWGw49Y.mp4'; D = 'build/ep944'; os.makedirs(D, exist_ok=True); DUR = 22.55
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep944', 'number': 944, 'title': 'Good Always Comes Back', 'output': 'GOOD944.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube 1hBaDWGw49Y (MiAnimation): remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep944_good_always_comes_back.json', 'w', newline='\n'), indent=1)
