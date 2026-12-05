// ep864 props: the cut-away apartment tower of "Zombies at the Door and You're Stuck in the Elevator" (remake of YouTube
// cdon77EG4Wk): five floors + a basement + a roof, cut open at the front (z = +2.4 m) so a camera outside sees every room.
// Metres throughout (S = 3.4 units a metre, M(x, y, z)). Left wing x -6.4..-1.6 (lobby, corridors, the penthouse), the lift
// shaft x -1.6..1.6, the switchback stair core x 1.6..8.4. Floors every 3.2 m (L0 = 0 .. L4 = 12.8), the roof's top at 16.
import * as THREE from 'three';
import { S, M, hash, canvasTex } from './toaster769.js';

export const FH = 3.2, NL = 5, ROOF = 16, BASE = -3.2;
export const X = { wl: -6.4, s0: -1.6, s1: 1.6, xr: 8.4 }, Z = { b: -2.4, f: 2.4 };
export const CAB = { w: 2.4, x0: -1.2, x1: 1.2, z0: -1.3, z1: 1.1, h: 2.35, fl: 0.12, roof: 0.1, doorZ: 0, doorW: 1.1, doorH: 2.1 };
export const STAIR = { l0: 1.6, l1: 2.6, r0: 7.0, r1: 8.4, steps: 18, front: [0.4, 2.0], back: [-2.2, -0.6] };
export const PAL = { concrete: '#c2c3c4', concreteD: '#8e8f90', shaft: '#b2b3b4', door: '#a8322a', trim: '#e9a92a', cabWall: '#eef0f0', cabFloor: '#3b3634',
  wallWarm: '#d9b48e', wallRose: '#b8705a', carpet: '#7a2f2a', lobbyFloor: '#cfc4b0', rail: '#c8282a', wood: '#b07a4a', brick: '#8c4a36' };

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
export function box(g, mat, w, h, d, x, y, z) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(M(x, y, z)); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
// a box from corner ranges (metres)
export const bx = (g, mat, x0, x1, y0, y1, z0, z1) => box(g, mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// ---- surfaces (canvas textures)
function noiseTex(base, n, spread, rep, seed = 0) {
  const t = canvasTex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const a = 0.025 + hash(i + seed) * 0.05; c.fillStyle = hash(i + seed + 0.3) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; const s = 1 + hash(i + seed + 0.7) * spread; c.fillRect(hash(i + seed + 1.1) * w, hash(i + seed + 2.3) * h, s, s); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
export const TEX = {};
export function makeTextures() {
  TEX.concrete = noiseTex(PAL.concrete, 2500, 3, [3, 3], 1);
  TEX.shaft = noiseTex(PAL.shaft, 2500, 3, [2, 6], 7);
  TEX.tiles = canvasTex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d8cdb8' : '#c9bca4'; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(80,60,40,0.25)'; c.strokeRect(i * 64, j * 64, 64, 64); } });
  TEX.tiles.wrapS = TEX.tiles.wrapT = THREE.RepeatWrapping; TEX.tiles.repeat.set(6, 6);
  TEX.carpet = noiseTex(PAL.carpet, 4000, 2, [4, 4], 3);
  TEX.wood = canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#b98252', '#a87444', '#c08a58', '#9e6a3e'][i % 4]; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(60,30,10,0.35)'; c.fillRect(0, i * 32, w, 2); for (let k = 0; k < 30; k++) { c.fillStyle = 'rgba(60,30,10,0.12)'; c.fillRect(hash(i * 40 + k) * w, i * 32 + hash(k + i) * 30, 30 + hash(k) * 60, 1); } } });
  TEX.wood.wrapS = TEX.wood.wrapT = THREE.RepeatWrapping; TEX.wood.repeat.set(4, 4);
  TEX.brick = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c8b8a2'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) { const x = k * 56 + (r % 2) * 28 - 28; c.fillStyle = ['#8c4a36', '#9a5440', '#7e4030', '#a0583e'][(r + k) % 4]; c.fillRect(x + 2, r * 32 + 2, 52, 28); } });
  TEX.brick.wrapS = TEX.brick.wrapT = THREE.RepeatWrapping; TEX.brick.repeat.set(3, 2);
  TEX.belt = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = '#2c2c30'; c.fillRect(0, i * 16, w, 3); } });
  TEX.belt.wrapS = TEX.belt.wrapT = THREE.RepeatWrapping;
  TEX.win = (lit) => { const t = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#2a3346'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const on = hash(i * 13 + j * 7 + (lit ? 0 : 99)) > (lit ? 0.4 : 1.1); c.fillStyle = on ? ['#ffd08a', '#ffbf6a', '#ffe2b0'][(i + j) % 3] : '#3c4860'; c.fillRect(8 + i * 30, 8 + j * 31, 20, 22); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
}

// ---- the tower shell: slabs, outer walls, the shaft walls (with landing-door holes), the stair core's landings and flights
export function tower(g) {
  const con = std('#ffffff', { map: TEX.concrete, roughness: 0.92 }), shaftM = std('#ffffff', { map: TEX.shaft, roughness: 0.95 }), edge = std('#7a7a7c', { roughness: 0.9 });
  const cutFace = std('#8a8a8c', { roughness: 0.95 });
  // floor slabs: levels 0..5 (5 = the roof slab), each 0.3 thick under the level's floor; the shaft is a hole;
  // in the stair core only that level's landing (left for odd, right for even levels; the roof covers the core)
  for (let L = 0; L <= NL; L++) {
    const y = L * FH;
    bx(g, con, X.wl, X.s0, y - 0.3, y, Z.b, Z.f);
    if (L === NL) { bx(g, con, X.s0, X.xr, y - 0.3, y, Z.b, Z.f); continue; }
    const right = L % 2 === 0; if (right) bx(g, con, STAIR.r0, X.xr, y - 0.3, y, Z.b, Z.f); else bx(g, con, X.s1, STAIR.l1, y - 0.3, y, Z.b, Z.f);
    // the slab's cut edge, a darker band (reads as a section)
    bx(g, edge, X.wl, X.s0, y - 0.3, y, Z.f - 0.02, Z.f + 0.005);
  }
  // basement floor + the ground-floor slab's under-side edge
  bx(g, con, X.wl, X.xr, BASE - 0.35, BASE, Z.b, Z.f);
  // outer walls: back, left, right (full height incl. basement)
  bx(g, std('#ffffff', { map: TEX.concrete }), X.wl, X.xr, BASE, ROOF - 0.3, Z.b - 0.3, Z.b);
  bx(g, cutFace, X.wl - 0.35, X.wl, BASE - 0.35, ROOF + 1.0, Z.b - 0.3, Z.f);
  bx(g, cutFace, X.xr, X.xr + 0.35, BASE - 0.35, ROOF + 1.0, Z.b - 0.3, Z.f);
  // the shaft walls: x = -1.6 (holes for the landing doors at z -0.55..0.55, 2.1 m tall, every level) and x = 1.6 (solid)
  const sw = 0.22, x0 = X.s0 - sw / 2;
  for (let L = -1; L <= NL - 1; L++) {
    const y = L * FH, top = (L + 1) * FH - 0.3;
    if (L < 0) { bx(g, shaftM, x0 - sw / 2, x0 + sw / 2, y, top + 0.3, Z.b, Z.f); continue; }
    bx(g, shaftM, x0 - sw / 2, x0 + sw / 2, y, top, Z.b, -0.6); bx(g, shaftM, x0 - sw / 2, x0 + sw / 2, y, top, 0.6, Z.f);
    bx(g, shaftM, x0 - sw / 2, x0 + sw / 2, y + 2.15, top, -0.6, 0.6);
    // the door frame (the lobby side): a dark-red surround
    const fr = std('#5a1e1a', { roughness: 0.6 });
    bx(g, fr, x0 - sw / 2 - 0.03, x0 - sw / 2, y, y + 2.25, -0.68, -0.56); bx(g, fr, x0 - sw / 2 - 0.03, x0 - sw / 2, y, y + 2.25, 0.56, 0.68); bx(g, fr, x0 - sw / 2 - 0.03, x0 - sw / 2, y + 2.15, y + 2.25, -0.68, 0.68);
  }
  bx(g, shaftM, X.s1 - sw / 2, X.s1 + sw / 2, BASE, ROOF - 0.3, Z.b, Z.f);
  // guide rails on the shaft's side walls
  const railM = std('#3a3a3c', { metalness: 0.6, roughness: 0.45 });
  bx(g, railM, X.s1 - 0.2, X.s1 - 0.11, BASE, ROOF - 0.3, -0.12, 0.12);
  bx(g, railM, X.s0 + 0.0, X.s0 + 0.09, BASE, ROOF - 0.3, -1.5, -1.3);
  // the stair core: flights (switchback: even levels' flights in the back band, rise leftwards; odd in the front band, rise rightwards)
  const stepM = std('#b9b2a6', { map: TEX.concrete, roughness: 0.9 }), noseM = std('#e2b23a', { roughness: 0.6 }), railR = std(PAL.rail, { roughness: 0.45, metalness: 0.2 });
  for (let L = 0; L < NL - 1 + 1 && L < 4; L++) {
    const f = flight(L), [z0, z1] = f.band, n = STAIR.steps, run = (STAIR.r0 - STAIR.l1) / n, rise = FH / n;
    for (let k = 0; k < n; k++) {
      const xa = f.x(k / n), xb = f.x((k + 1) / n), yt = L * FH + (k + 1) * rise;
      bx(g, stepM, Math.min(xa, xb), Math.max(xa, xb), yt - 0.36, yt, z0, z1);
      const nx = f.dir < 0 ? Math.max(xa, xb) : Math.min(xa, xb); bx(g, noseM, nx - 0.03, nx + 0.03, yt - 0.02, yt + 0.003, z0 + 0.04, z1 - 0.04);   // yellow nosing
    }
    // the railing along the band's open edge
    const ze = f.front ? z1 - 0.05 : z0 + 0.05;
    for (let k = 0; k <= 6; k++) { const u = k / 6; bx(g, railR, f.x(u) - 0.025, f.x(u) + 0.025, f.y(u), f.y(u) + 1.0, ze - 0.025, ze + 0.025); }
    const a = v(f.x(0), f.y(0) + 1.0, ze), b = v(f.x(1), f.y(1) + 1.0, ze), len = a.distanceTo(b);
    const hr = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, len * S, 8), railR); hr.position.copy(M((a.x + b.x) / 2, (a.y + b.y) / 2, ze));
    hr.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()); hr.castShadow = true; g.add(hr);
    void run;
  }
  // a wall between the stair core and the shaft side rooms? (the shaft's right wall already is); landing walls' signs are in dress()
  shadowAll(g);
}
const v = (x, y, z) => new THREE.Vector3(x, y, z);
// flight L (from level L up to L + 1): position at u (0 = its bottom, 1 = its top), metres
export function flight(L) {
  const startRight = L % 2 === 0, x0 = startRight ? STAIR.r0 : STAIR.l1, x1 = startRight ? STAIR.l1 : STAIR.r0, front = L % 2 === 1;
  const band = front ? STAIR.front : STAIR.back;
  return { dir: startRight ? -1 : 1, front, band, zc: (band[0] + band[1]) / 2, x: (u) => x0 + (x1 - x0) * u, y: (u) => L * FH + FH * u, slope: Math.atan2(FH, Math.abs(x1 - x0)) };
}

// ---- the lift car (its origin = the floor's top centre at x 0, z doorZ): returns the group and its moving parts
export function cabin() {
  const g = new THREE.Group(), C = CAB;
  const wall = std(PAL.cabWall, { roughness: 0.5 }), trim = std(PAL.trim, { roughness: 0.5, metalness: 0.2 }), fl = std(PAL.cabFloor, { roughness: 0.9 });
  const panelTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#eef0f0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,130,140,0.35)'; c.lineWidth = 3; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(i * w / 3, 0); c.lineTo(i * w / 3, h); c.stroke(); } });
  const wallP = std('#ffffff', { map: panelTex, roughness: 0.45 });
  const zc = (C.z0 + C.z1) / 2, zd = C.z1 - C.z0;
  bx(g, fl, C.x0 - 0.06, C.x1 + 0.06, -C.fl, 0, C.z0 - 0.06, C.z1);                               // floor
  bx(g, wallP, C.x0 - 0.06, C.x1 + 0.06, 0, C.h, C.z0 - 0.06, C.z0);                               // back wall
  bx(g, wallP, C.x1, C.x1 + 0.06, 0, C.h, C.z0, C.z1);                                             // right wall
  bx(g, wall, C.x0 - 0.06, C.x0, 0, C.h, C.z0, -C.doorW / 2); bx(g, wall, C.x0 - 0.06, C.x0, 0, C.h, C.doorW / 2, C.z1);   // left wall, the door gap
  bx(g, wall, C.x0 - 0.06, C.x0, C.doorH, C.h, -C.doorW / 2, C.doorW / 2);
  // the roof with the hatch hole (x -0.4..0.4, z -0.5..0.3)
  const ry0 = C.h, ry1 = C.h + C.roof, rf = std('#9a9690', { roughness: 0.8 });
  bx(g, rf, C.x0 - 0.06, C.x1 + 0.06, ry0, ry1, C.z0 - 0.06, -0.5); bx(g, rf, C.x0 - 0.06, C.x1 + 0.06, ry0, ry1, 0.3, C.z1);
  bx(g, rf, C.x0 - 0.06, -0.4, ry0, ry1, -0.5, 0.3); bx(g, rf, 0.4, C.x1 + 0.06, ry0, ry1, -0.5, 0.3);
  const hatch = new THREE.Group(); hatch.position.copy(M(0, ry1, -0.1)); g.add(hatch); bx(hatch, std('#8a8680', { roughness: 0.7, metalness: 0.3 }), -0.4, 0.4, -C.roof, 0.02, -0.4, 0.4);
  // the ceiling light panel (emissive) and the yellow trim on the cut front edges
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffe6c0', emissiveIntensity: 1.2, roughness: 0.4 });
  bx(g, lampM, -0.8, 0.8, C.h - 0.03, C.h - 0.005, -0.9, -0.55); bx(g, lampM, -0.8, 0.8, C.h - 0.03, C.h - 0.005, 0.45, 0.8);
  bx(g, trim, C.x0 - 0.08, C.x1 + 0.08, -C.fl - 0.02, 0.02, C.z1, C.z1 + 0.06); bx(g, trim, C.x0 - 0.08, C.x1 + 0.08, ry0 - 0.02, ry1 + 0.02, C.z1, C.z1 + 0.06);
  bx(g, trim, C.x0 - 0.08, C.x0 - 0.02, 0, C.h, C.z1, C.z1 + 0.06); bx(g, trim, C.x1 + 0.02, C.x1 + 0.08, 0, C.h, C.z1, C.z1 + 0.06);
  bx(g, trim, C.x0 - 0.08, C.x1 + 0.08, ry1, ry1 + 0.06, C.z0 - 0.08, C.z0 - 0.02);
  // the button panel (right wall) + the floor display, the red alarm light (top right corner)
  const pan = std('#c9ccd0', { metalness: 0.7, roughness: 0.3 }); bx(g, pan, C.x1 - 0.03, C.x1, 0.9, 1.6, -0.35, -0.05);
  const btn = new THREE.MeshStandardMaterial({ color: '#fff2d0', emissive: '#ffb84a', emissiveIntensity: 0.6 });
  for (let i = 0; i < 6; i++) bx(g, btn, C.x1 - 0.045, C.x1 - 0.03, 1.0 + (i >> 1) * 0.15, 1.08 + (i >> 1) * 0.15, -0.3 + (i & 1) * 0.15, -0.24 + (i & 1) * 0.15);
  const alarmM = new THREE.MeshStandardMaterial({ color: '#ff3020', emissive: '#ff2010', emissiveIntensity: 0.3, roughness: 0.3 });
  const alarm = new THREE.Mesh(new THREE.SphereGeometry(0.07 * S, 16, 12), alarmM); alarm.position.copy(M(C.x1 - 0.08, C.h - 0.12, C.z0 + 0.1)); g.add(alarm);
  // the sliding doors (two panels meeting at z 0; outside the left wall)
  const dm = std('#c8ccd2', { metalness: 0.75, roughness: 0.28 });
  const doors = [0, 1].map((i) => { const d = new THREE.Group(); g.add(d); bx(d, dm, -0.03, 0.03, 0, C.doorH, -C.doorW / 4, C.doorW / 4); d.position.copy(M(C.x0 - 0.1, 0, 0)); return d; });
  const setDoor = (open) => { doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.z = (s * C.doorW / 4 + s * open * (C.doorW / 2 - 0.02)) * S; }); };
  setDoor(0);
  shadowAll(g);
  lampM.userData.base = 1.2;
  return { g, hatch, doors, setDoor, lampM, alarmM, btn };
}
// a landing door pair in the shaft's left wall at level L (lobby side), red
export function landingDoor(L) {
  const g = new THREE.Group(), dm = std(PAL.door, { roughness: 0.55, metalness: 0.15 }), C = CAB;
  const panels = [0, 1].map(() => { const d = new THREE.Group(); g.add(d); bx(d, dm, -0.03, 0.03, 0, C.doorH, -C.doorW / 4, C.doorW / 4); return d; });
  g.position.copy(M(X.s0 - 0.3, L * FH, 0));
  const set = (open) => panels.forEach((d, i) => { const s = i ? 1 : -1; d.position.z = (s * C.doorW / 4 + s * open * (C.doorW / 2 - 0.02)) * S; });
  set(0); shadowAll(g); return { g, set };
}

// ---- small props
export function rodWithSteak() {   // a stick (pole) with a string and a T-bone steak; origin = the grip, the pole along +x
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * S, 0.02 * S, 1.7 * S, 8), std('#c89a5a', { roughness: 0.7 })); pole.rotation.z = -Math.PI / 2; pole.position.x = 0.75 * S; g.add(pole);
  const tip = new THREE.Group(); tip.position.x = 1.6 * S; g.add(tip);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * S, 0.004 * S, 0.45 * S, 4), std('#eeeeee')); str.position.y = -0.225 * S; tip.add(str);
  const steak = new THREE.Group(); steak.position.y = -0.5 * S; tip.add(steak);
  const meat = new THREE.Mesh(new THREE.SphereGeometry(0.13 * S, 20, 12), std('#8a2c1e', { roughness: 0.55 })); meat.scale.set(1.15, 0.28, 0.85); meat.rotation.x = Math.PI / 2; steak.add(meat);
  const fat = new THREE.Mesh(new THREE.TorusGeometry(0.125 * S, 0.018 * S, 8, 24), std('#f0dcc0', { roughness: 0.6 })); fat.scale.set(1.15, 0.85, 1); steak.add(fat);
  const bone = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 0.2 * S, 0.035 * S), std('#f6efe2')); steak.add(bone);
  shadowAll(g); return { g, tip, steak };
}
export function treadmill() {   // origin = the floor under its middle; the belt runs along x (a runner faces -x); the console at -x
  const g = new THREE.Group(), body = std('#2a2c30', { roughness: 0.5, metalness: 0.4 }), acc = std('#d23a2a', { roughness: 0.5 });
  bx(g, body, -0.95, 0.95, 0, 0.12, -0.45, 0.45); bx(g, acc, -0.95, 0.95, 0.05, 0.1, -0.47, -0.45); bx(g, acc, -0.95, 0.95, 0.05, 0.1, 0.45, 0.47);
  const beltM = std('#ffffff', { map: TEX.belt, roughness: 0.9 }); const belt = bx(g, beltM, -0.85, 0.85, 0.12, 0.165, -0.36, 0.36);
  TEX.belt.repeat.set(1, 4); TEX.belt.rotation = Math.PI / 2; TEX.belt.center.set(0.5, 0.5);
  for (const zz of [-0.4, 0.4]) { bx(g, body, -0.95, -0.88, 0.1, 1.15, zz - 0.03, zz + 0.03); }
  bx(g, body, -1.0, -0.82, 1.1, 1.32, -0.42, 0.42);   // the console
  const scr = new THREE.MeshStandardMaterial({ color: '#103020', emissive: '#40ff90', emissiveIntensity: 0.2 }); bx(g, scr, -0.83, -0.81, 1.15, 1.28, -0.2, 0.2);
  for (const zz of [-0.36, 0.36]) bx(g, std('#9aa0a8', { metalness: 0.8, roughness: 0.3 }), -0.95, -0.55, 1.0, 1.04, zz - 0.02, zz + 0.02);   // hand rails
  shadowAll(g); return { g, belt, scr, beltTex: TEX.belt };
}
export function generator() {   // a dynamo box with a dial and a bulb on top
  const g = new THREE.Group(); bx(g, std('#e2b23a', { roughness: 0.5, metalness: 0.3 }), -0.3, 0.3, 0, 0.55, -0.25, 0.25); bx(g, std('#2a2a2a'), -0.32, 0.32, 0.0, 0.06, -0.27, 0.27);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.11 * S, 24), std('#f4f0e6')); dial.position.copy(M(0, 0.34, 0.255)); g.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.01 * S, 0.09 * S, 0.005 * S), std('#d02020')); needle.geometry.translate(0, 0.045 * S, 0); needle.position.copy(M(0, 0.32, 0.262)); g.add(needle);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffb040', emissiveIntensity: 0 }); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07 * S, 16, 12), bulbM); bulb.position.copy(M(0, 0.63, 0)); g.add(bulb);
  shadowAll(g); return { g, needle, bulbM };
}
export function sheave() {   // the machine-room traction wheel (yellow), spokes, on a stand; origin = its hub
  const g = new THREE.Group(), y = std('#e9b02a', { roughness: 0.45, metalness: 0.3 }), d = std('#3a3a3c', { metalness: 0.5, roughness: 0.5 });
  const wheel = new THREE.Group(); g.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55 * S, 0.07 * S, 10, 40), y); wheel.add(rim);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 1.05 * S, 0.06 * S), y); s.rotation.z = i * Math.PI / 5; wheel.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * S, 0.12 * S, 0.2 * S, 16), d); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08 * S, 1.6 * S, 0.08 * S), d); leg.position.copy(M(sx * 0.42, -0.85, -0.18)); leg.rotation.z = sx * 0.28; g.add(leg); }
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * S, 0.3 * S, 0.5 * S, 20), std('#2f5a8a', { roughness: 0.5, metalness: 0.4 })); motor.rotation.x = Math.PI / 2; motor.position.copy(M(0, 0, -0.5)); g.add(motor);
  shadowAll(g); return { g, wheel };
}
export function fireAxe() {   // red head, yellow-wood handle; origin = the grip end, the handle along +y
  const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.026 * S, 0.9 * S, 8), std('#d8a860', { roughness: 0.6 })); h.position.y = 0.45 * S; g.add(h);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28 * S, 0.12 * S, 0.035 * S), std('#d22a20', { roughness: 0.4, metalness: 0.3 })); head.position.copy(M(0.08, 0.86, 0)); g.add(head);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.04 * S, 0.16 * S, 0.02 * S), std('#d8dde2', { metalness: 0.9, roughness: 0.2 })); edge.position.copy(M(0.23, 0.86, 0)); g.add(edge);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03 * S, 0.12 * S, 8), std('#d22a20', { roughness: 0.4 })); spike.rotation.z = Math.PI / 2; spike.position.copy(M(-0.11, 0.86, 0)); g.add(spike);
  shadowAll(g); return g;
}
export function stringLights(pts, nPer = 9, sag = 0.35) {   // bulbs on wires between consecutive points (metres); returns the group + the bulb material
  const g = new THREE.Group(), wire = std('#222222'), bulbM = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffcf80', emissiveIntensity: 2.2, roughness: 0.3 });
  const bulbs = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1];
    let prev = null;
    for (let k = 0; k <= nPer; k++) { const u = k / nPer, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); const pw = M(p.x, p.y, p.z);
      if (prev) { const len = prev.distanceTo(pw), c = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, len, 4), wire); c.position.copy(prev).add(pw).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), pw.clone().sub(prev).normalize()); g.add(c); }
      prev = pw;
      if (k > 0 && k < nPer) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.055 * S, 12, 8), bulbM); bl.position.copy(pw).add(v(0, -0.07 * S, 0)); g.add(bl); bulbs.push(bl); } } }
  return { g, bulbM, bulbs };
}
export function skyline(g, seed = 5) {   // the city behind (boxes with window textures), returns the window materials
  const mats = [];
  for (let i = 0; i < 30; i++) {
    const w = 6 + hash(i + seed) * 10, h = 10 + hash(i * 3 + seed) * 34, d = 6 + hash(i * 7 + seed) * 8, x = -70 + i * 5 + (hash(i * 11 + seed) - 0.5) * 4, z = -22 - hash(i * 5 + seed) * 30;
    const t = TEX.win(true).clone(); t.needsUpdate = true; t.repeat.set(Math.round(w / 3), Math.round(h / 6));
    const m = new THREE.MeshStandardMaterial({ color: ['#8a93a6', '#a49a8c', '#7f8aa0', '#b0a090'][i % 4], map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0, roughness: 0.8 });
    mats.push(m); const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), m); b.position.copy(M(x, h / 2 - 3.5, z)); b.receiveShadow = true; g.add(b);
  }
  return mats;
}
