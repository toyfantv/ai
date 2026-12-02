#!/usr/bin/env python3
"""ep808 UNH-019 "Your GPS Has Had Enough" (video-farm stories/scripts/UNH-019_your_gps_has_had_enough.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter as the satnav: clipped and calm for each
instruction (CALM), shouting at Gary where the script has capitals (SHOUT), dry in between (FLAT). Built on tools/ep805/narr.py
(atempo up to x1.10 for the calm lines, pauses over 0.3 s squeezed, each take transcribed and off-script takes skipped).
Shouted lines are auditioned: up to three on-script takes, the loudest (voiced RMS) kept. The swear is spoken uncensored and
captioned with one asterisk (f*cking). Tags are never spoken or captioned; "..." never reaches the TTS.
    python tools/ep808/narr.py
    python tools/tts.py episodes/ep808_your_gps_has_had_enough.json && python tools/caption_sync.py episodes/ep808_your_gps_has_had_enough.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1
B = 'build/ep808'
JSON = 'episodes/ep808_your_gps_has_had_enough.json'
CALM = '[calm, clipped, precise, flat satnav voice, quick]'
FLAT = '[dry, deadpan, quick]'
ANGRY = '[angry, exasperated, fast]'
SHOUT = '[shouting, furious, yelling]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (key, caption text, spoken text or None, highlights, tag, pause after, audition)
L = [
 ('turn1', "In two hundred metres, turn left.", None, {"left.": Y}, CALM, 0.25, 1),
 ('left', "LEFT, Gary.", None, {"LEFT,": R}, SHOUT, 0.2, 3),
 ('lake', "That was a lake. We are in a lake.", None, {"lake.": CY}, ANGRY, 0.2, 2),
 ('mermaid', "Fine. Continue straight through the lake, and at the mermaid, turn right.", None, {"mermaid,": PK, "right.": Y}, CALM, 0.15, 1),
 ('wave', "Do NOT wave at her, she's married.", "Do NOT wave at her, she's married!", {"NOT": R, "wave": O_, "married.": R}, SHOUT, 0.25, 3),
 ('battle', "Now you're in a medieval battle.", None, {"medieval": O_, "battle.": O_}, FLAT, 0.1, 1),
 ('why', "WHY are you in a medieval battle?", None, {"WHY": R, "battle?": R}, SHOUT, 0.1, 3),
 ('indicate', "Indicate, you animal.", "Indicate, you animal!", {"Indicate,": Y, "animal.": R}, SHOUT, 0.15, 2),
 ('exit', "Take the second exit at the catapult.", None, {"second": Y, "catapult.": O_}, CALM, 0.1, 1),
 ('second', "THE SECOND.", "THE SECOND!", {"SECOND.": R}, SHOUT, 0.15, 3),
 ('first', "That was the first, and now we're airborne.", None, {"first,": R, "airborne.": CY}, ANGRY, 0.25, 2),
 ('lovely', "Lovely.", None, {"Lovely.": G}, FLAT, 0.3, 1),
 ('moon', "In four hundred metres, land on the moon and make a U-turn.", None, {"moon": CY, "U-turn.": Y}, CALM, 0.2, 1),
 ('cow', "There's a cow up here. Don't ask.", None, {"cow": PK}, FLAT, 0.15, 1),
 ('honk1', "Honk at the cow.", None, {"Honk": Y}, CALM, 0.1, 1),
 ('honk', "HONK.", "HONK!", {"HONK.": R}, SHOUT, 0.3, 3),
 ('arrived', "You have arrived at your destination.", None, {"arrived": G}, CALM, 0.15, 1),
 ('mother', "It's your mother's.", None, {"mother's.": PK}, FLAT, 0.15, 1),
 ('waiting', "She's been waiting since nineteen ninety-four.", None, {"nineteen": Y, "ninety-four.": Y}, ANGRY, 0.25, 2),
 ('getout', "Get out of the f*cking car.", "GET OUT OF THE FUCKING CAR!", {"f*cking": R, "car.": R}, SHOUT, 0.0, 3),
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
    tmp = f'{B}/_n808tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def loud(a):
    """the voiced level (dB RMS of frames above 15 % of the loudest): shouted takes run hotter"""
    hop = int(0.02 * SR); fr = a[:len(a) // hop * hop].reshape(-1, hop); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    v = r[r > r.max() * 0.15]
    return 20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9)


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write(f'{B}/_n808chk.wav', a, SR)
    segs, _ = WH.transcribe(f'{B}/_n808chk.wav', language='en', condition_on_previous_text=False)
    rep = [('metres', 'meters'), ('200', 'two hundred'), ('400', 'four hundred'), ('1994', 'nineteen ninety four'), ('-', ' '),
           ('uturn', 'u turn'), ('fucking', 'fucking'), ('f***ing', 'fucking'), ('f**king', 'fucking')]
    def n(t):
        t = t.lower()
        for a_, b_ in rep: t = t.replace(a_, b_)
        return [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.split()) if x]
    heard = ' '.join(x.text for x in segs).strip()
    ok = ''.join(n(heard)) == ''.join(n(text))
    if not ok: print('      heard:', heard)
    return ok


def main():
    out = f'{B}/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter as an angry satnav: calm lines atempo to 3.1 w/s (max x1.10), shouted lines native, loudest of up to 3 on-script takes; tools/ep808/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td, keys = [], 0, 0.0, []
    for i, (key, text, speak, hl, tag, pause, aud) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        words = len(text.split()); good = []
        for take in range(max(3, aud) + 2):
            a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
            nw = len(say.split())
            tempo = 1.0 if (nw < 4 or tag == SHOUT) else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
            o = stretch(a, tempo)
            if said_ok(o, say):
                good.append((loud(o), take, tempo, o)); print(f'    {key} take {take}: {len(o) / SR:.2f}s level {good[-1][0]:.1f}')
                if len(good) >= aud: break
            else:
                print(f'    {key} take {take} off-script')
        if not good: sys.exit(f'no take of line {i} says the script')
        lv, take, tempo, o = max(good, key=lambda g: g[0]) if tag in (SHOUT, ANGRY) else good[0]
        p = f'{out}/line_{i:02d}.wav'; sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} {key:8s} take {take} x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps, "key": key})
    tot = 0.1 + td + sum(x['pause'] for x in lines) + 0.9
    print(f"ep808: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep808", "number": 808, "title": "Your GPS Has Had Enough", "output": "GPS808_YourGpsHasHadEnough.mp4", "tts": "openrouter",
          "youtube_title": "Your GPS has had enough", "tiktok_caption": "Would you have turned left?",
          "hashtags": "#Shorts #Comedy #Animation #Unhinged", "thumbnail_text": "LEFT, GARY",
          "description_question": "Would you have turned left?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-019_your_gps_has_had_enough.md",
          "reference": "original script (video-farm UNH-019), free-form unhinged comedy, Brady J as an angry satnav (2026-12-01)",
          "lead_in": 0.1, "tail": 0.9, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
