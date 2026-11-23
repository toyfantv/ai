#!/usr/bin/env python3
"""LIM-002 (The Elevator Has No Ground Floor): write the spec's sound block from the director's events (build/ep202/events.json) and the timeline.

A lift that hums: the tube buzz, the vent and the room tone under everything, the same bed at the first and last frame so the
loop closes. The display's relay ticks while it flickers between 0 and -0; a soft ding and the door motor each time the doors
open; a low drone while the car goes down past zero. The other Quinn's footsteps come in over the sill. Then the lights
stutter, the hum dies with them, and the swap happens in silence; the door motor brings the sound back as the doors close.
No music, no sting.
Run after any timing change, then mkep + audio2.
"""
import json
E = json.load(open('build/ep202/events.json'))['events']
ep = json.load(open('build/ep202/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep202.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = ep['duration']
FL = [0.5, 0.34, 0.42, 0.26, 0.48, 0.3]; FLP = sum(FL)      # the display's flicker (web/episodes/ep202.js)
# the bed, until the lights stutter (its release is the hum dying)
cue(0, 'buzz', 0.08, dur=E['flick'] + 0.12, f=120); cue(0, 'vent', 0.06, dur=E['flick'] + 0.3); cue(0, 'roomtone', 0.06, dur=E['flick'] + 0.1)
# the display ticking over, 0 / -0
t, i = 0.0, 0
while True:
    t += FL[i % len(FL)]; i += 1
    if t >= E['chime1'] - 0.05: break
    cue(t, 'flick', 0.03, dur=0.07)
# the doors open on the corridor
cue(E['chime1'], 'ding', 0.2)
cue(E['open1'], 'servo', 0.035, dur=0.9); cue(E['open1'] + 0.85, 'clunk', 0.03)
cue(s(1) - 0.15, 'footsteps', 0.03, dur=0.75, rate=3.4)
# she presses L; the doors close; the car goes down, past zero
cue(E['press'], 'beep', 0.03, f=988, dur=0.07); cue(E['press'] + 0.01, 'flick', 0.05, dur=0.05)
cue(E['close1'], 'servo', 0.035, dur=0.66); cue(E['shut1'], 'clunk', 0.05)
cue(E['move'], 'drone', 0.1, dur=E['arrive'] - E['move'] + 0.5, f=46)
n = 1
while E['move'] + n * E['count'] < E['arrive'] - 0.05:
    cue(E['move'] + n * E['count'], 'beep', 0.012, f=740, dur=0.045); n += 1
cue(E['arrive'] - 0.25, 'winddown', 0.03, dur=0.9, key=40)
# the doors open again: the same corridor, and her
cue(E['arrive'], 'ding', 0.2)
cue(E['open2'], 'servo', 0.035, dur=0.9); cue(E['open2'] + 0.85, 'clunk', 0.03)
cue(E['stepIn'] + 0.12, 'footsteps', 0.09, dur=E['stepEnd'] - E['stepIn'] + 0.2, rate=3.0)
# the lights stutter: nothing after it but her voice
cue(E['flick'], 'flick', 0.2, dur=0.3)
# the doors close; the hum comes back; the display ticks over again
cue(E['close2'], 'servo', 0.04, dur=1.55); cue(E['shut2'], 'clunk', 0.07)
cue(E['close2'] - 0.3, 'buzz', 0.08, dur=END - E['close2'] + 0.3, f=120); cue(E['close2'] - 0.3, 'vent', 0.06, dur=END - E['close2'] + 0.3)
cue(E['close2'] - 0.3, 'roomtone', 0.06, dur=END - E['close2'] + 0.3)
tau, i = -FLP, 0
while tau < -0.02:
    tau += FL[i % len(FL)]; i += 1
    if E['shut2'] + 0.1 < END + tau < END - 0.05: cue(END + tau, 'flick', 0.03, dur=0.07)
spec['sound'] = {'key': 57, 'music_gain': 0.0, 'music': [], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
