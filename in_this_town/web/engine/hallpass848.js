// ep848 (INV-048 "The High School Hall Pass"): the props built in code. Sizes in metres inside wrap() (scaled by S); every
// animated part is a pure function of its arguments. The nuclear-football case for the hall pass (a beacon and a keypad), the
// rusty 1998 hubcap pass, the laminator and the forged laminated pass, the varsity trophy case that shatters, the porcelain
// toilet (bowl, seat, lid, tank, a flush lever on a pivot, a bulge), the lawnmower motor and the cordless drill, the city water
// main (a wall pipe with a red handwheel and a stencil), the fire hose (a tube rebuilt from points), water drops and shards.
import * as THREE from 'three';
import { v3 } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const FONT = (w, px) => `${w} ${px}px "Arial Black", Arial, sans-serif`;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
const CHROME = std('#dfe4ea', { metalness: 1, roughness: 0.22 });
const PORC = new THREE.MeshPhysicalMaterial({ color: '#fbfbf8', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 });

// ---- the nuclear football: an open aluminium case, black foam, the hall pass, a keypad, a red beacon on the lid
export function nukeCase(passObj) {
  const g = wrap((m, outer) => {
    const al = std('#b9c0c8', { metalness: 0.9, roughness: 0.35 }), foam = std('#141416', { roughness: 0.95 });
    box(0.5, 0.1, 0.36, al, 0, 0.05, 0, m); box(0.47, 0.01, 0.33, foam, 0, 0.1, 0, m);
    const hinge = new THREE.Group(); hinge.position.set(0, 0.1, -0.18); m.add(hinge); hinge.rotation.x = -1.75;
    box(0.5, 0.05, 0.36, al, 0, 0.025, 0.18, hinge); box(0.47, 0.006, 0.33, foam, 0, -0.002, 0.18, hinge);
    // a red warning panel inside the lid
    const warn = canvasTex(512, 360, (c, w, h) => { c.fillStyle = '#1a1a1c'; c.fillRect(0, 0, w, h); for (let i = -10; i < 20; i++) { c.fillStyle = i % 2 ? '#f2c230' : '#111'; c.beginPath(); c.moveTo(i * 40, 0); c.lineTo(i * 40 + 40, 0); c.lineTo(i * 40 - 60, 40); c.lineTo(i * 40 - 100, 40); c.fill(); }
      c.fillStyle = '#ff3b30'; c.font = FONT(900, 62); c.textAlign = 'center'; c.fillText('AUTHORIZED', w / 2, 150); c.fillText('PERSONNEL', w / 2, 220); c.fillStyle = '#fff'; c.font = FONT(900, 44); c.fillText('ONLY', w / 2, 290); });
    const pl = mesh(new THREE.PlaneGeometry(0.44, 0.31), new THREE.MeshStandardMaterial({ map: warn, roughness: 0.6 }), 0, -0.006, 0.18, hinge); pl.rotation.x = Math.PI / 2; pl.castShadow = false;
    // keypad on the right of the foam
    const kp = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#26282c'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff8a'; c.fillRect(20, 16, w - 40, 54); c.fillStyle = '#103010'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('****', w / 2, 58);
      for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { c.fillStyle = r === 3 && q === 2 ? '#e3342f' : '#c9ccd2'; c.fillRect(28 + q * 72, 92 + r * 56, 56, 44); c.fillStyle = '#222'; c.font = FONT(900, 30); c.fillText(r === 3 ? ['*', '0', '#'][q] : String(r * 3 + q + 1), 56 + q * 72, 124 + r * 56); } });
    const k = mesh(new THREE.PlaneGeometry(0.11, 0.14), new THREE.MeshStandardMaterial({ map: kp, roughness: 0.5 }), 0.17, 0.106, 0.02, m); k.rotation.x = -Math.PI / 2; k.castShadow = false;
    // the red beacon on the lid's top edge
    const bAt = v3(0.18, 0.05, 0.36); const base = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.02, 20), std('#222'), bAt.x, bAt.y + 0.01, bAt.z, hinge); base.rotation.x = Math.PI / 2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff1a0a', emissiveIntensity: 0.6, transparent: true, opacity: 0.92, roughness: 0.2 }));
    dome.rotation.x = Math.PI / 2; dome.position.set(bAt.x, bAt.y + 0.02, bAt.z); hinge.add(dome);
    outer.userData.dome = dome; outer.userData.hinge = hinge;
  });
  if (passObj) { passObj.rotation.set(-Math.PI / 2, 0, Math.PI / 2); passObj.position.set(-0.03 * S, 0.108 * S, 0.01 * S); g.add(passObj); }
  g.beacon = (t, k = 1) => { const d = g.userData.dome; d.material.emissiveIntensity = 0.4 + 3.5 * k * (0.5 + 0.5 * Math.sin(t * 14)); };
  return g;
}

// ---- the rusty hubcap: a dished steel disc with spokes, rust, "HALL PASS '98" in marker
export function hubcap(r = 0.2) {
  const tex = canvasTex(512, 512, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, '#a9a8a2'); g.addColorStop(0.7, '#8d8a82'); g.addColorStop(1, '#6e6a62'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { c.save(); c.translate(w / 2, h / 2); c.rotate(i / 8 * Math.PI * 2); c.fillStyle = 'rgba(40,40,40,0.45)'; c.fillRect(-14, 70, 28, 170); c.restore(); }
    for (let i = 0; i < 260; i++) { const a = hash(i) * 6.283, rr = (0.15 + 0.85 * Math.sqrt(hash(i + 1))) * w / 2; c.fillStyle = `rgba(${150 + 60 * hash(i + 2)},${60 + 40 * hash(i + 3)},20,${0.25 + 0.5 * hash(i + 4)})`; c.beginPath(); c.arc(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, 3 + 18 * hash(i + 5), 0, 6.283); c.fill(); }
    c.strokeStyle = 'rgba(30,30,30,0.6)'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, 70, 0, 6.283); c.stroke();
    c.save(); c.translate(w / 2, h / 2); c.rotate(-0.12); c.fillStyle = '#101014'; c.font = '900 62px "Comic Sans MS", "Arial Black", sans-serif'; c.textAlign = 'center'; c.fillText('HALL', 0, -110); c.fillText('PASS', 0, 150); c.font = '900 84px "Comic Sans MS", "Arial Black", sans-serif'; c.fillText("'98", 0, 30); c.restore();
  });
  tex.anisotropy = 8;
  return wrap((m) => {
    const pts = [[0, 0.03], [0.05, 0.03], [0.07, 0.022], [r * 0.9, 0.008], [r, 0], [r * 0.98, -0.006], [r * 0.88, 0.002], [0.07, 0.014], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(pts, 48), std('#7d776c', { metalness: 0.7, roughness: 0.6 }), 0, 0, 0, m);
    const f = mesh(new THREE.CircleGeometry(r * 0.93, 48), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.55 }), 0, 0.0305, 0, m); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  });
}

// ---- the laminator and the forged pass
export function laminator() {
  return wrap((m) => {
    box(0.36, 0.08, 0.16, std('#2e3440', { roughness: 0.4 }), 0, 0.04, 0, m);
    box(0.3, 0.004, 0.02, std('#0b0c0e'), 0, 0.082, -0.04, m);
    box(0.3, 0.012, 0.03, std('#d9dde4', { roughness: 0.35 }), 0, 0.075, 0.075, m);
    const led = box(0.015, 0.008, 0.008, new THREE.MeshBasicMaterial({ color: '#3cff6a' }), 0.15, 0.06, 0.081, m); led.castShadow = false;
    const lab = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#2e3440'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8edf5'; c.font = FONT(900, 34); c.textAlign = 'center'; c.fillText('LAMI-PRO', w / 2, 44); });
    const p = mesh(new THREE.PlaneGeometry(0.16, 0.04), new THREE.MeshStandardMaterial({ map: lab }), -0.06, 0.04, 0.0801, m); p.castShadow = false;
  });
}
export function fakePass() {
  const tex = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#fffdf2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f5fbf'; c.fillRect(0, 0, w, 72);
    c.fillStyle = '#fff'; c.font = FONT(900, 52); c.textAlign = 'center'; c.fillText('HALL PASS', w / 2, 56);
    c.fillStyle = '#c4161c'; c.font = FONT(900, 46); c.fillText('100% OFFICIAL', w / 2, 140);
    c.fillStyle = '#222'; c.font = FONT(700, 30); c.fillText('UNLIMITED BATHROOM', w / 2, 192); c.fillText('signed: The Principal', w / 2, 238);
    c.strokeStyle = '#1f5fbf'; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 280); c.bezierCurveTo(200, 250, 260, 300, 360, 270); c.stroke();
    c.fillStyle = '#ffd33d'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, rr = i % 2 ? 22 : 46; c.lineTo(440 + Math.cos(a) * rr, 260 + Math.sin(a) * rr); } c.fill();
  });
  const g = wrap((m) => {
    const f = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.003), [std('#e8f2ff', { roughness: 0.1 }), std('#e8f2ff', { roughness: 0.1 }), std('#e8f2ff', { roughness: 0.1 }), std('#e8f2ff', { roughness: 0.1 }),
      new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.08, clearcoat: 1 })], 0, 0, 0, m);
    f.castShadow = true;
  });
  return g;
}

// ---- the varsity trophy case: a wooden frame, a plinth, a blue felt back, three glass shelves with trophies, the glass front,
// a VARSITY CHAMPIONS header; .smash(k) hides the glass and the shelves (the shards and flying trophies are the episode's)
export function trophyCase(trophyFn, plaqueFn, W0 = 1.8, H0 = 2.1, D0 = 0.48) {
  const shelfY = [0.75, 1.2, 1.65], items = [];
  const g = wrap((m, outer) => {
    const wood = std('#6b3d1f', { roughness: 0.45 }), felt = std('#1c3f8f', { roughness: 0.95 });
    box(W0, 0.28, D0, wood, 0, 0.14, 0, m); box(W0, 0.16, D0, wood, 0, H0 - 0.08, 0, m);
    for (const s of [-1, 1]) box(0.08, H0, D0, wood, s * (W0 / 2 - 0.04), H0 / 2, 0, m);
    box(W0 - 0.1, H0 - 0.44, 0.03, felt, 0, H0 / 2 + 0.06, -D0 / 2 + 0.03, m);
    const hdr = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#2a1608'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c34a'; c.font = FONT(900, 64); c.textAlign = 'center'; c.fillText('VARSITY CHAMPIONS', w / 2, 72); });
    const hp = mesh(new THREE.PlaneGeometry(W0 - 0.1, 0.12), new THREE.MeshStandardMaterial({ map: hdr, roughness: 0.5, metalness: 0.2 }), 0, H0 - 0.08, D0 / 2 + 0.002, m); hp.castShadow = false;
    const glassM = new THREE.MeshPhysicalMaterial({ color: '#dff2ff', roughness: 0.04, transparent: true, opacity: 0.18, metalness: 0, clearcoat: 1, depthWrite: false });
    const front = mesh(new THREE.PlaneGeometry(W0 - 0.16, H0 - 0.44), glassM, 0, 0.28 + (H0 - 0.44) / 2, D0 / 2 - 0.02, m); front.castShadow = false; front.renderOrder = 2;
    const glint = mesh(new THREE.PlaneGeometry(0.06, H0 - 0.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }), -0.4, 0.28 + (H0 - 0.44) / 2, D0 / 2 - 0.018, m); glint.rotation.z = 0.25; glint.castShadow = false;
    const shelves = shelfY.map((y) => { const s = mesh(new THREE.BoxGeometry(W0 - 0.16, 0.012, D0 - 0.08), new THREE.MeshPhysicalMaterial({ color: '#cfeeff', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), 0, y, 0.0, m); s.castShadow = false; return s; });
    outer.userData.breakable = [front, glint, ...shelves];
    // trophies: three a shelf (the middle shelf's centre is the TOY FAN TV gold record)
    let i = 0;
    for (const [si, y] of [0.28, ...shelfY].entries()) {
      if (si === 3) continue;
      for (const x of [-0.6, -0.2, 0.2, 0.6]) {
        if (si === 2 && Math.abs(x) < 0.3) continue;
        const tr = trophyFn(); const k = 0.8 + 0.6 * hash(i + 3); tr.scale.multiplyScalar(k / S); tr.position.set(x, y + (si ? 0.006 : 0), 0.02); tr.rotation.y = (hash(i) - 0.5) * 0.6; m.add(tr); items.push({ o: tr, p: v3(x, y, 0.02), k, shelf: si }); i++; }
    }
    if (plaqueFn) { const pq = plaqueFn(); pq.scale.multiplyScalar(0.85 / S); pq.position.set(0, shelfY[1] + 0.25, -D0 / 2 + 0.07); m.add(pq); outer.userData.plaque = pq; }
  });
  g.items = items; g.W0 = W0; g.H0 = H0; g.D0 = D0; g.shelfY = shelfY;
  g.smash = (k) => { for (const o of g.userData.breakable) o.visible = k <= 0; };
  return g;
}

// ---- the toilet: origin at the floor flange, the seat toward +z (the sitter faces +z), the tank behind (-z); lever on the tank's
// -x front corner on a pivot (.flush(k) presses it), .bulge(k) swells the bowl, .lid(k) opens the lid
export function toilet() {
  const g = wrap((m, outer) => {
    const bowl = new THREE.Group(); m.add(bowl);
    const pts = [[0.0, 0.0], [0.11, 0.0], [0.12, 0.05], [0.13, 0.2], [0.17, 0.32], [0.2, 0.39], [0.2, 0.4], [0.16, 0.4], [0.13, 0.33], [0.07, 0.22], [0.0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const lb = mesh(new THREE.LatheGeometry(pts, 40), PORC, 0, 0, 0, bowl); lb.scale.set(0.92, 1, 1.25); lb.position.z = 0.05;
    const water = mesh(new THREE.CircleGeometry(0.12, 32), new THREE.MeshStandardMaterial({ color: '#7fd0ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8 }), 0, 0.27, 0.05, bowl); water.rotation.x = -Math.PI / 2; water.scale.set(0.92, 1.25, 1); water.castShadow = false;
    const seatM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 0.6 });
    const seat = mesh(new THREE.TorusGeometry(0.15, 0.025, 10, 40), seatM, 0, 0.412, 0.06, m); seat.rotation.x = Math.PI / 2; seat.scale.set(1, 1.28, 0.6);
    const lidP = new THREE.Group(); lidP.position.set(0, 0.43, -0.13); m.add(lidP);
    const lid = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 40), seatM, 0, 0.0125, 0.19, lidP); lid.scale.set(1, 1, 1.25);
    const tank = mesh(new THREE.BoxGeometry(0.44, 0.38, 0.19), PORC, 0, 0.62, -0.2, m);
    mesh(new THREE.BoxGeometry(0.47, 0.04, 0.22), PORC, 0, 0.83, -0.2, m);
    box(0.16, 0.3, 0.14, PORC, 0, 0.4, -0.2, m);
    const lv = new THREE.Group(); lv.position.set(-0.17, 0.75, -0.1); m.add(lv);
    const lm = mesh(new THREE.BoxGeometry(0.1, 0.014, 0.018), CHROME, -0.05, 0, 0.012, lv); void lm;
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), CHROME, 0, 0, 0.005, lv).rotation.x = Math.PI / 2;
    outer.userData = { bowl, lidP, lv, tank, water };
  });
  g.flush = (k) => { g.userData.lv.rotation.z = 0.7 * k; };
  g.lid = (k) => { g.userData.lidP.rotation.x = -1.75 * k; };
  g.bulge = (k, t = 0) => { const s = 1 + 0.12 * k + 0.03 * k * Math.sin(t * 70); g.userData.bowl.scale.set(s, 1 + 0.06 * k, s); g.userData.tank.scale.set(1 + 0.08 * k, 1 + 0.05 * k * Math.sin(t * 55 + 1), 1 + 0.08 * k); g.userData.water.position.y = 0.27 + 0.1 * k; };
  g.leverAt = () => { g.updateMatrixWorld(true); return g.userData.lv.localToWorld(v3(-0.09, 0, 0.012)); };
  return g;
}
// a mounting plate on the chair (the toilet's flange sits on it); kept after the bowl is gone
export function flangePlate() { return wrap((m) => { box(0.36, 0.03, 0.42, std('#5b6068', { metalness: 0.8, roughness: 0.4 }), 0, 0.015, 0, m); for (const [x, z] of [[-0.14, -0.17], [0.14, -0.17], [-0.14, 0.17], [0.14, 0.17]]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), CHROME, x, 0.04, z, m); }); }

// ---- the lawnmower motor bolted under the chair: a red engine block, a pull handle on a cord, an exhaust pipe
export function motor() {
  return wrap((m, outer) => {
    box(0.22, 0.16, 0.2, std('#d7262b', { roughness: 0.4, metalness: 0.2 }), 0, 0.08, 0, m);
    box(0.24, 0.05, 0.22, std('#2a2a2c', { roughness: 0.6 }), 0, 0.185, 0, m);
    for (let i = 0; i < 6; i++) box(0.012, 0.11, 0.2, std('#9a1a1e'), -0.09 + i * 0.036, 0.08, 0, m);
    const ex = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), CHROME, 0.13, 0.08, -0.06, m); ex.rotation.z = Math.PI / 2;
    const pull = mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), std('#111'), -0.14, 0.19, 0.0, m); pull.rotation.y = Math.PI / 2;
    outer.userData.exhaust = v3(0.21, 0.08, -0.06);
  });
}
export function drill() {
  return wrap((m, outer) => {
    box(0.06, 0.2, 0.07, std('#f2b51c', { roughness: 0.4 }), 0, -0.07, 0, m);
    box(0.07, 0.06, 0.08, std('#1c1c1e', { roughness: 0.5 }), 0, -0.19, 0, m);
    box(0.07, 0.08, 0.2, std('#f2b51c', { roughness: 0.4 }), 0, 0.04, 0.06, m);
    const ch = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.05, 16), std('#2a2a2c', { metalness: 0.8 }), 0, 0.04, 0.185, m); ch.rotation.x = Math.PI / 2;
    const bit = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 8), CHROME, 0, 0.04, 0.25, m); bit.rotation.x = Math.PI / 2;
    outer.userData.tip = v3(0, 0.04, 0.29);
  });
}

// ---- the city water main: a fat pipe out of the wall, a gate valve with a red handwheel (.turn(a)), a stencil plate
export function waterMain() {
  return wrap((m, outer) => {
    const iron = std('#3d6fb0', { metalness: 0.6, roughness: 0.45 });
    const p = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 24), iron, 0, 0.5, 0.2, m); p.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 24), iron, 0, 0.5, 0.02, m).rotation.x = Math.PI / 2;
    box(0.2, 0.26, 0.2, iron, 0, 0.5, 0.3, m);
    const st = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), CHROME, 0, 0.72, 0.3, m); void st;
    const wh = new THREE.Group(); wh.position.set(0, 0.82, 0.3); m.add(wh);
    const red = std('#e0262b', { roughness: 0.35, metalness: 0.3 });
    const rim = mesh(new THREE.TorusGeometry(0.13, 0.015, 8, 30), red, 0, 0, 0, wh); rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const s = mesh(new THREE.BoxGeometry(0.26, 0.012, 0.02), red, 0, 0, 0, wh); s.rotation.y = i * Math.PI / 4; }
    const out = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 20), iron, 0, 0.5, 0.48, m); out.rotation.x = Math.PI / 2;
    const tx = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#f5d128'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = FONT(900, 56); c.textAlign = 'center'; c.fillText('CITY WATER MAIN', w / 2, 70); c.font = FONT(900, 40); c.fillText('DO NOT OPEN', w / 2, 128); });
    const sg = mesh(new THREE.PlaneGeometry(0.6, 0.19), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), 0, 1.15, 0.006, m); sg.castShadow = false;
    outer.userData.wheel = wh; outer.userData.out = v3(0, 0.5, 0.56);
  });
}

// ---- a fire hose between points (world units): call .path(points, r) each frame
export function hose(colour = '#c9302c') {
  const mat = std(colour, { roughness: 0.55 });
  const o = new THREE.Mesh(new THREE.BufferGeometry(), mat); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
  let key = '';
  o.path = (pts, r = 0.035 * S) => { const k = pts.map((p) => p.toArray().map((x) => x.toFixed(3)).join()).join('|') + r; if (k === key) return; key = k;
    o.geometry.dispose(); o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(24, pts.length * 8), r, 10, false); };
  return o;
}

// ---- the AC cassette in the ceiling: a white box with a louvred grille below (origin at its top centre)
export function acGrille(w = 0.9, d = 0.9) {
  return wrap((m) => {
    box(w, 0.3, d, std('#e9ebee', { roughness: 0.5 }), 0, -0.15, 0, m);
    box(w * 0.92, 0.02, d * 0.92, std('#dadde2', { roughness: 0.6 }), 0, -0.305, 0, m);
    for (let i = 0; i < 7; i++) box(w * 0.82, 0.01, 0.03, std('#9aa0a8'), 0, -0.318, -d * 0.36 + i * d * 0.12, m);
    for (const s of [-1, 1]) box(w * 0.72, 0.012, 0.06, std('#c8ccd2'), 0, -0.316, s * d * 0.43, m);
  });
}
// ---- an office chair with no back: a five-star base on casters, the gas lift, a seat pan (origin on the floor; top at .seatY m)
export function chairBase(seatY = 0.5) {
  const g = wrap((m) => {
    const blk = std('#1d1f23', { roughness: 0.45, metalness: 0.4 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, arm = new THREE.Group(); arm.rotation.y = a; m.add(arm);
      box(0.05, 0.04, 0.3, blk, 0, 0.08, 0.15, arm); const w = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 14), std('#0d0d0f', { roughness: 0.6 }), 0, 0.03, 0.29, arm); w.rotation.z = Math.PI / 2; }
    mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 16), blk, 0, 0.1, 0, m);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, seatY - 0.16, 12), std('#a7adb5', { metalness: 1, roughness: 0.25 }), 0, 0.14 + (seatY - 0.16) / 2, 0, m);
    box(0.46, 0.06, 0.46, std('#2b2e34', { roughness: 0.7 }), 0, seatY - 0.03, 0, m);
  });
  g.seatY = seatY; return g;
}
export { hash };
