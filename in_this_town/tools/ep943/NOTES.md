# ep943: the upside-down umbrella (remake of YouTube 2UnkUY28ySw, MindFlip Stories, 14.07 s, on its original audio)
The original is a 2D stickman gag; this rebuilds it in 3D with the same timing and joke. No speech in it (music + effects), so no
captions, as the original. Riders: farm_guest_2016 twice (hats hidden), recoloured; Flip gets procedural spiky hair (engine/umbrella943.js).
Beats: 0 rain, Gus laughs at Flip's upside-down umbrella filling with rain | 6.0 desert: Gus pinks then goes lobster red (sweat, steam,
battery drains), Flip's bowl drips through a tube onto his head | 9.25 close-up: Gus gasps, battery empty | 9.783 wide: Gus dries out
into a beige husk, Flip rides on blissful.
    python tools/ep943/mkep.py ; python tools/runpod_render.py render ep943 --fps 60 --samples 1 ; python tools/ep943/finish.py
Stills: EP=ep943 bash tools/ep943/st.sh <scale> <t...> (RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov | dbgr=1 prints wrist vs grip).
Gotchas: the farm avatars' arm-side signs (c.sx) came out equal on this rig: pick each hand's grip by the shoulder's world side.
The Alti head shell is the head mesh with an empty material name: retint by replacing every visible non-accessory head mesh.
