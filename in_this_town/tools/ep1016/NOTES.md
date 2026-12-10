# ep1016: Sonic's 100 Billion Dollar Suit (parody remake of YouTube CSIzvE60cBQ, ClutchX, 23.6 s, 9:16)

The Short's title ("Sonic Broke Gugu Gaga's Favorite Toy!") does not match what it shows: a split screen, a suited blue hedgehog
on a throne rejecting a mud-caked pink one (Portuguese dialogue), and below it a mobile runner game telling the same story.
Remade beat for beat on the original audio (copied unchanged), Portuguese word captions as in the Short (her words yellow, his cyan).

- Director `web/episodes/ep1016.js`; kit `web/engine/gugu1016.js` (hedgehog rig + modelled faces + mud, throne/palace set, runner track).
- Split screen: two cameras with `camera.setViewOffset(1080, 960, 0, 0 | -960, 1080, 1920)`, each render copied to a 2D overlay
  canvas (top / bottom half); per-half impact frames via the 2D canvas filter (shove 9.9 s, the bully's mud dives 2.3 s / 13.68 s).
- Meme face: the troll face (Alti `trolle`) on both girls for "Nem pensar!" (19.15-20.36 s): a sphere-cap decal on the hedgehog,
  the Alti face on the avatar; the modelled face is hidden while it shows (no double faces).
- Avatars: farm_city_woman (repainted red dress), farm_ep29_runner (blue tracksuit), farm_city_man (navy suit).
  farm_suit_candidate's layered jacket breaks under jointify (a black slab): don't use it posed.
- Words: video-farm assets/youtube/CSIzvE60cBQ/analysis/words.json (faster-whisper small, language pt).
- Build: `python tools/ep1016/mkep.py` (timeline + JSON), stills `bash tools/ep1016/st.sh <scale> <t...>`
  (`RENDER_QUERY=dbgcam=top|bot,x,y,z,lx,ly,lz,fov`), render `python tools/runpod_render.py render ep1016 --fps 60 --samples 1`,
  finish `python tools/ep1016/finish.py`.
