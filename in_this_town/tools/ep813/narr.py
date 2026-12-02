#!/usr/bin/env python3
"""ep813 ORIG-004 "Your Castle Just Stood Up" (video-farm stories/scripts/ORIG-004_your_castle_just_stood_up.md): the
episode JSON + the voice. The narrator is the house storyteller Antoni (el:ErXwobaYiN019PkySvjV:1.1:1.12, ep201's block,
ElevenLabs through OpenRouter); the King is TikTok en_us_007 (crash-sandbox tools/tts.py tiktok(), build/ep813/king/king.mp3).
Each line is placed at its beat in the script: the pause after a line is set so the next one starts at its target time
(two passes of tools/tts.py; the takes are cached, so the second pass costs nothing).
    python tools/ep813/narr.py      (then: python tools/caption_sync.py episodes/ep813_your_castle_just_stood_up.json)
"""
import json, subprocess, sys
JSON = 'episodes/ep813_your_castle_just_stood_up.json'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (target start, caption text, spoken text or None, {caption word: colour}, voice)
L = [
 (0.2, "Your castle just stood up.", None, {"stood": Y, "up.": Y}, 'narrator'),
 (2.5, "An hour ago, a dragon burned the north tower. You're next.", None, {"dragon": R, "north": O_, "tower.": O_, "next.": R}, 'narrator'),
 (6.4, "Walls won't stop a dragon. So you give the walls legs.", None, {"legs.": Y}, 'narrator'),
 (10.4, "Mountains are already practising your face.", "Mountains are already practicing your face.", {"Mountains": CY, "your": Y, "face.": Y}, 'narrator'),
 (12.8, "The corner towers become legs, on knees of oak and iron.", None, {"legs,": Y, "knees": O_, "oak": O_, "iron.": O_}, 'narrator'),
 (16.9, "That's my bedroom!", None, {"bedroom!": PK}, 'king'),
 (18.6, "The keep becomes the chest. The drawbridge, a jaw.", None, {"chest.": Y, "drawbridge,": O_, "jaw.": R}, 'narrator'),
 (22.1, "Bards are already fighting over who rhymes your name.", None, {"Bards": CY, "fighting": R, "your": Y, "name.": Y}, 'narrator'),
 (25.3, "Battlements fold into fists. The bell tower goes on top.", None, {"fists.": R, "bell": Y, "tower": Y}, 'narrator'),
 (28.9, "Then the sky goes dark.", None, {"dark.": R}, 'narrator'),
 (31.7, "You ring the bell. The windows open like eyes.", None, {"bell.": Y, "open": Y, "eyes.": Y}, 'narrator'),
 (35.0, "Gravity just stepped aside for you.", None, {"Gravity": CY, "you.": Y}, 'narrator'),
 (37.7, "It breathes fire. Your castle swallows it whole.", None, {"fire.": R, "swallows": O_, "whole.": O_}, 'narrator'),
 (40.6, "Then punches back.", None, {"punches": R, "back.": R}, 'narrator'),
 (43.0, "The sun will rise late tomorrow, out of respect.", None, {"sun": Y, "late": O_, "respect.": Y}, 'narrator'),
 (46.3, "One headbutt.", None, {"headbutt.": R}, 'narrator'),
 (49.0, "Your castle sits back down. Historians are ordering bigger books.", None, {"Historians": CY, "bigger": Y, "books.": Y}, 'narrator'),
 (52.5, "The dragon stayed. It wants your autograph.", None, {"stayed.": R, "autograph.": Y}, 'narrator'),
]
NAR = {"openrouter": {"model": "elevenlabs/eleven-v3-conversational", "voice": "ErXwobaYiN019PkySvjV", "pitch": 1.1, "tempo": 1.12,
                      "max_tempo": 1.15, "pace": [2.5, 2.95], "min_tempo": 1.04},
       "kokoro": "am_michael", "speed": 1.0, "note": "Antoni (American), In This Town preset el:ErXwobaYiN019PkySvjV:1.1:1.12 - the house storyteller"}
KING = {"note": "TikTok en_us_007 (male), crash-sandbox tools/tts.py tiktok() -> build/ep813/king/king.mp3", "kokoro": "am_adam"}


def build(pauses):
    lines = []
    for i, (t0, text, speak, hl, voice) in enumerate(L):
        ln = {"text": text, "voice": voice, "pause": pauses[i],
              "captions": [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]}
        if speak: ln["speak"] = speak.replace('...', ' ')
        if voice == 'narrator': ln["tag"] = "[calm, warm, epic storyteller]"
        else: ln["audio"] = "build/ep813/king/king.mp3"
        lines.append(ln)
    ep = {"id": "ep813", "number": 813, "title": "Your Castle Just Stood Up", "output": "ORIG813_YourCastleJustStoodUp.mp4", "tts": "openrouter",
          "youtube_title": "Your castle just stood up", "tiktok_caption": "Which part of your house would you make the fist?",
          "hashtags": "#Shorts #Animation #Fantasy #Dragon", "thumbnail_text": "MY CASTLE STOOD UP",
          "description_question": "Which part of your house would you make the fist?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/ORIG-004_your_castle_just_stood_up.md",
          "reference": "original script (video-farm ORIG-004, 2026-12-01)",
          "lead_in": L[0][0], "tail": 2.4, "fps": 60, "voices": {"narrator": NAR, "king": KING}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)


pauses = [0.3] * len(L)
for p in range(1):
    build(pauses)
    subprocess.run([sys.executable, 'tools/tts.py', JSON], check=True)
    tl = json.load(open('build/ep813/timeline.json'))
    st = L[0][0]
    for i in range(len(L) - 1):   # from the line lengths (stable across passes), not the last pass's positions
        d = tl['lines'][i]['end'] - tl['lines'][i]['start']
        pauses[i] = round(max(0.15, L[i + 1][0] - st - d), 3); st += d + pauses[i]
build(pauses)
subprocess.run([sys.executable, 'tools/tts.py', JSON], check=True)
tl = json.load(open('build/ep813/timeline.json'))
for (t0, text, *_), l in zip(L, tl['lines']): print(f"{t0:5.1f} -> {l['start']:6.2f}-{l['end']:6.2f}  {text}")
print('duration', tl['duration'])
