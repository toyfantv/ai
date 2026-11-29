# ep765: UNH-006 "How to Politely Return a Late Library Book"

Script: crash-sandbox `stories/scripts/UNH-006_how_to_politely_return_a_late_library_book.md` (brief:
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, ~60.1 s. RelatableDZack-style surreal etiquette guide.

## Files
- `web/episodes/ep765.js`: the director (timeline from the narration's word times, poses, props, shots, colour beats,
  the impact post). Debug: `?dbgcam=x,y,z,lx,ly,lz,fov` (a fixed camera), `?dbgpos=1` (positions to the console).
- `web/engine/library765.js`: the sets (bedroom, street, library hall with the glass dome, the yard, the stacks, the
  horse's house) and props (beacon, searchlight, date stamp, forehead decal, tote, giant books, FINE split-flap board,
  the breakable dome, the apple avalanche, dome shards).
- `episodes/ep765_late_library_book.json` from `tools/ep765/make_json.py --fit` (each line starts on its script time).
- `tools/ep765/`: `st.sh` (stills on the Intel graphics), `sheet.py` / `row.py` (contact sheets), `dbg.sh` (a debug-camera
  still), `mix.py` (sound + music), `finish.py` (master, encodes, audit, take folder).
- Music: crash-sandbox `assets/music/late_library_book/bed_a.mp3` (Lyria, ~$0.08; generated with a per-video spend file
  because the shared `_spend.json` held another session's usage).

## How the hard parts work
- **The apple avalanche** is a pure function of t: 760 instanced apples. In setup each apple's rest spot is found on a
  height field grown in arrival order (it slides down while the slope is steeper than the angle of repose), so the pile
  is known before the first frame; per frame an apple is falling (ballistic from the dome opening), bouncing (a damped
  |sin|) or, for ~6 %, rolling on across the floor. `av.hAt(x, z)` is the final pile height: the owl, the lead, the book,
  the bunny and the cameras are placed on it (cameras are kept 2.4+ above it, or they end up inside the apples).
- **The dome** breaks with the vfxkit crystal-fracture impact frame (mode 3, two frames), a shockwave, chroma, 260
  instanced shards that land on the pile height and fade.
- **The fine** doubles twelve times (1 -> 4,096): four spoken flips, eight in an accelerating blur that lands on
  "ninety-six"; each flip a small chroma kick; the freeze is a held pose (`tt = T.land`), colormono with only the board in
  colour, a colour-wash pulse; the music stops dead on the landing and comes back after the bell.
- **The carry**: the lead rigid and horizontal at the horse's side (`carryQ`), her centre at the horse's waist.

## Lessons
- 9:16 cannot hold a profile two-shot of people 6 units apart: the staring contest is two over-the-shoulder singles.
- A Polyfork issue desk with a glass screen hid the librarian in its cubbies: a code-built counter with a hidden step
  behind it gives clean two-shots.
- Buried characters: place them on the *local* pile crest, not where they stood; a hollow behind a mound hides them.
- `wordT('not', n)` counts every "not" in the script ("Do not run", "Do not blink", "Do not panic"): check the n.
- The beacon's red reads pink once the emissive passes ~1: keep it under 1.05 with a darker red emissive.

## Ponlai (required since the user's mid-production note, 2026-11-28)
Plates (all reused Ponlai stills from `web/assets/ponlai/`, drawn with `seaSky` from engine/nightglass.js; the stage's
gradient sky is hidden):
- **Street and yard** (`W.skyDay`): the clear-day ring `fight_sky0..5` (six turns 60 degrees apart, pitch 10, fov 54),
  turned by 49 degrees so its sun sits on ENV_DAY's sun side (as ep761 does), drawn with ep761's `skyRing`
  (engine/homework761.js; fadeTop 0.35 into a `#3f7fd0` gradient, so low cameras see no hard top edge) and ep761's
  per-plate gains [1.07, 0.99, 0.99, 0.95, 2.6, 2.53] (each Ponlai still was auto-exposed; without them two plates
  showed as dark bands). Checked at 8.0 / 9.5 / 13.0 / 52.5 / 53.5 (`build/ep765/sky2.jpg`).
- **Library hall and stacks** (`W.skyZen`, the sky straight up through the glass dome): `fight_sky0/1/3/4` tipped up to
  pitch 68 at yaws 20/110/200/290, meeting over the zenith (domeUp shows clouds through the cracking glass), with the same gains.
- **Bedroom window and the horse's house** (`W.skyNight`): the moonlit sea `rule_n0` (yaw -90: out of the bedroom's
  window in the -x wall), `rule_n1` (-156), `rule_n2` (-24), `rule_s0` (90), pitch 5, fov 54, gain 0.95, twinkle 0.5 on the
  moon path. The canvas night backdrop (`L.nightBD`) is hidden. The house has no window, so its plate is never seen.
- A new zenith plate from `tools/ponlai.py` was planned, but the gpu lock was held by ep761's render; the tipped day
  plates do the job.

ponlook (engine/ponlook.js), on every shot:
- `heightFog` per set (colour, density, top, falloff): bed `#161c38` 0.006 / 3 / 0.15; street and yard `#d6e8f2`
  0.0025 / 2 / 0.05; library `#e8dcc4` 0.003 / 4 / 0.05; stacks `#5a4430` 0.004 / 3 / 0.05; house `#3a2a20` 0.004 / 3 / 0.08.
  The fog's world position comes from `mvPosition` (an episode-local `fog_vertex`): ponlook's version reads
  `transformed`, which sprites (the glint) don't have, and the shader failed to compile.
- `installPonlai`: metered exposure per set via `pl.set` (key 0.18 bed, 0.2 stacks / house, 0.22 elsewhere; strength
  0.38, maxEV 0.6, highlight 4); localTone { hinge 0.18, high 0.08, low 0.06, width 30 } (first 0.22 / 0.14 / 90: a 100% crop showed a pale halo in the sky beside the tree trunk and the lamp post, the ring average pulling dark edges' base up; at 0.08 / 0.06 / 30 it is gone; `?lt=high,low,width` tests it); shadowContrast { pivot 0.05,
  slope 0.1 }; LUT { white [1, 0.995, 0.985], cool shadows (-0.004, 0, 0.012) sat 1.04, warm mids sat 1.05, warm highs,
  contrast 0.08, a skin band at hue 32 }. (The earlier `local: 0.22` option was a no-op and there was no LUT.)
- The first full render (2,731 of 3,606 frames, no plates / fog / LUT) was stopped once the change proved global
  (fog and LUT touch every shot); it and a second partial render (before the halo fixes) were deleted.

- ponlook's `pl.set({ localTone: {...} })` drops the keys it is not given (the merge happens after Object.assign has
  replaced the object), so a partial localTone leaves `hinge` undefined and the frame black: always pass all four.

## Clipping review (the user's rule after ep762, 2026-11-28)
Two-angle stills (the shot camera plus an orbit, `?orbit=deg,k,dy`, `tools/ep765/clipcheck.sh` + `clipsheet.py`, in
`build/ep765/clip/`) at every contact moment: 1.0 3.5 5.0 6.5 (desk, chair, book, beacon), 8.5 9.6 12.0 14.5 (carrying the
book, the cats, the cherry cart), 16.5 18.2 19.0 19.8 20.8 22.0 23.8 25.0 26.2 29.5 (the counter, the owl on his step, the
bows), 31.0 32.5 35.0 36.8 (the fox, the tent, the bag), 38.0 39.66 39.7 41.0 42.0 44.0 45.5 (the dome, the impact frame,
the pile, the apple on the owl, the stamp), 47.0 48.7-49.9 51.0 52.3 (the shelf gap, the pull-out, the carry, the owl at the
door; top views too), 54.0 55.2-56.1 58.0 58.5 (the slotting, the beacon on her head). Fixed:
- the fox's tail went into the tent's deck: he stands 1.4 further out (foxP z 8.9);
- the pull-out swung her legs through the giant books: she now slides straight out upright, the horse turns toward the
  way out, then she tips horizontal at his side (lift over 0.75 s);
- the slotting snapped from the carry into the gap (and her length pointed into the shelf): she now tips upright in
  front of the gap, then slides straight in; the horse stands further from both shelves;
- the apple on the owl's head was sunk into his head from behind: raised to rest on top.
No VFX shell shows a dark rim (the beacon domes' black bases are their design); the impact frame is the vfxkit's
crystal fracture. Times above are before the re-timing below (the fixes move with the beats).

## Double-entendres (the user, 2026-11-28; scriptwriter skill 11b)
Three narration lines rewritten (Antoni, the same openrouter block; only these were generated, then checked by a
faster-whisper transcript: all three read back word for word) and one title on screen:
- 4: "Bring a small gift. Size doesn't matter." (deadpan denial over the car-sized cherries)
- 13: "Order all of them. Make it fit." (an innocent instruction: the apples into the library)
- 14: "The owl is fully satisfied." (a suggestive line over the owl buried in apples)
- the returns pile on the counter: BIRDS OF THE NIGHT / MOUNTING SHELVES FOR BEGINNERS / A HISTORY OF FINES.
The lines were re-timed in `make_json.py` (from line 2 on: the calm beat and gaps tightened, the climax kept its 4.0 s),
captions re-synced (`caption_sync.py`), length 61.5 s.

## Edge-aware local tone, GTAO and the vertex probe (after ep762, renderer 7a5cd7a)
- The local-tone base is edge-aware in ep765's own HDR pass (the ep762 shader patch: 24 taps on three rings weighted by
  log-luminance similarity); ponlook.js untouched. 100% crops (tree trunk and lamp post against the sky at 8.0 s, the
  cherry stems against the sky at 13.0, the library portico at 52.5; `build/ep765/halo/edge_cmp.png`): the ring base at
  0.22 / 0.14 / 90 drew pale streaks beside the stems and the trunk; the edge-aware base at the same strength is nearly
  clean; the final uses the edge-aware base at 0.08 / 0.06 / 30, clean. `?oldlt=1` brings the ring base back for checks.
- The grade's clarity is 0.12 (ENV_DAY, so every set; was 0.3): ep761 found 0.3 adds thin edge halos. 100% crops at
  8.0 (trunk, lamp post) and 13.0 (cherry stems, cornice) after it: clean (`build/ep765/halo/c8.png`, `c13.png`).
- Every transparent / additive mesh carries `userData.noAO` (the glass dome, its cracks and shards, the beacon domes,
  the light shafts, dust): GTAO otherwise inks see-through shells (ep762's black crescent).
- `?clipchk=1`: a vertex probe (ep762's pattern) of the lead and the villagers against the set's solids (the bedroom
  desk, the counter and its top, the tent, every giant book); prints `CLIP t set who/obstacle:depth`. Run every 0.5 s
  over the whole video, then every 0.2 s round the contacts (`build/ep765/clipprobe.txt`). Found and fixed: the lead's
  bows dipped 0.15 into the counter's lip (she stands 0.6 further back), and at the pull-out her tipped body reached
  0.86 into the books beside the gap (the horse waits 1.6 further from the shelf). After the fixes: the lead clear
  everywhere. Known limits: the tent's world box includes the air under its awning (the fox "inside" it is a false
  hit; checked by eye from two angles), and the villagers' skinned vertices come out wrong in this probe (the horse's
  hits are spread over 30 units), so the horse and the owl were checked by eye (top views) instead.

## Final (2026-11-29)
- Rendered on the Intel graphics (`render_guarded.py --no-lock`, RENDER_GL_ARGS d3d11, 3 workers): the gpu lock was held
  by isle01 / ep763 and the GTX was throttled; 3690 frames in 124.5 min. `mix.py`, then `finish.py`: 61.5 s, 1080x1920
  60 fps (+ 16:9 blurred fill), -14.1 LUFS, true peak -2.5 dBTP. Contact sheets `build/ep765/final_sheet{,2,3}.jpg`.
- `output/Relatable_Originals/LIB765_LateLibraryBook_{9x16,16x9}.mp4`; crash-sandbox final
  `recordings/finals/late_library_book/late_library_book_398_{9x16,16x9}.mp4` (+ Google Drive `Video Farm Finals`).
- Moodreel `origin` on the final: 43 shots, mean 1.41 s, median 1.39 s, longest 3.15 s (the cherry reveal); 79% 3D render,
  17% read as footage (the flat inserts: the date card, the flip board), 4% graphics (the impact frame, the colour wash).
  References: WougJ0JXP4U 0.95 s, PWtIXobUd9E 2.07 s: in between, like ep762 (1.42 s). `camera`: of the 32 windows,
  20 still, 12 moving (push-ins, the orbit round the pile, the carry).

## Review fix -> final 399 (2026-11-29)
- 398's lead read as wearing nothing below the striped top: the avatar's plaid chain skirt is layered clothing the OBJ
  export (tools/farm_avatars.py) did not carry, and its classic pants texture is only a thin hem, so the upper legs were
  bare skin from the hips to the leg warmers. `plaidBottoms()` in ep765.js repaints the skin pixels of
  t_LeftUpperLeg / t_RightUpperLeg / t_LowerTorso as dark plaid (charcoal, grey lines, a thin burgundy line) on a canvas
  texture, episode-local (the shared avatar files untouched). Texture only, so no new clipping in the bows, the carry
  or lying as a book.
- Stills checked: front (shot camera) at 9.6 14.5 24.0 25.5 48.0 50.5 55.5 59.0; side and back (orbit 90 / 180) at
  9.6 14.5; 3/4 both ways at 48.0 55.5 59.0; full-scale crops at 14.5 24.0 48.0 59.0 22.5 (`build/ep765/skirt_*.jpg`).
- Whole video re-rendered on the GTX under the gpu lock (normal guard, 84.6 min incl. 39 min cooling), re-muxed:
  61.5 s, -14.1 LUFS. Final `late_library_book_399_{9x16,16x9}.mp4` (+ Drive); 398 moved to `recordings/finals/_old/`.
  The 398 frames are in `build/ep765/frames_398/` (1.1 GB, deletable).
