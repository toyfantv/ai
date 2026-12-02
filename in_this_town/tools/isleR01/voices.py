#!/usr/bin/env python3
"""isleR01 (ISLE-R01 "I Won a One-Way Ticket to Paradise"): the on-screen voices -> voice_samples/isleR01/. ElevenLabs young
voices through OpenRouter (the user, 2026-12-01: "more natural sounding ElevenLabs voices, don't use any of the Tiktok voices.
Use young voices only"): the casting is tools/isler/sound.py VOICES (shared by the series).

  pilot    Jeremy (young, excited)            "Welcome to paradise! No returns!"
  celeste  Charlotte (young, polished)        "Welcome. You'll want sunscreen."
  milo1/2  Charlie (young, friendly)          "Neighbours! You're gonna love it." / "Everyone owes. It's basically rent."
  noa1..5  Jessica (young, warm, teasing)     "You're new." / "You're new?" (quieter) / "Best one on the island." /
                                              "Lights out at eight." / "Don't be late." (a beat quicker)
  mayor    Will (young, soft) through the palm PA: "good morning, res-resident. welcome home." (the tape skip)
  chime_up / chime_down  the PA's four notes
Lucas never speaks (the narrator is Antoni, through tools/tts.py and the episode json).

    PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isleR01/voices.py
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'isler'))
import sound as S  # noqa: E402

OUT = pathlib.Path('voice_samples/isleR01'); OUT.mkdir(parents=True, exist_ok=True)
LINES = {   # name: (text, voice, eleven-v4 tag, tempo, peak)
    'pilot': ('Welcome to paradise! No returns!', 'pilot', '[cheerful]', 1.0, 0.9),
    'celeste': ("Welcome. You'll want sunscreen.", 'celeste', '[polite]', 1.0, 0.9),
    'milo1': ("Neighbours! You're gonna love it.", 'milo', '[friendly]', 1.0, 0.9),
    'milo2': ("Everyone owes. It's basically rent.", 'milo', '[casually]', 1.0, 0.9),
    'noa1': ("You're new.", 'noa', '[curious]', 1.0, 0.9),
    'noa2': ("You're new?", 'noa', '[softly, to herself]', 0.95, 0.62),
    'noa3': ('Best one on the island.', 'noa', '[warm]', 1.0, 0.8),
    'noa4': ('Lights out at eight.', 'noa', '[lightly]', 1.04, 0.9),
    'noa5': ("Don't be late.", 'noa', '[quickly]', 1.06, 0.9),
}
for name, (text, voice, tag, k, peak) in LINES.items():
    a = S.trim(S.eleven(OUT, name, text, voice, tag=tag))
    if k != 1.0:
        a = S.tempo(a, k)
    S.save(OUT / f'{name}.wav', a, peak)
    print(name, round(len(a) / S.SR, 2), 's', S.check_no_dot(a, name))

full, dry = S.mayor_tape(OUT, 'Good morning, resident. Welcome home.')
S.save(OUT / 'mayor_day.wav', full); S.save(OUT / 'mayor_day_dry.wav', dry)
print('mayor', round(len(full) / S.SR, 2), 's', S.check_no_dot(dry, 'mayor'))
S.save(OUT / 'chime_down.wav', S.chime(up=False))
S.save(OUT / 'chime_up.wav', S.chime(up=True))
S.save(OUT / 'mayor_tape.wav', S.pa(dry))   # the line's clip (the chime plays before it, in the mix)
