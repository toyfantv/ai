#!/usr/bin/env python3
"""ep806 UNH-017 "A Pigeon Owes Me Twelve Dollars" (video-farm stories/scripts/UNH-017_a_pigeon_owes_me_twelve_dollars.md):
the narration. Brady J (ElevenLabs eVbXsk380msCd98VvvmQ) on eleven-v4 through OpenRouter, the man himself: furious, ranting,
shouting the capitals (the user, 2026-12-01). From tools/ep805/narr.py: pauses inside a line over 0.3 s cut to 0.14 s, the pace
taken up to WPS with ffmpeg atempo (at most x1.15, short shouts left native). Each line gets two or three takes with different
anger tags; every take is transcribed (off-script takes dropped) and the angriest clear one is kept: the highest spectral
centroid of the voiced frames (a shout is brighter) with a loudness-contrast bonus. Captions censor the swears with * (he says
them). "..." never reaches the TTS; the tags are never spoken (whisper checks each take against the script).
    python tools/ep806/narr.py
    python tools/tts.py episodes/ep806_a_pigeon_owes_me_twelve_dollars.json && python tools/caption_sync.py episodes/ep806_a_pigeon_owes_me_twelve_dollars.json
"""
import json, os, re, subprocess, sys, urllib.request
import numpy as np
import soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, openrouter_key

SR = 44100
MODEL, VOICE, TEMPO = 'elevenlabs/eleven-v4', 'eVbXsk380msCd98VvvmQ', 1.15
WPS = 3.35
JSON = 'episodes/ep806_a_pigeon_owes_me_twelve_dollars.json'
RANT = ['[angry, furious, ranting, fast-paced]', '[furious, exasperated, shouting, fast]', '[seething, angry, intense, quick]']
SHOUT = ['[shouting, furious, yelling]', '[screaming angrily, outraged]', '[shouting, enraged]']
R, Y, G, CY, O_, PK = 'red', 'yellow', 'green', 'cyan', 'orange', 'pink'
# (caption text, spoken text or None, highlights {caption word: colour}, tags, pause after)
L = [
 ("A pigeon owes me twelve dollars.", None, {"pigeon": CY, "twelve": Y, "dollars.": Y}, RANT, 0.12),
 ("TWELVE.", "TWELVE!", {"TWELVE.": R}, SHOUT, 0.2),
 ("I lent it to him outside a bank, like an idiot.", None, {"bank,": Y, "idiot.": R}, RANT, 0.12),
 ("So I followed that feathery little sh*t to his office.", "So I followed that feathery little shit to his office.", {"sh*t": R, "office.": CY}, RANT, 0.06),
 ("He has an OFFICE.", "He has an OFFICE!", {"OFFICE.": R}, SHOUT, 0.1),
 ("Forty floors, in a cloud.", None, {"Forty": Y, "cloud.": CY}, RANT, 0.1),
 ("His secretary is a goose.", None, {"goose.": Y}, RANT, 0.08),
 ("She said he can't see me now, but she could squeeze me in at three.", None, {"squeeze": PK, "three.": Y},
  ['[sarcastic, mocking, angry, fast]', '[bitter, mocking voice, ranting]', '[angry, sarcastic, quick]'], 0.06),
 ("HE'S A PIGEON.", "HE'S A PIGEON!", {"PIGEON.": R}, SHOUT, 0.2),
 ("So I kicked the door in, and he pulled a sword.", None, {"door": O_, "sword.": CY}, RANT, 0.06),
 ("A SWORD.", "A SWORD!", {"SWORD.": R}, SHOUT, 0.15),
 ("We fought across the boardroom, out the window, down the side of the building, and onto a passing whale.", None,
  {"boardroom,": Y, "window,": CY, "building,": O_, "whale.": CY}, ['[intense, angry, fast-paced, breathless]', '[furious, rapid, shouting]', '[angry, fast-paced]'], 0.15),
 ("Do NOT ask why the whale was passing.", None, {"NOT": R, "passing.": CY}, ['[threatening, angry, warning]', '[furious, warning, shouting]', '[angry, menacing]'], 0.2),
 ("I won. He paid me. In breadcrumbs. Twelve of them.", None, {"won.": G, "breadcrumbs.": Y, "Twelve": Y}, RANT, 0.12),
 ("And I ATE them, because I have no f*cking self-respect.", "And I ATE them, because I have no fucking self-respect.", {"ATE": R, "f*cking": R, "self-respect.": R},
  ['[shouting, furious, bitter]', '[angry, yelling, self-loathing]', '[furious, ranting, shouting]'], 0.0),
]


def usage():
    req = urllib.request.Request('https://openrouter.ai/api/v1/key', headers={'Authorization': f'Bearer {openrouter_key()}'})
    return float(json.load(urllib.request.urlopen(req, timeout=30))['data']['usage'])


def dec(data):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def squeeze(a, keep=0.14, longer=0.3, thr_db=-40):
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
    tmp = 'build/ep806/_n806tmp.wav'; sf.write(tmp, a, SR)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp, '-af', f'atempo={tempo:.5f}',
                          '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def anger(a):
    """brightness of the voiced frames (Hz) + loudness contrast: a shout scores higher than a calm read"""
    hop = 1024; fr = [a[i:i + 2048] for i in range(0, len(a) - 2048, hop)]
    if not fr: return 0.0
    F = np.fft.rfftfreq(2048, 1 / SR); w = np.hanning(2048)
    cs, es = [], []
    for x in fr:
        e = np.sqrt(np.mean(x ** 2)); es.append(e)
        if e < 0.03: continue
        m = np.abs(np.fft.rfft(x * w)); cs.append((F * m).sum() / (m.sum() + 1e-9))
    return float(np.median(cs) if cs else 0) + 2000 * float(np.percentile(es, 95))


WH = None
def said_ok(a, text):
    global WH
    from faster_whisper import WhisperModel
    WH = WH or WhisperModel('medium', device='cpu', compute_type='int8')
    sf.write('build/ep806/_n806chk.wav', a, SR)
    segs, _ = WH.transcribe('build/ep806/_n806chk.wav', language='en', condition_on_previous_text=False)
    n = lambda t: [x for x in (re.sub(r"[^a-z0-9]", '', w) for w in re.sub(r'\$\s*12', 'twelve dollars', t.lower()).replace('piggin', 'pigeon').replace('pidgeon', 'pigeon').replace('12', 'twelve').replace('40', 'forty').replace('3', 'three')
                               .replace('self respect', 'selfrespect').replace('bread crumbs', 'breadcrumbs').replace('board room', 'boardroom')
                               .replace('$', '').split()) if x]
    heard = ' '.join(x.text for x in segs).strip()
    ok = ''.join(n(heard)) == ''.join(n(text))
    if not ok: print('      heard:', heard)
    return ok


def main():
    out = 'build/ep806/narr'; os.makedirs(out, exist_ok=True)
    nar = {"openrouter": {"model": MODEL, "voice": VOICE, "pitch": 1.0, "tempo": 1.0}, "note":
           "Brady J (ElevenLabs, eVbXsk380msCd98VvvmQ) on eleven-v4 via OpenRouter, angry / shouting tags, the angriest of 2-3 on-script takes, atempo to 3.35 w/s (at most x1.15); tools/ep806/narr.py"}
    tts = OpenRouterTTS(); u0 = usage(); print(f'openrouter usage before {u0:.4f}')
    lines, tw, td = [], 0, 0.0
    only = {int(x) for x in sys.argv[1:]} if len(sys.argv) > 1 else None
    for i, (text, speak, hl, tags, pause) in enumerate(L):
        say = (speak or text).replace('...', ' ').replace('\u2026', ' ')
        words = len(text.split()); best = None
        for take, tag in enumerate(tags):
            a = squeeze(trim(dec(tts.raw(nar['openrouter'], tag + ' ' + say, take)), pad=0.02))
            nw = len(say.split()); tempo = 1.0 if nw < 4 else min(TEMPO, max(1.0, (len(a) / SR) * WPS / nw))
            o = stretch(a, tempo)
            if not said_ok(o, say):
                print(f'    take {take} off-script'); continue
            sc = anger(o); print(f'    take {take} {tag} anger {sc:.0f} x{tempo:.3f} {len(o) / SR:.2f}s')
            if best is None or sc > best[0]: best = (sc, take, tempo, o)
            if take >= 1 and best is not None and (only is None or i not in only): break   # two clear takes are enough
        if best is None: sys.exit(f'no take of line {i} says the script')
        sc, take, tempo, o = best
        p = f'{out}/line_{i:02d}.wav'; sf.write(p, o, SR)
        d = len(o) / SR; tw += words; td += d
        print(f'{i:2d} keep take {take} x{tempo:.3f} -> {d:5.2f}s {words / d:4.2f} w/s  {say}')
        caps = [[w, [[w, hl[w]]]] if w in hl else [w] for w in text.split()]
        lines.append({"text": text, "speak": say, "tag": tags[take], "pause": pause, "audio": p, "captions": caps})
    tot = 0.1 + td + sum(x['pause'] for x in lines) + 0.8
    print(f"ep806: {tw} words, {tw / td:.2f} w/s spoken, about {tot:.2f} s with pauses and tail")
    ep = {"id": "ep806", "number": 806, "title": "A Pigeon Owes Me Twelve Dollars", "output": "PIGEON806_APigeonOwesMeTwelveDollars.mp4", "tts": "openrouter",
          "youtube_title": "A pigeon owes me twelve dollars", "tiktok_caption": "Would you have taken the breadcrumbs?",
          "hashtags": "#Shorts #Animation #Comedy #Unhinged", "thumbnail_text": "HE PULLED A SWORD",
          "description_question": "Would you have taken the breadcrumbs?",
          "script": "D:/Claude/crash-sandbox/stories/scripts/UNH-017_a_pigeon_owes_me_twelve_dollars.md",
          "reference": "original script (video-farm UNH-017), free-form furious first-person rant (2026-12-01)",
          "lead_in": 0.1, "tail": 0.8, "fps": 60, "voices": {"narrator": nar}, "highlights": {}, "lines": lines,
          "sound": {"key": 50, "music_gain": 0.0, "music": [], "cues": []}}
    json.dump(ep, open(JSON, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print('wrote', JSON); u1 = usage(); print(f'openrouter usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
