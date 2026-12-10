#!/usr/bin/env python3
"""ep1001 (parody remake of YouTube Bh-w20O-EvY, Xonova USA): the timeline from the ORIGINAL Short and its soundtrack, untouched.
The lines (speaker, text, start, end) are from faster-whisper word times on the original audio (crash-sandbox
assets/youtube/Bh-w20O-EvY/analysis/words.json), assigned to speakers by ear and by the original's mouths. No captions: the Short has none.
    python tools/ep1001/mktl.py
"""
import json, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/Bh-w20O-EvY/Bh-w20O-EvY.mp4'
D = 'build/ep1001'
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
# (speaker: hs = the speedster, dr = the doctor, bb = the baby; text; start; end)
L = [('hs', 'Is that a mini Eggman?', 0.85, 2.78),
     ('bb', 'I will destroy you!', 4.06, 5.38),
     ('bb', 'I will destroy you!', 6.36, 7.58),
     ('hs', "Aww, you're too cute to be evil.", 7.88, 10.38),
     ('dr', 'Give me back my baby!', 12.78, 15.14),
     ('hs', "Wait, that's your son?", 16.42, 17.84),
     ('dr', 'Not my mustache!', 18.36, 19.4)]
TL = {'lines': [{'i': i, 'role': r, 'text': t, 'start': a, 'end': b, 'file': None, 'whisper': False, 'fx': None} for i, (r, t, a, b) in enumerate(L)],
      'captions': [], 'words': [], 'scenes': {}, 'duration': round(dur, 3)}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'{D}/mix.wav'], check=True)
json.dump({'id': 'ep1001', 'number': 1001, 'title': "Baby Egg Stole His Dad's Moustache", 'output': 'EGG1001.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube Bh-w20O-EvY (Xonova USA): a parody remade beat for beat on its original soundtrack', 'audio': SRC, 'fps': 60, 'duration': TL['duration'], 'lines': TL['lines']},
          open('episodes/ep1001_eggman_mustache.json', 'w', newline='\n'), indent=1)
print(len(L), 'lines, duration', TL['duration'])
