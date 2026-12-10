#!/usr/bin/env python3
"""ep1005: the timeline (word captions as the Short has them: two or three words, the spoken word in a purple box; word
times from faster-whisper small on the Short's own audio, analysis/words.json) and the episode JSON. The audio is the
Short's own stream, copied unchanged by finish.py."""
import json, os
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
SRC = f'{VF}/assets/youtube/_hAmD5FSJDA/_hAmD5FSJDA.mp4'
D = 'build/ep1005'; os.makedirs(D, exist_ok=True); DUR = 22.36
W = json.load(open(f'{VF}/assets/youtube/_hAmD5FSJDA/analysis/words.json', encoding='utf8'))
W = [(a, b, w.strip().strip(',.!?').upper()) for a, b, w in W]
# word groups (indices into W), as the original's captions run
G = [[0, 1, 2], [3, 4, 5], [6, 7], [8, 9, 10], [11, 12, 13], [14], [15, 16, 17], [18], [19, 20, 21], [22], [23, 24, 25], [26, 27],
     [28, 29, 30], [31, 32], [33, 34, 35], [36], [37, 38, 39], [40, 41, 42], [43, 44, 45]]
assert sum(len(g) for g in G) == len(W), (sum(len(g) for g in G), len(W))
caps = []
for gi, g in enumerate(G):
    txt = ' '.join(W[i][2] for i in g)
    nxt = W[G[gi + 1][0]][0] if gi + 1 < len(G) else DUR
    for k, i in enumerate(g):
        s = W[i][0]
        e = W[g[k + 1]][0] if k + 1 < len(g) else min(nxt, W[i][1] + 0.7)
        caps.append({'text': txt, 'start': round(s, 3), 'end': round(e, 3), 'hl': W[i][2], 'color': 'pbox'})
caps.append({'text': 'HAHAHA', 'start': 5.3, 'end': 6.2, 'hl': 'HAHAHA', 'color': 'pbox'})
caps.sort(key=lambda c: c['start'])
for a, b in zip(caps, caps[1:]): a['end'] = min(a['end'], b['start'])
json.dump({'lines': [], 'captions': caps, 'duration': DUR, 'words': W}, open(f'{D}/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep1005', 'number': 1005, 'title': "Never Mess With a Mother's Love!", 'output': 'MOM1005.mp4',
           'tts': 'none (the original audio)', 'reference': "YouTube _hAmD5FSJDA (Alpha Soldiers): remade beat for beat as a hedgehog parody on its original soundtrack",
           'audio': SRC, 'fps': 60, 'duration': DUR, 'lines': []}, open('episodes/ep1005_never_mess_with_a_mothers_love.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions')
