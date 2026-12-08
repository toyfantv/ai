"""ep973 (Kitabel Film 3mDQTpOWUHY "Fell on the Subway Tracks? Don't Climb Back Up"): build/ep973/timeline.json + orig.wav.
The soundtrack is the original audio, unchanged. Captions: the reference's chunks on YouTube's own word times (en-orig json3)."""
import json, os, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox'); REF = f'{VF}/assets/youtube/3mDQTpOWUHY'
DUR = 64.5667
ev = json.load(open(f'{REF}/3mDQTpOWUHY.en-orig.json3', encoding='utf8'))['events']
W = []
for e in ev:
    for s in e.get('segs', []):
        x = s['utf8'].strip()
        if not x or x.startswith('['): continue
        t = (e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000
        for k, w in enumerate(x.split()): W.append((w, t + 0.12 * k))
# the reference's chunks; *word* = yellow. "~" joins two spoken words into one shown word
CH = '''If you fall onto|the subway tracks and|a train is coming|do *not* try to|*climb* back *up.*|The platform is *chest*|*high.*|Most people need 10|*seconds* or more to|get *up.*|You might *not* have|*five.*|In New York alone|people end up on|the tracks over *1,000*~|times a year.|First|find the *third* *rail.*|It's the one under|the *wooden* *cover* board.|*Never* touch it|*never* step on it.|It carries over *600*|*volts.*|Now look for the|*headlights.*|Run the *other* way|toward the *far* end|of the platform.|The train is braking|the whole way in|and it *stops* right|there.|*Wave* both *arms.*|Drivers hit the *emergency*|*brake* the moment they|see you.|No time to run?|Check under the platform|edge.|Some stations have a|*gap* there.|Press *flat* against the|*wall.*|No *gap?*|*Last* *option.*|Lie *face* down between|the two running rails.|*Flat*|*arms* in|*head* down.|People have survived whole|trains passing over them|with *inches* to spare.|And here's the *twist.*|When the train *stops*|*don't* get *up.*|The *power* is still|on.|Wait until *staff* cut|the *power* and come|for you.|So if you fall|onto the subway tracks.'''.split('|')
i = 0; caps = []
for c in CH:
    ws = []
    for w in c.split():
        join = w.endswith('~'); w = w.rstrip('~'); hl = w.startswith('*')
        src = W[i]; ws.append({'w': w.strip('*'), 't': round(src[1], 3), 'hl': hl, 'src': src[0]}); i += 2 if join else 1
    caps.append({'ws': ws, 'start': ws[0]['t']})
assert i == len(W), (i, len(W))
for a, b in zip(caps, caps[1:]): a['end'] = b['start']
caps[-1]['end'] = DUR
for c in caps:
    for w in c['ws']: print(w['w'], w['src'], w['t'], end=' | ')
os.makedirs('build/ep973', exist_ok=True)
json.dump({'lines': [], 'captions': [], 'chunks': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open('build/ep973/timeline.json', 'w'), indent=0)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{REF}/3mDQTpOWUHY.mp4', '-vn', '-ar', '48000', '-ac', '2', 'build/ep973/orig.wav'], check=True)
