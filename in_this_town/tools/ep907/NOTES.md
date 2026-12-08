# ep907: Two Time Loses His Limbs (remake of YouTube RYQNZJhA8nU, Raze24)

The user: "remake this video with the original audio. The shooter shoots the other character, limb by limb. Make it more
dramatic when each limb is shot." 9:16, 12.7 s, on the original audio (reference + analysis in video-farm
`assets/youtube/RYQNZJhA8nU/`).

## Shots (times after start)
| t | limb | escalation |
|---|---|---|
| 4.84 | right arm | 3-frame hit-stop, impact frame (white on black), punch-in, mono beat 0.12 s |
| 8.26 | left arm | 5 frames, inverted impact, reverse wide on the line of fire, whip to the limb |
| 10.80 | leg | 6 frames, impact frame, low wide behind the gunman |
| 11.02 | other leg (double tap) | 8 frames, inverted + white impact, punch-in, the torso drops onto the road |

Each: muzzle flash + light, tracer, slide blowback, brass casings, toon blood burst / spray / drips, the limb flying off
with a spin and bouncing (a deterministic box-corner sim, settles on a long face), focus lines, shockwave + chroma,
escalating camera shake, a reaction face between shots. The gunshot SFX get heavier per shot (tools/ep907/mix.py).

## Pipeline
    python tools/ep907/mktl.py ; python tools/ep907/mix.py
    python tools/runpod_render.py render ep907 --fps 60 --samples 1
    python tools/ep907/finish.py
    (video-farm) python tools/finalize.py two_time_loses_his_limbs --take recordings/two_time_loses_his_limbs/ep907 --recipe story --cuts 9x16

## Credits (all CC0 1.0, Freesound, licence checked on each page 2026-12-06)
- 402789 acidsnowflake (small pistol indoors), 147317 udikagan (gun shot close), 427594 michorvath (.22 magnum),
  127846 GaryQ (slow-motion gunshot): gunshot layers
- 138481 JustInvoke (Bullet Blood 4): the flesh impact
- 210102 GrayJoy (brass casing drops), 580287 kmmediafactory (bullet shell): casings
- The set: Polyfork's Neighborhood Pathways kit (CC BY 4.0, already recorded with the kit in web/assets/polyfork).

## Final 497 (2026-12-07): the floating fixed (487 superseded)
The user: "the two characters look like they are floating in air". `infinitetower.js jointify()` reads each mesh's geometry
bounds (captured avatars are baked that way) and resets mesh.position, so on makeCharacter's procedural bodies it pulled the
legs, shoes, sleeves and hands onto their pivots: shoes at the hips (they read as belts), soles ~1 stud above the road. The
episode now bakes the limb meshes first (`bakeLimbs`), plants the soles (`plant`), adds contact shadows, spins the severed
limbs about their own centres and lays them flat. Also: no colour split (uChroma) after the shots, it doubled every edge.
