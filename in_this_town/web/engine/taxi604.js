// Episode 604 (Ghost Stories Around the World 04, "The Passenger in White"): a Manila taxi built to the blocky avatars,
// inside and out, and a balete-lined night road (Balete Drive inspired) that scrolls past it.
//
//   const car = taxi({ seatY, art });     // local frame: front toward -z, origin on the ground under the middle of the car
//   car.seat.driver / .pass / .backL / .backR   hip points; car.mirror { c, w, h } the rearview mirror (local)
//   car.update(t, { wheelSpin, steer, brake })
//   const road = baleteRoad({ trees });   // along -z; road.set(scroll) slides the world past a car parked at the origin
//   fogPane(w, h) -> a condensation overlay for a mirror: .set(k, t)
//
// Everything is in studs, sized from the avatar (a seated blocky body: head top about 4 above the cushion).
// Models: the balete trees are the library's `ph_balete` (Sketchfab "Chinese Banyan (Ficus Microcarpa)" by Valery.Li,
// CC BY 4.0); the car, its interior, the walls, lamps, poles and wires are code.
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp } from './core.js';

export const CAR = { W: 8.4, floor: 0.8, cush: 2.45, beltY: 3.45, roofY: 6.55, roofIn: 6.3, zF: -9.8, zR: 9.6,
  wsBot: [-4.3, 3.45], wsTop: [-1.25, 6.45], rwTop: [5.5, 6.45], rwBot: [7.7, 3.55], wheelR: 1.35, wheelX: 3.55, wheelZ: [-6.1, 5.7] };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// a quad between four points (for slanted glass and panels)
function quad(a, b, c, d) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  g.computeVertexNormals(); return g;
}
// a slab along a line in the y-z plane (pillars, the roof edge): from p to q (each [y, z]), at x, of width w (x) and thickness th
function slab(b, m, x, p, q, w, th) {
  const dy = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dy, dz), a = Math.atan2(dz, dy);
  b.box(m, w, L, th, x, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, { rx: a, r: Math.min(0.08, th / 2.5) });
}

export function taxi({ art = {} } = {}) {
  const G = new THREE.Group(); G.name = 'taxi';
  const W2 = CAR.W / 2;
  const body = paint('#eceae4', { roughness: 0.32, metalness: 0.15 });       // white taxi paint
  const trim = paint('#1b1d22', { roughness: 0.55 });
  const chrome = paint('#c9ccd2', { roughness: 0.22, metalness: 0.9 });
  const tyre = paint('#141414', { roughness: 0.9 });
  const rim = paint('#9da3ab', { roughness: 0.3, metalness: 0.8 });
  const stripe = paint('#1d5fbf', { roughness: 0.4 });
  const cloth = paint('#34302c', { roughness: 0.95 });
  const clothD = paint('#26231f', { roughness: 0.95 });
  const vinyl = paint('#24252a', { roughness: 0.62 });
  const dashM = paint('#1e1f24', { roughness: 0.75 });
  const head = paint('#8c8880', { roughness: 0.9 });                         // headliner
  const carpet = paint('#18181a', { roughness: 1 });
  const b = new Batch();
  // ---- the body below the windows ----
  // hollow: the nose and the tail are solid, the cabin is two door skins over a floor pan
  b.box(body, CAR.W, 2.25, 6.6, 0, 2.2, -6.55, { r: 0.55 });              // nose (engine bay under the hood)
  b.box(body, CAR.W, 2.25, 2.6, 0, 2.25, 8.35, { r: 0.55 });              // tail (trunk)
  for (const s of [-1, 1]) b.box(body, 0.45, 2.3, 11.2, s * (W2 - 0.22), 2.25, 1.6, { r: 0.2 });   // door skins
  b.box(body, CAR.W, 0.5, 11.2, 0, 0.85, 1.6, { r: 0.2 });                // floor pan / sills
  b.box(body, CAR.W - 0.4, 0.5, 5.4, 0, 3.32, -7.0, { r: 0.25 });          // hood crown
  b.box(body, CAR.W - 0.4, 0.38, 2.0, 0, 3.45, 8.55, { r: 0.18 });         // trunk lid
  b.box(trim, CAR.W + 0.1, 0.9, 0.7, 0, 1.25, CAR.zF + 0.3, { r: 0.3 });  // bumpers
  b.box(trim, CAR.W + 0.1, 0.9, 0.7, 0, 1.25, CAR.zR - 0.3, { r: 0.3 });
  b.box(trim, CAR.W - 2.6, 0.55, 0.2, 0, 2.15, CAR.zF + 0.05, { r: 0.08 }); // grille
  for (let i = 0; i < 4; i++) b.box(chrome, CAR.W - 2.8, 0.05, 0.05, 0, 1.95 + i * 0.13, CAR.zF - 0.03);
  for (const s of [-1, 1]) {
    b.box(stripe, 0.06, 0.32, 17.4, s * (W2 + 0.01), 2.55, 0.1, { r: 0.02 });  // the fleet stripe
    b.box(trim, 0.1, 0.4, 17.8, s * (W2 + 0.02), 1.15, 0.0, { r: 0.05 });       // rocker
    b.box(trim, 0.06, 1.95, 0.05, s * (W2 + 0.02), 2.35, 1.55);                  // door seams
    b.box(trim, 0.06, 1.95, 0.05, s * (W2 + 0.02), 2.35, -3.6);
    b.box(trim, 0.06, 1.95, 0.05, s * (W2 + 0.02), 2.3, 6.4);
    for (const z of [-1.2, 4.4]) b.box(chrome, 0.12, 0.12, 0.7, s * (W2 + 0.06), 3.0, z, { r: 0.05 });   // handles
    for (const wz of CAR.wheelZ) b.box(trim, 0.2, 1.2, 3.6, s * (W2 + 0.02), 1.7, wz, { r: 0.4 });       // arch lips
    b.box(trim, 0.7, 0.45, 0.35, s * (W2 + 0.35), 3.85, -3.6, { r: 0.12 });   // side mirrors
    b.box(chrome, 0.06, 0.36, 0.28, s * (W2 + 0.71), 3.85, -3.42, { r: 0.04 });
  }
  // ---- the cabin: pillars, roof, sills ----
  for (const s of [-1, 1]) {
    const x = s * (W2 - 0.35);
    slab(b, body, x, CAR.wsBot, CAR.wsTop, 0.55, 0.35);               // A pillars
    slab(b, body, x, [CAR.beltY, 1.55], [CAR.roofY, 1.55], 0.5, 0.55); // B pillar
    slab(b, body, x, CAR.rwTop, CAR.rwBot, 0.55, 0.9);                 // C pillar
    slab(b, body, x, [CAR.roofY - 0.1, CAR.wsTop[0]], [CAR.roofY - 0.1, CAR.rwTop[0]], 0.6, 0.3);   // roof rail (as a slab along z)
  }
  b.box(body, CAR.W - 0.4, 0.28, CAR.rwTop[0] - CAR.wsTop[0] + 0.4, 0, CAR.roofY, (CAR.rwTop[0] + CAR.wsTop[0]) / 2, { r: 0.14 });
  b.box(head, CAR.W - 1.0, 0.1, CAR.rwTop[0] - CAR.wsTop[0], 0, CAR.roofIn + 0.05, (CAR.rwTop[0] + CAR.wsTop[0]) / 2, { r: 0.04 });
  // ---- lamps ----
  const glowW = new THREE.MeshStandardMaterial({ color: '#fff6dd', emissive: '#fff2cf', emissiveIntensity: 2.2, roughness: 0.2 });
  const glowR = new THREE.MeshStandardMaterial({ color: '#6a0a0a', emissive: '#ff2216', emissiveIntensity: 1.6, roughness: 0.3 });
  const amber = new THREE.MeshStandardMaterial({ color: '#7a4a10', emissive: '#ffa21c', emissiveIntensity: 0.4, roughness: 0.3 });
  for (const s of [-1, 1]) {
    b.box(glowW, 1.6, 0.55, 0.3, s * 2.9, 2.75, CAR.zF + 0.12, { r: 0.12 });
    b.box(amber, 0.5, 0.35, 0.3, s * 3.85, 2.75, CAR.zF + 0.18, { r: 0.08 });
    b.box(glowR, 1.7, 0.6, 0.3, s * 3.0, 2.85, CAR.zR - 0.1, { r: 0.12 });
  }
  // ---- the interior ----
  const fl = CAR.floor;
  b.box(carpet, CAR.W - 1.0, 0.2, 11.6, 0, fl - 0.1, 1.0, { r: 0.05 });
  b.box(carpet, 1.5, 0.7, 6.4, 0, fl + 0.3, 1.6, { r: 0.2 });                // transmission tunnel
  // dashboard
  b.box(dashM, CAR.W - 0.9, 1.0, 1.7, 0, 3.6, -3.35, { r: 0.35 });
  b.box(dashM, CAR.W - 1.2, 0.5, 1.0, 0, 4.15, -3.8, { r: 0.22 });           // top pad toward the glass
  b.box(dashM, 2.2, 1.0, 0.9, -1.95, 4.05, -2.75, { r: 0.3 });              // instrument hood
  b.box(vinyl, 1.4, 2.0, 1.6, 0, 2.6, -2.6, { r: 0.25 });                   // centre stack
  b.box(chrome, 0.1, 0.7, 0.1, 0, 2.4, -1.0, { r: 0.04 });                  // gear lever
  b.box(vinyl, 0.3, 0.3, 0.3, 0, 2.8, -1.0, { r: 0.12 });
  for (const s of [-1, 1]) {                                                 // door cards and arm rests
    b.box(vinyl, 0.3, 2.1, 10.6, s * (W2 - 0.45), 2.45, 1.4, { r: 0.1 });
    b.box(clothD, 0.4, 0.25, 2.6, s * (W2 - 0.65), 2.95, -0.1, { r: 0.1 });
    b.box(clothD, 0.4, 0.25, 2.2, s * (W2 - 0.65), 3.0, 4.7, { r: 0.1 });
  }
  // front seats (bucket: cushion, backrest, headrest); the hip point is .seat
  const cushTop = CAR.cush, frontZ = 0.55, backZ = 5.0;
  const seats = {};
  for (const [k, x] of [['driver', -1.95], ['pass', 1.95]]) {
    b.box(cloth, 2.7, 0.55, 2.4, x, cushTop - 0.28, frontZ - 0.3, { r: 0.22 });
    b.box(clothD, 2.5, 0.6, 2.2, x, fl + 0.3, frontZ - 0.3, { r: 0.1 });
    b.box(cloth, 2.7, 3.0, 0.6, x, cushTop + 1.45, frontZ + 1.1, { r: 0.25, rx: -0.2 });
    b.box(cloth, 1.4, 0.85, 0.5, x, cushTop + 3.35, frontZ + 1.5, { r: 0.2, rx: -0.12 });
    for (const s of [-0.4, 0.4]) b.box(chrome, 0.08, 0.4, 0.08, x + s, cushTop + 2.85, frontZ + 1.45);
    seats[k] = v3(x, cushTop, frontZ);
  }
  // back bench
  b.box(cloth, CAR.W - 1.3, 0.6, 2.4, 0, cushTop - 0.25, backZ - 0.3, { r: 0.25 });
  b.box(cloth, CAR.W - 1.3, 3.0, 0.7, 0, cushTop + 1.4, backZ + 1.05, { r: 0.28, rx: -0.22 });
  for (const x of [-1.95, 1.95]) b.box(cloth, 1.4, 0.75, 0.5, x, cushTop + 3.15, backZ + 1.45, { r: 0.2, rx: -0.15 });
  b.box(dashM, CAR.W - 1.0, 0.25, 1.6, 0, 3.55, CAR.rwBot[0] - 0.5, { r: 0.08 });   // parcel shelf
  seats.backL = v3(-1.95, cushTop, backZ); seats.backR = v3(1.95, cushTop, backZ);
  b.done(G);
  // steering wheel (its own group: it turns)
  const wheel = new THREE.Group(); wheel.position.set(-1.95, 4.05, -1.95); wheel.rotation.x = -0.45;
  { const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 10, 40), vinyl); wheel.add(r);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 20), dashM); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    for (const a of [0, 2.2, -2.2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.1), dashM); sp.position.set(Math.sin(a) * 0.55, -Math.cos(a) * 0.55, 0); sp.rotation.z = a; wheel.add(sp); }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.3, 12), dashM); col.rotation.x = Math.PI / 2; col.position.z = -0.65; wheel.add(col);
    wheel.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  G.add(wheel);
  // instruments: a dim cluster, the taxi meter (red digits) on the dash top
  const clusterT = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h);
    for (const cx of [72, 184]) { x.strokeStyle = '#5fd6c4'; x.lineWidth = 4; x.beginPath(); x.arc(cx, 70, 46, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
      for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.8 + 1.4 * i / 8); x.beginPath(); x.moveTo(cx + Math.cos(a) * 40, 70 + Math.sin(a) * 40); x.lineTo(cx + Math.cos(a) * 46, 70 + Math.sin(a) * 46); x.stroke(); }
      x.strokeStyle = '#ff6a3a'; x.beginPath(); x.moveTo(cx, 70); x.lineTo(cx + Math.cos(Math.PI * 1.25) * 38, 70 + Math.sin(Math.PI * 1.25) * 38); x.stroke(); } });
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshBasicMaterial({ map: clusterT, color: '#9aa6a8' }));
  cluster.position.set(-1.95, 4.0, -2.28); cluster.rotation.x = -0.25; G.add(cluster);
  const meterT = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#0a0606'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff2b1c'; x.font = 'bold 58px monospace'; x.textAlign = 'right'; x.fillText('245.00', w - 14, 66);
    x.fillStyle = '#a3241a'; x.font = 'bold 18px monospace'; x.textAlign = 'left'; x.fillText('FARE', 12, 22); });
  const meter = new THREE.Group();
  { const bx = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.5, 0.6), dashM); meter.add(bx);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: meterT, color: '#ffffff' })); sc.position.z = 0.305; meter.add(sc); }
  meter.position.set(1.2, 4.62, -3.35); meter.rotation.x = -0.15; G.add(meter);
  // ---- glass ----
  const glass = new THREE.MeshPhysicalMaterial({ color: '#9fb0b8', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  const gl = [];
  const ws = new THREE.Mesh(quad([-W2 + 0.55, CAR.wsBot[0] > -9 ? CAR.wsBot[1] : 0, CAR.wsBot[0]], [W2 - 0.55, CAR.wsBot[1], CAR.wsBot[0]], [W2 - 0.6, CAR.wsTop[1], CAR.wsTop[0]], [-W2 + 0.6, CAR.wsTop[1], CAR.wsTop[0]]), glass);
  const rw = new THREE.Mesh(quad([W2 - 0.6, CAR.rwBot[1], CAR.rwBot[0]], [-W2 + 0.6, CAR.rwBot[1], CAR.rwBot[0]], [-W2 + 0.6, CAR.rwTop[1], CAR.rwTop[0]], [W2 - 0.6, CAR.rwTop[1], CAR.rwTop[0]]), glass);
  gl.push(ws, rw);
  for (const s of [-1, 1]) {
    const x = s * (W2 - 0.3);
    const front = new THREE.Mesh(quad([x, CAR.beltY, CAR.wsBot[0] + 0.3], [x, CAR.beltY, 1.3], [x, CAR.roofY - 0.25, 1.3], [x, CAR.roofY - 0.25, CAR.wsTop[0] + 0.15]), glass);
    const rear = new THREE.Mesh(quad([x, CAR.beltY, 1.8], [x, CAR.beltY, CAR.rwBot[0] - 0.4], [x, CAR.roofY - 0.25, CAR.rwTop[0] - 0.1], [x, CAR.roofY - 0.25, 1.8]), glass);
    gl.push(front, rear);
  }
  for (const m of gl) { m.renderOrder = 10; m.castShadow = false; m.userData.noAO = true; G.add(m); }
  // ---- the roof sign: TAXI ----
  const signT = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#f4e9b0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; x.font = '900 92px ITTInter, Arial Black, Arial'; x.textAlign = 'center'; x.fillText('TAXI', w / 2, 98); });
  const signM = new THREE.MeshStandardMaterial({ map: signT, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: 0.9, roughness: 0.4 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 0.9), [paint('#e8e2c8'), paint('#e8e2c8'), paint('#e8e2c8'), paint('#e8e2c8'), signM, signM]);
  sign.position.set(0, CAR.roofY + 0.5, 1.6); sign.castShadow = true; G.add(sign);
  // door lettering: an invented fleet name and a body number (no real company)
  const nameT = canvasTex(1024, 192, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#1d5fbf'; x.font = '900 86px ITTInter, Arial'; x.textAlign = 'center'; x.fillText('SAMPAGUITA TAXI', w / 2, 92);
    x.font = '700 50px ITTInter, Arial'; x.fillStyle = '#c0322a'; x.fillText('AIRCON  •  BODY NO. 604', w / 2, 168); });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.0), new THREE.MeshStandardMaterial({ map: nameT, transparent: true, roughness: 0.4 }));
    p.position.set(s * (W2 + 0.03), 2.1, 1.3); p.rotation.y = s * Math.PI / 2; G.add(p); }
  // wheels
  const wheels = [];
  for (const s of [-1, 1]) for (const wz of CAR.wheelZ) {
    const g = new THREE.Group(); g.position.set(s * CAR.wheelX, CAR.wheelR, wz);
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(CAR.wheelR, CAR.wheelR, 1.1, 28), tyre); t1.rotation.z = Math.PI / 2; g.add(t1);
    const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.14, 20), rim); r1.rotation.z = Math.PI / 2; g.add(r1);
    for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.6), dashM); sp.rotation.x = i * Math.PI * 2 / 5; g.add(sp); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    G.add(g); wheels.push(g);
  }
  // ---- the rearview mirror (its glass is the episode's nightGlass; this is the housing and the stem) ----
  const mirror = { c: v3(0, 5.55, -1.32), w: 2.3, h: 0.72 };
  const mh = new THREE.Group(); mh.position.copy(mirror.c);
  { const hs = new THREE.Mesh(new THREE.BoxGeometry(mirror.w + 0.22, mirror.h + 0.2, 0.32), dashM); hs.position.z = -0.17; mh.add(hs);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 10), dashM); stem.position.set(0, 0.5, -0.28); mh.add(stem);
    mh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  G.add(mh);
  // what hangs from it: a sampaguita garland and a wooden rosary
  const hang = new THREE.Group(); hang.position.copy(mirror.c).add(v3(0.85, -mirror.h / 2 - 0.06, -0.12)); hang.scale.setScalar(0.8);
  { const fl = new THREE.MeshStandardMaterial({ color: '#f4f1e6', roughness: 0.6, emissive: '#2a2a22', emissiveIntensity: 0.25 }), lf = paint('#3f6a3a'), bead = paint('#6b4a2e', { roughness: 0.5 });
    const N = 22;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = Math.sin(a) * 0.32, y = -0.55 + Math.cos(a) * 0.55;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), fl); m.position.set(x, y, 0); hang.add(m); }
    const tas = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.35, 8), lf); tas.position.set(0, -1.25, 0); tas.rotation.x = Math.PI; hang.add(tas);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), bead); m.position.set(-0.7 + Math.sin(a) * 0.2, -0.45 + Math.cos(a) * 0.42, 0.02); hang.add(m); }
    const cr = new THREE.Group(); cr.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), bead)); const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.04), bead); c2.position.y = 0.04; cr.add(c2); cr.position.set(-0.7, -0.98, 0.02); hang.add(cr);
    hang.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  G.add(hang);
  // the dash glow and the meter's red spill (no shadows)
  const dashL = new THREE.PointLight('#62d8c8', 1.8, 5, 1.6); dashL.position.set(-1.95, 4.2, -2.1); G.add(dashL);
  const meterL = new THREE.PointLight('#ff3020', 0.9, 4, 1.6); meterL.position.set(1.2, 4.6, -2.9); G.add(meterL);
  // headlight beams on the road (an additive cone each) and tail-light spill
  const heads = [];
  for (const s of [-1, 1]) { const sp = new THREE.SpotLight('#fff1d6', 220, 120, 0.42, 0.55, 1.2); sp.position.set(s * 2.9, 2.8, CAR.zF - 0.2);
    const tg = new THREE.Object3D(); tg.position.set(s * 3.6, 0, CAR.zF - 50); G.add(tg); sp.target = tg; G.add(sp); heads.push(sp); }
  const tailL = new THREE.PointLight('#ff2a1a', 6, 14, 1.8); tailL.position.set(0, 2.6, CAR.zR + 1.2); G.add(tailL);

  G.seat = seats; G.mirror = mirror; G.mirrorHousing = mh; G.hang = hang; G.wheel = wheel; G.wheels = wheels; G.heads = heads; G.tailL = tailL;
  G.glassMeshes = gl; G.dashL = dashL; G.meterL = meterL; G.glowR = glowR; G.sign = sign;
  G.update = (t, { spin = 0, steer = 0, brake = 0 } = {}) => {
    for (const w of wheels) w.rotation.x = -spin;
    for (const w of wheels.filter((x) => x.position.z < 0)) w.rotation.y = steer * 0.5;
    wheel.rotation.z = -steer * 2.2;
    hang.rotation.z = 0.06 * Math.sin(t * 1.7) + 0.12 * brake; hang.rotation.x = -0.15 * brake;
    glowR.emissiveIntensity = 1.6 + 2.4 * brake; tailL.intensity = 6 + 18 * brake;
  };
  return G;
}

// ---- the balete road ----
// Along -z from z = +80 to z = -LEN; the car sits at x = LANE, z = 0. set(scroll) moves it all +z (the car drives -z) and wraps.
export const ROAD = { W: 34, LEN: 520, LANE: -6.5, walkW: 7 };
export function baleteRoad({ tree = null, seed = 604 } = {}) {
  const R = rng(seed), G = new THREE.Group(); G.name = 'baleteRoad';
  const LEN = ROAD.LEN, hw = ROAD.W / 2;
  const seg = new THREE.Group(); G.add(seg);
  const cm = surf('concrete', '#2a2b2e'), asph = new THREE.MeshStandardMaterial({ color: '#2c2d30', roughness: 0.3, metalness: 0.0, map: cm.map, normalMap: cm.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) });
  const b = new Batch();
  const curb = surf('concrete', '#8b8a84'), walk = surf('concrete', '#6c6b66'), wallM = surf('concrete', '#7f7d72', {}), moss = paint('#3b4a2e', { roughness: 0.95 });
  const dash = paint('#d8d4c2', { roughness: 0.6 }), dirt = paint('#2c2a22', { roughness: 1 });
  // (two copies of one stretch, so the wrap never shows an end)
  for (const k of [0, 1]) {
    const z0 = 80 - k * LEN, zc = z0 - LEN / 2;
    b.box(dirt, 400, 0.4, LEN, 0, -0.35, zc, { r: 0.05 });
    for (const s of [-1, 1]) {
      b.box(curb, 0.8, 0.6, LEN, s * (hw + 0.4), 0.3, zc, { r: 0.1 });
      b.box(walk, ROAD.walkW, 0.45, LEN, s * (hw + 0.8 + ROAD.walkW / 2), 0.22, zc, { r: 0.05 });
      // old perimeter walls with moss along the top, broken by gates
      const wx = s * (hw + 0.8 + ROAD.walkW + 0.6);
      for (let z = z0; z > z0 - LEN; z -= 26) {
        if (R() < 0.18) { // a gate: two posts and dark iron bars
          for (const gz of [z - 3, z - 13]) b.box(wallM, 1.6, 9, 1.6, wx, 4.5, gz, { r: 0.1 });
          for (let i = 0; i < 9; i++) b.box(paint('#1a1a1a', { metalness: 0.6, roughness: 0.5 }), 0.18, 7.4, 0.18, wx, 3.7, z - 4.2 - i, { r: 0.04 });
          continue;
        }
        const h = 7 + R() * 2.5;
        b.box(wallM, 1.2, h, 26, wx, h / 2, z - 13, { r: 0.08 });
        b.box(moss, 1.4, 0.5, 26, wx, h + 0.1, z - 13, { r: 0.2 });
      }
    }
    for (let z = z0 - 6; z > z0 - LEN; z -= 14) b.box(dash, 0.35, 0.03, 6, 0, 0.02, z);
  }
  b.done(seg);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD.W, LEN * 2), asph);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 80 - LEN); road.receiveShadow = true; seg.add(road);
  if (asph.map) { asph.map = asph.map.clone(); asph.map.repeat.set(ROAD.W / 8, LEN * 2 / 8); asph.map.needsUpdate = true;
    if (asph.normalMap) { asph.normalMap = asph.normalMap.clone(); asph.normalMap.repeat.copy(asph.map.repeat); asph.normalMap.needsUpdate = true; } }
  // puddle sheen: darker, glossier patches (the wet road)
  const pud = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.85 });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 20), pud); p.rotation.x = -Math.PI / 2;
    p.scale.set(2 + R() * 4, 1 + R() * 3, 1); p.position.set((R() - 0.5) * (ROAD.W - 6), 0.03, 80 - k * LEN - R() * LEN); p.receiveShadow = true; seg.add(p);
  }
  // street lamps (sodium) every 64: a post, an arm over the road, a lit head and a light
  const lampM = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 3.0 }), post = paint('#4a4c50', { metalness: 0.5, roughness: 0.5 });
  const lamps = [];
  for (let k = 0; k < 2; k++) for (let z = 60 - k * LEN; z > 80 - (k + 1) * LEN; z -= 64) {
    const s = ((z / 64) | 0) % 2 ? 1 : -1, x = s * (hw + 1.6), g = new THREE.Group();
    const pb = new Batch(); pb.cyl(post, 0.25, 0.35, 15, 0, 7.5, 0); pb.box(post, 6.5, 0.3, 0.35, -s * 3.0, 15, 0, { r: 0.1 }); pb.done(g);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.8), lampM); hd.position.set(-s * 6.0, 14.75, 0); g.add(hd);
    g.position.set(x, 0, z); seg.add(g); lamps.push({ x: x - s * 6.0, y: 14.4, z });
  }
  // utility poles with sagging wires, the Manila way
  const pole = paint('#5a5650', { roughness: 0.9 }), wire = new THREE.LineBasicMaterial({ color: '#0c0c0c' });
  const pb = new Batch(), poles = [];
  for (let k = 0; k < 2; k++) for (let z = 40 - k * LEN; z > 80 - (k + 1) * LEN; z -= 48) {
    const x = hw + ROAD.walkW + 0.2; pb.cyl(pole, 0.35, 0.45, 26, x, 13, z); pb.box(pole, 5, 0.3, 0.3, x - 1.2, 24.5, z, { r: 0.05 }); pb.box(pole, 3.4, 0.3, 0.3, x - 0.8, 22.5, z, { r: 0.05 });
    pb.cyl(paint('#3d4044'), 0.7, 0.7, 1.8, x + 0.6, 20, z); poles.push([x, z]);
  }
  pb.done(seg);
  for (let i = 0; i < poles.length - 1; i++) {
    const [x, z] = poles[i], [, z2] = poles[i + 1];
    if (Math.abs(z - z2) > 60) continue;
    for (const [dx, y] of [[-3.4, 24.5], [-2, 24.5], [0.8, 24.5], [-2.2, 22.5], [0.6, 22.5]]) {
      const pts = []; for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push(new THREE.Vector3(x + dx, y - Math.sin(u * Math.PI) * (1.2 + R() * 0.5), z + (z2 - z) * u)); }
      seg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    }
  }
  // balete trees: big, on both verges, roots over the walls; the library model, a few rotations and sizes
  const trees = [];
  if (tree) {
    for (let k = 0; k < 2; k++) for (let z = 30 - k * LEN, i = 0; z > 80 - (k + 1) * LEN; z -= 52 + R() * 14, i++) {
      for (const s of [-1, 1]) {
        if (R() < 0.12) continue;
        const t = tree(); const h = 110 + R() * 30; const bb = new THREE.Box3().setFromObject(t); t.scale.multiplyScalar(h / (bb.max.y - bb.min.y));
        t.rotation.y = R() * Math.PI * 2; t.position.set(s * (hw + 10 + R() * 8), 0, z + (s > 0 ? 20 : 0)); seg.add(t); trees.push(t);
      }
    }
  }
  // fallen leaves on the verges
  { const lf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshStandardMaterial({ color: '#4a4a28', roughness: 0.9, side: THREE.DoubleSide }), 1400), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 1400; i++) { const s = R() < 0.5 ? -1 : 1, x = s * (hw - R() * 4 + R() * 7), z = 80 - R() * LEN * 2;
      q.setFromEuler(new THREE.Euler(-Math.PI / 2, R() * 6.28, 0)); m.compose(v3(x, 0.47 * (Math.abs(x) > hw + 0.8 ? 1 : 0) + 0.04, z), q, v3(1, 1, 1)); lf.setMatrixAt(i, m); }
    lf.receiveShadow = true; seg.add(lf); }
  G.lamps = lamps; G.trees = trees; G.seg = seg;
  G.set = (scroll) => { seg.position.z = ((scroll % LEN) + LEN) % LEN; };
  // the lamps' world z after a scroll (for the moving lights)
  G.lampZ = (l) => l.z + seg.position.z;
  return G;
}

// Condensation on a mirror: a pale breath-fog that creeps in from the edges, beads where it is thickest. k 0..1.
export function fogPane(w, h) {
  const U = { k: { value: 0 }, t: { value: 0 }, clear: { value: new THREE.Vector3(0, 0, 0) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float k, t; uniform vec3 clear; varying vec2 vUv;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.0, s = 0.5; for (int i = 0; i < 4; i++) { a += vn(p) * s; p *= 2.03; s *= 0.5; } return a; }
      void main(){
        vec2 p = vUv * vec2(${(w / h).toFixed(3)}, 1.0);
        float edge = min(min(vUv.x, 1.0 - vUv.x) * ${(w / h).toFixed(3)}, min(vUv.y, 1.0 - vUv.y));
        float n = fbm(p * 5.0 + vec2(t * 0.02, 0.0));
        float front = k * 1.25 - (0.55 - edge) * 0.9 + (n - 0.5) * 0.45;     // in from the edges
        float f = smoothstep(0.0, 0.35, front);
        float beads = smoothstep(0.86, 0.97, vn(p * 18.0 + 3.1)) * f * 0.45;
        float hole = clear.z > 0.0 ? 1.0 - smoothstep(0.08, 0.28, length((vUv - clear.xy) * vec2(${(w / h).toFixed(3)}, 1.0))) * clear.z : 1.0;
        float a = (f * 0.62 + beads * 0.25) * hole;
        gl_FragColor = vec4(vec3(0.62, 0.66, 0.7) * (0.55 + 0.25 * n) + beads * 0.25, a); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.renderOrder = 31; mesh.userData.noAO = true;
  mesh.set = (k, t) => { U.k.value = k; U.t.value = t; };
  mesh.U = U; return mesh;
}
