#!/usr/bin/env python3
"""ep812 ORIG-003 "Your Planet Is Losing Air" (video-farm stories/scripts/ORIG-003_your_planet_is_losing_air.md): the voices.

Narrator: the house storyteller Antoni (ElevenLabs ErXwobaYiN019PkySvjV) on eleven-v3-conversational through OpenRouter (the In This Town preset), pitch 1.1 and
tempo 1.12 (el:ErXwobaYiN019PkySvjV:1.1:1.12), a slow line may go to 1.15. Bolt (a small male robot): TikTok TTS en_us_c3po
(free, crash-sandbox tools/tts.py routes). Up to three takes a narrator line; each is transcribed and an off-script take is
skipped. "..." never reaches a voice. Writes episodes/ep812_your_planet_is_losing_air.json.
    python tools/ep812/narr.py
    python tools/tts.py episodes/ep812_your_planet_is_losing_air.json && python tools/caption_sync.py episodes/ep812_your_planet_is_losing_air.json
"""
import json, os, re, subprocess, sys, urllib.request, pathlib
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
JSON = 'episodes/ep812_your_planet_is_losing_air.json'
NAR = {"openrouter": {"model": "elevenlabs/eleven-v3-conversational", "voice": "ErXwobaYiN019PkySvjV", "pitch": 1.1, "tempo": 1.12},
       "note": "Antoni (the house storyteller), el:ErXwobaYiN019PkySvjV:1.1:1.12 on eleven-v3-conversational via OpenRouter (the In This Town preset); tools/ep812/narr.py"}
BOLT_VOICE = 'en_us_c3po'
TAG = '[warm storyteller, wry, unhurried]'
PROUD = '[warm, proud, sincere]'
CD = '[tense, slow, quiet]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (who, caption text, highlights, tag, pause after, scene)
L = [
 ('n', "Your planet is losing air.", {"planet": CY, "air.": Y}, None, 0.25, 'hook'),
 ('n', "By Friday, it's a beach ball.", {"Friday,": O_, "beach": PK, "ball.": PK}, None, 0.3, 'curve'),
 ('n', "So you unroll a blueprint, calm as a lake. Lucky us.", {"blueprint,": CY, "Lucky": Y}, PROUD, 0.25, 'yard'),
 ('b', "I have a patch kit.", {"patch": G, "kit.": G}, None, 0.2, 'patch'),
 ('n', "Too small. You think bigger.", {"small.": R, "bigger.": O_}, None, 0.25, 'flick'),
 ('n', "Day one, the launch pad. Day two, the tower.", {"one,": Y, "pad.": CY, "two,": Y, "tower.": CY}, None, 0.25, 'timelapse'),
 ('n', "Look at that weld. Surgeons would weep.", {"weld.": O_, "Surgeons": PK}, PROUD, 0.3, 'weld'),
 ('n', "The ground keeps sinking, so you lift the first stage faster.", {"sinking,": R, "first": CY, "stage": CY}, None, 0.2, 'stage1'),
 ('n', "Nine engines, no manual. You absolute legend.", {"Nine": Y, "no": R, "manual.": R, "legend.": O_}, PROUD, 0.25, 'engines'),
 ('n', "Stage two. Then the capsule. One seat.", {"two.": CY, "capsule.": CY, "One": R}, None, 0.15, 'stack'),
 ('b', "And me?", {"me?": PK}, None, 0.15, 'andme'),
 ('n', "Two seats.", {"Two": G}, None, 0.3, 'seats'),
 ('n', "Fuel lines frost as the sky shrinks to a dome.", {"frost": CY, "dome.": R}, None, 0.35, 'fuel'),
 ('n', "Three.", {"Three.": Y}, CD, 0.45, 'cd3'),
 ('n', "Two.", {"Two.": Y}, CD, 0.45, 'cd2'),
 ('n', "One.", {"One.": R}, CD, 0.9, 'cd1'),
 ('n', "Ignition. Honestly, nobody else could've pulled that off.", {"Ignition.": O_, "nobody": Y, "else": Y}, PROUD, 1.0, 'liftoff'),
 ('n', "From orbit, you finally see the leak. The North Pole is a valve.", {"orbit,": CY, "leak.": R, "North": Y, "Pole": Y, "valve.": R}, None, 0.2, 'orbit'),
 ('b', "Told you. Patch kit.", {"Told": PK, "you.": PK}, None, 0.25, 'toldyou'),
 ('n', "You flip, dive, and plug it with the rocket. Fearless.", {"flip,": O_, "dive,": O_, "rocket.": CY, "Fearless.": Y}, PROUD, 0.6, 'dive'),
 ('n', "Full throttle pumps the whole world back up.", {"Full": R, "throttle": R, "world": G}, None, 0.5, 'inflate'),
 ('n', "You didn't escape your planet. You inflated it, you visionary.", {"escape": CY, "inflated": G, "visionary.": Y}, PROUD, 0.0, 'end'),
]


def usage():
    req = urllib.request.Request('https://openrouter.ai/api/v1/key', headers={'Authorization': f'Bearer {openrouter_key()}'})
    return float(json.load(urllib.request.urlopen(req, timeout=30))['data']['usage'])


def dec(data_or_path, af=None):
    a = ['ffmpeg', '-loglevel', 'error', '-i', '-' if isinstance(data_or_path, bytes) else data_or_path]
    if af: a += ['-af', af]
    a += ['-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']
    raw = subprocess.run(a, input=data_or_path if isinstance(data_or_path, bytes) else None, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def heard(a):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep812/_chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep812/_chk.wav', language='en', condition_on_previous_text=False)
    return ' '.join(x.text for x in segs).strip()


def norm(t):
    t = t.lower().replace('3', 'three').replace('2', 'two').replace('1', 'one').replace('could have', "could've")
    return ''.join(re.sub(r"[^a-z]", '', w) for w in t.split())


def clamp_t(t):
    return max(0.85, min(1.15, t))


def close(h, say):
    import difflib
    h = h.lower().replace('could have', "could've")
    a, b = [norm(w) for w in h.split() if norm(w)], [norm(w) for w in say.split() if norm(w)]
    if ''.join(a) == ''.join(b): return True
    sm = difflib.SequenceMatcher(None, a, b); bad = sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != 'equal')
    return len(b) >= 6 and bad <= 1 and all(len(x) <= 3 for op, i1, i2, j1, j2 in sm.get_opcodes() if op != 'equal' for x in a[i1:i2] + b[j1:j2])


def main():
    out = 'build/ep812/narr'; os.makedirs(out, exist_ok=True)
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    import importlib.util; sp = importlib.util.spec_from_file_location('cs_tts', 'D:/Claude/crash-sandbox/tools/tts.py'); CS = importlib.util.module_from_spec(sp); sp.loader.exec_module(CS)
    lines, nw, nd = [], 0, 0.0
    o = NAR['openrouter']
    for i, (who, text, hl, tag, pause, scene) in enumerate(L):
        say = text.replace('...', ' ').replace('\u2026', ' ')
        p = f'{out}/line_{i:02d}.wav'
        if '--resume' in sys.argv and os.path.exists(p):   # a line already checked: kept as it is
            a, _ = sf.read(p, dtype='float32')
            if who == 'n': nw += len(text.split()); nd += len(a) / SR
        elif who == 'b':
            mp3 = pathlib.Path(f'{out}/bolt_{i:02d}.mp3')
            if not mp3.exists(): CS.tiktok(say, BOLT_VOICE, mp3)
            a = trim(dec(str(mp3)), pad=0.02)
            h = heard(a); print(f'   bolt heard: {h}')
        else:
            tg = tag or TAG; words = len(text.split())
            for take in range(3):
                data = tts.raw(o, tg + ' ' + say, take)
                t = o['tempo']
                a = trim(OpenRouterTTS.shape(data, o['pitch'], t), pad=0.02)
                wps = words / (len(a) / SR)
                if words >= 4 and (wps < 2.8 or wps > 3.15):   # the series pace, 2.8-3.0 words a second (tempo 0.85-1.15)
                    t = clamp_t(t * 2.95 / wps); a = trim(OpenRouterTTS.shape(data, o['pitch'], t), pad=0.02)
                h = heard(a)
                if close(h, say): break
                print(f'    take {take} off-script: {h}')
            else:
                sys.exit(f'no take of line {i} says the script')
            nw += words; nd += len(a) / SR
            print(f'   take {take} tempo {t:.3f} {words / (len(a) / SR):.2f} w/s')
        if not ('--resume' in sys.argv and os.path.exists(p)): sf.write(p, a, SR)
        d = len(a) / SR
        print(f'{i:2d} [{who}] {d:5.2f}s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "voice": "narrator" if who == 'n' else "bolt", "tag": tag or (TAG if who == 'n' else ''),
                      "pause": pause, "scene": scene, "audio": p, "captions": caps})
    print(f'narrator {nw} words, {nw / nd:.2f} w/s')
    ep = {"id": "ep812", "number": 812, "title": "Your Planet Is Losing Air", "output": "ORIG812_YourPlanetIsLosingAir.mp4", "tts": "openrouter",
          "youtube_title": "Your Planet Is Losing Air", "tiktok_caption": "Would you have used the patch kit first?",
          "hashtags": "#Shorts #Animation #Comedy #Rocket", "thumbnail_text": "THE PLANET IS DEFLATING",
          "description_question": "Would you have used the patch kit first?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/ORIG-003_your_planet_is_losing_air.md",
          "reference": "original script (video-farm ORIG-003, 2026-12-01)",
          "lead_in": 0.15, "tail": 1.2, "fps": 60,
          "voices": {"narrator": NAR, "bolt": {"tiktok": BOLT_VOICE, "note": "TikTok TTS en_us_c3po (male robot), free"}},
          "highlights": {}, "lines": lines, "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')
    json.dump({"openrouter_before": u0, "openrouter_after": u1, "spent": round(u1 - u0, 4)}, open('build/ep812/narr_spend.json', 'w'))


if __name__ == '__main__':
    main()
