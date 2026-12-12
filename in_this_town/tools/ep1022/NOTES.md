# ep1022: Cinema Seat Kicker -> Hard Techno (remake of YouTube 1uPSwkGqPG8, HOZONE, 25.02 s, 9:16)

The Short's original audio (Korean narration + the track "Up to No Good (Techno)", copied unchanged) over a three.js remake,
beat for beat. A bald producer in a cinema talks to camera; the kid behind him keeps kicking his seat; he stands and
politely asks; "but you're a producer" (troll face); the kick is sampled into a step sequencer (KICK, BASS, HATS, VOX·FX,
ACID SYNTH rows reveal on their words); his face punches in on every beat; the drop (one impact frame at 17.63) brings
HARD TECHNO, cuts on the beat, the whole house bobbing under amber ceiling beams; a music-player card closes it (the album
art is the kid's troll face in red mono through a hole in the overlay).

- Director `web/episodes/ep1022.js` (the hall is built there: stepped risers, instanced velvet seats with armrests and cup
  holders, his own seat with a jolting back and a fold-up cushion, navy acoustic panels, amber sconces, a canvas film on
  the screen). The screen side is the shadow key (the stage's sun), warm fill + rim.
- Cast: farm_daniel (the producer, hair hidden = bald, olive shirt, Alti faces), farm_bacon_hair (the kid, lime shirt,
  Alti faces, popcorn tub from engine/amusement.js), farm_classic_mom (red top), farm_chloe (the dad, light blue), twelve
  farm_* extras.
- Beat: 0.41 s from 9.53 (onsets in the low band); the kid's kicks = the pre-beat thumps + every beat. Captions read off
  the Short's burned-in captions at 5 fps (Whisper's Korean times were off by up to a second).
- Captions: the English word on the episode's 2D overlay (Inter); the Korean line by finish.py with ffmpeg drawtext
  (malgunbd.ttf) because the RunPod pods have no Hangul font.
- In 9:16 the horizontal field is narrow: aisle shots need fov 66-78 to show the kid's leg and the seat back together.
- IK targets: `bpm(c, r, ...)` r > 0 is the body's right: R_ hands at +r (the first pass had them swapped: crossed arms).
- Build `python tools/ep1022/mkep.py`, stills `bash tools/ep1022/shots.sh <name> <t...>` (`RENDER_QUERY=dbgcam=...` in
  metres), render `python tools/runpod_render.py render ep1022 --fps 60 --samples 1`, finish `python tools/ep1022/finish.py`,
  then video-farm `python tools/finalize.py cinema_seat_kicker_hard_techno --take recordings/cinema_seat_kicker_hard_techno/ep1022 --cuts 9x16 --recipe story --no-captions`.
