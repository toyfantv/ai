#!/usr/bin/env python3
"""ep1018 "1s vs 1h" (shrimp under a hair dryer): the timeline and the episode JSON. No TTS and no word captions: the Short's only text
is its own 1s / 1m / 10m / 1h timer bar, drawn by the episode (web/episodes/ep1018.js). The audio is the Short's own stream, copied
unchanged by finish.py.   python tools/ep1018/mkep.py"""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/xDnToe-5KYc/xDnToe-5KYc.mp4'; D = 'build/ep1018'; os.makedirs(D, exist_ok=True); DUR = 56.3
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1018', 'number': 1018, 'title': '1s vs 1h', 'output': 'SHRIMP1018_1sVs1h.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube xDnToe-5KYc (Capybluh): a noob cooks a shrimp with a hair dryer for 1 second, 1 minute, 10 minutes and 1 hour; remade beat for beat on its original soundtrack',
           'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': 'One second. One minute. Ten minutes. One hour.'}]},
          open('episodes/ep1018_one_second_vs_one_hour.json', 'w', newline='\n'), indent=1)
print('ok')
