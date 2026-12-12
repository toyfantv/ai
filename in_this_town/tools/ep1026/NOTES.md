# ep1026: Why Irish Monks Put Their Door 10 Feet Off the Ground (remake of YouTube 2s-1caZhL9o, Brain Intelligence, 75.8 s, 9:16)

Remade shot for shot on the Short's original audio (copied unchanged by finish.py), one-word white captions as the reference.

- Director `web/episodes/ep1026.js`; kit `web/engine/tower1026.js`: the round tower built from `ringWall()` bands (angle a from +z
  toward +x; the back half a in [PI/2, 3PI/2] is the cutaway copy), door / window gaps with fillers, dressed jambs, oak doors with
  iron straps, half floors with ladder holes, a shingled roof, corbelled cap rings + capstone, the bell; church, beehive huts, the
  enclosure, longships, the river, hills, Viking helmet / shield / spear / axe, chests, a basketball hoop, measure lines.
  Random-rubble stone is a Voronoi canvas texture + normal map (no downloads). Oaks: Polyfork medieval kit `tree-oak.mjs` (CC BY 4.0).
- Cutaway shots (`cut` on the shot) hide everything at z > 0: the ground becomes a box with an earth section face at z = -0.06
  (at z = 0 it z-fought the foundation's cut faces), the tower and enclosure switch to their half copies.
- Cast: monks farm_john (you), farm_grandpa, farm_noah, farm_gerald, farm_daniel (robes repainted, a closed robe cylinder on the
  hips, rope belt, tonsure fringe); Vikings farm_lumber_joe, farm_fisherman, farm_marcus, farm_ethan (tunics, helmets, shields,
  spear / axe). Accessories hidden except moustaches. Avatar head meshes have EMPTY material names after the Alti face swap:
  measure the head from `c.head`'s non-`acc_` meshes.
- Meme faces: the troll face (Alti `trolle`) on the Viking strolling in (7.7-10.2) and on the last monk pulling the ladder up (46.6-47.6).
- Colour vs mono: "a raised doorway" (door + jambs), "a conical stone cap" (the cap rings), "bellhouse" (the bell). One impact frame
  (mode 1) on the capstone seal (36.98 s). No shockwave (it fringes).
- Gotchas: ringWall end faces were wound backwards at first (cut faces invisible); the church sits on the door line (DA, 47 out):
  cameras along DA past r ~ 33 end up inside it.
- Words: video-farm assets/youtube/2s-1caZhL9o/analysis/words.json (faster-whisper small; "sales" -> "sails").
- Build `python tools/ep1026/prep.py`, stills `bash tools/ep1026/st.sh <scale> <t...>` (RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov&cut=1),
  render `python tools/runpod_render.py render ep1026 --fps 60 --samples 1`, finish `python tools/ep1026/finish.py`, then
  video-farm `python tools/finalize.py irish_round_tower --take recordings/irish_round_tower/ep1026 --recipe story --cuts 9x16 --no-captions`.
