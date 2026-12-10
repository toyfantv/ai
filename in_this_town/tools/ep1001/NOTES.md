# ep1001: "Baby Egg Stole His Dad's Moustache?!" (parody remake of YouTube Bh-w20O-EvY, Xonova USA, 26 s, on its original audio, unchanged)
The Short's format: a story panel on top (46%), a drink-runner game below. Both in one scene: the runner on layer 0 (main camera), the beach
stage far away (x 1000, layer 1) filmed by a second camera into a render target and composited by a pass after the AO (ep1001.js COMP).
Cast: code-built parodies (engine/egg1001.js): a blue spiky speedster, a round red-coated doctor with a huge orange moustache, his bald baby;
Alti faces, the baby's troll face (Alti 'trolle') once he has the big moustache. Lines from faster-whisper (small.en) word times, mktl.py.
Beats: 0 box ("Is that a mini Eggman?") | 4.06 / 6.36 baby "I will destroy you!" | 7.88 "Aww, you're too cute to be evil." | 11.1 the doctor
leaps in | 12.78 "Give me back my baby!" | 16.42 "Wait, that's your son?" | 17.86 green flash, the moustaches swapped | 18.36 "Not my mustache!" |
19.95 the yank | 21.35 off: impact frame + mono beat | 21.75 scream | 22.8 hands up | 24.6 the troll-faced baby close-up.
    python tools/ep1001/mktl.py ; python tools/runpod_render.py render ep1001 --fps 60 --samples 1 ; python tools/ep1001/finish.py
    (video-farm) python tools/finalize.py baby_eggman_stole_his_dads_mustache --take <full path>/recordings/baby_eggman_stole_his_dads_mustache/ep1001 --recipe story --cuts 9x16
Stills: COLS=4 bash tools/ep1001/shots.sh <name> <t...>; RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov" (story camera, x relative to the stage), gcam= the game camera.
Models: web/assets/polyfork/LICENCE_ep1001.md.
