#!/usr/bin/env python3
"""ep816 LITE-001 "Nine Ships Have Died on This Rock" (video-farm stories/scripts/LITE-001_nine_ships_have_died_on_this_rock.md):
writes episodes/ep816_nine_ships.json (the house narrator Antoni, el:ErXwobaYiN019PkySvjV:1.1:1.12, through tools/mkep.py's
NARRATOR block), one line a sentence group, word captions with highlight colours. "..." never reaches the TTS.
    python tools/ep816/ep.py && python tools/tts.py episodes/ep816_nine_ships.json && python tools/caption_sync.py episodes/ep816_nine_ships.json"""
import json, sys
sys.path.insert(0, 'tools')
from mkep import NARRATOR
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
CALM = '[calm, warm, deadpan storyteller]'
WARM = '[warm, sincere, proud]'
# (caption text, spoken text or None, highlights, tag or None, pause after)
L = [
 ("Nine ships have died on this rock.", None, {"Nine": R, "ships": R}, None, 0.35),
 ("Something under the water keeps count.", None, {"keeps": R, "count.": R}, None, 0.55),
 ("So you build a light.", None, {"light.": Y}, None, 0.25),
 ("Lovely technique, by the way.", None, {"technique,": CY}, WARM, 0.5),
 ("The supply boat brings granite every Sunday.", None, {"granite": Y, "Sunday.": Y}, None, 0.3),
 ("Forty courses. Then the lantern room.", None, {"Forty": Y, "courses.": Y, "lantern": O_, "room.": O_}, None, 0.4),
 ("Then the lens: hundreds of glass prisms, floating on mercury.", "Then the lens. Hundreds of glass prisms, floating on mercury.", {"hundreds": CY, "mercury.": CY}, None, 0.35),
 ("Beautiful work, honestly.", None, {"honestly.": CY}, WARM, 0.5),
 ("It throws your light twenty miles.", None, {"twenty": Y, "miles.": Y}, None, 0.4),
 ("The thing in the dark stays at the edge of the beam.", None, {"edge": R, "beam.": Y}, None, 0.6),
 ("But ships still wreck.", None, {"wreck.": R}, None, 0.45),
 ("Always in the light. Never in the dark.", None, {"Always": Y, "light.": Y, "Never": R, "dark.": R}, None, 0.45),
 ("You're braver than anyone I've ever watched.", None, {"braver": CY, "watched.": R}, WARM, 0.5),
 ("So you build a fortress. Sea walls. Gates.", None, {"fortress.": Y, "Gates.": Y}, None, 0.4),
 ("The tide goes out. And in. Twice a minute.", None, {"out.": CY, "in.": CY, "Twice": R}, None, 0.3),
 ("Like breathing. The stone is warm.", None, {"breathing.": R, "warm.": O_}, None, 0.4),
 ("Best keeper I've ever had.", None, {"Best": CY, "had.": R}, WARM, 0.75),
 ("The thing in the water was never hunting.", None, {"never": R, "hunting.": R}, None, 0.3),
 ("It was chasing ships away. From me.", None, {"away.": Y, "me.": R}, None, 3.3),
 ("Eleven keepers. You built my light the brightest.", None, {"Eleven": R, "keepers.": R, "brightest.": Y}, None, 0.4),
 ("You're my favourite.", "You're my favorite.", {"favourite.": PK}, WARM, 1.0),
 ("Ten.", None, {"Ten.": R}, '[quiet, pleased]', 0.0),
]
nar = json.loads(json.dumps(NARRATOR))
lines = []
for text, speak, hl, tag, pause in L:
    pause = 2.7 if pause > 3 else 0.85 if text.startswith("You're my") else max(0.2, round(pause - 0.15, 2))   # v2: 62.9 s -> under 60
    say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
    caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
    lines.append({"text": text, "speak": say, "tag": tag or CALM, "pause": pause, "captions": caps})
ep = {"id": "ep816", "number": 816, "title": "Nine Ships Have Died on This Rock", "output": "LITE816_NineShips.mp4", "tts": "openrouter",
      "youtube_title": "Nine ships have died on this rock", "tiktok_caption": "Was the thing in the water the monster, or the only one trying to help?",
      "hashtags": "#Shorts #Animation #Horror #Lighthouse", "thumbnail_text": "NINE SHIPS HAVE DIED HERE",
      "description_question": "Was the thing in the water the monster, or the only one trying to help?",
      "script": "D:/Claude/crash-sandbox/stories/scripts/LITE-001_nine_ships_have_died_on_this_rock.md",
      "reference": "original script (video-farm LITE-001), 2026-12-01", "lead_in": 0.15, "tail": 1.1, "fps": 60,
      "voices": {"narrator": nar}, "highlights": {}, "lines": lines, "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
json.dump(ep, open('episodes/ep816_nine_ships.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote episodes/ep816_nine_ships.json', sum(len(l['text'].split()) for l in lines), 'words')
