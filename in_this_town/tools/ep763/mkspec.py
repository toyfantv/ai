#!/usr/bin/env python3
"""ep763 (UNH-004 "Load the Dishwasher in Five Easy Steps"): writes episodes/ep763_load_the_dishwasher.json from the script's
narration. One caption chunk a word, the script's highlights: step numbers yellow, "mum" cyan, "bigger" red, "fork" cyan.
Pauses carry the script's silent beats (9.9-11.0, the climax 47.6-52.0) and the tail the silent button (58.1-60.3).
    python tools/ep763/mkspec.py
"""
import json, re

HL = {'one': 'yellow', 'two': 'yellow', 'three': 'yellow', 'four': 'yellow', 'eleven': 'yellow', 'b': 'yellow', 'five': 'yellow',
      'mum': 'cyan', 'fork': 'cyan', 'bigger': 'red', 'quieter': 'purple', 'neighbour': 'cyan', 'horse': 'purple', 'moon': 'yellow',
      'spotless': 'cyan', 'rack': 'cyan', 'street': 'cyan', 'counts': 'red', 'fit': 'red', 'that': None}
# (text, tag, pause after, words to highlight (lower, stripped); None = every word in HL that is a step word or listed)
L = [
    ("Step one: pull out the bottom rack.", "[calm, cheerful tutorial voice]", 0.12, ['one', 'rack']),
    ("Keep pulling until it reaches the neighbour. Say hello.", "[calm, cheerful tutorial voice]", 0.12, ['neighbour']),
    ("Step two: every plate must face your mum. She knows why.", "[calm, matter-of-fact]", 1.05, ['two', 'mum']),
    ("There is no step three.", "[calm, matter-of-fact]", 0.15, ['three']),
    ("Step four: cups go upside down. Not that upside down.", "[cheerful, then a little firm]", 0.2, ['four']),
    ("Careful. Every mistake makes the dishwasher bigger, and your mum quieter.", "[calm, slightly ominous]", 0.2, ['bigger', 'mum', 'quieter']),
    ("Step four again. The big pan doesn't fit.", "[patient, matter-of-fact]", 0.2, ['four', 'fit']),
    ("That counts.", "[flat, deadpan]", 0.3, ['counts']),
    ("Step eleven: load the sofa, the car, and one polite horse.", "[cheerful tutorial voice]", 0.15, ['eleven', 'horse']),
    ("He's done this before.", "[warm, matter-of-fact]", 0.2, []),
    ("The horse must also face your mum.", "[calm, matter-of-fact]", 0.3, ['mum']),
    ("Step B. There is still one fork.", "[quiet, serious]", 0.45, ['b', 'fork']),
    ("There is no room for the fork. There never is.", "[quiet, wistful]", 0.2, ['fork']),
    ("Throw it in from across the street.", "[confident, instructive]", 0.2, ['street']),
    ("Choose a cycle. Not that one.", "[calm, then firm]", 0.2, []),
    ("Press start. Stand behind the neighbour.", "[calm, a little urgent]", 4.15, ['neighbour']),
    ("Open the door. Everything is spotless.", "[calm, proud]", 0.15, ['spotless']),
    ("Even the neighbour. Even the moon.", "[calm, proud]", 0.25, ['moon']),
    ("Step five: Mum walks in.", "[quiet, ominous]", 0.0, ['five', 'mum']),
]
caps_all = []
lines = []
for text, tag, pause, hl in L:
    caps = []
    for w in text.split():
        k = re.sub(r"[^\w']", '', w).lower()
        if k in hl and HL.get(k):
            caps.append([w, [[w, HL[k]]]])
        else:
            caps.append([w])
    ln = {'text': text, 'tag': tag, 'pause': pause, 'captions': caps}
    if text.startswith('Throw it'):
        ln['speak'] = 'Throw it in... from across the street.'
        ln['tag'] = '[calm, unhurried, instructive]'
    if 'Step B' in text:
        ln['speak'] = 'Step B. ... There is still one fork.'
    lines.append(ln)
ep = json.load(open('episodes/ep751_nuclear_neighbour.json', encoding='utf8'))
spec = {
    'id': 'ep763', 'number': 763, 'title': 'Load the Dishwasher in Five Easy Steps', 'output': 'DISH763_LoadTheDishwasher.mp4',
    'tts': 'openrouter', 'youtube_title': 'How to load the dishwasher in five easy steps',
    'tiktok_caption': 'There is always one fork.', 'hashtags': '#Shorts #Relatable #Comedy #Animation',
    'thumbnail_text': 'THERE IS ALWAYS ONE FORK', 'reference': 'original script UNH-004 (video-farm stories/scripts), RelatableDZack style',
    'lead_in': 0.12, 'tail': 2.45, 'fps': 60, 'voices': ep['voices'], 'highlights': {}, 'lines': lines,
    'sound': {'key': 50, 'music_gain': 0.0, 'music': [], 'cues': []},
}
json.dump(spec, open('episodes/ep763_load_the_dishwasher.json', 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(sum(len(t.split()) for t, *_ in L), 'words')
