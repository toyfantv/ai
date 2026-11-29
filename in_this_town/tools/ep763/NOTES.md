# ep763: Load the Dishwasher in Five Easy Steps (UNH-004)

Script: `D:\Claude\crash-sandbox\stories\scripts\UNH-004_load_the_dishwasher_in_five_easy_steps.md`;
brief: `UNH-002-006_PRODUCTION_BRIEF.md` beside it. 9:16, 60 fps, 61.93 s (narration 61.927 s with a 2.25 s tail).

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

## Ponlai (required since 2026-11-28, added mid-production)
- Plates: `web/assets/ponlai/heart_dusk.jpg` (a Ponlai dusk sea plate: orange horizon band, sunset clouds, sun path on
  the sea), placed five times around the horizon (yaw -10, 62, 134, 206, 278; pitch -7, fov 46, aspect 1.6875; gain
  1.0 / 0.9) by `plateBand()` in `dishwasher763.js`: blended over the stage's dusk gradient and stars, fading out toward
  each plate's top, so up-looking shots (the fork's flight, the beam to the moon) keep the night sky. It shows through
  the kitchen windows (the sunset sea) and on the street's horizon.
- Finish: `heightFog(scene, { colour '#c99aa6', density 0.0011, top 6, falloff 0.04, far 2400 })` (sprites get
  `fog = false`: the patched chunk needs `transformed`), `installPonlai(ctx, { key 0.22, strength 0.4, localTone
  { hinge 0.18, high 0.24, low 0.16, width 90 }, lut { shadows tint [-0.012, 0, 0.016] sat 1.0, mids tint
  [0.006, 0.002, -0.006] sat 1.07, highs tint [0.014, 0.007, -0.01] sat 0.97, contrast 0.06 } })` on every shot, then
  the impact pass and colormono.
- Ghosting (the pale halo seen on ep761): the local tone's 16-tap ring base at radius `width` leaves pale copies of
  dark silhouettes (hair, the cat's sweater) on bright walls; with high 0.24 / low 0.16 they showed in 100% crops at
  9.37 / 26.2 / 61.2. First fix: high 0.1 / low 0.0. Final fix (ep762's, 7a5cd7a): the base made edge-aware in
  ep763's own HDR pass (the shader text replaced after installPonlai; ponlook.js untouched): 24 taps on three rings,
  each weighted by log-luminance similarity (sigma ~0.8 stop), so the local tone runs at full strength (0.24 / 0.16)
  with no ghosts; 100% crops old vs new at 9.37 / 26.2 / 61.2 in `build/ep763/halo2/`. `?oldlt=1` = the old base,
  `?lt=high,low,width` tries values; `pl.set({ localTone })` must carry `hinge` or the frame goes black (NaN).
- GTAO: the transparent VFX (vortex, beams, slashes, sparkle points) carry `userData.noAO` (else black bands).
- The grade's clarity 0.12 (was 0.3: a faint light rim along silhouettes, ep761's finding; 100% crops at 9.37 / 61.2 in
  `build/ep763/halo2/clar.jpg`); `?clar=` compares. ep761's other halo points don't apply here: one dusk plate for all
  five positions (no per-plate exposure bands), and `plateBand` already fades each plate's top into the stage sky.

## Clipping review (2026-11-28, before the full render)
`bash tools/ep763/clipcheck.sh <tag> <alt deg> <t...>` renders each moment as shot and from `alt` degrees round the
shot's look point (`?alt=&altY=&altF=`); `python tools/ep763/clipsheet.py <out> <t...>` tiles shot / +90 / -90.
Checked (three angles each): 0.65 rack grip, 1.95, 6.38 loading plates, 7.92 / 9.37 / 20.93 Mum's mug, 15.14 / 16.26
cups, 23.77 pot on the plates, 27.5 sofa, 28.1 car, 28.9 horse up the ramp, 30.36 / 31.61 / 32.84 horse seated in the
top rack, 37.39, 43.7 / 45.0 the dial, 47.0, 49.0, 50.3 beam (no dark rim), 51.6 lead crouched behind the cat, 53.8
horse rolled out, 55.2, 58.2 / 58.9 Mum on the ramp, 59.9 Mum at the basket, 61.2 the stare; gestures 5.0 / 5.4 (wave),
30.9 (the horse's nod), 59.3-60.6 (the fork turned round). Fixed: the right top-rack mug (giant racks) moved clear of
the horse; Mum stood 1.2 m from the basket so the fork floated beside her hand: she now stands within reach, the fork is
serving-size (2.2x) and the shot is side-on to her hand, the fork and the basket.
Second pass (after the halo fix, at 100%): Mum's avatar (`farm_classic_mom`) has classic shirt / pants shells
(UpperTorso3, LowerTorso2: 8-vertex boxes set forward of the body) and plain upper-arm boxes under the layered
sweater; with her mug arm raised they showed as pale slabs at her side, slats at the hem and a thin plank. Hidden in
ep763 (the shared asset untouched), the sweater drawn double-sided, and her long sleeves cut at the elbow (jointify
moves whole meshes, so the one-piece sleeve stayed on the upper arm and the bare forearm folded out of it). The mug is
held at a right-angled elbow and raised in front of her chin (a hand at the mouth folds the blocky arm past 120
degrees); the elbow pole is in her own frame. Three angles again at 1.95, 7.92, 9.37, 20.93, 31.61, 32.6, 58.2, 58.9,
59.9, 60.6, 61.2 (`build/ep763/clipM1.jpg`, `clipM2.jpg`).
Geometric probe (ep762's pattern): `bash tools/ep763/clip.sh <t...>` (`?clipchk=1`) prints every visible character's
worst depth into the top-rack mugs, the cat's core, the mug at Mum's mouth / the cup in the lead's hand and below the
floor or the giant door's ramp. It found the lead running through the cat (the straight line passed 0.09 m from his
centre) and his crouch 7 cm into the ground: he now runs round the cat via a waypoint, hides 10 cm further back and is
lifted by the crouch. All 30 contact moments (0.65 ... 61.2) read "none".

## Double-entendres (2026-11-28, scriptwriter skill 11b; marked (DE) in the script)
- L6 "Step four again. It's too big. It won't fit." (size / fit; over the stock pot alone).
- L16 "Open the door. A happy ending." (stock phrase; over the gleaming horse rolled out).
- L17 "Even the neighbour. Even the moon came... clean." (the pause reading; over the moon alone; spoken
  "came. ... Clean." so the TTS holds the gap, ~1.0 s).
All on the appliance and the chore; nothing on screen, nothing about the lead or his Mum. Only these three clips
re-generated (same Antoni block); transcripts checked with faster-whisper small (L6 2.95 wps, L16 2.79 wps).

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

## Final (2026-11-29)
`load_the_dishwasher_396_9x16.mp4` / `_16x9.mp4` (recordings/finals, Drive `Video Farm Finals`, and
`output/Relatable_Originals/DISH763_LoadTheDishwasher_*`): 61.93 s, 60 fps, -14.0 LUFS, -2.9 dBTP, decodes clean.
Rendered on the GTX 1060 under the gpu lock in 52 min (24.7 min of it cooling). Moodreel on the final: 59 cuts, mean
1.05 s, longest 3.07 s (the moon held for "came... clean", meant); four of the cuts are 0.05-0.2 s impact / flash
frames (10.5, 36.4, 44.0, 49.45). Between the references (WougJ0JXP4U mean 0.95 / max 2.0, PWtIXobUd9E 2.07 / 3.4).
