#!/usr/bin/env bash
# RULE-001 (ep401): frames -> video, mix, thumbnail, final encode, QC, into output/Rules_Shorts
set -uo pipefail
cd /d/Claude/itt-renderer/in_this_town
EP=ep401; EPJSON=episodes/ep401_never_answer_the_second_knock.json; DIR=output/Rules_Shorts; STEM=RULE001_NeverAnswerTheSecondKnock
mkdir -p $DIR
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration']*60))")
n=$(ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'); echo "frames: $n of $N"; [ "$n" = "$N" ] || { echo "frame count is off"; exit 1; }
ffmpeg -y -loglevel error -framerate 60 -i build/$EP/frames/%05d.jpg -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p build/$EP/video_gpu.mp4 || exit 1
PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/audio2.py $EPJSON | tail -1 || exit 1
# a static gain to -14 LUFS and a limiter (one-pass loudnorm would lift the quiet before the last knock)
I=$(ffmpeg -hide_banner -nostats -i build/$EP/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -A8 "Integrated loudness" | grep "I:" | tail -1 | awk '{print $2}')
G=$(python -c "print(round(-14.3 - ($I), 2))"); echo "mix $I LUFS -> gain $G dB"
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js thumb $EP "THE SECOND KNOCK"   # on the Intel graphics: no gpu lock needed
# 2>&1 | grep -i "error" | grep -v 404
ffmpeg -y -loglevel error -i build/$EP/video_gpu.mp4 -i build/$EP/mix.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -profile:v high -r 60 -af "volume=${G}dB,alimiter=limit=0.82:attack=2:release=60:level=false" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$DIR/$STEM.mp4" || exit 1
cp build/$EP/thumbnail.jpg "$DIR/${STEM}_thumbnail.jpg"
python tools/qc.py $EPJSON "$DIR/$STEM.mp4" local 2>&1 | grep -v Warning | tail -20
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate:format=duration,size -of default=nw=1 "$DIR/$STEM.mp4"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af ebur128 -vn -f null - 2>&1 | grep -A3 "Integrated loudness" | grep "I:"
