#!/usr/bin/env python3
"""ep766 (UNH-007 "Your Crush Looks Up in Ten Seconds"): writes episodes/ep766_your_crush_looks_up.json from the script's
lines. Word-by-word captions, 1-2 highlighted words a line; pauses land each line near the script's time (place.py refines
them from the generated clips).   python tools/ep766/mkjson.py"""
import json, os
P = 'episodes/ep766_your_crush_looks_up.json'
nar = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))['voices']['narrator']
C = "[calm, brisk, quietly urgent, like a coach on the touchline]"
S = "[calm, brisk, matter-of-fact]"
# (text, speak or None, tag, highlights {word: colour}, script start time)
L = [
 ("Your crush looks up in ten seconds.", None, S, {"ten": "yellow", "seconds.": "yellow"}, 0.0),
 ("Most people look away, or at a napkin. This is a mistake.", None, C, {"mistake.": "red"}, 2.6),
 ("Luckily, a crush makes time slow right down.", None, S, {"down.": "cyan"}, 6.8),
 ("First, lean on something firm.", None, S, {"firm.": "orange"}, 9.6),
 ("Not the umbrella.", None, C, {"umbrella.": "yellow"}, 12.6),
 ("Next, you will feel butterflies.", None, C, {"butterflies.": "pink"}, 13.8),
 ("Don't open your mouth. Too late. That's forty thousand.", None, C, {"forty": "cyan", "thousand.": "cyan"}, 15.8),
 ("Most people would hide them. Instead, give them a job.", None, C, {"job.": "green"}, 19.0),
 ("Butterflies will spell what you're too shy to say.", None, C, {"say.": "pink"}, 22.6),
 ("They will not stop there. Butterflies overshare.", None, C, {"overshare.": "red"}, 25.8),
 ("Six seconds.", None, S, {"Six": "yellow", "seconds.": "yellow"}, 28.4),
 ("Remember, she is out of your league.", None, C, {"league.": "green"}, 29.4),
 ("So sign a transfer. You move up one place.", None, C, {"transfer.": "cyan", "one": "yellow"}, 32.2),
 ("The whole sky says marry me. Hide it.", None, C, {"marry": "pink", "me.": "pink"}, 35.4),
 ("Ride your feelings upward and block the words with yourself.", None, C, {"yourself.": "orange"}, 38.4),
 ("Three seconds.", None, S, {"Three": "yellow", "seconds.": "yellow"}, 42.0),
 ("She's warming up to you.", None, S, {"warming": "orange", "up": "orange"}, 47.4),
 ("Zero.", None, S, {"Zero.": "yellow"}, 49.4),
 ("She looks up. She waves.", None, S, {"waves.": "pink"}, 50.4),
 ("Wave back. Not with both hands.", None, C, {"both": "red"}, 52.8),
 ("She liked the umbrella part.", None, S, {"umbrella": "yellow"}, 57.6),
]
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else None
lines = []
for i, (text, speak, tag, hl, at) in enumerate(L):
    caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
    ln = {"text": text, "tag": tag, "pause": 0.3, "at": at, "captions": caps}
    if speak: ln["speak"] = speak
    if old and i < len(old['lines']): ln['pause'] = old['lines'][i].get('pause', 0.3)
    lines.append(ln)
ep = {"id": "ep766", "number": 766, "title": "Your Crush Looks Up in Ten Seconds", "output": "CRUSH766_YourCrushLooksUpInTenSeconds.mp4", "tts": "openrouter",
      "youtube_title": "Your crush looks up in ten seconds", "tiktok_caption": "Never let your butterflies talk",
      "hashtags": "#Shorts #Relatable #Comedy #Animation", "thumbnail_text": "40,000 BUTTERFLIES",
      "description_question": "What is the most embarrassing thing you've done in the ten seconds before someone looked up?",
      "reference": "original script UNH-007 (video-farm stories/scripts), RelatableDZack style (assets/youtube/WougJ0JXP4U, PWtIXobUd9E)",
      "lead_in": 0.15, "tail": 0.6, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
      "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
json.dump(ep, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', P, len(lines), 'lines', sum(len(l['text'].split()) for l in lines), 'words')
