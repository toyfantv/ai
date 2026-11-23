#!/usr/bin/env python3
"""LORE-002 (Our Shadows Leave Before We Do): write the spec's sound block from the director's events
(build/ep122/events.json) and the timeline.

A seaside town at golden hour: the sea on the wall and a light wind under everything, gulls far off. A shadow leaving
makes no sound of its own: the gulls drop out and there is one faint shimmer. The clock wall ticks until the clockmaker
stops one. Steps on the promenade, her hops landing. Today: the run, his catch; on the bridge a low drone and a heartbeat,
the deep dry crack, a stone into the sea; the stretch (a riser, no sting); the tow (a rumble, falling stone, one huge
splash), then only the sea. The music is a sparse warm bed: out for the flash-forward, back for the establishing shot,
thinning from the moment her shadow lets go, out for the climax, back softly on the road home. No meme sounds.
It also trims the caption holds in build/ep122/timeline.json. Run after tts.py + caption_sync.py and any timing change
(and after a stills pass, which writes events.json), then mkep + audio2.
"""
import json
E = json.load(open('build/ep122/events.json'))['events']
ep = json.load(open('build/ep122/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep122.json'; spec = json.load(open(spec_p, encoding='utf8'))
L = ep['lines']; s = lambda i: L[i]['start']; e = lambda i: L[i]['end']
r3 = lambda x: round(x, 3)
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
END = ep['duration']
# the bed: the sea on the wall, a light wind; louder over the water
cue(0, 'sea', 0.04, dur=END); cue(0, 'wind', 0.028, dur=END)
cue(E['estab'], 'sea', 0.06, dur=E['clocks'] - E['estab']); cue(E['catch'], 'sea', 0.04, dur=E['tow'] - E['catch'])
# gulls (high chirps), dropping out whenever a shadow lets go
for t, f in [(2.9, 1650), (4.3, 1850), (6.2, 1500), (E['estab'] + 0.6, 1700), (E['estab'] + 1.7, 1900), (E['estab'] + 2.9, 1550),
             (E['dunn'] + 1.0, 1750), (E['stand'] + 0.6, 1600), (E['nearly'] + 0.5, 1800), (E['road'] + 1.4, 1700), (E['first'] + 0.5, 1850)]:
    cue(t, 'chirp', 0.022, f=f)
# L0-2: his shadow lets go; the boots set straight on the step
cue(E['peel0'], 'shimmer', 0.03, dur=1.2); cue(E['shoes'] + 0.95, 'clunk', 0.035)
# L3-4: the flash-forward: hers bolts
cue(E['bolt1'] - 0.05, 'whoosh', 0.07, dur=0.7); cue(E['bolt'], 'riser', 0.05, dur=E['estab'] - E['bolt'])
# L5: the bay; a far bell
cue(E['estab'] + 0.9, 'towerbell', 0.035, note=62)
# L6: the clock wall: ticking, and one stops
cue(E['clocks'], 'tick', 0.06, dur=E['stop'] - E['clocks'], rate=2.0); cue(E['stop'], 'clunk', 0.045)
# L7: Mrs. Dunn: steps on the stones
cue(E['dunn'] + 0.1, 'footsteps', 0.03, dur=E['bread'] - E['dunn'] - 0.2, rate=1.9)
# L8-9: the walk; she hops along his shadow and lands on its head
cue(E['stand'], 'footsteps', 0.03, dur=E['gotyou'] - E['stand'], rate=2.0)
k = 1
while E['stand'] + k * 0.52 < E['gotyou']:
    cue(E['stand'] + k * 0.52, 'bodyfall', 0.022); k += 1
cue(E['gotyou'] + 0.58, 'bodyfall', 0.045)
# L10-11: this evening; hers lets go
cue(E['nearly'], 'footsteps', 0.035, dur=E['bolt2'] - 0.35 - E['nearly'], rate=2.1)
cue(E['bolt2'], 'shimmer', 0.03, dur=1.0); cue(E['bolt2'] - 0.05, 'whoosh', 0.08, dur=0.7)
# L13-14: she runs; he catches her
cue(E['run0'], 'run', 0.05, dur=E['catchT'] - E['run0']); cue(E['run0'] + 0.4, 'clunk', 0.03)
cue(E['catchT'], 'bodyfall', 0.07); cue(E['catchT'] + 0.05, 'scrape', 0.045, dur=0.5)
# L15: her shadow on the far side: a held drone, a heartbeat
cue(E['far'], 'drone', 0.05, dur=E['tow'] - E['far']); cue(E['far'] + 0.4, 'heartbeat', 0.06, dur=E['crackT'] - E['far'] - 0.4)
# L16: the crack; a stone out of the parapet into the sea
cue(E['crackT'], 'crackopen', 0.12); cue(E['crackT'] + 0.1, 'concrete', 0.06); cue(E['crackT'] + 0.75, 'rockbreak', 0.06)
cue(E['crackT'] + 1.55, 'water', 0.05, dur=0.9)
# L17: it comes back for her
cue(E['stretch'], 'riser', 0.07, dur=E['tow'] - E['stretch']); cue(E['stretch'] + 0.2, 'shimmer', 0.05, dur=1.6)
cue(E['join'], 'heartbeat', 0.08, dur=E['tow'] - E['join'] + 0.3)
# the tow: the bridge goes behind their heels
T = E['tow']
cue(T - 0.05, 'whoosh', 0.14, dur=1.2); cue(T, 'rumble', 0.16, dur=3.3); cue(T + 0.1, 'run', 0.06, dur=2.3)
cue(T + 0.45, 'wallcrash', 0.13); cue(T + 0.9, 'rockbreak', 0.12); cue(T + 1.2, 'boom', 0.11); cue(T + 1.55, 'rockbreak', 0.11); cue(T + 2.05, 'rockbreak', 0.1)
cue(T + 1.0, 'water', 0.14, dur=2.8); cue(T + 1.7, 'watersplit', 0.09); cue(T + 2.3, 'boom', 0.08)
cue(E['land'], 'bodyfall', 0.1); cue(E['land'] + 0.16, 'bodyfall', 0.08); cue(E['land'] + 0.3, 'dustglitter', 0.04, dur=2.0)
cue(E['land'] + 0.3, 'sea', 0.06, dur=E['road'] - E['land'])
# L19: the road of shadows
cue(E['road'] + 0.1, 'shimmer', 0.055, dur=2.6); cue(E['road'] + 0.5, 'chime', 0.04, note=79); cue(E['road'] + 1.1, 'chime', 0.04, note=84)
# L20-21: his lets go; they follow it
cue(E['peelT'], 'shimmer', 0.035, dur=1.2); cue(E['step'], 'bodyfall', 0.03)
cue(E['first'] + 0.3, 'footsteps', 0.035, dur=END - E['first'] - 0.4, rate=2.0); cue(END - 1.5, 'chime', 0.04, note=88)
# captions: a line's last chunk holds 0.36 s after the line (0.95 s for the last), so none hangs across the next cut
tl = ep
# (the clockmaker's chunk wraps to four lines and covers him: two chunks of two lines)
for i, c in enumerate(tl['captions']):
    if c['text'] == 'THE CLOCKMAKER STOPS YOUR CLOCK.':
        cut = round(c['start'] + 0.78, 3); c2 = dict(c, text='STOPS YOUR CLOCK.', start=cut); c.update(text='THE CLOCKMAKER', end=cut, hls=None)
        tl['captions'].insert(i + 1, c2); break
for c in tl['captions']:
    ln = next(l for l in tl['lines'] if l['start'] - 0.02 <= c['start'] < l['end'])
    c['end'] = round(min(c['end'], ln['end'] + (0.95 if ln['i'] == len(tl['lines']) - 1 else 0.36)), 3)
json.dump(tl, open('build/ep122/timeline.json', 'w'), indent=1)
spec['sound'] = {'key': 57, 'music_gain': 0.3,
  'music': [['0', 'tender'], [str(r3(s(3) - 0.15)), 'silence'], [str(r3(s(5) - 0.1)), 'tender_hope'], [str(r3(s(6) - 0.1)), 'tender'],
            [str(r3(s(10) - 0.1)), 'mystery'], [str(r3(E['bolt2'])), 'suspense'], [str(r3(E['far'])), 'dread'], [str(r3(E['tow'] - 0.1)), 'silence'],
            [str(r3(E['road'] - 0.2)), 'tender_hope']], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
