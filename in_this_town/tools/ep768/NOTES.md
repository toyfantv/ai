# ep768: UNH-009 "Your Crush Doesn't Know You're His Hedge"

Script: crash-sandbox `stories/scripts/UNH-009_your_crush_doesnt_know_youre_his_hedge.md` (brief:
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, 59.99 s (narration 59.09 s + a 0.9 s tail), 47 shots.

## Files
- `web/episodes/ep768.js`: the director. Timeline from the narration's word times (`wordT`); 47 shots, each with a
  location (street / flash / office / kitchen / dusk) that switches sets, light and plate. Debug query options:
  `dbgcam=x,y,z,lx,ly,lz,fov` (metres), `orbit=deg,k,dy` (the shot's camera turned round its look point: the extra
  clipping angles), `hide=key,...`, `probe=1` (cast positions), `clipchk=1` (the clipping probe), `halo=1` (ponlook's
  original local tone, for comparison), `clar=` (the grade's clarity). The director exports its timeline and the shot
  starts (`cuts`) into build/ep768/events.json for the mix.
- `web/engine/hedge768.js`: the street (Polyfork Neighborhood kit, metres x 3.4), her hedge (a kit run with a world-space
  porthole cut in its material + a matching shadow depth material, a fringe of leaf clumps, 90 shaggy tufts cut by the
  three strokes), the lamp-post costume (a fluted column of the wearer's own radius with the porthole, brass bands, a
  slim pole and lantern), the hedge union (kit shrubs on bark root-feet, picket signs, a hard hat), every prop (shears,
  hose, TO LET sign, lease / stamped lease / invoice, stamp, confetti, trench coat, fedora, cameras, bread polaroids,
  typewriter, newspaper, cereal bowl, corkboard, union seal, leaves) and the two rooms.
- `episodes/ep768_your_crush_hedge.json` from `tools/ep768/mkjson.py` (narrator block copied from ep751: Antoni,
  2.84 w/s average); `tools/ep768/place.py` fits the pauses to the script's times and keeps the three silent beats
  (the stare 1.2 s, the climax 4.0 s, the reveal 1.3 s). Two lines are spoken with a pause the caption doesn't show
  ("He's very good... with his hands.", "He sends you both... the same bill.").
- `tools/ep768/`: `st.sh` (stills on the Intel graphics), `sheet.py`, `clip.sh` (the probe), `render_intel.sh` (the
  final frames on the Intel graphics, three workers), `mix.py` (sound + procedural music), `finish.py` (master to
  -14 LUFS, 9:16 + 16:9 blurred fill, audit, take folder).

## Ponlai (every shot)
- Plates: `web/assets/ponlai/heart_aft.jpg` (a bright Ponlai day sea with clouds) for the day, `heart_dusk.jpg` for the
  dusk ending, through `seaSky` (pitch -7, fov 46, aspect 1.6875, gain 1.0); the plate turns to each shot's opening
  heading (the street runs east-west, the sea shows at its west end past a strip of sand).
- Finish: `heightFog(scene, { colour '#cfe0ea', density 0.0007, top 6, falloff 0.03, far 3000 })` (sprites get
  `fog = false`), `installPonlai(ctx, { key 0.24, strength 0.4, minEx 0.8, maxEx 1.3, localTone { hinge 0.18, high 0.24,
  low 0.16, width 90 }, lut { shadows tint [-0.012, 0, 0.016] sat 1.0, mids tint [0.006, 0.002, -0.006] sat 1.07,
  highs tint [0.014, 0.007, -0.01] sat 0.97, contrast 0.06 } })`, then the impact pass and colormono.
- No halo: ep764's bilateral local-tone base patched into this episode's copy of the HDR shader (the engine file
  untouched; the patch throws if it doesn't apply); `pl.set({ localTone })` is never called; clarity 0.12. 100% crops
  old (ponlook's plain base + clarity 0.3) vs new at 24.92 (the gull against the sky) and 52.52 (the lamp post against
  sky and roof): `build/ep768/halo/halo_cmp.jpg`: the pale band round the lamp's pole is gone in the new.
- GTAO: every transparent VFX shell (slash ribbons, seal, sigil, vortex, rings, the lamp's light cone, the hose water,
  her hedge and the costume's column with their portholes) carries `userData.noAO`.

## Clipping
- Geometric probe (`bash tools/ep768/clip.sh <t...>`, `?clipchk=1`): every visible cast vertex against the chair seats,
  the table and desk tops, the hedge runs (and her hedge for everyone but her), the ground, the lamp-post costume (the
  crush must stay inside its column, nobody else may enter it). Found and fixed: his hands / shears 4-7 cm into the hedge
  face while trimming (he stands 10 cm further back), both seated leads 5-7 cm into their chairs (raised), the hedgehog
  editor's belly in the desk (moved back), the ostrich's run and the union's toes under the ground (raised), a pavement
  member of the union and the ones filing away walking through the hedge runs (moved to the pavement, leave toward the
  road), the alpaca 1.5 units under the pavement in the eviction (placed from the ground, not the seated root). All 36
  contact moments then read "none" (0.65 ... 59.62).
- Extra angles (`orbit=90` / `-90`) of the seated / held / touching moments: the office (seated, typing), the kitchen
  (seated, the paper held), her landing on the pavement; the hedge porthole close-ups; the lamp costume (face behind the
  porthole, arms hidden inside, nothing of him outside the column).

## How the hard parts work
- **Her in the hedge**: she stands inside the hedge facing the garden, her hair's front 0.17 m behind the garden face;
  the porthole is discarded from the hedge material in world space (ellipse 0.8 x 0.68 units, 1.43 units deep), back
  faces darkened so the hole reads as a leafy tunnel, a ring of leaf clumps round it; her bunny ears stick out of the top.
- **The lamp post**: the crush is parented into the costume, his hair and arms hidden; the column's radius is measured
  from his own vertices (+0.1); the porthole turns a little more toward the hedge each time the lamp is seen, and faces
  her from the reveal on.
- **The climax**: the union seal and an SDF sigil light under her hedge, one leaf falls in silence, a 2.5-frame impact
  frame (an SVG overlay: a white leaf with her flying silhouette on green with speed lines), the optical shockwave, a leaf
  vortex, three ground rings, 260 leaves blown down the street; she arcs over the hedge (half turn) to sit on the pavement.
- **Colour vs mono**: the reveal is mono but the lamp post; at dusk only she, the light cone and her invoice keep colour.

## Faces
Alti Wyre presets; two made in memory as in ep764 (`bliss768` closed arcs + small smile, `glad768` open eyes + small
smile) for the hose and the trim.

## Final (2026-11-29)
- Rendered on the Intel graphics (the gpu lock was held by ep766, then ep765): 3 workers of `render.js frames ep768 60`,
  `RENDER_SAMPLES=4`, 3,600 frames; `finish.py` encoded and mastered it.
- `output/Relatable_Originals/HEDGE768_YourCrushDoesntKnowYoureHisHedge_{9x16,16x9}.mp4`; crash-sandbox final
  `recordings/finals/your_crush_doesnt_know_youre_his_hedge/your_crush_doesnt_know_youre_his_hedge_400_{9x16,16x9}.mp4`
  (+ Google Drive `Video Farm Finals`).
- Audit: 59.99 s, 1080x1920 (and 1920x1080) at 60 fps, clean decode, -13.9 LUFS, true peak -2.9 dBTP.
- Moodreel `origin` on the final: 48 shots, mean 1.25 s, median 1.23 s, longest 2.83 s (the dusk lamp); 94% 3D render,
  6% graphics (the impact frame, the flash and the invoice inserts). References: WougJ0JXP4U 0.95 s, PWtIXobUd9E 2.07 s:
  in between (ep762 1.42, ep765 1.41).
- Contact frames from the final (`build/ep768/chk/contact.jpg`: the hedge, the office seat, the kitchen seat, both on
  the pavement, the dusk lamp): nothing passes through anything.

## Review fix -> final 405 (2026-11-29)
- The coordinator's check (two sibling videos had a girl avatar reading as unclothed): farm_trend_kawaii_girl's
  t_LeftUpperLeg / t_RightUpperLeg are ~60% skin (her skirt is layered clothing the OBJ export leaves out), so in 400 her
  thighs showed bare skin between the frilled hips and the striped stockings (standing at the alpaca, sitting on the
  pavement). farm_trend_street_boy has no skin on torso, arms or legs (grey hoodie, brown trousers): fine.
- `pastelSkirt()` in ep768.js repaints the skin pixels of the two upper-leg textures as a lavender pleated skirt matching
  her hoodie, episode-local (the shared avatar files untouched); it throws unless both legs are painted. Texture only,
  so no new clipping; seated, her legs stay parallel and together.
- Stills checked: standing front / both sides / back (`build/ep768/cloth2/stand.jpg`), seated on the pavement from the
  front and both sides and at the office desk (`cloth2/sit.jpg`), before / after (`chk/before_after.jpg`).
- Whole video re-rendered on the GTX under the gpu lock (render_guarded.py, 76.1 min incl. 41.6 min cooling), re-muxed:
  59.99 s, 1080x1920 + 1920x1080, 60 fps, -13.9 LUFS, -2.9 dBTP. Final
  `your_crush_doesnt_know_youre_his_hedge_405_{9x16,16x9}.mp4` (+ Drive); 400 moved to `recordings/finals/_old/`.
