#!/usr/bin/env python3
"""ep761 (UNH-002 "What to Do If Homework Eats Your Dog", crash-sandbox stories/scripts/UNH-002_homework_eats_your_dog.md):
writes episodes/ep761_homework_eats_your_dog.json. Each line carries the script's start time (`at`); `--fit` reads
build/ep761/timeline.json and sets every line's pause so the next line starts on its script time (never under 0.12 s);
then tts.py runs again (takes are cached: no new spend). The silent VFX beats (the burp, the topple, the dog rising) are
the gaps the fit leaves before 19.6, 44.8 and 55.2.
    python tools/ep761/make_json.py [--fit]"""
import json, os, sys

P = 'episodes/ep761_homework_eats_your_dog.json'
NARR = {"openrouter": {"model": "elevenlabs/eleven-v3-conversational", "voice": "ErXwobaYiN019PkySvjV", "pitch": 1.1, "tempo": 1.12,
                       "max_tempo": 1.15, "pace": [2.5, 2.95], "min_tempo": 1.04},
        "kokoro": "am_michael", "speed": 1.0,
        "note": "Antoni (American), In This Town preset el:ErXwobaYiN019PkySvjV:1.1:1.12 - same narrator every episode"}
TAG = "[deadpan, matter-of-fact, storytelling]"
FIRM = "[firm, flat, serious]"
Y, C, R, Pu = 'yellow', 'cyan', 'red', 'purple'
# (script start, text, {word: colour}, speak override, tag)
L = [
    (0.0, "If your homework eats your dog,", {"dog,": Y}, None, TAG),
    (2.4, "most people will immediately sit in a bathtub, holding a peach.", {"bathtub,": C, "peach.": C}, "most people will immediately... sit in a bathtub, holding a peach.", TAG),
    (6.3, "This is a mistake.", {"mistake.": R}, "This is... a mistake.", FIRM),
    (7.9, "Instead, give the notebook sunglasses.", {"sunglasses.": C}, None, "[confident, instructive]"),
    (10.3, "Then carry it to the top of the tallest pear in town.", {"pear": C}, "Then, carry it to the top... of the tallest pear in town.", "[confident, instructive]"),
    (14.6, "Read it the nine times table until it burps.", {"nine": C, "times": C, "table": C, "burps.": Pu}, None, "[confident, instructive]"),
    (19.6, "If it burps out a horse, keep the horse.", {"horse,": Y}, "If it burps out a horse... keep the horse.", "[calm, matter-of-fact]"),
    (22.4, "The dog is next.", {"next.": Pu}, None, "[calm, ominous]"),
    (24.3, "Unfortunately, a tiger in your class has the same homework.", {"tiger": Y}, None, "[deadpan, slightly annoyed]"),
    (27.9, "Her pear is taller.", {"taller.": C}, None, "[deadpan]"),
    (29.6, "Her horse has a hat.", {"hat.": Y}, "Her horse... has a hat.", "[deadpan]"),
    (31.3, "Her notebook has better sunglasses.", {"sunglasses.": C}, None, "[deadpan, slightly bitter]"),
    (33.3, "Trade your horse to the fox for one enormous apple.", {"fox": Y, "apple.": C}, None, "[confident, instructive]"),
    (36.9, "The fox gives you change: a slightly smaller horse.", {"smaller": Y, "horse.": Y}, "The fox gives you change... a slightly smaller horse.", "[deadpan, matter-of-fact]"),
    (40.2, "Now roll the apple at her pear.", {"pear.": C}, "Now... roll the apple at her pear.", "[confident, instructive]"),
    (44.8, "Ride to school.", {"school.": C}, None, "[calm, instructive]"),
    (46.0, "Your homework is due in five seconds.", {"five": Y, "seconds.": Y}, "Your homework is due... in five seconds.", "[calm, matter-of-fact]"),
    (48.4, "Hand it to the eagle.", {"eagle.": Y}, "Hand it... to the eagle.", "[calm, instructive]"),
    (49.9, "Don't make eye contact.", {"contact.": R}, None, "[calm, hushed]"),
    (55.2, "And just like that, your dog gets an A.", {"A.": Y}, "And just like that... your dog gets an A.", "[calm, matter-of-fact, proud]"),
    (58.4, "This is a mistake.", {"mistake.": R}, "This is... a mistake.", FIRM),
]
END = 60.5
HOLD = {5: 1.5, 14: 1.7, 18: 3.0}   # the burp beat keeps at least 1.55 s of silence (the lines run a little long; the video ends ~61.9 s)

fit = '--fit' in sys.argv
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
tl = json.load(open('build/ep761/timeline.json', encoding='utf8')) if fit else None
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
ep = {"id": "ep761", "number": 761, "title": "What to Do If Homework Eats Your Dog", "output": "DOG761_HomeworkEatsYourDog.mp4",
      "tts": "openrouter", "youtube_title": "What to do if your homework eats your dog",
      "tiktok_caption": "My dog got an A and I didn't.", "hashtags": "#Shorts #Relatable #Comedy #Animation",
      "thumbnail_text": "MY HOMEWORK ATE MY DOG", "reference": "UNH-002 (original script, RelatableDZack style)",
      "lead_in": lead, "tail": 1.2, "fps": 60, "voices": {"narrator": NARR}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
if fit and tl:
    last = tl["lines"][-1]; ep["tail"] = round(max(0.75, END - (cur + last["end"] - last["start"])), 3)
json.dump(ep, open(P, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('wrote', P, 'fit' if fit else '', [l["pause"] for l in lines], ep["tail"])
