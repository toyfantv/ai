#!/usr/bin/env python3
"""ep741 (What to do if your front door ends up on your roof): the soundtrack -> build/ep741/mix.wav.

The narration (build/ep741/narration.wav) on top; under it, a light pizzicato bed (APM "Mambo Lite", Roblox audio library)
that stops dead for the "mistake" freeze and comes back on "Instead"; Creator Store ProSoundEffects on the beats (the
director's events, build/ep741/events.json). Clips are fetched with crash-sandbox's rbx_fetch (cached in build/ep741/sfx).
No canned laughter, no klaxon horns, no anime yells; one meme sound (the record scratch on the freeze).
    python tools/ep741/sound.py
"""
import json, pathlib, subprocess, sys
import numpy as np, soundfile as sf

SR = 48000
D = pathlib.Path('build/ep741'); C = D / 'sfx'; C.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools/blender')
import rbx_fetch  # noqa: E402

E = json.load(open(D / 'events.json'))['events']; END = E['end']
IDS = {
    'music': 1841186424,     # Mambo Lite (APM): pizzicato, ukulele, maracas
    'creak': 9120838961,     # Wood Door Creak Squeak 4
    'swish': 9120718279,     # Whoosh Fast Swish By 1
    'throw': 9126283592,     # Wood Swish Ruler Whoosh Fast Movement In Air
    'scratch': 4705771670,   # Plot Twist Sound (Record Scratch)
    'boomd': 9125404320,     # Boom Impact Deep Distant Thumping Hits
    'clink': 9114597147,     # Glass Clinks 30
    'pour': 9117864897,      # Pour Liquid From Pitcher Pour Into Glass 2
    'cart': 9120264350,      # Tricycle Constant Various Speeds Big 2 (the cart's rattle)
    'grab': 9114785340,      # Hat Take Off 2 (the lamp taken)
    'riser': 1837834556,     # RISER - Digital Riser (APM)
    'boom': 9116892160,      # Metal Tank Impact Deep Metallic Boom 1
    'fridge': 9118124760,    # Refrigerator Door Open 2
}


def clip(name):
    ogg = C / f'{name}.bin'; wav = C / f'{name}.wav'
    if not wav.exists():
        if not ogg.exists():
            ogg.write_bytes(rbx_fetch.download(IDS[name], rbx_fetch.api_key()))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ogg), '-ar', str(SR), '-ac', '1', str(wav)], check=True)
    a, _ = sf.read(wav, dtype='float32'); return a


N = int((END + 0.05) * SR); bed = np.zeros(N, np.float32); fx = np.zeros(N, np.float32)


def put(buf, name, at, peak_db, src=0.0, length=None, fin=0.0, fout=0.05, rate=1.0):
    a = clip(name)[int(src * SR):]
    if rate != 1.0:
        a = np.interp(np.arange(0, len(a) - 1, rate), np.arange(len(a)), a).astype(np.float32)
    if length: a = a[:int(length * SR)]
    a = a.copy(); n = len(a)
    if fin > 0: k = min(n, int(fin * SR)); a[:k] *= np.linspace(0, 1, k)
    if fout > 0: k = min(n, int(fout * SR)); a[n - k:] *= np.linspace(1, 0, k)
    a *= 10 ** (peak_db / 20) / (np.max(np.abs(a)) + 1e-9)
    i = int(at * SR); j = min(N, i + n); buf[i:j] += a[:j - i]


# the bed: from frame 0 to the freeze; silent for the hold; back on "Instead"; thinned under the climax; out at the end
m = clip('music'); m = m / (np.max(np.abs(m)) + 1e-9)
m = np.trim_zeros(np.where(np.abs(m) < 1e-4, 0, m)); xf = int(0.08 * SR)   # an 11 s loop: tiled with short crossfades
while len(m) < 60 * SR:
    m = np.concatenate([m[:-xf], m[-xf:] * np.linspace(1, 0, xf) + m[:xf] * np.linspace(0, 1, xf), m[xf:len(m) - xf] if False else m[xf:]])
def bed_seg(a, b, src, fin, fout, g):
    seg = m[int(src * SR):int((src + b - a) * SR)].copy(); n = len(seg)
    if fin: k = int(fin * SR); seg[:k] *= np.linspace(0, 1, k)
    if fout: k = int(fout * SR); seg[n - k:] *= np.linspace(1, 0, k)
    bed[int(a * SR):int(a * SR) + n] += seg * g
g = 10 ** (-22 / 20)
bed_seg(0.0, E['mistake'], 0.0, 0.05, 0.03, g)                                   # stops dead on the freeze
bed_seg(E['instead'] + 0.05, E['become'], E['mistake'] + 0.2, 0.25, 0.4, g)
bed_seg(E['land'] + 0.3, END, E['become'] + 1.0, 0.6, 1.2, g)                    # after the climax's boom

# the beats
put(fx, 'creak', E['roof'] - 0.1, -17, src=3.3, length=1.5, fout=0.3)                   # the door on the roof, swinging
put(fx, 'swish', E['plumber'] - 0.15, -18, length=0.6)                           # the plumber pops up
put(fx, 'throw', E['mistake'] - 0.25, -14, length=0.5)                           # the phone flung
put(fx, 'scratch', E['mistake'] - 0.02, -13, src=0.48, length=0.8, fout=0.15)              # the freeze
put(fx, 'boomd', E['mistake'], -12, length=1.6, fout=0.5)
put(fx, 'clink', E['instead'] + 0.05, -15, length=0.8)                           # the glass appears (colour comes back)
put(fx, 'pour', E['pour'] + 0.25, -15, src=1.0, length=E['ride'] - E['pour'] - 0.45, fin=0.05, fout=0.3)
put(fx, 'cart', E['ride'] - 0.1, -19, length=E['pilot'] - E['ride'] + 0.2, fin=0.15, fout=0.4)
put(fx, 'grab', E['takes'] + 0.05, -16, length=0.6)                              # the pilot takes the lamp
put(fx, 'riser', E['become'] - 0.5, -14, src=10.0 - (E['climax'] - E['become'] + 0.5), length=E['climax'] - E['become'] + 0.5, fin=0.2, fout=0.03)
put(fx, 'boom', E['climax'], -9, src=0.45, length=2.4, fout=0.8)                           # you are now the Eiffel Tower
put(fx, 'boomd', E['climax'] + 0.02, -12, length=1.8, fout=0.6)
put(fx, 'fridge', E['open'] - 0.7, -13, src=0.0, length=1.6, fout=0.3)                   # the fridge door
put(fx, 'swish', E['jump'], -18, length=0.5)                                     # the neighbour's arms up

# the narration on top
v, sr = sf.read(D / 'narration.wav', dtype='float32')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = np.interp(np.arange(0, len(v), sr / SR), np.arange(len(v)), v).astype(np.float32)
v = v / (np.max(np.abs(v)) + 1e-9) * 10 ** (-3 / 20)
mix = np.zeros(N, np.float32); mix[:min(N, len(v))] += v[:N]
mix += bed + fx
mix /= max(1.0, np.max(np.abs(mix)) / 0.95)
sf.write(D / 'mix.wav', np.stack([mix, mix], 1), SR)
print(f'mix.wav {N / SR:.2f} s, peak {20 * np.log10(np.max(np.abs(mix))):.1f} dBFS')
