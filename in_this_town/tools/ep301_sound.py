#!/usr/bin/env python3
"""TWIST-001 (Everyone Forgot the Color Blue): write the spec's sound block from the director's events (build/ep301/events.json)
and the timeline.

A grey island village: wind and a far sea under everything, her steps on the flagstones; the touch (one soft chime and a
shimmer as the blue soaks into her fingertips); the lever's click, the door's creak, a shimmer that rises as the light
comes out; the release (a soft whoosh and three rising chimes, no sting), the bell tower answering, and a bright bed of
pad and bells while the colour runs out over the sea. No music before the release, no laugh track, no meme sounds.
It also trims the caption holds in build/ep301/timeline.json. Run after tts.py + caption_sync.py and any timing change,
then mkep + audio2.
"""
import json
E = json.load(open('build/ep301/events.json'))['events']
ep = json.load(open('build/ep301/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep301.json'; spec = json.load(open(spec_p, encoding='utf8'))
r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = ep['duration']
# the bed: wind in the lane, the sea far below (louder once we look at it, and after the colour is back)
cue(0, 'wind', 0.045, dur=END); cue(0, 'sea', 0.03, dur=END)
cue(E['sea'], 'sea', 0.05, dur=E['beside'] - E['sea']); cue(E['ocean'], 'sea', 0.07, dur=END - E['ocean'])
# her steps: up the lane, the last ones to the door
cue(E['sea'] + 0.05, 'footsteps', 0.035, dur=E['beside'] - E['sea'] - 0.1, rate=2.4); cue(E['beside'] + 0.05, 'footsteps', 0.04, dur=0.8, rate=2.4)
# the touch: a soft chime, the blue soaking in
cue(E['touch'], 'chime', 0.07, note=81); cue(E['touch'] + 0.1, 'shimmer', 0.05, dur=1.3)
cue(E['fingers'] + 0.1, 'dustglitter', 0.04, dur=1.0)
# the lever, the creak, the light: a shimmer that rises to the release
cue(E['press'], 'lockturn', 0.09); cue(E['crack'], 'creak', 0.075, dur=1.3)
cue(E['crack'] + 0.2, 'shimmer', 0.045, dur=E['release'] - E['crack']); cue(E['ask'], 'creak', 0.05, dur=0.9)
cue(E['release'] - 2.0, 'riser', 0.06, dur=2.0)
# the release: air, three chimes going up, the bell tower, glitter as it climbs the village
cue(E['release'] - 0.05, 'whoosh', 0.11, dur=1.8)
for k, n in enumerate((81, 85, 88)): cue(E['release'] + 0.02 + k * 0.16, 'chime', 0.075 - k * 0.008, note=n)
cue(E['release'] + 0.3, 'dustglitter', 0.05, dur=2.4); cue(E['release'] + 1.15, 'towerbell', 0.05, dur=4.5, note=57)
# the sea shot: the front running out (a long soft whoosh), gull-high chirps
cue(E['ocean'] + 0.1, 'whoosh', 0.07, dur=2.0); cue(E['ocean'] + 0.9, 'chirp', 0.025, f=1500); cue(E['ocean'] + 1.4, 'chirp', 0.02, f=1750)
cue(E['after'] + 0.2, 'dustglitter', 0.035, dur=2.0)
# captions: a line's last chunk holds 0.4 s after the line (0.95 s for the last line), so none hangs across the next cut
tl = ep; ends = {round(l['end'], 3): i for i, l in enumerate(tl['lines'])}
for c in tl['captions']:
    ln = next(l for l in tl['lines'] if l['start'] - 0.02 <= c['start'] < l['end'])
    c['end'] = round(min(c['end'], ln['end'] + (0.95 if ln['i'] == len(tl['lines']) - 1 else 0.36)), 3)
json.dump(tl, open('build/ep301/timeline.json', 'w'), indent=1)
spec['sound'] = {'key': 57, 'music_gain': 0.34, 'music': [['0', 'silence'], [str(r3(E['release'] + 0.1)), 'wonder']], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
