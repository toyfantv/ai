#!/usr/bin/env python3
"""ep1009: the timeline (no captions: the comic's balloons are drawn by the episode) and the episode JSON; the audio is the Short's own stream, copied unchanged by finish.py."""
import json, os, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/IwJF3NCRmEU/IwJF3NCRmEU.mp4'; D = 'build/ep1009'; os.makedirs(D, exist_ok=True)
DUR = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout), 3)
json.dump({'lines': [], 'captions': [], 'duration': DUR}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1009', 'number': 1009, 'title': 'The Pale Lady Lost Her Husband', 'output': 'PALELADY1009.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube IwJF3NCRmEU (WhyNot? ComicDubs, comic by Catarium): the comic remade as a 3D scene, beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1009_pale_lady.json', 'w', newline='\n'), indent=1)
print('duration', DUR)
