#!/usr/bin/env python3
"""ep769 / ep770: lays the narration clips on the timeline (build/<ep>/narration.wav), transcribes it with faster-whisper
(word times, local) and compares with the script; prints the spoken pace and the longest gaps.
    python tools/ep769/narr_check.py <ep769|ep770> [audio.wav|video.mp4] [model]    (default: the narration alone)"""
import json, re, sys, difflib, subprocess
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
EP = sys.argv[1]; A = sys.argv[2:]
tl = json.load(open(f'build/{EP}/timeline.json', encoding='utf8'))
src = A[0] if A else None
if not src:
    SR = 24000; out = np.zeros(int(tl['duration'] * SR) + SR)
    for ln in tl['lines']:
        a, sr = sf.read(ln['file']); i = int(round(ln['start'] * SR)); out[i:i + len(a)] += a
    src = f'build/{EP}/narration.wav'; sf.write(src, out, SR)
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('neighbour', 'neighbor').replace('lasagne', 'lasagna'))
want = [norm(w) for ln in tl['lines'] for w in ln['text'].split()]
m = WhisperModel(A[1] if len(A) > 1 else 'medium', device='cpu', compute_type='int8')
segs, _ = m.transcribe(src, language='en', word_timestamps=True, condition_on_previous_text=False, vad_filter=False)
ws = [w for s in segs for w in s.words]
heard = [norm(w.word) for w in ws]
sm = difflib.SequenceMatcher(None, want, heard)
print('script words', len(want), 'heard', len(heard), 'match ratio', round(sm.ratio(), 4))
for op, a0, a1, b0, b1 in sm.get_opcodes():
    if op != 'equal': print(f'  {op}: script {want[a0:a1]} heard {heard[b0:b1]}')
spoken = sum(ln['end'] - ln['start'] for ln in tl['lines'])
print(f'pace: {len(want)} words / {spoken:.2f} s spoken = {len(want) / spoken:.2f} w/s; first word {ws[0].start:.2f} s, last word ends {ws[-1].end:.2f} s'
      f' -> {len(want) / (ws[-1].end - ws[0].start):.2f} w/s over the whole narration')
gaps = sorted(((b.start - a.end, a.end, a.word, b.word) for a, b in zip(ws, ws[1:])), reverse=True)[:6]
print('longest gaps between words:', ', '.join(f'{g:.2f}s at {t:.2f} ({x.strip()}|{y.strip()})' for g, t, x, y in gaps))
json.dump([{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for w in ws], open(f'build/{EP}/words_heard.json', 'w'), indent=0)
