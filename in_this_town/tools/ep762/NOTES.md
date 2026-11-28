# ep762: UNH-003 "In the Event of a Pop Quiz" (production notes)

Script: `D:\Claude\crash-sandbox\stories\scripts\UNH-003_in_the_event_of_a_pop_quiz.md` (shared brief
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, 61.28 s. Narration: Antoni (ep751's "narrator" block).

## Files

- `web/episodes/ep762.js`: the director (timeline from the narration words, one world as a pure function of t, 40 shots).
- `web/engine/popquiz762.js`: episode-only engine: the bus interior (`busInterior`, `CAB`), oxygen masks (`oxyMask`,
  `maskSwing`: a damped pendulum, pure in the age), cushions, quiz sheets, pilot's cap, aviators, EXIT badge, fruit
  slices, `skyDome` (Ponlai plates with soft edges + a graded zenith: nightglass `seaSky` showed a hard top seam), the
  island `sea` shader (waves, glint, foam, wake, landing ring), `popSets` (street, the Polyfork bus with folding
  wheels, the island school with the cafeteria block, its landing-pad roof and chasing lights, the cafeteria inside).
- `episodes/ep762_in_the_event_of_a_pop_quiz.json`: narration lines + caption highlights (`mkjson.py` writes it).
- `tools/ep762/`: `st.sh` (stills on the Intel graphics), `sheet.py`, `mix.py` (sound + music), `finish.py`
  (master, cuts, audit, take folder; `--preview` for the 12 fps preview), `place.py` (set measurements).

## How the world works

- `busAt(t)` is the whole flight as a pure function: street roll, the climb past the sun (`SUNDIR`, measured on the
  plates: yaw 310, elevation 23), cruise with turbulence, the barrel roll and the loop, an island-local bezier
  descent, the half-second freeze (`tw(t)` stops world time), touchdown, parked. The island sails on
  `islandAt(t)` and decelerates to a stop at `T.stopI`.
- The cabin is the bus transform + 2.5 up; cabin shots use the cabin's up vector (`W.up`), and the sun's shadow box
  follows `W.focus`, so the barrel roll and loop tilt the world in the windows while the passengers stay rigid.
- The cast is reparented per t (`into`): cabin, island, cafeteria. Measured lead: 5.03 tall, seat top 0.68.
- Masks: bus masks hang toward world down (roll-aware) with per-mask drop offsets; the cafeteria masks drop at
  `T.end + offset`, the same offsets as frame 0, so the last frame matches the first (the loop).
- Call `W.scene.updateMatrixWorld(true)` after moving the bus: `worldToLocal` on a stale cabin matrix placed the hug
  cushion 220 units away (fixed 2026-11-28).

## Gotchas

- `CAB` was first built for a 6-unit avatar: everything read oversized. Measure the avatar first (`measure`).
- The Polyfork bus's front is +z: rotated pi. The sea sits at y -2 (z-fighting with the lawns at 0).
- The energy dome must be gone before touchdown (it went dark and read as a black circle at the crystal frame).
- The villager models are local only: never commit or upload them, never name them.

## Ponlai (required, 2026-11-28)

- **Plates**: `web/assets/ponlai/fight_sky0..5.jpg` (six Ponlai sky/sea stills, 60 degrees apart, pitch 10, fov 54),
  drawn on every exterior and through every bus / cafeteria window by `skyDome()` in popquiz762.js: the `seaSky`
  idea (nightglass.js) with soft plate edges and a graded zenith, because `seaSky` showed a hard seam at the plates'
  top edge from the bus's climbing camera. Plate yaw offset 227 (`?plateoff=`): their sun lands at yaw 310,
  elevation 23, and the 3D sun (`SUNDIR`) matches it (the eclipse beat crosses it). The 3D sea in front is the
  episode's own shader (`sea()`), coloured to the plates' horizon.
- **ponlook.js finish on every shot** (setup in ep762.js): `heightFog(scene, { colour '#cddff0', density 0.0011,
  top 2, falloff 0.014 })` (a sea-level haze: thin above ~100 units, nothing inside the cabin);
  `installPonlai(ctx, { key 0.24, strength 0.4, maxEV 0.6, localTone { hinge 0.2, high 0.26, low 0.16, width 100 },
  shadowContrast { pivot 0.05, slope 0.1 }, lut { white [1, 0.995, 0.985], shadows tint [-0.004, 0.002, 0.012] sat 0.96,
  mids tint [0.004, 0.002, -0.002] sat 1.04, highs tint [0.01, 0.006, -0.006] sat 0.97, contrast 0.08 } })`.
  (Until 2026-11-28 the call passed ep501-style `fog` / `minEx` / `local` keys installPonlai ignores, and no LUT or
  height fog: fixed before the full render.)

## The final (2026-11-28)

- Rendered locally under the `gpu` lock (`render_guarded.py ep762`, 3677 frames, 60 fps, 4 sub-frames, 16:11-17:16).
  The dodo's cap / aviators were fixed after the GPU run had passed his shots: frames 1026-1320, 2148-2334 and
  2483-2523 were re-rendered on the Intel graphics (`RENDER_FRAMES_DIR=build/ep762/fix_frames`, 4 sub-frames) and
  copied over (they match the GPU frames' look).
- `PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/ep762/mix.py`, then `python tools/ep762/finish.py`:
  -14.0 LUFS, true peak -3.0 dBTP, 1080x1920 + 1920x1080, 60 fps, 3677 frames, 61.28 s, decodes clean.
- Moodreel `origin` on the final: 43 shots, mean 1.42 s, median 1.38 s, longest 2.65 s (references: WougJ0JXP4U 0.95 s,
  PWtIXobUd9E 2.07 s). The preview pass (33 detected shots, several 3-5 s merged stretches) led to nine extra cuts.
- Finals: crash-sandbox `recordings/finals/in_the_event_of_a_pop_quiz/in_the_event_of_a_pop_quiz_392_{9x16,16x9}.mp4`
  (+ Google Drive `Video Farm Finals`).
