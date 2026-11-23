#!/usr/bin/env python3
"""RULE-001 (Never Answer the Second Knock): write the spec's sound block from the director's events (build/ep401/events.json) and the timeline.

A watch hut over the sea at night: room tone, the lamp's hum, the wall clock, the sea under the pilings, kept low. Paper and pen at
the log. At two the clock clicks over and three slow raps land on the door (the latch jumps with each). The door's latch and hinge,
the sea and the wind through it while it stands open, the leaf shutting on his back. After that nothing new is added: the bed thins
out under the last lines and stops before the second knock, which is the same three wooden raps, dry, on the glass. The video ends
0.34 s after the third. No music, no sting.
Run after any timing change (a stills run rewrites events.json), then mkep + audio2.
"""
import json
E = json.load(open('build/ep401/events.json'))['events']
ep = json.load(open('build/ep401/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep401.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = ep['duration']; RAP = E['rap']
quiet = s(17) + 0.4                                    # where the room starts to go quiet
# the bed: inside, before and after the pier shot
for a, b in ((0, E['ext0'] + 0.3), (E['ext1'] - 0.3, quiet)):
    cue(a, 'roomtone', 0.05, dur=b - a); cue(a, 'hum', 0.012, dur=b - a, f=100); cue(a, 'sea', 0.03, dur=b - a + 0.8)
    cue(a, 'tick', 0.016, dur=b - a, rate=1.0)
cue(quiet - 0.4, 'sea', 0.014, dur=e(17) - quiet + 1.2)   # what is left of it under the last line
# the log: a page over, the lamp's switch, the pen
cue(max(0, E['turn']) + 0.1, 'paper', 0.035, dur=0.7)
cue(E['nudge'] + 0.6, 'flick', 0.02, dur=0.08)
cue(E['pick'] + 0.4, 'scrape', 0.012, dur=0.25)
cue(E['penDown'], 'scratch', 0.02, dur=max(0.4, s(5) - 0.2 - E['penDown']), rate=7)
cue(E['ext1'] + 0.2, 'scratch', 0.02, dur=max(0.4, E['click'] - 0.5 - E['ext1']), rate=7)
# the pier: the sea and the wind, a buoy far off
cue(E['ext0'], 'sea', 0.1, dur=E['ext1'] - E['ext0'] + 0.5); cue(E['ext0'], 'wind', 0.05, dur=E['ext1'] - E['ext0'] + 0.3)
cue(E['ext0'] + 1.6, 'chime', 0.012, note=69)
# two o'clock, and the first knock: three raps on the door
cue(E['click'], 'clunk', 0.03); cue(E['click'] + 0.02, 'flick', 0.03, dur=0.06)
for i in range(3):
    cue(E['k1'] + i * RAP, 'knock', 0.3, pan=0.2); cue(E['k1'] + i * RAP + 0.03, 'flick', 0.025, dur=0.05, pan=0.2)
# he gets up; the latch, the door, the night through it; his back shuts it
cue(E['stand'], 'creak', 0.035, dur=0.6); cue(E['stand'] + 0.1, 'footsteps', 0.03, dur=0.5, rate=3.2)
cue(E['open'] - 0.25, 'lockturn', 0.06); cue(E['open'], 'creak', 0.06, dur=1.0)
cue(E['open'] + 0.2, 'sea', 0.085, dur=E['lean'] - E['open'] + 0.5); cue(E['open'] + 0.2, 'wind', 0.04, dur=E['lean'] - E['open'] + 0.3)
cue(E['lean'] + 0.42, 'clunk', 0.075); cue(E['lean'] + 0.44, 'knock', 0.05)
# back at the desk: the stool, the pen
cue(E['sit'], 'creak', 0.03, dur=0.5)
cue(E['logIt'], 'scratch', 0.02, dur=E['penOff'] - E['logIt'], rate=7); cue(E['penOff'] + 0.4, 'scrape', 0.01, dur=0.2)
# the lamp chain swings a little when his hand stops short of it
cue(E['chainStop'], 'chainslide', 0.012)
# the second knock: the same three raps, on the glass, with nothing under them
for i in range(3):
    cue(E['g1'] + i * RAP, 'knock', 0.34)
spec['sound'] = {'key': 57, 'music_gain': 0.0, 'music': [], 'cues': cues}
spec['tail'] = r3(E['g1'] + 2 * RAP + 0.34 - e(17))      # the cut: a third of a second after the third rap
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues, tail', spec['tail'])
