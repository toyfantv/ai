#!/usr/bin/env bash
# ODD-remake ep701 (How You Invented the Chair): frames -> video, OddTilt's original audio (WJrnb7Fj98g) at -14 LUFS,
# thumbnail, final 9:16 encode, into output/OddTilt_Remakes
set -uo pipefail
cd /d/Claude/itt-renderer/in_this_town
EP=ep701; DIR=output/OddTilt_Remakes; STEM=ODD_HowYouInventedTheChair
mkdir -p $DIR
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration']*60))")
n=$(ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'); echo "frames: $n of $N"; [ "$n" = "$N" ] || { echo "frame count is off"; exit 1; }
ffmpeg -y -loglevel error -framerate 60 -i build/$EP/frames/%05d.jpg -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p build/$EP/video_gpu.mp4 || exit 1
# the reference's own mix, a static gain to -14 LUFS and a limiter (no re-mixing)
A=build/$EP/ref_audio.wav
I=$(ffmpeg -hide_banner -nostats -i $A -af ebur128=peak=true -f null - 2>&1 | grep -A8 "Integrated loudness" | grep "I:" | tail -1 | awk '{print $2}')
G=$(python -c "print(round(-14.3 - ($I), 2))"); echo "reference audio $I LUFS -> gain $G dB"
RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]' node render.js thumb $EP "THE CHAIR" 2>&1 | grep -i error | grep -v 404
ffmpeg -y -loglevel error -i build/$EP/video_gpu.mp4 -i $A -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -profile:v high -r 60 -af "volume=${G}dB,alimiter=limit=0.89:attack=2:release=60:level=false,apad" -c:a aac -b:a 192k -ar 48000 \
  -t 35.6 -movflags +faststart "$DIR/$STEM.mp4" || exit 1
[ -f build/$EP/thumbnail.jpg ] && cp build/$EP/thumbnail.jpg "$DIR/${STEM}_thumbnail.jpg"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate:format=duration,size -of default=nw=1 "$DIR/$STEM.mp4"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af ebur128 -vn -f null - 2>&1 | grep -A3 "Integrated loudness" | grep "I:"
ffmpeg -y -loglevel error -i "$DIR/$STEM.mp4" -vf "fps=1.5,scale=220:-1,tile=9x6" -frames:v 1 build/$EP/final_sheet.png
