#!/usr/bin/env python3
"""ep849 INV-049 "The Middle School Locker" (video-farm stories/oddtilt-originals/INV-049_middle_school_locker.md): the narration.

Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, from ep847's narr.py: the speed comes from the
fast-paced delivery tags, the rest up to WPS (at most x1.10) from ffmpeg atempo (never rubberband); pauses inside a line over
0.3 s cut to 0.16 s; up to three takes a line, each transcribed (whisper 'small'), an off-script take skipped. The script is
verbatim; the [angry] line is shouted. "f*cking" is spoken in full and censored in the caption.
    python tools/ep849/narr.py
    python tools/tts.py episodes/ep849_the_middle_school_locker.json && python tools/caption_sync.py episodes/ep849_the_middle_school_locker.json
"""
import difflib, json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.10
WPS = 3.1
JSON = 'episodes/ep849_the_middle_school_locker.json'
TAG = '[upbeat, playful storyteller, confident, fast-paced, quick delivery]'
ANGRY = '[angry, shouting, furious, yelling, fast-paced]'
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
L = [
 ("Middle school lockers smell like fear and never f*cking open.", "Middle school lockers smell like fear and never fucking open.", {"fear": G, "never": R, "f*cking": R, "open.": R}, None, 0.15),
 ("Spin right to thirty, left past zero, breathe wrong, and it jams shut.", None, {"right": Y, "thirty,": Y, "left": CY, "zero,": CY, "jams": R, "shut.": R}, None, 0.15),
 ("You kick the door, and the metal latch snaps back— ragdolling you across two hallways into a rolling mop bucket.", "You kick the door, and the metal latch snaps back, ragdolling you across two hallways into a rolling mop bucket.", {"kick": O_, "snaps": R, "ragdolling": PK, "two": Y, "hallways": Y, "mop": CY, "bucket.": CY}, None, 0.3),
 ("Screw combinations— just wire the hinge to a car battery and an airbag igniter!", "Screw combinations! Just wire the hinge to a car battery and an airbag igniter!", {"Screw": R, "combinations—": R, "car": Y, "battery": Y, "airbag": O_, "igniter!": O_}, ANGRY, 0.3),
 ("You tap the key fob, accidentally turning Locker Two-Fourteen into a claymore mine that blows the kid next to you clean through a cinderblock wall.", None, {"key": CY, "fob,": CY, "Two-Fourteen": Y, "claymore": R, "mine": R, "kid": PK, "cinderblock": O_, "wall.": O_}, None, 0.0),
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
    tmp = 'build/ep849/_n849tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('small', device='cpu', compute_type='int8')
    sf.write('build/ep849/_n849chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep849/_n849chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in re.sub(r'214', 'two fourteen', t.lower()).replace('-', ' ').replace('f***ing', 'fucking').replace('cinder block', 'cinderblock').replace('rag dolling', 'ragdolling').replace('air bag', 'airbag').replace('30', 'thirty').split()) if x]
    got, want = ''.join(n(' '.join(x.text for x in segs))), ''.join(n(text))
    ok = difflib.SequenceMatcher(None, got, want).ratio() >= 0.93
    if not ok: print('      heard:', ' '.join(x.text for x in segs).strip())
    return ok


def main():
    out = 'build/ep849/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, fast-paced tags + atempo to 3.1 w/s, at most x1.10 (the user's narrator for INV-042..052); tools/ep849/narr.py"}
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
    print(f"ep849: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep849", "number": 849, "title": "The Middle School Locker", "output": "INV849_TheMiddleSchoolLocker.mp4", "tts": "openrouter",
          "youtube_title": "The middle school locker", "tiktok_caption": "What was your locker combination?",
          "hashtags": "#Shorts #Animation #Comedy #MiddleSchool", "thumbnail_text": "LOCKER 214",
          "description_question": "Did your locker ever open?",
          "script": "D:/Claude/crash-sandbox/stories/oddtilt-originals/INV-049_middle_school_locker.md",
          "reference": "the user's school hook shorts INV-048..052 (video-farm INV-049, 2026-12-03)",
          "lead_in": 0.05, "tail": 1.6, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
