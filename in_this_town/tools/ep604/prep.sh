#!/usr/bin/env bash
# GHOST-04 (ep604): everything before frames, in order (CPU + Intel graphics). Run after any change to the spec's lines or pauses.
set -e
cd "$(dirname "$0")/../.."
EPJ=episodes/ep604_the_passenger_in_white.json
python tools/mkep.py episodes/specs/ep604.json $EPJ
python tools/tts.py $EPJ | tail -1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/caption_sync.py $EPJ | tail -1
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep604 0.25 0 >/dev/null 2>&1   # events.json
python tools/ep604_sound.py
python tools/mkep.py episodes/specs/ep604.json $EPJ
python tools/tts.py $EPJ | tail -1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/caption_sync.py $EPJ | tail -1
python - <<'PY'
import json
p='episodes/ep604_the_passenger_in_white.json'; d=json.load(open(p,encoding='utf8')); d['fps']=60
json.dump(d, open(p,'w',encoding='utf8'), indent=1, ensure_ascii=False)
PY
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/audio2.py $EPJ | tail -2
python tools/ep604_mix.py
