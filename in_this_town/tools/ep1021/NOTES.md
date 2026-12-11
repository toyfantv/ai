# ep1021: How a Shed Becomes Alcatraz (remake of YouTube 8h033m3Wfr4, Liam3d, 57.6 s, 9:16)

The Short's original audio (copied unchanged) over a three.js remake, beat for beat: a criminal locked in a wooden shed
kicks it down; a stone cell with iron bars (sawn through with a smuggled blade), steel bars (the blade snaps); he digs out
the back; cells back to back in a huge hall (cell block, mono beat); a yard rush; the gun gallery cage with rifles (mono
beat); dinner knives, tear-gas canisters in the dining-hall ceiling, the spoon count board; a climb over the wall; the
whole prison moved onto a rock in a freezing bay; a boat, ice floes, a swimmer dragged out to sea; metal detectors, a
sweeping searchlight at dusk, the city skyline he'll never reach; "Congratulations, you have built Alcatraz" (troll face).

- Director `web/episodes/ep1021.js`; kit `web/engine/alca1021.js` (shed, cells, hall, gallery, diner, island, sea shader).
- Words: video-farm `assets/youtube/8h033m3Wfr4/analysis/words.json` (faster-whisper small.en). Two-word captions, the
  spoken word coloured (yellow/green/red/pink/cyan/purple cycle).
- Impact frames: one frame each at the shed burst (3.26 s) and the blade snap (11.96 s). Colour-vs-mono: "this is a
  cell", "a cell block", "a gun gallery".
- Cast: farm_ep30_boy (the prisoner, Alti faces), farm_prison_guard, farm_police_sergeant, ten farm_* inmates, all
  repainted in prison blues. Rig: knee sgn 1, elbow sgn -1; body facing +z has its right hand at -x (swapped IK targets
  crossed the hands at first).
- Floors sit at y -0.035 and the grass plane hides indoors (it z-fought through the diner floor).
- Models: Polyfork, CC BY 4.0 (`web/assets/polyfork/LICENCE_ep1021.md`).
- Build: `python tools/ep1021/mkep.py`, stills `bash tools/ep1021/st.sh <scale> <t...>` / `shots.sh <name> <scale> <t...>`
  (`RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov`), render `python tools/runpod_render.py render ep1021 --fps 60 --samples 1`,
  finish `python tools/ep1021/finish.py`, then video-farm `python tools/finalize.py how_a_shed_becomes_alcatraz --recipe story`.
