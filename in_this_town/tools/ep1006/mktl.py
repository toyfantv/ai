#!/usr/bin/env python3
"""ep1006 (remake of YouTube o-NE34mX3GQ, AuraRoblox "His Friends BURIED Him In The SAND"): the timeline from the ORIGINAL Short.
The narration is the original's soundtrack, untouched (build/ep1006/mix.wav). The captions are drawn by the episode itself
(web/episodes/ep1006.js CAPS), timed from the original's own on-screen captions (crash-sandbox
assets/youtube/o-NE34mX3GQ/analysis/caps5fps.png), so the timeline carries no lines.
    python tools/ep1006/mktl.py
"""
import json, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/o-NE34mX3GQ/o-NE34mX3GQ.mp4'
D = 'build/ep1006'
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
TL = {'lines': [], 'captions': [], 'words': [], 'scenes': {}, 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
print('duration', TL['duration'])
