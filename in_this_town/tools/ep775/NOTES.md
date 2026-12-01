# ep775: UNH-015 "You Need the Toilet During a Maths Test"

Script: crash-sandbox `stories/scripts/UNH-015_you_need_the_toilet_during_a_maths_test.md` (104 words, 16 pictures).
9:16, 60 fps, 32.4 s (1945 frames), plus a 16:9 with a blurred fill. Director `web/episodes/ep775.js`, props and VFX
`web/engine/toilet775.js`, credits `web/assets/polyfork/LICENCE_ep775.md`. No music (UNH rule since 2026-12-01).

## Pipeline

- `tools/ep775/narr.py`: the narration, Liam (ElevenLabs library voice TX3LPaxmHKxFdv7VOQHJ) on eleven-v4 via OpenRouter,
  native speed, "..." stripped -> `build/ep775/timeline.json`, `episodes/ep775_toilet_maths_test.json`.
  `tools/ep775/redo_line.py <i>` re-takes one line.
- Stills on the Intel graphics: `bash tools/ep771/st.sh ep775 0.5 <t...>`; sheets `python tools/ep769/sheet.py --ep ep775 <name> <cols> <t...>`.
  Debug (`RENDER_QUERY`): `clipchk=1` (warns `CLIP <t> <shot> ...`), `lineup=<deg>[,1]` (the cast on the teal backdrop,
  seated with `,1`), `dbgcam=x,y,z,lx,ly,lz,fov` (metres in the current set), and the `qn()` knobs in ep775.js.
- Brightness: `python tools/ep769/bright.py build/ep775/stills/*.jpg`; trims in `SHOTX` (exposure) / `SHOTK` (key) / `KEYS`.
- Frames: `bash tools/ep771/render_intel.sh ep775` (three workers on the Intel graphics, no gpu lock).
- Sound: `python tools/ep775/fetch.py` (clips from the ep771/772/769 caches), then `tools/ep775/mix.py` from a venv
  with numpy + scipy + soundfile that agree (this PC's Python has numpy 2.4 next to Manim's scipy for numpy 1.x).
- Finish: `python tools/ep775/finish.py`, then crash-sandbox `python tools/finalize.py you_need_the_toilet_during_a_maths_test
  --take recordings/you_need_the_toilet_during_a_maths_test/ep775 --recipe toilet --cuts 9x16,16x9`.
- Renders locally only: the joust crowd and classroom extras are villager models from `web/assets/models/local/acnh`
  (never committed, never uploaded, so no RunPod).

## Sets (ORG offsets, metres x S)

class [0,0], hall [300,0], sea [600,0], joust [900,0], moon [1200,0], teal backdrop [1500,0]. One shadow-casting
directional per set (KEYS), rims (RIM), hemi; the sea has a spot and its own caustics (`T5.causticify`, CAUSTIC uniforms).

## Gotchas found here

- The renderer's character caustics (`makeCharacter({caustic:true})` + env `causI`) whiten trendy avatars: keep `scaus` 0
  and put caustics on the set's materials with `causticify` (its own `customProgramCacheKey`).
- Lying poses: `root.rotation.order = 'YXZ'` (XYZ applies the x tilt last); `rs()` resets the order to XYZ.
- `K.easeInOutCubic` doesn't exist (a local `eio` does the job).
- Skinned Sketchfab models (the octopus, the stapler): drive the clip with a mixer at t, then bend chains with CCD IK
  after (`octoPost()` after `dressUp`); restore the rest pose every frame (workers render frames out of order).
- The diving helmet's face port: auto-detected direction, cut open with a discard cylinder in onBeforeCompile; rotate the
  helmet by `-atan2(port) - PI/2` so the port faces the face.
- The sea sand blew out (24-39% of pixels over 235) at albedo 1 with caustics 0.9: sand tinted 0.4/0.47/0.47, caustics 0.6.
- The clipping probe's desktop box reports 0.02 m for the seated lead whatever the desk or hand height: half the
  slab's thickness, an artefact of the axis-aligned box (the close stills show forearms resting on the top, knees below).
- The moon door shot is mostly black sky (L* ~17): deliberate; the walk shot is lifted with SHOTX.
