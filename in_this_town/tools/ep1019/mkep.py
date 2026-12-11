#!/usr/bin/env python3
"""ep1019: the timeline (no word captions: the Short's text is its chat bubbles, drawn by the episode) and the episode JSON.
The audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
VF = 'D:/Claude/crash-sandbox/assets/youtube/goNZ_TCWSz8'
SRC = f'{VF}/goNZ_TCWSz8.mp4'; D = 'build/ep1019'; os.makedirs(D, exist_ok=True); DUR = 28.98
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w', encoding='utf8'), indent=0)
json.dump({'id': 'ep1019', 'number': 1019, 'title': 'Ranked Pun Lobby', 'output': 'PUN1019.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube goNZ_TCWSz8 (BrochachoYT): two rival lawyers trade ocean puns by text, remade beat for beat on its original audio', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1019_ranked_pun_lobby.json', 'w', newline='\n'), indent=1)
print('ok', DUR)
