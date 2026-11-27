"""ODD-remake ep701 "How You Invented the Chair": build/ep701/timeline.json from the reference's own audio (no TTS).

The soundtrack is OddTilt's original audio (video-farm assets/youtube/WJrnb7Fj98g/orig.wav). Its words were
transcribed with faster-whisper (word times in tools/ep701/ref_words.json; "Congratulations!" from a medium.en pass on
the tail). Lines = the narrator's sentences, captions = one or two words each, timed to the words, the swear censored.
"""
import json, pathlib, shutil

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = pathlib.Path("D:/Claude/crash-sandbox/assets/youtube/WJrnb7Fj98g/orig.wav")
OUT = ROOT / "build" / "ep701"
DUR = 35.6

W = json.loads((ROOT / "tools" / "ep701" / "ref_words.json").read_text(encoding="utf-8"))
W = [w for w in W if w["s"] < 33.5] + [{"w": "Congratulations!", "s": 32.62, "e": 33.62}] + [w for w in W if w["s"] >= 33.5]

# sentences (start word index ranges by text) -> lines
SENT = [
    "Your ass hurts, so you, being a genius caveman, lug over a tree stump to sit on instead of the cold rock floor.",
    "It works, but it's way too wide and heavy, so you carve it into a flat platform with four legs.",
    "Clever!",
    "But your friend complains about falling off when he leans back, so you add a backrest.",
    "Except your friend still fucking complains it's too low!",
    "So you remove him and weld on an adjustable gas lift.",
    "But the hardwood still hurts your ass, so you strap a pillow to the seat.",
    "Now you can play Fortnite comfortably all day.",
    "Congratulations!",
    "You've invented the chair!",
]
lines, k = [], 0
for i, s in enumerate(SENT):
    n = len(s.split())
    ws = W[k:k + n]; k += n
    lines.append({"i": i, "role": "narrator", "text": s, "start": ws[0]["s"], "end": ws[-1]["e"], "file": None, "whisper": False, "fx": None})
assert k == len(W), (k, len(W))

# captions: pairs of short words, a word that ends a phrase stands alone
CENSOR = {"fucking": "F*CKING"}
HL = {"CAVEMAN,": "yellow", "STUMP": "yellow", "FOUR LEGS.": "yellow", "CLEVER!": "cyan", "BACKREST.": "yellow", "F*CKING": "red",
      "TOO LOW!": "red", "GAS LIFT.": "yellow", "PILLOW": "yellow", "FORTNITE": "cyan", "CONGRATULATIONS!": "cyan", "CHAIR!": "yellow", "ASS": "red", "ASS,": "red"}
caps, i = [], 0
while i < len(W):
    a = W[i]; txt = CENSOR.get(a["w"].lower(), a["w"].upper()); j = i + 1
    if j < len(W) and not a["w"][-1] in ",.!?" and len(txt) <= 6 and len(W[j]["w"]) <= 9 and W[j]["s"] - a["e"] < 0.25 and W[j]["w"].lower() not in CENSOR:
        txt += " " + W[j]["w"].upper(); j += 1
    caps.append({"text": txt, "start": a["s"], "end": W[j]["s"] if j < len(W) else DUR})
    i = j
for c in caps:
    hls = [[p, col] for p, col in HL.items() if p in c["text"].split() or p == c["text"]]
    c.update({"hl": "", "hls": hls or None, "color": "yellow"})
    # a caption leaves 0.6 s after its last word when a pause follows
    c["end"] = min(c["end"], c["start"] + 1.4)
# scenes = the reference's cuts
scenes = {str(n): t for n, t in enumerate([0.0, 3.3, 7.767, 10.867, 14.9, 19.733, 23.467, 25.8, 30.067, 33.4])}
OUT.mkdir(parents=True, exist_ok=True)
shutil.copyfile(REF, OUT / "ref_audio.wav")
(OUT / "timeline.json").write_text(json.dumps({"lines": lines, "captions": caps, "scenes": scenes, "duration": DUR, "audio": "ref_audio.wav"}, indent=1), encoding="utf-8")
print(len(lines), "lines", len(caps), "captions", "->", OUT / "timeline.json")
for c in caps: print(f'{c["start"]:6.2f} {c["text"]}')
