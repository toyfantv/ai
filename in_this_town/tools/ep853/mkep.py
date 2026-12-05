#!/usr/bin/env python3
"""ep853 "You Asked an AI to Make You Go Viral" (video-farm stories/scripts/COM-001_you_asked_an_ai_to_make_you_go_viral.md):
the episode JSON (lines, voices). From the words of YouTube JVskIm_HykQ (Soggywaffle); its own music plays the ending.
    python tools/ep853/mkep.py && python tools/tts.py episodes/ep853_you_asked_an_ai_to_make_you_go_viral.json
    python tools/caption_sync.py episodes/ep853_you_asked_an_ai_to_make_you_go_viral.json && python tools/ep853/caps.py
"""
import json
JSON = 'episodes/ep853_you_asked_an_ai_to_make_you_go_viral.json'
EL = lambda v, p=1.0, t=1.0, **k: {"openrouter": {"model": "elevenlabs/eleven-v4", "voice": v, "pitch": p, "tempo": t, **k}}
V = {
 "narrator": {**EL("ErXwobaYiN019PkySvjV", 1.1, 1.12, max_tempo=1.15, pace=[2.8, 3.0]), "note": "Antoni, the In This Town storyteller (el:ErXwobaYiN019PkySvjV:1.1:1.12)"},
 "you": {**EL("bVMeCyTHy58xNoL34h3p", 1.04, 1.06), "note": "Jeremy: young man, excited (the kid)"},
 "ai_squeak": {**EL("bVMeCyTHy58xNoL34h3p", 1.45, 1.05), "note": "the AI's first-trial voice: Jeremy pitched up (the 'voice was off' gag)"},
 "ai_deep": {**EL("pNInz6obpgDQGcFmaJgB", 0.97, 1.08), "note": "Adam: the deep voice the source names ('Adam, Dominant and Firm' on Eleven v4)"},
}
N = '[warm, playful storyteller, lively]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
L = [  # (voice, text, tag, pause, highlights)
 ("narrator", "You asked an AI to make you go viral.", N, 0.25, {"AI": CY, "viral.": Y}),
 ("narrator", "You told it to study every Roblox story channel with two million subscribers, and then you let it cook.", N, 0.2, {"Roblox": R, "two": Y, "million": Y, "cook.": O_}),
 ("narrator", "Twenty-seven seconds later, it served the first video.", N, 0.25, {"Twenty-seven": Y, "seconds": Y, "first": G}),
 ("ai_squeak", "In this town, a little rain cloud follows everyone around.", "[cheerful, high-pitched]", 0.3, {"rain": CY, "cloud": CY}),
 ("you", "Camera's good. Captions are good. But that voice is off.", "[unimpressed, deadpan]", 0.25, {"good.": G, "voice": R, "off.": R}),
 ("narrator", "So you gave it a deeper voice.", N, 0.25, {"deeper": PK, "voice.": PK}),
 ("ai_deep", "In this town, everybody falls asleep at nine o'clock.", "[deep, dominant, firm, dramatic storyteller]", 0.3, {"asleep": CY, "nine": Y}),
 ("narrator", "It named your channel Rulesville. Garbage. You kept Brickle.", N, 0.25, {"Rulesville.": R, "Garbage.": R, "Brickle.": Y}),
 ("narrator", "The rule: one upload every two and a half hours, so YouTube doesn't get suspicious.", N, 0.2, {"every": Y, "two": Y, "half": Y, "suspicious.": R}),
 ("narrator", "Three thirty: five hundred views. Eight thirty: six thousand.", N, 0.25, {"five": G, "hundred": G, "six": G, "thousand.": G}),
 ("you", "Eleven P.M. Everyone's asleep. Nine K views.", "[whispering, excited]", 0.25, {"asleep.": CY, "Nine": G, "K": G}),
 ("narrator", "One thirty: twelve thousand. You set an alarm for four.", N, 0.2, {"twelve": G, "thousand.": G, "alarm": O_, "four.": O_}),
 ("narrator", "You woke up at ten.", N, 0.25, {"ten.": R}),
 ("you", "Twenty-five thousand views? This is actually insane!", "[shocked, ecstatic, shouting]", 0.3, {"Twenty-five": G, "thousand": G, "insane!": Y}),
 ("narrator", "Then the new one loaded.", N, 0.35, {"new": Y}),
 ("you", "Four views?", "[stunned, disbelieving]", 0.4, {"Four": R}),
 ("narrator", "Shadow banned.", "[deadpan, dry]", 0.6, {"Shadow": PK, "banned.": R}),
 ("narrator", "But this isn't a failure. Twenty-five thousand views, in one day, on a brand new channel.", "[warm, hopeful, uplifting storyteller]", 0.3, {"failure.": R, "Twenty-five": G, "thousand": G, "one": Y, "day,": Y, "new": CY}),
 ("narrator", "And you're still uploading.", "[warm, hopeful, uplifting storyteller]", 0.0, {"still": Y, "uploading.": Y}),
]
lines = []
for v, text, tag, pause, hl in L:
    caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
    lines.append({"voice": v, "text": text, "speak": text.replace('...', ' '), "tag": tag, "pause": pause, "captions": caps})
ep = {"id": "ep853", "number": 853, "title": "You Asked an AI to Make You Go Viral", "output": "VIRAL853_YouAskedAnAI.mp4", "tts": "openrouter",
      "youtube_title": "I asked an AI to make me go viral", "tiktok_caption": "25,000 views in one day... then 4", "hashtags": "#Shorts #Roblox #Animation #Story",
      "thumbnail_text": "4 VIEWS?!", "description_question": "Would you keep uploading?",
      "script": "D:/Claude/crash-sandbox/stories/scripts/COM-001_you_asked_an_ai_to_make_you_go_viral.md",
      "reference": "YouTube JVskIm_HykQ (Soggywaffle, 'I Asked AI to Make Viral Roblox Stories'): its words are the plot, its music the ending",
      "lead_in": 0.1, "tail": 12.0, "fps": 60, "voices": V, "highlights": {}, "lines": lines}
json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', JSON, len(lines), 'lines', sum(len(x['text'].split()) for x in lines), 'words')
