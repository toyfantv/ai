# ep762: UNH-003 "In the Event of a Pop Quiz" (production notes)

Script: `D:\Claude\crash-sandbox\stories\scripts\UNH-003_in_the_event_of_a_pop_quiz.md` (shared brief
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, 61.28 s. Narration: Antoni (ep751's "narrator" block).

## Files

- `web/episodes/ep762.js`: the director (timeline from the narration words, one world as a pure function of t, 40 shots).
- `web/engine/popquiz762.js`: episode-only engine: the bus interior (`busInterior`, `CAB`), oxygen masks (`oxyMask`,
  `maskSwing`: a damped pendulum, pure in the age), cushions, quiz sheets, pilot's cap, aviators, EXIT badge, fruit
  slices, `skyDome` (Ponlai plates with soft edges + a graded zenith: nightglass `seaSky` showed a hard top seam), the
  island `sea` shader (waves, glint, foam, wake, landing ring), `popSets` (street, the Polyfork bus with folding
  wheels, the island school with the cafeteria block, its landing-pad roof and chasing lights, the cafeteria inside).
- `episodes/ep762_in_the_event_of_a_pop_quiz.json`: narration lines + caption highlights (`mkjson.py` writes it).
- `tools/ep762/`: `st.sh` (stills on the Intel graphics), `sheet.py`, `mix.py` (sound + music), `finish.py`
  (master, cuts, audit, take folder; `--preview` for the 12 fps preview), `place.py` (set measurements).

## How the world works

- `busAt(t)` is the whole flight as a pure function: street roll, the climb past the sun (`SUNDIR`, measured on the
  plates: yaw 310, elevation 23), cruise with turbulence, the barrel roll and the loop, an island-local bezier
  descent, the half-second freeze (`tw(t)` stops world time), touchdown, parked. The island sails on
  `islandAt(t)` and decelerates to a stop at `T.stopI`.
- The cabin is the bus transform + 2.5 up; cabin shots use the cabin's up vector (`W.up`), and the sun's shadow box
  follows `W.focus`, so the barrel roll and loop tilt the world in the windows while the passengers stay rigid.
- The cast is reparented per t (`into`): cabin, island, cafeteria. Measured lead: 5.03 tall, seat top 0.68.
- Masks: bus masks hang toward world down (roll-aware) with per-mask drop offsets; the cafeteria masks drop at
  `T.end + offset`, the same offsets as frame 0, so the last frame matches the first (the loop).
- Call `W.scene.updateMatrixWorld(true)` after moving the bus: `worldToLocal` on a stale cabin matrix placed the hug
  cushion 220 units away (fixed 2026-11-28).

## Gotchas

- `CAB` was first built for a 6-unit avatar: everything read oversized. Measure the avatar first (`measure`).
- The Polyfork bus's front is +z: rotated pi. The sea sits at y -2 (z-fighting with the lawns at 0).
- The energy dome must be gone before touchdown (it went dark and read as a black circle at the crystal frame).
- The villager models are local only: never commit or upload them, never name them.
