#!/usr/bin/env python3
"""Audition ElevenLabs library voices (premade, not clones) for the UNH-010 / UNH-011 narrator on eleven-v4 through
OpenRouter: the first two sentences of each script, native speed, a deadpan delivery tag. Writes
tools/ep769/voice_auditions/<name>_<A|B>.mp3 and prints OpenRouter's usage before / after (the key is never printed).
    python tools/ep769/audition.py [name ...]
"""
import json, os, sys, urllib.request
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, openrouter_key

OUT = 'tools/ep769/voice_auditions'; os.makedirs(OUT, exist_ok=True)
MODEL = 'elevenlabs/eleven-v4'
VOICES = {   # ElevenLabs default library voices (their own labels in brackets)
    'liam': 'TX3LPaxmHKxFdv7VOQHJ',    # young, articulate, American
    'chris': 'iP95p4xoKVk53GoZ742B',   # casual, conversational, American
    'will': 'bIHbv24MWmeRgasZH58o',    # young, friendly, American
    'roger': 'CwhRBWXzGAHq8TQ4Fs17',   # confident, laid-back, American
    'eric': 'cjVigY5qzO86Huf0OWal',    # smooth, American
}
TAG = '[deadpan, confident, matter-of-fact, brisk]'
TEXT = {'A': "If your toaster moves in with your neighbor, most people will immediately iron a lasagna. This is a mistake.",
        'B': "If there is a cow in your bath, most people will immediately ask the cow. This is a mistake."}


def usage():
    req = urllib.request.Request('https://openrouter.ai/api/v1/key', headers={'Authorization': f'Bearer {openrouter_key()}'})
    return float(json.load(urllib.request.urlopen(req, timeout=30))['data']['usage'])


def main():
    names = sys.argv[1:] or list(VOICES)
    u0 = usage(); print(f'usage before {u0:.4f}')
    tts = OpenRouterTTS()
    for n in names:
        for k, t in TEXT.items():
            data = tts.raw({'model': MODEL, 'voice': VOICES[n]}, TAG + ' ' + t, 0)
            open(f'{OUT}/{n}_{k}.mp3', 'wb').write(data)
            print('wrote', f'{OUT}/{n}_{k}.mp3', len(data))
    u1 = usage(); print(f'usage after {u1:.4f} (+{u1 - u0:.4f})')


if __name__ == '__main__':
    main()
