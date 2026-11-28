#!/usr/bin/env python3
"""ep762: set each line's pause so the lines land on the script's times ("at"), never closer than MIN apart; the silent VFX
beats (takeoff after line 6, the landing after line 12) keep their length. Reads the clip lengths from build/ep762/timeline.json,
rewrites the episode JSON; then run tts.py again (cached: no new spend) and caption_sync.py.   python tools/ep762/place.py"""
import json
P = 'episodes/ep762_in_the_event_of_a_pop_quiz.json'
ep = json.load(open(P, encoding='utf8')); tl = json.load(open('build/ep762/timeline.json', encoding='utf8'))
MIN = 0.22
GAP = {6: 2.2, 12: 3.6}      # silent picture after these lines (seconds from the line's end to the next line)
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
