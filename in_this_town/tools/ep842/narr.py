#!/usr/bin/env python3
"""ep842 INV-042 "How You Invented the Escalator" (video-farm stories/oddtilt-originals/INV-042_escalator.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter (the user's narrator for INV-042..047), brisk: the
speed comes from the fast-paced delivery tags and only the remainder up to WPS is taken off with ffmpeg's atempo (never
rubberband: it smeared ep805 v1), at most TEMPO; exclamations stay native. Pauses inside a line over 0.3 s cut to 0.16 s. Up to
three takes a line, each transcribed, an off-script take skipped. Captions censor the swears with * (the voice says them);
"..." never reaches the TTS (the beat is the line's pause).
    python tools/ep842/narr.py
    python tools/tts.py episodes/ep842_how_you_invented_the_escalator.json && python tools/caption_sync.py episodes/ep842_how_you_invented_the_escalator.json && python tools/ep842/caps.py
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.15
WPS = 3.2
JSON = 'episodes/ep842_how_you_invented_the_escalator.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BRIGHT = '[excited, delighted, quick]'
FLAT = '[deadpan, flat, dry, quick]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
L = [
 ("Your friend wants you upstairs, but your lazy a*s hates climbing steps.", "Your friend wants you upstairs, but your lazy ass hates climbing steps.", {"upstairs,": Y, "lazy": R, "a*s": R, "steps.": Y}, None, 0.15),
 ("So you slap a wooden ramp over the stairs and drench it in oil.", None, {"wooden": O_, "ramp": O_, "oil.": Y}, None, 0.1),
 ("Except you slide right back down on your face.", None, {"slide": R, "face.": R}, None, 0.3),
 ("So you wrap a motorized canvas belt around two spinning steel rollers.", None, {"motorized": CY, "belt": CY, "rollers.": CY}, None, 0.1),
 ("Clever!", None, {"Clever!": CY}, BRIGHT, 0.2),
 ("Except your ankles bend at forty-five degrees.", None, {"ankles": R, "forty-five": Y, "degrees.": Y}, None, 0.25),
 ("So you hinge interlocking metal steps onto chain tracks that keep every tread flat.", None, {"metal": CY, "steps": CY, "chain": Y, "flat.": G}, None, 0.1),
 ("Genius!", None, {"Genius!": CY}, BRIGHT, 0.2),
 ("Until his dumb a*s gets his shoelace eaten at the top.", "Until his dumb ass gets his shoelace eaten at the top.", {"dumb": R, "a*s": R, "shoelace": O_, "eaten": R}, None, 0.35),
 ("So you bolt down yellow comb teeth and a synced handrail.", None, {"yellow": Y, "comb": Y, "teeth": Y, "handrail.": CY}, None, 0.2),
 ("Then he complains it's too slow.", None, {"too": R, "slow.": R}, FLAT, 0.1),
 ("So you wire the motor to a jet turbine,", None, {"jet": O_, "turbine,": O_}, None, 0.05),
 ("and launch him through the ceiling at Mach four.", None, {"launch": R, "ceiling": Y, "Mach": R, "four.": R}, None, 1.3),
 ("Now nobody complains about taking the stairs.", None, {"nobody": Y, "stairs.": G}, FLAT, 0.15),
 ("Congratulations! You've invented the escalator!", None, {"Congratulations!": Y, "escalator!": G}, BRIGHT, 0.0),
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
    tmp = 'build/ep842/_n842tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep842/_n842chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep842/_n842chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('forty five','fortyfive').replace('45','fortyfive').replace('mach 4','mach four').replace('hand rail','handrail').replace('shoe lace','shoelace').split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep842/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.2 w/s, at most x1.15 (the user's narrator for INV-042..047); tools/ep842/narr.py"}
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
    print(f"ep842: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep842", "number": 842, "title": "How You Invented the Escalator", "output": "INV842_HowYouInventedTheEscalator.mp4", "tts": "openrouter",
          "youtube_title": "How you invented the escalator", "tiktok_caption": "Which step should he have stopped at?",
          "hashtags": "#Shorts #Animation #Comedy #HowYouInvented", "thumbnail_text": "MACH 4 ESCALATOR",
          "description_question": "Which step should he have stopped at?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-042_escalator.md",
          "reference": "original script (video-farm INV-042, script pack inv_series 042-047), OddTilt 'How you invented' style (2026-12-02)",
          "lead_in": 0.05, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
