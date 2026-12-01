#!/usr/bin/env python3
"""ep772 UNH-013 "Your Crush Sits Next to You at Lunch" (103 words): the narration, ep769's revision-2 recipe
(tools/ep769/narr2.py): Liam (ElevenLabs library voice TX3LPaxmHKxFdv7VOQHJ) on eleven-v4 through OpenRouter, three takes
per sentence, long pauses cut, transcribed, the take nearest 3.65 words/s wins (a stretch only outside 3.35-3.95 w/s).
    python tools/ep772/narr.py && python tools/tts.py episodes/ep772_your_crush_at_lunch.json && python tools/caption_sync.py episodes/ep772_your_crush_at_lunch.json
"""
import sys
sys.path.insert(0, 'tools/ep769'); sys.path.insert(0, 'tools')
import narr2 as N

R, Y, G, CY, O_, PK, PU = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink', 'purple'
N.EPS['C'] = dict(id='ep772', number=772, title='Your Crush Sits Next to You at Lunch', json='episodes/ep772_your_crush_at_lunch.json',
    output='CRUSH772_YourCrushSitsNextToYouAtLunch.mp4', script='UNH-013_your_crush_sits_next_to_you_at_lunch.md',
    youtube_title='What to do if your crush sits next to you at lunch', tiktok_caption='Would you have just said hello?',
    thumbnail_text='YOU ARE NOW THE MASCOT', L=[
  ("If your crush sits next to you at lunch, most people will immediately say hello.", None, {"crush": PK, "lunch,": Y, "hello.": CY}),
  ("This is a mistake.", None, {"mistake.": R}),
  ("Instead, climb inside the vending machine and wait until a wizard buys you.", None, {"vending": CY, "machine": CY, "wizard": PU}),
  ("Ask the wizard for the nearest marching band and conduct it with a corn dog.", None, {"marching": O_, "band": O_, "corn": Y, "dog.": Y}),
  ("If the mascot faints, you are now the mascot.", None, {"faints,": G, "now": Y, "mascot.": Y}),
  ("Your first task as the mascot is to ride a floor polisher through the first prom you see, holding a goldfish.", None,
   {"floor": CY, "polisher": CY, "prom": PK, "goldfish.": O_}),
  ("Your crush will hand you a crown.", None, {"crown.": Y}),
  ("And just like that, you are prom king, and your crush is at lunch, sitting next to the wizard.", None, {"prom": PK, "king,": Y, "wizard.": PU}),
])
_ok = N.said_ok
def said_ok(a, text):   # whisper writes "corndog" / "corn-dog"; also print what it heard on a miss
    import soundfile as sf
    from faster_whisper import WhisperModel
    N.WH = N.WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/_n2chk.wav', a, N.SR)
    segs, _ = N.WH.transcribe('build/_n2chk.wav', language='en', condition_on_previous_text=False)
    heard = ' '.join(x.text for x in segs)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('corndog', 'corn dog').replace('corn-dog', 'corn dog').replace('-', ' ').split()) if x]
    ok = n(heard) == n(text)
    if not ok: print('      heard:', heard)
    return ok
N.said_ok = said_ok
import re
sys.argv = [sys.argv[0], 'C']
N.main()
