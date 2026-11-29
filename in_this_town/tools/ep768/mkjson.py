#!/usr/bin/env python3
"""ep768 (UNH-009 "Your Crush Doesn't Know You're His Hedge"): writes episodes/ep768_your_crush_hedge.json from the
script's lines. Word-by-word captions, 1-2 highlighted words a line; each line carries its script start time ("at") and
place.py fits the pauses to them from the generated clips (the silent beats: the stare, the eviction, the reveal).
    python tools/ep768/mkjson.py && python tools/tts.py episodes/ep768_your_crush_hedge.json
    python tools/ep768/place.py && python tools/tts.py episodes/ep768_your_crush_hedge.json && python tools/caption_sync.py episodes/ep768_your_crush_hedge.json
"""
import json, os
P = 'episodes/ep768_your_crush_hedge.json'
nar = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))['voices']['narrator']
C = "[warm, smooth, encouraging, like a proud life coach]"
D = "[calm, deadpan, matter-of-fact]"
G, R, Y, CY, PK, O, PU = 'green', 'red', 'yellow', 'cyan', 'pink', 'orange', 'purple'
# (text, speak or None, tag, highlights {word: colour}, script start time)
L = [
 ("Your crush doesn't know you're his hedge.", None, D, {"hedge.": G}, 0.0),
 ("Most people would just say hello. This is a mistake.", None, C, {"mistake.": R}, 2.6),
 ("Hello is for people with no imagination, or budget.", None, C, {"budget.": CY}, 6.2),
 ("Step one: rent the hedge outside his house.", None, C, {"hedge": G}, 8.8),
 ("Hedges are cheap. About nine apples a week.", None, D, {"nine": Y, "apples": Y}, 11.8),
 ("He waters you every morning, at seven.", None, C, {"seven.": CY}, 14.8),
 ("He's very good with his hands.", "He's very good... with his hands.", C, {"hands.": O}, 17.4),                       # (DE) a suggestive-sounding line over topiary
 ("This isn't stalking. It's gardening with feelings.", None, D, {"feelings.": PK}, 19.6),  # (DE) a deadpan, over-specific denial
 ("Step two: hire a seagull as a private eye.", None, C, {"seagull": Y}, 22.4),
 ("He photographs everything. Mostly bread.", None, D, {"bread.": Y}, 25.8),
 ("Step three: write his horoscope.", None, C, {"horoscope.": PU}, 28.8),
 ("Leo. Today you will notice a hedge. Say hi.", None, "[calm, mystical, a horoscope read aloud]", {"hedge.": G}, 30.8),
 ("Unfortunately, hedges have a union. Nine hundred members.", None, D, {"union.": G}, 35.4),
 ("They do not like being used. Or lived in.", None, D, {"used.": R}, 38.4),
 ("You are evicted. No refund. Nine apples, gone.", None, D, {"evicted.": R}, 46.0),
 ("He's been that lamp post since March.", None, D, {"March.": Y}, 50.4),
 ("The seagull works for him too. Same rates.", None, D, {"too.": CY}, 53.0),
 ("He sends you both the same bill.", "He sends you both... the same bill.", C, {"both": PK}, 56.0),
]
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
lines = []
for i, (text, speak, tag, hl, at) in enumerate(L):
    caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
    ln = {"text": text, "tag": tag, "pause": 0.3, "at": at, "captions": caps}
    if speak: ln["speak"] = speak
    if old and i < len(old['lines']) and old['lines'][i]['text'] == text: ln['pause'] = old['lines'][i].get('pause', 0.3)
    lines.append(ln)
ep = {"id": "ep768", "number": 768, "title": "Your Crush Doesn't Know You're His Hedge", "output": "HEDGE768_YourCrushDoesntKnowYoureHisHedge.mp4", "tts": "openrouter",
      "youtube_title": "Your crush doesn't know you're his hedge", "tiktok_caption": "Who is worse: the hedge or the lamp post?",
      "hashtags": "#Shorts #Relatable #Comedy #Animation", "thumbnail_text": "I RENTED A HEDGE",
      "description_question": "Who is worse: the hedge or the lamp post?",
      "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-009_your_crush_doesnt_know_youre_his_hedge.md",
      "reference": "original script UNH-009 (video-farm stories/scripts), RelatableDZack style (assets/youtube/WougJ0JXP4U, PWtIXobUd9E)",
      "lead_in": 0.15, "tail": 0.9, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
json.dump(ep, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', P, len(lines), 'lines', sum(len(l['text'].split()) for l in lines), 'words')
