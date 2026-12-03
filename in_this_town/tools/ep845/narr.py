#!/usr/bin/env python3
"""ep845 INV-045 "How You Invented the Shopping Cart" (video-farm stories/oddtilt-originals/INV-045_shopping_cart.md): the narration.

The narrator is ElevenLabs' Brady J (eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, the user's choice for this video
(it overrides the house storyteller), spoken about 10 % faster than his native pace. v2 (2026-12-01, the user: the voice
had "a slight echo or distortion"): the v1 x1.10 rubberband stretch (a phase vocoder) smeared the consonants into an echo. Now
the speed comes from the delivery tags (fast-paced) and only the remainder up to the target pace (WPS, at most x1.10) is
taken off with ffmpeg's atempo (waveform-splicing, no phasiness); short exclamations are left native. Pauses inside a line
over 0.3 s are cut to 0.16 s. Up to three takes a line; each is transcribed and an off-script take is skipped. The source is
OpenRouter's 128 kbps 44.1 kHz mp3 (its only other format is 24 kHz pcm; it ignores a speed setting). Caption text censors the swears with * (the voice says them); "..." never reaches the TTS.
    python tools/ep845/narr.py
    python tools/tts.py episodes/ep845_how_you_invented_the_shopping_cart.json && python tools/caption_sync.py episodes/ep845_how_you_invented_the_shopping_cart.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.05          # the v1 pace (2.78 native x 1.10): the target words a second for lines of 4+ words
JSON = 'episodes/ep845_how_you_invented_the_shopping_cart.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BRIGHT = '[excited, delighted, quick]'
FLAT = '[deadpan, flat, dry, quick]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("Hand baskets tap out after two gallons of milk, ripping your arms clean off.", None, {"Hand": Y, "baskets": Y, "milk,": CY, "arms": R, "off.": R}, None, 0.15),
 ("So you bolt wheels onto a folding chair with baskets.", None, {"wheels": Y, "folding": O_, "chair": O_}, None, 0.1),
 ("Great, until forty of them clog the entire entrance.", None, {"forty": R, "clog": R}, None, 0.15),
 ("So you taper the wire frame and hinge the back gate so carts nest inside each other.", None, {"taper": CY, "hinge": Y, "gate": Y, "nest": G}, None, 0.15),
 ("Then you add swivel casters to steer...", "Then you add swivel casters to steer.", {"swivel": CY, "casters": CY}, None, 0.3),
 ("Except one possessed wheel always violently vibrates for no reason.", None, {"possessed": R, "wheel": R, "vibrates": O_}, None, 0.2),
 ("And since lazy b*stards still won't walk it to the corral,", "And since lazy bastards still won't walk it to the corral,", {"lazy": O_, "b*stards": R, "corral,": Y}, None, 0.05),
 ("you weld twin nitrous bottles to the bottom rack,", None, {"twin": CY, "nitrous": CY, "bottles": CY}, None, 0.35),
 ("launching him over four sedans and slam-dunking the cart straight into the return rack.", None, {"launching": R, "four": Y, "sedans": Y, "slam-dunking": O_, "return": G, "rack.": G}, None, 0.55),
 ("Here's your quarter back.", None, {"quarter": Y}, FLAT, 0.35),
 ("Congratulations! You've invented the shopping cart!", None, {"Congratulations!": Y, "shopping": G, "cart!": G}, BRIGHT, 0.0),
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
    tmp = 'build/ep845/_n845tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep845/_n845chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep845/_n845chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('slam dunking', 'slamdunking').replace('heres', 'here is').split()) if x]
    NUM = {'40': 'forty', '4': 'four', '2': 'two', '10': 'ten'}
    fix = lambda t: ' '.join(NUM.get(w.strip('.,!?'), w) for w in t.split())
    got = ''.join(n(fix(' '.join(x.text for x in segs))))
    import difflib
    ok = difflib.SequenceMatcher(None, got, ''.join(n(text))).ratio() >= 0.93
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep845/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.05 w/s, at most x1.10 (the user's choice for the INV-042..047 batch); tools/ep845/narr.py v2"}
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
    print(f"ep845: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep845", "number": 845, "title": "How You Invented the Shopping Cart", "output": "INV845_HowYouInventedTheShoppingCart.mp4", "tts": "openrouter",
          "youtube_title": "How you invented the shopping cart", "tiktok_caption": "Do you return your cart?",
          "hashtags": "#Shorts #Animation #Comedy #HowYouInvented", "thumbnail_text": "JUST RETURN THE CART",
          "description_question": "Do you return your cart?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-045_shopping_cart.md",
          "reference": "script pack INV-045 (video-farm), OddTilt 'How you invented' style (2026-12-02)",
          "lead_in": 0.1, "tail": 0.9, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
