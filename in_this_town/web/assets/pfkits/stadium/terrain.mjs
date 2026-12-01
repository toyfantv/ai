// Stadium — procedural municipal sports-ground terrain.
//
// The ground under this kit is not countryside and it is not a park. It is a
// SPORTS GROUND: a field on the edge of a town that a council levelled, banked
// up and fenced, and every landform here is one a contractor was paid to make.
// That is what separates it from the farmland and woodland kits, and it is why
// there is no pond in it — a playing field is drained, not watered.
//
// FIVE FEATURES, and only one of them is natural.
//
//   playing-pad     the dead-level platform the pitch and the track stand on,
//                   cut out of the high side of the field and filled out over
//                   the low side. THE signature: a sports ground seen from
//                   above is a level green table on sloping country.
//   terrace-bowl    the shallow bowl of banked earth thrown up around it, with
//                   a FLAT CROWN wide enough for the stand columns and the
//                   terrace step runs to stand on. High down both touchlines,
//                   low behind one goal, absent behind the other.
//   car-park        the gravel apron at the open end, levelled to its own
//                   height a step below the playing surface.
//   boundary-bank   the low bank the hedge line and the perimeter fence run
//                   along, ringing the whole ground at a constant offset and
//                   grubbed out where the car park entrance cuts through it.
//   rough-rise      the rolling grass the whole site was cut into — the only
//                   landform on this block the weather made, and what gives the
//                   levelling something to cut and fill against.
//
// SCALE. One chunk is 64 x 64 m, which is 64 of the kit's 1 m modules and 16 of
// its 4 x 4 m tiles, so turf, track, concourse and car park tiles land on chunk
// edges rather than half a tile over the seam. The level playing surface is
// 34 x 50 m, which holds a seven-a-side pitch with its run-offs or the marked
// middle of a bigger one. A full 105 x 68 m pitch is wider than the island this
// is presented on, so it is the `pad` knob's job, not a landform's: that levels
// a square up to 112 m across on one block and 176 m at Size 3, in whole
// modules, which is the whole footprint of a six-lane 400 m track.
//
// MEASURED at the defaults. Relief above the shared field over the inner 48 m of
// chunk (7, 2): min -3.06, p05 -2.40, p25 -0.82, p50 0.00, p75 0.49, p95 2.60,
// max 2.60, with 32% of it within 5 cm of the natural floor. Over the whole
// 128 m block: min -3.67, p50 0.08, p95 2.91, max 5.93. The median sits on zero,
// which is the test that the raising features are gated: this is open grass WITH
// a ground cut into it, not a raised plateau.
//
// Face colour, area-weighted over the upward faces. Island: kept grass 38%,
// rough 28%, turf 25%, gravel 7%, bare earth 2%. Tile: kept grass 62%, rough
// 25%, turf 10%, gravel 3%, earth 1%. Every zone knob has real area to move.
//
// And the flatness, which is the thing this ground is FOR: the 34 x 50 m
// platform measures 1 mm out of level end to end, the car park apron 1 mm, and
// each bank crown is dead flat along its own length — main stand 15.10, open
// terrace 14.10, goal end 12.90, against a playing surface at 11.50 and a car
// park at 10.00.
//
// Everything below the core block is shared with every other kit's terrain and
// must not be edited here: it is vendored by tools/terrain-sync.mjs and its
// sha256 is checked by bin/terrain-check.mjs. That shared arithmetic is the only
// reason a stadium chunk and a school chunk can sit side by side without a
// crack — which matters here more than most, because this kit is built on the
// School and University grid on purpose.
import * as THREE from 'three';

/* === TERRAIN CORE v1 === (canonical copy; tools/terrain-sync.mjs vendors this
 * block verbatim into every kit's terrain module, and bin/terrain-check.mjs
 * refuses a build where any copy has drifted.)
 *
 * WHY A SHARED CORE AT ALL.
 *
 * A terrain generator per kit is easy. Terrain generators that JOIN are not,
 * and the joining cannot be bolted on later: it is a property of how every
 * generator computes its heights, so it has to be true of the first one.
 *
 * The contract is three fixed numbers and one rule.
 *
 *   CHUNK = 64 m.  One chunk is one square of world. 64 divides evenly by every
 *     kit module in the catalogue (4 m for NYC / Space Base / Retro Cars /
 *     Little Tokyo / Steampunk Farm / Coral Reef, 2 m for Medieval, 1 m for the
 *     farm kits), so a grid kit's floor tiles land exactly on chunk edges
 *     instead of half a tile over the seam. It is also about one kit diorama
 *     wide, which is what COMPOSE.md already asks for.
 *
 *   SKIRT = 4 m.  The band inside each edge where a kit's own character has to
 *     fade out. At the boundary itself the kit contributes exactly nothing.
 *
 *   res in {1, 2, 4} m.  Vertex pitch. Two chunks may only be joined at equal
 *     res: differing pitch means differing vertex counts along the seam, and no
 *     height rule can close that gap. The check tool tests every res and the
 *     assembler refuses a mismatch rather than emitting a crack.
 *
 * THE RULE: every generator's height is `baseHeight(worldX, worldZ, seed)` plus
 * its own displacement multiplied by a weight that is 0 on the boundary. So two
 * chunks from two different kits, placed side by side, agree vertex for vertex
 * along the seam, because both are evaluating the SAME pure function at the
 * same world coordinates. There is no registry, no neighbour handshake and no
 * runtime negotiation: joinability is a consequence of arithmetic.
 *
 * A consequence worth knowing: baseHeight already says where ocean is and where
 * land is, so a reef chunk is only placeable where the base is below zero. The
 * shared field sorts underwater kits from land kits instead of needing a rule.
 *
 * NO THREE.JS IN HERE. The core is pure arithmetic over plain arrays, so it can
 * be imported and diffed by a node test with no renderer, and so the kit module
 * above it owns every three.js decision. It also uses only +, -, *, /, floor
 * and sqrt: no sin, cos or pow, whose last bits are implementation-defined and
 * would let node and the browser disagree about a seam.
 */

export const TERRAIN_CORE_VERSION = 1;
export const CHUNK = 64;         // metres, square
export const SKIRT = 4;          // metres, taper band at each edge
/* Vertex pitches, finest first. 0.5 m exists for a SMALL block: a 64 m chunk at
 * half-metre pitch is the same 32k triangles a 256 m block spends at 2 m, so the
 * detail a buyer can have is a budget they spend on either size or sharpness. */
export const RESOLUTIONS = [0.5, 1, 2, 4];

/* ------------------------------------------------------------------ math */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

/** Integer hash -> [0,1). Math.imul keeps this exact in 32-bit across engines. */
function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise, smoothstep-interpolated. Pure function of world position. */
function vnoise(x, z, seed) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const fx = smooth(x - x0), fz = smooth(z - z0);
  const a = hash2(x0, z0, seed), b = hash2(x0 + 1, z0, seed);
  const c = hash2(x0, z0 + 1, seed), d = hash2(x0 + 1, z0 + 1, seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fz);
}

/** Fractal sum of value noise, SPREAD to fill [0,1].
 *
 *  The spread is not cosmetic. A plain octave sum piles up around its own mean —
 *  measured here, 3 octaves put 90% of all values between 0.27 and 0.73 — so
 *  every threshold written against it means something far narrower than it
 *  looks, and a feature gated at "> 0.62" fires nearly everywhere instead of on
 *  the crests. That produced a first reef whose outcrops, cracks and channels
 *  all came out as one flat blanket 2 m above the seabed.
 *
 *  Summing octaves of independent noise shrinks the deviation by
 *  sqrt(sum of amp^2) / sum of amp, so dividing it back out gives the same
 *  spread at any octave count and lets callers treat 0.5 as the true middle. */
function fbm(x, z, seed, octaves = 3) {
  let sum = 0, amp = 1, norm = 0, sq = 0, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += vnoise(x * f, z * f, (seed | 0) + i * 7919) * amp;
    norm += amp;
    sq += amp * amp;
    amp *= 0.5;
    f *= 2;
  }
  const gain = 1.3 * norm / Math.sqrt(sq);   // 1.3 puts one octave's p05/p95 on 0.05/0.95
  return clamp((sum / norm - 0.5) * gain + 0.5, 0, 1);
}

/** Value noise WITH its analytic derivative: [n, dn/dx, dn/dz].
 *
 *  Needed by erode(). The smoothstep weights are polynomials, so their
 *  derivatives are exact and cheap — no finite differences, which would be both
 *  slower and only approximately right at the lattice lines. */
function vnoiseD(x, z, seed) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const tx = x - x0, tz = z - z0;
  const ux = smooth(tx), uz = smooth(tz);
  const dux = 6 * tx * (1 - tx), duz = 6 * tz * (1 - tz);   // d/dt of 3t^2-2t^3
  const a = hash2(x0, z0, seed), b = hash2(x0 + 1, z0, seed);
  const c = hash2(x0, z0 + 1, seed), d = hash2(x0 + 1, z0 + 1, seed);
  const k1 = b - a, k2 = c - a, k3 = a - b - c + d;
  return [a + k1 * ux + k2 * uz + k3 * ux * uz,
          dux * (k1 + k3 * uz),
          duz * (k2 + k3 * ux)];
}

/** EROSION-SHAPED noise: fbm whose octaves are damped by the slope accumulated
 *  so far, so detail dies on steep faces and survives in the flats.
 *
 *  Real hydraulic erosion is a grid simulation, and a grid simulation cannot be
 *  a pure function of (x, z) — which every height in this core has to be, or
 *  heightAt() stops working at arbitrary points and the join contract loses the
 *  one property it rests on. This is the standard analytic stand-in: dividing
 *  each octave by 1 + |accumulated gradient|^2 carves smooth valleys and leaves
 *  sharp crests, which is what erosion looks like from a distance and is free.
 *
 *  The paper that prompted it (arXiv:2608.05248) lists erosion beside peaks,
 *  dunes and terraces as a geomorphic operator over noise, which is exactly the
 *  shape this takes. */
export function erode(x, z, seed, octaves = 5) {
  let sum = 0, amp = 1, norm = 0, f = 1, dx = 0, dz = 0;
  for (let i = 0; i < octaves; i++) {
    const [n, nx, nz] = vnoiseD(x * f, z * f, (seed | 0) + i * 6151);
    dx += nx * f;
    dz += nz * f;
    sum += (amp * n) / (1 + 0.7 * (dx * dx + dz * dz));
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  /* SPREAD, for the same reason fbm is spread: the damping drags everything
   * down, so raw output sits around 0.33 with 90% of it between 0.15 and 0.54.
   * A caller writing "> 0.6 is a ridge" against that would be describing the top
   * 2% of the terrain rather than its crests. Measured across 3 to 6 octaves the
   * centre moves 0.357 to 0.324 and the gain 2.11 to 2.35, so one pair of
   * constants is honest across the useful range. */
  return clamp((sum / norm - 0.335) * 2.25 + 0.5, 0, 1);
}

/** Ridged noise: the |1 - 2n| fold that turns smooth hills into crests and
 *  gullies. Kits use it for rock formations and channel walls. */
function ridge(x, z, seed, octaves = 3) {
  const n = fbm(x, z, seed, octaves);
  const r = 1 - Math.abs(1 - 2 * n);
  return r * r;
}

/* ------------------------------------------------------- the shared field */

/** THE contract. Elevation of the world at (x, z) in metres, relative to sea
 *  level at y = 0. Every kit's terrain equals this exactly on its boundary.
 *
 *  Two scales only, deliberately: continent-scale masses that decide land from
 *  ocean, plus broad relief so a seam is never a dead-flat line. Everything
 *  finer is the kit's job, and the kit's job stops at the skirt.
 *
 *  Amplitudes are chosen so a chunk-sized window spans a workable 8-14 m of
 *  relief: enough that a seam is never a dead-flat line, little enough that a
 *  kit's own features are still the thing you look at. */
export function baseHeight(x, z, seed = 1) {
  const continent = fbm(x / 380, z / 380, seed, 4);
  const relief = fbm(x / 88, z / 88, (seed | 0) + 7717, 3);
  return (continent - 0.5) * 46 + (relief - 0.5) * 7;
}

/* ============================================================== RIVERS ==
 *
 * A river is a PROGRAM, not a blue stripe.
 *
 * The first stream here was a noise contour: wherever a warped fbm crossed 0.5,
 * cut a groove and paint it blue. That has two defects you cannot patch. It runs
 * uphill as happily as down, because a contour of noise knows nothing about
 * elevation; and its "water" was a colour on the sloping faceted bed, so it read
 * as a jagged blue sawtooth catching the light at a different angle on every
 * facet.
 *
 * This traces an actual watercourse. Sources sit on a coarse world lattice,
 * every one of them somewhere the shared field is above sea level, and each is
 * walked DOWNHILL along the gradient of baseHeight with a meander term added,
 * until it reaches the sea or runs out of steps. What comes back is a polyline
 * with an elevation that decreases monotonically, which gives three things a
 * contour cannot:
 *
 *   - the channel always descends, so the water in it is going somewhere;
 *   - it WIDENS and DEEPENS downstream, because a river gathers;
 *   - the water surface is the traced elevation, so it is level across the
 *     channel and falling along it, which is what water looks like.
 *
 * It is a pure function of the world seed, and the lattice is in WORLD
 * coordinates, so two neighbouring blocks trace the same river and it crosses
 * the seam instead of stopping at it.
 */

const RIVER_CELL = 380;      // metres between potential sources
const RIVER_STEP = 7;        // metres per traced step
const RIVER_MAX = 260;       // steps before a course gives up
const _riverCache = new Map();

/** Gradient of the shared field, by central difference. */
function baseGrad(x, z, seed, e = 6) {
  return [(baseHeight(x + e, z, seed) - baseHeight(x - e, z, seed)) / (2 * e),
          (baseHeight(x, z + e, seed) - baseHeight(x, z - e, seed)) / (2 * e)];
}

/** Every river course whose lattice cell touches the given world rectangle. */
function riverCourses(seed, x0, z0, x1, z1) {
  const c0 = Math.floor(x0 / RIVER_CELL) - 2, c1 = Math.floor(x1 / RIVER_CELL) + 2;
  const d0 = Math.floor(z0 / RIVER_CELL) - 2, d1 = Math.floor(z1 / RIVER_CELL) + 2;
  const out = [];
  for (let d = d0; d <= d1; d++) {
    for (let c = c0; c <= c1; c++) {
      const key = `${seed}:${c}:${d}`;
      let course = _riverCache.get(key);
      if (course === undefined) {
        course = traceRiver(seed, c, d);
        _riverCache.set(key, course);
      }
      if (course) out.push(course);
    }
  }
  return out;
}

/** Walk one source downhill. Returns null when the cell has no river in it. */
function traceRiver(seed, c, d) {
  let x = (c + 0.15 + 0.7 * hash2(c, d, seed + 61)) * RIVER_CELL;
  let z = (d + 0.15 + 0.7 * hash2(c, d, seed + 62)) * RIVER_CELL;
  /* CLIMB TO A SOURCE FIRST. Dropped straight onto the lattice point, a course
   * starts wherever that point happens to sit — which is usually most of the way
   * down already, so it reaches the sea in thirty steps and the whole river is
   * 90 m long with a 6 m drop. Walking UP the gradient first finds the local
   * high ground that a real catchment drains from, and the course that follows
   * is long because it has the whole hillside to come down. */
  for (let i = 0; i < 60; i++) {
    const [gx, gz] = baseGrad(x, z, seed);
    const len = Math.sqrt(gx * gx + gz * gz);
    if (len < 0.004) break;                    // a summit, or flat: stop climbing
    x += (gx / len) * RIVER_STEP;
    z += (gz / len) * RIVER_STEP;
  }
  // A river starts in high ground. Below this the catchment is a coastal flat,
  // and tracing it produces a puddle that wanders the shoreline.
  if (baseHeight(x, z, seed) < 8) return null;
  const pts = [];
  let stalled = 0, bestY = Infinity;
  for (let i = 0; i < RIVER_MAX; i++) {
    const y = baseHeight(x, z, seed);
    pts.push([x, z, y]);
    if (y < -1.5) break;                       // reached the sea
    /* A course that stops descending is going round a basin, not flowing. Left
     * unguarded it spends its whole step budget circling: measured, one course
     * walked 1,820 m of steps inside a 44 m box. */
    if (y < bestY - 0.05) { bestY = y; stalled = 0; } else if (++stalled > 12) break;
    const [gx, gz] = baseGrad(x, z, seed);
    const len = Math.sqrt(gx * gx + gz * gz);
    /* No fall line, no river. Water does not flow across flat ground, it pools,
     * and a course that keeps walking anyway is steered entirely by its meander
     * term — which is a constant turn, so it goes round in a circle. Measured
     * with the meander at +-40 degrees: courses spending 28 steps inside a 9 m
     * box. Ending the course here is both cheaper and more truthful. */
    if (len < 0.004) break;
    const fx = -gx / len, fz = -gz / len;
    /* And the meander stays small enough that the fall line always wins. At
     * +-17 degrees the course is sinuous; past about 30 it starts to spiral on
     * any ground gentle enough to let it. */
    const m = (fbm(x / 90, z / 90, seed + 811, 2) - 0.5) * 0.6;
    /* A ROTATION of the fall line, so the course bends without ever turning back
     * uphill. Written in place as `dx += -dz*m; dz += dx*m` it is not a rotation
     * at all: the second line reads the dx the first line just changed, which
     * compounds the turn every step and spirals the river. */
    let dx = fx - fz * m, dz = fz + fx * m;
    const dl = Math.sqrt(dx * dx + dz * dz) || 1;
    x += (dx / dl) * RIVER_STEP;
    z += (dz / dl) * RIVER_STEP;
  }
  if (pts.length < 8) return null;
  /* Elevation is forced MONOTONIC. The traced ground can rise slightly through a
   * meander or a noise bump, and water that climbs even 20 cm ruins the whole
   * illusion, so the surface only ever falls. */
  let run = pts[0][2];
  for (const p of pts) { run = Math.min(run, p[2]); p[2] = run; }
  return pts;
}

/** Distance from a point to ONE segment of a course, plus how far down the
 *  course that is. Null when the point is out of reach of this segment. */
function segNear(pts, i, x, z, reach) {
  const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
  const vx = bx - ax, vz = bz - az;
  const vv = vx * vx + vz * vz;
  let t = vv > 0 ? ((x - ax) * vx + (z - az) * vz) / vv : 0;
  t = clamp(t, 0, 1);
  const px = ax + vx * t, pz = az + vz * t;
  const dd = (x - px) * (x - px) + (z - pz) * (z - pz);
  if (dd > reach * reach) return null;
  return { d2: dd, i, t, px, pz, y: lerp(pts[i][2], pts[i + 1][2], t), frac: (i + t) / (pts.length - 1) };
}

/**
 * The river system over one block. Hand the result to buildChunk:
 *
 *   const river = makeRiver({ seed, x0, z0, x1, z1, width: 6, depth: 2.6 });
 *   features: [{ name: 'river', height: river.carve }]
 *   water: { levelAt: river.levelAt, color: [...] }
 *
 * `width` and `depth` are the values at the MOUTH; upstream is narrower and
 * shallower in proportion, because that is the one thing everybody notices when
 * it is missing.
 */
export function makeRiver(o = {}) {
  const seed = (o.seed ?? 1) | 0;
  const wMax = o.width ?? 6;
  const dMax = o.depth ?? 2.6;
  const bank = o.bank ?? 3.5;                   // metres of graded bank each side
  /* Reach is a HALF width plus the bank, not a full width plus the bank. Using
   * the full width made the wetted area about 30 m across for a 7 m river,
   * because everything lower than the water line within reach of the course
   * counts as wet. */
  const reach = wMax / 2 + bank + 1;
  /* Keep only the courses that actually reach this block, and only the biggest
   * couple of those. Every traced course within two lattice cells used to be
   * carved, which put thirteen of them through one 128 m block: the water came
   * out as a braided marsh rather than a river, because that is what thirteen
   * overlapping channels at slightly different levels look like. A landscape
   * gets one river and maybe a tributary. */
  const x0 = o.x0 ?? -1e4, z0 = o.z0 ?? -1e4, x1 = o.x1 ?? 1e4, z1 = o.z1 ?? 1e4;
  const near = riverCourses(seed, x0, z0, x1, z1).filter((pts) => {
    for (const [px, pz] of pts) {
      if (px > x0 - reach && px < x1 + reach && pz > z0 - reach && pz < z1 + reach) return true;
    }
    return false;
  });
  near.sort((a, b) => b.length - a.length);
  const courses = near.slice(0, o.maxCourses ?? 2);

  /* A SPATIAL INDEX over the segments, because the naive version is unusable:
   * every height sample would test every segment of every course, which at 16
   * courses of 260 points against a 128 m block at 1 m pitch is about 65 million
   * segment tests for one build. Bucketed by cell, a sample tests the handful of
   * segments that could possibly be within reach. */
  const CELL = 24;
  const grid = new Map();
  const put = (cx2, cz2, seg) => {
    const k = cx2 + ',' + cz2;
    const a = grid.get(k);
    if (a) a.push(seg); else grid.set(k, [seg]);
  };
  for (const pts of courses) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const x0s = Math.min(pts[i][0], pts[i + 1][0]) - reach;
      const x1s = Math.max(pts[i][0], pts[i + 1][0]) + reach;
      const z0s = Math.min(pts[i][1], pts[i + 1][1]) - reach;
      const z1s = Math.max(pts[i][1], pts[i + 1][1]) + reach;
      for (let cz2 = Math.floor(z0s / CELL); cz2 <= Math.floor(z1s / CELL); cz2++) {
        for (let cx2 = Math.floor(x0s / CELL); cx2 <= Math.floor(x1s / CELL); cx2++) {
          put(cx2, cz2, [pts, i]);
        }
      }
    }
  }

  /** The nearest course at this point, or null. */
  function at(x, z) {
    const segs = grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL));
    if (!segs) return null;
    let best = null;
    for (const [pts, i] of segs) {
      const n = segNear(pts, i, x, z, reach);
      if (n && (!best || n.d2 < best.d2)) best = n;
    }
    return best;
  }

  /** Height displacement: the cut. Negative inside the channel, tapering up
   *  through the bank to nothing. */
  function carve(x, z) {
    const n = at(x, z);
    if (!n) return 0;
    // Downstream growth: a quarter of full at the source, full at the mouth.
    const grow = 0.25 + 0.75 * n.frac;
    const half = wMax * grow / 2;
    const dist = Math.sqrt(n.d2);
    if (dist > half + bank) return 0;
    const t = dist <= half ? 1 : 1 - (dist - half) / bank;
    return -smooth(clamp(t, 0, 1)) * dMax * grow;
  }

  /* The water line is measured on the COURSE, at the nearest point on it, which
   * is what makes the surface flat across the channel however lumpy the bed is.
   *
   * And it is measured from the surface the kit actually built, not from the
   * bare shared field. The channel is cut as a displacement on top of whatever
   * else the kit raised there, so a hillock lifts the bed with it; measuring the
   * water from the bare field then leaves the river running dry across every
   * rise. Measured: 6 wet quads in a whole 128 m block that should have had
   * about 600. `surfaceAt` is the kit's dry terrain height. */
  const surf = typeof o.surfaceAt === 'function' ? o.surfaceAt : null;
  function levelAt(x, z) {
    const n = at(x, z);
    if (!n) return -1e6;                        // never wet
    const grow = 0.25 + 0.75 * n.frac;
    const bed = surf ? surf(n.px, n.pz) : n.y;
    return bed - dMax * grow * 0.45;            // below the bank lip, above the bed
  }

  return { carve, levelAt, courses, count: courses.length };
}

/** 0 on the block boundary, 1 once you are SKIRT metres inside it. `w` is the
 *  block's width in metres: one chunk, or several when `span` is up. Only the
 *  OUTER edge of a block is a seam with anybody; the chunk lines inside it are
 *  not boundaries at all, because one continuous height function crosses them. */
function skirtWeight(lx, lz, w) {
  const d = Math.min(lx, lz, w - lx, w - lz);
  return smooth(clamp(d / SKIRT, 0, 1));
}

/** Island rim mask: 1 in the middle, 0 outside an irregular noise-warped
 *  outline. This is what makes the store presentation a floating island rather
 *  than a square of ground, and it is a KNOB (edges: 'island'), not a separate
 *  program: the same features, palette and pads run underneath either edge. */
function islandMask(lx, lz, seed, w) {
  // Sampled in a normalised 64 m space, so the silhouette keeps the same shape
  // at any block size instead of a 128 m island growing twice the wobble.
  const u = lx * CHUNK / w, v = lz * CHUNK / w;
  const dx = u - CHUNK / 2, dz = v - CHUNK / 2;
  const r = Math.sqrt(dx * dx + dz * dz) / (CHUNK / 2);
  const wob = fbm(u / 17, v / 17, (seed | 0) + 4241, 3);
  const rim = 0.48 + wob * 0.34;          // 0.48..0.82 of the half-width
  return clamp((rim - r) / 0.09, 0, 1);
}

/** 1 inside a pad rect, ramping to 0 `blend` metres outside it. */
function padWeight(wx, wz, p, blend) {
  const dx = Math.abs(wx - p.x) - p.w / 2;
  const dz = Math.abs(wz - p.z) - p.d / 2;
  const d = Math.max(dx, dz);
  if (d <= 0) return 1;
  if (d >= blend) return 0;
  return smooth(1 - d / blend);
}

/* ------------------------------------------------------------- the build */

/**
 * Build one chunk.
 *
 *   buildChunk({
 *     cx, cz,          // chunk coordinates in the world grid (integers)
 *     seed,            // world seed; chunks only join if they share it
 *     res,             // 1 | 2 | 4 metres per quad
 *     edges,           // 'tile' (joins) | 'island' (floats, store presentation)
 *     features,        // [{ name, height(x,z,ctx), paint(x,z,h,ny,ctx) }]
 *     bands,           // [{ upTo, color:[r,g,b] }] ascending, last is catch-all
 *     cliff,           // [r,g,b] used where the face is steeper than cliffAngle
 *     cliffAngle,      // degrees from horizontal
 *     pads,            // [{ x, z, w, d, y? }] flattened buildable areas
 *     padBlend,        // metres of ramp around each pad
 *     skirtDepth,      // island only: how far the sides fall before stopping
 *   })
 *
 * Returns plain arrays plus the query functions a composer needs. Nothing here
 * knows what a Mesh is.
 */
export function buildChunk(o = {}) {
  const cx = o.cx | 0, cz = o.cz | 0;
  const seed = (o.seed ?? 1) | 0;
  let res = o.res ?? 2;
  if (!RESOLUTIONS.includes(res)) {
    throw new Error(`terrain: res must be one of ${RESOLUTIONS.join(', ')}, got ${res}`);
  }
  const edges = o.edges === 'island' ? 'island' : 'tile';
  /* SPAN: how many chunks across this block is. The join contract is unchanged,
   * because a block's outer edge still falls on chunk lines and still equals
   * baseHeight() there — so a 1-chunk block and a 2-chunk block join each other
   * as happily as two singles. The chunk lines INSIDE a block are not seams at
   * all: one continuous height function crosses them, with no taper. */
  const span = clamp(Math.round(o.span ?? 1), 1, 4);
  const W = CHUNK * span;                      // block width in metres
  /* Size and detail MULTIPLY, so the two knobs together decide the triangle
   * count and either one alone looks harmless. A 256 m block at 1 m pitch is
   * 131,072 triangles, four times the store's ceiling. The block is capped at
   * 128 quads a side and the pitch coarsens to hold it, which is what a buyer
   * dragging the size slider expects anyway: more ground, not more detail. */
  const MAX_QUADS = 128;
  const features = o.features ?? [];
  const bands = (o.bands ?? [{ upTo: Infinity, color: [0.5, 0.5, 0.5] }]).slice()
    .sort((a, b) => a.upTo - b.upTo);
  const cliff = o.cliff ?? null;
  const cliffCos = Math.cos(((o.cliffAngle ?? 38) * Math.PI) / 180);
  const padBlend = o.padBlend ?? 3;
  const skirtDepth = o.skirtDepth ?? 3.5;

  /* Coarsen to the next pitch ON THE LADDER, never to an arbitrary number. The
   * first version divided W by the cap, which handed a 192 m block a pitch of
   * 1.5 m: not a value any other block can be built at, so nothing could join
   * it. Joins need both sides on the same rung. */
  while (W / res > MAX_QUADS) {
    const next = RESOLUTIONS.filter((r) => r > res).sort((a, b) => a - b)[0];
    if (!next) break;
    res = next;
  }

  const ox = cx * CHUNK, oz = cz * CHUNK;
  const ctx = { CHUNK, SKIRT, seed, cx, cz, ox, oz, res, hash2, vnoise, vnoiseD, fbm, ridge, erode, baseHeight, clamp, smooth, lerp };

  /* Pads are resolved once, here, because a pad whose height depended on where
   * you sampled it would not be flat. An explicit y wins; otherwise the pad
   * takes the untouched terrain height at its centre, snapped to 25 cm so a
   * building sits on a round number. */
  const pads = (o.pads ?? []).map((p) => {
    const pad = { x: p.x, z: p.z, w: p.w, d: p.d, y: p.y };
    if (edges === 'tile') {
      // A pad that reached the boundary would flatten the seam and break the
      // join for every neighbour. Refuse loudly rather than ship a bad edge.
      const lx = pad.x - ox, lz = pad.z - oz;
      const near = Math.min(lx - pad.w / 2, lz - pad.d / 2, W - (lx + pad.w / 2), W - (lz + pad.d / 2));
      if (near - padBlend < SKIRT) {
        throw new Error(`terrain: pad at (${p.x}, ${p.z}) reaches inside the ${SKIRT}m skirt; move it or shrink it`);
      }
    }
    return pad;
  });

  /** Height with features but WITHOUT pads: what a pad's own level is read from.
   *
   *  `shape` runs after the features and sees the ACCUMULATED height, which is
   *  what terracing needs: snapping relief to a kit's step height is a statement
   *  about the total, not a displacement you can add. It is blended by the same
   *  skirt weight, so it cannot disturb the seam either. */
  /* FLATTEN clears a LEVEL AREA IN THE MIDDLE, for a town to stand on.
   *
   * Not a global level. Levelling the whole block gives you a plain, and a plain
   * is not what a scene needs: what it needs is somewhere buildable with real
   * landscape around it, so the village sits in a valley floor or on a shelf
   * rather than on a table (owner, 2026-08-11).
   *
   * The knob is the SIZE of that clearing, as a fraction of the block's
   * half-width, with a soft rim so the ground rises out of it instead of
   * stepping. It reaches the shared field's own slope, not just the kit's
   * features: that slope runs 8 to 14 m across a block and is most of what makes
   * ground unbuildable, so a clearing that skipped it would still be a hillside.
   *
   * THE EDGES ARE NEVER TOUCHED, twice over. The clearing plus its rim is capped
   * so it cannot reach within SKIRT of the boundary, and the pull is multiplied
   * by the skirt weight anyway, which is zero there. A block with a town levelled
   * into it still meets its neighbours on the shared field exactly, which
   * bin/terrain-check.mjs keeps proving at delta 0.
   */
  const erosion = clamp(o.erosion ?? 0, 0, 1);
  const erosionDepth = o.erosionDepth ?? 3.2;      // metres at full strength
  const erosionScale = o.erosionScale ?? 34;       // metres per cycle of the coarsest octave
  const flatten = clamp(o.flatten ?? 0, 0, 1);
  const FEATHER = 0.22;                       // rim width, in the same fraction units
  // Cap so the clearing plus its rim stays clear of the skirt band.
  const flatMax = Math.max(0, (W / 2 - SKIRT - 2) / (W / 2)) - FEATHER;
  const flatR = Math.min(flatten * 0.95, flatMax);
  const fcx = ox + W / 2, fcz = oz + W / 2;

  /** 1 inside the clearing, 0 outside its rim. */
  function flatMask(wx, wz) {
    if (flatR <= 0) return 0;
    const dx = (wx - fcx) / (W / 2), dz = (wz - fcz) / (W / 2);
    const r = Math.sqrt(dx * dx + dz * dz);
    return smooth(clamp((flatR + FEATHER - r) / FEATHER, 0, 1));
  }

  /** The surface BEFORE the clearing is cut into it. Separated because the
   *  clearing's own level is read off it: a level derived from a height that
   *  already includes the clearing would chase itself. */
  function preFlat(wx, wz) {
    const base = baseHeight(wx, wz, seed);
    const w = edges === 'tile' ? skirtWeight(wx - ox, wz - oz, W) : 1;
    if (w <= 0) return base;
    let h = base;
    for (const f of features) if (f.height) h += w * f.height(wx, wz, ctx);
    if (o.shape) h = lerp(h, o.shape(h, wx, wz, ctx), w);
    /* EROSION, applied after the kit has built its landforms, because erosion
     * acts on what is there rather than being one more thing that is there.
     * Symmetric about the operator's midpoint, so crests go up and valleys go
     * down rather than the whole block sinking. It does not come out exactly
     * balanced — measured on one chunk, full strength moves the median relief to
     * about -1m — because the operator's own median sits near 0.46 rather than
     * 0.5 and varies by region. That residue is erosion removing material, which
     * is what it is for, and a metre at full strength is small against the 8-14m
     * a block spans.
     * Multiplied by the skirt weight like everything else, so an eroded block
     * still meets its neighbours on the shared field exactly. */
    if (erosion > 0) h += w * erosion * erosionDepth * (erode(wx / erosionScale, wz / erosionScale, seed + 4457, 5) - 0.5) * 2;
    return h;
  }

  /* The clearing sits at the MEAN of the ground it replaces, so it beds into the
   * landscape instead of cutting a step. Snapped to a whole 25 cm, because a
   * building put down on it should land on a round number. */
  let flatY = 0;
  if (flatR > 0) {
    let sum = 0, n = 0;
    const rad = flatR * (W / 2);
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        if (i * i + j * j > 4) continue;                 // stay inside the circle
        sum += preFlat(fcx + (i * rad) / 2, fcz + (j * rad) / 2);
        n++;
      }
    }
    flatY = Math.round((sum / n) * 4) / 4;
  }

  function rawHeight(wx, wz) {
    const h = preFlat(wx, wz);
    if (flatR <= 0) return h;
    const w = edges === 'tile' ? skirtWeight(wx - ox, wz - oz, W) : 1;
    return lerp(h, flatY, flatMask(wx, wz) * w);
  }
  /* AUTOMATIC FLAT AREAS.
   *
   * The rest of the catalogue is FLAT-BOTTOMED. A building, a road tile, a
   * plaza slab and a wall module all assume they are put down on level ground,
   * because that is what a floor tile is. Procedural terrain that is level
   * nowhere is terrain none of those parts can stand on: one corner floats, or
   * the near edge buries itself, and the buyer is left levelling ground by hand
   * for every piece they place. That makes the generator a liability rather
   * than the thing the kit sits on.
   *
   * So flat areas are not an optional extra, they are part of what terrain owes
   * the kit. They are FOUND rather than placed: the flattest low-slope spots
   * the terrain already has get levelled the rest of the way, so a building
   * site looks like somewhere a builder would have chosen instead of a rectangle
   * stamped through a hillside.
   *
   * Snapped to the kit's own module where it has one, so a 4 m tile run lands on
   * the pad edge rather than half a tile over it.
   */
  const flatN = Math.max(0, Math.round(o.flats ?? 0));
  if (flatN > 0) {
    const snap = o.flatSnap || 4;                       // the kit's module, usually
    const size = Math.max(snap, Math.round((o.flatSize ?? 16) / snap) * snap);
    // Stay clear of the seam: the pad plus its ramp must not reach the skirt.
    const lo = SKIRT + padBlend + size / 2;
    const hi = W - lo;
    const cand = [];
    if (hi > lo) {
      for (let k = 0; k < 160; k++) {
        // Snapped candidate centres, so the pad's EDGES land on module lines.
        const cxl = Math.round((lo + hash2(k, 17, seed) * (hi - lo)) / snap) * snap + (size / 2) % snap;
        const czl = Math.round((lo + hash2(k, 83, seed + 5) * (hi - lo)) / snap) * snap + (size / 2) % snap;
        if (cxl < lo || cxl > hi || czl < lo || czl > hi) continue;
        const wx = ox + cxl, wz = oz + czl;
        if (edges === 'island' && islandMask(cxl, czl, seed, W) < 0.9) continue;  // not on the rim
        /* And not in the river. A pad levels the ground it covers, so one laid
         * across a watercourse flattens the channel and the water spreads out
         * over the whole pad as a rectangular lagoon. */
        if (o.flatAvoid && o.flatAvoid(ox + cxl, oz + czl, size / 2 + padBlend)) continue;
        // Roughness: how far the ground already departs from its own mean here.
        let sum = 0, n = 0, mn = Infinity, mx = -Infinity;
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const h = rawHeight(wx + a * size / 2, wz + b * size / 2);
            sum += h; n++;
            if (h < mn) mn = h;
            if (h > mx) mx = h;
          }
        }
        cand.push({ x: wx, z: wz, mean: sum / n, spread: mx - mn });
      }
    }
    cand.sort((a, b) => a.spread - b.spread);
    const gap = size + padBlend * 2;
    for (const c of cand) {
      if (pads.length >= flatN) break;
      if (pads.some((p) => Math.abs(p.x - c.x) < gap && Math.abs(p.z - c.z) < gap)) continue;
      pads.push({ x: c.x, z: c.z, w: size, d: size, y: Math.round(c.mean * 4) / 4, auto: true });
    }
  }

  for (const p of pads) {
    if (p.y === undefined || p.y === null) p.y = Math.round(rawHeight(p.x, p.z) * 4) / 4;
  }

  /** The full height field, pads included. The mesh and heightAt() share it, so
   *  a part placed with heightAt() sits on the ground and not near it. */
  function sampleHeight(wx, wz) {
    let h = rawHeight(wx, wz);
    for (const p of pads) {
      const w = padWeight(wx, wz, p, padBlend);
      if (w > 0) h = lerp(h, p.y, w);
    }
    return h;
  }

  /* The FINISHED ground, handed to whoever computes a water line.
   *
   * A water level worked out from the kit's own feature functions is a level
   * measured against a surface that does not exist: terrace snapping, erosion,
   * the clearing and the pads all move the ground afterwards, by metres. A pool
   * whose level was read off the pre-shape height then stands proud of the
   * ground beside it, which is exactly what the owner photographed. Anything
   * that has to compare water against land must compare it against THIS. */
  ctx.groundAt = sampleHeight;

  /* --------------------------------------------------------- vertex grid */

  const N = W / res;                          // quads per side
  const S = N + 1;                            // vertices per side
  const hs = new Float64Array(S * S);
  const mask = edges === 'island' ? new Float64Array(S * S) : null;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const wx = ox + i * res, wz = oz + j * res;
      hs[j * S + i] = sampleHeight(wx, wz);
      if (mask) mask[j * S + i] = islandMask(i * res, j * res, seed, W);
    }
  }

  /* --------------------------------------------------------------- mesh */

  const pos = [];
  const col = [];
  const vx = (i) => ox + i * res;
  const vz = (j) => oz + j * res;
  const vy = (i, j) => hs[j * S + i];

  /* What the height bands are measured against.
   *
   *  'relief' (the default) bands by height ABOVE THE NATURAL FLOOR, so sand is
   *  wherever the kit added nothing, crust is on what it raised and the dark
   *  band is what it cut. Absolute height cannot express that: the same chunk
   *  slopes 10 m across its own width, so a fixed set of world heights paints
   *  one half of it as summit and the other as trench regardless of what the
   *  kit actually built there. 'height' stays available for a kit whose colour
   *  really is depth (a snow line, a tide mark). */
  const byRelief = (o.bandBy ?? 'relief') === 'relief';

  /* EDGE COLOUR BLENDING between neighbouring kits.
   *
   * Height must match exactly at a seam; colour must not. Two kits meeting on a
   * hard line reads as a biome border, which is often right, but a reef running
   * into a beach wants to fade. Colour has no geometric consequence, so unlike
   * height it is free to know about its neighbour: the assembler passes the tone
   * on the other side and each block blends toward it.
   *
   * THE WEIGHT REACHES 0.5 AT THE SEAM, NOT 1, and that is the whole trick. At 1
   * each block would paint the seam entirely in its NEIGHBOUR's colour, which
   * swaps the two rather than blending them and leaves a hard line in exactly
   * the same place. At 0.5 both sides arrive at the same half-and-half mix, so
   * the colour is continuous across the join without either block knowing what
   * the other actually computed.
   *
   * A side may be given either a TONE or the neighbour's own colour FUNCTION:
   *
   *   blend: { east: [r,g,b],                 width: 14 }   // approximate
   *   blend: { east: neighbour.colorAt,       width: 14 }   // exact
   *
   * The tone is cheap and gets most of the way (measured on a reef meeting a
   * forest: the seam difference drops from 0.575 to 0.078). It cannot reach zero
   * because each side blends toward the OTHER's average ground rather than
   * toward what the other actually painted at that spot, and at the seam the
   * local colour is often a cliff or a crack rather than ground.
   *
   * The function is exact. Both sides then compute lerp(mine, theirs, 0.5) from
   * the same two values and land on the same colour to the bit.
   */
  const blend = o.blend ?? null;
  const blendW = blend ? (blend.width ?? 14) : 0;
  function blended(c, wx, wz, hy, ny) {
    if (!blend || blendW <= 0) return c;
    const lx = wx - ox, lz = wz - oz;
    let out = c;
    /* The neighbour is asked about the MIRRORED point, not this one.
     *
     * Colour is decided per face from its centroid, and the two blocks' edge
     * faces have centroids on opposite sides of the line: 127.5 here, 128.5
     * there. Asking the neighbour about 127.5 and letting it ask us about 128.5
     * compares two different places, and the seam stayed 0.024 apart however
     * exact the rest of the arithmetic was. Mirroring makes both sides mix the
     * SAME pair of points at the same weight, so they agree exactly. */
    const sides = [
      ['west', lx, [2 * ox - wx, wz]],
      ['east', W - lx, [2 * (ox + W) - wx, wz]],
      ['north', lz, [wx, 2 * oz - wz]],
      ['south', W - lz, [wx, 2 * (oz + W) - wz]],
    ];
    for (const [side, d, mirror] of sides) {
      const other = blend[side];
      if (!other || d >= blendW || d < 0) continue;
      const t = typeof other === 'function' ? other(mirror[0], mirror[1]) : other;
      if (!t) continue;
      const w = 0.5 * smooth(1 - d / blendW);
      out = [lerp(out[0], t[0], w), lerp(out[1], t[1], w), lerp(out[2], t[2], w)];
    }
    return out;
  }

  function faceColor(cxw, czw, hy, ny) {
    // Features paint last-wins, so a crack drawn after a rock formation reads as
    // a crack. A feature that returns nothing leaves the height bands alone.
    for (let k = features.length - 1; k >= 0; k--) {
      const c = features[k].paint?.(cxw, czw, hy, ny, ctx);
      if (c) return blended(c, cxw, czw, hy, ny);
    }
    if (cliff && ny < cliffCos) return blended(cliff, cxw, czw, hy, ny);
    /* Relief is measured against the ground the CLEARING REPLACED, not against
     * the bare world field. Levelling moves the surface away from that field by
     * design, so banding on the raw difference paints the clearing as trench on
     * one side and summit on the other: a village site came out as a brown mud
     * pit ringed in meadow. Adding back how far the clearing moved the ground
     * restores the colour the terrain had there, which is what a levelled site
     * should look like. Outside the clearing the correction is exactly zero. */
    const lift = flatR > 0 ? preFlat(cxw, czw) - rawHeight(cxw, czw) : 0;
    const v = byRelief ? hy - baseHeight(cxw, czw, seed) + lift : hy;
    for (const b of bands) if (v <= b.upTo) return blended(b.color, cxw, czw, hy, ny);
    return blended(bands[bands.length - 1].color, cxw, czw, hy, ny);
  }

  function emitTri(ax, ay, az, bx, by, bz, cxx, cy, cz2) {
    /* Flat shading is the house look, and the colour is part of it: one tone per
     * FACE, decided from its own centroid and normal.
     *
     * Per-VERTEX colour was tried, so that height bands would blend across a
     * triangle instead of stepping at its edge. It is worse. The gradients read
     * as low quality against a catalogue of crisp flat facets — the whole look
     * depends on every face being one flat colour, and a terrain that softens
     * them stops matching the models standing on it (owner, 2026-08-11). The
     * banding staircase it was meant to fix is better fixed with the bands
     * themselves, or with a finer pitch.
     *
     * REVISITED 2026-09-20, and the two decisions do not conflict. What failed
     * above was a gradient inside a FLAT-shaded triangle. Shown three renders of
     * the Space Base ground side by side (/bench.php, "Look tests", 3a-3c), the
     * owner chose smooth NORMALS with colour blended at the vertex, never across
     * a crease: with smooth shading it is a colour per FACE that looks wrong (it
     * reads as tiles), and ground is the one thing here that is not an object,
     * so its facets are tessellation showing rather than style. The parts keep
     * theirs. That treatment is applied AFTER this function, at run time, by
     * softenTerrain() in public/stage.mjs (buildKit does it to a kit's terrain
     * by default), so this core still emits one flat colour per face and every
     * published terrain, seam check and store render is unchanged. Moving it in
     * here means regenerating and re-rendering every kit's terrain and teaching
     * bin/terrain-check.mjs that seam colours now agree per vertex: a job to do
     * on purpose, not as a side effect. */
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const wx2 = cxx - ax, wy = cy - ay, wz2 = cz2 - az;
    let nx = uy * wz2 - uz * wy, ny = uz * wx2 - ux * wz2, nz = ux * wy - uy * wx2;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    ny /= len;
    const c = faceColor((ax + bx + cxx) / 3, (az + bz + cz2) / 3, (ay + by + cy) / 3, ny);
    pos.push(ax, ay, az, bx, by, bz, cxx, cy, cz2);
    for (let k = 0; k < 3; k++) col.push(c[0], c[1], c[2]);
  }

  const kept = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      if (mask) {
        // A quad survives if any corner is inside the rim; that keeps the
        // outline ragged at quad scale instead of eroding it to a soft circle.
        const m = Math.max(mask[j * S + i], mask[j * S + i + 1], mask[(j + 1) * S + i], mask[(j + 1) * S + i + 1]);
        if (m <= 0) continue;
      }
      kept[j * N + i] = 1;
    }
  }

  /* The outline, needed BEFORE any face is emitted because it is what sets how
   * deep the island goes. A directed edge is on the outline when its reverse is
   * not owned by any kept quad; using DIRECTED edges also hands us the outward
   * side for free, so the wall never comes out inside-out. */
  const key = (i0, j0, i1, j1) => `${i0},${j0},${i1},${j1}`;
  const dir = new Set();
  const outline = [];
  let floorAt = null;
  if (edges === 'island') {
    /* Trim spurs: quads hanging off the body by a single edge, plus quads that
     * are alone entirely. They look like stray teeth on the silhouette, and they
     * are also unbuildable — a one-quad tab makes the outline run out and back
     * along the same line, which is a polygon with no area, and no triangulation
     * of it exists that is not degenerate. Two passes clears the tabs a radial
     * mask actually produces without eating into the landmass. */
    const nbrs = (i, j) =>
      (i > 0 && kept[j * N + i - 1] ? 1 : 0) + (i < N - 1 && kept[j * N + i + 1] ? 1 : 0) +
      (j > 0 && kept[(j - 1) * N + i] ? 1 : 0) + (j < N - 1 && kept[(j + 1) * N + i] ? 1 : 0);
    for (let pass = 0; pass < 2; pass++) {
      const drop = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        if (kept[j * N + i] && nbrs(i, j) < 2) drop.push(j * N + i);
      }
      if (!drop.length) break;
      for (const k of drop) kept[k] = 0;
    }

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        if (!kept[j * N + i]) continue;
        dir.add(key(i, j, i, j + 1));
        dir.add(key(i, j + 1, i + 1, j + 1));
        dir.add(key(i + 1, j + 1, i + 1, j));
        dir.add(key(i + 1, j, i, j));
      }
    }
    for (const e of dir) {
      const [i0, j0, i1, j1] = e.split(',').map(Number);
      if (dir.has(key(i1, j1, i0, j0))) continue;   // interior: shared by two quads
      outline.push([i0, j0, i1, j1]);
    }
    /* The underside is a constant-thickness slab following the SHARED FIELD, not
     * a flat plate at one height.
     *
     * Two earlier tries were worse. Measured from the lowest point anywhere in
     * the chunk, a single 11 m fissure dragged the base down with it and the
     * island rendered as a tall grey block with terrain on the lid. Measured
     * from the lowest point on the RIM, that fixed the reef but not the forest,
     * whose chunk slopes 11 m across its own width: the plate sat under the low
     * corner, so the wall under the high corner was 11 m tall and the skirt was
     * still 60% of the picture.
     *
     * Hanging the base off baseHeight() instead gives a slab of even thickness
     * that tilts with the ground, which is what a piece of world cut out of the
     * world actually looks like. It also gives features a well-defined floor:
     * they may cut into the slab but not through it. */
    /* The slab follows the FLATTENED surface, not the bare field. Hung off
     * baseHeight alone, a fully flattened island came out as a wedge: a level
     * lawn on top of an underside still tilting with the world. */
    floorAt = (wx, wz) => baseHeight(wx, wz, seed) - skirtDepth;
    for (let j = 0; j < S; j++) {
      for (let i = 0; i < S; i++) {
        const lo = floorAt(ox + i * res, oz + j * res) + 0.4;
        if (hs[j * S + i] < lo) hs[j * S + i] = lo;
      }
    }
  }

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      if (!kept[j * N + i]) continue;
      const a = [vx(i), vy(i, j), vz(j)];
      const b = [vx(i), vy(i, j + 1), vz(j + 1)];
      const c = [vx(i + 1), vy(i + 1, j + 1), vz(j + 1)];
      const d = [vx(i + 1), vy(i + 1, j), vz(j)];
      emitTri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      emitTri(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    }
  }

  /* ------------------------------------------------------------- water */

  /* A WATER SURFACE, not a blue stripe painted on the bed.
   *
   * The stream used to be a colour returned by the feature's paint(), which put
   * the water tone on the sloping, faceted floor of the cut. That reads as a
   * jagged blue sawtooth, because it IS the terrain: every facet of the bank
   * catches the light at a different angle and the "water" zigzags with them.
   * Real water is a separate surface with its own plane, and that is the whole
   * fix — it is not a triangles-versus-quads problem. Every renderer draws
   * triangles in the end, and two triangles of a flat quad shade identically;
   * what made it look bad was the surface being the wrong shape, not the wrong
   * primitive.
   *
   * `water.levelAt(x, z, ctx)` returns the water SURFACE height, which for a
   * stream is the valley floor it would have had without the cut. So the surface
   * runs downhill with the valley and stays dead level across it, which is what
   * water does.
   */
  const wpos = [], wcol = [];
  if (o.water) {
    const wcolor = o.water.color ?? [0.2, 0.5, 0.6];
    /* SWELL. A sea at one exact height is a sheet of glass, and the giveaway is
     * that it reads as a lid rather than as water. A few centimetres of noise on
     * the level is enough for the facets to catch the light unevenly, which is
     * all a low-poly sea needs. It is on the LEVEL, not on the mesh, so the
     * shoreline moves with it and the surface stays continuous. */
    const swell = o.water.swell ?? 0;
    const swellScale = o.water.swellScale ?? 9;
    const base = typeof o.water.levelAt === 'function'
      ? (x, z) => o.water.levelAt(x, z, ctx)
      : () => Number(o.water.level ?? 0);
    const levelAt = swell > 0
      ? (x, z) => base(x, z) + (fbm(x / swellScale, z / swellScale, seed + 9091, 2) - 0.5) * 2 * swell
      : base;
    const drop = o.water.drop ?? 0.04;   // sit a hair under the surface line

    /* The water level lives on the VERTEX GRID, not per quad.
     *
     * Both other ways were tried and both are visibly wrong. Sampling a level
     * per CORNER of each quad independently lets neighbouring quads tilt
     * opposite ways wherever the level function steps, and throws bright
     * vertical shards out of the surface. Sampling ONE level per quad fixes the
     * shards and breaks the sheet instead: adjacent quads sit at slightly
     * different heights with nothing joining them, so the river renders as a
     * checkerboard of floating tiles with the bed showing through the gaps.
     *
     * A shared vertex grid is the only arrangement that is both continuous and
     * flat: two quads meeting at an edge use the same two heights for it, by
     * construction.
     */
    const SENT = -1e5;
    const wl = new Float64Array(S * S);
    const blocked = new Uint8Array(S * S);   // ground water may never reach
    for (let j = 0; j < S; j++) {
      for (let i = 0; i < S; i++) {
        /* No water inside the CLEARING. Levelling a town site raises the ground
         * through whatever watercourse ran across it, and the water surface,
         * which follows the river's own traced elevation, is then left perched
         * over the new ground as a bright sheet standing on edge. Filling the
         * channel is what levelling a site does anyway. Faded with the same mask
         * as the clearing, so the river thins out as it reaches it rather than
         * being chopped. */
        const dry = flatR > 0 ? flatMask(vx(i), vz(j)) : 0;
        if (dry > 0.5) blocked[j * S + i] = 1;
        const L = dry > 0.5 ? SENT : levelAt(vx(i), vz(j)) - drop;
        wl[j * S + i] = L <= SENT ? SENT : L;
      }
    }
    /* THE DRAIN — the guarantee, as opposed to the good intention.
     *
     * Everything above trusts `levelAt` to hand back a level the ground can
     * hold. A kit can measure that carefully (this one caps each pool at its
     * crater's own spill point) and still be wrong, because a level function
     * only ever looks at its own feature: terracing steps the whole block by
     * 4 m, a pad levels twenty metres of it, the clearing drops the middle, and
     * the barrier that actually decides where a pool drains can be further away
     * than any of them looked.
     *
     * So the surface is drained here, against the finished vertex grid, where
     * there is nothing left to be wrong about. Each pool is flooded outward at
     * its own level, THROUGH ground the level covers and without caring whether
     * the level function claimed water there — because that is precisely how a
     * pool escapes: over ground its author never sampled. The flood stops on
     * ground that stands above the level, and the LOWEST of those stopping
     * points is where the pool would really run out; the surface drops to just
     * under it. Lowering a level shrinks the body, which can expose a lower rim
     * still, so it runs to a fixed point — two or three passes in practice.
     *
     * AND THE BODY KEEPS THE GROUND IT FLOODED. This is the half that actually
     * removes the wall, and it took a measurement to see: lowering alone leaves
     * the SURFACE where the level function drew it, which on the terraced block
     * was the crater's own bowl, while the ground it covers carries on past that
     * at the same height. The sheet then ends in mid air a metre and a half over
     * a level bench that is plainly under it. Water fills what it reaches, so
     * every flooded vertex gets the level, and the sheet can only end where the
     * ground has risen through it — which is what a shoreline is.
     *
     * A pool that escapes further than `spread` metres is not standing water at
     * all, it is a sheet lying across the countryside, and it is emptied rather
     * than lowered. That case is a level measured against ground that has since
     * been terraced or levelled out from under it.
     *
     * A pool is the case this is right for and a RIVER is the case it is wrong
     * for: a watercourse is one connected body from source to mouth and flatting
     * it to its lowest point would empty the whole valley. `pools: true` is how
     * a kit says its water is standing water. */
    if (o.water.pools) {
      const reach = Math.ceil((o.water.spread ?? 30) / res);
      const cap = reach * reach * 4;
      const stack = [];
      /* Where the ground itself STOPS — the block boundary, and on an island the
       * ragged rim where quads were thrown away. A pool that reaches one of
       * these has nothing holding it in: it pours off the cut edge. There is no
       * level low enough to fix that, so the pool is emptied rather than
       * lowered, which is also what stops a sheet from ending in the air over
       * the skirt. */
      const spillsOff = new Uint8Array(S * S);
      for (let j = 0; j < S; j++) {
        for (let i = 0; i < S; i++) {
          let open = 0;
          for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) {
            if (a < 0 || b < 0 || a >= N || b >= N || !kept[b * N + a]) open = 1;
          }
          spillsOff[j * S + i] = open;
        }
      }
      for (let iter = 0; iter < 8; iter++) {
        const seen = new Int32Array(S * S).fill(-1);
        let changed = false, comp = 0;
        for (let s0 = 0; s0 < S * S; s0++) {
          if (seen[s0] >= 0 || wl[s0] <= SENT || hs[s0] >= wl[s0]) continue;
          const level = wl[s0];
          const cells = [];
          let barrier = Infinity, deepest = Infinity, escaped = false;
          seen[s0] = comp; stack.length = 0; stack.push(s0);
          while (stack.length) {
            const c = stack.pop();
            cells.push(c);
            if (hs[c] < deepest) deepest = hs[c];
            if (cells.length > cap || spillsOff[c]) { escaped = true; break; }
            const i = c % S, j = (c - i) / S;
            for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
              if (a < 0 || b < 0 || a >= S || b >= S) continue;
              const d = b * S + a;
              if (blocked[d]) continue;                         // a wall, not a rim
              if (hs[d] < level) {
                if (seen[d] < 0) { seen[d] = comp; stack.push(d); }
              } else if (hs[d] < barrier) barrier = hs[d];      // the dry rim
            }
          }
          comp++;
          /* maxDepth belongs on the LEVEL, not on the individual quad. Rejecting
           * quads for being too deep cuts a hole in the middle of a surface that
           * carries on around it, and the cut edge stands over the deep ground it
           * refused to cover — a wall of water, which is the very thing this
           * whole pass is about. Lowering the body until it is nowhere deeper
           * than the cap shrinks it from its own shoreline instead. */
          const target = escaped ? SENT
            : Math.min(level, barrier - 0.05, deepest + (o.water.maxDepth ?? 4));
          for (const c of cells) {
            const now = target <= SENT ? SENT : target;
            if (wl[c] !== now && (wl[c] > now || wl[c] <= SENT)) { wl[c] = now; changed = true; }
          }
        }
        if (!changed) break;
      }
    }

    /* A vertex just outside the water's reach still belongs to a quad that is
     * half under water, and it needs a height. Grown from its wet neighbours,
     * a couple of rings out, which is enough for the shoreline fringe.
     *
     * A GROWN LEVEL IS A HEIGHT, NOT A CLAIM THAT THERE IS WATER HERE, and the
     * two were being conflated. The grown value is the pool's own level carried
     * outward past the last place the level function said anything, so on the
     * downhill side of a bowl it lands on ground that is lower still — and the
     * wetness test, which only asks "is the ground under the level", then
     * counted those vertices as open water. The pool crawled two rings out over
     * the lip and stopped in mid air, a flat sheet standing above the field
     * beside it (the owner's screenshot). Grown vertices are recorded and are
     * allowed to CLOSE a quad, never to flood one. */
    const grown = new Uint8Array(S * S);
    for (let pass = 0; pass < 2; pass++) {
      const next = wl.slice();
      for (let j = 0; j < S; j++) {
        for (let i = 0; i < S; i++) {
          if (wl[j * S + i] > SENT) continue;
          let sum = 0, n = 0;
          for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
            if (a < 0 || b < 0 || a >= S || b >= S) continue;
            const v = wl[b * S + a];
            if (v > SENT) { sum += v; n++; }
          }
          if (n) { next[j * S + i] = sum / n; grown[j * S + i] = 1; }
        }
      }
      wl.set(next);
    }
    /* One smoothing pass over the finished level field. A water surface that
     * changes height quickly between neighbouring vertices renders as a steep
     * facet, and a steep facet in a smooth material catches the key light as a
     * white shard — which is exactly what the outside of the bends looked like.
     * Averaging with the valid neighbours costs nothing and the shoreline moves
     * by centimetres. */
    {
      const sm = wl.slice();
      for (let j = 0; j < S; j++) {
        for (let i = 0; i < S; i++) {
          if (wl[j * S + i] <= SENT) continue;
          let sum = wl[j * S + i], n = 1;
          for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
            if (a < 0 || b < 0 || a >= S || b >= S) continue;
            const v = wl[b * S + a];
            if (v > SENT) { sum += v; n++; }
          }
          sm[j * S + i] = sum / n;
        }
      }
      wl.set(sm);
    }

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        if (!kept[j * N + i]) continue;
        const corner = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
        let wet = 0, known = 0, leaks = 0;
        for (const [a, b] of corner) {
          const L = wl[b * S + a];
          if (L <= SENT) continue;
          known++;
          if (vy(a, b) >= L) continue;
          // Under the level. Where the level was MEASURED that is open water;
          // where it was only grown outward it is the surface running past its
          // own shore onto lower ground, which is the perch the owner caught.
          if (grown[b * S + a]) leaks++; else wet++;
        }
        /* Two of four is the shoreline: fewer and the quad is bank, more and it
         * is open water. Taking any-corner-wet floods the bank instead.
         *
         * EXCEPT ON A DRAINED POOL, where one is enough and two leaves a hole.
         * The two-corner rule assumes a shore shallow enough that the quad
         * before the waterline is half wet, and a terraced or cut bank is not:
         * the ground climbs four metres in one quad, so the last cell has a
         * single submerged corner, fails the test, and the sheet stops a metre
         * short of the bank with its edge standing over ground that is plainly
         * under water. Extending it costs nothing — over the dry corners the
         * surface is below the ground and the terrain draws over it — and it is
         * only safe here because the drain has already proved the level is one
         * the ground can hold. */
        if (wet < (o.water.pools ? 1 : 2) || known < 4 || leaks) continue;
        /* And no perched water. A hollow that happens to sit near the course but
         * well below it would otherwise fill to the channel's level and read as
         * a flooded field rather than a river. */
        let deepest = 0;
        for (const [a, b] of corner) deepest = Math.max(deepest, wl[b * S + a] - vy(a, b));
        /* A SEA is unbounded: the seabed can be twenty metres down and the
         * surface is still the surface. maxDepth exists for a river, where water
         * perched in a hollow far from the channel reads as a flooded field. */
        if (deepest > (o.water.maxDepth ?? 4)) continue;
        const P = corner.map(([a, b]) => [vx(a), wl[b * S + a], vz(b)]);
        wpos.push(...P[0], ...P[1], ...P[2]);
        wpos.push(...P[0], ...P[2], ...P[3]);
        for (let q = 0; q < 6; q++) wcol.push(wcolor[0], wcolor[1], wcolor[2]);
      }
    }
  }

  /* ------------------------------------------------------- island skirt */

  if (edges === 'island') {
    const side = o.skirtColor ?? bands[0].color;
    /* The base ring is pulled INWARD, so the sides lean under the landmass
     * instead of dropping as a vertical extrusion. A straight prism reads as a
     * cookie cutter no matter how good the terrain on its lid is; the batter is
     * most of what makes this look like a piece of ground that was lifted out.
     * For a directed outline edge, (dz, -dx) is the inward perpendicular. */
    /* WALLS drop straight down from the outline to the slab floor.
     *
     * They used to lean inward, which looked better on a tall skirt and stopped
     * mattering once the slab became a constant thickness that follows the
     * ground: a 2.5 m rim reads as a slice cut out of the world whether or not
     * it is battered. What the batter cost was the underside. A tapered ring no
     * longer matches the quad grid, so the cap had to be triangulated from the
     * ring itself, and every triangulation of a 128 m blob from its own boundary
     * produces slivers — a centroid fan makes them 60 m long and 1 m wide, which
     * is what the owner found radiating out of the bottom of the reef.
     *
     * Straight walls keep the bottom ON THE GRID, so the cap is just quads.
     */
    for (const [i0, j0, i1, j1] of outline) {
      const ax = vx(i0), az = vz(j0), ay = vy(i0, j0), aby = floorAt(ax, az);
      const bx = vx(i1), bz = vz(j1), by = vy(i1, j1), bby = floorAt(bx, bz);
      // (a, aDown, bDown) + (a, bDown, b) faces outward for this winding.
      pos.push(ax, ay, az, ax, aby, az, bx, bby, bz);
      pos.push(ax, ay, az, bx, bby, bz, bx, by, bz);
      for (let k = 0; k < 6; k++) col.push(side[0], side[1], side[2]);
    }

    /* The underside, on the same grid as the top, ONE QUAD PER CELL.
     *
     * Merging each row into runs is the obvious saving and it is wrong here: the
     * slab floor follows the world, so a run's single long edge does not lie
     * along the per-cell edges the walls were built from. It measured 374
     * unpaired edges, which is 374 hairline gaps around the rim. Runs would only
     * be safe under a dead-flat plate, and a flat plate is what made the island
     * read as a block sitting on sloping ground in the first place. */
    const under = o.underColor ?? side;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        if (!kept[j * N + i]) continue;
        const x0 = vx(i), x1 = vx(i + 1), z0 = vz(j), z1 = vz(j + 1);
        const h = (x, z) => floorAt(x, z);
        // Reversed against the top faces, so the normal points down.
        pos.push(x0, h(x0, z0), z0, x1, h(x1, z1), z1, x0, h(x0, z1), z1);
        pos.push(x0, h(x0, z0), z0, x1, h(x1, z0), z0, x1, h(x1, z1), z1);
        for (let k = 0; k < 6; k++) col.push(under[0], under[1], under[2]);
      }
    }
  }

  /* ------------------------------------------------------------ queries */

  /** The height a caller should place something at. Identical to the mesh,
   *  including the island's base-plate clamp: a query that disagreed with the
   *  geometry would drop a prop through the floor of a fissure. */
  const groundAt = floorAt
    ? (wx, wz) => Math.max(sampleHeight(wx, wz), floorAt(wx, wz) + 0.4)
    : sampleHeight;

  function slopeAt(wx, wz) {
    const e = res / 2;
    const hx = groundAt(wx + e, wz) - groundAt(wx - e, wz);
    const hz = groundAt(wx, wz + e) - groundAt(wx, wz - e);
    const nx = -hx, nz = -hz, ny = 2 * e;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    return Math.acos(clamp(ny / len, -1, 1)) * (180 / Math.PI);
  }

  /** Deterministic placement points, so a composition that scatters 40 rocks
   *  puts them in the same 40 places on every build. */
  function scatter(n, opt = {}) {
    const maxSlope = opt.maxSlope ?? 18;
    const minSlope = opt.minSlope ?? 0;
    const inset = opt.inset ?? 2;
    const avoidPads = opt.avoidPads !== false;
    const sseed = (opt.seed ?? seed) | 0;
    const out = [];
    for (let k = 0; k < n * 60 && out.length < n; k++) {
      const wx = ox + inset + hash2(k, 91, sseed) * (W - 2 * inset);
      const wz = oz + inset + hash2(k, 173, sseed + 31) * (W - 2 * inset);
      if (mask && islandMask(wx - ox, wz - oz, seed, W) <= 0.35) continue;
      if (avoidPads && pads.some((p) => padWeight(wx, wz, p, padBlend) > 0)) continue;
      const s = slopeAt(wx, wz);
      if (s < minSlope || s > maxSlope) continue;
      const y = groundAt(wx, wz);
      if (opt.minY !== undefined && y < opt.minY) continue;
      if (opt.maxY !== undefined && y > opt.maxY) continue;
      out.push({ x: wx, y, z: wz, slope: s, rot: hash2(k, 407, sseed + 77) * Math.PI * 2 });
    }
    return out;
  }

  /* ---------------------------------------------------- placement queries */

  /* WHERE CAN I BUILD? The question a town, a farm or a depot actually asks, and
   * the one a height field answers badly on its own: sampling heightAt() a few
   * times tells you nothing about whether a 20 m building will sit level.
   *
   * Scans the block for square footprints whose ground varies less than
   * `maxDrop` from corner to corner, largest first, and returns the ones that do
   * not overlap. A caller gets somewhere to put a village without knowing
   * anything about noise, features or how this kit builds its relief.
   *
   * Cached coarse grid, because the honest version is unusable: four footprint
   * sizes scanned at 2 m over a 128 m block is about 400,000 height samples, and
   * a height sample here runs the kit's features and its river. Sampling once
   * into a grid and scanning THAT is the same answer for a thousandth of the
   * work.
   */
  function flatAreas(opt = {}) {
    const maxDrop = opt.maxDrop ?? 0.75;
    const want = opt.count ?? 12;
    const minSize = opt.minSize ?? 8;
    const step = Math.max(res, 2);
    const G = Math.floor(W / step) + 1;
    const grid = new Float64Array(G * G);
    for (let j = 0; j < G; j++) {
      for (let i = 0; i < G; i++) grid[j * G + i] = groundAt(ox + i * step, oz + j * step);
    }
    const at = (i, j) => grid[clamp(j, 0, G - 1) * G + clamp(i, 0, G - 1)];

    const sizes = [];
    for (let sz = Math.min(48, Math.floor(W / 3)); sz >= minSize; sz = Math.floor(sz / 1.5)) sizes.push(sz);
    const found = [];
    for (const size of sizes) {
      const half = size / 2 / step;
      for (let j = half; j + half < G; j += 1) {
        for (let i = half; i + half < G; i += 1) {
          let lo = Infinity, hi = -Infinity;
          // 5x5 over the footprint: corners and middle are what decide level.
          for (let b = -2; b <= 2; b++) {
            for (let a = -2; a <= 2; a++) {
              const h = at(Math.round(i + (a * half) / 2), Math.round(j + (b * half) / 2));
              if (h < lo) lo = h;
              if (h > hi) hi = h;
            }
          }
          const drop = hi - lo;
          if (drop > maxDrop) continue;
          const x = ox + i * step, z = oz + j * step;
          // Never straddle the seam: the outer band belongs to the neighbours.
          if (x - size / 2 < ox + SKIRT || x + size / 2 > ox + W - SKIRT) continue;
          if (z - size / 2 < oz + SKIRT || z + size / 2 > oz + W - SKIRT) continue;
          if (mask && islandMask(x - ox, z - oz, seed, W) < 0.95) continue;
          if (opt.avoidWater !== false && o.water) {
            const lv = typeof o.water.levelAt === 'function'
              ? o.water.levelAt(x, z, ctx) : Number(o.water.level ?? 0);
            if (lo < lv) continue;                     // partly under water
          }
          found.push({ x, z, size, y: Math.round(((lo + hi) / 2) * 4) / 4, drop: +drop.toFixed(3) });
        }
      }
    }
    found.sort((a, b) => (b.size - a.size) || (a.drop - b.drop));
    const kept = [];
    for (const f of found) {
      if (kept.length >= want) break;
      const clash = kept.some((k) => Math.abs(k.x - f.x) < (k.size + f.size) / 2
                                  && Math.abs(k.z - f.z) < (k.size + f.size) / 2);
      if (!clash) kept.push(f);
    }
    return kept;
  }

  /** Ground along a straight line, for laying a road, a wall or a bridge: the
   *  heights, the slope between consecutive samples, and whether each point is
   *  under water. A road is chosen by looking at this, not by hoping. */
  function profile(x0, z0, x1, z1, n = 32) {
    const out = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = lerp(x0, x1, t), z = lerp(z0, z1, t);
      const y = groundAt(x, z);
      const wet = o.water
        ? y < (typeof o.water.levelAt === 'function' ? o.water.levelAt(x, z, ctx) : Number(o.water.level ?? 0))
        : false;
      const prev = out[out.length - 1];
      const run = prev ? Math.sqrt((x - prev.x) ** 2 + (z - prev.z) ** 2) : 0;
      out.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +y.toFixed(2),
                 grade: prev && run > 0 ? +(((y - prev.y) / run) * 100).toFixed(1) : 0, wet });
    }
    return out;
  }

  /** The heights along one boundary, in order. The join test compares these
   *  between neighbours; in tile mode they are baseHeight() by construction. */
  function seam(side) {
    const out = new Float64Array(S);
    for (let k = 0; k < S; k++) {
      if (side === 'north') out[k] = hs[0 * S + k];
      else if (side === 'south') out[k] = hs[(S - 1) * S + k];
      else if (side === 'west') out[k] = hs[k * S + 0];
      else out[k] = hs[k * S + (S - 1)];
    }
    return out;
  }

  return {
    positions: new Float32Array(pos),
    colors: new Float32Array(col),
    tris: pos.length / 9,
    // Water is its own surface so the kit can give it its own material, and so
    // it never lands in the terrain's palette measurement as if it were ground.
    waterPositions: new Float32Array(wpos),
    waterColors: new Float32Array(wcol),
    waterTris: wpos.length / 9,
    chunk: CHUNK, span, width: W, res, edges, seed, cx, cz,
    /* The tone a NEIGHBOUR should blend toward: the band covering ordinary
     * ground, which is the one a viewer reads as "what this kit's floor is". */
    groundColor: (bands.find((b) => b.upTo > 0) ?? bands[bands.length - 1]).color,
    /* What this kit paints at a point, BEFORE any edge blending. A neighbour
     * asks this to blend toward; handing back the blended colour instead would
     * make two neighbours each chase the other. */
    colorAt: (wx, wz) => {
      /* Takes ONLY a position, and works out the height and the slope itself. It
       * has to be a pure function of (x, z): a neighbour calls it while shading
       * its own faces, and if the answer depended on the height THAT block
       * happens to have there, the two sides would mix different values and the
       * seam would not close. */
      const hy = groundAt(wx, wz);
      const ny = Math.cos((slopeAt(wx, wz) * Math.PI) / 180);
      for (let k = features.length - 1; k >= 0; k--) {
        const c = features[k].paint?.(wx, wz, hy, ny, ctx);
        if (c) return c;
      }
      if (cliff && ny < cliffCos) return cliff;
      const lift = flatR > 0 ? preFlat(wx, wz) - rawHeight(wx, wz) : 0;   // see faceColor
      const v = byRelief ? hy - baseHeight(wx, wz, seed) + lift : hy;
      for (const b of bands) if (v <= b.upTo) return b.color;
      return bands[bands.length - 1].color;
    },
    pads,
    heightAt: groundAt,
    flatAreas,
    profile,
    slopeAt,
    scatter,
    seam,
  };
}
/* === END TERRAIN CORE === */

/* ------------------------------------------------------------------ palette */

/* Four dates in one season, not four moods. The kit's stand, floodlights and
 * hoardings are the same hardware whenever you look at them, so the ground is
 * what says which month it is: an August Saturday, the end of a dry spell, a
 * waterlogged February, and a frozen morning. Every tone is drawn from the kit
 * palette. */
const COLORWAYS = {
  'saturday-green': { turf: '#4e8038', sward: '#2e5730', rough: '#6b8f46', soil: '#7a6444', gravel: '#8f8d83' },
  'august-dry':     { turf: '#6b8f46', sward: '#3d6b30', rough: '#d8c79a', soil: '#b57a52', gravel: '#c6c9c1' },
  'wet-winter':     { turf: '#3d6b30', sward: '#2e5730', rough: '#7a6444', soil: '#2a2019', gravel: '#66757f' },
  'frosted-morning':{ turf: '#3d6b30', sward: '#9ba3a6', rough: '#c6c9c1', soil: '#4a5760', gravel: '#a8ada6' },
};
export const presets = COLORWAYS;

const ZONES = ['turf', 'sward', 'rough', 'soil', 'gravel'];

/* ------------------------------------------------------------------- params */

/* Terrain is a horizontal surface and the house 18 degrees barely sees one: the
 * playing pad, which is the whole point of this ground, compresses into a smear
 * and stops reading as level at all. 28 shows the bowl standing around it and
 * still reads as a three-quarter view rather than as a map. */
export const view = { heroEl: 28 };

/* Ground does not hinge, unbolt or light up, and the contract wants that said
 * out loud rather than inferred from a module with no exports.
 *
 * RIG: nothing here moves. The wind this kit runs through its nets, flags and
 * banners has nothing to take hold of on a playing field. DETACH: nothing lifts
 * off — every piece of this asset is the landform. NIGHT: the ground emits
 * nothing. The floodlights that change this place after dark are four masts
 * standing ON it, and a glowing pitch would take the light away from them. */
export const rig = {};
export const detach = [];
export const night = {};

export const params = {
  colorway: {
    type: 'choice', default: 'saturday-green', label: 'Colorway',
    options: Object.keys(COLORWAYS),
    describe: 'Which date in the season the ground is in. saturday-green is mid-green mown turf over deeper kept grass with tan subsoil on the cut faces, the default; august-dry leaves the watered pitch green and burns the banks and the rough off to straw for the end of a dry spell; wet-winter darkens everything and turns the dug ground to wet brown for a waterlogged February; frosted-morning greys the banks and the rough to hoar frost over a near-black pitch. The geometry is identical in all four.',
  },
  edges: {
    type: 'choice', default: 'island', label: 'Edges', affects: 'geometry',
    options: ['island', 'tile'],
    describe: 'island cuts the block to an irregular floating landmass with sides that skirt down and stop, which is how one piece of ground is presented on its own. tile keeps the full 64 x 64 m square and forces the outer 4 m to the shared world field, so this block joins any other kit\'s terrain edge to edge with no crack. Switch to tile when you are laying more than one block, or laying this beside a School or University block, which share this kit\'s 1 m module.',
  },
  res: {
    type: 'choice', default: 1, label: 'Detail', affects: 'geometry',
    options: [4, 2, 1, 0.5],
    describe: 'Metres per quad. 4 is coarse faceted ground that loses the boundary bank entirely, 2 is a mid read, 1 resolves the bank crown, the retaining edge of the playing pad and the car park step as single crisp facets and is the default. A block is capped at 128 quads a side, so at Size 3 and 4 the pitch coarsens to hold the budget whatever this says. Two blocks can only be joined at the SAME setting, because differing vertex pitch along a shared edge cannot be closed by any height rule.',
  },
  span: {
    type: 'range', default: 2, min: 1, max: 4, step: 1, label: 'Size', affects: 'geometry',
    describe: 'How many 64 m chunks across the block is: 1 is a single 64 x 64 m chunk holding the car park end of the ground with the pitch running off its corner, because one chunk is smaller than the ground is; 2 is 128 x 128 m and is the default, holding the whole playing pad, its bowl, the car park and the rough grass and hedge line around them; 4 is 256 x 256 m with a second ground in it, 192 m away. Size and detail share one triangle budget, so past 2 the vertex pitch coarsens to hold it — dragging this up buys more ground, not more of both. Any size joins any other, because the outer edge still lands on chunk lines and still matches the shared world field there.',
  },
  relief: {
    type: 'range', default: 1, min: 0, max: 1.8, step: 0.05, label: 'Relief', affects: 'geometry',
    describe: 'Overall vertical exaggeration of everything this kit RAISES over the shared world field: the bowl, the boundary bank and the rolling grass. 0 leaves the levelled ground flat in open country with no banks at all, 1 is a working municipal ground with the main stand bank standing 3.6 m over the touchline, 1.8 is a ground dug into a hillside with banks two storeys high — and past about 1.2 the batters are steeper than the 45 degree cliff rule, so they stop being grass and come out as bare cut faces, which is honest rather than a defect. It deliberately does not scale the LEVELLING: cutting a pitch flat is not a matter of vertical exaggeration, and at 0 the playing pad is still dead level. Does not move the block edges, which always match the neighbours.',
  },
  pitch: {
    type: 'range', default: 1, min: 0, max: 1, step: 0.05, label: 'Playing pad', affects: 'geometry',
    describe: 'How completely the playing area is cut and filled to one level: a 34 x 50 m dead-flat platform with rounded corners on the plan a running track\'s own oval has, holding a 26 x 42 m marked area with run-offs all round it, and holding its level out UNDER the bowl so the terrace crown comes out level the whole way round. It sits at the MEAN of the ground it replaces, so it is a cut on the high side and a fill on the low and the ground beds into the field instead of standing on a table — on the default chunk that is a 2 m cut at one corner and a 3 m fill at the other. 0 leaves the playing area on the slope the site was bought as, which is what nobody could mark a pitch on.',
  },
  banks: {
    type: 'range', default: 1, min: 0, max: 1.6, step: 0.05, label: 'Terrace bowl', affects: 'geometry',
    describe: 'Height of the banked earth thrown up around the playing pad, in four sections: 3.6 m at 1 down the main-stand touchline with a FLAT 5 m crown for the stand columns and the rear wall to stand on, 2.6 m with a 4 m crown down the open terrace opposite, 1.4 m with a 3 m crown behind one goal, and nothing at all behind the other, where the gate, the clubhouse and the parking go. The flat top is what makes it read as built rather than as a hill — and it is what the kit\'s 1 m terrace step bays actually need under them. The asymmetry is what says one proper stand and two open terraces rather than an arena. The stand goes on whichever touchline the shared field leaves higher, so its bank is cut into the rise behind it. 0 leaves the pad standing in open grass.',
  },
  carpark: {
    type: 'range', default: 1, min: 0, max: 1, step: 0.05, label: 'Car park apron', affects: 'geometry',
    describe: 'How completely the gravel car park at the open end is levelled: a 34 x 12 m apron cut to its own height, held at least 1.5 m and at most 3 m below the playing surface so there is always a retaining edge between the two and never a cliff. It goes on whichever end of the ground the shared field leaves LOWER, because that is the side the road comes in on, and it is the reason that end carries no bank. 0 leaves the parking on the natural fall, which is what the ground looked like before anybody surfaced it.',
  },
  boundary: {
    type: 'range', default: 1, min: 0, max: 1.6, step: 0.05, label: 'Hedge bank', affects: 'geometry',
    describe: 'Height of the low bank the hedge line and the perimeter fence stand on, ringing the whole ground 17 m outside the level platform at a CONSTANT offset, so it follows the ground\'s own outline rather than crossing it: 1.15 m at 1, narrow at 5 m from toe to toe, with rough unmown grass on it. It is grubbed out where the car park entrance cuts through, which is what makes the ring read as a boundary with a way in rather than as a moat. 0 removes it and the ground runs into the field with no edge.',
  },
  rises: {
    type: 'range', default: 1, min: 0, max: 1.6, step: 0.05, label: 'Rolling grass', affects: 'geometry',
    describe: 'Strength of the broad rounded rises the site was cut into, about 33 m from one crest to the next and 2.6 m tall at 1. They are the only landform on this block the weather made, they are graded away under the levelled ground, and they are gated so roughly half of what is left stays exactly on the natural floor: the point is open grass WITH rises in it, not a lumpy plateau. 0 leaves the world\'s own slope alone.',
  },
  terrace: {
    type: 'range', default: 0, min: 0, max: 1, step: 0.05, label: 'Level stepping', affects: 'geometry',
    describe: 'Snaps ALL relief on the block to the kit\'s own 3 m storey, on top of the levelling the ground already has. 0 is ground shaped only by the earthworks; 1 quantises every height to whole 3 m levels, so clubhouse footprints, wall runs and tile runs sit on dead-level shelves everywhere rather than only inside the ground. The 1 m module divides the storey exactly, so a 1 m wall bay lands flush on a shelf either way. Anything above about 0.5 flattens the terrace bowl along with everything else, which is the trade.',
  },
  pad: {
    type: 'range', default: 0, min: 0, max: 176, step: 4, label: 'Building plot', affects: 'geometry',
    describe: 'Width in metres of one dead-level plot levelled in the middle of the block — always a whole number of the kit\'s 1 m modules and a multiple of 4, so a run of 4 x 4 m turf, track, concourse or car park tiles lands on the plot edge rather than half a tile over it. 0 is none; 16 is a clubhouse footprint; 112 is the largest a single 128 m block can hold and levels enough ground for a full 105 x 68 m pitch, which is the one thing this terrain is too small to shape on its own; 176 needs Size 3 and takes the whole footprint of a six-lane 400 m track. Anything wider than the block can hold is clamped to it rather than refused. Its level is the ground\'s own mean there snapped to 25 cm, and the plot plus its ramp can never reach the 4 m skirt, because flattening the seam would break the join for every neighbour.',
  },
  flatten: {
    type: 'range', default: 0, min: 0, max: 1, step: 0.05, label: 'Level clearing', affects: 'geometry',
    describe: 'Clears a LEVEL AREA IN THE MIDDLE of the block for a whole athletics ground or a school playing field to stand on, and leaves the country around it alone. The number is the size of that clearing: 0 is none, 0.5 is a circle roughly a third of the block across, 1 is as large as it can go without touching the edges. Its rim is soft, so the ground rises out of the clearing rather than stepping. Unlike the plot it levels the WORLD\'s own slope too, which is what makes it genuinely buildable. The block\'s edges are never touched at any setting, so a levelled block still joins its neighbours exactly.',
  },
  erosion: {
    type: 'range', default: 0, min: 0, max: 1, step: 0.05, label: 'Weathering', affects: 'geometry',
    describe: 'Ages the site after the contractors leave: hollows soften and silt up while crests stay sharp, which is how a ground levelled this spring turns into one that was levelled in 1953 — the bowl\'s shoulders round off and the boundary bank slumps. It works on the playing pad as well, so past about 0.3 the pitch stops being flat, which is a defect on a football ground and exactly right on an abandoned one. At 1 it moves the ground by about 3 m either way and lowers the average by around a metre, because weathering removes material. The block edges are untouched at any setting.',
  },
  turf: {
    type: 'color', default: '#4e8038', label: 'Mown turf',
    describe: 'Albedo of the playing surface: the whole 34 x 50 m level platform, pitch and run-offs alike. One flat matte tone; all apparent variation is the facet lighting.',
  },
  sward: {
    type: 'color', default: '#2e5730', label: 'Kept grass',
    describe: 'Albedo of the ordinary green grass: the batters of the terrace bowl, the graded ground it stands on, and the flat and low country outside the ground, which holds its colour because the water sits there. Two steps deeper than the playing surface, because it is neither fed nor watered — and because a step of one is not a step at all once the light has been on it, which is what left the first render reading as one flat green mass. It is the largest area in the model.',
  },
  rough: {
    type: 'color', default: '#6b8f46', label: 'Rough grass',
    describe: 'Albedo of the drier paler grass nobody cuts: the crown of every bank, the hedge line, and the tops of the rolling rises, where the ground drains and the grass burns off first. It is what makes the terrace bowl read as a ring from above rather than as a swelling.',
  },
  soil: {
    type: 'color', default: '#7a6444', label: 'Bare earth',
    describe: 'Albedo of the dug ground: any face steeper than 45 degrees, the retaining edge between the playing pad and the car park, the cut side of the levelling, and the hollows. It is also the underside of the block in island mode, because that is the same subsoil seen in section.',
  },
  gravel: {
    type: 'color', default: '#8f8d83', label: 'Car park gravel',
    describe: 'Albedo of the loose gravel on the car park apron, and of the island skirt: compacted hardcore with nothing growing on it, and the only surface on the ground that is not grass.',
  },
};

/* ------------------------------------------------------------------ helpers */

const STEP = 3;               // the kit's storey, in metres — the terrace step
const MODULE = 1;             // the kit's grid module, in metres

/* THE GROUND IS PLACED on a world period rather than grown from noise, because
 * a sports ground is not a landform that happens: a council bought a field and
 * levelled it. Its phase is therefore ours to choose, and it is chosen so one
 * ground lands in the MIDDLE of the default 128 m block instead of clipping a
 * corner. 192 m of world between grounds means a 128 m block reliably carries
 * exactly one and the neighbouring block gets the NEXT town's, not the same one
 * over again.
 *
 * The per-cell jitter keeps a laid-out world from reading as a chessboard of
 * pitches. It is hash2 of the cell, so both sides of any seam agree on it, and
 * the phase below was scanned against it rather than guessed: at (133, 186) the
 * jittered site lands 0.2 m from the centre of chunk (7, 2). */
const GROUND_PERIOD = 192;
const GROUND_OX = 133;
const GROUND_OZ = 186;
const GROUND_JITTER = 14;

/* The playing area and the level margin around it. 13 x 21 gives a 26 x 42 m
 * marked area; the 4 m apron carries the run-offs and the near straight of the
 * track and takes the level platform to 34 x 50 m, which holds a seven-a-side
 * pitch or a five-a-side one with proper run-offs, and lands on the kit's 4 m
 * tile grid within half a tile either way.
 *
 * Sized against the ISLAND rather than against a rule book, and that is the one
 * measurement here that decides the store shot. The island rim runs 38 m from
 * the middle across the block and 49 m along it, so a ground laid out for a full
 * 105 x 68 pitch covers every square metre of it: the first cut at 40 x 60 m
 * left the bowl standing on the rim with the car park hanging off it and no
 * country at all, and three of the five features had nowhere to be. At this size
 * the bowl is the biggest thing on the block, which is what a stadium is, and
 * the rough grass, the hedge line and the rolling rises still have the ring
 * outside it. A buyer who wants a full-size pitch levels one with `pad`, which
 * is what that knob is for. */
const PAD_HX = 13;
const PAD_HZ = 21;
const APRON = 4;

/* THE BOWL, written out as a profile in METRES rather than as fractions of a
 * width: batter up, flat crown, batter down, measured outward from the level
 * platform's edge. Four different sections, which is what says football ground
 * rather than earthwork — one proper stand down one touchline, a lower open
 * terrace down the other, a shallow bank behind one goal and nothing at all
 * behind the other, where the gate, the clubhouse and the parking go.
 *
 * The batters are set by the CLIFF RULE as much as by taste. A smoothstep's
 * steepest point is 1.5 times its mean, so 3.2 m raised over 3 m of plan peaks
 * at 58 degrees — over the 45 degree threshold, which painted alternate facets
 * of every bank in bare earth and put a brown sawtooth down both touchlines of
 * the first render. Every batter here is 1.55 times its own height, which peaks
 * a degree or so under the rule at `relief` 1 and goes over it past about 1.2,
 * where a grass bank has honestly become a cut face. */
const BANK_STAND = { up: 5.5, top: 5, down: 5, h: 3.6 };
const BANK_TERR = { up: 4, top: 4, down: 4, h: 2.6 };
const BANK_GOAL = { up: 2.5, top: 3, down: 3.5, h: 1.4 };
const BANK_OPEN = { up: 2.5, top: 3, down: 3.5, h: 0 };
const BANK_RELEASE = 12;      // metres over which the levelling gives the land back

/* The car park, at the open end. Its centre is set out so the apron's own RIM
 * stops outside the platform's apron line rather than 3 m inside it: laid
 * closer, the blend from one level to the other ate a strip off the level
 * playing surface and the platform measured 60 cm out of flat along that end. */
const CAR_OFF = 34;
const CAR_HX = 17;
const CAR_HZ = 6;
const CAR_RIM = 2;
const CAR_DROP_MIN = 1.5;     // it is always at least this far below the pitch
const CAR_DROP_MAX = 3.0;     // and never further, or the edge is a cliff

/* The boundary bank, measured outward from the apron line so it follows the
 * ground's own outline. NARROW on purpose — 5 m from toe to toe against the main
 * stand bank's 15.5 — because a fence line is a line: given the bowl's own
 * proportions it merged into the outer batter and the ring stopped reading, and
 * because the island rim is only 38 m out across the block and a wide ring has
 * nowhere left to stand. */
const BOUND_D = 17;
const BOUND_CROWN = 0.5;      // half width of its flat top
const BOUND_BATTER = 2;
const BOUND_H = 1.15;

const CLIFF_COS = 0.70711;    // cos 45 degrees, the same threshold cliffAngle uses

/** The nearest sports ground to a point: its centre, the height its platform is
 *  levelled to, which end the car park is on, and that apron's own height.
 *
 *  Cached per cell, because it is asked for at every vertex and every face
 *  centroid of the block, and because a level that varied with where you sampled
 *  it would not be a level. Keyed by the seed as well as the cell, since two
 *  world seeds are two different worlds. */
const _sites = new Map();
function siteAt(x, z, c) {
  const i = Math.round((x - GROUND_OX) / GROUND_PERIOD);
  const j = Math.round((z - GROUND_OZ) / GROUND_PERIOD);
  const key = c.seed + ':' + i + ':' + j;
  const hit = _sites.get(key);
  if (hit !== undefined) return hit;

  const px = i * GROUND_PERIOD + GROUND_OX + (c.hash2(i, j, c.seed + 401) - 0.5) * GROUND_JITTER;
  const pz = j * GROUND_PERIOD + GROUND_OZ + (c.hash2(i, j, c.seed + 402) - 0.5) * GROUND_JITTER;

  /* THE PLATFORM SITS AT THE MEAN OF THE GROUND IT REPLACES, sampled on the
   * marked area's own nine points. The mean is what makes the earthwork a cut on
   * the high side and a fill on the low: taken at the lowest corner instead, the
   * whole ground would be a pit, and at the highest it would stand on a table
   * and the median relief over the block would walk off zero. Snapped to a whole
   * 25 cm, because everything put down on it should land on a round number. */
  let sum = 0;
  for (let b = -1; b <= 1; b++) {
    for (let a = -1; a <= 1; a++) sum += c.baseHeight(px + a * PAD_HX, pz + b * PAD_HZ, c.seed);
  }
  const level = Math.round((sum / 9) * 4) / 4;

  /* THE CAR PARK GOES ON THE LOWER END, because that is the side the road comes
   * up from, and because putting it on the high side would mean cutting a second
   * hole in the field beside the one the pitch is already in. Decided from the
   * bare world field, so it is a pure function of the world and both sides of
   * any seam agree on it. */
  const end = (sign) => {
    let s2 = 0;
    for (let b = -1; b <= 1; b++) {
      for (let a = -1; a <= 1; a++) {
        s2 += c.baseHeight(px + a * CAR_HX, pz + sign * CAR_OFF + b * CAR_HZ, c.seed);
      }
    }
    return s2 / 9;
  };
  const lo = end(-1), hi = end(1);
  const carSign = lo <= hi ? -1 : 1;

  /* WHICH TOUCHLINE THE STAND IS ON: the higher side, so its bank is cut into
   * the rise behind it and its back is to the weather. Read off the bare field
   * for the same reason the car park end is, and it only ever matters where the
   * point is clearly off a long side, so the two touchlines may differ
   * completely without putting a step down the middle of the pitch. */
  const flank = (sign) => {
    let s3 = 0;
    for (let b = -1; b <= 1; b++) {
      s3 += c.baseHeight(px + sign * (PAD_HX + 12), pz + b * PAD_HZ * 0.7, c.seed);
    }
    return s3 / 3;
  };
  const standSign = flank(1) >= flank(-1) ? 1 : -1;

  /* And its apron is held between 1.5 m and 3 m below the playing surface. Left
   * at its own mean it lands wherever the field happens to be: level with the
   * pitch on a flat site, which loses the retaining edge that says the ground is
   * banked up out of its car park, and four metres under it on a steep one,
   * which is a cliff rather than an edge. */
  const raw = Math.round((carSign < 0 ? lo : hi) * 4) / 4;
  const carLevel = Math.min(Math.max(raw, level - CAR_DROP_MAX), level - CAR_DROP_MIN);

  const s = { i, j, x: px, z: pz, level, carSign, carLevel, standSign };
  _sites.set(key, s);
  return s;
}

/** Signed distance from the marked playing area, in metres: negative inside,
 *  positive outside.
 *
 *  A BOX distance, not a radius, and that is the difference between a sports
 *  ground and a hill. Every contour of this function is the pitch rectangle
 *  pushed out by a constant, which is a rounded-cornered oval — the plan a
 *  running track has, and the plan a terrace bank wrapping a pitch has. A plain
 *  Euclidean radius would have given a saucer with the pitch drawn on it. */
function padD(x, z, s) {
  const qx = Math.abs(x - s.x) - PAD_HX;
  const qz = Math.abs(z - s.z) - PAD_HZ;
  const ax = qx > 0 ? qx : 0, az = qz > 0 ? qz : 0;
  const outer = Math.sqrt(ax * ax + az * az);
  const inner = Math.min(qx > qz ? qx : qz, 0);
  return outer + inner;
}

/** 1 off a touchline, 0 off a goal end, blended across the corner over 10 m.
 *
 *  The sign of (z - centre) decides WHICH goal end, and it can flip only where
 *  the point is level with the centre circle — where this weight is already 1
 *  and the end has no say — so the ends may differ completely without putting a
 *  step in the height field. */
function alongSide(x, z, s, c) {
  const qx = Math.abs(x - s.x) - PAD_HX;
  const qz = Math.abs(z - s.z) - PAD_HZ;
  return c.smooth(c.clamp((qx - qz) / 10 + 0.5, 0, 1));
}

/** The section of the bowl this point belongs to, blended: which long side, and
 *  which end. Every number in the profile is interpolated between the two, so a
 *  3.6 m main stand bank narrowing round the corner into a 1.4 m goal-end bank
 *  is one continuous surface. */
function bankSection(x, z, s, c) {
  const w = alongSide(x, z, s, c);
  const side = (x - s.x) * s.standSign >= 0 ? BANK_STAND : BANK_TERR;
  const end = (z - s.z) * s.carSign > 0 ? BANK_OPEN : BANK_GOAL;
  return {
    up: c.lerp(end.up, side.up, w),
    top: c.lerp(end.top, side.top, w),
    down: c.lerp(end.down, side.down, w),
    h: c.lerp(end.h, side.h, w),
  };
}

/** The terrace bowl: metres of bank, and how far up its own profile the point
 *  is, so paint() does not have to work the section out again.
 *
 *  The flat crown is what makes it read as built. A bank with a smoothly rounded
 *  top is indistinguishable from one of the rolling rises at fifteen metres, and
 *  the whole job of this feature is to be the thing a machine made — and to be
 *  somewhere the kit's 1 m terrace bays can actually stand. */
function bankAt(x, z, s, c) {
  const d = padD(x, z, s) - APRON;
  if (d <= 0) return { h: 0, prof: 0, H: 0 };
  const k = bankSection(x, z, s, c);
  const D = k.up + k.top + k.down;
  if (d >= D) return { h: 0, prof: 0, H: k.h };
  const prof = c.smooth(c.clamp(d / k.up, 0, 1)) * c.smooth(c.clamp((D - d) / k.down, 0, 1));
  return { h: prof * k.h, prof, H: k.h };
}

/** How completely the ground here is the club's graded platform: 1 out to the
 *  bowl's toe, releasing to 0 over the 12 m beyond it.
 *
 *  It reaches UNDER the bank rather than stopping at the pitch, and that is not
 *  a detail. A bank is a constant added to the ground below it, so on a field
 *  falling 5 m across the site every "flat" crown would still fall 5 m along its
 *  own length, the terrace bays standing on it would step, and what came back
 *  would be a lumpy ring rather than a level shelf. Levelling the whole platform
 *  first is also simply what a contractor does. */
function platformAt(x, z, s, c) {
  const d = padD(x, z, s) - APRON;
  if (d <= 0) return 1;
  const k = bankSection(x, z, s, c);
  const D = k.up + k.top + k.down;
  return c.smooth(c.clamp(1 - (d - D) / BANK_RELEASE, 0, 1));
}

/** The car park apron, as a weight: 1 on the tarmac, 0 outside its rim. */
function carAt(x, z, s, c) {
  const qx = Math.abs(x - s.x) - CAR_HX;
  const qz = Math.abs(z - (s.z + s.carSign * CAR_OFF)) - CAR_HZ;
  const ax = qx > 0 ? qx : 0, az = qz > 0 ? qz : 0;
  const d = Math.sqrt(ax * ax + az * az) + Math.min(qx > qz ? qx : qz, 0);
  if (d <= 0) return 1;
  return c.smooth(c.clamp(1 - d / CAR_RIM, 0, 1));
}

/** The boundary bank, a low ring at a constant offset outside the ground's own
 *  outline — so it is the one feature here that is neither straight nor
 *  wandering, but a line somebody paced out around the pitch. */
function boundAt(x, z, s, c) {
  const d = Math.abs(padD(x, z, s) - APRON - BOUND_D);
  return c.smooth(c.clamp((BOUND_CROWN + BOUND_BATTER - d) / BOUND_BATTER, 0, 1));
}

/** THE ROLLING GRASS the site was cut out of.
 *
 *  GATED, and the gate is the whole feature. Ungated, an fbm term lifts every
 *  square metre of the block by a metre or so and it comes out as raised ground
 *  with texture on it rather than as a field with rises standing in it —
 *  measured, the median relief walks off zero and never comes back. Below the
 *  threshold this kit adds nothing at all and the ground is the shared field. */
function riseAt(x, z, c) {
  const n = c.fbm(x / 33, z / 33, c.seed + 907, 3);
  return c.smooth(c.clamp((n - 0.44) / 0.32, 0, 1));
}

/* -------------------------------------------------------------- the factory */

export function createAsset(o = {}) {
  const p = {};
  for (const k of Object.keys(params)) p[k] = o[k] !== undefined ? o[k] : params[k].default;
  // A colorway sets the zones the caller did not name, so picking a scheme and
  // then overriding one colour both work.
  const cw = COLORWAYS[p.colorway] ?? COLORWAYS['saturday-green'];
  for (const z of ZONES) if (o[z] === undefined) p[z] = cw[z];

  // Vertex colour is LINEAR; the hex above is sRGB. THREE.Color converts on
  // construction, so read .r/.g/.b and never convert again.
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

  /* A field on the edge of town at about +12 m, falling 9.8 m across the default
   * 128 m block and 5.3 m across the playing area alone. It is deliberately NOT
   * one of the flattest chunks in the world: the levelling is an earthwork that
   * exists to fight a slope, and on ground that was already level the cut and
   * fill would have nothing to do and the kit's signature landform would be
   * invisible. Nothing here is within 8 m of sea level, so no part of a sports
   * ground reads as foreshore. The ground's phase above was chosen against this
   * chunk. */
  const cx = o.cx ?? 7, cz = o.cz ?? 2;
  const seed = o.seed ?? 1;
  const res = Number(p.res);
  const relief = Number(p.relief);

  const kP = Number(p.pitch), kB = Number(p.banks), kC = Number(p.carpark);
  const kY = Number(p.boundary), kR = Number(p.rises), kT = Number(p.terrace);

  const BANK_K = relief * kB;
  const BOUND_K = BOUND_H * relief * kY;
  const RISE_H = 2.6 * relief * kR;

  /* THE TWO LEVELLINGS, worked out together, because feature heights ADD.
   *
   * Both the platform and the car park say "put the ground at MY level here",
   * which each expresses as (my level - the bare field) — and two of those
   * landing on the same square metre lift it by the sum of the two, which is a
   * spike several metres tall where the apron meets the ground. Resolving them
   * against each other instead keeps the pair at no more than 1 everywhere, so
   * the overlap is a clean blend from one level to the other: the retaining edge
   * between the playing surface and the car park. */
  const grade = (x, z, c) => {
    const s = siteAt(x, z, c);
    const car = kC <= 0.02 ? 0 : carAt(x, z, s, c) * Math.min(1, kC);
    const site = kP <= 0.02 ? 0 : platformAt(x, z, s, c) * Math.min(1, kP) * (1 - car);
    return { s, car, site };
  };

  const features = [
    /* The rolling grass FIRST, and graded away under everything the site
     * levelled: a rise left standing under a flat platform is a bump in the
     * middle of a pitch. */
    {
      name: 'rough-rise',
      height: (x, z, c) => {
        if (RISE_H === 0) return 0;
        const g = grade(x, z, c);
        return riseAt(x, z, c) * RISE_H * (1 - g.site - g.car);
      },
      paint: null,                    // the relief bands already light the tops
    },
    /* THE PLAYING PAD, and with it the whole graded platform. The levelling is
     * NOT multiplied by relief: cutting a pitch flat is not a matter of vertical
     * exaggeration, and a `relief` of 0 should still leave somewhere a game
     * could be played.
     *
     * PAINTED EXPLICITLY, and this is the one place a feature has to do the
     * bands' job itself. The bands measure relief against the bare world field,
     * and the levelling moves the ground metres away from that field by design:
     * the high half of the pad sits BELOW the field it was cut out of and the
     * low half stands above it, so the bands paint one end of the pitch as a
     * trench and the other as a summit. Measured on the first render, that put a
     * brown sawtooth along the foot of both touchline banks, which is where the
     * cut is deepest. The whole platform is grass whichever way the field fell
     * before anybody levelled it, and it says so: turf inside the apron line,
     * kept grass over the graded ground the bowl stands on. */
    {
      name: 'playing-pad',
      height: (x, z, c) => {
        const g = grade(x, z, c);
        return g.site === 0 ? 0 : g.site * (g.s.level - c.baseHeight(x, z, c.seed));
      },
      paint: (x, z, h, ny, c) => {
        if (kP <= 0.05) return null;
        const s = siteAt(x, z, c);
        if (padD(x, z, s) <= APRON) return rgb(p.turf);
        return platformAt(x, z, s, c) > 0.5 ? rgb(p.sward) : null;
      },
    },
    /* THE TERRACE BOWL, after the platform, because its crown is the one piece
     * of the graded ground nobody mows. Its height is heaped ONTO the platform
     * below it, which is what makes the crown come out level all the way round
     * however the field fell. */
    {
      name: 'terrace-bowl',
      height: (x, z, c) => (BANK_K === 0 ? 0 : bankAt(x, z, siteAt(x, z, c), c).h * BANK_K),
      paint: (x, z, h, ny, c) => {
        if (kB <= 0.15) return null;
        const b = bankAt(x, z, siteAt(x, z, c), c);
        // The profile saturates at 1 across the flat top by construction, so
        // this is exactly the crown and never the batters below it.
        return b.prof > 0.92 && b.H * BANK_K > 0.6 ? rgb(p.rough) : null;
      },
    },
    /* The boundary AFTER the bowl and the pad, because paint is last-wins and a
     * hedge bank running across the shoulder of the terrace is still the
     * boundary — it is the line the fence stands on. */
    {
      name: 'boundary-bank',
      height: (x, z, c) => {
        if (BOUND_K === 0) return 0;
        const g = grade(x, z, c);
        return boundAt(x, z, g.s, c) * BOUND_K * (1 - g.car);
      },
      paint: (x, z, h, ny, c) => {
        if (kY <= 0.15) return null;
        const g = grade(x, z, c);
        return boundAt(x, z, g.s, c) * (1 - g.car) > 0.45 ? rgb(p.rough) : null;
      },
    },
    /* And the car park last of all: it is the one surface on this ground that is
     * not grass, so nothing else gets to paint over it. */
    {
      name: 'car-park',
      height: (x, z, c) => {
        const g = grade(x, z, c);
        return g.car === 0 ? 0 : g.car * (g.s.carLevel - c.baseHeight(x, z, c.seed));
      },
      paint: (x, z, h, ny, c) => {
        if (kC <= 0.05) return null;
        const g = grade(x, z, c);
        if (g.car <= 0.5) return null;
        // The retaining edge at its head is dug ground, not surfacing.
        return ny < CLIFF_COS ? rgb(p.soil) : rgb(p.gravel);
      },
    },
  ];

  /* Bands are metres of relief above the natural field, not absolute height, so
   * the same module reads correctly here and on a chunk 20 m lower: kept grass
   * is wherever the kit added nothing, rough is on what it raised, and bare
   * earth is the bottom of what it cut. Cut against the MEASURED distribution
   * rather than by eye — with the rises gated, half the open ground sits within
   * a few centimetres of zero, so the kept-grass band has to straddle zero
   * generously or the field comes out as a mosaic of three tones. */
  const datum = baseHeight((cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK, seed);
  const bands = [
    { upTo: -1.3, color: rgb(p.soil) },
    { upTo: 1.7, color: rgb(p.sward) },
    { upTo: Infinity, color: rgb(p.rough) },
  ];

  /* THE PLOT. A whole number of the kit's own 1 m modules, levelled in the
   * middle of the block, because every module-built part in this kit is
   * flat-bottomed with dead-flat ends right on the footprint edge and assumes it
   * is put down on level ground. Capped so the plot plus its ramp cannot reach
   * the 4 m skirt: the core would refuse it anyway, and refusing a knob setting
   * a buyer can reach is worse than clamping it. */
  const span = Number(p.span);
  const W = CHUNK * clampNum(Math.round(span), 1, 4);
  const padBlend = 3;
  const padMax = Math.max(0, Math.floor((W - 2 * (SKIRT + padBlend) - 2) / MODULE)) * MODULE;
  const padSize = Math.min(Math.round(Number(p.pad)), padMax);
  const ownPads = padSize > 0
    ? [{ x: cx * CHUNK + W / 2, z: cz * CHUNK + W / 2, w: padSize, d: padSize }]
    : [];

  const t = buildChunk({
    /* PADS ARE ALSO THE COMPOSITION'S CALL. The `pad` knob puts one in the
     * middle for the store shot and for a buyer laying a full-size pitch;
     * anything a diorama places itself is appended, and `flats` still finds the
     * flattest spots automatically when it is asked to. */
    pads: [...ownPads, ...(o.pads ?? [])],
    flats: o.flats ?? 0,
    flatSize: o.flatSize,
    flatSnap: o.flatSnap ?? 4,          // the kit's tile, not its module
    cx, cz, seed, res,
    span,
    edges: p.edges,
    flatten: Number(p.flatten),
    erosion: Number(p.erosion),
    features,
    /* Module stepping, applied to the ACCUMULATED height, which is what
     * terracing means: it is a statement about the total, not one more
     * displacement. The playing pad is already level, so snapping moves it as
     * one shelf and it stays level at every setting. */
    shape: kT > 0 ? (h, x, z, c) => c.lerp(h, Math.round(h / STEP) * STEP, kT) : null,
    bands,
    bandBy: 'relief',
    blend: o.blend ?? null,   // neighbour tones, wired by whoever lays the blocks
    /* Bare earth, not stone: this is a field, and a face too steep for grass to
     * hold is a dug bank. 45 degrees is not a free choice here — every batter in
     * the bowl is sized against it (see BANK_STAND), so at the default relief the
     * banks peak a degree under and stay green, and what comes out as soil is
     * only genuine cut: the retaining edge over the car park, the cut side of the
     * levelling, and any bank a buyer has pushed past `relief` 1.2. */
    cliff: rgb(p.soil),
    cliffAngle: 45,
    /* NO WATER, and that is a statement about this ground rather than an
     * omission. A playing field is the one piece of land in a town that is
     * deliberately drained: the whole reason it was levelled and banked is that
     * water has to run off it by Saturday. A pond in the middle of it would be
     * the generic landscape three interior kits arrived at, not this one. */
    water: null,
    padBlend,
    /* Thicker than the deepest thing cut into this ground, or island mode clamps
     * the bottom of the cut back up to the slab and flattens it. Measured on the
     * default chunk the deepest point is 3.68 m below the bare field, where the
     * platform's release runs into the rise behind the far goal; at the 3.5 m
     * default that came back 58 cm short and the toe of the cut bank was a
     * shelf. */
    skirtDepth: 4.2,
    skirtColor: rgb(p.gravel),
    underColor: rgb(p.soil),
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(t.positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(t.colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0,
  }));
  mesh.name = 'sports-ground';

  const g = new THREE.Group();
  g.name = 'stadium-terrain';
  g.add(mesh);

  /* A lone island presents like every other asset in the catalogue: centred on
   * the origin, its middle on y = 0. A TILE keeps its true world position,
   * because that position IS the contract with its neighbours. */
  if (p.edges === 'island') {
    const mid = t.width / 2;
    g.position.set(-(cx * CHUNK + mid), -t.heightAt(cx * CHUNK + mid, cz * CHUNK + mid), -(cz * CHUNK + mid));
  }

  g.userData.terrain = {
    chunk: CHUNK, span: t.span, width: t.width, groundColor: t.groundColor, colorAt: t.colorAt, res, cx, cz, seed, edges: p.edges, datum,
    /* The RESOLVED knobs this block was built from, so a composition standing on
     * this ground can reproduce exactly the ground it was laid out on rather
     * than the terrain's defaults. */
    params: { ...p },
    heightAt: t.heightAt, slopeAt: t.slopeAt, scatter: t.scatter, seam: t.seam, pads: t.pads,
    // Placement queries: where can I build, and what does the ground do along a line.
    flatAreas: t.flatAreas, profile: t.profile,
  };
  return g;
}

/** The core keeps its own `clamp` private, and the plot cap needs one before
 *  buildChunk has handed a context back. */
function clampNum(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export default createAsset;
