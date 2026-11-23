#!/usr/bin/env python3
"""HEART-001 The Last Empty Seat (episode 501): write the spec's sound block from the director's events
(build/ep501/events.json) and the timeline, make the four spoken-of sounds audio2 has no cue for (build/ep501/samples:
one small bark, the air brakes, the folding doors, claws on a rubber floor), and trim the caption holds.

The bus: a low engine bed while it runs, an idle hum while it stands, brakes and doors at Gull Point (days 1 and 30) and at
Grayson's own stop (day 19, where the doors stay open a full minute). A gentle bed under the narration (tender), a little
lift on day 19 while the bus waits (tender_hope), back to tender for the photo. On day 30 the music thins at the brakes and
is out when the doors open on the empty stop: wind, far sea and the idling engine only, so the bark lands in near silence.
Claws on the floor for the run; the bed returns, soft, as she curls up, and ends with the last line. No laugh track, no
meme sounds, no sting on the reveal. Run after tts.py + caption_sync.py and after any timing change (render.js stills first,
for events.json), then mkep + audio2.
"""
import json, os, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from audio import SR, bp, lp, reverb  # noqa: E402

E = json.load(open('build/ep501/events.json'))['events']
ep = json.load(open('build/ep501/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep501.json'; spec = json.load(open(spec_p, encoding='utf8'))
r3 = lambda x: round(x, 3)
S = lambda i: ep['lines'][i]['start']; Ee = lambda i: ep['lines'][i]['end']
END = ep['duration']

# ---------- samples ----------
os.makedirs('build/ep501/samples', exist_ok=True)
rng = np.random.default_rng(501)
def tt(d): return np.arange(int(d * SR)) / SR
def save(name, x): x = x / (np.max(np.abs(x)) + 1e-9) * 0.8; sf.write(f'build/ep501/samples/{name}.wav', x.astype(np.float32), SR)

def bark():   # one small dog, from outside: a short voiced yap that falls in pitch, a breath of noise on it
    d = 0.17; t = tt(d); k = t / d
    f0 = 610 * (1 - 0.45 * k ** 0.8) + 35 * np.sin(2 * np.pi * 38 * t)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    x = sum(np.sin(n * ph) / n ** 0.85 for n in range(1, 10))
    x = bp(x, 520, 2700) + 0.45 * bp(rng.standard_normal(len(t)), 1000, 3200) * (0.4 + 0.6 * k)
    y = x * np.minimum(1, t / 0.007) * np.exp(-k * 2.9)
    y = np.concatenate([y, np.zeros(int(0.45 * SR))])
    return reverb(lp(y, 3400), 0.9, 0.22)
def brake():  # air brakes: a hiss that tails off, a faint squeal under its start
    d = 1.5; t = tt(d); k = t / d
    h = bp(rng.standard_normal(len(t)), 1800, 7500) * np.minimum(1, t / 0.03) * np.exp(-k * 3.4)
    sq = np.sin(2 * np.pi * np.cumsum(880 - 260 * k) / SR) * np.exp(-k * 7) * 0.12
    return reverb(h + sq, 0.7, 0.15)
def door():   # folding doors: a short pneumatic push, the leaves knocking home
    d = 0.75; t = tt(d); k = t / d
    h = bp(rng.standard_normal(len(t)), 2200, 6500) * np.sin(np.pi * np.clip(k / 0.7, 0, 1)) ** 0.6 * 0.6
    th = np.sin(2 * np.pi * 92 * t) * np.exp(-np.maximum(t - 0.52, 0) * 26) * (t > 0.52) * 0.9
    rat = bp(rng.standard_normal(len(t)), 300, 1500) * np.exp(-np.maximum(t - 0.52, 0) * 40) * (t > 0.52) * 0.5
    return reverb(h + th + rat, 0.6, 0.18)
def claws(d=1.9):  # small claws on rubber flooring, a bounding run: pairs of ticks
    x = np.zeros(int(d * SR)); t0 = 0.0
    while t0 < d - 0.06:
        for off in (0.0, 0.035):
            n = int(0.014 * SR); c = bp(rng.standard_normal(n), 2400, 6500) * np.exp(-np.linspace(0, 7, n)) * rng.uniform(0.55, 1.0)
            i = int((t0 + off) * SR); x[i:i + n] += c[: len(x) - i]
        t0 += rng.uniform(0.085, 0.11)
    return x
save('bark', bark()); save('brake', brake()); save('door', door()); save('claws', claws())

# ---------- cues ----------
cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
def smp(t, name, g, **o): cue(t, 'sample', g, name=name, **o)
# the engine while the bus runs; an idle hum while it stands
runs = [(0, E['gull1'] + 1.5), (E['serious'], E['late']), (E['dog'], E['stop30'])]
for a, b in runs: cue(a, 'rumble', 0.045, dur=b - a)
stands = [(E['gull1'] + 1.3, E['serious']), (E['late'], E['dog']), (E['stop30'] - 0.2, END)]
for a, b in stands: cue(a, 'hum', 0.022, dur=b - a, f=46)
# outside: the sea and the wind over the exterior shot, and wherever the doors stand open
cue(E['est'], 'sea', 0.05, dur=E['ask'] - E['est']); cue(E['est'], 'wind', 0.035, dur=E['ask'] - E['est'])
for k, tq in enumerate((E['est'] + 0.5, E['est'] + 1.6)): cue(tq, 'chirp', 0.016, f=980 + 90 * k, up=-1, dur=0.4)
cue(E['doors19'] - 0.3, 'sea', 0.04, dur=E['lay'] - E['doors19'] + 0.3); cue(E['doors19'] - 0.3, 'wind', 0.03, dur=E['lay'] - E['doors19'] + 0.3)
cue(E['open30'], 'sea', 0.05, dur=END - E['open30']); cue(E['open30'], 'wind', 0.035, dur=E['run'] - E['open30'] + 1.0)
# Gull Point, day 1: brakes, the doors
smp(E['gull1'] + 0.15, 'brake', 0.09); smp(E['gull1'] + 1.65, 'door', 0.1)
# the old woman's trolley; the workman's boots
cue(E['ask'] + 0.1, 'clunk', 0.025); cue(E['aisle'] + 0.1, 'footsteps', 0.025, dur=1.6, rate=1.8)
cue(E['past'] - 0.1, 'footsteps', 0.045, dur=2.3, rate=2.1)
# day 17: the bus leans, the blanket slides, a hand stops it, a pat
cue(E['slideGo'], 'creak', 0.03, dur=1.0); cue(E['slideGo'] + 0.05, 'paper', 0.045, dur=0.9, seed=4)
cue(E['caught'], 'paper', 0.03, dur=0.35, seed=6); cue(E['pat'] + 0.05, 'paper', 0.025, dur=0.25, seed=8)
# day 19: the doors already open; the backpacker's steps; Grayson running in; the doors
cue(E['gate'] - 0.3, 'footsteps', 0.035, dur=0.85, rate=2.2); cue(E['arrive'] - 0.15, 'run', 0.045, dur=0.95)
cue(E['lay'], 'paper', 0.035, dur=0.5, seed=9); smp(E['lay'] + 0.15, 'door', 0.08)
# day 24: the photo out of his pocket
cue(E['dog'] + 0.05, 'paper', 0.03, dur=0.45, seed=11)
# day 30: brakes, the doors, the long wait; one bark; claws; she lands
smp(E['day30'] + 0.35, 'brake', 0.09); smp(E['open30'] - 0.05, 'door', 0.1)
smp(E['bark'], 'bark', 0.2)
smp(E['doorway'] + 0.5, 'claws', 0.06, dur=E['run'] - E['doorway'] - 0.45)
smp(E['run'] + 0.05, 'claws', 0.085, dur=E['jump'] - E['run'] - 0.05)
cue(E['land'] - 0.02, 'clunk', 0.03); cue(E['land'] + 0.1, 'paper', 0.03, dur=0.7, seed=13)
# captions: a line's last chunk holds 0.36 s after the line (1.0 s for the last line), so none hangs across the next cut
for c in ep['captions']:
    ln = next(l for l in ep['lines'] if l['start'] - 0.02 <= c['start'] < l['end'])
    c['end'] = round(min(c['end'], ln['end'] + (1.0 if ln['i'] == len(ep['lines']) - 1 else 0.36)), 3)
json.dump(ep, open('build/ep501/timeline.json', 'w'), indent=1)
music = [['0', 'tender'], [str(r3(E['driver'] - 0.2)), 'tender_hope'], [str(r3(E['dog'] - 0.2)), 'tender'], [str(r3(E['empty'] - 0.4)), 'silence'], [str(r3(E['land'] + 0.15)), 'tender_hope']]
spec['sound'] = {'key': 60, 'music_gain': 0.3, 'music': music, 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
