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
- **GTAO (look.js) draws every mesh into its depth / normal buffer unless `userData.noAO`**, transparent or not: a
  see-through VFX shell becomes a solid surface for the AO. The dome's shell gave a black crescent along its edge (392,
  44.3-45.3 s): the dome, vortex and bolts are noAO now. The opposite case: the sea opts out in popquiz762's `sea()`, so
  GTAO saw the island mesh's submerged rim against empty depth and inked a thin dark arc through the water: ep762 puts
  the sea back in (`N.sea.userData.noAO = false`). Isolate post artifacts with `?domedbg=` (o all post off, g GTAO, b
  bloom, n Ponlai HDR, l LUT, i impact; f/b/a/s/w dome sides / additive / solid / wireframe) and `?hide=<W or N keys>`.
- heightFog's `fog_vertex` reads `transformed`, which three's sprite shader lacks: fogged sprites fail to compile. Sprites
  get `fog = false`. The smoke puffs never drew in 392 because of it; drawn, the landing ones float inside the cafeteria,
  so they stay off (`?puffs=1` turns them on).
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

## Review fixes -> final 393 (2026-11-28)

The user on 392: "fix the dome's dark crescent and the dodo's thumbs-up ... the dodo clips the bus seat, fix this and
avoid clipping in the future"; the coordinator added the ghosting check from ep761.

- **Dome crescent**: the cause was GTAO (above), not the shader (it is NaN-safe; a solid red dome still showed the black
  band until the post passes were off). Proof: `build/ep762/fix_dome.jpg` (44.2 / 44.5 / 44.8 / 45.0 / 45.3 s).
- **Thumbs-up**: the dodo's stubby wings can't make one, so `thumbGlove()` (ep762.js): a white cartoon glove (fist, four
  curled fingers, thumb up, nail, cuff) rides the aisle-side wingtip (`Hand_L` / `Hand_R`, whichever has the larger x,
  the same one every frame), knuckles to the dodoT camera, popping in with the cheer blend. He now turns toward the aisle
  (yaw 1.75, not 2.35 back over the seat) and dodoT shoots from the aisle (no seat back between). Proof:
  `build/ep762/thumb3.jpg`, `drv1.jpg` (21.3 / 21.7 s).
- **Seats** (`sitV`): each villager's seated depth is measured once in the sit pose (`v.sitBack`: tail / back behind the
  root, 1.1-1.75 units; `?dbgsit=1` prints it per height band) and the root is kept 0.06 in front of the seat back's
  face (`o.back`, a bench's by default, 0.64 for the driver's tilted back, `null` for the cafeteria's backless slabs),
  turned by the yaw. In 392 every villager's tail went through the back of their bench, and the dodo's through the
  driver's seat. The dodo is 3.5 units deep seated, more than the room between the driver's back and the wheel, so the
  driver's seat moved 0.5 back (`CAB.dBack`) and the wheel went lower, flatter and further forward (`CAB.wheel`
  (-3.9, 2.55, -17.3), `wheelTilt` -1.22): his beak passes over it, his belly clears it. The lead: 0.42 forward on the
  bench (calves were in the cushion front), 0.42 - dBack in the driver's seat, and in the cafeteria lifted 0.18,
  0.32 forward, hands 0.3 above the sheet. The cafeteria villagers sit 0.14 higher (they sank into the slab). pilotD
  reframed for the dodo's new place.
- **The probe** (`bash tools/ep762/clip.sh <t...>` = `?clipchk=1`): every bus / cafeteria character's skinned vertices
  against the seat cushions (0.12 sink allowed), backs, the row-0 barrier, the guard, the driver's seat, the wheel's
  torus and hub, the cafeteria slabs and tabletops. The sweep every 0.5 s over 0.5-61 s (`build/ep762/clip_sweep.log`)
  reports nothing but a 0.01 touch of the lead's elbow on the table edge. Two angles of every seated character:
  `build/ep762/fix_seats.jpg` (side / rear: alfonso, tangy, queenie, rolf, colton, the lead on the bus, the dodo driving,
  turned, the lead driving, the dodo in her seat). Use it on every seated scene in this renderer.
- **Ghosting** (the halo seen on ep761): Ponlai's local tone base is 16 taps on two rings (width and width / 2), not
  edge-aware, so shifted pale copies of dark silhouettes showed in the sky round them (diff map `h_cmp2.jpg`, left).
  ep762 patches its own HDR pass's shader (ponlook.js is shared): 24 taps on three rings, each weighted by how close
  its log luminance is to the pixel's (bilateral, sigma 0.8 stop). Proof: `build/ep762/fix_halo_crop.jpg` (100 %, 52 s,
  old / new). Others using ponlook.js on bright skies want the same change in ponlook.js itself.
- **Render (393)**: the whole video again (the local tone touches every frame). The `gpu` lock was held by two other
  sessions' long renders (ep765, then ep764, the GTX at 77 C), so the frames were rendered on the Intel graphics
  instead, no GTX use: three `node render.js frames ep762 60 <from> <to> 1` processes (`<to>` is exclusive) with
  `RENDER_FRAMES_DIR=build/ep762/frames RENDER_SAMPLES=4 RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]'`,
  about 50 frames a minute together, 75 min (the 392 frames are in `build/ep762/frames_392`). Same mix; `finish.py`:
  -14.0 LUFS, -3.0 dBTP, 3677 frames, 61.28 s, both cuts clean. Contact sheet `build/ep762/final_sheet.jpg`.
- Finals: `recordings/finals/in_the_event_of_a_pop_quiz/in_the_event_of_a_pop_quiz_393_{9x16,16x9}.mp4` (+ Google Drive);
  392 moved to `recordings/finals/_old/in_the_event_of_a_pop_quiz/`.
