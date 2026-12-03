#!/usr/bin/env bash
# Remake of the Pile To Palace short Ef3YVL6swSs "How a Fridge Becomes a Secret Door" (ep820): frames -> 60 fps video + the original audio (unchanged), QC, into output/PileToPalace_Remakes
set -uo pipefail
cd /d/Claude/itt-renderer/in_this_town
EP=ep820; DIR=output/PileToPalace_Remakes; STEM=PTP_HowAFridgeBecomesASecretDoor
mkdir -p $DIR
N=$(python -c "import json,math; print(math.ceil(json.load(open('build/$EP/timeline.json'))['duration']*60))")
if [ -d build/$EP/frames ] && [ ! -s build/$EP/video_gpu.mp4 ]; then   # a local render: frames -> video (RunPod fetches video_gpu.mp4 itself)
  n=$(ls build/$EP/frames | grep -c '^[0-9]*\.jpg$'); echo "frames: $n of $N"; [ "$n" = "$N" ] || { echo "frame count is off"; exit 1; }
  ffmpeg -y -loglevel error -framerate 60 -i build/$EP/frames/%05d.jpg -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p build/$EP/video_gpu.mp4 || exit 1
fi
echo "video frames: $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 build/$EP/video_gpu.mp4) of $N"
# the original soundtrack, every word and its timing: a static gain to -14 LUFS and a limiter
I=$(ffmpeg -hide_banner -nostats -i build/$EP/orig.wav -af ebur128=peak=true -f null - 2>&1 | grep -A8 "Integrated loudness" | grep "I:" | tail -1 | awk '{print $2}')
G=$(python -c "print(round(-14.3 - ($I), 2))"); echo "orig $I LUFS -> gain $G dB"
ffmpeg -y -loglevel error -i build/$EP/video_gpu.mp4 -i build/$EP/orig.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -profile:v high -r 60 -af "volume=${G}dB,alimiter=limit=0.82:attack=2:release=60:level=false,apad" -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart "$DIR/$STEM.mp4" || exit 1
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate:format=duration,size -of default=nw=1 "$DIR/$STEM.mp4"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -hide_banner -nostats -i "$DIR/$STEM.mp4" -af ebur128 -vn -f null - 2>&1 | grep -A3 "Integrated loudness" | grep "I:"
ffmpeg -y -loglevel error -i "$DIR/$STEM.mp4" -vf "fps=1,scale=216:-1,tile=11x4" -frames:v 1 build/$EP/final_sheet.jpg
# the take folder finalize.py reads (video-farm: finalize.py how_a_fridge_becomes_a_secret_door --take <it> --recipe odd --cuts 9x16)
mkdir -p build/$EP/take && cp "$DIR/$STEM.mp4" build/$EP/take/odd_9x16.mp4
