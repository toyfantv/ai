#!/usr/bin/env bash
# GHOST-03 (ep603): everything before frames, in order (CPU only). Run after any change to the spec's lines or pauses.
set -e
cd "$(dirname "$0")/../.."
EPJ=episodes/ep603_the_woman_who_warned_us.json
python tools/mkep.py episodes/specs/ep603.json $EPJ
python tools/tts.py $EPJ | tail -1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/caption_sync.py $EPJ | tail -1
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep603 0.25 0 >/dev/null 2>&1   # events.json
python tools/ep603_sound.py
python tools/mkep.py episodes/specs/ep603.json $EPJ
python - <<'PY'
import json
p='episodes/ep603_the_woman_who_warned_us.json'; d=json.load(open(p,encoding='utf8')); d['fps']=60
json.dump(d, open(p,'w',encoding='utf8'), indent=1, ensure_ascii=False)
PY
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/audio2.py $EPJ | tail -2
ffmpeg -hide_banner -i build/ep603/mix.wav -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume|Duration"
