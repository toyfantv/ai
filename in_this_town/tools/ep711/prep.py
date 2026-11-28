"""ep711 (OddTilt remake "How did you invent the car?", w-YKrZATwRw): timeline.json from the reference's own audio.
The soundtrack is the original audio as it is (video-farm assets/youtube/w-YKrZATwRw/orig.wav); lines and word captions come
from a faster-whisper word transcript of it (analysis/words.json there). Captions: 1-3 words a chunk, as the reference has them."""
import json, os, shutil, sys
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/w-YKrZATwRw'
words = json.load(open(f'{REF}/analysis/words.json'))
# sentence lines (the transcript's own segments)
CUTS = ["day.", "caveman,", "platform", "logs.", "Clever!", "back,", "front.", "log", "center.", "axles", "platform.", "around.",
        "you.", "out,", "tree.", "stop,", "work.", "instead.", "Congratulations!", "car!"]
lines, cur, ci = [], [], 0
for w in words:
    cur.append(w)
    if ci < len(CUTS) and w[2] == CUTS[ci]:
        lines.append({'i': len(lines), 'role': 'narrator', 'text': ' '.join(x[2] for x in cur), 'start': cur[0][0], 'end': cur[-1][1], 'words': cur})
        cur, ci = [], ci + 1
assert not cur and len(lines) == len(CUTS), (len(lines), cur)
# fix the transcript's spelling to the reference captions
FIX = {'disks': 'discs', 'center.': 'centre.', 'realize': 'realise', 'low': 'low', 'key': 'key'}
caps = []
for ln in lines:
    ws = ln['words']; i = 0
    while i < len(ws):
        n = 1 if ws[i][2].endswith(('!', '.', ',')) else 2
        if n == 2 and i + 1 < len(ws) and len(ws[i][2]) + len(ws[i + 1][2]) <= 5 and i + 2 < len(ws) and not ws[i + 1][2].endswith(('.', ',', '!')): n = 3
        grp = ws[i:i + n]
        while grp and any(g[2].endswith(('.', ',', '!')) for g in grp[:-1]): grp = grp[:-1]
        n = len(grp)
        nxt = ws[i + n][0] if i + n < len(ws) else ln['end'] + 0.25
        caps.append({'text': ' '.join(FIX.get(g[2], g[2]) for g in grp).replace('low key', 'lowkey'), 'hl': '', 'hls': None, 'color': 'white',
                     'start': round(grp[0][0], 3), 'end': round(min(nxt, grp[-1][1] + 0.5), 3)})
        i += n
for ln in lines:
    ln['text'] = ' '.join(FIX.get(w[2], w[2]) for w in ln['words']); del ln['words']
dur = 43.5
tl = {'lines': lines, 'captions': caps, 'scenes': {}, 'duration': dur}
os.makedirs('build/ep711', exist_ok=True)
json.dump(tl, open('build/ep711/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep711/orig.wav')
print(len(lines), 'lines', len(caps), 'captions', dur, 's')
for c in caps: print(f"{c['start']:6.2f} {c['text']}")
