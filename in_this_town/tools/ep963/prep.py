"""ep963 (remake of Punchline Pending GX-u8wqvmUk "Who actually says yes?"): build/ep963/timeline.json + mix.wav.
The soundtrack is the original audio, unchanged. Captions are the reference's own chunks on the YouTube word times (swears with *).
`env` is the voice's loudness at 60 fps (0..1), which opens the speaking bird's beak.
    python tools/ep963/prep.py
"""
import json, os, shutil, wave
import numpy as np
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/GX-u8wqvmUk'; D = 'build/ep963'
# speaker (L Larry, K the lady, H the homie), start, end, [(caption start, text), ...]
LINES = [
 ('K', 0.50, 4.00, [(0.50, 'Excuse me,'), (0.95, 'would you mind'), (1.60, 'switching seats'), (2.40, 'with my husband'), (3.00, 'so we can'), (3.30, 'sit together?')]),
 ('L', 4.00, 4.85, [(4.00, '*sigh*')]),
 ('L', 4.85, 6.95, [(4.85, 'Maybe.'), (6.25, "Where's he sitting?")]),
 ('K', 7.00, 7.95, [(7.00, '32B.')]),
 ('L', 8.05, 9.40, [(8.05, 'Thir-'), (8.45, 'This is 8D.')]),
 ('K', 9.50, 10.15, [(9.50, 'Right.')]),
 ('L', 10.40, 12.35, [(10.40, 'And 32B'), (11.35, 'is a middle seat.')]),
 ('K', 12.45, 12.95, [(12.45, 'Yes.')]),
 ('L', 13.15, 15.10, [(13.15, 'Then no,'), (14.00, 'but thanks'), (14.50, 'for asking.')]),
 ('K', 15.20, 17.00, [(15.20, 'Seriously?'), (15.95, "It's just a seat.")]),
 ('L', 17.10, 19.10, [(17.10, 'Yeah, it'), (17.35, "doesn't sound like"), (18.05, 'you actually'), (18.40, 'feel that way.')]),
 ('K', 19.20, 22.25, [(19.20, 'We really'), (19.70, 'wanted to sit'), (20.25, 'together,'), (20.65, 'but the airline'), (21.25, 'separated us.')]),
 ('L', 22.35, 27.40, [(22.35, 'Did they?'), (23.05, 'Or did the airline'), (23.90, 'show you a'), (24.25, 'little map,'), (24.90, 'you clicked'), (25.35, 'skip seat selection,'), (26.20, 'and now somehow'), (26.80, "I'm involved?")]),
 ('K', 27.50, 29.40, [(27.50, "I'm just asking"), (28.10, 'you to move'), (28.55, '18 rows.')]),
 ('L', 29.45, 30.45, [(29.45, 'Into a'), (29.70, 'middle seat.')]),
 ('K', 30.55, 31.65, [(30.55, 'Just for'), (30.80, '4 hours.')]),
 ('L', 31.75, 33.80, [(31.75, "You're doing"), (32.05, 'a terrible job'), (32.70, 'making it'), (33.10, 'sound better.')]),
 ('K', 33.85, 35.55, [(33.85, "You'd still get"), (34.45, 'to the same place.')]),
 ('L', 35.60, 40.10, [(35.60, 'So does'), (35.95, 'checked luggage.'), (37.00, "Unless it's Frontier."), (38.20, "But I don't want"), (38.65, 'to sit down there'), (39.15, 'with the bags, either.')]),
 ('K', 40.20, 43.65, [(40.20, 'Wow.'), (40.60, "I didn't think"), (41.00, 'asking someone'), (41.55, 'to do something nice'), (42.30, 'would be'), (42.60, 'so difficult.')]),
 ('L', 43.75, 47.90, [(43.75, "It wasn't difficult."), (44.75, 'You asked,'), (45.40, 'I said no.'), (46.40, "We've actually"), (46.85, 'been done'), (47.30, 'for a while.')]),
 ('K', 48.00, 49.65, [(48.00, 'Most people'), (48.60, 'would switch,'), (49.20, 'you know.')]),
 ('L', 49.70, 53.25, [(49.70, "That's great."), (50.20, 'You know,'), (50.50, "there's 160"), (51.50, 'other people here.'), (52.45, "Why don't you"), (52.80, 'ask them?')]),
 ('K', 53.35, 56.90, [(53.35, 'But your seat'), (54.00, 'is next to mine,'), (54.80, 'and my husband'), (55.35, 'gets anxious'), (56.10, 'when we fly.')]),
 ('L', 56.95, 59.00, [(56.95, "Then why'd you"), (57.35, 'put him in 32B'), (58.45, 'alone?')]),
 ('K', 59.10, 60.15, [(59.10, "I didn't"), (59.50, 'put him there.')]),
 ('L', 60.25, 61.00, [(60.25, 'Neither did I.')]),
 ('K', 61.10, 62.60, [(61.10, 'Why are you'), (61.60, 'so selfish?')]),
 ('L', 62.75, 69.35, [(62.75, "You're asking me"), (63.60, 'to take'), (63.85, 'a worse seat'), (64.50, 'because you'), (65.00, "didn't buy"), (65.45, 'the seat you wanted,'), (66.40, "but I'm selfish?"), (67.50, 'Okay. Yeah.'), (68.40, "That's impressive, lady.")]),
 ('K', 69.45, 72.00, [(69.45, 'Whatever.'), (70.40, 'I just lost'), (70.85, 'more faith'), (71.35, 'in humanity.')]),
 ('L', 72.15, 76.60, [(72.15, "Why don't you ask"), (72.85, "whoever's sitting"), (73.40, 'next to your husband'), (74.25, 'to switch with you?'), (75.40, 'Or give him'), (75.80, 'a free upgrade.')]),
 ('K', 76.70, 79.35, [(76.70, 'What?'), (77.40, 'But then'), (78.15, "I'd have to sit"), (78.60, 'in the back.')]),
 ('L', 79.45, 81.65, [(79.45, 'Yeah, that\'s'), (79.85, 'what I thought.'), (80.50, 'Tell your husband'), (81.00, 'I said hi.')]),
 ('K', 81.70, 82.40, [(81.70, 'F*ck you.')]),
 ('L', 82.45, 83.50, [(82.45, 'Tell him'), (82.70, 'that, too.')]),
 ('H', 84.20, 86.80, [(84.20, "Ay, what's up, homie?"), (85.20, "That's me right there."), (86.10, "How you doin', bruh?")]),
 ('L', 86.85, 89.95, [(86.85, 'What?'), (87.15, 'Oh, yeah, good.'), (88.25, 'Wait, so'), (88.70, "you're..."), (89.00, "you're her husband?")]),
 ('H', 90.00, 92.65, [(90.00, "I'm what?"), (90.60, 'No.'), (91.15, "Who's husband?"), (92.00, "I ain't married.")]),
 ('L', 92.70, 93.70, [(92.70, "But you're"), (93.00, '8C, though.')]),
 ('H', 93.75, 96.90, [(93.75, 'Bro, yes.'), (94.90, "That's why I'm here."), (95.75, "That's me, bruh."), (96.30, '8C.')]),
 ('L', 97.90, 99.30, [(97.90, 'That b*tch'), (98.30, "wasn't even"), (98.60, 'sitting here.')]),
]
CLS = {'L': 'spL', 'K': 'spK', 'H': 'spH'}
w = wave.open(f'{REF}/orig.wav'); sr, n = w.getframerate(), w.getnframes()
a = np.frombuffer(w.readframes(n), '<i2').reshape(-1, w.getnchannels()).astype(np.float32).mean(1) / 32768; dur = n / sr
nf = int(np.ceil(dur * 60)); env = []
for i in range(nf):
    c = int((i / 60) * sr); s = a[max(0, c - sr // 55):c + sr // 55]; env.append(float(np.sqrt((s * s).mean() + 1e-9)) if len(s) else 0)
env = np.array(env); floor = np.percentile(env, 12); top = np.percentile(env, 96); env = np.clip((env - floor * 1.6) / (top - floor * 1.6), 0, 1) ** 0.75
caps = []
for k, (sp, s, e, ch) in enumerate(LINES):
    for i, (t, tx) in enumerate(ch):
        t1 = ch[i + 1][0] if i + 1 < len(ch) else min(e + 0.25, LINES[k + 1][1] if k + 1 < len(LINES) else e + 0.5)
        tx = tx if tx.startswith('*') else tx
        caps.append({'text': tx.upper(), 'start': t, 'end': round(t1, 3), 'hl': '*', 'hls': [['*', CLS[sp]]], 'color': CLS[sp]})
os.makedirs(D, exist_ok=True)
json.dump({'lines': [{'i': i, 'role': sp, 'text': ' '.join(t for _, t in ch), 'start': s, 'end': e, 'file': None} for i, (sp, s, e, ch) in enumerate(LINES)],
           'captions': caps, 'scenes': {}, 'duration': round(dur, 3), 'audio': 'mix.wav', 'env': [round(float(x), 2) for x in env]}, open(f'{D}/timeline.json', 'w', encoding='utf8'), ensure_ascii=False)
shutil.copy(f'{REF}/orig.wav', f'{D}/mix.wav')
print(len(LINES), 'lines', len(caps), 'captions', round(dur, 3), 's', 'env floor/top', floor, top, 'mean', env.mean())
# what sounds outside every line (cabin bed? music?) and the last seconds
for s in np.arange(0, dur, 1): pass
print('tail', [round(float(x), 2) for x in env[int(96.5 * 60)::15]])
