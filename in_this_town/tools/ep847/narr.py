#!/usr/bin/env python3
"""ep847 INV-047 "How You Invented the Pop-Up Toaster" (video-farm stories/oddtilt-originals/INV-047_popup_toaster.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter (the user's narrator for the INV-042..047 batch), from
ep805's narr.py: the speed comes from the fast-paced delivery tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never
rubberband); pauses inside a line over 0.3 s cut to 0.16 s; up to three takes a line, each transcribed, an off-script take skipped.
The pack's VO lines (section 6) plus "Genius!" after the nichrome and the series' "Congratulations!" ending. Captions censor
a*s (the voice says it); "..." never reaches the TTS.
    python tools/ep847/narr.py
    python tools/tts.py episodes/ep847_how_you_invented_the_popup_toaster.json && python tools/caption_sync.py episodes/ep847_how_you_invented_the_popup_toaster.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1           # the target words a second for lines of 4+ words (brisk: the batch's fast pace)
JSON = 'episodes/ep847_how_you_invented_the_popup_toaster.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BRIGHT = '[excited, delighted, quick]'
FLAT = '[deadpan, flat, dry, quick]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("Toasting bread over open flames burns your knuckles and sacrifices breakfast to the floor.", None, {"flames": O_, "knuckles": R, "floor.": R}, None, 0.15),
 ("So you run electricity through iron wire, which immediately melts itself into sparklers.", None, {"electricity": CY, "iron": Y, "wire,": Y, "sparklers.": O_}, None, 0.15),
 ("Until you swap to nickel-chromium ribbons that glow orange-hot without burning up, toasting both sides at once.", None, {"nickel-chromium": CY, "orange-hot": O_, "both": Y, "sides": Y}, None, 0.12),
 ("Genius!", None, {"Genius!": CY}, BRIGHT, 0.35),
 ("Then you add a heat-bending metal strip that trips a spring latch before your dumb a*s forgets and burns the house down.", "Then you add a heat-bending metal strip that trips a spring latch before your dumb ass forgets and burns the house down.", {"heat-bending": O_, "spring": Y, "latch": Y, "a*s": R, "house": R, "down.": R}, None, 0.15),
 ("Except he complains level three is just warm bread, so you drop in a freight-train spring and an arc welder.", None, {"three": Y, "warm": O_, "freight-train": R, "spring": R, "arc": CY, "welder.": CY}, None, 0.12),
 ("Turning breakfast into a twin-barrel railgun that punches two slices clean through the upstairs bedroom.", None, {"twin-barrel": PK, "railgun": CY, "two": Y, "slices": Y, "upstairs": R, "bedroom.": R}, None, 0.9),
 ("Crispy outside, zero burnt knuckles.", None, {"Crispy": O_, "zero": G, "knuckles.": G}, FLAT, 0.3),
 ("Congratulations! You've invented the pop-up toaster!", None, {"Congratulations!": Y, "pop-up": O_, "toaster!": O_}, BRIGHT, 0.0),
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
    tmp = 'build/ep847/_n847tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep847/_n847chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep847/_n847chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace(' 3 ', ' three ').replace('rail gun', 'railgun').replace('popup', 'pop up').split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep847/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.1 w/s, at most x1.10 (the user's narrator for INV-042..047); tools/ep847/narr.py"}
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
    tot = 0.05 + td + sum(x['pause'] for x in lines) + 0.8
    print(f"ep847: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep847", "number": 847, "title": "How You Invented the Pop-Up Toaster", "output": "INV847_HowYouInventedThePopUpToaster.mp4", "tts": "openrouter",
          "youtube_title": "How you invented the pop-up toaster", "tiktok_caption": "Which level do you toast on?",
          "hashtags": "#Shorts #Animation #Comedy #HowYouInvented", "thumbnail_text": "LEVEL 10 TOAST",
          "description_question": "Which level do you toast on?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-047_popup_toaster.md",
          "reference": "the user's script pack INV-042..047, section 6 (video-farm INV-047), OddTilt 'How you invented' style (2026-12-02)",
          "lead_in": 0.05, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
