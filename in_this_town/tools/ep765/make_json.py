#!/usr/bin/env python3
"""ep765 (UNH-006 "How to Politely Return a Late Library Book"): writes episodes/ep765_late_library_book.json.
Each line carries the script's start time (`at`); `--fit` reads build/ep765/timeline.json and sets every line's pause so the
next line starts on its script time (never under 0.12 s), then tts.py is run again (takes are cached: no new spend).
    python tools/ep765/make_json.py [--fit]"""
import json, os, re, sys

P = 'episodes/ep765_late_library_book.json'
NARR = {"openrouter": {"model": "elevenlabs/eleven-v3-conversational", "voice": "ErXwobaYiN019PkySvjV", "pitch": 1.1, "tempo": 1.12,
                       "max_tempo": 1.15, "pace": [2.5, 2.95], "min_tempo": 1.04},
        "kokoro": "am_michael", "speed": 1.0,
        "note": "Antoni (American), In This Town preset el:ErXwobaYiN019PkySvjV:1.1:1.12 - same narrator every episode"}
TAG = "[soft, courteous, hushed, storytelling]"
# (script start, text, {word: colour}, speak override)
L = [
    (0.0, "Your library book is nine years late.", {"nine": "yellow", "years": "yellow"}, None),
    (2.6, "To return it politely, first, apologise to the book.", {"apologise": "red", "book.": "cyan"}, None),
    (7.0, "Then carry it to the library like a baby, humming.", {"baby,": "yellow"}, None),
    (10.4, "Do not run. Running is for criminals.", {"criminals.": "red"}, None),
    (12.95, "Bring a small gift. Size doesn't matter.", {"gift.": "yellow", "matter.": "cyan"}, "Bring a small... gift. Size doesn't matter."),   # (DE) deadpan denial over a cart of giant cherries
    (16.1, "At the front desk, the owl will check the date.", {"owl": "yellow"}, "At the front desk... the owl will check the date."),
    (19.15, "Do not blink first.", {"first.": "cyan"}, None),
    (20.75, "Apologise.", {"Apologise.": "red"}, None),
    (21.76, "Every apology doubles the fine.", {"doubles": "yellow"}, None),
    (23.65, "Apologise for that. Apologise for the cherry. Apologise for apologising.", {"cherry.": "red", "apologising.": "red"}, None),
    (27.9, "The fine is now four thousand and ninety-six apples.", {"four": "yellow", "thousand": "yellow", "and": "yellow", "ninety-six": "yellow"}, None),
    (30.96, "Do not panic. A fox behind the library sells apples,", {"fox": "yellow"}, None),
    (34.47, "at a very fair price.", {"fair": "cyan"}, "at a very... fair price."),
    (36.62, "Order all of them. Make it fit.", {"all": "red", "fit.": "red"}, None),   # (DE) an innocent instruction that reads dirty (the apples, into the library)
    (42.92, "The owl is fully satisfied.", {"owl": "yellow", "satisfied.": "cyan"}, None),   # (DE) a suggestive line over an innocent picture (an owl buried in apples)
    (44.82, "The owl stamps your book, and then stamps you.", {"you.": "red"}, None),
    (47.82, "You are now a library book.", {"library": "cyan", "book.": "cyan"}, None),
    (50.02, "A horse borrows you immediately.", {"horse": "yellow"}, None),
    (52.0, "You are due back in two weeks.", {"two": "yellow", "weeks.": "yellow"}, "You are due back... in two weeks."),
    (54.6, "The horse has never returned anything. Not once.", {"horse": "yellow", "anything.": "red"}, None),
]
END = 61.2

fit = '--fit' in sys.argv
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
tl = json.load(open('build/ep765/timeline.json', encoding='utf8')) if fit else None
lead = 0.15
cur = lead
lines = []
for i, (at, text, hl, speak) in enumerate(L):
    caps = []
    for w in text.split():
        c = hl.get(w)
        caps.append([w, [[w, c]]] if c else [w])
    ln = {"text": text, "tag": TAG, "pause": 0.3, "at": at, "captions": caps}
    if speak: ln["speak"] = speak
    if old and i < len(old["lines"]): ln["pause"] = old["lines"][i]["pause"]
    if fit:
        a = tl["lines"][i]
        dur = a["end"] - a["start"]
        nxt = L[i + 1][0] if i + 1 < len(L) else None
        if nxt is not None:
            # where this line would start if every earlier line hit its mark: the script time (lead_in for the first)
            ln["pause"] = round(max(0.12, nxt - (cur + dur)), 3)
        cur = cur + dur + ln["pause"]
    lines.append(ln)
ep = {"id": "ep765", "number": 765, "title": "How to Politely Return a Late Library Book", "output": "LIB765_LateLibraryBook.mp4",
      "tts": "openrouter", "youtube_title": "How to politely return a late library book",
      "tiktok_caption": "Every apology doubles the fine.", "hashtags": "#Shorts #Relatable #Comedy #Animation",
      "thumbnail_text": "MY FINE IS 4,096 APPLES", "reference": "UNH-006 (original script, RelatableDZack style)",
      "lead_in": lead, "tail": 0.9, "fps": 60, "voices": {"narrator": NARR}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
if fit and tl:
    # the tail: the last line ends, then the silent last shot to END
    last = tl["lines"][-1]; ep["tail"] = round(max(0.9, END - (cur - lines[-1]["pause"])), 3)
json.dump(ep, open(P, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('wrote', P, 'fit' if fit else '', [l["pause"] for l in lines], ep["tail"])
