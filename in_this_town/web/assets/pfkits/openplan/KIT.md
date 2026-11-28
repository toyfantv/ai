# Open Plan

**Building with this? Read `API.md` (one paragraph: the whole API of kit.mjs, stage.mjs and clips.mjs) and stop.**
Three lines build the place: `import { buildKit } from './kit.mjs'; const place = await buildKit({ folder: './' }); scene.add(place.group);`. The rest of this file is reference.

https://polyfork.dev/kit/open-plan-b2ebd3

63 of 63 parts, packed 2026-11-17.
Kits fill up over time: if this says fewer parts than the site does, re-download.

## What is in this folder

Every part twice: `<part>.glb` for any engine, `<part>.mjs` as a drop-in three.js
module with its options. `scene.glb` is the composed kit scene, the whole thing
arranged as one file.

BUILD THE WHOLE PLACE IN ONE CALL. `kit.mjs` in this folder does it:

```js
import { buildKit } from './kit.mjs';          // serve this folder over http
const place = await buildKit({ folder: './' });   // all 281 placements, merged to a few draw calls
scene.add(place.group);                        // then place.tick(elapsedSeconds) in your loop
```

You get `place.bounds`, `place.boxes()` (a Box3 per placement tall enough to walk into),
`place.of(key)`, `place.terrain` with `place.groundAt(x, z)`, and the placed people idling.
LIGHT IT WITH `stage.mjs`, not with ACES tone mapping at exposure 1: these colours are authored for
no tone mapping under a hemisphere, a warm key and a cool rim, and the usual tutorial rig turns them
muddy. `const look = stage(renderer, scene, { time: 'day' }); look.shadows(place.group);
look.ground(place); await place.surround(); look.follow(player);` then `look.update()` each frame.
`look.setTime(0..1)` runs day to night. `place.surround()` scatters the kit's own trees past its edge.

`clips.mjs` makes any of the humanoids walk: `const anim = await animate(character);
anim.locomotion(metresPerSecond)`. The page needs an import map for `three` and `three/addons/`.

`LAYOUT.json` is the composition: 281 placements of 61 parts, the arrangement
every picture of this kit was taken in. Each row is a part key, a position in
metres (`x`,`y`,`z`, Y up), rotations in degrees (`ry` about Y, and `rx`/`rz` where
present, applied in XYZ order: an upright turn can be written rx = rz = 180 with ry),
an optional scale `s`, and `params` — the knob values
that placement was built with, where they differ from the part's defaults.

```js
for (const p of LAYOUT) {
  const o = createAsset({ THREE, ...(p.params || {}) });   // from `${p.part}.mjs`
  o.position.set(p.x, p.y, p.z);
  const D = Math.PI / 180;   // all three, XYZ order (three.js's default): some upright rows say rx = rz = 180
  o.rotation.set((p.rx || 0) * D, (p.ry || 0) * D, (p.rz || 0) * D);
  if (p.s) o.scale.setScalar(p.s);
  scene.add(o);
}
```

The row whose part is `_terrain` is the ground rather than a model: it carries a
`module` and the knobs `terrain.mjs` was generated with.

## Using them together

The kit agrees on the knobs below. Knobs not listed here are local to one part, vary them freely.

- **`lived_in`** (63 of 63 parts): 0 to 1. One value per scene, passed to every part that has it.
- **`colorway`** (63 of 63 parts): 57 different option sets. Every part has this knob and its values are curated for that part, so a
  value from one part is not valid on another. Each `.mjs` lists its own in the header.

Snap positions to the 1m grid and rotate in 90 degree steps: tiles are whole 1m modules with flush edges, so copies butt seamlessly. The floor and ground tiles sit ON y=0 and their walkable top is at y=0.05 m (their own thickness), so stand what goes on them at y=0.05, and at y=0 where there is no tile. The scene editor at https://polyfork.dev/editor snaps to this automatically.

**Scale.** Everything snaps to a 1m grid: wall, floor and ceiling modules are exactly 1x1m in plan, walls are 2.6m tall (one storey, floor slab top to ceiling underside) with flat faces exactly on the module edges so runs butt seamlessly, doorways are 2.1m tall, worktops 0.9m, seats 0.45m, tables 0.75m, and every freestanding piece states a footprint in whole or half module multiples.

**Palette.** `#E3CBA5`, `#D2B084`, `#B8946A`, `#8A6244`, `#6B4A32`, `#4E3423`, `#F8F4EF`, `#F3EEE8`, `#ECE7E0`, `#B4AAA0`, `#8C837A`, `#5E5851`, `#E0C078`, `#C9A24B`, `#8A6E2E`, `#FAF8F3`, `#F0F2F1`, `#E3E6E4`, `#CFC3B0`, `#A89A85`, `#7C7263`, `#C4623F`, `#D9A02B`, `#7E9179`, `#3E7C86`, `#7A4A5E`, `#5B8551`, `#3F6440`, `#47423C`, `#2E2A26`, `#1B1E22`

## Parts

63 parts. `PARTS.json` beside this file lists each one on one line: file, size, knobs with their options and defaults, colour zones, rig nodes, lit zones. `grep '"<key>"' PARTS.json` rather than opening its `.mjs`.

Every part also has its own page with renders and live options:
https://polyfork.dev/kit/open-plan-b2ebd3

## Building this with an AI agent?

Point it at https://polyfork.dev/prompt.txt. The same assembly contract above is
machine-readable at https://polyfork.dev/api/kits/open-plan-b2ebd3 (the `usage` field), and it
updates as the kit fills up, which this file does not.
