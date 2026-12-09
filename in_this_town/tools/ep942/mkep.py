#!/usr/bin/env python3
"""ep942: the timeline (captions as the Short has them: short white phrases, the times from faster-whisper's word times in
video-farm assets/youtube/RBvYNSXb3-Y/analysis/words.json) and the episode JSON. The audio is the Short's own, copied by finish.py."""
import json, os
REF = 'D:/Claude/crash-sandbox/assets/youtube/RBvYNSXb3-Y'
SRC = f'{REF}/RBvYNSXb3-Y.mp4'; D = 'build/ep942'; os.makedirs(D, exist_ok=True); DUR = 23.637
W = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
# the Short's own phrase breaks (read off its frames)
PH = ['Tie the rope', 'to the inside', "of a tractor's", 'wheel rim', "while it's stuck", 'in the mud', 'Then fasten', 'the other end', 'to a filled sack',
      'Now as you hold', 'the rope tight', 'the driver shifts', 'into reverse', 'making the wheel', 'spin', 'This wraps', 'the rope', 'around the tire',
      'and drags', 'the sack', 'toward it', 'until it slips', 'underneath', 'giving the tire', 'something', 'firmer to grip on', 'and allowing it', 'to back out']
caps, i = [], 0
for p in PH:
    n = len(p.split()); caps.append({'text': p, 'start': max(0.0, W[i]['s'] - 0.04)}); i += n
assert i == len(W), (i, len(W))
for a, b in zip(caps, caps[1:]): a['end'] = b['start']
caps[-1]['end'] = DUR
json.dump({'lines': [], 'captions': caps, 'duration': DUR, 'words': W}, open(f'{D}/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep942', 'number': 942, 'title': 'How To Free A Tractor Stuck In Mud', 'output': 'TRACTOR942.mp4', 'tts': 'none (the original audio)',
           'reference': "YouTube RBvYNSXb3-Y (Zack D. Films): remade beat for beat on its original soundtrack", 'audio': SRC, 'fps': 60, 'duration': DUR,
           'lines': [], 'captions': caps}, open('episodes/ep942_tractor_stuck_in_mud.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions')
