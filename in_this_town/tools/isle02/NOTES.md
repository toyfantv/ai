# isle02: I've Built This Bridge Eleven Times (ISLE-002, The Island That Keeps Me ep2)

Script: crash-sandbox `stories/scripts/ISLE-002_ive_built_this_bridge_eleven_times.md`; series bible `ISLE-000_series_bible.md`.
Same pipeline as ep1 (tools/isle01/NOTES.md): staged in three.js, rendered in Blender.

## Files
- `web/engine/isle.js` (added for ep2): `river()` (a carved channel patch with a world-space water ribbon that follows the
  slope), `tallies()`, `crowbar()`, `sledge()`, `clawHammer()`, `fireflyJar()`.
- `web/episodes/isle02.js`: the director: the timeline from the narration, 28 shots, the poses, the river + bridge rebuilt
  every morning and stripped at night (`plankState`), the splash points cache, the inserts' own stage (crowbar + nail, palms,
  pocket), the `?mask=1` pass, `?clipcheck=1` (logs villager/villager and villager/tent overlaps over the night).
- `episodes/isle02_bridge_eleven_times.json`: the spec. Narrator Antoni (min_tempo 0.9); the hook line pinned to
  `voice_samples/isle02/n00_hook.wav` (take 0 said "guilt").
- `tools/isle02/voices.py`: Brindle (TikTok en_us_006), the mayor's day tape with the "res-resident" skip and the cut copy,
  the night hum + "yes, yes." (TikTok en_uk_001), the up / down chimes. Whisper-checked: no "dot" anywhere.
- `tools/isle02/fetch.py`, `mix.py` (world sound only, no music), `finish_blender.py` (grade, ink burst, captions, master, 9:16).
- crash-sandbox `tools/blender/three_specs/isle02.py`: ep1's spec with the river water instead of the sea wave.

## Order
    node render.js stills isle02 0.5 <t...>; python tools/sheet.py build/isle02 build/isle02/sheet.jpg <t...>
    RENDER_QUERY=clipcheck=1 node render.js stills isle02 0.5 1        # CLIP 0 = nobody walks through anybody / a tent
    RENDER_QUERY=mask=1 node render.js stills isle02 1 44.99          # MASKP lines -> crash-sandbox shots/blender/isle02/full/masks (frame 2700)
    node render.js bake isle02 30
    (crash-sandbox) blender -b -P tools/blender/three_take.py -- <bake> tools/blender/three_specs/isle02.py shots/blender/isle02/full --save-only
    (crash-sandbox) python tools/blender/take_render.py isle02 --cloud     # then frames NNNN.png -> NNNNN.png
    python tools/isle02/fetch.py; PYTHONPATH=D:/Claude/itt-renderer/.pylib python tools/isle02/mix.py
    python tools/isle02/finish_blender.py
    (crash-sandbox) python tools/finalize.py island_that_keeps_me_ep2 --take recordings/island_that_keeps_me_ep2/isle02_blender --recipe isle --cuts 9x16

## New villagers (model ids in code only; never named on screen)
- Brindle = `rolf` (from ep1), Dot = `rosie` (ep1), the bug catcher = `flick` (with `flick_net`, a firefly jar).
- The night crew: `alli` (the alligator with the plank the lead grabs), `buzz` (the eagle with the sledgehammer),
  `apollo`, `keaton` (the eagle who walks into a palm), `del`, `drago`. None has an on-screen name.

## Gotchas found here
- `render.js stills <ep> <scale> t...`: the first number is the SCALE. Passing a time there renders nothing for it and leaves
  an old still on the sheet.
- The lead's grab aims at the alligator's position, so the villagers are posed before the lead (and again after): a cold
  render (the mask pass, a single still) otherwise puts the lead on the hill.
- Static cameras go through `W.clearCam(cam, target)`: a raycast that pulls the camera in front of any palm, tent or slope
  between it and its subject (three cameras had ended up inside a tent or behind a trunk).
- The night file starts on the river side of the tents (`-fwd`): from behind, it walked straight through the tent row.
