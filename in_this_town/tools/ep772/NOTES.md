# ep772: UNH-013 "Your Crush Sits Next to You at Lunch"

Script: crash-sandbox `stories/scripts/UNH-013_your_crush_sits_next_to_you_at_lunch.md` (103 words, 15 pictures).
9:16, 60 fps, 30.75 s (1845 frames), plus a 16:9 with a blurred fill. Director `web/episodes/ep772.js`, props and VFX
`web/engine/crush772.js`, credits `web/assets/polyfork/LICENCE_ep772.md`.

## Pipeline

- `tools/ep772/narr.py`: the narration, Liam (ElevenLabs library voice TX3LPaxmHKxFdv7VOQHJ) on eleven-v4 via OpenRouter,
  3.61 words/s -> `build/ep772/timeline.json`, `episodes/ep772_your_crush_at_lunch.json`.
- Stills on the Intel graphics: `bash tools/ep769/st.sh ep772 0.5 <t...>`, sheets `python tools/ep769/sheet.py --ep ep772 <name> <cols> <t...>`.
  Debug: `RENDER_QUERY='clipchk=1'` (clipping probe, warns `CLIP <t> <shot> ...`), `probe=1`, `c_<shot>=x,y,z,lx,ly,lz,fov`
  (camera override) and the `qn()` knobs in ep772.js.
- Frames: `bash tools/ep769/render_intel.sh ep772` (three workers on the Intel graphics, no gpu lock, ~45 min).
- Mix: `tools/ep772/mix.py` (needs numpy + scipy that agree: this PC's Python 3.11 had numpy 2.4 next to Manim's scipy
  built for numpy 1.x on 2026-12-01, so it ran from a private venv with numpy/scipy/soundfile).
- Finish: `python tools/ep772/finish.py`, then crash-sandbox `python tools/finalize.py your_crush_sits_next_to_you_at_lunch
  --take recordings/your_crush_sits_next_to_you_at_lunch/ep772 --recipe crush --cuts 9x16,16x9`.
- Renders locally only: the hall and prom extras are villager models from `web/assets/models/local/acnh` (never
  committed, never uploaded, so no RunPod).

## Sets (ORG offsets)

hall [0,0] (noon, 4 high windows on the left wall), corridor [300,0], teal backdrop [600,0], gym [900,0] (prom),
field [0,700] (the Polyfork Stadium kit at dusk). One shadow-casting directional per set (KEYS), rims, hemi.
The Stadium kit's `scene.glb` (65 MB preview, never read by `buildKit`) is not committed.

## Gotchas found here

- Polyfork school tables carry their own benches (`bench-plank-back`) and red `tray-mesh-l/r`: hide the trays, sit on
  the bench (no chairs).
- `wrap()` puts a model's userData on the inner group: copy it to the outer one (the polisher).
- Head boxes include hair: size the mascot's bird head from a fixed radius (`bdr`), not the box.
- What looked like the wizard's "striped hand" was the staff's grip seen end-on: shoot the pointing staff from the side.
- Blocky arms reaching toward a close camera fill a 9:16 frame: keep reach targets beside the body, cameras at medium
  distance (the lunch, hello, crown shots).
- The clipping probe reports villagers 6-9 m "below ground": a units artefact of the probe on their skinned meshes, not
  real (they sit on the benches in the stills).
