#!/usr/bin/env python3
"""GHOST-01 (ep601, The Woman With No Face): write the spec's sound block from the director's events (build/ep601/events.json).

A small suburban station at 23:58: the canopy tubes' hum (the one over the woman buzzes and drops out), the room tone of the night,
a low drone, and the Lyria score (build/ep601/samples/score.wav, tools/ep601/make_samples.py) kept under the voices. His steps
backing away, her one step, his running. In the office the reveal plays with nothing but the drone. Then the crossing bell far down
the line, the train's rumble and rail joints slowing, the brakes squealing to a hiss. At the window a heartbeat; a low hit as his
face empties; then everything stops (25.05) and the last line is said into silence. No sting after it; the video ends 0.7 s later.
Run after any timing change (a stills run rewrites events.json), then mkep + audio2.
"""
import json
E = json.load(open('build/ep601/events.json'))['events']
ep = json.load(open('build/ep601/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep601.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
CUT = s(8) - 0.45                                       # all sound stops: silence before "You found it."
STOP = 21.6                                             # the train stands still (ep601.js TR.tStop)
# the bed
cue(0, 'roomtone', 0.045, dur=CUT); cue(0, 'buzz', 0.018, dur=E['run1'] + 0.2, f=100)
cue(0, 'drone', 0.04, dur=CUT, f=41)
cue(0, 'sample', 0.17, name='score', rev=0.3, wet=0.0, dur=CUT)
cue(0, 'wind', 0.012, dur=CUT)
# the flickering tube: a crackle as it dips while she speaks; out for a moment after her line
for k in range(3): cue(s(2) + 0.35 + k * 0.62, 'flick', 0.018, dur=0.07)
cue(e(2) + 0.05, 'clunk', 0.03); cue(e(2) + 0.25, 'flick', 0.025, dur=0.08)
# steps: Ren backing away, her single step, his run to the office
cue(E['back0'] + 0.1, 'footsteps', 0.03, dur=E['back1'] - E['back0'] - 0.2, rate=2.4)
cue(E['step0'] + 0.15, 'footsteps', 0.022, dur=E['step1'] - E['step0'] - 0.3, rate=1.4)
cue(E['run0'] + 0.1, 'run', 0.05, dur=E['run1'] - E['run0'])
cue(E['run1'] + 0.02, 'clunk', 0.04)                    # his hands land on the counter
# the office: its tube, the cap laid on the desk; the reveal has only the drone under it
cue(E['run1'], 'hum', 0.014, dur=E['flee0'] - E['run1'], f=60)
cue(E['capT'] + 0.4, 'paper', 0.02, dur=0.4)
cue(E['capOff'] + 0.5, 'flick', 0.02, dur=0.08)
cue(E['headUp'] - 0.2, 'riser', 0.02, dur=0.9)
cue(E['horror'], 'creak', 0.02, dur=0.4)                # he stumbles back off the counter
# the train: the crossing bell far down the line, the rumble and the rail joints slowing, the brakes to a hiss
cue(16.8, 'sample', 0.035, name='crossing', rev=0.2, wet=0.0, dur=STOP - 16.8 + 0.6)
cue(15.6, 'rumble', 0.06, dur=STOP - 15.6 + 1.5)
cue(STOP - 6.0 + 0.4, 'sample', 0.05, name='clacks', rev=0.2, wet=0.0)
cue(STOP - 3.05, 'sample', 0.045, name='brakes', rev=0.2, wet=0.0)
cue(E['flee0'] + 0.1, 'run', 0.05, dur=E['flee1'] - E['flee0'] - 0.1)
cue(STOP + 0.3, 'hum', 0.012, dur=CUT - STOP - 0.3, f=50)   # the train idling
# at the glass: a heartbeat; the hit as his face empties
cue(E['turnGlass'] + 0.3, 'heartbeat', 0.04, dur=CUT - E['turnGlass'] - 0.3, bpm=96)
cue(E['reflEyes'], 'whisper', 0.012, dur=1.0)
cue(E['brows'] - 0.05, 'scarehit', 0.06, dur=0.8)
spec['sound'] = {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues, cut at', r3(CUT))
