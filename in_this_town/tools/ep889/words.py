"""words.py: faster-whisper medium.en word times of the reference audio -> video-farm assets/youtube/AGFUDvNgLB0/analysis/words.json"""
import json, os
from faster_whisper import WhisperModel
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/AGFUDvNgLB0'
PROMPT = "Why does school feel so much like prison? Here's one day in both. A bell wakes you before the sun is up."
segs, _ = WhisperModel('medium.en', device='cpu', compute_type='int8').transcribe(f'{REF}/orig.wav', word_timestamps=True, beam_size=5, initial_prompt=PROMPT)
W = [[round(w.start, 3), round(w.end, 3), w.word.strip()] for s in segs for w in s.words]
json.dump(W, open(f'{REF}/analysis/words.json', 'w'), indent=0)
for a, b, w in W: print(f'{a:6.2f} {b:6.2f} {w}')
