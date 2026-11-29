# ep764: UNH-005 "The Terms and Conditions of Snooze"

Script: crash-sandbox `stories/scripts/UNH-005_the_terms_and_conditions_of_snooze.md` (brief:
`UNH-002-006_PRODUCTION_BRIEF.md`). 9:16, 60 fps, 61.67 s, loops (the last frame is frame 0: the hand on the snooze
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
- **No halo (ghosting)**: ponlook's local tone base is a plain two-ring average (radius 90 px), so beside a silhouette it
  mixes the sky into the object and the object into the sky: a pale band brightened round dark shapes on a bright sky
  (the ghosting seen on ep761). ep764 patches its own copy of the pass's shader (not the engine file) to a bilateral base:
  each ring sample weighted by exp(-1.1 dl^2), dl its log2 distance from the pixel, so samples across an edge barely
  count. 100% crops before / after: build/ep764/halo_cmp.jpg (`halo=1` brings the old pass back for comparison).
- **Clarity 0.12** in the env grade (was 0.3: thin pale rims on silhouettes, ep761's finding; `clar=` overrides it;
  crops build/ep764/clar_cmp.jpg). The single sunrise / dusk plates have no per-plate exposure seams (ep761's fight_sky
  bands), and no shot looks up past the plate's top edge.
- The final frames were rendered on the Intel graphics (3 render.js workers, ~30 min): the GTX was held by isle01's
  Blender renders for most of the evening (77 C at 100 % with nothing of ours running; render_guarded gave up twice).

## Double-entendres (the user, 2026-11-28; scriptwriter skill section 11b)
Four narration lines rewritten after the first full render was stopped at 3413/3614 frames, each a different kind, all on
the contract, the clock and the adult judge (nothing about the lead, the bed or his body; nothing shown):
"These terms may change. They keep getting longer." (that's-what-she-said shape, over the contract roll in the hall);
"The captain will go down with the ship." (euphemism taken literally; the shot is now tight on the clock-captain's hat,
the lead out of frame); "The judge is an owl. Up all night. Just reading." (deadpan denial); "The alarm clock gives
evidence. It goes off easily." (suggestive line over an innocent picture). Only those four clips were regenerated (the
TTS cache keeps the rest); whisper transcripts matched word for word.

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

## Clipping probe (ep762's pattern, 2026-11-28)
`bash tools/ep764/clip.sh <t...>` (`?clipchk=1`): the director records every `Batch.box` of the code-built sets on its
group (a runtime wrap of kit.js's Batch in this page only), then tests the vertices (skinned) of the lead, every
villager, the pillow, the tie and the clock against those boxes (shrunk by their rounding + 0.05), the mattress (below
its top - 0.1) and the nightstand (in its own frame), and prints `CLIP t shot who/box:depth`. Run over 0.1-61.6 s it found
and I fixed: the eagle's wing 0.2 into the mattress (crew/launch: moved out to 3.95), the raft riding 0.18 into the ramp
(its tilt lags its slide: lifted 0.25 on the ramp) and the eagle's toes on it (raised with the tilt), the clock walking
through a witness-box side panel (now hops in through the open back, the last two hops onto its floor), the owl's feet
in the dais and his belly in the bench top (dais + 0.14, owl 0.2 further back). All other times: none.
VFX shells (dome, rings, vortex) carry `userData.noAO` (GTAO's depth would paint a black crescent: ep762); no sprites or
points in this episode, so heightFog has nothing to break.

## Lessons
- A camera offset in world space breaks when the raft turns (room yaw 0, sea yaw pi/2): build inserts in raft-local space
  (`bedW`).
- The clock's world forward was not the face normal at home (the slap insert landed inside the wall): use raft-local
  offsets from the face position instead.
- Look-up shots past the plate's vertical cover show black sky; keep the camera level or looking down at court.
