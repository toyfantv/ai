"""ep932 (remake of Pile To Palace's "How a Bedroom Becomes a Trampoline Park", YouTube hcPm7pANsFU): build/ep932/timeline.json.
The soundtrack is the reference's own audio as it is. Captions: the reference's own short phrases, on faster-whisper word times
(crash-sandbox assets/youtube/hcPm7pANsFU/analysis/words.json).   python tools/ep932/prep.py"""
import json, os, re, shutil, subprocess
REF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox') + '/assets/youtube/hcPm7pANsFU'
DUR = 38.933
PH = ("if you swap|your bedroom floor|for one giant|trampoline|you have a|trampoline park|but every time|you bounce|you smash your|head on the|ceiling|"
      "so you open|the ceiling up|into the attic|and now there's|room to fly|but you keep|bouncing off the|edge and into|the walls|so you cover|every wall in|"
      "soft padding|and now you|can bounce off|those too|but every time|you try a|flip|you land on|your head so|you dig a|foam pit in|the corner|and now you|"
      "can dive in|head first|but now|there's nowhere to|sleep|so you hang|your bed from|the roof|and now you|bounce straight|into it|now it's the|best bedroom in|"
      "the whole house|then your mom|storms in to|tell you to|stop jumping on|the bed|and she takes|one step and|bounces straight|into|the foam pit").split('|')
HL = {'trampoline': 'yellow', 'trampoline park': 'yellow', 'ceiling': 'red', 'room to fly': 'cyan', 'the walls': 'red', 'soft padding': 'cyan', 'flip': 'yellow', 'your head so': 'red', 'foam pit in': 'yellow', 'head first': 'yellow', 'sleep': 'cyan', 'the roof': 'yellow', 'best bedroom in': 'yellow', 'then your mom': 'red', 'the foam pit': 'yellow'}
W = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
nrm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
toks = [nrm(w['w']) for w in W]
caps, i = [], 0
for p in PH:
    ws = [nrm(x) for x in p.split()]
    j = next((k for k in range(i, min(i + 8, len(toks))) if toks[k] == ws[0]), None)
    if j is None:
        print('?? not found:', p, 'near', toks[i:i + 8]); continue
    if j > i: print('skipped words', toks[i:j], 'before', p)
    n = j + len(ws)
    if toks[j:n] != ws: print('differs:', toks[j:n], ws)
    caps.append({'text': p.upper(), 'hl': p.upper() if p in HL else '', 'hls': [['*', HL[p]]] if p in HL else None, 'color': 'white', 'start': W[j]['s'], 'end': W[n - 1]['e']})
    i = n
print('left over', toks[i:])
for a, b in zip(caps, caps[1:]): a['end'] = b['start'] if b['start'] - a['end'] < 0.5 else a['end'] + 0.3
caps[0]['start'] = 0.0; caps[-1]['end'] = DUR
os.makedirs('build/ep932', exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{REF}/src.mp4', '-vn', '-ac', '2', '-ar', '48000', 'build/ep932/orig.wav'], check=True)
L = [{'i': 0, 'role': 'narrator', 'text': ' '.join(w['w'] for w in W), 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
json.dump({'lines': L, 'captions': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav', 'words': W}, open('build/ep932/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep932', 'number': 932, 'title': 'How a Bedroom Becomes a Trampoline Park', 'tts': 'none (the original audio)', 'reference': 'YouTube hcPm7pANsFU (Pile To Palace): remade on its original soundtrack', 'fps': 60, 'duration': DUR, 'lines': [{'voice': 'narrator (original audio)', 'text': L[0]['text']}]}, open('episodes/ep932_how_a_bedroom_becomes_a_trampoline_park.json', 'w', newline='\n'), indent=1)
print(' | '.join(f"{c['start']:.2f} {c['text']}" for c in caps))
