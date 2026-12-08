#!/usr/bin/env python3
"""ep977 "Power Line Falls on Your Car? Don't Get Out": a remake of YouTube sMsdVCY6ohY (Kitabel Film, 67.7 s, 9:16) on its ORIGINAL audio.
Word times from the source's own auto captions (analysis/sub.en-orig.json3), its on-screen phrases and highlighted words; build/ep977/mix.wav
is the source's soundtrack untouched.      python tools/ep977/prep.py"""
import json, os, re, subprocess
SRC = 'D:/Claude/crash-sandbox/assets/youtube/sMsdVCY6ohY'; D = 'build/ep977'; os.makedirs(D, exist_ok=True)
d = json.load(open(f'{SRC}/analysis/sub.en-orig.json3', encoding='utf8')); W = []
for e in d['events']:
    for s in e.get('segs', []):
        ts = (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000
        for i, w in enumerate(s['utf8'].split()): W.append([re.sub(r'\W', '', w).lower(), ts + 0.1 * i])
P = """If a power line|ever *falls on your|car|do *not get out.|*Not even one *step.|Right now|the *ground around you|could be carrying *thousands|of *volts|spreading out *in *rings|up to *35 *feet.|And forget the *rubber|*tires.|They're *not what's protecting|you.|The *metal *body is.|The current flows *around|you through the car|and into the *ground.|As long as you|*stay *inside|you're *not part of|the *path.|So *stay in.|*Hands *off the *door|and anything *metal.|Call *911 and tell|them a line is|*down on your car.|Someone runs over to|help,|wave them *back|yell at them to|*stay *away.|But if your car|catches *fire|you have to *leave.|Here's how.|Open the *door|cross your *arms|*jump *clear|so you *never *touch|the car and the|*ground at the same|time.|Land with *both *feet|*together.|Now *shuffle *away.|*Tiny steps|*feet always *touching.|Because one *big *step|and your legs bridge|*two voltage *rings.|The current goes *up|one *leg, *down|the other.|Here's the *twist.|A *silent line isn't|a *dead line.|The grid automatically tries|to switch it *back|on|*again and *again.|So if a *power|line ever falls on|your car"""
NUM = {'feet': 'ft'}
caps = []; i = 0
for ph in P.split('|'):
    ws = []
    for w in ph.split():
        hl = w.startswith('*'); w = w.lstrip('*'); key = re.sub(r'\W', '', w).lower()
        if i < len(W) and (W[i][0] == key or NUM.get(key) == W[i][0]): s = W[i][1]; i += 1
        else: print('?', w, W[i:i + 2]); s = ws[-1]['s'] + 0.15
        ws.append({'w': w, 's': round(s, 2), 'hl': hl})
    caps.append({'ws': ws, 'start': max(0, ws[0]['s'] - 0.05)})
print('used', i, 'of', len(W))
DUR = 67.72
for a, b in zip(caps, caps[1:]): a['end'] = min(b['start'], a['ws'][-1]['s'] + 1.1)
caps[-1]['end'] = DUR
json.dump({'lines': [], 'captions': [], 'phrases': caps, 'duration': DUR}, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
json.dump({'id': 'ep977', 'number': 977, 'title': "Power Line Falls on Your Car? Don't Get Out", 'tts': 'none (the original audio)', 'reference': 'YouTube sMsdVCY6ohY (Kitabel Film)', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': ' '.join(w['w'] for w in c['ws'])} for c in caps]}, open('episodes/ep977_power_line_falls_on_your_car.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/sMsdVCY6ohY.mp4', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', '-t', str(DUR), f'{D}/mix.wav'], check=True)
