# ep769 (UNH-010 "Your Toaster Moves In With Your Neighbour", revision 2): model, plate, music and sound credits

## 3D models: Sketchfab (CC BY 4.0)

Downloaded 2026-11-30 through the `sketchfab` MCP server (downloadable CC BY models only); a LICENCE.md sits beside each.

| file | used as | credit |
|---|---|---|
| ../models/sf_pirate_ship/model.glb | the ship (2.6x, its water plane hidden), riding the swell | "Stylized Pirate Ship" by Maksim Batyrev, https://sketchfab.com/3d-models/stylized-pirate-ship-1c62191534174bf7a67470fb02b97db1, CC BY 4.0 |
| ../models/sf_castle_gate/model.glb | the castle gatehouse (its causeway walls hidden, made matte) | "Simple Castle Gate" by JJTale, https://sketchfab.com/3d-models/simple-castle-gate-0e2fa827aa034f718a35f6094fd097a7, CC BY 4.0 |
| ../models/sf_knight_helmet/model.glb | the knight's helm, cut at a plane so its own face lifts on a hinge as the visor | "Knight Helmet / Medieval Helm - Low Poly" by wallstreetgoat, https://sketchfab.com/3d-models/knight-helmet-medieval-helm-low-poly-18d1d92942944989b470f6b870f4331c, CC BY 4.0 |

## 3D models: Polyfork (CC BY 4.0)

Public `/cdn/<id>.glb` files (no account), credit the author.

| file | model | credit |
|---|---|---|
| wooden-canoe-1d00c5.glb | Wooden Canoe | "Wooden Canoe" by Polyfork, https://polyfork.dev/asset/wooden-canoe-1d00c5, CC BY 4.0 |
| trombone-f9069e.glb | Trombone | "Trombone" by Polyfork, https://polyfork.dev/asset/trombone-f9069e, CC BY 4.0 |
| suitcase-6c392f.glb | Suitcase | "Suitcase" by Polyfork, https://polyfork.dev/asset/suitcase-6c392f, CC BY 4.0 |
| saguaro-cactus-6b27eb.glb | Saguaro Cactus | "Saguaro Cactus" by Polyfork, https://polyfork.dev/asset/saguaro-cactus-6b27eb, CC BY 4.0 |

Also used, already in this folder and credited in LICENCE.md: old-lighthouse-48ca6c, large-coastal-boulder-a2cab1,
prickly-pear-cactus-57e065, farm-dog-723730. Kit parts (`../pfkits/*`, CC BY 4.0, one line per part in each kit's
CREDITS.txt): Neighborhood Pathways (the street, the castle lawn's trees and shrubs) and Open Plan (the living room and the
kitchen).

## Built in code

`web/engine/toaster769.js` (the toaster on wheels, bread, ironing board, iron, lasagne, the teal backdrop, pirate hat and
eye patch, the clapping cactus, shutter, rope, keys) and `web/engine/unh770.js` (the quilted mummy sleeping bag with its
zip and hood, the knight's plate armour fitted to the avatar's own limbs, the sea, grass and wind).

## Plates, music, sound

- Sky / sea plates: Ponlai stills (MIT, tools/ponlai.py): `fight_sky0-5` (day ring), `ep767_sea0/1/5` (sea ring).
- Water, grass, wind, the role-swap pops, spray, glints and the impact frames: code (`web/engine/unh770.js`) on the
  vfxkit (`web/engine/vfxkit`, MIT, see its LICENSE.md).
- Music: one Lyria 3 Pro bed generated through OpenRouter for these videos (crash-sandbox
  `assets/music/your_toaster_moves_in/bed_a.mp3`); this video plays one continuous section of it (from 48.0 s).
- Narrator: ElevenLabs library voice Liam on eleven-v4 (tools/ep769/narr2.py).
- Sound effects: ProSoundEffects clips from Roblox's licensed audio library (build/ep769/sfx) and synthesised pieces
  (tools/ep769/mix.py). No canned laughter.
- The leads and supporting roles are the farm's trendy R15 Roblox avatars, costumes fitted in code. The extras (the dog walker)
  are local-only models (`web/assets/models/local/`, never committed or uploaded).
