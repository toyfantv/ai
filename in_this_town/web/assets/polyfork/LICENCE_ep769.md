# ep769 (UNH-010 "Your Toaster Moves In With Your Neighbour"): model, plate, music and sound credits

## 3D models: Polyfork (CC BY 4.0)

Fetched 2026-11-29 from the public `/cdn/<id>.glb` files (no account), licence CC BY 4.0 (credit the author). Placed,
scaled and posed in code (engine/toaster769.js, episodes/ep769.js); the cow is skinned and posed bone by bone (sitting in
the bath, standing on a stool, reading a paper).

| file | model | credit |
|---|---|---|
| cow-base.glb | Cow | "Cow" by Polyfork, https://polyfork.dev/asset/cow-base, CC BY 4.0 |
| toaster-0d6c5c.glb | Toaster | "Toaster" by Polyfork, https://polyfork.dev/asset/toaster-0d6c5c, CC BY 4.0 |
| wooden-canoe-1d00c5.glb | Wooden Canoe | "Wooden Canoe" by Polyfork, https://polyfork.dev/asset/wooden-canoe-1d00c5, CC BY 4.0 |
| trombone-f9069e.glb | Trombone | "Trombone" by Polyfork, https://polyfork.dev/asset/trombone-f9069e, CC BY 4.0 |
| pineapple-bb287a.glb | Pineapple | "Pineapple" by Polyfork, https://polyfork.dev/asset/pineapple-bb287a, CC BY 4.0 |
| castle-gatehouse-4ed5c6.glb | Castle Gatehouse | "Castle Gatehouse" by Polyfork, https://polyfork.dev/asset/castle-gatehouse-4ed5c6, CC BY 4.0 |
| pirate-galleon-2e9aea.glb | Pirate Galleon | "Pirate Galleon" by Polyfork, https://polyfork.dev/asset/pirate-galleon-2e9aea, CC BY 4.0 |
| suitcase-6c392f.glb | Suitcase | "Suitcase" by Polyfork, https://polyfork.dev/asset/suitcase-6c392f, CC BY 4.0 |
| saguaro-cactus-6b27eb.glb | Saguaro Cactus | "Saguaro Cactus" by Polyfork, https://polyfork.dev/asset/saguaro-cactus-6b27eb, CC BY 4.0 |

Also used, already in this folder and credited in LICENCE.md: old-lighthouse-48ca6c, large-coastal-boulder-a2cab1,
prickly-pear-cactus-57e065, rustic-wooden-ladder-a40b5f, farm-dog-723730.

Kit parts (`../pfkits/*`, CC BY 4.0, one line per part in each kit's CREDITS.txt): Neighborhood Pathways (the street:
two-storey family house, porch-front cottage, picket fence, front walk, sidewalk slab, foundation shrubs, ornamental
trees) and Open Plan (the living room, bathroom and kitchen: sofa, rug, floor lamp, houseplant, framed art, bath, vanity
basin, towel rail, kitchen island, worktop, base and wall cabinets, fridge-freezer, pendant light).

## Built in code

`web/engine/toaster769.js`: the chrome toaster on wheels (open slots, lever, MINE sticker), bread, ironing board, iron and
lasagne, the teal backdrop, sleeping bag, pirate hat and eye patch, the clapping cactus arms, the stepped pyramid with its
slot and door, the cloud, the volcano and lava, nemes and sunglasses, the astronaut's helmet and pack, the knight's
helmet with its hinged visor, gown and veil, bow tie, snorkel and mask, shower cap, towel, microphone, butter and knife,
the wedding arch and chairs, fishing rod, guests' hats, bath foam and water. VFX from `web/engine/vfxkit` (MIT, see its
LICENSE.md).

## Plates, music, sound

- Sky / sea plates: Ponlai stills (MIT, tools/ponlai.py): `fight_sky0-5` (day ring), `ep767_sea0/1/5` (sea ring),
  `heart_dusk` (the volcano).
- Music: one Lyria 3 Pro bed generated through OpenRouter for this video (crash-sandbox
  `assets/music/your_toaster_moves_in/bed_a.mp3`), one continuous section of it (tools/ep769/mix.py).
- Sound effects: ProSoundEffects clips from Roblox's licensed audio library (copied from the sibling episodes' caches into
  build/ep769/sfx) and synthesised pieces (tools/ep769/mix.py). No canned laughter.
- The leads and every supporting role are the farm's trendy R15 Roblox avatars. The extras (the fisher, the dog walker,
  the wedding guests) are local-only models (`web/assets/models/local/`, never committed or uploaded).

Paid API spend for this video: OpenRouter only (the narration's ElevenLabs v3 clips and the Lyria bed), about $0.25 at most.
