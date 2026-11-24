#!/usr/bin/env python3
"""GHOST-05 (ep605, When the Crying Gets Quiet): write the spec's sound block from the director's events (build/ep605/events.json)
and the timeline, and make the episode's own samples (build/ep605/samples/): insects, frogs, leaves, and the score (crash-sandbox
assets/music/ghost05/score_b.mp3) faded so it is gone just before the reveal. Her crying (cry_*.wav) comes from tools/ep605/cry_samples.py.
The inverse rule in sound: the first cry is loud, far and wet (long reverb); every later one is quieter AND drier (closer), and
the insects and frogs drop out one layer at a time as she comes near. At the reveal: silence, a branch creaking."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; D = 'build/ep605'
E = json.load(open(f'{D}/events.json'))['events']
ep = json.load(open(f'{D}/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep605.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
END = E['end']; rng = np.random.default_rng(605)
def bp(a, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a)
def lp(a, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), a)
def save(nm, a): a = a / (np.max(np.abs(a)) + 1e-9) * 0.8; sf.write(f'{D}/samples/{nm}.wav', a.astype(np.float32), SR)
t = np.arange(int(30 * SR)) / SR
# insects: crickets in bursts plus a steady high cicada-like shimmer
cr = np.zeros_like(t)
for k in range(7):
    f = rng.uniform(4000, 5400); rate = rng.uniform(2.0, 3.8); ph = rng.uniform(0, 1); pulses = (np.sin(2 * np.pi * rng.uniform(50, 70) * t) > 0.2)
    burst = ((t * rate + ph) % 1.0) < 0.3
    cr += np.sin(2 * np.pi * f * t) * pulses * burst * rng.uniform(0.3, 1.0) * (0.7 + 0.3 * np.sin(2 * np.pi * rng.uniform(0.05, 0.2) * t))
cic = bp(rng.standard_normal(len(t)), 6500, 8500) * (0.6 + 0.4 * np.sin(2 * np.pi * 7.3 * t) ** 2)
save('insects', bp(cr, 3000, 9000) + cic * 0.08)
# frogs: low throaty croaks from the drain and the grove
fr = np.zeros_like(t)
for _ in range(140):
    i = rng.integers(0, len(t) - 20000); f0 = rng.uniform(180, 420); n = int(rng.uniform(0.08, 0.22) * SR); tt = np.arange(n) / SR
    pul = (np.sin(2 * np.pi * rng.uniform(18, 34) * tt) > -0.2)
    fr[i:i + n] += np.sign(np.sin(2 * np.pi * f0 * tt)) * pul * np.hanning(n) * rng.uniform(0.2, 1.0)
save('frogs', lp(bp(fr, 150, 2200), 1800))
# leaves: a breeze through banana leaves (soft papery rustle)
lv = bp(rng.standard_normal(len(t)), 900, 6000) * (0.3 + 0.7 * np.clip(lp(np.abs(rng.standard_normal(len(t))), 1.2, 1) * 4, 0, 1))
save('leaves', lv)
# a short close rustle (the hair on his shoulder, the brush)
n = int(0.9 * SR); r1 = bp(rng.standard_normal(n), 1500, 7000) * np.hanning(n) * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 9)))
save('rustle', r1)
# the score: in from the start, faded so it is gone 0.25 s before the reveal
mend = E['reveal'] - 0.25; src = 'D:/Claude/crash-sandbox/assets/music/ghost05/score_b.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-t', f'{mend:.3f}', '-af', f'afade=t=in:d=0.8,afade=t=out:st={mend - 2.8:.3f}:d=2.8', '-ar', str(SR), '-ac', '1', f'{D}/samples/music.wav'], check=True)

cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
def smp(t, nm, g, **o): cue(t, 'sample', g, name=nm, rev=o.pop('rev', 0.3), wet=o.pop('wet', 0.05), **o)
smp(0, 'music', 0.42, rev=0.1, wet=0.0)
# the open: her, hanging, already there (a flash-forward): a low drone, a breeze, no insects
cue(0, 'drone', 0.035, dur=s(1) + 0.3, f=41); smp(0, 'leaves', 0.03, dur=s(1) + 0.2)
cue(0.3, 'creak', 0.02, dur=1.8)
# the road: insects, frogs, leaves. Each layer drops out as she comes near
smp(s(1) - 0.1, 'insects', 0.06, dur=E['stop'] - s(1) + 0.1)          # the insects stop when Amir stops
smp(s(1) - 0.1, 'frogs', 0.05, dur=E['glimpse'] - s(1) + 0.1)         # the frogs stop at the glimpse
smp(s(1) - 0.1, 'leaves', 0.035, dur=E['raise'] - s(1) + 0.1)          # the breeze dies as the torch comes up
smp(E['stop'], 'insects', 0.012, dur=s(10) - E['stop'])                 # a few, far off
# their steps: walking, the stop to listen, walking again, faster
for a, b, rt in ((s(1) - 0.4, 6.75, 2.1), (13.35, 14.7, 2.1), (16.95, E['stop'], 2.8)):
    cue(a, 'footsteps', 0.045, dur=b - a, rate=rt)
# Daniel sniffs: a breeze, a faint sweet chime (frangipani)
cue(E['sniff'] - 0.1, 'wind', 0.03, dur=2.2); cue(E['flowers'] + 0.2, 'shimmer', 0.012, dur=2.0)
# the crying: loud, far and wet first; then quieter and drier each time (closer)
smp(E['cry'], 'cry_loud', 0.20, rev=2.6, wet=0.55, dur=s(5) - E['cry'] + 0.3)
smp(s(5) + 0.2, 'cry_loud', 0.10, rev=2.0, wet=0.42, dur=e(5) - s(5) + 0.4)
smp(s(6) + 0.3, 'cry_loud', 0.06, rev=1.4, wet=0.28, dur=e(6) - s(6) + 0.6)
smp(s(7) + 0.4, 'cry_soft', 0.035, rev=0.9, wet=0.15, dur=E['stop'] - s(7) - 0.4)
smp(E['stop'] + 0.3, 'cry_soft', 0.022, rev=0.5, wet=0.06, dur=s(10) - E['stop'] - 0.4)
for k, tk in enumerate((s(10), s(10) + 1.3, s(11) + 0.2, s(11) + 1.6)):
    smp(tk, 'cry_whisper', 0.016 - 0.002 * k, rev=0.4, wet=0.03)
# the glimpse: a low pull
cue(E['glimpse'] - 0.1, 'drone', 0.04, dur=E['gone'] - E['glimpse'] + 0.8, f=46)
# the stop: his heart; the hair; the brush
cue(E['stop'] + 0.15, 'heartbeat', 0.05, dur=E['reveal'] - E['stop'] - 0.4, bpm=96)
smp(E['brush'], 'rustle', 0.05, rev=0.4, wet=0.05)
# the torch comes up: a slow riser under Amir's memory; the drone thickens
cue(s(10) - 0.2, 'drone', 0.035, dur=E['reveal'] - s(10) - 0.1, f=38)
cue(E['raise'], 'riser', 0.03, dur=E['reveal'] - E['raise'] - 0.3)
# the reveal: silence. Only the branch, creaking under her
cue(E['reveal'] + 0.4, 'creak', 0.025, dur=1.6)
cue(E['lower'], 'creak', 0.035, dur=2.2)
cue(E['faceOn'] - 0.15, 'scarehit', 0.045, dur=2.4)
spec['sound'] = {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
