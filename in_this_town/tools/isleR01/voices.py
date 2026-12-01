#!/usr/bin/env python3
"""isleR01 (ISLE-R01 "I Won a One-Way Ticket to Paradise"): the on-screen voices -> voice_samples/isleR01/ (TikTok TTS, the
series' casting in crash-sandbox stories/scripts/ISLE-R00_series_bible.md; shared helpers tools/isler/sound.py).

  pilot    TikTok en_us_009 (chirpy announcer)       "Welcome to paradise! No returns!"
  celeste  TikTok en_au_001 (polished, clipped)       "Welcome. You'll want sunscreen."
  milo1/2  TikTok en_us_006 (Joey: friendly)          "Neighbours! You're gonna love it." / "Everyone owes. It's basically rent."
  noa1..5  TikTok en_us_001 (Jessie)                  "You're new." / "You're new?" (quieter, slower) / "Best one on the island." /
                                                      "Lights out at eight." / "Don't be late." (a beat quicker)
  mayor    TikTok en_uk_001 through the palm PA: the rising chime, then "good morning, res-resident. welcome home." (the skip)
  chime_down  the same four notes falling (lights out at eight)
Lucas never speaks (the narrator is Antoni, through tools/tts.py and the episode json).

    PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isleR01/voices.py [--fresh]
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'isler'))
import sound as S  # noqa: E402

OUT = pathlib.Path('voice_samples/isleR01'); OUT.mkdir(parents=True, exist_ok=True)
LINES = {
    'pilot': ('Welcome to paradise! No returns!', 'en_us_009', 1.0, 0.9),
    'celeste': ("Welcome. You'll want sunscreen.", 'en_au_001', 0.97, 0.9),
    'milo1': ("Neighbours! You're gonna love it.", 'en_us_006', 1.0, 0.9),
    'milo2': ("Everyone owes. It's basically rent.", 'en_us_006', 0.97, 0.9),
    'noa1': ("You're new.", 'en_us_001', 0.97, 0.9),
    'noa2': ("You're new?", 'en_us_001', 0.9, 0.62),     # quieter, almost to herself
    'noa3': ('Best one on the island.', 'en_us_001', 0.95, 0.8),
    'noa4': ('Lights out at eight.', 'en_us_001', 1.04, 0.9),
    'noa5': ("Don't be late.", 'en_us_001', 1.04, 0.9),
}
for name, (text, voice, k, peak) in LINES.items():
    a = S.trim(S.tiktok(OUT, name, text, voice))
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
