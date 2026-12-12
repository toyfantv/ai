# ep1028: Don't Give Your Alien Cat Food (remake of YouTube 44jEbNYP4y0, codebruh, 101.5 s, 9:16)

The Short's original audio (copied unchanged; its music is "Accralate" by Kevin MacLeod, CC BY 4.0) over a three.js
remake, beat for beat:
- 0-13 s: a saucer crashes in your backyard (fence boards fly, an impact frame); the alien climbs out, wheezes and turns
  blue; you run a hose from his ship into a plastic dome with glove sleeves ("That's the bubble").
- 13-22 s: he jumps like back home and splats flat like jell-o (impact frame), "6×" heavier; you dig him a pond, he floats.
- 22-31 s: his stomach growls; cat food (he won't touch it); a pizza slice, then the whole box.
- 31-41 s: at 3 a.m. he turns the baby monitor into a phone and calls home; by morning 40 pizzas on the porch (×17, ×40);
  you take the phone away: no more pizza.
- 41-55 s: a fishbowl helmet, he unzips the dome, sneaks into the kitchen, eats the fridge's food, then the fridge; you
  swap the zipper for a steel hatch with a wheel; he eats the hatch.
- 55-67 s: Friday he lies flat and empty: a shed skin; the real one is behind you, big, with new lungs, and walks out.
- 67-86 s: the neighbour films over the fence; a black SUV, two men in suits at your gate; a party hat, you sell him as a
  bounce house (troll face); one takes off his shoes and jumps in; the growl; the men make it out, the SUV doesn't.
- 86-101 s: night, watching the sky; a light over the house is the mothership; the beam takes him and you; on his planet
  he builds you a new home: your backyard in a glass tank, with a bowl of cat food.

- Director `web/episodes/ep1028.js`; kit `web/engine/alien1028.js` (yard, dome, alien rig, props, kitchen, room, tank).
- Words: video-farm `assets/youtube/44jEbNYP4y0/analysis/words.json` (faster-whisper). One or two lowercase white words.
- The dome glass is a fresnel ShaderMaterial (transmission glass renders invisible); its sun glint (`K.GLASS_SPEC`) is
  0.2 by day and 0 at night (at 0.45 it read as a white flare blob).
- The 9:16 crop's horizontal fov is narrow (fov 54 ≈ 31°): sleeves, the zipper and the hatch in front of a camera fill
  the frame. Shoot in-dome beats from inside the dome or from the sides, never through the front sleeves.
- Gotchas fixed: `A.reset()` didn't restore the alien's colour (blue stayed after "turning blue"); the hatch's carry
  position held over into later stills (the hatch is now re-placed each frame); the bounce-house sign stood on the men's
  escape path and hid them; the gate leaf hid the men (it opens at 71.5 now).
- Models: Polyfork, CC BY 4.0 (`web/assets/polyfork/LICENCE_ep1028.md`).
- Build: `python tools/ep1028/mkep.py`; stills `bash tools/ep1028/st.sh <scale> <t...>`, sheets
  `SZ=270 COLS=8 bash tools/ep1028/shots.sh <name> <t...>` (`PROBE='<js>'` prints an expression per still,
  `window.__ep1028` = { W, THREE, ctx, T }); render `python tools/runpod_render.py render ep1028 --fps 60 --samples 1`;
  finish `python tools/ep1028/finish.py`; then video-farm `python tools/finalize.py dont_give_your_alien_cat_food
  --take recordings/dont_give_your_alien_cat_food/ep1028 --cuts 9x16 --recipe story`.
