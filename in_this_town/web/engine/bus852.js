// Episode 852 (INV-052 "The 7:00 AM School Bus", video-farm stories/oddtilt-originals/INV-052_school_bus.md): props and effects,
// built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   busFront()        the close-up cab of Bus Twelve: yellow nose panels round a wet windscreen, two wipers, the wheel, a dark cab
//   numberBoard(txt)  a black route board with amber digits ("12")
//   stopBoard()       the shelter's departure board: 7:00 AM, 29 °F, BUS 12 DUE (emissive)
//   backpack(col)     a school backpack (body, front pocket, straps, top grab loop)
//   mattress()        a twin mattress with a quilted cover, a sheet, a pillow and a blanket roll; .burn(k) chars it
//   blower()          a backpack leaf blower (engine, tank, pull handle, tube and nozzle); .nozzle (an Object3D at the tip)
//   ramp()            a plywood backyard ramp on a 2x4 frame and cinder blocks (deck from z 0 to 3.2 m, lip 1.25 m up)
//   desk(), chair()   a classroom desk and its chair
//   garbage pieces    bag(), bottle(), can(), peel(), paper(): small props for the bins' contents
//   fireSprites / smokeSprites / flameCones: pure-in-t effect pools (lists of { t0, pos, vel, dur, size, ... })
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const YEL = '#f6b80e';

// ---------------------------------------------------------------- the bus's route number
export function numberBoard(txt = '12', w = 0.5, h = 0.3) {
  const tx = canvasTex(256, 160, (c, W, H) => { c.fillStyle = '#121214'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffb21a'; c.font = FONT(900, 130); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H / 2 + 6); });
  return wrap((m) => { box(w + 0.04, h + 0.04, 0.03, std('#222', { roughness: 0.5 }), 0, 0, 0, m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.9, roughness: 0.4 })); p.position.z = 0.017; m.add(p); });
}

// ---------------------------------------------------------------- the departure board in the shelter
export function stopBoard() {
  const tx = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#0b0f16'; c.fillRect(0, 0, W, H); c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = '#ff9a1a'; c.font = FONT(900, 96); c.fillText('7:00 AM', 24, 70); c.fillStyle = '#6fd2ff'; c.font = FONT(900, 72); c.fillText('29°F', 340, 74);
    c.fillStyle = '#ffd23a'; c.font = FONT(900, 60); c.fillText('BUS 12  DUE', 24, 180); c.fillStyle = '#3cff7a'; c.fillText('●', 430, 182); });
  return wrap((m) => { box(0.92, 0.5, 0.06, std('#30343a', { roughness: 0.5, metalness: 0.4 }), 0, 0, 0, m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 1.2, roughness: 0.3 })); p.position.z = 0.031; m.add(p); });
}

// ---------------------------------------------------------------- the cab close-up: Bus Twelve's nose round a wet windscreen
// Origin at the windscreen's bottom centre, the bus faces +z (the glass faces the camera at +z). .wipe(t, on) sweeps the wipers;
// .seat: where the driver's hips go (behind the glass, left of centre as you look at it).
function rainGlassTex() {
  return canvasTex(512, 512, (c, W, H) => { c.clearRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = hash(i + 9) * H, r = 2 + 6 * hash(i + 3);
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.6, 'rgba(200,225,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(220,235,255,0.35)'; for (let i = 0; i < 40; i++) { const x = hash(i + 50) * W, y = hash(i + 60) * H * 0.7; c.lineWidth = 1.5 + 2 * hash(i + 70); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * (hash(i + 80) - 0.5), y + 40 + 90 * hash(i + 90)); c.stroke(); } });
}
export function busFront() {
  const g = wrap((m, outer) => {
    const yel = std(YEL, { roughness: 0.35, metalness: 0.15 }), blk = std('#151515', { roughness: 0.6 }), chrome = std('#dfe3e8', { roughness: 0.2, metalness: 0.95 });
    const W = 2.4, GH = 0.95, GW = 2.05;
    // body round the glass: the cowl under it, the pillars, the roof cap with its warning lights
    box(W, 0.9, 0.5, yel, 0, -0.45, -0.1, m);
    box(W + 0.02, 0.06, 0.52, blk, 0, -0.05, -0.1, m);
    for (const s of [-1, 1]) box((W - GW) / 2, GH + 0.1, 0.42, yel, s * (W / 2 - (W - GW) / 4), GH / 2, -0.12, m);
    box(W, 0.32, 0.5, yel, 0, GH + 0.16, -0.14, m);
    for (const x of [-0.85, -0.6, 0.6, 0.85]) { const l = cyl(0.07, 0.07, 0.06, std(Math.abs(x) > 0.7 ? '#ff2a1a' : '#ffae1a', { emissive: Math.abs(x) > 0.7 ? '#ff2a1a' : '#ffae1a', emissiveIntensity: 0.5 }), x, GH + 0.2, 0.12, m); l.rotation.x = Math.PI / 2; }
    // SCHOOL BUS lettering on the cap
    const tx = canvasTex(512, 96, (c, Wc, Hc) => { c.fillStyle = YEL; c.fillRect(0, 0, Wc, Hc); c.fillStyle = '#111'; c.font = FONT(900, 70); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', Wc / 2, Hc / 2 + 4); });
    const lt = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4 })); lt.position.set(0, GH + 0.17, 0.115); m.add(lt);
    // rubber frame + the centre post, the glass (wet), the dark cab behind
    for (const [w, h, x, y] of [[GW + 0.06, 0.05, 0, 0], [GW + 0.06, 0.05, 0, GH], [0.05, GH, -GW / 2, GH / 2], [0.05, GH, GW / 2, GH / 2], [0.05, GH, 0, GH / 2]]) box(w, h, 0.06, blk, x, y, 0.06, m);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, depthWrite: false }));
    gl.position.set(0, GH / 2, 0.05); m.add(gl);
    const drops = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshBasicMaterial({ map: rainGlassTex(), transparent: true, depthWrite: false, opacity: 0.8 }));
    drops.position.set(0, GH / 2, 0.055); m.add(drops); outer.userData.drops = drops;
    const cab = std('#1c2330', { roughness: 0.9 }); box(W, 1.6, 0.05, cab, 0, 0.5, -1.6, m); box(W, 0.05, 1.7, cab, 0, 1.25, -0.8, m); for (const s of [-1, 1]) box(0.05, 1.5, 1.7, cab, s * W / 2, 0.45, -0.8, m);
    box(W - 0.1, 0.25, 0.35, std('#24272d', { roughness: 0.6 }), 0, -0.05, -0.25, m);   // the dash
    // the steering wheel (big, flat-ish, as in a bus) in front of the driver (left as seen from the front: +x here is the camera's left?)
    const wh = new THREE.Group(); wh.position.set(0.48, 0.22, -0.45); wh.rotation.x = -0.9; m.add(wh);
    mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 32), std('#111', { roughness: 0.5 }), 0, 0, 0, wh); box(0.42, 0.03, 0.03, std('#111'), 0, 0, 0, wh);
    outer.userData.wheel = wh;
    // the wipers: pivots on the cowl, arms that sweep
    outer.userData.wipers = [-0.55, 0.45].map((x) => { const p = new THREE.Group(); p.position.set(x, 0.02, 0.09); m.add(p); box(0.025, 0.82, 0.02, blk, 0, 0.41, 0, p); box(0.04, 0.78, 0.035, blk, 0.02, 0.43, 0.01, p); return p; });
    // mirrors on arms either side, headlamps low
    for (const s of [-1, 1]) { box(0.6, 0.04, 0.04, chrome, s * 1.45, 0.75, 0.0, m); rbox(0.2, 0.36, 0.06, 0.03, blk, s * 1.75, 0.75, 0.05, m); }
    outer.userData.seat = v3(0.48, -0.55, -0.85);
  });
  g.wipe = (t, on = 1) => { const a = on ? Math.sin(t * 4.2) : -1; g.userData.wipers.forEach((p, i) => { p.rotation.z = (0.15 + 0.9 * (a * 0.5 + 0.5)) * (i ? 1 : 1) - 1.2 + i * 0.05; }); };
  return g;
}

// ---------------------------------------------------------------- backpack
export function backpack(col = '#e8332a') {
  const g = wrap((m, outer) => { const c = std(col, { roughness: 0.8 }), d = std('#1b1d22', { roughness: 0.8 });
    rbox(0.32, 0.42, 0.16, 0.06, c, 0, 0.21, 0, m); rbox(0.24, 0.17, 0.07, 0.03, c, 0, 0.12, 0.09, m);
    box(0.24, 0.012, 0.075, d, 0, 0.2, 0.09, m); box(0.30, 0.012, 0.15, d, 0, 0.34, 0.012, m);
    const loop = mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 16, Math.PI), d, 0, 0.42, -0.02, m); loop.rotation.y = Math.PI / 2; outer.userData.loop = loop;
    for (const x of [-0.08, 0.08]) box(0.035, 0.38, 0.012, d, x, 0.22, -0.085, m); });
  return g;
}

// ---------------------------------------------------------------- the mattress rig
function quiltTex() {
  return canvasTex(512, 1024, (c, W, H) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(140,150,175,0.55)'; c.lineWidth = 3; const s = 64;
    for (let k = -H; k < W + H; k += s) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke(); c.beginPath(); c.moveTo(k, 0); c.lineTo(k - H, H); c.stroke(); }
    c.fillStyle = 'rgba(120,130,160,0.5)'; for (let y = s / 2; y < H; y += s) for (let x = (y / s) % 2 ? 0 : s / 2; x < W; x += s) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    c.fillStyle = '#3b6fd8'; c.fillRect(0, 0, W, 18); c.fillRect(0, H - 18, W, 18); });
}
// a twin mattress, 0.99 x 1.9 x 0.22 m, lying with its length along z (head at -z), origin at the bottom centre
export const MAT = { W: 0.99, L: 1.9, H: 0.22 };
export function mattress() {
  const g = wrap((m, outer) => {
    const q = quiltTex(), mm = std('#ffffff', { map: q, roughness: 0.85 }), side = std('#e9e6df', { roughness: 0.85 });
    const body = rbox(MAT.W, MAT.H, MAT.L, 0.05, [side, side, mm, side, side, side], 0, MAT.H / 2, 0, m); outer.userData.body = body;
    box(MAT.W + 0.004, 0.025, MAT.L + 0.004, std('#2f5fc8', { roughness: 0.7 }), 0, MAT.H - 0.03, 0, m);   // the piping band
    // a sheet over the head end, the pillow, a blanket rolled at the foot
    box(MAT.W + 0.01, 0.01, 0.9, std('#8fd3ff', { roughness: 0.9 }), 0, MAT.H + 0.004, -0.45, m);
    rbox(0.62, 0.11, 0.34, 0.05, std('#ffffff', { roughness: 0.9 }), 0, MAT.H + 0.06, -0.72, m);
    const roll = cyl(0.09, 0.09, MAT.W - 0.06, std('#ff5aa8', { roughness: 0.95 }), 0, MAT.H + 0.09, 0.78, m); roll.rotation.z = Math.PI / 2;
    // the char: a dark multiply layer over the top that grows with burn
    const char = new THREE.Mesh(new THREE.PlaneGeometry(MAT.W * 0.98, MAT.L * 0.98), new THREE.MeshStandardMaterial({ color: '#1a120c', roughness: 1, transparent: true, opacity: 0 }));
    char.rotation.x = -Math.PI / 2; char.position.y = MAT.H + 0.012; m.add(char); outer.userData.char = char;
  });
  g.burn = (k) => { g.userData.char.material.opacity = clamp(k) * 0.85; };
  return g;
}
// a backpack leaf blower lying on its back: the tube points along +z (out of the nozzle), origin at the engine's base
export function blower(col = '#ff6a10') {
  const g = wrap((m, outer) => { const c = std(col, { roughness: 0.45 }), d = std('#1d1f23', { roughness: 0.6 }), gr = std('#8a9096', { roughness: 0.5, metalness: 0.6 });
    rbox(0.3, 0.26, 0.26, 0.05, c, 0, 0.13, 0, m);              // the engine cover
    cyl(0.12, 0.12, 0.05, gr, -0.17, 0.14, 0, m).rotation.z = Math.PI / 2;   // the fan housing
    rbox(0.2, 0.12, 0.18, 0.04, std('#f4f4f0', { roughness: 0.5, transparent: true, opacity: 0.92 }), 0.06, 0.06, -0.17, m);   // the tank
    const h = mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16, Math.PI), d, 0.12, 0.27, 0, m); h.rotation.y = Math.PI / 2;   // pull handle
    const tube = cyl(0.055, 0.045, 0.55, d, 0, 0.13, 0.4, m); tube.rotation.x = Math.PI / 2;
    const nz = cyl(0.045, 0.035, 0.14, c, 0, 0.13, 0.72, m); nz.rotation.x = Math.PI / 2;
    const tip = new THREE.Object3D(); tip.position.set(0, 0.13, 0.8); m.add(tip); outer.userData.nozzle = tip;
    box(0.31, 0.02, 0.05, std('#ffd400'), 0, 0.2, 0.08, m);    // a brand stripe
  });
  g.nozzle = g.userData.nozzle;
  return g;
}
// a black ratchet strap round the mattress at z (local metres), across its width
export function strap(w = MAT.W + 0.02, h = MAT.H + 0.33) {
  return wrap((m) => { const s = std('#141414', { roughness: 0.7 }); box(w, 0.012, 0.05, s, 0, h, 0, m); for (const x of [-1, 1]) box(0.012, h, 0.05, s, x * w / 2, h / 2, 0, m); box(0.06, 0.03, 0.07, std('#c0c4c8', { metalness: 0.9, roughness: 0.3 }), 0.25, h + 0.01, 0, m); });
}
// the plywood ramp: deck from z = 0 (ground) to z = len (lip), rising to `lip`; width 1.4
export function ramp(len = 3.2, lip = 1.25, w = 1.4) {
  return wrap((m) => {
    const ply = canvasTex(256, 512, (c, W, H) => { c.fillStyle = '#d9b27a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(150,100,50,${0.12 + 0.2 * hash(i)})`; c.lineWidth = 1 + 3 * hash(i + 1); c.beginPath(); const x = hash(i + 2) * W; c.moveTo(x, 0); c.bezierCurveTo(x + 20 * (hash(i + 3) - 0.5), H * 0.3, x - 20 * (hash(i + 4) - 0.5), H * 0.6, x, H); c.stroke(); }
      c.fillStyle = 'rgba(60,40,20,0.35)'; for (let y = 40; y < H; y += 110) for (const x of [16, W - 16]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } c.fillStyle = '#e8402a'; c.font = FONT(900, 46); c.save(); c.translate(W / 2, H * 0.55); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('NO BUS', 0, 16); c.restore(); });
    const a = Math.atan2(lip, len), L = Math.hypot(len, lip);
    const deck = mesh(new THREE.BoxGeometry(w, 0.03, L), std('#ffffff', { map: ply, roughness: 0.8 }), 0, lip / 2, len / 2, m); deck.rotation.x = -a;
    const wood = std('#b88a52', { roughness: 0.85 });
    for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) { const r = mesh(new THREE.BoxGeometry(0.05, 0.09, L), wood, x, lip / 2 - 0.06, len / 2, m); r.rotation.x = -a; }
    for (const [z, h] of [[len * 0.33, lip * 0.33], [len * 0.66, lip * 0.66], [len - 0.05, lip]]) for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) box(0.09, h - 0.05, 0.05, wood, x, (h - 0.05) / 2, z, m);
    const cb = std('#9a9ca0', { roughness: 0.95 }); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) box(0.2, 0.19, 0.4, cb, x, 0.095, len - 0.1, m);
  });
}

// ---------------------------------------------------------------- classroom furniture
export function desk(H = 0.735) {   // H: the top's height (raised for the blocky cast so seated thighs clear the apron)
  return wrap((m) => { const top = std('#d6b07a', { roughness: 0.55 }), leg = std('#7e8893', { metalness: 0.7, roughness: 0.35 });
    box(0.7, 0.03, 0.5, top, 0, H - 0.015, 0, m); box(0.62, 0.06, 0.42, std('#5d6670', { metalness: 0.4, roughness: 0.5 }), 0, H - 0.06, 0, m);
    for (const x of [-0.31, 0.31]) for (const z of [-0.21, 0.21]) cyl(0.015, 0.015, H - 0.03, leg, x, (H - 0.03) / 2, z, m, 10); });
}
export function chair() {
  return wrap((m) => { const sh = std('#2f7be0', { roughness: 0.5 }), leg = std('#7e8893', { metalness: 0.7, roughness: 0.35 });
    box(0.42, 0.03, 0.4, sh, 0, 0.44, 0, m); box(0.42, 0.3, 0.03, sh, 0, 0.66, 0.2, m);
    for (const x of [-0.19, 0.19]) for (const z of [-0.17, 0.17]) cyl(0.013, 0.013, 0.44, leg, x, 0.22, z, m, 10); box(0.02, 0.3, 0.02, leg, -0.19, 0.6, 0.19, m); box(0.02, 0.3, 0.02, leg, 0.19, 0.6, 0.19, m); });
}
export function chalkboard(w = 3.2, h = 1.2) {
  const tx = canvasTex(1024, 384, (c, W, H) => { c.fillStyle = '#23523a'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 30; i++) { c.lineWidth = 20; c.beginPath(); c.moveTo(hash(i) * W, hash(i + 1) * H); c.lineTo(hash(i + 2) * W, hash(i + 3) * H); c.stroke(); }
    c.fillStyle = '#f4f4ee'; c.font = FONT(900, 64); c.fillText('HOMEROOM 7:59', 40, 90); c.font = FONT(700, 44); c.fillText('Today: Physics - momentum', 40, 180); c.fillText('p = m × v', 40, 250); c.fillStyle = '#ffd34a'; c.fillText('NO LATE PASSES', 560, 330); });
  return wrap((m) => { box(w + 0.1, h + 0.1, 0.04, std('#8a6a44', { roughness: 0.7 }), 0, 0, 0, m); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: tx, roughness: 0.9 })); p.position.z = 0.022; m.add(p); });
}

// ---------------------------------------------------------------- garbage
export function bag(col = '#16181c') { return wrap((m) => { const s = std(col, { roughness: 0.35, metalness: 0.1 }); const b = mesh(new THREE.SphereGeometry(0.2, 14, 10), s, 0, 0.17, 0, m); b.scale.set(1, 0.85, 0.9); const k = mesh(new THREE.ConeGeometry(0.05, 0.1, 8), s, 0, 0.36, 0, m); k.rotation.z = 0.3; }); }
export function peel() { return wrap((m) => { const s = std('#ffd83a', { roughness: 0.6 }); for (let i = 0; i < 3; i++) { const p = mesh(new THREE.CapsuleGeometry(0.022, 0.09, 4, 8), s, Math.sin(i * 2.1) * 0.035, 0.03, Math.cos(i * 2.1) * 0.035, m); p.rotation.set(Math.cos(i * 2.1) * 1.1, 0, -Math.sin(i * 2.1) * 1.1); } mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.05, 8), std('#6a4a1a'), 0, 0.06, 0, m); }); }
export const TRASH_COLS = ['#f4f2ea', '#e33', '#2f7be0', '#f4f2ea', '#35c06a', '#ffd23a', '#d8d2c4', '#1b1d22'];

// ---------------------------------------------------------------- fire and smoke sprites (pure in t)
const softTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const puffTex = canvasTex(128, 128, (c) => { for (let i = 0; i < 9; i++) { const x = 64 + 28 * Math.cos(i * 0.7) * hash(i), y = 64 + 28 * Math.sin(i * 1.3) * hash(i + 3), r = 26 + 18 * hash(i + 5); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } });
// fire: additive sprites coloured by age (white-yellow core -> orange -> deep red), list items { t0, pos, vel, dur, size, grow, rise }
const FIRE = [[0, new THREE.Color(3.2, 2.9, 2.2)], [0.18, new THREE.Color(3.0, 1.7, 0.35)], [0.5, new THREE.Color(2.2, 0.62, 0.08)], [1, new THREE.Color(0.5, 0.06, 0.02)]];
function fireCol(u, out) { for (let i = 0; i < FIRE.length - 1; i++) if (u <= FIRE[i + 1][0]) return out.copy(FIRE[i][1]).lerp(FIRE[i + 1][1], (u - FIRE[i][0]) / (FIRE[i + 1][0] - FIRE[i][0])); return out.copy(FIRE[FIRE.length - 1][1]); }
export function fireSprites(scene, n = 400) {
  const sp = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 8; scene.add(s); sp.push(s); }
  const C = new THREE.Color();
  return { set(t, list) { let k = 0; for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const s = sp[k++], u = a / d.dur;
      s.visible = true; s.position.copy(d.pos).addScaledVector(d.vel, a); s.position.y += (d.rise ?? 0) * a * a; s.scale.setScalar(d.size * (1 + (d.grow ?? 1) * u)); s.material.rotation = d.rot ?? 0;
      fireCol(u, C); s.material.color.copy(C).multiplyScalar(d.gain ?? 1); s.material.opacity = (d.alpha ?? 0.9) * (1 - u * u); }
    for (; k < n; k++) sp[k].visible = false; } };
}
// smoke: normal-blended puffs, dark grey, rising and spreading
export function smokeSprites(scene, n = 200) {
  const sp = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.renderOrder = 7; scene.add(s); sp.push(s); }
  return { set(t, list) { let k = 0; for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const s = sp[k++], u = a / d.dur;
      s.visible = true; s.position.copy(d.pos).addScaledVector(d.vel, a); s.position.y += (d.rise ?? 0) * a * a; s.scale.setScalar(d.size * (1 + (d.grow ?? 1.5) * u)); s.material.rotation = d.rot ?? 0;
      s.material.color.set(d.color || '#3a3a3e'); s.material.opacity = (d.alpha ?? 0.7) * Math.min(1, u * 6) * (1 - u); }
    for (; k < n; k++) sp[k].visible = false; } };
}
// exhaust flames out of a nozzle: three nested additive cones, flickering (pure in t); set(t, k, pos, dir)
export function flameCone(len = 0.9, r = 0.16) {
  const f = new THREE.Group();
  for (const [rr, l, c, o] of [[1, 1, '#ff5a10', 0.55], [0.66, 0.72, '#ffb347', 0.8], [0.36, 0.48, '#fff4c8', 0.95]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r * rr * S, len * l * S, 16, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.position.y = len * l * S / 2; m.rotation.x = Math.PI; m.userData.noAO = true; f.add(m); }
  const up = v3(0, 1, 0);
  f.set = (t, k, pos, dir, seed = 0) => { f.visible = k > 0.01; if (!f.visible) return; f.position.copy(pos); f.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    const fl = 0.8 + 0.22 * Math.sin(t * 47 + seed * 2) + 0.14 * Math.sin(t * 83 + seed); f.scale.set(k * (0.9 + 0.12 * Math.sin(t * 61 + seed)), k * fl, k * (0.9 + 0.12 * Math.sin(t * 61 + seed))); };
  return f;
}
export { hash, lerp };
