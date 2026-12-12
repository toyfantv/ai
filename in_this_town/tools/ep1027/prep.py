"""ep1027 (remake of Secret Zone's "If You Are Playing Roblox And Suddenly You Hear A Voice Calling You...", YouTube Short
777wX305rCc, 62.2 s, 9:16): build/ep1027/timeline.json + orig.wav + the episode JSON.
The soundtrack is the Short's own audio, unchanged. Captions: the reference's phrase cards (white capitals), each on the
faster-whisper word time of its first word (video-farm assets/youtube/777wX305rCc/analysis/words.json)."""
import json, os, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/777wX305rCc'
EP = 'build/ep1027'
DUR = 62.22
W = json.load(open(f'{REF}/analysis/words.json', encoding='utf8'))
norm = lambda s: ''.join(c for c in s.lower() if c.isalnum())
# the reference's cards ("|" = one card); "dinnertime" is one word to whisper
CARDS = '''If you are playing Roblox|and suddenly you hear a voice calling you|pay attention|you need to quickly identify if the source|is a family member|or a mimicry event|First|check the timing|if your mother calls you from the kitchen during dinnertime|it is likely a normal situation|however if the voice comes from a room you know is empty|or at a time when you are home alone|do not answer|Second|under no circumstances should you respond to the first call|a human being will call you again with a different tone|or a louder voice if you do not answer|an entity will repeat your name|with the exact same pitch and timing|like a looped recording|if the voice does not change|stay silent|third|do not look toward the doorway|if you acknowledge the source of the sound by making eye contact|the manifestation becomes physical|keep your eyes on your screen|and lower the game volume|if you hear your name coming through your headphones|while the game is muted|leave the server|and turn off your device immediately|and finally|if the voice starts calling you|from right behind your chair|do not turn around|stay perfectly still|and wait until you hear the sound|of a door closing elsewhere in the house'''.split('|')
BIG = {'first', 'second', 'third', 'and finally'}
i, caps = 0, []
for c in CARDS:
    ws = c.split()
    for j, w in enumerate(ws):
        assert norm(W[i + j][0]) == norm(w), (w, W[i + j])
    text = c.upper().replace('DINNERTIME', 'DINNER TIME')
    caps.append({'text': text, 'start': round(W[i][1], 3), 'big': c.lower() in BIG}); i += len(ws)
assert i == len(W), (i, len(W))
caps[0]['start'] = 0.0
for a, b in zip(caps, caps[1:]): a['end'] = b['start']
caps[-1]['end'] = DUR
os.makedirs(EP, exist_ok=True)
json.dump({'lines': [], 'captions': [], 'chunks': caps, 'scenes': {}, 'duration': DUR, 'audio': 'orig.wav'}, open(f'{EP}/timeline.json', 'w'), indent=0)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{REF}/777wX305rCc.mp4', '-vn', '-ar', '48000', '-ac', '2', f'{EP}/orig.wav'], check=True)
text = ' '.join(w[0] for w in W)
json.dump({'id': 'ep1027', 'number': 1027, 'title': 'If You Hear A Voice Calling You', 'output': 'VOICE1027_IfYouHearAVoice.mp4',
           'tts': 'none (the original audio)', 'reference': 'YouTube 777wX305rCc (Secret Zone): remade beat for beat on its original soundtrack',
           'audio': f'{REF}/777wX305rCc.mp4', 'fps': 60, 'duration': DUR,
           'lines': [{'voice': 'narrator (original audio)', 'text': text}]},
          open('episodes/ep1027_if_you_hear_a_voice_calling_you.json', 'w', newline='\n'), indent=1)
for c in caps: print(f"{c['start']:6.2f}-{c['end']:6.2f} {'*' if c['big'] else ' '} {c['text']}")
