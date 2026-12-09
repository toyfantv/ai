# ep949: Coolkidd Ragebaits Elliot (remake of YouTube dI7RBsasmPM, Raze24, Forsaken, on its original audio)
9:16, 21.2 s. Coolkidd keeps pushing a crosswalk button; the DON'T WALK box answers WAIT. / WAIT! / WAIT DUDE! / WAAIT! /
WAAAIT!, because Elliot at a desk with a big orange button is the one answering; he loses it and slams his face onto the keys.
Shots, presses, sign text and caption times were read off the original frame by frame (crash-sandbox
assets/youtube/dI7RBsasmPM/analysis: cap10.png, sign_*.png); faster-whisper only confirmed the words (CPU was saturated).
Cast: ep907's procedural blocky bodies (bakeLimbs before jointify, soles planted, contact shadows) + Alti faces; Elliot is
seated by measuring his thighs' underside onto the chair cushion (a ray cast), his head stops on the keys in the slam.
    python tools/ep949/mktl.py ; python tools/runpod_render.py render ep949 --fps 60 --samples 1 ; python tools/ep949/finish.py
    (video-farm) python tools/finalize.py coolkidd_ragebaits_elliot --take recordings/coolkidd_ragebaits_elliot/ep949 --recipe story --cuts 9x16
Stills: bash tools/ep949/shots.sh <name> <t...>; RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov" for a free camera.
Models: web/assets/polyfork/LICENCE_ep949.md.
