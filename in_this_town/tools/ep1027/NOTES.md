# ep1027: If You Hear A Voice Calling You (remake of Secret Zone's YouTube Short 777wX305rCc, 62.2 s, 9:16)

The reference is an analog-horror rules card (white pictograms on black). Remade beat for beat on its original audio (copied
bit for bit by finish.py) as a warm-lit night in ep937's dollhouse (`engine/house937.js`): the kid plays a Roblox obby (drawn on the TV
canvas) in headphones, mom waves in the hall and calls "DINNER'S READY!" from a kitchen built downstairs, a tall red featureless entity
(procedural, `makeEntity()`) stands beside her, in the doorway, steps into the room, and leans over his chair. The reference's white
capital captions, its FIRST / SECOND / THIRD / AND FINALLY cards, sound rings (regular pulses for the entity), a red X, loop arrows,
a muted speaker, the eye-contact line, the TV warning / volume / ALT+F4 / power-off, two-frame VHS bands at the cuts.

- Director `web/episodes/ep1027.js` (all on one 2D canvas + the 3D set). Cast farm_jake (the kid, headphones built per head bbox),
  farm_charlotte (mom, blonde + pink as ep937).
- Meme faces: Alti `cool` (sunglasses) on "under no circumstances..." (21.5-24.6), the troll face `trolle` at the end (61.3-62.2).
- Colour vs mono: the entity alone in colour at "a mimicry event" and "the manifestation becomes physical". One impact frame at 42.12
  (it crosses the threshold); the lights flicker there.
- Checks: headphones front / side / back, hands at the mouth, mom's cupped call, the entity's head over the chair back and its arm past
  the open door leaf (path moved 0.4 off it), frame strips through the step-in and the door slam (no ghosting).
- Build `python tools/ep1027/prep.py`; stills `bash tools/ep1027/st.sh <scale> <t...>` (RENDER_QUERY=dbgcam=x,y,z,lx,ly,lz,fov);
  render `python tools/runpod_render.py render ep1027 --fps 60 --samples 1` (RTX 3080 Ti, $0.011); finish `python tools/ep1027/finish.py`;
  video-farm `python tools/finalize.py if_you_hear_a_voice_calling_you --take recordings/if_you_hear_a_voice_calling_you/ep1027 --recipe story --cuts 9x16 --no-captions`.
- Final: if_you_hear_a_voice_calling_you_549_9x16.mp4.
