#!/usr/bin/env python3
"""ep768: set each line's pause so the lines land on the script's times ("at"), never closer than MIN apart; the silent VFX
beats (the stare, the eviction, the reveal) keep their length. Reads the clip lengths from build/ep768/timeline.json,
rewrites the episode JSON; then run tts.py again (cached: no new spend) and caption_sync.py.   python tools/ep768/place.py"""
import json
P = 'episodes/ep768_your_crush_hedge.json'
ep = json.load(open(P, encoding='utf8')); tl = json.load(open('build/ep768/timeline.json', encoding='utf8'))
MIN = 0.22
GAP = {11: 1.2, 13: 4.0, 14: 1.3}   # the stare after the horoscope, the silent eviction, the mono reveal
t = ep['lead_in']
for i, (ln, tt) in enumerate(zip(ep['lines'], tl['lines'])):
    d = tt['end'] - tt['start']
    end = t + d
    if i + 1 < len(ep['lines']):
        nxt = max(ep['lines'][i + 1]['at'], end + MIN)
        if i in GAP: nxt = max(nxt, end + GAP[i])
        ln['pause'] = round(nxt - end, 3)
        print(f'{i:2d} {t:6.2f}-{end:6.2f} (script {ln["at"]:5.1f}) pause {ln["pause"]:.2f}')
        t = nxt
    else:
        ln['pause'] = 0.0
        print(f'{i:2d} {t:6.2f}-{end:6.2f} (script {ln["at"]:5.1f}) end {end + ep["tail"]:.2f}')
json.dump(ep, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
