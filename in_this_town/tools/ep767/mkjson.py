#!/usr/bin/env python3
"""ep767 (UNH-008 "You've Rowed Four Thousand Miles", crash-sandbox stories/scripts/UNH-008_youve_rowed_four_thousand_miles.md):
writes episodes/ep767_youve_rowed_four_thousand_miles.json. Each line carries the script's start time (`at`); `--fit` reads
build/ep767/timeline.json and sets every line's pause so the next line starts on its script time (never under 0.12 s);
then tts.py runs again (takes are cached: no new spend). The silent beats (the card read 12.6-13.6, the climax 42.8-47.2,
her turn 50.4-51.4) are the gaps the fit leaves. "She's seeing someone." and "about her hedges." are two clips about a
second apart (the badly placed pause, the script's (DE)).
    python tools/ep767/mkjson.py [--fit]"""
import json, os, sys

P = 'episodes/ep767_youve_rowed_four_thousand_miles.json'
NARR = {"openrouter": {"model": "elevenlabs/eleven-v3-conversational", "voice": "ErXwobaYiN019PkySvjV", "pitch": 1.1, "tempo": 1.12,
                       "max_tempo": 1.15, "pace": [2.5, 2.95], "min_tempo": 1.04},
        "kokoro": "am_michael", "speed": 1.0,
        "note": "Antoni (American), In This Town preset el:ErXwobaYiN019PkySvjV:1.1:1.12 - same narrator every episode"}
WARM = "[warm, supportive, confident storytelling]"
FLAT = "[warm, matter-of-fact]"
Y, C, R, Pu, Pk = 'yellow', 'cyan', 'red', 'purple', 'pink'
# (script start, text, {caption word: colour}, speak override, tag)
L = [
    (0.0, "You've rowed four thousand miles. She said no.", {"four": Y, "thousand": Y, "no.": R}, None, WARM),
    (3.0, "Three days ago, you asked your crush out.", {"crush": Pk}, "Three days ago... you asked your crush out.", "[warm, unhurried storytelling]"),
    (5.8, "She said no very kindly. She even made a card.", {"kindly.": Pk, "card.": Y}, None, "[warm, gentle]"),
    (9.4, "She's seeing someone...", {}, "She's seeing someone.", "[warm, matter-of-fact]"),
    (11.3, "about her hedges.", {"hedges.": Y}, "About her hedges.", "[matter-of-fact]"),
    (13.6, "Most people would say okay and move on. This is a mistake.", {"mistake.": R}, None, WARM),
    (17.8, "Move on literally. Start small.", {"literally.": C}, None, "[confident, instructive]"),
    (19.8, "One chair isn't enough.", {"enough.": R}, None, "[firm, matter-of-fact]"),
    (21.4, "Move house. Tigers will carry it.", {"house.": Y}, None, "[confident, instructive]"),
    (23.8, "Move country. Bring snacks.", {"country.": Y}, None, "[confident, instructive]"),
    (25.6, "The plane only goes halfway. Row the rest.", {"Row": C}, None, "[cheerful, instructive]"),
    (28.6, "This is not a rebound. It is a boat.", {"boat.": Y}, "This is not a rebound. ... It is a boat.", "[slow, firm, a little defensive]"),
    (31.8, "Remember, there are plenty more fish in the sea.", {"fish": Y}, None, "[warm, wise]"),
    (35.0, "Ignore them. They're just fish.", {"fish.": Y}, None, "[flat, deadpan]"),
    (37.0, "Row until you forget her. But the world is round.", {"forget": C, "round.": R}, "Row until you forget her. ... But the world is round.", "[warm, then ominous]"),
    (40.6, "Do not row in a circle.", {"circle.": R}, "Do not... row in a circle.", "[slow, firm, serious]"),
    (47.2, "Three days later, you've rowed all the way back.", {"back.": Y}, "Three days later... you've rowed all the way back.", "[slow, calm, matter-of-fact]"),
    (51.4, "She is still kind about it.", {"kind": Pk}, "She is still... kind about it.", "[slow, warm, gentle]"),
    (53.8, "The hedge looks amazing, by the way.", {"amazing,": Y}, "The hedge looks amazing... by the way.", "[slow, warm, impressed]"),
    (56.2, "Move on. The other way this time.", {"other": Y}, None, "[warm, confident]"),
]
END = 59.6
HOLD = {3: 1.0}   # a full second after "someone" (the badly placed pause)

fit = '--fit' in sys.argv
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
tl = json.load(open('build/ep767/timeline.json', encoding='utf8')) if fit else None
lead = 0.15
cur = lead
lines = []
for i, (at, text, hl, speak, tag) in enumerate(L):
    caps = []
    for w in text.split():
        c = hl.get(w)
        caps.append([w, [[w, c]]] if c else [w])
    ln = {"text": text, "tag": tag, "pause": 0.3, "at": at, "captions": caps}
    if speak: ln["speak"] = speak
    if old and i < len(old["lines"]): ln["pause"] = old["lines"][i]["pause"]
    if fit:
        a = tl["lines"][i]
        dur = a["end"] - a["start"]
        nxt = L[i + 1][0] if i + 1 < len(L) else None
        if nxt is not None:
            ln["pause"] = round(max(0.12, nxt - (cur + dur), HOLD.get(i, 0)), 3)
        cur = cur + dur + ln["pause"]
    lines.append(ln)
ep = {"id": "ep767", "number": 767, "title": "You've Rowed Four Thousand Miles", "output": "ROW767_YouveRowedFourThousandMiles.mp4",
      "tts": "openrouter", "youtube_title": "You've rowed four thousand miles. She said no.",
      "tiktok_caption": "She rejected me with a handmade card", "hashtags": "#Shorts #Relatable #Comedy #Animation",
      "thumbnail_text": "MOVE ON, LITERALLY", "reference": "UNH-008 (original script, RelatableDZack style)",
      "lead_in": lead, "tail": 1.2, "fps": 60, "voices": {"narrator": NARR}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
if fit and tl:
    last = tl["lines"][-1]; ep["tail"] = round(max(0.75, END - (cur + last["end"] - last["start"])), 3)
json.dump(ep, open(P, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('wrote', P, 'fit' if fit else '', [l["pause"] for l in lines], ep["tail"], sum(len(x[1].split()) for x in L), 'words')
