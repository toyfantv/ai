#!/usr/bin/env python3
"""ep946: the timeline (no word captions: the Short has only its title, drawn by ep946.js), the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
SRC = 'D:/Claude/crash-sandbox/assets/youtube/-qVT8I2gUYI/-qVT8I2gUYI.mp4'; D = 'build/ep946'; os.makedirs(D, exist_ok=True); DUR = 15.6
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep946', 'number': 946, 'title': 'Roblox Sell Lemons', 'output': 'LEMON946.mp4', 'tts': 'none (the original audio)', 'reference': 'YouTube -qVT8I2gUYI (ROBzone S2): remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep946_sell_lemons.json', 'w', newline='\n'), indent=1)
