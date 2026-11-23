#!/usr/bin/env bash
# RULE-001 (ep401): the Ponlai plates. Waits for the gpu lock, renders five stills and the pier clip, releases, converts.
set -u
cd D:/Claude/crash-sandbox
export STUDIO_OWNER=rule-001
python tools/studio_lock.py acquire rule-001 --lock gpu --wait 14400 --note "RULE-001 Ponlai plates" || exit 1
P="python tools/ponlai.py"; C="--preset midnight --weather fair --polar 88.6 --dist 130 --height 3.2 --lead 40 --q camera=free"
R=D:/Claude/itt-renderer/in_this_town
for spec in "rule_n0 0 204 5 54" "rule_n1 0 270 5 54" "rule_n2 0 138 5 54" "rule_s0 180 204 5 54" "rule_d0 0 204 -36 60"; do
  set -- $spec
  $P still $1 --format 2560x1440 $C --az $2 --turn $3 --pitch $4 --fov $5 2>&1 | tail -3
  python tools/studio_lock.py beat rule-001 --lock gpu >/dev/null
  [ -f shots/ponlai/$1.png ] && ffmpeg -y -loglevel error -i shots/ponlai/$1.png -q:v 2 $R/web/assets/ponlai/$1.jpg
done
( while sleep 240; do python tools/studio_lock.py beat rule-001 --lock gpu >/dev/null; done ) & BEAT=$!
$P clip rule_pier --format 9x16 $C --az 0 --turn 204 --pitch 4 --fov 62 --seconds 4.8 --fps 60 --move still 2>&1 | tail -4
kill $BEAT 2>/dev/null
python tools/studio_lock.py release rule-001 --lock gpu
mkdir -p $R/build/ep401/plates/pier
n=0; for f in shots/ponlai/rule_pier/*.png; do ffmpeg -y -loglevel error -i "$f" -q:v 2 "$R/build/ep401/plates/pier/$(basename "${f%.png}").jpg" && n=$((n+1)); done
echo "{\"frames\": $n}" > $R/build/ep401/plates/pier/count.json
echo "DONE frames=$n"; ls -la $R/web/assets/ponlai/ | grep rule
