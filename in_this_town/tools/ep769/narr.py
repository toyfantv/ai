#!/usr/bin/env python3
"""ep769 (UNH-010 "Your Toaster Moves In With Your Neighbour"): the fast narration (~3.5 words/s, the user's call 2026-11-29).

The house storyteller (Antoni through OpenRouter's ElevenLabs v3, the narrator block of ep751) speaks each sentence; OpenRouter
ignores a speed setting, so the delivery is asked for brisk in the v3 tag, then:
  1. pauses inside a sentence longer than 0.12 s are cut down to 0.09 s (commas stay audible, no dead air),
  2. the house pitch (asetrate x1.1, as tts.py) and a pitch-preserving rubberband time-stretch to the line's target pace.
Two takes per line; the take that needs the least stretch wins. Writes build/ep769/narr/line_XX.wav and the episode JSON
(lines carry "audio", so tools/tts.py builds the timeline from these files without a new request).
    python tools/ep769/narr.py            # cached takes in build/tts_cache: a re-run costs nothing
    python tools/tts.py episodes/ep769_your_toaster_neighbour.json && python tools/caption_sync.py episodes/ep769_your_toaster_neighbour.json
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim

EP = 'episodes/ep769_your_toaster_neighbour.json'
OUT = 'build/ep769/narr'; os.makedirs(OUT, exist_ok=True)
SR = 44100
nar = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))['voices']['narrator']
O = dict(nar['openrouter'])
TAG = '[brisk, fast-paced, deadpan, matter-of-fact, no pauses]'
TAG2 = '[calm, deadpan, matter-of-fact]'   # for a line the brisk tag rushes past the target pace
R, Y, G, CY, O_, PK, PU, B = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink', 'purple', 'blue'
# (caption text, spoken text or None, highlights {word: colour})
L = [
 ("If your toaster moves in with your neighbour, most people will immediately iron a lasagne.",
  "If your toaster moves in with your neighbor, most people will immediately iron a lasagna.", {"toaster": CY, "neighbour,": O_, "lasagne.": Y}),
 ("This is a mistake.", None, {"mistake.": R}),
 ("Instead, zip a pirate into a sleeping bag and whistle at the first lighthouse you see until it gets its trombone out.", None,
  {"pirate": PK, "lighthouse": CY, "trombone": Y}),
 ("You then play it to the nearest cactus, standing in a canoe.", None, {"cactus,": G, "canoe.": O_}),
 ("If the cactus claps, you are now the neighbour.", "If the cactus claps, you are now the neighbor.", {"claps,": G, "now": Y, "neighbour.": Y}),
 ("Your first task as the neighbour is to move the cow in your bath.", "Your first task as the neighbor is to move the cow in your bath.", {"cow": PK, "bath.": CY}),
 ("Most people will immediately ask the cow.", None, {"ask": O_}),
 ("This is a mistake.", None, {"mistake.": R}),
 ("Instead, butter the trombone and slide it under the first pyramid you see until a pharaoh hands you a ladder.", None,
  {"butter": Y, "pyramid": O_, "pharaoh": Y}),
 ("Climb it to the nearest cloud and swap it for an astronaut's pineapple.", None, {"cloud": CY, "pineapple.": Y}),
 ("If the astronaut sneezes, you are now the cow.", None, {"sneezes,": G, "now": Y, "cow.": Y}),
 ("Your first task as the cow is to get out of the bath.", None, {"out": O_}),
 ("Ride the pineapple down a volcano to the first wedding you see and object, loudly, in a snorkel.", None,
  {"volcano": R, "wedding": PK, "object,": O_, "snorkel.": CY}),
 ("The bride will hand you a toaster.", None, {"toaster.": CY}),
 ("Don't put anything in it.", None, {"in": PK}),
 ("It is not your toaster.", None, {"your": PK}),
 ("Post it to the nearest knight.", None, {"knight.": CY}),
 ("And just like that, your toaster moves back in.", None, {"back": Y}),
 ("Your neighbour now lives in the toaster.", "Your neighbor now lives in the toaster.", {"toaster.": CY}),
]
WPS = float(os.environ.get('WPS', 3.55))     # target pace of a sentence (spoken time, edges trimmed)


def dec(data):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def squeeze(a, keep=0.09, longer=0.12, thr_db=-40):
    """shorten every quiet run inside the clip (20 ms RMS below thr) that is longer than `longer` to `keep` seconds"""
    hop = int(0.01 * SR); n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 2) * hop] ** 2) + 1e-12) for i in range(n)])
    q = 20 * np.log10(rms) < thr_db
    nz = np.where(~q)[0]
    if len(nz) == 0: return a, 0.0
    first, last = nz[0], nz[-1]
    out, cut, pos, k = [], 0.0, 0, first
    while k <= last:
        if not q[k]: k += 1; continue
        j = k
        while j <= last and q[j]: j += 1
        g0, g1 = k * hop, j * hop
        if (g1 - g0) / SR > longer:
            m = g0 + ((g1 - g0) - int(keep * SR)) // 2          # keep the middle `keep` s of the gap
            out.append(a[pos:g0 + int(0.02 * SR)])               # speech up to the gap (+20 ms of its decay)
            out.append(a[m:m + int(keep * SR) - int(0.04 * SR)])
            pos = g1 - int(0.02 * SR)                            # 20 ms before the next word's onset
            cut += (g1 - g0) / SR - keep
        k = j
    out.append(a[pos:])
    return np.concatenate(out), cut


def shape(a, tempo, pitch=1.1):
    tmp = f'{OUT}/_tmp.wav'; sf.write(tmp, a, SR)
    af = f'asetrate={SR}*{pitch},aresample={SR},rubberband=tempo={tempo / pitch:.5f}:transients=crisp:detector=compound'
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', af, '-f', 'f32le', '-ac', '1', '-ar', '24000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


WH = None
def said_ok(a, text):
    global WH
    import re
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write(f'{OUT}/_chk.wav', a, 24000)
    segs, _ = WH.transcribe(f'{OUT}/_chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [re.sub(r"[^a-z0-9']", '', w) for w in t.lower().replace('neighbour', 'neighbor').replace('lasagne', 'lasagna').replace('knight', 'night').split()]
    h, w = n(' '.join(x.text for x in segs)), n(text)
    return [x for x in h if x] == [x for x in w if x]


def main():
    tts = OpenRouterTTS()
    lines = []
    tot_w = tot_d = 0
    for i, (text, speak, hl) in enumerate(L):
        say = speak or text
        words = len(text.split())
        target = WPS if words >= 6 else WPS * 0.92     # a four-word line ("This is a mistake.") a touch slower
        best = None
        def tryit(tag, take):
            nonlocal best
            a = trim(dec(tts.raw(O, tag + ' ' + say, take)), pad=0.02)   # (trim's pad is in 24 kHz samples: a few ms, harmless)
            s, cut = squeeze(a)
            d = len(s) / SR
            tempo = d * target / words
            score = abs(tempo - 1.15)
            cands.append((score, s, tempo, (tag == TAG2) * 10 + take, cut, d))
            if best is None or score < best[0]: best = cands[-1]
        cands = []
        for take in range(2): tryit(TAG, take)
        if best[2] < 1.0:                       # rushed: try the calm delivery too
            for take in range(2): tryit(TAG2, take)
        for c in sorted(cands, key=lambda c: c[0]) + ([] if len(cands) > 2 else []):
            _, s, tempo, take, cut, d = c
            tempo = min(max(tempo, 0.92), 1.5)
            o = trim(shape(s, tempo), pad=0.02)
            if said_ok(o, text): break
            print(f'    take {take} off-script, next')
        else:
            sys.exit(f'no take of line {i} says the script')
        p = f'{OUT}/line_{i:02d}.wav'; sf.write(p, o, 24000)
        dur = len(o) / 24000
        tot_w += words; tot_d += dur
        print(f'{i:2d} take {take} raw {d:5.2f}s (cut {cut:.2f}) tempo {tempo:.3f} -> {dur:5.2f}s {words / dur:4.2f} w/s  {text}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": TAG2 if take >= 10 else TAG, "pause": 0.2, "audio": p, "captions": caps})
    lines[-1]['pause'] = 0.0
    for k, v in {1: 0.05, 8: 0.12, 10: 0.1, 11: 0.1}.items(): lines[k]['pause'] = v   # these clips end on a long release: shorter gaps after them (whisper: 0.3-0.54 s heard)
    print(f'spoken {tot_w} words in {tot_d:.2f} s = {tot_w / tot_d:.2f} w/s; with pauses {0.1 + tot_d + 0.2 * (len(L) - 1):.2f} s')
    ep = {"id": "ep769", "number": 769, "title": "Your Toaster Moves In With Your Neighbour", "output": "TOAST769_YourToasterMovesInWithYourNeighbour.mp4",
          "tts": "openrouter", "youtube_title": "What to do if your toaster moves in with your neighbour",
          "tiktok_caption": "Which one are you: the neighbour or the cow?", "hashtags": "#Shorts #Relatable #Comedy #Animation",
          "thumbnail_text": "YOU ARE NOW THE COW", "description_question": "Which one are you: the neighbour or the cow?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-010_your_toaster_moves_in_with_your_neighbour.md",
          "reference": "original script UNH-010 (video-farm stories/scripts), RelatableDZack style at its pace (assets/youtube/WougJ0JXP4U)",
          "lead_in": 0.1, "tail": 0.75, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(EP, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', EP)


if __name__ == '__main__':
    main()
