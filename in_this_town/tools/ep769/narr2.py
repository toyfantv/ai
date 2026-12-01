#!/usr/bin/env python3
"""Revision 2 narration (2026-11-30) for the two standalone skits: A = ep769 UNH-010 "Your Toaster Moves In With Your
Neighbour" (93 words), B = ep770 UNH-011 "There's a Cow in Your Bath" (113 words).

The narrator is a new voice for these two, by the user's call ("change the narrator so he sounds more like the
relatabledzack and oddtilt, but slightly different (use a more premium elevenlabs model)"): ElevenLabs' library voice Liam
(TX3LPaxmHKxFdv7VOQHJ, a premade voice, not a clone) on eleven-v4 through OpenRouter, chosen from five auditions
(tools/ep769/voice_auditions/, NOTES.md). v4 already speaks him at ~3.7 words/s, so the speed is native: no pitch shift,
and a time-stretch only when a take falls outside 3.35-3.95 words/s (at most 8 %). Pauses inside a sentence over 0.25 s
are cut to 0.14 s. Three takes per sentence; each is transcribed and an off-script take is skipped; the take nearest
3.65 words/s wins.
    python tools/ep769/narr2.py A|B
    python tools/tts.py episodes/<json> && python tools/caption_sync.py episodes/<json>
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim

SR = 44100
MODEL = 'elevenlabs/eleven-v4'
VOICE = 'TX3LPaxmHKxFdv7VOQHJ'   # Liam (ElevenLabs library)
TAG = '[deadpan, confident, matter-of-fact, brisk]'
R, Y, G, CY, O_, PK, PU = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink', 'purple'
EPS = {
 'A': dict(id='ep769', number=769, title='Your Toaster Moves In With Your Neighbour', json='episodes/ep769_your_toaster_neighbour.json',
           output='TOAST769_YourToasterMovesInWithYourNeighbour.mp4', script='UNH-010_your_toaster_moves_in_with_your_neighbour.md',
           youtube_title='What to do if your toaster moves in with your neighbour', tiktok_caption='Which one are you: the toaster or the neighbour?',
           thumbnail_text='YOU ARE NOW THE NEIGHBOUR', L=[
  ("If your toaster moves in with your neighbour, most people will immediately iron a lasagne.",
   "If your toaster moves in with your neighbor, most people will immediately iron a lasagna.", {"toaster": CY, "neighbour,": O_, "lasagne.": Y}),
  ("This is a mistake.", None, {"mistake.": R}),
  ("Instead, zip a pirate into a sleeping bag and whistle at the first lighthouse you see until it gets its trombone out.", None,
   {"pirate": PK, "lighthouse": CY, "trombone": Y}),
  ("You then play it to the nearest cactus, standing in a canoe.", None, {"cactus,": G, "canoe.": O_}),
  ("If the cactus claps, you are now the neighbour.", "If the cactus claps, you are now the neighbor.", {"claps,": G, "now": Y, "neighbour.": Y}),
  ("Your first task as the neighbour is to post the toaster to the nearest knight.",
   "Your first task as the neighbor is to post the toaster to the nearest knight.", {"knight.": CY}),
  ("And just like that, your toaster moves back in.", None, {"back": Y}),
  ("Your neighbour now lives in the toaster.", "Your neighbor now lives in the toaster.", {"toaster.": CY}),
 ]),
 'B': dict(id='ep770', number=770, title="There's a Cow in Your Bath", json='episodes/ep770_cow_in_your_bath.json',
           output='COW770_TheresACowInYourBath.mp4', script='UNH-011_theres_a_cow_in_your_bath.md',
           youtube_title='What to do if there is a cow in your bath', tiktok_caption='Would you ask the cow?',
           thumbnail_text='YOU ARE NOW THE COW', L=[
  ("If there is a cow in your bath, most people will immediately ask the cow.", None, {"cow": PK, "bath,": CY, "ask": O_}),
  ("This is a mistake.", None, {"mistake.": R}),
  ("Instead, butter a trombone and slide it under the first pyramid you see until a pharaoh hands you a ladder.", None,
   {"butter": Y, "pyramid": O_, "pharaoh": Y}),
  ("Climb it to the nearest cloud and swap it for an astronaut's pineapple.", None, {"cloud": CY, "pineapple.": Y}),
  ("If the astronaut sneezes, you are now the cow.", None, {"sneezes,": G, "now": Y, "cow.": Y}),
  ("Your first task as the cow is to get out of the bath.", None, {"out": O_}),
  ("Ride the pineapple down a volcano to the first wedding you see and object, loudly, in a snorkel.", None,
   {"volcano": R, "wedding": PK, "object,": O_, "snorkel.": CY}),
  ("The bride will hand you a towel.", None, {"towel.": CY}),
  ("And just like that, you are dry, and the cow is on your honeymoon.", None, {"dry,": Y, "honeymoon.": PK}),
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
    tmp = 'build/_n2tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'rubberband=tempo={tempo:.5f}:transients=crisp:detector=compound',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/_n2chk.wav', a, SR)
    segs, _ = WH.transcribe('build/_n2chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('lasagne', 'lasagna')
                               .replace('knight', 'night').replace("there's", 'there is').split()) if x]
    return n(' '.join(x.text for x in segs)) == n(text)


def main():
    E = EPS[sys.argv[1]]
    out = f"build/{E['id']}/narr"; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Liam (ElevenLabs library voice, American) on eleven-v4: the UNH-010 / UNH-011 narrator (the user, 2026-11-30); tools/ep769/narr2.py"}
    tts = OpenRouterTTS()
    lines, tw, td = [], 0, 0.0
    for i, (text, speak, hl) in enumerate(E['L']):
        say = speak or text; words = len(text.split())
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
          "reference": "original script (video-farm stories/scripts), RelatableDZack style at its pace; revision 2 (2026-11-30)",
          "lead_in": 0.1, "tail": 0.75, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(E['json'], 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', E['json'])


if __name__ == '__main__':
    main()
