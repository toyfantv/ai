"""redo_line.py <i> [tries]: regenerate one narration line (ep775) until Whisper hears it exactly (no lenient mappings), then
rewrite its wav; run tts.py + caption_sync.py after."""
import json, re, sys
sys.path.insert(0, 'tools/ep769'); sys.path.insert(0, 'tools')
import narr2 as N
import soundfile as sf
from faster_whisper import WhisperModel
i, tries = int(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 3
ep = json.load(open('episodes/ep775_toilet_maths_test.json', encoding='utf8')); ln = ep['lines'][i]
W = WhisperModel('medium', device='cpu', compute_type='int8'); tts = N.OpenRouterTTS(); nar = ep['voices']['narrator']
norm = lambda t: [{'math': 'maths', '8': 'eight'}.get(x, x) for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('-', ' ').split()) if x]
for k in range(tries):
    a = N.squeeze(N.trim(N.dec(tts.raw(nar['openrouter'], ln['tag'] + ' ' + ln['speak'], 10 + k)), pad=0.02))
    wps = len(ln['text'].split()) / (len(a) / N.SR)
    sf.write('build/_r775.wav', a, N.SR); segs, _ = W.transcribe('build/_r775.wav', language='en', condition_on_previous_text=False, word_timestamps=True)
    ws = [w for s in segs for w in s.words]; heard = ' '.join(w.word.strip() for w in ws)
    low = min((w.probability for w in ws), default=0)
    print(f'take {k}: {wps:.2f} w/s, min p {low:.2f}: {heard}')
    if norm(heard) == norm(ln['text']) and 3.3 <= wps <= 4.0:
        sf.write(ln['audio'], a, N.SR); print('kept take', k); break
else:
    sys.exit('no clean take')
