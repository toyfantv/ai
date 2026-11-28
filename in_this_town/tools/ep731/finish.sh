#!/usr/bin/env bash
# Remake of RelatableDZack WougJ0JXP4U (ep731, "What to do if your washing machine stole your car"):
# frames -> 60 fps video + the voice/sfx/music mix (tools/audio2.py, build/ep731/mix.wav), thumbnail, QC, into output/Relatable_Remakes.
# PYTHON = an interpreter with numpy<2 + scipy + soundfile for audio2.py (default: python).
set -uo pipefail
cd /d/Claude/itt-renderer/in_this_town
EP=ep731; DIR=output/Relatable_Remakes; STEM=WASH731_WashingMachineStoleYourCar; PY=${PYTHON:-python}
mkdir -p $DIR
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration']*60))")
n=$(ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'); echo "frames: $n of $N"; [ "$n" -ge "$((N - 1))" ] || { echo "frame count is off"; exit 1; }
ffmpeg -y -loglevel error -framerate 60 -i build/$EP/frames/%05d.jpg -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p build/$EP/video_gpu.mp4 || exit 1
[ -f build/$EP/mix.wav ] || $PY tools/audio2.py episodes/${EP}_washing_machine_stole_your_car.json || exit 1
# a static gain to -14 LUFS and a limiter (no loudnorm pumping)
I=$(ffmpeg -hide_banner -nostats -i build/$EP/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -A8 "Integrated loudness" | grep "I:" | tail -1 | awk '{print $2}')
G=$(python -c "print(round(-14.3 - ($I), 2))"); echo "mix $I LUFS -> gain $G dB"
ffmpeg -y -loglevel error -i build/$EP/video_gpu.mp4 -i build/$EP/mix.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -profile:v high -r 60 -af "volume=${G}dB,alimiter=limit=0.82:attack=2:release=60:level=false,apad" -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart "$DIR/$STEM.mp4" || exit 1
node render.js thumb $EP "IT STOLE MY CAR" >/dev/null 2>&1 && cp build/$EP/thumbnail.jpg "$DIR/${STEM}_thumbnail.jpg"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate:format=duration,size -of default=nw=1 "$DIR/$STEM.mp4"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af ebur128 -vn -f null - 2>&1 | grep -A3 "Integrated loudness" | grep "I:"
ffmpeg -y -loglevel error -i "$DIR/$STEM.mp4" -vf "fps=2,scale=216:-1,tile=8x6" -frames:v 1 build/$EP/final_sheet.jpg
