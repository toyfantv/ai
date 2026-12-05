"""ep854: OddTilt-style word captions on build/ep854/timeline.json (run after tts.py + caption_sync.py): white text with the
highlight colours, one or two words a chunk (a short word without punctuation joins the next when they follow closely)."""
import json
P = 'build/ep854/timeline.json'
tl = json.load(open(P, encoding='utf8')); C = tl['captions']
out, i = [], 0
while i < len(C):
    a = dict(C[i]); j = i + 1
    if j < len(C) and a['text'][-1] not in ',.!?' and len(a['text']) <= 5 and len(C[j]['text']) <= 9 and not a.get('hls') and not C[j].get('hls') \
       and C[j]['start'] - a['start'] < 0.32 and any(abs(C[j]['start'] - l['start']) > 0.01 for l in tl['lines']):
        a['text'] += ' ' + C[j]['text']; a['end'] = C[j]['end']; j += 1
    a['color'] = 'white'; out.append(a); i = j
tl['captions'] = out
json.dump(tl, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print(len(C), '->', len(out), 'chunks'); print(' | '.join(c['text'] for c in out[:30]))
