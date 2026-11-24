#!/usr/bin/env python3
"""GHOST-02 The Crying Woman (ep602): writes episodes/specs/ep602.json (lines, voices, 1-2 word captions). Keeps an existing sound block."""
import json, os
P = 'episodes/specs/ep602.json'
old = json.load(open(P, encoding='utf8')) if os.path.exists(P) else {}
SOF = '[a frightened little girl, tearful, pleading]'
# (text, voice, tag, pause, captions as 'A B|C|D E', highlights {word: colour}, extra)
L = [
 ("Mateo... please come help me.", 'sofia', SOF, 0.45, "MATEO...|PLEASE|COME HELP|ME.", {"MATEO...": "cyan"}, {"fx": "river"}),
 ("She sounded exactly like my little sister.", None, '[low, uneasy, restrained]', 0.4, "SHE SOUNDED|EXACTLY|LIKE MY|LITTLE SISTER.", {"EXACTLY": "yellow"}, {}),
 ("Never follow crying near the river, mijo.", 'grandma', '[gentle but serious, a quiet warning]', 0.3, "NEVER FOLLOW|CRYING|NEAR THE|RIVER, MIJO.", {"CRYING": "red"}, {}),
 ("Grandma always warned us about the woman.", None, '[low, restrained]', 0.35, "GRANDMA|ALWAYS WARNED|US ABOUT|THE WOMAN.", {"THE WOMAN.": "red"}, {}),
 ("Mateo... I'm scared.", 'sofia', SOF, 0.9, "MATEO...|I'M SCARED.", {"I'M SCARED.": "cyan"}, {"fx": "outside"}),
 ("I didn't even check her bedroom.", None, '[low, regretful]', 0.7, "I DIDN'T|EVEN CHECK|HER BEDROOM.", {"BEDROOM.": "yellow"}, {}),
 ("Someone was standing beyond the riverbank.", None, '[slowly, low, uneasy]', 0.8, "SOMEONE|WAS STANDING|BEYOND THE|RIVERBANK.", {"SOMEONE": "red"}, {}),
 ("Come closer. I can't get out.", 'sofia', SOF, 1.7, "COME|CLOSER.|I CAN'T|GET OUT.", {"CLOSER.": "cyan"}, {"fx": "mimicriver"}),
 ("Where are you? Grandma's looking everywhere.", 'sofia', '[a little girl on the phone, worried, whispering fast]', 0.35, "WHERE|ARE YOU?|GRANDMA'S|LOOKING|EVERYWHERE.", {"WHERE": "yellow"}, {"fx": "phone"}),
 ("My sister had never left the house.", None, '[slowly, low, chilling]', 2.7, "MY SISTER|HAD NEVER|LEFT|THE HOUSE.", {"NEVER": "red"}, {}),
 ("I think she followed me home.", 'mateo', '[out of breath, scared, whispering]', 0.3, "I THINK|SHE FOLLOWED|ME HOME.", {"FOLLOWED": "red"}, {}),
 ("Your sister is sleeping in my room.", 'grandma', '[quiet, very serious, slowly]', 2.0, "YOUR SISTER|IS SLEEPING|IN MY ROOM.", {"MY ROOM.": "yellow"}, {}),
 ("Mateo... I'm scared.", 'sofia', SOF, 0.0, "MATEO...|I'M SCARED.", {"I'M SCARED.": "red"}, {"fx": "door"}),
]
lines = []
for text, voice, tag, pause, caps, hl, extra in L:
    ch = []
    for c in caps.split('|'):
        h = [[k, v] for k, v in hl.items() if k in c]
        ch.append([c, h] if h else [c])
    d = {"text": text, "tag": tag, "pause": pause, "captions": ch}
    if voice: d["voice"] = voice
    d.update(extra); lines.append(d)
# the imitation: every Sofia line by the ghost is the same voice as the real girl; the last line is the very take of line 4
spec = {
 "number": 602, "title": "The Crying Woman", "output": "GHOST02_TheCryingWoman.mp4",
 "youtube_title": "Never Follow the Crying Woman",
 "tiktok_caption": "She sounded exactly like my little sister. Would you investigate if you heard someone you loved crying?",
 "hashtags": "#Shorts #Horror #GhostStory #LaLlorona #Folklore #Animation #ScaryStories",
 "thumbnail_text": "SHE KNEW MY SISTER'S VOICE",
 "thumbnail_rec": "A white-dressed woman standing on a moonlit river, her long dark hair over her face, a boy with a flashlight on the bank.",
 "tail": old.get("tail", 0.6), "fps": 60,
 "narrator": {"pace": [2.5, 2.95], "min_tempo": 1.04},
 "cast": {
  "sofia": {"voice": "jessica", "pitch": 1.3, "tempo": 1.0, "max_tempo": 1.1, "min_tempo": 0.9, "pace": [1.6, 3.4]},
  "mateo": {"voice": "liam", "pitch": 1.04, "tempo": 1.0, "max_tempo": 1.12, "min_tempo": 0.94, "pace": [2.2, 3.4]},
  "llorona": {"voice": "laura", "pitch": 0.92, "tempo": 0.95},
  "grandma": {"voice": "matilda", "pitch": 0.9, "tempo": 0.94, "max_tempo": 1.05, "min_tempo": 0.88, "pace": [1.9, 3.0]}},
 "highlights": {}, "lines": lines,
 "samples": old.get("samples", {"sob": {"text": "Hhh... hhh... mm... hhh...", "voice": "llorona", "tag": "[crying softly, quiet sobbing, far away]"}}),
 "sound": old.get("sound", {"key": 50, "music_gain": 0.0, "music": [], "cues": []}),
}
json.dump(spec, open(P, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); print('wrote', P, len(lines), 'lines')
