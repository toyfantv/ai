#!/usr/bin/env python3
"""ep844 INV-044 "How You Invented the Microwave" (video-farm stories/oddtilt-originals/INV-044_microwave.md): the narration,
Brady J (eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter (the batch direction, 2026-12-02), made as ep805 v2: fast-paced
tags + ffmpeg atempo up to x1.10 to the target pace (never rubberband), pauses inside a line over 0.3 s cut to 0.16 s, up to
three takes a line checked by faster-whisper. Captions censor the swears with * (the voice says them); no "..." reaches the TTS.
    python tools/ep844/narr.py
    python tools/tts.py episodes/ep844_how_you_invented_the_microwave.json && python tools/caption_sync.py episodes/ep844_how_you_invented_the_microwave.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.15          # the v1 pace (2.78 native x 1.10): the target words a second for lines of 4+ words
JSON = 'episodes/ep844_how_you_invented_the_microwave.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BRIGHT = '[excited, delighted, quick]'
FLAT = '[deadpan, flat, dry, quick]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("Your burrito is frozen solid, and waiting forty minutes for the oven feels illegal.", None, {"burrito": Y, "frozen": CY, "solid,": CY, "forty": O_, "illegal.": R}, None, 0.12),
 ("So you blast it with a blowtorch, burning the outside to ash while the middle stays frozen.", None, {"blowtorch,": O_, "ash": R, "middle": Y, "frozen.": CY}, None, 0.12),
 ("Until a radar magnetron melts the chocolate in your pocket by vibrating the water molecules inside it.", None, {"radar": O_, "magnetron": O_, "chocolate": Y, "vibrating": CY, "water": CY, "molecules": CY}, None, 0.12),
 ("So you trap the waves in a steel box, add a spinning glass plate, and mesh the window so you don't cook your eyeballs.", None, {"steel": CY, "box,": CY, "spinning": Y, "glass": Y, "mesh": G, "eyeballs.": R}, None, 0.12),
 ("Perfect, until his impatient a*s tosses a metal fork inside and demands instant heat,", "Perfect, until his impatient ass tosses a metal fork inside and demands instant heat,", {"Perfect,": G, "a*s": R, "metal": R, "fork": R, "instant": O_}, None, 0.05),
 ("so you wire it to an airport radar dish.", None, {"airport": O_, "radar": O_, "dish.": O_}, None, 0.15),
 ("Which spawns a ball of plasma that vaporizes half the kitchen in zero point two seconds.", None, {"plasma": PK, "vaporizes": R, "half": R, "kitchen": R}, None, 0.55),
 ("Now the plate is lava, and the middle is still sh*t-cold.", "Now the plate is lava, and the middle is still shit cold.", {"lava,": O_, "still": CY, "sh*t-cold.": CY}, '[deadpan, flat, dry, quick]', 0.0),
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
    tmp = 'build/ep844/_n844tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('small', device='cpu', compute_type='int8')   # medium heard nothing in Brady's takes (ep807's note)
    sf.write('build/ep844/_n844chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep844/_n844chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('0.2', 'zero point two').replace('40', 'forty').replace('2.45', 'two point four five').replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('blow torch', 'blowtorch').replace('eye balls', 'eyeballs').replace('0.2', 'zero point two').replace('shitcold','shit cold').replace('a**', 'ass').replace('a--', 'ass').replace('s***', 'shit').replace('sh*t', 'shit').replace('microwaves', 'microwaves').split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep844/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.05 w/s, at most x1.10 (the batch direction for INV-042..047); tools/ep844/narr.py"}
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
    tot = 0.1 + td + sum(x['pause'] for x in lines) + 0.9
    print(f"ep844: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep844", "number": 844, "title": "How You Invented the Microwave", "output": "INV844_HowYouInventedTheMicrowave.mp4", "tts": "openrouter",
          "youtube_title": "How you invented the microwave", "tiktok_caption": "At which step should he have stopped?",
          "hashtags": "#Shorts #Animation #Comedy #HowYouInvented", "thumbnail_text": "THE MIDDLE IS STILL COLD",
          "description_question": "At which step should he have stopped?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-044_microwave.md",
          "reference": "original script (video-farm INV-044), OddTilt 'How you invented' style (script pack 2026-12-02)",
          "lead_in": 0.1, "tail": 0.9, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
