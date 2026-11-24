#!/usr/bin/env python3
"""GHOST-02 (ep602, The Crying Woman): write the spec's sound block from the director's events (build/ep602/events.json) and the
timeline, and make the episode's own samples (build/ep602/samples/): crickets, the river, a drip, and the score (Lyria, made for
this video: crash-sandbox assets/music/ghost602/score_a.mp3) cut so the music is gone for the last three seconds.
River night: crickets, the water, a little wind. The house: room tone, a lamp's switch, the curtain. The torch clicks, the run,
the phone buzzes, the bolt. A sob far off as he runs (her voice). At the end only the seeping water and the voice behind the door.
Run after any timing change (a stills run rewrites events.json), then mkep + audio2."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; D = 'build/ep602'
E = json.load(open(f'{D}/events.json'))['events']
ep = json.load(open(f'{D}/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep602.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
END = E['end']; rng = np.random.default_rng(602)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a)
def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a)
def save(nm, a): a = a / (np.max(np.abs(a)) + 1e-9) * 0.8; sf.write(f'{D}/samples/{nm}.wav', a.astype(np.float32), SR)
t = np.arange(int(30 * SR)) / SR
# crickets: a few insects, each a train of 4-5 kHz pulses in bursts, at their own rates
cr = np.zeros_like(t)
for k in range(6):
    f = rng.uniform(4200, 5200); rate = rng.uniform(2.2, 3.6); ph = rng.uniform(0, 1); pulses = (np.sin(2 * np.pi * 62 * t) > 0.2)
    burst = ((t * rate + ph) % 1.0) < 0.32
    cr += np.sin(2 * np.pi * f * t) * pulses * burst * rng.uniform(0.3, 1.0) * (0.7 + 0.3 * np.sin(2 * np.pi * rng.uniform(0.05, 0.2) * t))
save('crickets', bp(cr, 3000, 9000))
# the river: low brown water, a mid babble and small bubbles
br = np.cumsum(rng.standard_normal(len(t))); br = br - lp(br, 0.5, 1); br = lp(br, 600)
bab = bp(rng.standard_normal(len(t)), 500, 2200) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 0.7 * t + np.sin(2 * np.pi * 0.23 * t) * 3)))
bub = np.zeros_like(t)
for _ in range(500):
    i = rng.integers(0, len(t) - 4000); f0 = rng.uniform(500, 1600); n = 3000; tt = np.arange(n) / SR
    bub[i:i + n] += np.sin(2 * np.pi * f0 * tt * (1 + 3 * tt)) * np.exp(-tt * 60) * rng.uniform(0.2, 1)
save('river', br / (np.std(br) + 1e-9) * 0.5 + bab / (np.std(bab) + 1e-9) * 0.3 + bub * 0.25)
# a slow drip and a thin trickle (the water under the door)
dr = np.zeros(int(6 * SR))
for i in range(9):
    j = int((0.3 + i * 0.62 + rng.uniform(-0.1, 0.1)) * SR); n = 5000; tt = np.arange(n) / SR; f0 = rng.uniform(900, 1300)
    dr[j:j + n] += np.sin(2 * np.pi * f0 * tt * (1 + 6 * tt)) * np.exp(-tt * 40)
dr += bp(rng.standard_normal(len(dr)), 1500, 5000) * 0.03
save('drip', dr)
# the score, cut: music from the start, faded out so it is gone 3 s before the end
mend = E['musicOff']; src = 'D:/Claude/crash-sandbox/assets/music/ghost602/score_a.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-t', f'{mend:.3f}', '-af', f'afade=t=in:d=0.6,afade=t=out:st={mend - 1.6:.3f}:d=1.6', '-ar', str(SR), '-ac', '1', f'{D}/samples/music.wav'], check=True)

cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
def smp(t, nm, g, **o): cue(t, 'sample', g, name=nm, rev=o.pop('rev', 0.3), wet=o.pop('wet', 0.05), **o)
smp(0, 'music', 0.5, rev=0.1, wet=0.0)
# the river (open, bank) and later (beyond .. face): crickets, water, wind
for a, b in ((0, s(2) - 0.15), (E['out0'], E['run0'] + 0.4)):
    smp(a, 'crickets', 0.05, dur=b - a); smp(a, 'river', 0.09 if a == 0 else 0.07, dur=b - a); cue(a, 'wind', 0.025, dur=b - a)
smp(E['run0'] + 0.2, 'crickets', 0.035, dur=E['inside'] - E['run0'] - 0.1)
# the house in the evening: room tone, the curtain, the lamp's switch
cue(s(2) - 0.15, 'roomtone', 0.04, dur=E['out0'] - s(2) + 0.2)
cue(E['curt0'], 'curtain', 0.06, dur=1.1)
cue(E['lampOff'] - 0.05, 'flick', 0.04, dur=0.07)
smp(s(4) - 0.3, 'crickets', 0.02, dur=E['out0'] - s(4) + 0.3)       # through Mateo's window
# he wakes, the torch, out of the door
cue(E['wake'] + 0.6, 'creak', 0.03, dur=0.7)
cue(E['click'], 'flick', 0.06, dur=0.06); cue(E['click'] + 0.01, 'clunk', 0.025)
cue(E['out0'], 'run', 0.05, dur=E['out1'] - E['out0'] + 0.2)
# the beam finds her; she lifts her arms
cue(E['found'] - 0.2, 'drone', 0.05, dur=E['buzz'] - E['found'] + 0.5, f=49)
cue(E['arms'], 'riser', 0.02, dur=1.6)
# the phone: buzz, answer
for k in range(3): cue(E['buzz'] + k * 0.55, 'phonebuzz', 0.06, dur=0.4)
cue(E['answer'], 'flick', 0.02, dur=0.05)
# the closer shot: she is right there; his heart
cue(s(9) - 0.1, 'scarehit', 0.05, dur=2.4)
cue(s(9) + 0.3, 'heartbeat', 0.05, dur=E['run0'] - s(9), bpm=118)
# the run home, her sob behind him, far
cue(E['run0'], 'run', 0.07, dur=E['inside'] - E['run0'] + 0.1)
smp(E['run0'] + 0.5, 'sob', 0.05, rev=2.2, wet=0.5)
# the hall: the door slams, the bolt slides; the candle's room tone
cue(E['inside'] - 0.05, 'doorboom', 0.05)
cue(E['bolt'] - 0.1, 'lockturn', 0.08)
cue(E['inside'], 'roomtone', 0.04, dur=END - E['inside'])
# the door and the water: a seep, a drip, and her (Sofia's) voice behind it
cue(E['seep'] - 0.3, 'drone', 0.04, dur=END - E['seep'] + 0.3, f=41)
smp(E['seep'], 'drip', 0.05, dur=END - E['seep'])
cue(E['seep'] + 0.2, 'water', 0.012, dur=END - E['seep'])
spec['sound'] = {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': cues}
spec['tail'] = r3(END - e(12))
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues, tail', spec['tail'])
