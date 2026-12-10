# ep1011: "Season 1 villains must make at least ONE return" (remake of YouTube 5i3flfJIMYE, Chips and Gears, on its original audio)
The original is a voiced Tumblr text post (only the post's text on screen, two male voices). This stages the conversation, 9:16, 17.8 s:
the hero (blue suit, red cape) steps into HERO HQ and finds his season 1 villain (purple, high collar, a red mug) on the couch;
the troll face on "I haven't learned a d*mn thing"; on "This is season five" his thumb goes over his shoulder to a dragon over
the burning city behind the window; two teammates sprint past the window on "The good guys have bigger problems than me"; the big
teammate leans in for a pat on "I think they like me hanging around"; "the good old days" pushes in on a framed SEASON 1 photo of
the two of them fighting while the room drains to warm sepia (only the photo keeps its colour).
Words, lines and beats: faster-whisper word times (crash-sandbox assets/youtube/5i3flfJIMYE/analysis/words.json) -> mktl.py.
    python tools/ep1011/mktl.py ; python tools/runpod_render.py render ep1011 --fps 60 --samples 1 ; python tools/ep1011/finish.py
    (video-farm) python tools/finalize.py season_1_villains_must_make_one_return --take recordings/season_1_villains_must_make_one_return/ep1011 --recipe story --cuts 9x16
Stills: bash tools/ep1011/shots.sh <name> <t...>; RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov&nocm=1" for a free camera.
Gotchas: the procedural legs are one pants box, so jointify() puts the "knee" at the ankle: bakeLimbs() here splits the pants into
thigh + shin too (as the arms) so seated knees bend. In this Alti pack 'happy', 'suspicious', 'pain', 'dizzy' are whole troll
faces (use 'grin' / 'skeptic' for the ordinary ones; 'trolle' is the troll face). A seated character needs his knees past the
cushion's front edge or the shins vanish into it. Models: web/assets/polyfork/LICENCE_ep1011.md.
