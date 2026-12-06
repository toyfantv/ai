#!/usr/bin/env python3
"""ep866 INV-059 "Middle School Picture Day" (video-farm stories/oddtilt-originals/INV-059_middle_school_picture_day.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, from ep847's narr.py: the speed comes from the
fast-paced delivery tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never rubberband); pauses inside a line over
0.3 s cut to 0.16 s; up to three takes a line, each transcribed, an off-script take skipped. The [angry] line is shouted.
The user's script verbatim; no swear in this script; "..." never reaches the TTS.
    python tools/ep866/narr.py
    python tools/tts.py episodes/ep866_middle_school_picture_day.json && python tools/caption_sync.py episodes/ep866_middle_school_picture_day.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1           # the target words a second for lines of 4+ words (brisk: the batch's fast pace)
JSON = 'episodes/ep866_middle_school_picture_day.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
BRIGHT = '[excited, delighted, quick]'
ANGRY = '[angry, shouting, furious, yelling, fast]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tag or None, pause after)
L = [
 ("Middle school photographers always snap the picture mid-blink so you look possessed.", None, {"photographers": Y, "mid-blink": CY, "possessed.": R}, None, 0.2),
 ("The studio strobe flashes so bright it knocks you backward through the blue backdrop into an Egyptian pyramid.", None, {"strobe": Y, "flashes": Y, "bright": Y, "backward": R, "blue": CY, "backdrop": CY, "Egyptian": O_, "pyramid.": O_}, None, 0.2),
 ("A cursed pharaoh dropkicks your chest through a booby-trapped wall straight onto a secret Pentagon runway.", None, {"cursed": G, "pharaoh": O_, "dropkicks": R, "chest": R, "booby-trapped": Y, "wall": Y, "secret": CY, "Pentagon": CY, "runway.": CY}, None, 0.2),
 ("Mom paid forty bucks for glossy wallet prints!", None, {"Mom": PK, "forty": Y, "bucks": Y, "glossy": PK, "wallet": PK, "prints!": PK}, ANGRY, 0.25),
 ("You hijack a stealth bomber to fly back for retakes, accidentally dropping a bunker-buster onto the photographer's skull and blowing the gymnasium sky-high.", None, {"hijack": R, "stealth": CY, "bomber": CY, "retakes,": Y, "accidentally": O_, "bunker-buster": R, "photographer's": Y, "skull": R, "gymnasium": O_, "sky-high.": R}, None, 0.0),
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
    tmp = 'build/ep866/_n866tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
NUM = {'40': 'forty', '$40': 'forty', 'photographers': 'photographers', 'midblink': 'midblink', 'pharoah': 'pharaoh', 'pharoh': 'pharaoh', 'boobytrapped': 'boobytrapped', 'bunkerbuster': 'bunkerbuster', 'skyhigh': 'skyhigh', 'gym': 'gymnasium'}
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep866/_n866chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep866/_n866chk.wav', language='en', condition_on_previous_text=False); segs = list(segs)
    n = lambda t: [NUM.get(x, x) for x in (re.sub(r"[^a-z0-9]", '', w) for w in re.sub(r'(\d+)', r' \1 ', t.lower().replace('\u2014', ' ').replace('-', ' ').replace('mph', 'miles an hour').replace('a.m.', 'am').replace('a. m.', 'am')).split()) if x]
    got = ''.join(n(' '.join(x.text for x in segs)))
    ok = got == ''.join(n(text))
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep866/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.1 w/s, at most x1.10 (the user's UNH/INV narrator); tools/ep866/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl, tag, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        tag = tag or TAG; words = len(text.replace('\u2014', ' ').split())
        p = f'{out}/line_{i:02d}.wav'
        if os.path.exists(p) and os.environ.get('REUSE'):
            o = sf.read(p)[0].astype(np.float32); take, tempo = -1, 0.0
        else:
          for take in range(5):
              a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
              nw = len(say.replace('\u2014', ' ').split()); tempo = 1.0 if nw < 4 else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
              o = stretch(a, tempo)
              if said_ok(o, say): break
              print(f'    take {take} off-script, next')
          else:
              sys.exit(f'no take of line {i} says the script')
        sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} take {take} x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.replace('\u2014', '\u2014 ').split()]
        lines.append({"text": text, "speak": say, "tag": tag, "pause": pause, "audio": p, "captions": caps})
    tot = 0.05 + td + sum(x['pause'] for x in lines) + 0.8
    print(f"ep866: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep866", "number": 866, "title": "Middle School Picture Day", "output": "INV866_MiddleSchoolPictureDay.mp4", "tts": "openrouter",
          "youtube_title": "Middle school picture day", "tiktok_caption": "Did your school photo come out possessed too?",
          "hashtags": "#Shorts #Animation #Comedy #Roblox", "thumbnail_text": "DON'T BLINK",
          "description_question": "Did your school photo come out possessed too?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-059_middle_school_picture_day.md",
          "reference": "the user's school hook shorts INV-048..058 (2026-12-03..06), OddTilt 'How you invented' production",
          "lead_in": 0.05, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
