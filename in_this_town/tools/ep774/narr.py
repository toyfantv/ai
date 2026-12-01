#!/usr/bin/env python3
"""ep774 UNH-014 narration, adapted from tools/ep769/narr2.py. Original docstring: Revision 2 narration (2026-11-30) for the two standalone skits: A = ep769 UNH-010 "Your Toaster Moves In With Your
Neighbour" (93 words), B = ep770 UNH-011 "There's a Cow in Your Bath" (113 words).

The narrator is a new voice for these two, by the user's call ("change the narrator so he sounds more like the
relatabledzack and oddtilt, but slightly different (use a more premium elevenlabs model)"): ElevenLabs' library voice Liam
(TX3LPaxmHKxFdv7VOQHJ, a premade voice, not a clone) on eleven-v4 through OpenRouter, chosen from five auditions
(tools/ep769/voice_auditions/, NOTES.md). v4 already speaks him at ~3.7 words/s, so the speed is native: no pitch shift,
and a time-stretch only when a take falls outside 3.35-3.95 words/s (at most 8 %). Pauses inside a sentence over 0.25 s
are cut to 0.14 s. Three takes per sentence; each is transcribed and an off-script take is skipped; the take nearest
3.65 words/s wins.
    python tools/ep774/narr.py A
    python tools/tts.py episodes/<json> && python tools/caption_sync.py episodes/<json>
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key
import urllib.request


def usage():
    req = urllib.request.Request('https://openrouter.ai/api/v1/key', headers={'Authorization': f'Bearer {openrouter_key()}'})
    return float(json.load(urllib.request.urlopen(req, timeout=30))['data']['usage'])

SR = 44100
MODEL = 'elevenlabs/eleven-v4'
VOICE = 'TX3LPaxmHKxFdv7VOQHJ'   # Liam (ElevenLabs library)
TAG = '[deadpan, confident, matter-of-fact, brisk]'
R, Y, G, CY, O_, PK, PU = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink', 'purple'
EPS = {
 'A': dict(id='ep774', number=774, title='Your Locker Starts Ringing', json='episodes/ep774_your_locker_starts_ringing.json',
           output='LOCKER774_YourLockerStartsRinging.mp4', script='UNH-014_your_locker_starts_ringing.md',
           youtube_title='What to do if your locker starts ringing', tiktok_caption='Would you have answered the locker?',
           thumbnail_text='IT IS THE SHARK', L=[
  ("If your locker starts ringing, most people will immediately answer it.", None, {"locker": CY, "ringing,": Y, "answer": G}),
  ("This is a mistake.", None, {"mistake.": R}),
  ("Instead, enrol a shark in gym class and vault over it into the nearest volcano, where a Viking is waiting with your homework.", None,
   {"shark": CY, "vault": G, "volcano,": R, "Viking": O_, "homework.": Y}),
  ("Duel the Viking with a frozen trout until the moon files a complaint.", None, {"Duel": R, "frozen": CY, "trout": CY, "moon": Y, "complaint.": R}),
  ("If the moon wins, you are now a Viking.", None, {"wins,": G, "Viking.": O_}),
  ("Your first task as a Viking is to invade the first bakery you see and defeat the baker's nine-foot croissant in single combat.", None,
   {"invade": R, "bakery": O_, "nine-foot": Y, "croissant": Y, "combat.": R}),
  ("The croissant will hand you the phone.", None, {"phone.": G}),
  ("And just like that, it is for you.", None, {"you.": Y}),
  ("It is the shark.", None, {"shark.": CY}),
  ("He passed gym.", None, {"gym.": G}),
 ]),
}
LO, HI, AIM = 3.35, 3.95, 3.65


def dec(data):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def squeeze(a, keep=0.14, longer=0.25, thr_db=-40):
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
    if abs(tempo - 1) < 0.005: return a
    tmp = 'build/_n774tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'rubberband=tempo={tempo:.5f}:transients=crisp:detector=compound',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/_n774chk.wav', a, SR)
    segs, _ = WH.transcribe('build/_n774chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('lasagne', 'lasagna')
                               .replace('knight', 'night').replace("there's", 'there is').replace("baker's", 'bakers').replace('enroll', 'enrol').replace('jim', 'gym').replace('-', ' ').replace(' 9 ', ' nine ').replace('9', 'nine').split()) if x]
    heard = ' '.join(x.text for x in segs); ok = n(heard) == n(text)
    if not ok: print('    heard:', heard)
    return ok


def main():
    E = EPS[sys.argv[1]]
    out = f"build/{E['id']}/narr"; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Liam (ElevenLabs library voice, American) on eleven-v4: the UNH narrator settled on the ep769/ep770 rebuild (2026-11-30); tools/ep774/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl) in enumerate(E['L']):
        say = speak or text; words = len(text.split())
        p = f'{out}/line_{i:02d}.wav'
        if os.path.exists(p):   # a take already accepted (re-runs only fetch the missing lines)
            o = sf.read(p)[0].astype(np.float32); d = len(o) / SR; tw += words; td += d
            caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
            lines.append({"text": text, "speak": say, "tag": TAG, "pause": 0.2, "audio": p, "captions": caps}); print(f'{i:2d} kept {d:5.2f}s'); continue
        cands = []
        for take in range(3):
            a = squeeze(trim(dec(tts.raw(nar['openrouter'], TAG + ' ' + say, take)), pad=0.02))
            wps = words / (len(a) / SR)
            cands.append((abs(wps - AIM), take, a, wps))
        for _, take, a, wps in sorted(cands, key=lambda c: c[0]):
            tempo = 1.0 if LO <= wps <= HI else min(max((LO if wps < LO else HI) / wps, 0.92), 1.08)
            o = stretch(a, tempo)
            if said_ok(o, say): break
            print(f'    take {take} off-script, next')
        else:
            sys.exit(f'no take of line {i} says the script')
        p = f'{out}/line_{i:02d}.wav'; sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} take {take} {wps:4.2f} w/s native, tempo {tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {text}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": TAG, "pause": 0.2, "audio": p, "captions": caps})
    lines[-1]['pause'] = 0.0
    print(f"{E['id']}: {tw} words, {tw / td:.2f} w/s spoken, about {0.1 + td + 0.2 * (len(lines) - 1) + 0.75:.2f} s with pauses and tail")
    ep = {"id": E['id'], "number": E['number'], "title": E['title'], "output": E['output'], "tts": "openrouter",
          "youtube_title": E['youtube_title'], "tiktok_caption": E['tiktok_caption'], "hashtags": "#Shorts #Relatable #Comedy #Animation",
          "thumbnail_text": E['thumbnail_text'], "description_question": E['tiktok_caption'],
          "script": "D:/Claude/crash-sandbox/stories/scripts/" + E['script'],
          "reference": "original script (video-farm stories/scripts), RelatableDZack style at its pace (2026-11-30)",
          "lead_in": 0.1, "tail": 0.75, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(E['json'], 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', E['json']); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
