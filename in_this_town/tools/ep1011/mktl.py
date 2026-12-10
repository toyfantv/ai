#!/usr/bin/env python3
"""ep1011 "Season 1 villains must make at least ONE return": a remake of YouTube Short 5i3flfJIMYE (Chips and Gears, 17.81 s,
a voiced Tumblr text post) on its ORIGINAL audio. No TTS: the hero's and the villain's lines and one-word captions come from
faster-whisper word times (crash-sandbox assets/youtube/5i3flfJIMYE/analysis/words.json); swears censored with *.
Writes build/ep1011/timeline.json, build/ep1011/beats.json (the staging's beats) and the episode JSON.
    python tools/ep1011/mktl.py"""
import json, os, re
SRC = 'D:/Claude/crash-sandbox/assets/youtube/5i3flfJIMYE'
EP, D, DUR = 'ep1011', 'build/ep1011', 17.81
os.makedirs(D, exist_ok=True)
W = json.load(open(f'{SRC}/analysis/words.json', encoding='utf8'))
# the four lines (whisper's segments): who says each
ROLES = ['hero', 'villain', 'hero', 'villain']
BREAKS = [0.0, 3.1, 6.2, 9.6, 99]
lines = []
for i, r in enumerate(ROLES):
    ws = [w for w in W if BREAKS[i] <= w['s'] < BREAKS[i + 1]]
    lines.append({'i': i, 'role': r, 'text': ' '.join(w['w'] for w in ws), 'start': ws[0]['s'], 'end': ws[-1]['e'], 'file': None, 'whisper': False, 'fx': None})
CENSOR = {'SHIT': 'SH*T', 'DAMN': 'D*MN'}
YEL = {'VILLAIN', 'SEASON', 'ONE', 'FIVE', 'REDEMPTION', 'VILLAIN', 'PROBLEMS', 'DAYS'}
caps = []
for w in W:
    t = re.sub(r'[.,!?;:]+$', '', w['w']).upper()
    t = CENSOR.get(t, t)
    c = {'text': t, 'start': w['s'], 'end': w['e'], 'color': 'white'}
    if '*' in t: c['hls'] = [['*', 'red']]
    elif t in YEL: c['hls'] = [['*', 'yellow']]
    caps.append(c)
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.6 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
TL = {'lines': lines, 'captions': caps, 'duration': DUR}
json.dump(TL, open(f'{D}/timeline.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
at = lambda word, after=0: next(w['s'] for w in W if w['s'] >= after and re.sub(r'\W', '', w['w']).lower() == word)
B = {'l1': lines[0]['start'], 'l2': lines[1]['start'], 'nono': lines[1]['start'], 'still': at('im', 3), 'learned': at('i', 4.5), 'damn': at('damn'),
     'l3': lines[2]['start'], 'but': at('but'), 'what': at('what'), 'l4': lines[3]['start'], 's5': at('this', 11), 'good': at('the', 12),
     'think': at('think') - 0.12, 'remind': at('reminds'), 'old': at('good', 16.5), 'end': DUR}
json.dump(B, open(f'{D}/beats.json', 'w', encoding='utf8', newline='\n'), indent=1)
json.dump({'id': EP, 'number': 1011, 'title': 'Season 1 villains must make at least ONE return', 'output': 'VILLAIN1011_SeasonOne.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube 5i3flfJIMYE (Chips and Gears): a voiced Tumblr text post, staged as an animated scene on its original soundtrack',
           'audio': f'{SRC}/5i3flfJIMYE.mp4', 'fps': 60, 'duration': DUR, 'lines': [{'voice': f"{l['role']} (original audio)", 'text': l['text']} for l in lines]},
          open('episodes/ep1011_season_1_villains_return.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(caps), 'captions', DUR); print(json.dumps(B))
for l in lines: print(f"{l['start']:.2f}-{l['end']:.2f} {l['role']}: {l['text']}")
