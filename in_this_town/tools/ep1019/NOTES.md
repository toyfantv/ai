# ep1019: Ranked Pun Lobby (remake of YouTube goNZ_TCWSz8, BrochachoYT, 29.0 s, 9:16)

Two rival lawyers trade ocean puns as text messages ("sea u later", "shore", "stop being a beach", "tide up", "current-ly",
"corallation", "water you saying?") under a "RANKED LOBBY" header, ending on "WHO WON?". Remade beat for beat on the original
audio (copied unchanged): the Short's chat bubbles are drawn on a 2D overlay canvas (grey left = the maroon suit, blue right =
the blue suit, its own spelling), and each cut swaps the sea behind the speaker as the Short's backdrops do.

- Director `web/episodes/ep1019.js`; kit `web/engine/pun1019.js`: a sea shader (waves, sky reflection, sun glitter, shore lace and
  swash), the beach heightfield with a wet band, a giant curling wave (a swept profile, self-lit vertex colours, spray), an
  ocean-currents chart, an underwater reef (procedural corals + Polyfork fish, light shafts), a giant glass that fills from a jug.
- Recast: farm_city_man twice, repainted (blue suit + red tie + black spiky hair; maroon suit + white jabot + silver hair).
- Meme faces: the troll face (Alti `trolle`) on "sea what I did there??" (10.15-11.75), Alti `pokerface` in the glass (25-29).
- Transmission (MeshPhysical) glass/water didn't show in this pipeline: plain transparent materials with a fresnel alpha instead.
- Words: video-farm assets/youtube/goNZ_TCWSz8/analysis/words.json (faster-whisper small). Cuts by scdet: 2.8 4.5 5.7 8.68 9.48
  12.31 15.55 17.05 18.55 19.0 22.36 23.29 25.0; "WHO WON?" 26.5.
- Build: `python tools/ep1019/mkep.py`; stills `bash tools/ep1019/st.sh <scale> <t...>` (`RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov`
  in metres); render `python tools/runpod_render.py render ep1019 --fps 60 --samples 1`; finish `python tools/ep1019/finish.py`.
- Polyfork props: see LICENCE notes in web/assets/polyfork (palm-tree, date-palm, beach-parasol, beach-ball, beach-bucket, starfish,
  lifebuoy-on-a-post, beach-flag-pole, boats, reef fish/crab, sunken boat, rocks).
