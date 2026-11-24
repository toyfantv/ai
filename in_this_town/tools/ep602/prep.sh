#!/usr/bin/env bash
# GHOST-02 (ep602): everything before frames, in order (CPU only). Run after any change to the spec's lines or pauses.
set -e
cd "$(dirname "$0")/../.."
EPJ=episodes/ep602_the_crying_woman.json
python tools/ep602/make_spec.py
python tools/mkep.py episodes/specs/ep602.json $EPJ
python tools/tts.py $EPJ | tail -1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/caption_sync.py $EPJ | tail -1
PYTHONPATH='C:/tools/Manim/Lib/site-packages' python tools/ep602/voicefx.py
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js stills ep602 0.25 0 >/dev/null 2>&1   # events.json
PYTHONPATH='C:/tools/Manim/Lib/site-packages' python tools/ep602_sound.py
python tools/mkep.py episodes/specs/ep602.json $EPJ
python - <<'PY'
import json
p='episodes/ep602_the_crying_woman.json'; d=json.load(open(p,encoding='utf8')); d['fps']=60
json.dump(d, open(p,'w',encoding='utf8'), indent=1, ensure_ascii=False)
PY
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/audio2.py $EPJ | tail -3
ffmpeg -hide_banner -i build/ep602/mix.wav -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume|Duration"
