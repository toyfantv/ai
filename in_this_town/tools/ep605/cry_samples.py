#!/usr/bin/env python3
"""GHOST-05 (ep605): her crying as samples (ElevenLabs v3 through OpenRouter, voice laura, low), made once into
build/ep605/samples/cry_*.wav. tts.py's own `samples` would re-run every line, so this calls its TTS class directly."""
import os, sys, soundfile as sf
sys.path.insert(0, 'tools')
from tts import OpenRouterTTS, trim, SR
V = {'openrouter': {'model': 'elevenlabs/eleven-v3-conversational', 'voice': 'laura', 'pitch': 0.9, 'tempo': 0.95}}
S = {'cry_loud': ('Hhhuh... hhuhh... hhh... ohhh... hhhuh... hhh...', '[sobbing loudly, wailing, weeping in despair]'),
     'cry_soft': ('Hhh... hhh... mm... hhh... hhh...', '[crying softly, quiet sobbing, whimpering]'),
     'cry_whisper': ('hhh... hhh... mmh...', '[whispering, barely audible, faint sobbing breaths]')}
os.makedirs('build/ep605/samples', exist_ok=True)
t = OpenRouterTTS()
for n, (txt, tag) in S.items():
    p = f'build/ep605/samples/{n}.wav'
    if os.path.exists(p): continue
    a = trim(t.say(txt, 'ghost', V, tag)); sf.write(p, a, SR); print(n, round(len(a) / SR, 2), 's')
