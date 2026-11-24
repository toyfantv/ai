#!/usr/bin/env python3
"""GHOST-03 (The Woman Who Warned Us, ep603): write the spec's sound block from the director's events (build/ep603/events.json)
and the timeline, and cut the music samples it uses into build/ep603/samples.

A cottage in the Irish countryside on a stormy night: rain and wind under everything, thunder after each flash. The banshee's
keening (an original wordless lament made with Lyria, assets/music/ghost603/lament_a.mp3 in video-farm) opens the video, swells
when she points down the lane and comes back far off, with more room, at the next house. The score (Lyria, score_a.mp3) sits
low under it all. The curtains, the keys, the door, his steps, the car door and the engine; Finn's run; the oak's creak, the
crack, the rush of the crown and the impact. The voices duck every bed by 15 dB (audio2.py).
Run after any timing change (a stills run rewrites events.json), then mkep + audio2.
"""
import json, os
import numpy as np, soundfile as sf, subprocess

E = json.load(open('build/ep603/events.json'))['events']
ep = json.load(open('build/ep603/timeline.json', encoding='utf8'))
spec_p = 'episodes/specs/ep603.json'; spec = json.load(open(spec_p, encoding='utf8'))
s = lambda i: ep['lines'][i]['start']; e = lambda i: ep['lines'][i]['end']; r3 = lambda x: round(x, 3)
END = ep['duration']

# the samples: the score from its start, three pieces of the lament
MUS = os.environ.get('GHOST603_MUSIC', 'D:/Claude/crash-sandbox/assets/music/ghost603')
os.makedirs('build/ep603/samples', exist_ok=True)
def decode(src, dst):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-ac', '1', '-ar', '44100', dst], check=True)
decode(f'{MUS}/score_a.mp3', 'build/ep603/samples/score_full.wav'); decode(f'{MUS}/lament_a.mp3', 'build/ep603/samples/lament_full.wav')
def cut(src, t0, t1, fi, fo, name):
    a, sr = sf.read(src); x = a[int(t0 * sr):int(t1 * sr)].copy(); n = len(x)
    x[:int(fi * sr)] *= np.linspace(0, 1, int(fi * sr)); x[n - int(fo * sr):] *= np.linspace(1, 0, int(fo * sr))
    sf.write(f'build/ep603/samples/{name}.wav', x, sr)
cut('build/ep603/samples/score_full.wav', 0, END + 2.5, 1.5, 4.0, 'score')
cut('build/ep603/samples/lament_full.wav', 1.3, 10.2, 0.35, 1.2, 'lament1')   # the opening keen
cut('build/ep603/samples/lament_full.wav', 13.4, 24.6, 0.4, 1.6, 'lament2')  # the swell when she points
cut('build/ep603/samples/lament_full.wav', 2.0, 6.5, 0.3, 1.4, 'lament3')    # the next house, far off

cues = []
def cue(t, nm, g, **o): cues.append([str(r3(max(0, t))), nm, g] + ([o] if o else []))
# the storm
cue(0, 'rain', 0.07, dur=END + 2); cue(0, 'wind', 0.04, dur=END + 2)
cue(E['flash0'] + 0.35, 'thunder', 0.16, seed=4); cue(E['flash0'] + 2.6, 'thunder', 0.06, seed=7)
cue(E['flash1'] + 0.5, 'thunder', 0.18, seed=5); cue(E['fade0'] + 1.5, 'thunder', 0.05, seed=9)
# the score, low, all the way
cue(0, 'sample', 0.1, name='score', rev=0.6, wet=0.05)
# her keening: at the window, when she points, at the next house
cue(0, 'sample', 0.2, name='lament1', rev=2.4, wet=0.3)
cue(E['point'] - 1.3, 'sample', 0.4, name='lament2', rev=2.4, wet=0.3)
cue(E['cry2'] - 0.2, 'sample', 0.2, name='lament3', rev=3.6, wet=0.55)
# inside: the curtains, the keys off the hook
cue(E['curtain'], 'curtain', 0.06, dur=1.3)
cue(E['keys'], 'chainslide', 0.035)
# Dad goes out: the door, his steps to the car, his door
cue(E['out'] - 0.1, 'creak', 0.045, dur=0.8); cue(E['out'] + 0.8, 'clunk', 0.06)
cue(E['out'] + 0.2, 'footsteps', 0.03, dur=E['inCar'] - E['out'] - 0.3, rate=2.4)
cue(E['inCar'] - 0.05, 'clunk', 0.09)
# the engine catches, then idles under the rest
cue(E['ign'] - 0.35, 'chug', 0.05, dur=0.5, rate=9.0); cue(E['ign'], 'rumble', 0.05, dur=END - E['ign'] + 1)
cue(E['ign'] + 0.1, 'chug', 0.03, dur=END - E['ign'], rate=4.0)
# Finn: the door, the run, out of breath
cue(E['run0'] - 0.2, 'creak', 0.035, dur=0.6); cue(E['run0'], 'run', 0.045, dur=E['run1'] - E['run0'])
# Dad gets out
cue(E['dadOut'] - 0.25, 'clunk', 0.08)
# the oak: it groans, it cracks, the crown comes down
cue(E['creak'], 'creak', 0.07, dur=2.2); cue(E['crack'] - 0.9, 'creak', 0.09, dur=1.0)
cue(E['crack'], 'crackopen', 0.2); cue(E['crack'] + 0.02, 'rockbreak', 0.08, seed=6)
cue(E['fall0'] + 0.5, 'whoosh', 0.08, dur=E['impact'] - E['fall0'] - 0.4)
cue(E['impact'], 'impact', 0.34); cue(E['impact'] + 0.02, 'wallcrash', 0.14); cue(E['impact'] + 0.05, 'rockbreak', 0.1, seed=8)
# Dad's steps up past the bonnet
cue(E['stare0'], 'footsteps', 0.025, dur=1.6, rate=2.2)
# she fades into the rain
cue(E['fade0'] + 0.2, 'shimmer', 0.035, dur=2.6)
spec['sound'] = {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': cues}
json.dump(spec, open(spec_p, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print(len(cues), 'cues')
