#!/usr/bin/env python3
"""ep1014: the timeline (no captions: the Short has none) and the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/RMRcyMHJSRM/RMRcyMHJSRM.mp4'; D = 'build/ep1014'; os.makedirs(D, exist_ok=True); DUR = 20.65
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1014', 'number': 1014, 'title': "Nurse, Wake Up! Something's at the Door!", 'output': 'NURSE1014.mp4', 'tts': 'none (the original audio)',
           'reference': "YouTube RMRcyMHJSRM (BMuMAnimation): remade beat for beat on its original soundtrack", 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1014_nurse_door.json', 'w', newline='\n'), indent=1)
