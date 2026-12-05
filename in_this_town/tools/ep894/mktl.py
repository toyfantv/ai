#!/usr/bin/env python3
"""ep894 "The Strange Spider from Spain" (video-farm stories/scripts/COM-002_the_strange_spider_from_spain.md): the
soundtrack is the source's own audio, unchanged (YouTube cdYe1zD0zrU, kkokkoramen "Spanish Is Easy... Right?"), so there is
no TTS: this writes build/ep894/timeline.json by hand from the word times (faster-whisper on the source, checked against
the source's own burnt-in captions; the song's phrases from its loudness onsets), the audio's 60 Hz envelope (the
spider's mouth), build/ep894/mix.wav (the source audio decoded, nothing else) and the episode JSON.
    python tools/ep894/mktl.py
"""
import json, pathlib, subprocess
import numpy as np

EP = 'ep894'
SRC = 'D:/Claude/crash-sandbox/assets/youtube/cdYe1zD0zrU/cdYe1zD0zrU.mp4'
D = pathlib.Path(f'build/{EP}'); D.mkdir(parents=True, exist_ok=True); (D / 'stills').mkdir(exist_ok=True)
SR = 48000
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vn', '-ac', '2', '-ar', str(SR), '-c:a', 'pcm_s24le', str(D / 'mix.wav')], check=True)
raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
DUR = round(len(raw) / SR, 3)
hop = SR // 60
env = np.array([np.sqrt(np.mean(raw[i:i + hop * 2] ** 2)) for i in range(0, len(raw), hop)])
env = np.clip((20 * np.log10(env + 1e-6) + 38) / 30, 0, 1)

Y, O, C = 'yellow', 'orange', 'cyan'
# (role, [(word, start, end, colour)]) ; the line spans its words
L = [
 ('leo', [('Spanish', 0.35, 0.62, None), ('is easy,', 0.62, 1.10, None), ('right?', 1.10, 1.70, None)]),
 ('leo', [('How do you', 3.64, 3.92, None), ('say', 3.92, 4.08, None), ('"tomorrow"', 4.08, 4.46, C), ('in Spanish?', 4.46, 5.20, None)]),
 ('spider', [('MAÑANA.', 6.55, 7.45, Y)]),
 ('leo', [('Morning?', 7.86, 8.55, C)]),
 ('spider', [('MAÑANA.', 8.70, 9.25, Y)]),
 ('leo', [('Spider?', 9.32, 9.95, C)]),
 ('spider', [('ARAÑA.', 10.18, 10.95, Y)]),
 ('leo', [('Scratches?', 11.04, 11.65, C)]),
 ('spider', [('ARAÑA.', 11.74, 12.55, Y)]),
 ('leo', [('Skill?', 12.66, 13.25, C)]),
 ('spider', [('MAÑA.', 13.36, 14.20, Y)]),
 ('leo', [('Spider web?', 14.36, 15.20, C)]),
 ('spider', [('TELARAÑA.', 15.26, 15.85, Y)]),
 ('leo', [('Strange?', 15.90, 16.55, C)]),
 ('spider', [('EXTRAÑA.', 16.64, 17.45, Y)]),
 ('leo', [('Spain?', 17.56, 18.20, C)]),
 ('spider', [('ESPAÑA.', 18.28, 19.00, Y)]),
 ('leo', [('Mountain?', 19.12, 19.70, C)]),
 ('spider', [('MONTAÑA.', 19.74, 20.65, Y)]),
 ('spider', [('Try', 20.80, 21.30, None), ('this.', 21.30, 22.00, O)]),
 ('leo', [('Tomorrow', 22.70, 23.05, None), ('morning,', 23.05, 23.70, None), ('the strange', 24.00, 24.45, None), ('spider', 24.45, 24.95, None),
          ('from Spain', 24.95, 25.50, None), ('skillfully', 25.55, 26.40, None), ('scratches', 26.40, 26.95, None), ('the spider web', 27.00, 27.85, None),
          ('on the', 27.85, 28.15, None), ('mountain.', 28.15, 28.60, None)]),
 ('spider', [('Mañana', 28.75, 29.45, Y), ('por la', 29.45, 29.80, None), ('mañana,', 29.80, 30.28, Y)]),
 ('spider', [('la extraña', 30.30, 30.95, Y), ('araña', 30.95, 31.45, Y), ('de España', 31.45, 31.95, Y)]),
 ('spider', [('araña', 32.00, 32.45, Y), ('con maña,', 32.45, 32.98, Y)]),
 ('spider', [('la telaraña', 33.00, 33.95, Y), ('de la', 33.95, 34.35, None), ('montaña.', 34.35, DUR, Y)]),
]
lines, caps, scenes = [], [], {}
for i, (role, ws) in enumerate(L):
    lines.append({'i': i, 'role': role, 'text': ' '.join(w[0] for w in ws), 'start': ws[0][1], 'end': ws[-1][2], 'file': None, 'whisper': False, 'fx': None})
    scenes[str(i)] = ws[0][1]
    for w, a, b, colr in ws:
        caps.append({'text': w, 'hl': '', 'hls': [['*', colr]] if colr else None, 'color': 'white', 'start': a, 'end': b})
# hold each caption until the next one starts when the gap is short (no flicker), never past 0.5 s of silence
for a, b in zip(caps, caps[1:]):
    if 0 < b['start'] - a['end'] < 0.5: a['end'] = b['start']
tl = {'lines': lines, 'captions': caps, 'scenes': scenes, 'duration': DUR, 'env': [round(float(x), 3) for x in env]}
json.dump(tl, open(D / 'timeline.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
ep = {'id': EP, 'number': 894, 'title': 'The Strange Spider from Spain', 'output': 'SPIDER894_TheStrangeSpiderFromSpain.mp4', 'tts': 'none',
      'youtube_title': 'Spanish is easy, right?', 'tiktok_caption': 'mañana, araña, maña, telaraña... 🕷️', 'hashtags': '#Shorts #Roblox #Animation #Spanish',
      'thumbnail_text': 'ARAÑA?!', 'description_question': 'Can you say it in one breath?',
      'script': 'D:/Claude/crash-sandbox/stories/scripts/COM-002_the_strange_spider_from_spain.md',
      'reference': "YouTube cdYe1zD0zrU (kkokkoramen, 'Spanish Is Easy... Right?'): its audio is the soundtrack, unchanged; its words are the story",
      'lead_in': 0.0, 'tail': 0.0, 'fps': 60, 'voices': {}, 'lines': [{'voice': l['role'], 'text': l['text']} for l in lines]}
json.dump(ep, open(f'episodes/{EP}_the_strange_spider_from_spain.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
print('duration', DUR, len(lines), 'lines', len(caps), 'captions', len(env), 'env samples')
