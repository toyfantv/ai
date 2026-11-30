# ep769: UNH-010 "Your Toaster Moves In With Your Neighbour"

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
