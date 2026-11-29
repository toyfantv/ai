# isle01: Today Is My First Day on This Island (ISLE-001, The Island That Keeps Me ep1)

Script: crash-sandbox `stories/scripts/ISLE-001_today_is_my_first_day_on_this_island.md`; series bible `ISLE-000_series_bible.md`.
Style: Flicky (crash-sandbox `docs/styles/flicky.md`).

## Files
- `web/engine/isle.js`: the series kit, shared by every ISLE episode:
  - the island (isles.js), the faces, the lead (an R6 in an ushanka and puffer, Flicky flat / emoji face);
  - props: the lei, the ticket, the PA horn, the debt noticeboard with the posters + TOY FAN TV card, the feather;
  - places: the tent on its deck, the cemetery (graves numbered so 41 and 42 sit front left), the owl's eyes, the
    lantern, the bridge.
- `web/episodes/isle01.js`: the director. It has the timeline from the narration, 21 shots, the poses, the wave (a
  shader curl sheet + spray points), toon blood, the vfxkit impact pass on the rock hit, Ponlai (seaSky rings
  `isle_day*` / `isle_dusk*` / `isle_night*` with fallbacks, height fog, installPonlai per set), and the `?mask=1`
  pass.
- `episodes/isle01_first_day.json`: the spec. The narrator is Antoni (the ep765 block). Dot is TikTok en_us_001; the
  mayor is TikTok en_uk_001 through a PA filter (`voice_samples/isle01/`, the `audio` per line).
- `tools/isle01/fetch.py`, `mix.py`, `finish.py`: the sound, the mix, the Flicky finish + encode + audit + take folder.
- Music: Lyria 3 pro, crash-sandbox `assets/music/isle01/day_bed.mp3`, `night_bed.mp3` ($0.16).

## Order
    node render.js stills isle01 0.5 <t...>; python tools/sheet.py build/isle01 build/isle01/sheet.jpg <t...>
    RENDER_QUERY=mask=1 node render.js stills isle01 1 32.99   # then MASKP lines -> crash-sandbox shots/blender/isle01/full/masks
    STUDIO_OWNER=isle01 python tools/render_guarded.py isle01 --owner isle01      # LOCAL ONLY (ripped models)
    python tools/isle01/fetch.py; PYTHONPATH='C:\tools\Manim\Lib\site-packages' python tools/isle01/mix.py
    python tools/isle01/finish.py
    (crash-sandbox) python tools/finalize.py island_that_keeps_me_ep1 --take recordings/island_that_keeps_me_ep1/isle01 --recipe isle --cuts 9x16,16x9

## Decisions (made with the user away, 2026-11-28; for review)
- **three.js r187**: only for `isle*` episodes (and `?three=next`). Every other episode stays on r170, so nothing
  in flight changed. The GTAO hooks work on both versions.
- **Rendered in Blender (the user, 2026-11-28: "actually use blender instead, based on your learnings from the flicky video")**,
  staged in three.js the way the Flicky test was staged in Studio:
  - `node render.js bake isle01 30` (web/engine/blendbake.js) writes build/isle01/bake/: scene.glb with every moving node keyed per
    frame, plus bake.json with the camera, the lights, the face / eye swaps, the wave and spray caches and the captions;
  - crash-sandbox `tools/blender/three_take.py` rebuilds it in Blender; `tools/blender/three_specs/isle01.py` lights it per set:
    - a warm low sun as the one key on the beach and plaza;
    - a flat light from above in the sepia tent;
    - a moon rim at night, the lantern the only warm light;
    - an AgX contrast look, a glossy rippled sea, the wave's foam ramp, spray points, dust in the sun, f/2.2;
  - EEVEE locally, about 3.5 s a frame at 1080x1920, 30 fps. The ripped models never leave this PC;
  - `tools/isle01/finish_blender.py`: the grade, the ink burst (the ?mask=1 mask at 32.99), the Gochi Hand captions, the
    master, both cuts and the take folder `isle01_blender`.
- **The mayor is the raccoon (the user, 2026-11-28: "the mayor should be Tom Nook, not Blathers")**:
  - the dump's special character `sp_rco` (acvillager), never named on screen;
  - in ep1 he stands on a branch in the night trees, his body darkened so only his masked eyes read;
  - the feather became a leaf (`leaf()` in isle.js), on the board and falling onto grave 41;
  - the owl's "hoo" became a low "hm-hm" chuckle (mix.py `chuckle()`);
  - the bible's clue ladder and reveal were rewritten for him: the storeroom of hats, the getaway-package display model.
- (superseded) **three.js over Blender**: the Flicky beats this episode needs all work here:
  - the warm / sepia / night grade, halation and grain are ffmpeg post (flicky_grade.py), the same as the Blender
    test's;
  - the ink burst's character mask comes from the renderer's own ID pass (`?mask=1`), in take_masks.py's format;
  - the episode is outdoors, so there's no window beam or gobo to need Blender's volumes.

  Blender stays the option for an interior-heavy episode.
- **The lead (the user, 2026-11-28: "use a different blocky r15 avatar ... more fitting as an island survivor")**:
  `farm_isle_castaway` (crash-sandbox cast `isle_castaway`), a blocky R15 avatar built from the catalog:
  - the pieces: Messy Brown Hair 122141716699900, Straw Hat 102801020640137, the "Torn Shirt" classic shirt
    2023066909 (a dirty white undershirt), the "Ripped Jeans Shorts" classic pants 5069149057, skin 196,138,100;
  - captured with `tools/farm_avatars.py all --only isle_castaway`. Regenerate Cast.lua first (`cast.py build`), or
    the capture falls back to a default look;
  - the Flicky faces go on altiface's face sheet (no double face), and the fringe is cut below the brow (ep761's cut);
  - the graves wear copies of his straw hat (`strawHat()`), and the board doodle is a straw hat;
  - the old R6 ushanka lead is `makeLead(faces, { r6: true })`.
- **The mayor in ep1 is two glowing eyes** (the bible's clue ladder). The Blathers model is in the library (ACNH
  export) for the reveal episode.
- **Villagers**: Dot = rosie, Brindle = rolf, the hammering ostriches = phil and queenie. Their names are original
  on screen; the model ids appear only in code.
- **Voices**: TikTok TTS per house rules (Dot female, the mayor male, PA-filtered with a tape skip). The narrator is
  the male storyteller (Antoni).
- **Music**: two Lyria beds, the day tune heard muffled through the tent canvas; no laugh track, no meme sounds.
- **Render locally**: the ripped Nintendo models never leave this PC, so no RunPod.

## Gotchas found here
- `acnh.js` `fx({ squash })` takes `[sx, sy]`: a number makes the scale NaN and the villager vanishes.
- render.js cuts page console lines at 400 characters: log the mask joints one part per line (`MASKP`).
- `git commit -m ... -- <path>` commits the working-tree file, not the index. When a shared file holds another
  session's hunks, stage a blob (`git update-index --cacheinfo`) and plain-commit with only that file staged.
- crash-sandbox `tools/music.py` keeps one shared spend tally, which other work on the key moves. Use `--task <name>`.
