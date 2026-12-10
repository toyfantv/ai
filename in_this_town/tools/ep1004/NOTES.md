# ep1004: "Chicky's Halloween Mask (BTS)" (parody remake of YouTube Y4d4JO8j0LQ, Ben_L_007, on its original audio, unchanged)
Split frame like the Short: blurred backdrop, "Final Render" | "BTS" labels, the finished shot left, a pastel viewport playblast
(rig bones, control curves) right; each frame renders the scene twice (BTS pass, then final) and a 2D canvas composes them.
Chicky (an original yellow chicken mascot) and the mask wall: web/engine/chick1004.js. The troll mask uses Alti's trolle (git-ignored).
    python tools/ep1004/mkep.py ; python tools/runpod_render.py render ep1004 --fps 60 --samples 1 ; python tools/ep1004/finish.py
Stills: COLS=4 bash tools/ep1004/shots.sh <name> <t...>  (one pass full frame: RENDER_QUERY="pass=final&dbgcam=x,y,z,lx,ly,lz,fov" bash tools/ep1004/st.sh 0.5 <t>)
