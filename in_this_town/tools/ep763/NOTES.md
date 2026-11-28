# ep763: Load the Dishwasher in Five Easy Steps (UNH-004)

Script: `D:\Claude\crash-sandbox\stories\scripts\UNH-004_load_the_dishwasher_in_five_easy_steps.md`;
brief: `UNH-002-006_PRODUCTION_BRIEF.md` beside it. 9:16, 60 fps, 62.0 s (narration 61.998 s with a 2.45 s tail).

## Files
- `web/episodes/ep763.js`: the episode (sets, cast poses, shots, VFX, colour vs mono, ponlook finish).
- `web/engine/dishwasher763.js`: the dishwasher (white carcass, bottom-hinged stainless door, tub, sliding racks,
  tines, dial, display; uniform scale `k` 1 / 2 / 3.08 in the kitchen, 8 on the lawn, 14 = house-sized), the endless
  rack line, mug + coffee, stock pot, the fork (cyan handle for the colour beat), moon, fridge notes.
- `episodes/ep763_load_the_dishwasher.json`: 19 narrator lines (Antoni, ep751's voice block) + caption highlights.
- `tools/ep763/`: `mkspec.py` (writes the spec), `st.sh` (stills on the Intel graphics), `sheet.py` (tile stills),
  `mids.py` (one mid-time per shot), `mix.py` (sound + music -> `build/ep763/mix.wav`), `finish.py` (mux, master to
  -14 LUFS, audit, final sheet, copies to the take folder for finalize.py).
- Music: `D:\Claude\crash-sandbox\assets\music\load_the_dishwasher\bed_a.mp3` (Lyria pro, ~$0.08).
- Licences: `web/assets/polyfork/LICENCE_ep763.md`.

## Cast
Lead `farm_trend_street_boy` with an animated Alti Wyre face (bored / angry / grin / looks; the closing dead stare is
Alti "bored"); Mum `farm_classic_mom`, silent, with a coffee mug; the neighbour = the cat in a sweater (`punchy`); the
polite horse (`colton`) sits in the top rack. Villager models stay local (never committed, never uploaded).

## Debug
- `RENDER_QUERY="probe=1"` prints positions (lead, mum, racks, car, sofa, horse boxes) per still.
- `RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov"` (world units = metres x 3.4) overrides the camera.
- `notrail=1` hides the fork's ribbon trail.

## Gotchas found here
- The neighborhood kit's `night()` turned the ground black: lamps are my own PointLights instead.
- The fork trail rendered as a black quad until it had a normal attribute and `userData.noAO`; guard zero directions.
- The giant (k14) dishwasher's contents are only visible from in front and above the open door: a kit tree stands on
  the door ramp's left side, and the 9:16 frame is narrow (the car and sofa sit outside a centred frame). The
  "spotless" shot rolls the top rack out with the horse on it instead.
- `scipy` imports need `PYTHONPATH=D:/Claude/itt-renderer/.pylib`.
- `tools/music.py`'s budget counts the whole shared key since `_spend.json` start; pass `--budget` above the shared
  total (this video's song cost ~$0.08).

## Moodreel (preview, 15 fps)
55 shots in 61.9 s, mean 1.13 s, longest 2.47 s (the growth push-in); references: WougJ0JXP4U 21 shots / 20 s (mean
0.95 s, max 2.0 s), PWtIXobUd9E 10 shots / 20.7 s (mean 2.07 s, max 3.4 s). Held stretches: the two Mum stares (0.5 s
each, meant), the silent half-second hold before the hit (meant), the lead's POV of the giant dishwasher and Mum's
fork shot (given slow push-ins after the preview).
