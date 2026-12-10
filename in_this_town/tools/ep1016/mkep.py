#!/usr/bin/env python3
"""ep1016: the timeline (Portuguese word captions, as the Short has them: Amy's words yellow, Sonic's cyan) and the episode JSON.
The audio is the Short's own stream, copied unchanged by finish.py."""
import json, os
VF = 'D:/Claude/crash-sandbox/assets/youtube/CSIzvE60cBQ'
SRC = f'{VF}/CSIzvE60cBQ.mp4'; D = 'build/ep1016'; os.makedirs(D, exist_ok=True); DUR = 23.59
W = json.load(open(f'{VF}/analysis/words.json', encoding='utf8'))
HIM = [(2.4, 4.0), (5.9, 11.0), (15.6, 17.8), (22.0, 23.3)]
caps = []
for i, (w, a, b, p) in enumerate(W):
    if i == 0: a = 0.55   # "Sonic," starts on the first frame's breath; the word itself is at ~0.55
    nxt = W[i + 1][1] if i + 1 < len(W) else DUR
    end = min(nxt, b + 0.45)
    him = any(x <= a < y for x, y in HIM)
    caps.append({'start': round(a, 3), 'end': round(end, 3), 'text': w.upper().replace('-ME', '-ME'), 'hls': [['*', 'cyan' if him else 'yellow']]})
json.dump({'lines': [], 'captions': caps, 'duration': DUR}, open(f'{D}/timeline.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
json.dump({'id': 'ep1016', 'number': 1016, 'title': "Sonic's 100 Billion Dollar Suit", 'output': 'SUIT1016.mp4', 'tts': 'none (the original audio)',
           'reference': 'YouTube CSIzvE60cBQ (ClutchX): a split-screen parody remade beat for beat on its original Portuguese soundtrack', 'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []},
          open('episodes/ep1016_sonic_billion_dollar_suit.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions')
