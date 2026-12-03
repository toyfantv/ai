#!/usr/bin/env python3
"""ep846 INV-046 "How You Invented the Car Airbag" (video-farm stories/oddtilt-originals/INV-046_car_airbag.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, a quick confident storyteller (the 2026-12-02 INV batch:
Brady J instead of Antoni). Each line is auditioned twice (a third take if one is off script); every take is transcribed
(faster-whisper) and the loudest clean take kept. Pace: fast-paced tags first, then ffmpeg atempo up to x1.10 (no rubberband).
Pauses inside a line over 0.3 s are cut to 0.16 s. No "..." reaches the TTS.
    python tools/ep846/narr.py
    python tools/tts.py episodes/ep846_how_you_invented_the_car_airbag.json && python tools/caption_sync.py episodes/ep846_how_you_invented_the_car_airbag.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.2
JSON = 'episodes/ep846_how_you_invented_the_car_airbag.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BUILD = '[excited, building up, fast-paced, quick delivery]'
FLAT = '[deadpan, flat, dry, proud]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag, pause after)
L = [
 ("Slamming the brakes turns your steering wheel into a steel forehead magnet.", None, {"brakes": R, "steel": CY, "forehead": Y, "magnet.": R}, TAG, 0.15),
 ("A pillow flattens instantly,", None, {"pillow": Y, "flattens": R}, TAG, 0.05),
 ("and compressed air inflates three seconds after your nose is already broken.", None, {"compressed": CY, "three": Y, "seconds": Y, "broken.": R}, TAG, 0.15),
 ("So you wire a ball-in-tube sensor to a solid rocket igniter that blasts nitrogen gas in thirty milliseconds.", "So you wire a ball in tube sensor to a solid rocket igniter that blasts nitrogen gas in thirty milliseconds.", {"ball-in-tube": CY, "rocket": O_, "nitrogen": CY, "thirty": Y, "milliseconds.": Y}, TAG, 0.15),
 ("And punch vent holes in the back so the bag deflates softly instead of snapping your neck.", None, {"vent": CY, "holes": CY, "softly": G, "neck.": R}, TAG, 0.15),
 ("Then he complains the bag looks too tiny, so you pack forty pounds of quarry propellant into the hub,", "Then he complains the bag looks too tiny, so you pack forty pounds of quarry propellant into the hub", {"tiny,": PK, "forty": Y, "pounds": Y, "propellant": R}, BUILD, 0.0),
 ("so when a shopping cart taps his bumper, it inflates a weather balloon that launches his car onto the roof.", None, {"shopping": CY, "cart": CY, "taps": Y, "weather": R, "balloon": R, "roof.": O_}, BUILD, 0.2),
 ("Five-star safety rating, zero spilled soda.", "Five star safety rating. Zero spilled soda.", {"Five-star": Y, "soda.": G}, FLAT, 0.0),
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
    tmp = 'build/ep846/_n807tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
WS = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep846/_n807chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep846/_n807chk.wav', language='en', condition_on_previous_text=False)
    segs = list(segs)
    if not ''.join(x.text for x in segs).strip():   # medium sometimes hears nothing in a scream: ask the small model
        global WS
        WS = WS or WhisperModel('small', device='cpu', compute_type='int8')
        segs = list(WS.transcribe('build/ep846/_n807chk.wav', language='en', condition_on_previous_text=False)[0])
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in re.sub(r'1','one',re.sub(r'2','two',re.sub(r'3','three',re.sub(r'4','four',re.sub(r'5','five',re.sub(r'6','six',t.lower())))))).replace('you have', "you've").replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('tree house', 'treehouse').replace('house warming', 'housewarming').replace('heli pad', 'helipad').split()) if x]
    DIG = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six'}
    got = ''.join(n(re.sub(r'40', 'forty', re.sub(r'30', 'thirty', ' '.join(x.text for x in segs))))).replace('ballandtube', 'ballintube')
    for d_, w_ in DIG.items(): got = got.replace(d_, w_)
    ok = got == ''.join(n(text))
    if not ok: print("      heard:", " ".join(x.text for x in segs).strip(), "|", got, "|", "".join(n(text)))
    return ok



def loud(a):
    """the energy of the loud part: the 90th percentile of 50 ms RMS (a shout reads louder and denser)"""
    h = int(0.05 * SR); r = [np.sqrt(np.mean(a[i:i + h] ** 2)) for i in range(0, max(1, len(a) - h), h)]
    return float(np.percentile(r, 90))


def main():
    out = 'build/ep846/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, a quick confident storyteller (the INV-042..047 batch narrator, 2026-12-02); two takes a line, the loudest clean one kept, atempo to 3.2 w/s at most x1.10; tools/ep846/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl, tag, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        words = len(text.split()); good = []
        p = f'{out}/line_{i:02d}.wav'
        if os.environ.get('N846_REUSE') and os.path.exists(p):   # a line already checked by an earlier run: keep it
            o, _ = sf.read(p, dtype='float32'); d = len(o) / SR; tw += words; td += d
            print(f'{i:2d} kept {p} {d:5.2f}s {words / d:4.2f} w/s  {say}')
            caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
            lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps}); continue
        for take in range(4):
            a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
            nw = len(say.split()); tempo = 1.0 if nw < 4 else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
            o = stretch(a, tempo)
            if said_ok(o, say): good.append((loud(o), take, tempo, o))
            else: print(f'    take {take} off-script')
            if len(good) >= 2 or (take >= 2 and good): break
        if not good: sys.exit(f'no take of line {i} says the script')
        good.sort(key=lambda g: -g[0]); lv, take, tempo, o = good[0]
        p = f'{out}/line_{i:02d}.wav'; sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} take {take} of {len(good)} loud {20*np.log10(lv+1e-9):5.1f} dB x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps})
    tot = 0.1 + td + sum(x['pause'] for x in lines) + 0.8
    print(f"ep846: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep846", "number": 846, "title": "How You Invented the Car Airbag", "output": "INV046_HowYouInventedTheCarAirbag.mp4", "tts": "openrouter",
          "youtube_title": "How you invented the car airbag", "tiktok_caption": "Five stars, zero spilled soda",
          "hashtags": "#Shorts #Animation #Comedy #HowYouInvented", "thumbnail_text": "THE AIRBAG WAS TOO SMALL",
          "description_question": "At which step should you have stopped?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-046_car_airbag.md",
          "reference": "original script (video-farm INV-046, the INV-042..047 script pack, 2026-12-02)",
          "lead_in": 0.1, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
