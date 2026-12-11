# ep1020: How You Invented the Washing Machine (OddTilt remake of YouTube epl5fHH4Ozw, 37.7 s, 9:16)

Remade shot for shot on the Short's original audio (copied unchanged by finish.py), word captions as the reference (white, black
outline; "DUMBA*S" censored).

- Director `web/episodes/ep1020.js`; kit `web/engine/wash1020.js` (leopard hide, briefs (+ a worn cut), stink lines, bird, washboard,
  barrel washer with crank / teal motor / holes / concrete block, white front-loader, the river). The camp is ep883's
  (`engine/fan883.js` camp(): teepees, Polyfork olive trees, tufts, rocks, pots, cooling towers); the log is hidden, tufts and rocks
  in the river are cleared.
- Cast: farm_charlotte (you), farm_caveman_tall (the friend), farm_old_man, dressed in a leopard print before jointify (the joint caps
  take their colour from the material: dress after jointify left purple cuffs). Hands untextured (Charlotte's hand texture has a
  purple cuff).
- Meme face: the troll face (Alti `trolle`) on the friend wearing the wet briefs (23.8-25.9 s).
- Colour vs mono on "Clever!" (her and the briefs) and "Genius!" (the washer and her). One impact frame (mode 1) at frame 1910 (the
  old man mowed down); shockwaves on the towers, the hit, the block.
- splashes(): an entry with n: 0 spawns the default 40 drops (`s.n || 40`): ring-only entries use n: -1.
- Words: video-farm assets/youtube/epl5fHH4Ozw/analysis/words.json (faster-whisper small, en).
- Build `python tools/ep1020/prep.py`, stills `bash tools/ep1020/st.sh <scale> <t...>` (RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov),
  render `python tools/runpod_render.py render ep1020 --fps 60 --samples 1`, finish `python tools/ep1020/finish.py`, then
  video-farm `python tools/finalize.py how_you_invented_the_washing_machine --take <take dir> --recipe odd --cuts 9x16`.
