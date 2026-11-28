#!/usr/bin/env python3
"""ep762 (UNH-003 "In the Event of a Pop Quiz"): writes episodes/ep762_in_the_event_of_a_pop_quiz.json from the script's lines.
Word-by-word captions, 1-2 highlighted words a line; pauses place each line near the script's time (tools/ep762/place.py
refines them from the generated clips).   python tools/ep762/mkjson.py"""
import json, os, re
P = 'episodes/ep762_in_the_event_of_a_pop_quiz.json'
nar = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))['voices']['narrator']
# (text, speak or None, tag, highlights {word: colour}, script start time)
L = [
 ("In the event of a pop quiz, oxygen masks drop.", "In the event of a pop quiz... oxygen masks drop.", "[slowly, calm, practised cabin announcement]", {"pop": "yellow", "quiz,": "yellow", "masks": "cyan"}, 0.0),
 ("Secure your own mask before helping the substitute.", None, "[calm, practised announcement]", {"substitute.": "green"}, 3.9),
 ("The substitute is an alligator. He'll need a minute.", "The substitute is an alligator... He'll need a minute.", "[slowly, calm, matter-of-fact]", {"alligator.": "yellow"}, 6.9),
 ("Please note the exits: front, back, and the horse.", None, "[calm, practised announcement]", {"horse.": "yellow"}, 10.2),
 ("Your cushion is also a flotation device, a hat, and a vote.", None, "[calm, practised announcement]", {"hat,": "cyan", "vote.": "cyan"}, 13.5),
 ("If your driver is a dodo in a pilot's hat,", "If your driver... is a dodo, in a pilot's hat,", "[slowly, calm, matter-of-fact]", {"dodo": "yellow"}, 17.8),
 ("this bus will now take off.", "this bus... will now take off.", "[slowly, calm, matter-of-fact]", {"take": "orange", "off.": "orange"}, 21.3),
 ("Keep your homework in the upright position.", "Keep your homework, in the upright position.", "[slowly, calm, practised cabin announcement]", {"upright": "cyan"}, 25.9),
 ("We are experiencing light turbulence, also called fractions.", None, "[calm, brisk cabin announcement]", {"turbulence,": "purple", "fractions.": "red"}, 28.7),
 ("Please do not look out of the window.", "Please... do not look, out of the window.", "[slowly, calm, practised cabin announcement]", {"window.": "cyan"}, 31.7),
 ("If you looked, you are now the driver.", "If you looked... you are now the driver.", "[slowly, calm, matter-of-fact]", {"driver.": "green"}, 35.3),
 ("Fly it the way a dodo would: badly.", None, "[calm, matter-of-fact]", {"badly.": "red"}, 38.3),
 ("Begin your descent toward the cafeteria.", None, "[calm, practised announcement]", {"cafeteria.": "orange"}, 41.1),
 ("Please remain seated until the school comes to a complete stop.", "Please remain seated, until the school comes to a complete stop.", "[slowly, calm, practised cabin announcement]", {"complete": "cyan", "stop.": "cyan"}, 47.5),
 ("Take all your belongings with you, including the horse.", "Take all your belongings with you... including the horse.", "[slowly, calm, practised cabin announcement]", {"horse.": "yellow"}, 51.7),
 ("Thank you for riding the 7:40.", "Thank you, for riding the seven forty.", "[slowly, warm, tired cabin announcement]", {"7:40.": "cyan"}, 54.9),
 ("First period is a pop quiz.", "First period... is a pop quiz.", "[slowly, calm, matter-of-fact]", {"pop": "yellow", "quiz.": "yellow"}, 57.4),
]
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
lines = []
for i, (text, speak, tag, hl, at) in enumerate(L):
    caps = [[w, [[w.upper() if False else w, hl[w]]]] if w in hl else [w] for w in text.split()]
    ln = {"text": text, "tag": tag, "pause": 0.3, "at": at, "captions": caps}
    if speak: ln["speak"] = speak
    if old and i < len(old['lines']): ln['pause'] = old['lines'][i].get('pause', 0.3)
    lines.append(ln)
ep = {"id": "ep762", "number": 762, "title": "In the Event of a Pop Quiz", "output": "POPQUIZ762_InTheEventOfAPopQuiz.mp4", "tts": "openrouter",
      "youtube_title": "In the event of a pop quiz, oxygen masks drop", "tiktok_caption": "My school bus has a safety briefing",
      "hashtags": "#Shorts #Relatable #Comedy #Animation", "thumbnail_text": "THE DRIVER IS A DODO",
      "description_question": "What would you use your seat cushion for?",
      "reference": "original script UNH-003 (video-farm stories/scripts), RelatableDZack style (assets/youtube/WougJ0JXP4U, PWtIXobUd9E)",
      "lead_in": 0.15, "tail": 0.75, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
json.dump(ep, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', P, len(lines), 'lines', sum(len(l['text'].split()) for l in lines), 'words')
