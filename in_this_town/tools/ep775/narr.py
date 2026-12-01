#!/usr/bin/env python3
"""ep775 UNH-015 "You Need the Toilet During a Maths Test" (104 words): the narration, ep769's revision-2 recipe
(tools/ep769/narr2.py): Liam (ElevenLabs library voice TX3LPaxmHKxFdv7VOQHJ) on eleven-v4 through OpenRouter, three takes
per sentence, long pauses cut, transcribed, the take nearest 3.65 words/s wins (a stretch only outside 3.35-3.95 w/s).
    python tools/ep775/narr.py && python tools/tts.py episodes/ep775_toilet_maths_test.json && python tools/caption_sync.py episodes/ep775_toilet_maths_test.json
"""
import re, sys
sys.path.insert(0, 'tools/ep769'); sys.path.insert(0, 'tools')
import narr2 as N
R, Y, G, CY, O_, PK, PU = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink', 'purple'
N.EPS['T'] = dict(id='ep775', number=775, title='You Need the Toilet During a Maths Test', json='episodes/ep775_toilet_maths_test.json',
    output='TOILET775_YouNeedTheToiletDuringAMathsTest.mp4', script='UNH-015_you_need_the_toilet_during_a_maths_test.md',
    youtube_title='What to do if you need the toilet during a maths test', tiktok_caption='Would you have just raised your hand?',
    thumbnail_text='TAKE THE DRAGON', L=[
  ("If you need the toilet during a maths test, most people will immediately raise a hand.", None, {"toilet": CY, "maths": Y, "test,": Y, "hand.": O_}),
  ("This is a mistake.", None, {"mistake.": R}),
  ("Instead, staple a cloud to the hall monitor and ride the photocopier to the bottom of the sea, where an octopus is running detention.", None,
   {"staple": O_, "cloud": CY, "monitor": G, "photocopier": Y, "sea,": CY, "octopus": PU, "detention.": R}),
  ("Arm-wrestle the octopus eight times.", None, {"Arm-wrestle": O_, "eight": Y}),
  ("If you lose, you are now a submarine.", None, {"lose,": R, "now": Y, "submarine.": Y}),
  ("Your first task as a submarine is to surface inside a medieval joust and challenge the nearest dragon to a pillow fight.", None,
   {"surface": CY, "joust": O_, "dragon": G, "pillow": PK, "fight.": PK}),
  ("The dragon will hand you a hall pass.", None, {"dragon": G, "pass.": Y}),
  ("And just like that, you may go to the toilet.", None, {"go": G, "toilet.": CY}),
  ("It is on the moon.", None, {"moon.": Y}),
  ("Take the dragon.", None, {"dragon.": G}),
])
def said_ok(a, text):   # whisper writes "math" / "math's", "arm wrestle", "8"; print what it heard on a miss
    import soundfile as sf
    from faster_whisper import WhisperModel
    N.WH = N.WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/_n775chk.wav', a, N.SR)
    segs, _ = N.WH.transcribe('build/_n775chk.wav', language='en', condition_on_previous_text=False)
    heard = ' '.join(x.text for x in segs)
    def n(t):
        t = t.lower().replace('-', ' ').replace('to tension', 'detention').replace('detension', 'detention').replace("math's", 'maths').replace('photo copier', 'photocopier').replace('armwrestle', 'arm wrestle')
        w = [re.sub(r"[^a-z0-9]", '', x) for x in t.split()]
        return [{'math': 'maths', '8': 'eight'}.get(x, x) for x in w if x]
    ok = n(heard) == n(text)
    if not ok: print('      heard:', heard)
    return ok
N.said_ok = said_ok
sys.argv = [sys.argv[0], 'T']
N.main()
