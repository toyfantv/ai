#!/usr/bin/env python3
"""ep851 INV-051 "Silent High School Finals" (video-farm stories/oddtilt-originals/INV-051_silent_high_school_finals.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, from ep845's narr.py v2: the speed comes from the
fast-paced delivery tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never rubberband); pauses inside a line over
0.3 s cut to 0.16 s; up to three takes a line, each transcribed (faster-whisper small), an off-script take skipped. The user's
script verbatim; the [angry] line shouted. The em dash is spoken as a comma; "Number Two" is spoken as words.
    python tools/ep851/narr.py
    python tools/tts.py episodes/ep851_silent_high_school_finals.json && python tools/caption_sync.py episodes/ep851_silent_high_school_finals.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1           # the v1 pace (2.78 native x 1.10): the target words a second for lines of 4+ words
JSON = 'episodes/ep851_silent_high_school_finals.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
ANGRY = '[angry, shouting, furious, yelling, fast]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("Snapping your pencil lead during high school finals is a death sentence.", None, {"Snapping": R, "pencil": Y, "lead": Y, "finals": CY, "death": R, "sentence.": R}, None, 0.15),
 ("The room is dead silent, Bubble C goes CRACK, and the teacher suplexes your desk—ragdolling your spine into the chalkboard.", "The room is dead silent, Bubble C goes CRACK, and the teacher suplexes your desk, ragdolling your spine into the chalkboard.", {"silent,": CY, "Bubble": Y, "C": Y, "CRACK,": R, "suplexes": R, "desk—ragdolling": PK, "spine": O_, "chalkboard.": G}, None, 0.2),
 ("Never trust cheap plastic lead again!", None, {"Never": R, "cheap": O_, "plastic": O_, "lead": Y, "again!": R}, ANGRY, 0.25),
 ("You drill out the pencil barrel, load a solid titanium rod, and swap the tiny clicker spring for a garage-door coil.", None, {"drill": O_, "barrel,": Y, "titanium": CY, "rod,": CY, "tiny": PK, "spring": PK, "garage-door": R, "coil.": R}, None, 0.2),
 ("You click the eraser once and shoot an armor-piercing Number Two dart into the ceiling, dropping the entire fluorescent light rig straight onto the teacher.", None, {"click": Y, "eraser": PK, "armor-piercing": R, "Number": Y, "Two": Y, "dart": Y, "ceiling,": CY, "fluorescent": CY, "light": CY, "rig": CY, "teacher.": R}, None, 0.0),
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
    tmp = 'build/ep851/_n851tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('small', device='cpu', compute_type='int8')
    sf.write('build/ep851/_n851chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep851/_n851chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('number 2', 'number two').replace('no. 2', 'number two').replace('#2', 'number two').replace('armour', 'armor').replace('garage door', 'garagedoor').replace('armor piercing', 'armorpiercing').replace('rag dolling', 'ragdolling').split()) if x]
    NUM = {'2': 'two', 'c': 'c'}
    fix = lambda t: ' '.join(NUM.get(w.strip('.,!?'), w) for w in t.split())
    got = ''.join(n(fix(' '.join(x.text for x in segs))))
    import difflib
    ok = difflib.SequenceMatcher(None, got, ''.join(n(text))).ratio() >= 0.93
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep851/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.05 w/s, at most x1.10 (the user's choice for the INV-042..052 batches); tools/ep851/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl, tag, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        tag = tag or TAG; words = len(text.split())
        for take in range(3):
            a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
            nw = len(say.split()); tempo = 1.0 if nw < 4 else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
            o = stretch(a, tempo)
            if said_ok(o, say): break
            print(f'    take {take} off-script, next')
        else:
            sys.exit(f'no take of line {i} says the script')
        p = f'{out}/line_{i:02d}.wav'; sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} take {take} x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps})
    tot = 0.1 + td + sum(x['pause'] for x in lines) + 1.2
    print(f"ep851: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep851", "number": 851, "title": "Silent High School Finals", "output": "INV851_SilentHighSchoolFinals.mp4", "tts": "openrouter",
          "youtube_title": "Never snap your pencil lead during finals", "tiktok_caption": "Who else snapped their lead mid-exam?",
          "hashtags": "#Shorts #Animation #Comedy #School", "thumbnail_text": "DON'T SNAP THE LEAD",
          "description_question": "Who else snapped their lead mid-exam?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-051_silent_high_school_finals.md",
          "reference": "school hook pack INV-051 (video-farm), OddTilt-style (2026-12-03)",
          "lead_in": 0.1, "tail": 1.2, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
