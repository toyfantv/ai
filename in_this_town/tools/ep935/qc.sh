#!/usr/bin/env bash
# qc.sh: frame-by-frame strips (24 frames each) round the fast moves -> build/ep935/q1.jpg, q2.jpg
cd "$(dirname "$0")/../.."; D=build/ep935; V=output/OddTilt_Remakes/ODD_PaintingSecretDoor.mp4
i=0; for t in 0.45 8.8 15.9 18.98 37.85 41.2; do i=$((i+1)); ffmpeg -y -loglevel error -ss $t -i $V -frames:v 1 -vf "scale=170:-1,tile=12x2" $D/q_$i.jpg; done
ffmpeg -y -loglevel error -i $D/q_1.jpg -i $D/q_2.jpg -i $D/q_3.jpg -filter_complex vstack=3 $D/q1.jpg
ffmpeg -y -loglevel error -i $D/q_4.jpg -i $D/q_5.jpg -i $D/q_6.jpg -filter_complex vstack=3 $D/q2.jpg
