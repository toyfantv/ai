#!/usr/bin/env python3
"""ep1004: the timeline (the voice envelope for the jaw, the speech spans from faster-whisper's word times) and the episode JSON.
No TTS, no word captions: the Short's own audio, copied unchanged by finish.py; its one static caption is drawn by the episode."""
import json, os, subprocess, math, struct
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Y4d4JO8j0LQ/Y4d4JO8j0LQ.mp4'
WORDS = 'D:/Claude/crash-sandbox/assets/youtube/Y4d4JO8j0LQ/analysis/words.json'
D = 'build/ep1004'; os.makedirs(D, exist_ok=True); DUR = 10.7
# the voice band's envelope at 60 per second (300-3000 Hz), normalised to its 95th percentile
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-vn', '-ac', '1', '-ar', '16000', '-af', 'highpass=f=300,lowpass=f=3000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
n = len(raw) // 2; x = struct.unpack(f'<{n}h', raw[:n * 2]); hop = 16000 // 60
env = [math.sqrt(sum(v * v for v in x[i:i + hop]) / hop) for i in range(0, n - hop, hop)]
ref = sorted(env)[int(len(env) * 0.95)] or 1
env = [round(min(1.0, max(0.0, (e / ref - 0.25) / 0.75)), 3) for e in env]
words = json.load(open(WORDS)) if os.path.exists(WORDS) else []
# speech spans: words merged across gaps under 0.25 s
sp = []
for w, a, b in words:
    if sp and a - sp[-1][1] < 0.25: sp[-1][1] = b
    else: sp.append([a, b])
json.dump({'lines': [], 'captions': [], 'duration': DUR, 'env': env, 'speech': sp, 'words': words}, open(f'{D}/timeline.json', 'w'))
json.dump({'id': 'ep1004', 'number': 1004, 'title': "Chicky's Halloween Mask (BTS)", 'output': 'CHICKMASK1004.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube Y4d4JO8j0LQ (Ben_L_007): a parody remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1004_chicky_mask.json', 'w', newline='\n'), indent=1)
print('env', len(env), 'speech', sp)
