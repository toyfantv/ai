"""ep1026 (remake of "Why Irish Monks Put Their Door 10 Feet Off the Ground", Brain Intelligence, YouTube Short 2s-1caZhL9o):
build/ep1026/timeline.json and the episode JSON. Captions as the reference has them: one word at a time, white, no punctuation
(faster-whisper small word times, video-farm assets/youtube/2s-1caZhL9o/analysis/words.json). The audio is the Short's own stream,
copied unchanged by finish.py."""
import json, os, re
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/2s-1caZhL9o'
EP = 'build/ep1026'
DUR = 75.76
FIX = {'sales': 'sails'}
raw = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
W = []
for w, a, b, p in raw:
    if w.startswith('-') and W:   # "iron -bound", "10 -story": one word
        W[-1]['w'] += w; W[-1]['e'] = b; continue
    W.append({'s': a, 'e': b, 'w': w})
caps = []
for i, x in enumerate(W):
    word = re.sub(r'[^\w\'-]', '', x['w'])
    word = FIX.get(word.lower(), word)
    nxt = W[i + 1]['s'] if i + 1 < len(W) else DUR
    end = nxt if nxt - x['e'] < 0.45 else x['e'] + 0.25
    caps.append({'text': word, 'start': x['s'], 'end': end, 'hl': '', 'hls': None, 'color': 'white'})
caps[-1]['end'] = DUR
os.makedirs(EP, exist_ok=True)
text = ' '.join(FIX.get(re.sub(r'[^\w]', '', x['w']).lower(), None) and x['w'].lower().replace('sales', 'sails') or x['w'] for x in W)
lines = [{'i': 0, 'role': 'narrator', 'text': text, 'start': 0, 'end': W[-1]['e'], 'file': None, 'whisper': False, 'fx': None}]
json.dump({'lines': lines, 'captions': caps, 'scenes': {}, 'duration': DUR}, open(f'{EP}/timeline.json', 'w'), indent=1)
json.dump({'id': 'ep1026', 'number': 1026, 'title': 'Why Irish Monks Put Their Door 10 Feet Off the Ground', 'output': 'TOWER1026_IrishRoundTower.mp4',
           'tts': 'none (the original audio)', 'reference': 'YouTube 2s-1caZhL9o (Brain Intelligence): remade shot for shot on its original soundtrack',
           'audio': f'{REF}/2s-1caZhL9o.mp4', 'fps': 60, 'duration': DUR,
           'lines': [{'voice': 'narrator (original audio)', 'text': text}]},
          open('episodes/ep1026_irish_round_tower.json', 'w', newline='\n'), indent=1)
print(len(caps), 'captions', DUR, 's')
print(text)
