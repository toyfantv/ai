#!/usr/bin/env python3
"""ep764 (UNH-005 The Terms and Conditions of Snooze): writes episodes/ep764_terms_of_snooze.json (narration lines,
word-by-word captions with 1-2 highlighted words a line, the narrator voice block copied from ep751).

    python tools/ep764/mkjson.py && python tools/tts.py episodes/ep764_terms_of_snooze.json && python tools/caption_sync.py episodes/ep764_terms_of_snooze.json
"""
import json
import re

ref = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))
Y, C, R, P = 'yellow', 'cyan', 'red', 'purple'
# (text, tag, pause after, {word: colour}) -- pauses carry the silent VFX beats (bed out to sea, the ring, the duvet)
L = [
    ("By pressing snooze, you agree to the following terms.", "[smooth, calm, legal fine print]", 0.3, {'snooze,': Y, 'terms.': C}),
    ("Nobody reads them.", "[calm, matter-of-fact]", 0.3, {}),
    ("Snooze one: nine more minutes, taken from your Tuesday.", "[smooth, slightly fast legal read]", 0.2, {'Snooze': Y, 'one:': Y, 'Tuesday.': C}),
    ("A boar will collect them.", "[pleasant, matter-of-fact]", 0.35, {'boar': R}),
    ("Snooze two: you agree to be watched by an eagle.", "[smooth legal read]", 0.25, {'Snooze': Y, 'two:': Y, 'eagle.': C}),
    ("The eagle is taking notes. The notes are bad.", "[calm, deadpan]", 0.35, {'notes.': C, 'bad.': R}),
    ("These terms may change. They keep getting longer.", "[calm, pleasant]", 0.35, {'change.': P, 'longer.': C}),   # (DE) the shape of "that's what she said", over the contract roll growing
    ("Snooze three: your bed is now legally a boat,", "[smooth legal read]", 0.1, {'Snooze': Y, 'three:': Y, 'boat,': C}),
    ("and the eagle is the crew.", "[calm, matter-of-fact]", 2.2, {'crew.': C}),
    ("Snooze four: the alarm clock is now the captain,", "[smooth legal read]", 0.1, {'Snooze': Y, 'four:': Y, 'captain,': C}),
    ("and you are the anchor.", "[calm, pleasant]", 0.35, {'anchor.': R}),
    ("The captain will go down with the ship.", "[calm, reassuring]", 0.3, {'captain': C, 'ship.': C}),   # (DE) a euphemism taken literally, on the clock-captain
    ("Snooze five: you are taken to court.", "[smooth legal read]", 0.25, {'Snooze': Y, 'five:': Y, 'court.': R}),
    ("The jury is mostly ostriches.", "[calm, matter-of-fact]", 0.25, {'ostriches.': C}),
    ("Your lawyer is your pillow.", "[calm, deadpan]", 0.3, {'pillow.': C}),
    ("The judge is an owl. Up all night. Just reading.", "[calm, deadpan]", 0.25, {'owl.': C, 'reading.': R}),   # (DE) a deadpan, over-specific denial
    ("The alarm clock gives evidence. It goes off easily.", "[calm, matter-of-fact]", 3.4, {'evidence.': Y, 'easily.': R}),   # (DE) a suggestive line over an innocent picture (the clock shuffling into the witness box)
    ("You are found guilty of sleeping, and sentenced to nine more minutes.", "[smooth, pleasant, a verdict]", 0.95, {'sleeping,': P, 'nine': Y, 'more': Y, 'minutes.': Y}),
    ("You wake up on Wednesday.", "[calm, pleasant]", 0.5, {'Wednesday.': C}),
    ("Tuesday was lovely.", "[warm, pleasant, a little wistful]", 0.0, {'Tuesday': C, 'lovely.': Y}),
]
lines = []
for text, tag, pause, hl in L:
    caps = []
    for w in text.split():
        caps.append([w, [[w, hl[w]]]] if w in hl else [w])
    lines.append({"text": text, "tag": tag, "pause": pause, "captions": caps})
lines[2]["speak"] = "Snooze one: nine more minutes, taken from your Tuesday."
ep = {
    "id": "ep764", "number": 764, "title": "The Terms and Conditions of Snooze",
    "output": "SNOOZE764_TermsOfSnooze.mp4", "tts": "openrouter",
    "youtube_title": "The terms and conditions of snooze",
    "tiktok_caption": "Nobody reads the snooze contract. How many times did you press snooze this morning?",
    "hashtags": "#Shorts #Relatable #Comedy #Animation",
    "thumbnail_text": "I LOST TUESDAY",
    "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-005_the_terms_and_conditions_of_snooze.md",
    "lead_in": 0.15, "tail": 1.4, "fps": 60,
    "voices": {"narrator": ref["voices"]["narrator"]},
    "highlights": {}, "lines": lines,
    "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []},
}
json.dump(ep, open('episodes/ep764_terms_of_snooze.json', 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(sum(len(t.split()) for t, *_ in L), 'words')
