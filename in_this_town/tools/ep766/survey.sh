#!/usr/bin/env bash
# survey.sh [scale]   one still near the middle of every shot -> build/ep766/survey.jpg (Intel graphics)
cd "$(dirname "$0")/../.."
SC=${1:-0.3}
TS="1.3 3.6 5.2 6.1 7.6 9.0 10.6 11.55 13.2 14.3 16.6 18.6 20.2 22.0 23.8 25.4 27.1 28.6 29.7 31.4 32.8 33.6 34.9 36.3 37.8 39.3 41.0 42.4 43.7 44.8 45.62 46.9 48.4 49.8 51.6 53.9 55.3 56.2 57.0 58.8"
bash tools/ep766/st.sh $SC $TS
python tools/ep766/sheet.py survey 8 $TS
