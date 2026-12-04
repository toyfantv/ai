#!/usr/bin/env python3
"""ep850 INV-050 "High School Cafeteria Pizza" (video-farm stories/oddtilt-originals/INV-050_high_school_cafeteria_pizza.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter (from ep847's narr.py): the speed comes from the
fast-paced tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never rubberband); pauses inside a line over 0.3 s cut
to 0.16 s; up to three takes a line, each transcribed (whisper 'small'), an off-script take skipped. The user's script verbatim;
the [angry] paragraph is shouted (two lines, one beat between). Dashes become a comma in the voice, a word break in the captions.
    python tools/ep850/narr.py
    python tools/tts.py episodes/ep850_high_school_cafeteria_pizza.json && python tools/caption_sync.py episodes/ep850_high_school_cafeteria_pizza.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.0
JSON = 'episodes/ep850_high_school_cafeteria_pizza.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
ANGRY = '[angry, shouting, furious, yelling, fast-paced]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("High school cafeteria pizza is basically a bulletproof yoga mat.", None, {"pizza": O_, "bulletproof": CY, "yoga": Y, "mat.": Y}, None, 0.15),
 ("You frisbee a cold rectangle across the lunchroom, and it ricochets off a concrete pillar— ragdolling a freshman over three tables.",
  "You frisbee a cold rectangle across the lunchroom, and it ricochets off a concrete pillar, ragdolling a freshman over three tables.",
  {"frisbee": CY, "rectangle": O_, "ricochets": Y, "pillar—": Y, "ragdolling": R, "three": R, "tables.": R}, None, 0.15),
 ("Realizing the crust is military-grade Kevlar, you weld forty slices into pepperoni body armor.", None,
  {"military-grade": G, "Kevlar,": G, "weld": CY, "forty": Y, "pepperoni": R, "armor.": O_}, None, 0.15),
 ("The varsity linebacker charges you at twenty miles an hour and ragdolls limp off your mozzarella chest plate.", None,
  {"linebacker": R, "twenty": Y, "miles": Y, "ragdolls": R, "limp": R, "mozzarella": O_, "plate.": O_}, None, 0.15),
 ("Until the lunch lady screams \"NO REFUNDS!\"—", "Until the lunch lady screams, NO REFUNDS!", {"lunch": PK, "lady": PK, "\"NO": R, "REFUNDS!\"—": R}, ANGRY, 0.08),
 ("and snipes you with a frozen calzone cannon that launches you straight under a falling vending machine.", None,
  {"snipes": R, "frozen": CY, "calzone": CY, "cannon": CY, "launches": Y, "falling": R, "vending": R, "machine.": R}, ANGRY, 0.0),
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
    tmp = 'build/ep850/_n850tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('small', device='cpu', compute_type='int8')
    sf.write('build/ep850/_n850chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep850/_n850chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace(' 3 ', ' three ').replace(' 40 ', ' forty ').replace(' 20 ', ' twenty ').replace('kevlar', 'kevlar').split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep850/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.1 w/s, at most x1.10 (the user's narrator for the INV series); tools/ep850/narr.py"}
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
    tot = 0.05 + td + sum(x['pause'] for x in lines) + 1.6
    print(f"ep850: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep850", "number": 850, "title": "High School Cafeteria Pizza", "output": "INV850_HighSchoolCafeteriaPizza.mp4", "tts": "openrouter",
          "youtube_title": "High school cafeteria pizza is bulletproof", "tiktok_caption": "Was your school pizza this strong?",
          "hashtags": "#Shorts #Animation #Comedy #School", "thumbnail_text": "BULLETPROOF PIZZA",
          "description_question": "Was your school pizza this strong?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-050_high_school_cafeteria_pizza.md",
          "reference": "the user's five school hook shorts INV-048..052 (2026-12-03), INV-050",
          "lead_in": 0.05, "tail": 1.6, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
