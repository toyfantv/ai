# ep766: Your Crush Looks Up in Ten Seconds (UNH-007)

Script: crash-sandbox `stories/scripts/UNH-007_your_crush_looks_up_in_ten_seconds.md`. Brief: `UNH-002-006_PRODUCTION_BRIEF.md`.

## Files
- `web/episodes/ep766.js`: the director (timeline from the narration words, 40 shots, poses, the butterflies' state machine,
  colour-vs-mono beats, the heart eclipse, the clipping probe and debug switches).
- `web/engine/crush766.js`: built-in props (bistro chairs / tables, the patio umbrella rig that snaps shut into a bell,
  the split-flap clock, the SWEET NOTHINGS label, the book, the iced drink, the league-table TV, the transfer form,
  clipboard, newspaper, whistle, the gull, the wave spray, the splash column, 40,000 instanced butterflies, the sky-text
  glyph sampler, the heart shadow caster and the heart corona pass).
- `episodes/ep766_your_crush_looks_up.json`: narration (Antoni, the ep751 narrator block) + word captions;
  `tools/ep766/mkjson.py` writes it, `place.py` fits the pauses to the script's start times, then `tools/tts.py`
  (cached) and `tools/caption_sync.py`.
- `tools/ep766/fetch.py` (Roblox audio into build/ep766/sfx), `mix.py` (sound + music -> build/ep766/mix.wav; reads
  build/ep766/events.json from a frames run), `finish.py` (encode + audit + the crash-sandbox take), `st.sh` (stills on
  the Intel graphics), `sheet.py`, `survey.sh` (one still per shot), `clip.sh` (the clipping probe).
- Music: Lyria 3 pro bed, crash-sandbox `assets/music/crush_looks_up/bed_a.mp3` ($0.08), tape-slowed in the mix (rate
  0.62 from "slow right down" to "Zero", a little duller), out for the silent climax, dipped for the fall.
- Model credits: `web/assets/polyfork/LICENCE_ep766.md`.

## Order
    node render.js stills ep766 0.5 <t...>          # or bash tools/ep766/st.sh 0.4 <t...>
    bash tools/ep766/survey.sh                       # one still per shot -> build/ep766/survey.jpg
    bash tools/ep766/clip.sh <t...>                  # CLIP lines: vertices inside seats / backs / tables / the pole / the bell
    STUDIO_OWNER=ep766 python tools/render_guarded.py ep766 --owner ep766 --studio leave
    python tools/ep766/fetch.py; PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/ep766/mix.py
    python tools/ep766/finish.py
    (crash-sandbox) python tools/finalize.py your_crush_looks_up_in_ten_seconds --take recordings/your_crush_looks_up_in_ten_seconds/ep766 --recipe crush --cuts 9x16,16x9

## Debug switches (URL params through RENDER_QUERY)
`cc=t:who,yaw,dist,h;...` two-angle close stills; `clipchk=1`; `dbgcam=x,y,z,lx,ly,lz,fov`; `off=hdr,lut,gtao,mono`;
`dbgpick=ndcX,ndcY` (raycast, skinned meshes skipped); `dbgfind=x,y,z,r` (flat meshes near a point); `dbgkids=1` +
`hide=i,j` / `hides=a-b` (hide scene / set children to bisect a stray object); `bf=<n>` butterflies; `o0x/o0y/o0z/o0ly/o0f`
frame-0 camera.

## Gotchas found here
- **Polyfork's cafe parasol has a skinned valance** (eight flap bones). After `pf()` clones it the skeleton binding is
  lost and the valance draws at the scene origin: an orange octagon floating on the terrace. Hide `isSkinnedMesh` children
  of cloned rigged props (found by bisecting the set's children with `hides=`; a raycast cannot see it, it skips skinned meshes).
- colormono's `scene.overrideMaterial` mask drew the alpha-tested, vertex-flapped butterflies as squares: ep766 swaps
  per-mesh black / white materials itself (`monoMask`), with butterfly variants that keep the alpha test and the flap shader.
- Shared temp vectors (`out` reused as an internal temp) and frame-to-frame state broke the purity of the butterfly paths:
  every position is a function of t only (renderAt runs 4 sub-frames per frame).
- Canvas textures drawn with Math.random differ between the three render workers: use a seeded generator.
- A `//` comment appended to a line by a patch commented out the assignment after it (the swirl centre): check
  one-line multi-statement edits.
- A raycast right after `updateMatrixWorld` and before props are placed uses stale matrices: update again before picking.
- The narrator's "First," came out as "Thirst" with the coach tag; the brisk tag's take reads "First" (whisper medium).
- The lead's "lean on something firm" elbow touches the pole by ~2 cm (the probe's `pole` 0.07-0.10 units); nothing visible.
- The probe's `back_*` volume (a 0.55 cylinder round the backrest) also catches the seated back legitimately (0.4):
  checked from the side and from behind (no pass-through).

## Render and final (402)
- **Render**: the whole video on the GTX through `render_guarded.py` (3583 frames, 57.2 min, 38 of them cooling pauses).
  The finer wave spray (thin velocity-stretched drops instead of white "eggs") came after much of that pass, so frames
  408-497, 1071-1471, 1576-1677, 2137-2222, 2315-2513 and 2580-3456 (1755 frames) were rendered again on the Intel graphics
  (the gpu lock was held by ep765, the GTX throttled at 139 MHz): `tools/ep766/fix_render.sh` (three
  `node render.js frames ep766 60 <from> <to> 1`, `<to>` exclusive, `RENDER_FRAMES_DIR=build/ep766/fix_frames
  RENDER_SAMPLES=4`), ~33 frames a minute together, ~55 min, swapped into build/ep766/frames (the old ones in
  `build/ep766/frames_old_spray`). A partial frames run rewrites events.json: the full run's copy is `events_full.json`
  (identical here).
- **Mix / finish**: mix.wav 59.71 s, pre-norm peak -3.2 dBFS; `finish.py`: -13.9 LUFS, -2.9 dBTP, 3583 frames, 59.72 s,
  9:16 1080x1920 and 16:9 1920x1080 at 60 fps, both decode clean. Contact sheet `build/ep766/final_sheet.jpg`.
- **Moodreel origin**: 38 cuts, mean shot 1.57 s; the two league-table TV shots hold 71-84 % (a still screen, the
  caption carries them). Report `build/ep766/origin/ORIGIN.md`.
- **Finals**: `recordings/finals/your_crush_looks_up_in_ten_seconds/your_crush_looks_up_in_ten_seconds_402_{9x16,16x9}.mp4`
  (+ Google Drive, Video Farm Finals).

## The crush's outfit: final 404 (402 superseded)
- **402 had her reading as wearing nothing**: farm_trend_coquette_girl's outfit is layered clothing that the avatar export
  leaves out, and what is left in her body textures is a near-white blouse, a faint plaid band and bare skin on the arms,
  thighs and shins, almost the colour of her skin. `coquetteOutfit()` in ep766.js repaints her body textures in the episode
  only (shared avatar files untouched; ep765's `plaidBottoms()` is the same idea): a soft pink cardigan (upper torso, upper
  arms; the blouse's ruffle detail kept as shading) over a cream camisole (the heart neckline), a rose plaid skirt (lower torso
  and thighs) and white knee socks over the bare shins. Her forearms and hands stay skin.
- **Knees together**: her thighs already sit at hip width (knee centres 1.18 apart, legs ~1.15-1.2 wide: `?kndbg=1`), so
  the knees touch at rest; turning the thighs inward more than ~0.03 rad pushes them into each other (0.12 = a fifth of a leg).
  `kn` (default 0.03, YXZ order, about the vertical) closes the bevel gap. Checked with the table hidden (`?notable=1`).
- **Re-render**: only the frames she is in. `?vis=1` logs a frustum test of her bounding box per frame (stills at scale 0.05,
  RENDER_SAMPLES=1, ~3.5 frame times a second): 1426 frames, 1480 with a 3-frame margin, in 10 ranges
  (`build/ep766/outfit_ranges.txt`). Rendered on the Intel graphics (the gpu lock held by ep767) with
  `tools/ep766/outfit_render.sh` into build/ep766/outfit_frames, then swapped in (the 402 frames in build/ep766/frames_402).
- The lead (farm_trend_tech_boy) has no bare patches: black jacket with grey sleeves, black trousers, sneakers; only face
  and hands are skin (checked front, back, both sides and the both-hands wave).
- Gotcha: `stills` always writes to build/ep766/stills (RENDER_FRAMES_DIR does not apply), so two stills runs at once
  overwrite each other's files of the same time.
- **Final 404**: the same mix (events unchanged); `finish.py`: -13.9 LUFS, -2.9 dBTP, 3583 frames, 59.72 s, both cuts clean.
  `recordings/finals/your_crush_looks_up_in_ten_seconds/your_crush_looks_up_in_ten_seconds_404_{9x16,16x9}.mp4` (+ Google
  Drive); 402 moved to `recordings/finals/_old/your_crush_looks_up_in_ten_seconds/`.
