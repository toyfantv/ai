#!/usr/bin/env python3
"""ep848 INV-048 "The High School Hall Pass" (video-farm stories/oddtilt-originals/INV-048_high_school_hall_pass.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, from ep847's narr.py: the speed comes from the
fast-paced delivery tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never rubberband); pauses inside a line over
0.3 s cut to 0.16 s; up to three takes a line, each transcribed, an off-script take skipped. The user's script verbatim; the
[angry] line shouted. The em dash is spoken as a comma.
    python tools/ep848/narr.py
    python tools/tts.py episodes/ep848_the_high_school_hall_pass.json && python tools/caption_sync.py episodes/ep848_the_high_school_hall_pass.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1
JSON = 'episodes/ep848_the_high_school_hall_pass.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
ANGRY = '[angry, shouting, furious, yelling, fast]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
L = [
 ("High school teachers guard the bathroom pass like nuclear codes.", None, {"bathroom": Y, "pass": Y, "nuclear": R, "codes.": R}, None, 0.15),
 ("You ask to pee, and he hands you a rusty hubcap from nineteen ninety-eight.", None, {"pee,": Y, "rusty": O_, "hubcap": O_, "nineteen": CY, "ninety-eight.": CY}, None, 0.15),
 ("You forge a laminated pass instead, and the hall monitor immediately dropkicks you down the stairs, ragdolling you straight through the varsity trophy case.", None, {"laminated": CY, "pass": CY, "dropkicks": R, "stairs,": R, "ragdolling": PK, "trophy": Y, "case.": Y}, None, 0.2),
 ("Fine—if you can't go to the toilet, the toilet comes to third-period algebra!", "Fine, if you can't go to the toilet, the toilet comes to third-period algebra!", {"toilet,": CY, "toilet": CY, "third-period": Y, "algebra!": Y}, ANGRY, 0.2),
 ("You bolt a porcelain toilet onto a motorized chair wired to the city water main.", None, {"porcelain": CY, "toilet": CY, "motorized": O_, "chair": O_, "water": CY, "main.": CY}, None, 0.15),
 ("The teacher spite-flushes the handle, detonating the bowl like a frag grenade and crushing him flat under a falling ceiling A-C unit.", "The teacher spite-flushes the handle, detonating the bowl like a frag grenade and crushing him flat under a falling ceiling A C unit.", {"spite-flushes": PK, "detonating": R, "frag": R, "grenade": R, "flat": Y, "A-C": CY, "unit.": CY}, None, 0.0),
]


def usage():
    req = urllib.request.Request('https://openrouter.ai/api/v1/key', headers={'Authorization': f'Bearer {openrouter_key()}'})
    return float(json.load(urllib.request.urlopen(req, timeout=30))['data']['usage'])


def dec(data):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def squeeze(a, keep=0.16, longer=0.3, thr_db=-40):
    hop = int(0.01 * SR); n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 2) * hop] ** 2) + 1e-12) for i in range(n)])
    q = 20 * np.log10(rms) < thr_db
    nz = np.where(~q)[0]
    if len(nz) == 0: return a
    first, last = nz[0], nz[-1]
    out, pos, k = [], 0, first
    while k <= last:
        if not q[k]: k += 1; continue
        j = k
        while j <= last and q[j]: j += 1
        g0, g1 = k * hop, j * hop
        if (g1 - g0) / SR > longer:
            m = g0 + ((g1 - g0) - int(keep * SR)) // 2
            out.append(a[pos:g0 + int(0.02 * SR)]); out.append(a[m:m + int(keep * SR) - int(0.04 * SR)]); pos = g1 - int(0.02 * SR)
        k = j
    out.append(a[pos:])
    return np.concatenate(out)


def stretch(a, tempo):
    if tempo <= 1.005: return a
    tmp = 'build/ep848/_n848tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep848/_n848chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep848/_n848chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('1998', 'nineteen ninety eight').replace('hub cap', 'hubcap').replace('ac ', 'a c ').replace('a/c', 'a c').replace('3rd', 'third').replace('spite flushes','spiteflushes').replace("teacher's", 'teacher').replace(' ball ', ' bowl ').split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep848/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.1 w/s, at most x1.10 (the user's narrator for the INV series); tools/ep848/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl, tag, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        tag = tag or TAG; words = len(text.split())
        p = f'{out}/line_{i:02d}.wav'
        if os.path.exists(p) and '--fresh' not in sys.argv:   # kept from an earlier run (no second spend)
            o = sf.read(p)[0].astype(np.float32); take, tempo = -1, 1.0
        else:
          for take in range(3):
              a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
              nw = len(say.split()); tempo = 1.0 if nw < 4 else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
              o = stretch(a, tempo)
              if said_ok(o, say): break
              print(f'    take {take} off-script, next')
          else:
              sys.exit(f'no take of line {i} says the script')
          sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} take {take} x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps})
    tot = 0.05 + td + sum(x['pause'] for x in lines) + 1.2
    print(f"ep848: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep848", "number": 848, "title": "The High School Hall Pass", "output": "INV848_TheHighSchoolHallPass.mp4", "tts": "openrouter",
          "youtube_title": "The high school hall pass", "tiktok_caption": "What was your school's hall pass?",
          "hashtags": "#Shorts #Animation #Comedy #School", "thumbnail_text": "HALL PASS",
          "description_question": "What was your school's hall pass?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-048_high_school_hall_pass.md",
          "reference": "the user's five school hook shorts INV-048..052 (2026-12-03), OddTilt 'How you invented' style",
          "lead_in": 0.05, "tail": 1.2, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
