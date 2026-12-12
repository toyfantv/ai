# ep1024: What Happens If You Step on a Landmine? (remake of YouTube nV2ltzdiyBM, ZipStories, 22.70 s, 9:16)

The Short's original audio (copied unchanged) over a three.js remake, beat for beat: he steps on a buried mine (green glow);
a cut-away of the boot on the pressure plate; he unties the boot and steps out of it, runs off barefoot ("only works in
Indian Bollywood movies": a hero run at the camera, troll face); real life: the foot lifts, he runs, the mine blows (impact
frame); jumping away: he dives and lands prone on a second mine (impact frame); "stop moving", warns a hiker off, calls for
help on his phone; the foot lifts off, he steps away, the last blast (impact frame).

- Director `web/episodes/ep1024.js` (sets, mines, boot, phone built in code; explosion from `engine/melon957.js`).
- Words: video-farm `assets/youtube/nV2ltzdiyBM/analysis/words.json` (faster-whisper small.en; "mind" -> "mine" in the
  captions). Two-word captions at 1400 px, the spoken word coloured.
- Blasts at 8.5 / 11.9 / 21.9 s (the Short's own frames). Section shots hide the ground and show `W.cut`, a block whose
  front face slices through mine A.
- Cast: farm_ep30_boy (Alti faces: happy, nervous, trolle on the Bollywood run, scream on the warning), farm_city_man (hiker).
- Models: Polyfork, CC BY 4.0 (`web/assets/polyfork/LICENCE_ep1024.md`).
- Build: `python tools/ep1024/mkep.py`, stills `bash tools/ep1024/shots.sh <name> <t...>` (`RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov`),
  render `python tools/runpod_render.py render ep1024 --fps 60 --samples 1`, finish `python tools/ep1024/finish.py`, then
  video-farm `python tools/finalize.py what_happens_if_you_step_on_a_landmine --take recordings/what_happens_if_you_step_on_a_landmine/ep1024 --recipe story --cuts 9x16`.
