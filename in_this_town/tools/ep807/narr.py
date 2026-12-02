#!/usr/bin/env python3
"""ep807 UNH-018 "How to Boil an Egg" (video-farm stories/scripts/UNH-018_how_to_boil_an_egg.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter as a furious TV chef, shouting the capitals
(eleven-v4 delivery tags; tags are never spoken or captioned). Each line is auditioned twice (a third take if one is off
script); every take is transcribed (faster-whisper) and the loudest clean take is kept. Pace: tags first, then ffmpeg atempo
up to x1.10 (waveform splicing, no phasiness; ep805 v2's lesson). Pauses inside a line over 0.3 s are cut to 0.16 s.
Captions censor the swear with one * (the voice says it). No "..." reaches the TTS.
    python tools/ep807/narr.py
    python tools/tts.py episodes/ep807_how_to_boil_an_egg.json && python tools/caption_sync.py episodes/ep807_how_to_boil_an_egg.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.25
JSON = 'episodes/ep807_how_to_boil_an_egg.json'
SHOUT = '[shouting, furious TV chef, angry, loud, fast-paced]'
RAGE = '[screaming, furious, shouting at the top of his lungs]'
FLAT = '[exasperated, annoyed, flat, quick]'
SARC = '[sarcastic, disgusted, dry]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag, pause after)
L = [
 ("How to boil an egg.", None, {"egg.": Y}, SHOUT, 0.15),
 ("Step one: water. In a POT.", None, {"water.": CY, "POT.": Y}, SHOUT, 0.1),
 ("Not the bath, not the sea, a POT, you absolute walnut.", "Not the bath, not the sea, a POT, you absolute walnut!", {"bath,": CY, "sea,": CY, "POT,": Y, "walnut.": O_}, RAGE, 0.25),
 ("Step two: heat. I said HEAT, not a dragon.", "Step two: heat. I said HEAT, not a DRAGON!", {"heat.": O_, "HEAT,": O_, "dragon.": R}, SHOUT, 0.15),
 ("Who let a dragon in?", "Who let a dragon IN?", {"dragon": R, "in?": R}, RAGE, 0.15),
 ("Fine.", None, {}, FLAT, 0.2),
 ("Step three: put the egg in. GENTLY.", "Step three: put the egg in. GENTLY!", {"egg": Y, "GENTLY.": CY}, SHOUT, 0.2),
 ("You've cracked it.", "You've CRACKED it.", {"cracked": R}, RAGE, 0.15),
 ("Now a tiny general is climbing out, and he's declared war on breakfast.", None, {"tiny": Y, "general": Y, "war": R, "breakfast.": O_}, SHOUT, 0.15),
 ("Brilliant.", None, {"Brilliant.": G}, SARC, 0.2),
 ("Step four: grab a spatula and defend the toaster.", None, {"spatula": CY, "toaster.": R}, SHOUT, 0.1),
 ("The bacon has switched sides.", None, {"bacon": R, "switched": Y}, SHOUT, 0.05),
 ("The sausages are coming in hard from behind.", None, {"sausages": O_, "hard": R, "behind.": R}, SHOUT, 0.1),
 ("HOLD THE LINE.", "HOLD THE LINE!", {"LINE.": R}, RAGE, 0.3),
 ("Step five: surrender. You work for the egg now.", None, {"surrender.": CY, "egg": Y}, FLAT, 0.2),
 ("Step six: he wants a bath. Boil the d*mn water.", "Step six: he wants a bath. Boil the DAMN water!", {"bath.": CY, "d*mn": R, "water.": CY}, RAGE, 0.0),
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
    tmp = 'build/ep807/_n807tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
WS = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep807/_n807chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep807/_n807chk.wav', language='en', condition_on_previous_text=False)
    segs = list(segs)
    if not ''.join(x.text for x in segs).strip():   # medium sometimes hears nothing in a scream: ask the small model
        global WS
        WS = WS or WhisperModel('small', device='cpu', compute_type='int8')
        segs = list(WS.transcribe('build/ep807/_n807chk.wav', language='en', condition_on_previous_text=False)[0])
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in re.sub(r'1','one',re.sub(r'2','two',re.sub(r'3','three',re.sub(r'4','four',re.sub(r'5','five',re.sub(r'6','six',t.lower())))))).replace('you have', "you've").replace('neighbour', 'neighbor').replace('fertiliser', 'fertilizer')
                               .replace('tree house', 'treehouse').replace('house warming', 'housewarming').replace('heli pad', 'helipad').split()) if x]
    DIG = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six'}
    got = ''.join(n(' '.join(x.text for x in segs)))
    for d_, w_ in DIG.items(): got = got.replace(d_, w_)
    ok = got == ''.join(n(text))
    if not ok: print("      heard:", " ".join(x.text for x in segs).strip(), "|", got, "|", "".join(n(text)))
    return ok



def loud(a):
    """the energy of the loud part: the 90th percentile of 50 ms RMS (a shout reads louder and denser)"""
    h = int(0.05 * SR); r = [np.sqrt(np.mean(a[i:i + h] ** 2)) for i in range(0, max(1, len(a) - h), h)]
    return float(np.percentile(r, 90))


def main():
    out = 'build/ep807/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, a furious shouting TV chef (UNH narrator since 12-01); two takes a line, the loudest clean one kept, atempo to 3.25 w/s at most x1.10; tools/ep807/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl, tag, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        words = len(text.split()); good = []
        p = f'{out}/line_{i:02d}.wav'
        if os.environ.get('N807_REUSE') and os.path.exists(p):   # a line already checked by an earlier run: keep it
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
    print(f"ep807: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep807", "number": 807, "title": "How to Boil an Egg", "output": "UNH807_HowToBoilAnEgg.mp4", "tts": "openrouter",
          "youtube_title": "How to boil an egg (do not)", "tiktok_caption": "Which step did you fail first?",
          "hashtags": "#Shorts #Animation #Comedy #Cooking", "thumbnail_text": "HE DECLARED WAR ON BREAKFAST",
          "description_question": "Which step did you fail first?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-018_how_to_boil_an_egg.md",
          "reference": "original script (video-farm UNH-018), free-form shouted cooking tutorial (2026-12-01)",
          "lead_in": 0.1, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
