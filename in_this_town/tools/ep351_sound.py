#!/usr/bin/env python3
"""TWIST-001 at one minute (episode 351): write the spec's sound block from the director's events (build/ep351/events.json)
and the timeline, and trim the caption holds in build/ep351/timeline.json.

The grey village: wind and the far sea under everything, a soft tender bed under the narration, gulls over the boats, her steps
on the flagstones. The knock: two knuckles, the bed cut to silence, then three knocks back from inside and a low drone under
"Hello?". The touch, the lever, the release as in episode 301 (a chime, the creak, a riser, a whoosh and three rising chimes,
the bell tower) into the bright wonder bed; the tender bed again for "Thanks, Grandma", the flower clicking onto the ring.
The next morning: birds, then the bed drops out and a low drone and a soft sting take the red away. No laugh track, no meme
sounds. Run after tts.py + caption_sync.py and after any timing change (render.js events first), then mkep + audio2.
"""
import json
E = json.load(open('build/ep351/events.json'))['events']
ep = json.load(open('build/ep351/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep351.json'; spec = json.load(open(spec_p, encoding='utf8'))
r3 = lambda x: round(x, 3)
S = lambda i: ep['lines'][i]['start']; Ee = lambda i: ep['lines'][i]['end']
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = ep['duration']
# the bed
cue(0, 'wind', 0.045, dur=END); cue(0, 'sea', 0.03, dur=END)
cue(E['sea'], 'sea', 0.05, dur=E['paint'] - E['sea']); cue(E['ocean'], 'sea', 0.07, dur=E['fishsea'] - E['ocean'] + 1.5)
for k, t in enumerate((E['boats'] + 0.2, E['boats'] + 0.6, E['lane'] + 0.5, E['sky'] + 0.4, E['sky'] + 1.1, E['fishsea'] + 0.3)):
    cue(t, 'chirp', 0.02, f=1500 + 120 * (k % 3))
# the paint shop: a tin set down; the fisherman's crate
cue(E['paint'] + 0.35, 'clunk', 0.03)
# her steps: out of the arch and along the lane, then to the door
cue(E['enter'] - 0.1, 'footsteps', 0.035, dur=E['askfish'] - E['enter'], rate=2.3)
cue(E['walk'] + 0.2, 'footsteps', 0.04, dur=E['knock'] - E['walk'] - 0.4, rate=2.4)
# the knock: two from her, silence, three back from inside, a low drone under "Hello?"
cue(E['k1'], 'knock', 0.16); cue(E['k2'], 'knock', 0.16)
for t in (E['a1'], E['a2'], E['a3']): cue(t, 'knock', 0.22)
cue(E['a1'] - 0.05, 'drone', 0.05, dur=E['cutTouch'] - E['a1'] + 1.5, f=49)
# the touch: a soft chime, the blue soaking in; "It's warm"
cue(E['touch'], 'chime', 0.07, note=81); cue(E['touch'] + 0.1, 'shimmer', 0.05, dur=1.3)
cue(E['fingers'] + 0.1, 'dustglitter', 0.04, dur=1.4)
# the lever, the creak, the light, the release
cue(E['press'], 'lockturn', 0.09); cue(E['crack'], 'creak', 0.075, dur=1.3)
cue(E['crack'] + 0.2, 'shimmer', 0.045, dur=E['release'] - E['crack']); cue(E['ask'], 'creak', 0.05, dur=0.9)
cue(E['release'] - 2.0, 'riser', 0.06, dur=2.0)
cue(E['release'] - 0.05, 'whoosh', 0.11, dur=1.8)
for k, n in enumerate((81, 85, 88)): cue(E['release'] + 0.02 + k * 0.16, 'chime', 0.075 - k * 0.008, note=n)
cue(E['release'] + 0.3, 'dustglitter', 0.05, dur=2.4); cue(E['release'] + 1.15, 'towerbell', 0.05, dur=4.5, note=57)
cue(E['ocean'] + 0.1, 'whoosh', 0.07, dur=2.0)
cue(E['sky'] + 0.2, 'dustglitter', 0.04, dur=2.2); cue(E['domes2'] + 0.05, 'chime', 0.04, note=85); cue(E['flowers2'] + 0.05, 'chime', 0.035, note=88)
# the flower on the ring
cue(E['hang'] + 0.62, 'tick', 0.05); cue(E['hang'] + 0.65, 'chime', 0.03, note=93)
# the next morning: birds; then red goes (a soft reverse whoosh, a low drone, a quiet sting on the last word)
cue(E['red'] + 0.3, 'chirp', 0.025, f=1650); cue(E['red'] + 0.75, 'chirp', 0.02, f=1900, up=-1)
cue(E['forget'] - 0.1, 'whoosh', 0.06, dur=1.6); cue(E['forget'] - 0.2, 'drone', 0.06, dur=END - E['forget'] + 0.2, f=46)
cue(E['forget'] + 0.25, 'sting', 0.025, dur=3.0)
# captions: a line's last chunk holds 0.36 s after the line (0.95 s for the last line), so none hangs across the next cut
tl = ep
for c in tl['captions']:
    ln = next(l for l in tl['lines'] if l['start'] - 0.02 <= c['start'] < l['end'])
    c['end'] = round(min(c['end'], ln['end'] + (0.95 if ln['i'] == len(tl['lines']) - 1 else 0.36)), 3)
json.dump(tl, open('build/ep351/timeline.json', 'w'), indent=1)
music = [['0', 'tender'], [str(r3(E['knock'] + 0.3)), 'silence'], [str(r3(E['release'] + 0.1)), 'wonder'], [str(r3(E['after'] - 0.2)), 'tender'], [str(r3(E['red'] - 0.05)), 'silence']]
spec['sound'] = {'key': 57, 'music_gain': 0.3, 'music': music, 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
