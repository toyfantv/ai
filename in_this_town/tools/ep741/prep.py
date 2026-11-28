"""ep741 (remake of RelatableDZack's Short sb9abtWr0H4, re-voiced with the house narrator): after tools/tts.py,
lay the narrator's lines at their timeline starts into build/ep741/narration.wav, take word times from it with
faster-whisper (small.en), and rewrite the captions as the reference has them: one word a card (two for short pairs),
white, the key words coloured. Run from in_this_town: python tools/ep741/prep.py"""
import json, re, numpy as np, soundfile as sf
EP = 'build/ep741'
tl = json.load(open(f'{EP}/timeline.json'))
SR = 24000
mix = np.zeros(int((tl['duration'] + 0.5) * SR), np.float32)
for ln in tl['lines']:
    a, sr = sf.read(ln['file'], dtype='float32'); assert sr == SR
    i = int(ln['start'] * SR); mix[i:i + len(a)] += a
sf.write(f'{EP}/narration.wav', mix, SR)
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
words = []
for ln in tl['lines']:   # per line, so a word can't drift into the next line
    segs, _ = m.transcribe(ln['file'], word_timestamps=True, initial_prompt=ln['text'])   # the file (a raw array would be read as 16 kHz)
    ws = [w for s in segs for w in s.words]
    ref = ln['text'].split()
    if len(ws) != len(ref):
        print('word count differs, spreading by length:', ln['text'], [w.word for w in ws])
        tot = sum(len(r) + 2 for r in ref); acc = 0; dur = ln['end'] - ln['start']; ws2 = []
        for r in ref: ws2.append((ln['start'] + acc / tot * dur, ln['start'] + (acc + len(r) + 2) / tot * dur, r)); acc += len(r) + 2
    else:
        ws2 = [(ln['start'] + w.start, ln['start'] + w.end, r) for w, r in zip(ws, ref)]
    ln['words'] = [[round(a, 3), round(b, 3), w] for a, b, w in ws2]
    words += ln['words']
HL = {'MISTAKE.': 'red', 'PLUMBER.': 'cyan', 'LAMP.': 'yellow', 'LAMP,': 'yellow', 'PILOT': 'cyan', 'EIFFEL TOWER': 'yellow', 'EIFFEL TOWER.': 'yellow',
      'EIFFEL TOWER,': 'yellow', 'FRIDGE.': 'red', 'ROOF': 'yellow', 'NEIGHBOR': 'purple', 'DOOR': 'yellow', 'MILK': 'cyan'}   # index.html's caption classes
caps = []
i = 0
while i < len(words):
    w = words[i]; n = 1
    nxt = words[i + 1] if i + 1 < len(words) else None
    if nxt and (w[2] == 'Eiffel' or (len(w[2]) <= 3 and not re.search(r'[,.]$', w[2]) and len(nxt[2]) <= 5)): n = 2
    grp = words[i:i + n]; txt = ' '.join(g[2] for g in grp).upper()
    after = words[i + n][0] if i + n < len(words) else grp[-1][1] + 1.0
    key = txt.rstrip(',') if txt.rstrip(',') in HL else txt
    caps.append({'text': txt, 'hl': '', 'hls': [[txt, HL[key]]] if key in HL else None, 'color': 'white',
                 'start': round(grp[0][0], 3), 'end': round(min(after, grp[-1][1] + 0.45), 3)})
    i += n
caps[-1]['end'] = round(tl['duration'] - 0.2, 3)
tl['captions'] = caps
json.dump(tl, open(f'{EP}/timeline.json', 'w'), indent=1)
json.dump(words, open(f'{EP}/words.json', 'w'))
for ln in tl['lines']: print(f"{ln['start']:6.2f}-{ln['end']:6.2f} " + ' '.join(f"{w[0]:.2f}:{w[2]}" for w in ln['words']))
print(len(caps), 'captions', tl['duration'], 's')
