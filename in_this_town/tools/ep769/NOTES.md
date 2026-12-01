# ep769 / ep770: UNH-010 "Your Toaster Moves In With Your Neighbour" and UNH-011 "There's a Cow in Your Bath"

## Revision 2 (2026-11-30): one 60 s video split into two standalone ones
The user's review of final 416: fix the pirate, astronaut, knight and tall-bath shots, split it into two videos, a new
narrator nearer RelatableDZack / OddTilt on a premium ElevenLabs model, too bright at 0:02 and 0:19, better models
(Sketchfab first, Polyfork on an equal footing), Ponlai-grade water / vegetation / light, AAA VFX.
- ep769 = UNH-010 revision 2 (93 words, 28.0 s, 1682 frames); ep770 = UNH-011 (113 words, 33.5 s, 2013 frames).
  `web/episodes/ep770.js` re-exports ep769.js; the director picks the episode from `?ep=` (`isA` / `isB`): its own
  timeline keys, shot list, cast (loads only that episode's avatars, villagers and models) and sets.
- Narrator: ElevenLabs library voice Liam on eleven-v4 at native speed (`tools/ep769/narr2.py`; auditions in
  `tools/ep769/voice_auditions/`, measured with `voice_measure.py`). Scripts: `episodes/ep769_your_toaster_neighbour.json`,
  `episodes/ep770_cow_in_your_bath.json`.
- New engine file `web/engine/unh770.js`: `loadModel/fitModel` (library glTF), `windify` (height-weighted sway in the
  vertex shader, instancing-safe), `grassField`, `seaWater` (Gerstner-style swell, fresnel sky, sun glints, whitecaps,
  foam ellipses at hulls and rocks, a shoreline), `makePop` (5-beat role-swap pop: glints in, rings + sigil + shards,
  smoke), `makeGlints`, `makeSpray`, `makeEmbers`, `mummyBag` (quilted shell, zip teeth + pull, hood), `armour`
  (plate fitted to the avatar's own limbs), `astroSuit`, cocktails, the JUST MARRIED ring, towels, parasol.
- Sketchfab models (CC BY 4.0, LICENCE.md beside each in `web/assets/models/sf_*`): the pirate ship, the castle gate,
  the knight's helm (cut at a plane: the front slice rides a hinge = the visor), the astronaut helmet (gold visor +
  condensation shader), the clawfoot bath (and the tall bath: its walls drawn up in model space), the lounger, the palms.
  Downloaded but not used: sf_volcano (renders black), sf_trombone (emissive toy look). Polyfork additions for the
  beach: lounge drum table, beach ball, beach bucket.
- Light: interiors got ceilings, darker walls, a shadowed spot key, exposure 0.5 and a lower meter key (the ponlook meter
  clamps highlights at key x 4, so a bright white room sat at its -0.7 EV floor: the light itself had to come down);
  a rim light placed behind the subject each frame; one sun key outdoors.
- Gotchas found: (1) a BufferGeometry without normals on a lit material (the bag's zip opening) makes NaN pixels and the
  exposure meter turns the whole frame black: `computeVertexNormals()`. (2) The stage's sky dome (`ctx.sky.mesh`, a
  529 m sphere at the origin) must be hidden every frame (`applyEnv` shows it again): sets more than 529 m from the
  origin saw it from outside as a blue disc. `ctx.sky.visible` is a plain object property, it does nothing. (3) Clipping
  planes do not apply to the shadow pass unless `material.clipShadows = true`: the cow's body under the bath water cast
  its shadow through the tub's side. (4) Geometry edited in place keeps the cloned bounding box: recompute it.
  (5) This PC's C:\Python311 numpy went to 2.4 (another session) and the Manim scipy breaks: the mix ran with numpy
  1.26.4 on a private PYTHONPATH (pip --target into the scratchpad).
- Tools now take the episode: `st.sh <ep> <scale> <t...>`, `sheet.py [--ep ep770] <out> <cols> t...`,
  `render_intel.sh <ep>`, `rerender.sh <ep> <a> <b>`, `mix.py <ep>`, `finish.py <ep>`, `narr_check.py <ep> [wav|mp4]`,
  `bright.py <imgs>` / `--video <file> <t...>` (mean luma, % over 235, p99, L*). Debug query: `nan=1[,water,ship,fx,sky,
  cow,foam]` (lists NaN matrices and meshes over 25 m, hides layers), `lineup=<deg>&lineupDress=1`, the knobs `qn()`.
- Results: ep769 = final your_toaster_moves_in_with_your_neighbour_420 (28.033 s, 1682 frames, -13.8 LUFS, -2.9 dBTP,
  93/93 words, 3.61 words/s spoken); ep770 = final theres_a_cow_in_your_bath_421 (33.538 s, 2013 frames, -13.9 LUFS,
  -2.9 dBTP, 113/113 words, 3.63 words/s spoken). Brightness (bright.py on the 9:16, L*): rev 1 was 78.7 at 0:02 and 88.1
  at 0:19 (the bath); now A runs 39-55 and B 36-62 (B's opening bath 61). Impact frames: A two (the pop, the toaster pop),
  B one (the pop). Weak: the castle path still a bit glossy, the ship / lighthouse skies overcast sea plates, the dry
  shot's towel reads as a striped tube, the cow sits upright on the lounger, a small dark wedge at the cow's chest in
  the bath.

# Revision 1 (2026-11-29)

Script: crash-sandbox `stories/scripts/UNH-010_your_toaster_moves_in_with_your_neighbour.md` (the faster RelatableDZack
spec: 199 words, 29 pictures, three rounds, two role swaps). 9:16, 60 fps, 59.9 s (3595 frames), plus a 16:9 with a
blurred fill. Final: crash-sandbox `recordings/finals/your_toaster_moves_in_with_your_neighbour/`.

## Files
- `web/episodes/ep769.js`: the director. The timeline comes from the narration's word times (`wordT`, `inLine(line,
  word)`: a word looked up inside one line, so "out" in line 11 is not matched by "out." in line 2); 29 shots
  `{name, t0, set, camera(u,t), pose}`, each cut on the word that names its picture. Each picture is its own small set
  (ORG table: street, living, teal, bath, kitchen, ship, lighthouse, desert, cloud, volcano, wedding, castle), switched
  with its light and plate per shot. Debug query options: `dbgcam=`, `orbit=`, `hide=`, `probe=1` (cast positions plus
  TROM / SLOT lines), `clipchk=1`, `lineup=<deg>[,seated]` (every avatar in a row for the clothing check), `clar=`, and
  the cow pose overrides `cp/cn/ch/cf/ce/chl`. render.js writes `build/ep769/events.json` (T + cuts) for the mix.
- `web/engine/toaster769.js`: the props, costumes and small sets (list in its header and in
  `web/assets/polyfork/LICENCE_ep769.md`).
- `tools/ep769/narr.py`: the fast narration (below); `narr_check.py <wav|mp4>`: a faster-whisper transcript of the whole
  audio checked word by word against the 199 script words, with the pace.
- `tools/ep769/st.sh <scale> <t...>` (stills on the Intel graphics), `sheet.py`, `clip.sh` (the clipping probe),
  `render_intel.sh` (the final frames, three workers), `mix.py` (music + effects), `finish.py` (master to -14 LUFS,
  9:16 + 16:9 blurred fill, audit.json, final_sheet.jpg, the take folder).

## Cast
- Trendy R15 farm avatars for every speaking or story role: "you" (farm_trend_soft_boy) and the neighbour
  (farm_trend_street_boy); at the first swap the lead takes the neighbour's body (the street boy, holding his keys at the
  door) and the soft boy becomes the old you outside. The pirate and the knight (emo boy), the pharaoh (tech boy), the
  astronaut (egirl), the bride (old-money girl), the groom (rich boy). Costumes are built in code on top of them.
- The cow: Polyfork's rigged cow (`cow-base.glb`), cloned with `SkeletonUtils.clone` (a plain `.clone()` leaves the skinned
  mesh bound to the source skeleton: invisible), posed bone by bone in `seatCow()`.
- Villagers only as extras (the fisher on the ship, the dog walker, the wedding guests): local-only models, never
  committed, never named.

## Narration (tools/ep769/narr.py)
- Antoni through OpenRouter's ElevenLabs v3 (the narrator block of ep751). OpenRouter ignores a speed setting, so the
  delivery is asked for in the v3 tag (`[brisk, fast-paced, deadpan, matter-of-fact, no pauses]`; a calm tag for a line the
  brisk tag rushes), then pauses inside a sentence over 0.12 s are cut to 0.09 s, and the house pitch (asetrate x1.1) plus a
  pitch-preserving rubberband stretch bring each line to 3.55 words/s. Two takes per line, the one needing the least
  stretch wins, and each shaped clip is transcribed: a take that is off-script is skipped.
- Result: 199 words, 3.56 words/s spoken, 0.2 s between lines (shorter after four lines that end on a long release),
  59.905 s total with the tail. Takes are cached in build/tts_cache: a re-run costs nothing.

## Mix (tools/ep769/mix.py)
- One Lyria 3 Pro bed (crash-sandbox `assets/music/your_toaster_moves_in/bed_a.mp3`, 176 s) from 48.0 s, with one bar
  (1.935 s) skipped at bed time 106.2 (60 ms crossfade) so its quiet break never plays: the music never drops out. -14 dB,
  ducked 6 dB under the narrator.
- One or two effects per picture, all under the narration, none longer than 1.5 s: ProSoundEffects clips from the sibling
  caches (build/ep769/sfx) and synthesised hiss / zip / whistle / wah brass / clap / sneeze / honk / rumble.
- Run it with `PYTHONPATH='C:\tools\Manim\Lib\site-packages'`: the default numpy 2.4 breaks scipy's ABI here.

## Look
- Ponlai plates through `seaSky`: `fight_sky0-5` as the day ring, `ep767_sea0/1/5` for the sea sets, `heart_dusk` for the
  volcano.
- `installPonlai` key 0.24, strength 0.4, localTone { hinge .18, high .24, low .16, width 90 }, clarity 0.12, with the
  ep764 bilateral local-tone patch (no halos). No vignette, letterbox or bloom.

## Gotchas
- `wrap()` in toaster769.js: the outer group is unscaled and an inner group is scaled by S, so a prop's own scale is
  relative to 1 (a rope of length L is `scale.y = L` in metres, not L x S).
- Three.js sphere phi starts at -x: the astronaut's visor ranges are set for that (visor phi 0.08-0.92 pi, the shell's
  remaining band plus two caps).
- The galleon's deck heights were probed (waist 3.8 m, quarterdeck 6.4 m): a down ray from above hits the sails at 7.26.
- The lighthouse's lamp room is at 10.2-11 m (probed profile), not where its bounding box suggests.
- `clipBelow()` (bath foam / water line) needs `renderer.localClippingEnabled`.
- The GTX 1060 was busy (another session's Blender, 77 C), so the stills and the final frames ran on the Intel graphics
  (`RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]'`), about 3 s a frame per worker.

## Fixed after the first full render (final 414 -> 415)
- The lead's shower cap (round 3: swap2 to home) sat 0.32 m below the head top and hid his eyes. Now 0.18 m and scale
  1.12 (`CAPD` / `CAPS`, query `capd=` / `caps=` to test): eyes visible, no hair through the dome. Frames 2225-3434
  re-rendered (`tools/ep769/rerender.sh 2225 3435`); the first pass's frames are in build/ep769/frames_v1.

## Known flaws (accepted)
- In the swap2 bath shot the lead looks down at the paper, so the cap's brim still shades his eyes.
- The final's transcript (narr_check.py): 199/199 words; whisper hears one "bath" as "bag" and "knight" as "night".
- The pirate is carried under the arm, not over the shoulder (over the shoulder clipped his head through the lead's).
- mistake1: the lasagne's slide on the iron is small in frame. claps: the cactus arm shape reads only moderately.
- bride: the toaster is partly hidden behind her at the start of the handover. ship: the fisher is small.
- tallbath: the cow is only partly in frame (top left). bath: the newspaper covers part of the cow.
- The pyramid's slot reads as a dark line. The geometric clipping probe covers only the ironing board; every other contact
  moment was checked by eye in stills.
