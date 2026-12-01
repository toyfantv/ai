# ep770 (UNH-011 "There's a Cow in Your Bath"): model, plate, music and sound credits

## 3D models: Sketchfab (CC BY 4.0)

Downloaded 2026-11-30 through the `sketchfab` MCP server (downloadable CC BY models only); a LICENCE.md sits beside each.

| file | used as | credit |
|---|---|---|
| ../models/sf_bathtub/model.glb | the bath, and the tall bath (the same model with its walls drawn up) | "Classic Bathtub" by RenderArteStudio, https://sketchfab.com/3d-models/classic-bathtub-7427e2c0c32c44b89deb058f6583742a, CC BY 4.0 |
| ../models/sf_astro_helmet/model.glb | the astronaut's helmet (a gold reflective visor material, condensation inside it) | "Astronaut Helmet" by Medhatelo, https://sketchfab.com/3d-models/astronaut-helmet-315605194a474c7b95cd2a9083985d22, CC BY 4.0 |
| ../models/sf_lounger/model.glb | the cow's sun lounger | "Wooden Lounge Chair Beach Sun Lounger" by Mickey-SaN, https://sketchfab.com/3d-models/wooden-lounge-chair-beach-sun-lounger-f52ef3528230465cb28c640b1ee28de0, CC BY 4.0 |
| ../models/sf_palms/model.glb | the palms at the beach (swaying in the wind) | "Stylized Palm tree set" by Parelaxel, https://sketchfab.com/3d-models/stylized-palm-tree-set-b84b734847344cb6a81b9102a64ac63b, CC BY 4.0 |

## 3D models: Polyfork (CC BY 4.0)

Public `/cdn/<id>.glb` files (no account), credit the author. The cow is skinned and posed bone by bone.

| file | model | credit |
|---|---|---|
| cow-base.glb | Cow | "Cow" by Polyfork, https://polyfork.dev/asset/cow-base, CC BY 4.0 |
| trombone-f9069e.glb | Trombone | "Trombone" by Polyfork, https://polyfork.dev/asset/trombone-f9069e, CC BY 4.0 |
| pineapple-bb287a.glb | Pineapple | "Pineapple" by Polyfork, https://polyfork.dev/asset/pineapple-bb287a, CC BY 4.0 |
| saguaro-cactus-6b27eb.glb | Saguaro Cactus | "Saguaro Cactus" by Polyfork, https://polyfork.dev/asset/saguaro-cactus-6b27eb, CC BY 4.0 |
| lounge-drum-table-13d029.glb | Lounge Drum Table | "Lounge Drum Table" by Polyfork, https://polyfork.dev/asset/lounge-drum-table-13d029, CC BY 4.0 |
| beach-ball-4b2a9b.glb | Beach Ball | "Beach Ball" by Polyfork, https://polyfork.dev/asset/beach-ball-4b2a9b, CC BY 4.0 |
| beach-bucket-dc52dd.glb | Beach Bucket | "Beach Bucket" by Polyfork, https://polyfork.dev/asset/beach-bucket-dc52dd, CC BY 4.0 |

Also used, already in this folder and credited in LICENCE.md: rustic-wooden-ladder-a40b5f, prickly-pear-cactus-57e065.
Kit parts (`../pfkits/*`, CC BY 4.0, one line per part in each kit's CREDITS.txt): Open Plan (the bathroom's towel rail
and vanity basin, the kitchen) and Neighborhood Pathways (the wedding lawn's trees and hydrangeas).

## Built in code

`web/engine/toaster769.js` (the stepped pyramid with its slot and door, the cloud, the volcano and lava, nemes and
sunglasses, gown, veil, bow tie, ring, snorkel and mask, shower caps, microphone, butter and knife, newspaper, the wedding
arch and chairs, guests' hats, bath foam) and `web/engine/unh770.js` (the astronaut's suit fitted to the avatar, the visor
condensation, the folded and wrapped towels, the cocktails, the JUST MARRIED ring, the parasol, the beach sea and shoreline).

## Plates, music, sound

- Sky / sea plates: Ponlai stills (MIT, tools/ponlai.py): `fight_sky0-5` (day ring), `ep767_sea0/1/5` (sea ring), `heart_dusk` (the volcano).
- Water, grass, wind, the role-swap pops, spray, embers and heat haze, glints and the impact frames: code (`web/engine/unh770.js`) on the
  vfxkit (`web/engine/vfxkit`, MIT, see its LICENSE.md).
- Music: one Lyria 3 Pro bed generated through OpenRouter for these videos (crash-sandbox
  `assets/music/your_toaster_moves_in/bed_a.mp3`); this video plays one continuous section of it (from 108.135 s, after the break).
- Narrator: ElevenLabs library voice Liam on eleven-v4 (tools/ep769/narr2.py).
- Sound effects: ProSoundEffects clips from Roblox's licensed audio library (build/ep769/sfx) and synthesised pieces
  (tools/ep769/mix.py). No canned laughter.
- The leads and supporting roles are the farm's trendy R15 Roblox avatars, costumes fitted in code. The extras (the wedding guests)
  are local-only models (`web/assets/models/local/`, never committed or uploaded).
