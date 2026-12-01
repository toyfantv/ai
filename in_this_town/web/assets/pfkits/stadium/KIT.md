# Stadium

**Building with this? Read `API.md` (one paragraph: the whole API of kit.mjs, stage.mjs and clips.mjs) and stop.**
Three lines build the place: `import { buildKit } from './kit.mjs'; const place = await buildKit({ folder: './' }); scene.add(place.group);`. The rest of this file is reference.

https://polyfork.dev/kit/stadium-5db167

71 of 71 parts, packed 2026-12-01.
Kits fill up over time: if this says fewer parts than the site does, re-download.

## What is in this folder

Every part twice: `<part>.glb` for any engine, `<part>.mjs` as a drop-in three.js
module with its options. `scene.glb` is the composed kit scene, the whole thing
arranged as one file.

BUILD THE WHOLE PLACE IN ONE CALL. `kit.mjs` in this folder does it:

```js
import { buildKit } from './kit.mjs';          // serve this folder over http
const place = await buildKit({ folder: './' });   // all 424 placements, merged to a few draw calls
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

`LAYOUT.json` is the composition: 424 placements of 71 parts, the arrangement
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

## The ground

`terrain.mjs` generates this kit's own ground; `TERRAIN.json` holds the knob values
it is composed and photographed at. It is a program, not a mesh, so it rebuilds at
any size and the parts sit on it at the same scale they were built for.

```js
import { createAsset as terrain } from './terrain.mjs';
scene.add(terrain(await (await fetch('./TERRAIN.json')).json()));
```

## Using them together

The kit agrees on the knobs below. Knobs not listed here are local to one part, vary them freely.

- **`matchday`** (69 of 71 parts): 0 to 1. One value per scene, passed to every part that has it.
- **`colorway`** (62 of 71 parts): 59 different option sets. Every part has this knob and its values are curated for that part, so a
  value from one part is not valid on another. Each `.mjs` lists its own in the header.

Snap positions to the 1m grid and rotate in 90 degree steps: tiles are whole 1m modules with flush edges, so copies butt seamlessly. The floor and ground tiles sit ON y=0 and their walkable top is at y=0.06 m (their own thickness), so stand what goes on them at y=0.06, and at y=0 where there is no tile. The scene editor at https://polyfork.dev/editor snaps to this automatically.

**Scale.** Everything snaps to a 1m grid with a 3m storey, exactly the School and University module: the turf, running track, concourse and car park tiles are all 4x4m on a 0.05m slab with base at y=0 and tiling vertices exactly at +/-2m, walls, fences, hoardings, seating and terrace runs are 1m bays with dead-flat 0.15m-thick ends and shared posts on the bay edge, freestanding pieces take a footprint that is a clean multiple of 0.5m flat on y=0, and real sizes are real (full goal 7.32x2.44m, junior 6.4x2.14m, five-a-side 3.66x1.83m, track lane 1.22m, pitch 105x68m).

**Palette.** `#3d6b30`, `#4e8038`, `#6b8f46`, `#2e5730`, `#7a6444`, `#b0503a`, `#8e3f2e`, `#f6f7f5`, `#e4e5e1`, `#a8ada6`, `#9ba3a6`, `#7c868c`, `#66757f`, `#4a5760`, `#33383c`, `#8f8d83`, `#8b5e37`, `#9c5a2e`, `#1a5fb4`, `#13488c`, `#e8c23a`, `#f2a71b`, `#fff2d8`, `#edf5ff`, `#1d2024`, `#d8c79a`, `#c0372f`, `#e3b595`, `#b57a52`, `#7c4e33`, `#2a2019`, `#e8e6e1`

## Parts

71 parts. `PARTS.json` beside this file lists each one on one line: file, size, knobs with their options and defaults, colour zones, rig nodes, lit zones. `grep '"<key>"' PARTS.json` rather than opening its `.mjs`.

Every part also has its own page with renders and live options:
https://polyfork.dev/kit/stadium-5db167

## Building this with an AI agent?

Point it at https://polyfork.dev/prompt.txt. The same assembly contract above is
machine-readable at https://polyfork.dev/api/kits/stadium-5db167 (the `usage` field), and it
updates as the kit fills up, which this file does not.
