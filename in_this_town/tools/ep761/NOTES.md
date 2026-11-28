# ep761: What to Do If Homework Eats Your Dog (UNH-002)

Script: crash-sandbox `stories/scripts/UNH-002_homework_eats_your_dog.md`. Brief: `UNH-002-006_PRODUCTION_BRIEF.md`.

## Files
- `web/episodes/ep761.js`: the director (timeline from the narration words, 37 shots, poses, VFX, colour beats).
- `web/engine/homework761.js`: sets (bedroom, tub street, pear hills island, market, school road, classroom, corner) and
  built-in props (notebooks, sunglasses, top hat, A sticker, clock face, reins, pear hills).
- `episodes/ep761_homework_eats_your_dog.json`: narration (Antoni, the ep751 narrator block) + word captions;
  `tools/ep761/make_json.py [--fit]` writes it and fits the pauses to the script's start times.
- `tools/ep761/fetch.py` (Roblox audio into build/ep761/sfx), `mix.py` (sound + music -> build/ep761/mix.wav; reads
  build/ep761/events.json from a frames run), `finish.py` (encode + audit + the crash-sandbox take), `st.sh` (stills),
  `sheet.py`, `survey.sh` (one still per shot).
- Music: Lyria 2 pro bed, crash-sandbox `assets/music/homework_dog/bed_a.mp3` (about $0.08).

## Order
    node render.js stills ep761 0.5 <t...>          # blocking
    bash tools/ep761/survey.sh                       # one still per shot -> build/ep761/survey.jpg
    STUDIO_OWNER=ep761 python tools/render_guarded.py ep761 --owner ep761
    PYTHONPATH=.pylib python tools/ep761/mix.py
    python tools/ep761/finish.py

## Gotchas found here
- Alti Wyre faces only preload the forward gaze: ep761.js composes the 'down' gaze from the alti index layers itself.
- `lineWord(i, word)` for words that also occur earlier ("A" matched an earlier "a").
- Measure placements after `scene.updateMatrixWorld(true)`; pear B is reparented under a pivot (it rises), so its
  spots are raycast in world space (`W.surf`) and stored in the pivot frame.
- The farm dog's own scale is 3.4 already: multiply, don't overwrite.
- colormono `only:[...]`: a kept object behind another shows as a flat colour silhouette (the hat shot's camera is
  raised so the horse is never occluded).
- The fringe of farm_trend_emo_boy covers the Alti eyes: triangles below the brow line are cut in head-local space.
- Villagers are bipedal: "riding the smaller horse" is the lead sitting on a 0.6-scale horse villager's back.

## Ponlai (required, the user 2026-11-28)
- Plates: Ponlai's clear-day ring `web/assets/ponlai/fight_sky0..5.jpg` on `seaSky` (nightglass.js): yaw -i*60+49
  (their sun on ENV's sun), pitch 10, fov 54, 16:9, gain 1.0, sea '#2d649e', sky '#3c7ccf'; behind every exterior
  (street, pear hills, market, school road) and cropped into the bedroom window (fight_sky2) and the three classroom
  panes (fight_sky1..3). The stage sky and the old heart_morn cylinder (homework761.js skyPlate) are hidden.
- ponlook.js `installPonlai` on every shot: height fog density 0.0010 / falloff 0.02 / base 0, auto exposure key 0.24,
  strength 0.4, exposure 0.8..1.3, local tone 0.22, and a light LUT (cool shadows +0.012 b, warm highs, sat 1.04/1.05/1.0,
  contrast 0.08, a +0.08 chroma band on skin hues 32 deg).
