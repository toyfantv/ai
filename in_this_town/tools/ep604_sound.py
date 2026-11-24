#!/usr/bin/env python3
"""GHOST-04 (ep604, The Passenger in White): write the spec's sound block from the director's events (build/ep604/events.json).

A taxi at night on a balete road: the engine's hum and the tyres on damp asphalt under the drive, crickets in the trees, the
sodium lamps' buzz when the car stands. The indicator ticks as he pulls over, a soft brake, the door lock's click, the lamp over
her flicks off when she goes. Moving again: the hum returns, a breath of cold air as the mirror fogs, the seat creaks when he
twists round and again when he turns to the seat beside him. No stings, no risers: the only music is the Lyria bed that
tools/ep604_mix.py lays under this mix (ducked under the voices). The video ends 0.45 s after "You missed my stop."
Run after any timing change (a stills run rewrites events.json), then mkep + audio2 + ep604_mix.
"""
import json, random
E = json.load(open('build/ep604/events.json'))['events']
ep = json.load(open('build/ep604/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep604.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = e(len(ep['lines']) - 1) + 0.45
# the drive: engine hum and tyre hiss while moving (before the stop, after the pull-away)
for a, b in ((0, E['stop'] + 0.3), (E['go'] - 0.2, END + 0.3)):
    cue(a, 'ridehum', 0.05, dur=b - a, rate=0.9)
    cue(a, 'rain', 0.012, dur=b - a)                       # damp asphalt under the tyres (a soft wash)
    cue(a, 'rumble', 0.05, dur=b - a)
# idling at the kerb: a lower hum and the lamp's buzz
cue(E['stop'] - 0.2, 'hum', 0.018, dur=E['go'] - E['stop'] + 0.4, f=46)
cue(E['stop'], 'buzz', 0.006, dur=E['vanish'] - E['stop'] - 0.08, f=120)
# crickets in the trees all through (quieter inside once moving)
rnd = random.Random(604); t = 0.2
while t < END:
    g = 0.010 if (t < E['go'] or t > END) else 0.006
    for k in range(rnd.choice((2, 3))): cue(t + k * 0.07, 'chirp', g, f=rnd.choice((4200, 4400, 4650)), dur=0.06, up=1)
    t += rnd.uniform(0.45, 0.9)
# pulling over: the indicator, the brake
cue(E['brake'] - 0.4, 'tick', 0.03, dur=E['stop'] - E['brake'] + 0.8, rate=2.4)
cue(E['stop'] - 0.7, 'creak', 0.02, dur=0.6)
# the door lock (his thumb on the button), then the lamp over her flicks off and on
cue(E['lockT'] + 0.32, 'lockturn', 0.07)
cue(E['vanish'] - 0.08, 'flick', 0.035, dur=0.08); cue(E['vanish'] + 0.12, 'flick', 0.03, dur=0.08)
# moving again; the mirror fogs: a cold breath
cue(E['fog0'] + 0.3, 'wind', 0.02, dur=E['fog1'] - E['fog0'] + 1.0)
# he twists round to look: the seat creaks; again when he turns to the seat beside him
cue(E['check'], 'creak', 0.03, dur=0.5)
cue(E['checkBack'] + 0.1, 'creak', 0.02, dur=0.4)
cue(E['turn0'] + 0.2, 'creak', 0.025, dur=0.7)
spec['sound'] = {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': cues}
spec['tail'] = r3(END - e(len(ep['lines']) - 1))
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues, tail', spec['tail'])
