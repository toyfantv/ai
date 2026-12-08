"""ep937 (Liam3d, YouTube SOAzwW4jDps "How You Play GTA 6 Without Your Mom Noticing"): build/ep937/timeline.json + orig.wav.
The soundtrack is the original audio, unchanged. Captions: the reference's chunks on YouTube's own word times."""
import json, os, subprocess
REF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox') + '/assets/youtube/SOAzwW4jDps'
DUR = 59.35
W = []
for e in json.load(open(f'{REF}/SOAzwW4jDps.en-orig.json3', encoding='utf8'))['events']:
    for s in e.get('segs', []):
        x = s['utf8'].strip()
        if x and not x.startswith('['):
            t = (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000
            for k, w in enumerate(x.split()): W.append((w, t + 0.12 * k))
CH = '''if you|shove your|mattress|against|your door|so your|mother can't|hear you|play|GTA 6|you have|a mom-proof|room|but your|mom keeps|pushing the|door open|and the|mattress falls|on you|every time|so you|screw|steel hooks|into the|door frame|and strap|the mattress|across|the door|like a|padded cell|but your|mom puts|her ear|to the vent|hears you|crashing|cars at|3:00 a.m.|and runs|to wake|dad|so you|build a|maze of|foam inside|the vent|like a|car muffler|so not|a single|tire screech|gets out|but then|she spots|the glow|of your|TV from|the backyard|so you|staple|blackout|curtains over|the window|blocking|every bit|of light|but your|mom opens|the PlayStation|app and|sees|you online|so you|snip the|internet cable|so nothing|can give|you away|but then|dad finds|your padded|cell and|takes your|door off|its hinges|so you|build a|wardrobe|in the|doorway|that only|swings open|when you|pull a|fake hanger|making|your room|disappear|but when|you finally|sit down|to play|GTA 6|your save|file is|already|wiped|turns out|she snuck|in while|your door|was gone|deleted|your save|and she's|still|standing|right|behind you|with her|slipper|in hand|and you|just locked|yourself in|with her'''.split('|')
i = 0; caps = []; COL = ['#ff3b3b', '#35e6ff', '#fff23a', '#ff5ad2', '#4dff4d']
norm = lambda s: ''.join(c for c in s.lower() if c.isalnum())
for n, c in enumerate(CH):
    ws = c.split()
    for j, w in enumerate(ws):
        assert norm(W[i + j][0]) == norm(w), (w, W[i + j])
    caps.append({'ws': [w.upper() for w in ws], 'start': round(W[i][1], 3), 'col': COL[(n * 7 // 2 + n) % 5]}); i += len(ws)
assert i == len(W), (i, len(W), W[i:])
for a, b in zip(caps, caps[1:]): a['end'] = b['start']
caps[-1]['end'] = DUR
os.makedirs('build/ep937', exist_ok=True)
json.dump({'lines': [], 'captions': [], 'chunks': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep937/timeline.json', 'w'), indent=0)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{REF}/SOAzwW4jDps.mp4', '-vn', '-ar', '48000', '-ac', '2', 'build/ep937/orig.wav'], check=True)
print(len(caps))
