# ep764: UNH-005 "The Terms and Conditions of Snooze"

Script: crash-sandbox `stories/scripts/UNH-005_the_terms_and_conditions_of_snooze.md` (brief:
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, 60.23 s, loops (the last frame is frame 0: the hand on the snooze
button, the contract not yet out, the clock at 7:00, TUESDAY on the calendar).

## Files
- `web/episodes/ep764.js`: the director. The timeline comes from the narration's word times (`wordT`); 39 shots, each
  with a location (room / beach / sea / court) that switches the sets, the backdrop plate and the light.
  Debug query options: `dbgcam=x,y,z,lx,ly,lz,fov` (a fixed camera), `hide=key,...` (hide W/N objects), `nod=1` (no
  duvet), `dbgarm=1`, `dbgbox=1`, `orbit=deg,k,dy` (the shot's own camera turned about its look point: two-angle
  clipping stills). The director also exports `water` (the splash time), `stop`, `reRing` and `cuts`
  (shot start times) into build/ep764/events.json for the mix.
- `web/engine/snooze764.js`: the sets (bedroom + hall with the +x wall as a dock gate, the beach, the sea surface, the
  island court) and the props (twin-bell alarm clock at two scales with faces 7:00..7:45 and a captain's hat, the
  contract ribbon, calendar with tearable page, clipboard + pen, neckerchief, robe, pillow + tiny tie, gavel, coffee,
  layer cake, duvet, the additive "dome of sound").
- `episodes/ep764_terms_of_snooze.json` from `tools/ep764/mkjson.py` (narrator block copied from ep751: Antoni, 2.93 w/s).
- `tools/ep764/`: `st.sh` (stills on the Intel graphics), `sheet.py` (contact sheets), `mix.py` (sound + the procedural
  music box), `finish.py` (master to -14 LUFS, 9:16 + 16:9 blurred-fill encodes, audit, take folder).
  The mix needs `PYTHONPATH='C:\tools\Manim\Lib\site-packages'` (scipy there; the default numpy 2 breaks it).

## Ponlai (required on every video since 2026-11-28)
- **Plates** (made with crash-sandbox `tools/ponlai.py`, 3240x1920): `web/assets/ponlai/snooze764_rise.jpg` (a sunrise sea:
  behind the bedroom window, the beach, the launch and the island court) and `snooze764_dusk.jpg` (the low-sun sea for the
  sea section), through `seaSky` (pitch -7, fov 46, aspect 1.6875, gain 1.0); the plate turns to each shot's opening
  heading at sea and in court, faces the sea-side window (yaw 90) in the room. The sea surface under them is
  `snooze764.seaSurface` (its colours follow the plate: dusk at sea, morning elsewhere).
- **ponlook finish** on every shot (`installPonlai`): height fog density 0.0006 / falloff 0.02, auto-exposure key 0.24,
  strength 0.4, exposure 0.8..1.3, local tone hinge 0.18 / high 0.24 / low 0.16 / width 90, and a LUT (cool shadows
  [-0.012, 0, 0.016], mids sat 1.07 with a warm tint, warm highlights sat 0.97, contrast 0.06).

## How the hard parts work
- **Lying in bed**: the lead is posed lying (root at mattress top + legT), the duvet is an analytic hump (`lieFn`) over
  his body, not a raycast: the raycast tented over the hair box. Duvet vertices past the mattress edge hang free
  (clamping them made degenerate triangles: NaN normals, whole black frames at some resolutions).
- **The snooze slaps**: arm IK (`reach`) to the clock's button, timed 0.16 s after each spoken "snooze".
- **The launch**: the wall pivots outward at the floor into a ramp down to the sand (`gateAng` from the sand height),
  the raft (bed + nightstand + clock on a deck) slides floor -> ramp -> sand -> water analytically; the splash time
  `waterHitT` is solved from that path.
- **The anchor**: the lead's hand is put on the rope's end (the body moved so the IK hand meets it); the rope is a tube
  from the bed's foot leg up over the giant clock's bell and down to his hand (the script says "down the side"; it runs
  over the captain's bell instead so it reads as tied and held in one frame).
- **The court**: bench/jury box/witness box/defence table code-built and dressed with the zodiac pieces; the owl stands on
  a 3.6-unit dais behind a 4.4-unit bench (a 6-unit bench hid him entirely), jurors on a 1.2-unit riser.
- **Faces**: the pack's `happy` is a whole round-eyed face, not the preset of that name's parts; two presets are made in
  memory from the pack's parts (`bliss764` closed arcs + small smile, `glad764` open eyes + small smile) via `altiIndex()`.
- **The ring**: hammer draw-back, half a second of silence, the clockwork-dial impact frame (vfxkit mode 0, 2.5 frames),
  an additive fresnel dome (the kit's energy dome uses normal blending with a dark base: it went black over the sky
  plate), three ground rings, sand thrown out and drifting back, the Moai's stone brows lift, the coffee ripples.
- **Wednesday**: the RGB-glitch impact frame (mode 4) on the cut.

## Lessons
- A camera offset in world space breaks when the raft turns (room yaw 0, sea yaw pi/2): build inserts in raft-local space
  (`bedW`).
- The clock's world forward was not the face normal at home (the slap insert landed inside the wall): use raft-local
  offsets from the face position instead.
- Look-up shots past the plate's vertical cover show black sky; keep the camera level or looking down at court.
