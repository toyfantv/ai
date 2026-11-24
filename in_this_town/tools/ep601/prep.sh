#!/usr/bin/env bash
# GHOST-01 (ep601): everything before frames, in order (CPU only). Run after any change to the spec's lines or pauses.
set -e
cd "$(dirname "$0")/../.."
EPJ=episodes/ep601_the_woman_with_no_face.json
python tools/mkep.py episodes/specs/ep601.json $EPJ
python tools/tts.py $EPJ | tail -1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/ep601/make_samples.py
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/caption_sync.py $EPJ | tail -1
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep601 0.25 0 >/dev/null 2>&1   # events.json
python tools/ep601_sound.py
python tools/mkep.py episodes/specs/ep601.json $EPJ
python - <<'PY'
import json
p='episodes/ep601_the_woman_with_no_face.json'; d=json.load(open(p,encoding='utf8')); d['fps']=60
json.dump(d, open(p,'w',encoding='utf8'), indent=1, ensure_ascii=False)
PY
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/audio2.py $EPJ | tail -2
ffmpeg -hide_banner -i build/ep601/mix.wav -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume|Duration"
