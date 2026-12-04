// Episode 849 (INV-049 "The Middle School Locker", video-farm stories/oddtilt-originals/INV-049_middle_school_locker.md):
// the props, built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
// The hero locker 214 (shell, hinged door with vents, number plate, a combination dial that turns, a handle, a latch bolt),
// the car battery, a jumper cable (two clamps on a sagging tube), the airbag module (FRONT TOWARD ENEMY), the key fob with
// its LED, a mop, a hanging hall sign, the cinderblock wall (instanced blocks; a patch that bursts), green stink fumes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const CHROME = () => std('#c8ccd2', { roughness: 0.22, metalness: 0.95 });

// ---------------------------------------------------------------- the hero locker (front face at local x 0, opens toward +x)
// door hinge at local z +HW/2; set door(k) 0 shut .. 1 open (swing toward +z); dial(n) sets the number under the pointer
// (0..40 a turn); shake(dx) jiggles the door; .doorGroup is the pivot (for props stuck on the door); local points: dialAt(),
// handleAt(), hingeAt(), numAt().
export function heroLocker({ HW = 0.42, HH = 1.8, depth = 0.45, num = '214', colour = '#2d5ca6' } = {}) {
  const g = new THREE.Group(), steel = std(colour, { roughness: 0.42, metalness: 0.35 }), inside = std('#28466e', { roughness: 0.6, metalness: 0.2 });
  const pane = (w, h, d, x, y, z, m = steel) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w * S, h * S, d * S, 2, 0.004 * S), m); b.position.set(x * S, y * S, z * S); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  pane(0.02, HH, depth, -depth / 2, HH / 2, -HW / 2 + 0.01); pane(0.02, HH, depth, -depth / 2, HH / 2, HW / 2 - 0.01);
  pane(depth, 0.02, HW, -depth / 2, HH - 0.01, 0); pane(depth, 0.06, HW, -depth / 2, 0.03, 0); pane(0.02, HH, HW, -depth + 0.01, HH / 2, 0, inside);
  pane(depth - 0.03, 0.02, HW - 0.04, -depth / 2, 1.1, 0, inside); pane(depth - 0.03, 0.02, HW - 0.04, -depth / 2, 1.55, 0, inside);
  // the glow inside (the charge before the blast): an emissive back panel
  const glowM = new THREE.MeshBasicMaterial({ color: '#000000' }); const gl = new THREE.Mesh(new THREE.PlaneGeometry((HW - 0.05) * S, (HH - 0.1) * S), glowM); gl.rotation.y = Math.PI / 2; gl.position.set((-depth + 0.03) * S, HH / 2 * S, 0); g.add(gl);
  const dt = canvasTex(256, 1024, (c, w, h) => { c.fillStyle = colour; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
    for (const y0 of [70, 860]) for (let i = 0; i < 6; i++) { c.fillStyle = '#10213a'; c.fillRect(60, y0 + i * 18, w - 120, 9); }
    c.fillStyle = '#d9dce2'; c.fillRect(70, 200, 116, 56); c.fillStyle = '#1a1a1a'; c.font = '800 44px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, 128, 230);
    c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 400; i++) c.fillRect(hash(i) * w, hash(i + 9) * h, 3, 3);
    c.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 30; i++) c.fillRect(hash(i + 50) * w, 300 + hash(i + 70) * 500, 20 + 40 * hash(i + 3), 2); });
  const piv = new THREE.Group(); piv.position.set(0, 0, HW / 2 * S); g.add(piv);
  const dm = std('#ffffff', { map: dt, roughness: 0.42, metalness: 0.35 });
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.02 * S, (HH - 0.04) * S, (HW - 0.01) * S, 2, 0.004 * S), [dm, inside, steel, steel, steel, steel]);
  door.position.set(0.01 * S, HH / 2 * S, -HW / 2 * S); door.castShadow = door.receiveShadow = true; piv.add(door);
  // the vents' glow (stink green, then the charge orange): planes over the vent slots
  const vm = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const y of [HH - 0.17, 0.2]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(0.26 * S, 0.1 * S), vm); v.rotation.y = Math.PI / 2; v.position.set(0.0215 * S, y * S, -HW / 2 * S); piv.add(v); }
  // the handle (latch side) and the dial
  const hd = mesh(new THREE.BoxGeometry(0.03 * S, 0.14 * S, 0.028 * S), CHROME(), 0.035 * S, 1.0 * S, -(HW - 0.05) * S, piv);
  const dialT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#141416'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#cfd3d8'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, 7); c.stroke();
    c.fillStyle = '#f2f2f2'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + i / 40 * Math.PI * 2, r1 = w / 2 - 10, r2 = r1 - (i % 5 ? 10 : 20); c.lineWidth = i % 5 ? 2 : 4; c.strokeStyle = '#f2f2f2'; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); c.lineTo(w / 2 + Math.cos(a) * r2, h / 2 + Math.sin(a) * r2); c.stroke();
      if (i % 5 === 0) { c.font = '800 24px Arial'; c.fillText(String(i), w / 2 + Math.cos(a) * (w / 2 - 46), h / 2 + Math.sin(a) * (w / 2 - 46)); } }
    c.fillStyle = '#2a2a2e'; c.beginPath(); c.arc(w / 2, h / 2, 34, 0, 7); c.fill(); });
  const dialY = 1.22, dialZ = -0.17, dialR = 0.055;
  const dialG = new THREE.Group(); dialG.position.set(0.03 * S, dialY * S, dialZ * S); piv.add(dialG);
  const rim = mesh(new THREE.CylinderGeometry(dialR * 1.12 * S, dialR * 1.18 * S, 0.012 * S, 40), CHROME()); rim.rotation.z = Math.PI / 2; rim.position.x = -0.004 * S; dialG.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(dialR * S, 48), std('#ffffff', { map: dialT, roughness: 0.4, metalness: 0.2 })); face.rotation.y = Math.PI / 2; face.position.x = 0.0035 * S;
  const spin = new THREE.Group(); spin.add(face); dialG.add(spin);
  const knob = mesh(new THREE.CylinderGeometry(0.018 * S, 0.02 * S, 0.02 * S, 24), std('#202024', { roughness: 0.35, metalness: 0.5 })); knob.rotation.z = Math.PI / 2; knob.position.x = 0.012 * S; spin.add(knob);
  const ptr = mesh(new THREE.ConeGeometry(0.008 * S, 0.016 * S, 3), std('#e03030', { roughness: 0.4 })); ptr.rotation.x = Math.PI; ptr.position.set(0.004 * S, (dialR * 1.28) * S, 0); dialG.add(ptr);
  // the latch bolt (sticks out of the door's latch edge; snaps back when the door bursts open)
  const bolt = mesh(new THREE.BoxGeometry(0.012 * S, 0.03 * S, 0.035 * S), CHROME(), 0.0 * S, 1.0 * S, (-HW + 0.002) * S, piv);
  g.add(piv);
  g.userData = { HW, HH, depth };
  g.doorGroup = piv; g.doorMesh = door;
  g.door = (k, swing = 1.9) => { piv.rotation.y = -swing * k; };
  g.dial = (n) => { spin.rotation.x = -n / 40 * Math.PI * 2; };
  g.shake = (d) => { door.position.x = (0.01 + d) * S; };
  g.vents = (col, k) => { vm.color.set(col).multiplyScalar(k); vm.opacity = k > 0 ? 1 : 0; };
  g.glow = (col, k) => { glowM.color.set(col).multiplyScalar(k); };
  g.boltOut = (k) => { bolt.position.z = (-HW + 0.002 - 0.02 * k) * S; };
  const W2 = (x, y, z) => { g.updateMatrixWorld(true); return piv.localToWorld(v3(x * S, y * S, z * S)); };
  g.dialAt = () => W2(0.04, dialY, dialZ); g.dialRimAt = (a) => W2(0.04, dialY + Math.cos(a) * dialR, dialZ + Math.sin(a) * dialR);
  g.handleAt = () => W2(0.06, 1.0, -(HW - 0.05)); g.numAt = () => W2(0.03, 1.8 - 230 / 1024 * 1.76 - 0.02, -0.21);
  g.ventAt = () => W2(0.03, HH - 0.17, -HW / 2); g.hingeAt = (y = 1.0) => { g.updateMatrixWorld(true); return g.localToWorld(v3(0.01 * S, y * S, (HW / 2 - 0.01) * S)); };
  g.centreAt = (y = 1.0) => { g.updateMatrixWorld(true); return g.localToWorld(v3(-depth / 2 * S, y * S, 0)); };
  g.W2 = W2;
  return g;
}

// ---------------------------------------------------------------- the car battery (0.26 x 0.2 x 0.17), origin on the floor
export function carBattery() {
  return wrap((m) => {
    rbox(0.26, 0.19, 0.17, 0.008, std('#1c1d20', { roughness: 0.55 }), 0, 0.095, 0, m);
    rbox(0.27, 0.02, 0.18, 0.006, std('#2a2b30', { roughness: 0.5 }), 0, 0.2, 0, m);
    const lt = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#1c1d20'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcc00'; c.fillRect(0, 0, w, 26); c.fillStyle = '#1c1d20'; c.font = FONT(900, 20); c.textAlign = 'center'; c.fillText('MAX POWER', w / 2, 20);
      c.fillStyle = '#fff'; c.font = FONT(900, 44); c.fillText('12V', w / 2, 78); c.font = FONT(700, 18); c.fillText('850 CCA', w / 2, 108); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), std('#ffffff', { map: lt, roughness: 0.6 })); lab.position.set(0, 0.1, 0.0855); m.add(lab);
    const tp = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.025, 16), std('#c8312a', { roughness: 0.4 }), 0.085, 0.222, 0.04, m); void tp;
    const tn = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.025, 16), std('#2a2a2e', { roughness: 0.4 }), -0.085, 0.222, 0.04, m); void tn;
  });
}
export const BAT_POS = v3(0.085, 0.235, 0.04), BAT_NEG = v3(-0.085, 0.235, 0.04);

// ---------------------------------------------------------------- a jumper cable: a tube from a to b (world) sagging; a clamp at b
// cable(colour) -> group; .set(a, b, sag m, clampYaw) rebuilds when the ends move (cached)
export function cable(colour = '#d82020') {
  const g = new THREE.Group(), mat = std(colour, { roughness: 0.45 }); const tube = new THREE.Mesh(new THREE.BufferGeometry(), mat); tube.castShadow = true; g.add(tube);
  const cl = wrap((m) => { rbox(0.07, 0.022, 0.03, 0.006, mat, -0.02, 0, 0, m); box(0.05, 0.006, 0.026, CHROME(), 0.035, 0.008, 0, m); box(0.05, 0.006, 0.026, CHROME(), 0.035, -0.008, 0, m); });
  g.add(cl); let key = '';
  g.set = (a, b, sag = 0.25, q = null) => { const k = a.toArray().concat(b.toArray()).map((x) => x.toFixed(3)).join() + sag; cl.position.copy(b); if (q) cl.quaternion.copy(q);
    if (k === key) return; key = k; const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - sag * S;
    const crv = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).setY(a.y - sag * S * 0.6), mid, b.clone().lerp(mid, 0.5).setY(b.y - sag * S * 0.6), b]);
    tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(crv, 60, 0.008 * S, 8); };
  return g;
}

// ---------------------------------------------------------------- the airbag module (a black puck, a yellow label), faces +x
export function airbagModule() {
  const lt = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#18181a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd21a'; c.fillRect(18, 60, w - 36, 136);
    c.fillStyle = '#111'; c.textAlign = 'center'; c.font = FONT(900, 30); c.fillText('SRS AIRBAG', w / 2, 98); c.font = FONT(900, 21); c.fillText('FRONT TOWARD', w / 2, 140); c.fillText('ENEMY', w / 2, 170); });
  const g = wrap((m) => { const b = rbox(0.06, 0.2, 0.2, 0.025, std('#1b1b1e', { roughness: 0.5 }), 0, 0, 0, m); void b;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), std('#ffffff', { map: lt, roughness: 0.5 })); f.rotation.y = Math.PI / 2; f.position.x = 0.031; m.add(f);
    // duct tape strips
    for (const y of [0.075, -0.075]) { const t = box(0.07, 0.035, 0.3, std('#9ea2a8', { roughness: 0.6 }), 0.0, y, 0, m); t.scale.x = 1.02; }
    const led = mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshBasicMaterial({ color: '#400808' }), 0.032, 0.085, 0.07, m); m.userData.led = led;
  });
  g.led = (k) => { g.traverse((o) => { if (o.userData.led) o.userData.led.material.color.set(k > 0.5 ? new THREE.Color('#ff2020').multiplyScalar(2.2) : '#400808'); }); };
  return g;
}

// ---------------------------------------------------------------- the key fob (0.07 long), origin at its middle, button up (+y)
export function keyFob() {
  const ledM = new THREE.MeshBasicMaterial({ color: '#300808' }), btnM = std('#c8312a', { roughness: 0.4 });
  const g = wrap((m) => { rbox(0.07, 0.016, 0.035, 0.008, std('#121214', { roughness: 0.35 }), 0, 0, 0, m);
    const b = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), btnM, -0.008, 0.009, 0, m); m.userData.btn = b;
    mesh(new THREE.SphereGeometry(0.003, 8, 6), ledM, 0.02, 0.009, 0, m);
    const ring = mesh(new THREE.TorusGeometry(0.008, 0.0022, 6, 16), CHROME(), 0.043, 0, 0, m); ring.rotation.x = Math.PI / 2;
    const ring2 = mesh(new THREE.TorusGeometry(0.014, 0.0018, 6, 20), CHROME(), 0.058, 0, 0, m); ring2.rotation.y = 0.6;
    rbox(0.05, 0.003, 0.016, 0.001, CHROME(), 0.085, 0, 0, m); });
  g.led = (k) => ledM.color.set(k > 0.5 ? new THREE.Color('#ff3030').multiplyScalar(2.5) : '#300808');
  g.press = (k) => { g.traverse((o) => { if (o.userData.btn) o.userData.btn.position.y = 0.009 - 0.003 * k; }); };
  return g;
}

// ---------------------------------------------------------------- a mop (handle along +y from the head at the origin)
export function mop() {
  return wrap((m) => { mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 10), std('#c9a26a', { roughness: 0.6 }), 0, 0.62, 0, m);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), std('#5a6a7a', { roughness: 0.5 }), 0, 0.03, 0, m);
    const yarn = std('#e8e2cc', { roughness: 0.95 }); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, r = 0.01 + 0.03 * hash(i); const s = mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.26, 5), yarn); s.position.set(Math.cos(a) * r, -0.1, Math.sin(a) * r); s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); m.add(s); } });
}
// the mop head alone (a wet wig), centred, strands hanging down
export function mopHead() {
  return wrap((m) => { const yarn = std('#d8d2bc', { roughness: 0.9 }); mesh(new THREE.SphereGeometry(0.07, 12, 8), yarn, 0, 0.02, 0, m);
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = 0.05 + 0.025 * hash(i + 3); const s = mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.18 + 0.08 * hash(i), 5), yarn); s.position.set(Math.cos(a) * r, -0.06, Math.sin(a) * r); s.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); m.add(s); } });
}

// ---------------------------------------------------------------- a hanging hall sign (both faces), origin at its top centre
export function hallSign(text = 'B HALL', w = 1.1, h = 0.32) {
  const t = canvasTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = '#16365e'; c.fillRect(0, 0, W, H); c.strokeStyle = '#f0f0f0'; c.lineWidth = 8; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = '#ffffff'; c.font = FONT(900, H * 0.55); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 4); });
  return wrap((m) => { const p = std('#ffffff', { map: t, roughness: 0.6 }); const b = box(w, h, 0.03, [std('#16365e'), std('#16365e'), std('#16365e'), std('#16365e'), p, p], 0, -0.3 - h / 2, 0, m); void b;
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 6), CHROME(), x, -0.15, 0, m); });
}

// ---------------------------------------------------------------- the cinderblock wall: blocks 0.4 x 0.2, 0.19 thick, along z
// at x = x0 (world, set by the caller through the group's position); blocks inside the patch [z0,z1] x [y0,y1] (metres, local)
// can be hidden (broken) and handed back as a list of { pos (world), size, color } for the debris.
export function cinderWall(zA, zB, H = 3.0, patch = null, colour = '#e6dfcf') {
  const bw = 0.4, bh = 0.2, th = 0.19; const list = [];
  for (let r = 0; r * bh < H - 1e-6; r++) { const off = r % 2 ? bw / 2 : 0; for (let z = zA - off; z < zB - 1e-6; z += bw) { const z0 = Math.max(zA, z), z1 = Math.min(zB, z + bw); if (z1 - z0 < 0.02) continue; list.push({ z: (z0 + z1) / 2, y: r * bh + bh / 2, w: z1 - z0 }); } }
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.04);
  const im = new THREE.InstancedMesh(geo, std('#ffffff', { roughness: 0.92 }), list.length); im.castShadow = im.receiveShadow = true;
  const M4 = new THREE.Matrix4(), C = new THREE.Color();
  list.forEach((b, i) => { M4.compose(v3(0, b.y * S, b.z * S), new THREE.Quaternion(), v3(th * S, (bh - 0.012) * S, (b.w - 0.012) * S)); im.setMatrixAt(i, M4); im.setColorAt(i, C.set(colour).multiplyScalar(0.94 + 0.08 * hash(i))); });
  // the mortar behind (a dark grey slab, a hair thinner)
  const mortar = new THREE.Mesh(new THREE.BoxGeometry((th - 0.02) * S, H * S, (zB - zA) * S), std('#8e8a82', { roughness: 1 })); mortar.position.set(0, H / 2 * S, (zA + zB) / 2 * S); mortar.receiveShadow = true;
  const g = new THREE.Group(); g.add(im, mortar);
  const inPatch = (b) => patch && b.z > patch[0] && b.z < patch[1] && b.y > patch[2] && b.y < patch[3];
  g.patchBlocks = () => list.map((b, i) => ({ ...b, i })).filter(inPatch);
  // a hole in the mortar where the patch is: a second mortar in pieces replaces the slab once broken
  const mParts = new THREE.Group(); g.add(mParts); mParts.visible = false;
  if (patch) { const [z0, z1, y0, y1] = patch; const mk = (za, zb, ya, yb) => { if (zb - za < 0.01 || yb - ya < 0.01) return; const p = new THREE.Mesh(new THREE.BoxGeometry((th - 0.02) * S, (yb - ya) * S, (zb - za) * S), mortar.material); p.position.set(0, (ya + yb) / 2 * S, (za + zb) / 2 * S); mParts.add(p); };
    mk(zA, z0, 0, H); mk(z1, zB, 0, H); mk(z0, z1, 0, y0); mk(z0, z1, y1, H); }
  g.broken = (on) => { mortar.visible = !on; mParts.visible = on; list.forEach((b, i) => { if (!inPatch(b)) return; M4.compose(v3(0, b.y * S, b.z * S), new THREE.Quaternion(), on ? v3(0.0001, 0.0001, 0.0001) : v3(th * S, (bh - 0.012) * S, (b.w - 0.012) * S)); im.setMatrixAt(i, M4); }); im.instanceMatrix.needsUpdate = true; };
  g.blockSize = [th, bh, bw]; g.colour = colour;
  return g;
}

// ---------------------------------------------------------------- a soft blob texture for fumes / steam (white, tinted by the sprite)
export const STINK = '#7fd24a';
export { hash, clamp };
