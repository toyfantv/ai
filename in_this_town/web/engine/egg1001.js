// ep1001 kit: the drink-runner track (the bottom of the frame) and the parody cast for the story panel (the top).
// Everything is code-built from primitives (no Sega models): a blue spiky speedster, a round red-coated doctor with a
// huge orange moustache and goggles, and his bald baby. The Alti Wyre faces are attached by the episode.
import * as THREE from 'three';

export const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const mesh = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; if (p) p.add(x); return x; };
function capsule(r, len, m, p) { const x = mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14), m, p); x.position.y = -len / 2; return x; }   // hangs down from its group's origin

// ---------------------------------------------------------------- the runner track
export const TRACK_W = 12;
export function track(scene, len = 900) {
  const g = new THREE.Group(); scene.add(g);
  const tiles = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#f2f2f8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#e6e7f1' : '#f6f6fb'; x.fillRect(0, i * 128, w, 128); }
    x.fillStyle = 'rgba(120,120,170,0.10)'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 128, w, 3);
    for (let k = 0; k < 300; k++) { x.fillStyle = `rgba(150,150,190,${0.04 + 0.05 * R(k)})`; x.beginPath(); x.arc(R(k + 1) * w, R(k + 2) * h, 2 + 5 * R(k + 3), 0, 7); x.fill(); }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(1, len / 16);
  const top = mesh(new THREE.BoxGeometry(TRACK_W, 0.6, len), std('#ffffff', { map: tiles, roughness: 0.42 }), g); top.position.set(0, -0.3, -len / 2 + 30);
  // a soft lilac edge on each side
  for (const s of [-1, 1]) { const e = mesh(new THREE.BoxGeometry(0.5, 0.7, len), std('#d9d4f2', { roughness: 0.5 }), g); e.position.set(s * (TRACK_W / 2 + 0.25), -0.28, -len / 2 + 30); }
  // the beach: sand with ripples, the sea beyond
  const sandT = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#fbe9bd'; x.fillRect(0, 0, w, h); for (let k = 0; k < 4000; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '255,240,200' : '200,160,90'},${0.08 + 0.1 * R(k + 5)})`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 2 + 3 * R(k + 3), 2); }
    for (let k = 0; k < 40; k++) { x.strokeStyle = 'rgba(205,165,95,0.18)'; x.lineWidth = 3; x.beginPath(); const y = R(k + 9) * h; x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 20, w * 0.6, y - 20, w, y + 8); x.stroke(); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(10, len / 40);
  const sand = mesh(new THREE.PlaneGeometry(400, len + 200).rotateX(-Math.PI / 2), std('#ffffff', { map: sandT, roughness: 0.9 }), g); sand.position.set(0, -0.62, -len / 2 + 30);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), std('#18b4e0', { roughness: 0.18, metalness: 0.1, emissive: '#0a6f9a', emissiveIntensity: 0.25 }));
  sea.position.set(0, -0.9, -len - 1800); g.add(sea);
  for (const s of [-1, 1]) { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1600, len + 400).rotateX(-Math.PI / 2), sea.material); s2.position.set(s * 1000, -0.9, -len / 2); g.add(s2); }
  return g;
}

// the player and the pickups: three kinds of drink
const GLASS = (r0, r1, h, bot = 0.35) => { const pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push(new THREE.Vector2(r0 * Math.sin(a), bot * (1 - Math.cos(a)))); } pts.push(new THREE.Vector2(r1, h)); return new THREE.LatheGeometry(pts, 40); };
function straw(col, p, h0, x0) {
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, h0 - 1.2, 0), new THREE.Vector3(x0 * 1.1, h0 + 0.5, 0), new THREE.Vector3(x0 * 1.25, h0 + 0.85, 0), new THREE.Vector3(x0 * 1.6, h0 + 1.0, 0)]);
  return mesh(new THREE.TubeGeometry(c, 20, 0.07 * (p.userData.k || 1), 8), std(col, { roughness: 0.35 }), p);
}
function lemon(p, r, y, x) {
  const t = canvasTex(256, 256, (g, w) => { g.fillStyle = '#f7e04a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) { g.fillStyle = '#ffe24a'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 96, i * 0.628 + 0.05, (i + 1) * 0.628 - 0.05); g.closePath(); g.fill(); } g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(128, 128, 12, 0, 7); g.fill(); void w; });
  const m = [std('#e8c628'), std('#ffffff', { map: t, roughness: 0.5 }), std('#ffffff', { map: t, roughness: 0.5 })];
  const l = mesh(new THREE.CylinderGeometry(r, r, 0.12, 36), m, p); l.rotation.set(Math.PI / 2, 0, -0.35); l.position.set(x, y, 0.05); return l;
}
// kind: 'red' (a tall soda with a straw), 'yellow' (lemonade, a lemon slice on the rim), 'green' (a cocktail glass)
export function drink(kind, k = 1) {
  const g = new THREE.Group(); g.userData.k = k;
  const col = { red: '#f0243a', yellow: '#ffe41c', green: '#3ee64a' }[kind];
  const liq = std(col, { roughness: 0.3, emissive: col, emissiveIntensity: 0.06 });
  const rim = std('#ffffff', { roughness: 0.2, transparent: true, opacity: 0.85 });
  if (kind === 'green') {
    const bowl = mesh(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.55 * k, 0.12 * k), new THREE.Vector2(0.95 * k, 0.8 * k), new THREE.Vector2(1.0 * k, 1.5 * k), new THREE.Vector2(0.92 * k, 1.75 * k)], 40), liq, g); bowl.position.y = 1.25 * k;
    mesh(new THREE.CylinderGeometry(0.12 * k, 0.16 * k, 1.1 * k, 16), rim, g).position.y = 0.72 * k;
    mesh(new THREE.CylinderGeometry(0.75 * k, 0.8 * k, 0.16 * k, 32), rim, g).position.y = 0.1 * k;
    const lip = mesh(new THREE.TorusGeometry(0.93 * k, 0.07 * k, 8, 40), rim, g); lip.rotation.x = Math.PI / 2; lip.position.y = 3.0 * k;
    straw('#27c43a', g, 3.0 * k, 0.4 * k); g.userData.h = 3.0 * k; g.userData.faceY = 2.25 * k; g.userData.faceR = 1.0 * k;
  } else {
    const h = (kind === 'red' ? 3.2 : 3.0) * k, r0 = (kind === 'red' ? 0.92 : 1.0) * k, r1 = (kind === 'red' ? 1.12 : 1.02) * k;
    mesh(GLASS(r0, r1, h, 0.4 * k), liq, g);
    const lip = mesh(new THREE.TorusGeometry(r1, 0.07 * k, 8, 40), rim, g); lip.rotation.x = Math.PI / 2; lip.position.y = h;
    const top = mesh(new THREE.CircleGeometry(r1 * 0.98, 40).rotateX(-Math.PI / 2), std(col, { roughness: 0.15, emissive: col, emissiveIntensity: 0.12 }), g); top.position.y = h - 0.18 * k;
    const foot = mesh(new THREE.CylinderGeometry(r0 * 0.9, r0 * 0.95, 0.2 * k, 32), rim, g); foot.position.y = 0.06 * k;
    if (kind === 'red') straw('#ff3b3b', g, h, 0.35 * k); else lemon(g, 0.7 * k, h + 0.15 * k, r1 * 0.75);
    g.userData.h = h; g.userData.faceY = h * 0.52; g.userData.faceR = (r0 + r1) / 2;
  }
  return g;
}
// the player's face: a band of the glass with eyes and a grin (happy = closed ^^ eyes)
const FACE = {};
export function faceTex(kind) {
  if (FACE[kind]) return FACE[kind];
  FACE[kind] = canvasTex(1024, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.lineCap = 'round';
    const ey = 200, ex = 120;
    if (kind === 'happy') { x.strokeStyle = '#141414'; x.lineWidth = 22; for (const s of [-1, 1]) { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(512 + s * ex, ey, 70, 46, 0, Math.PI, 0); x.fill(); x.beginPath(); x.ellipse(512 + s * ex, ey + 8, 70, 50, 0, Math.PI * 1.05, -0.05 * Math.PI); x.stroke(); } }
    else for (const s of [-1, 1]) { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(512 + s * ex, ey, 62, 74, 0, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.ellipse(512 + s * ex + 8, ey + 8, 28, 34, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(512 + s * ex + 18, ey - 6, 9, 0, 7); x.fill(); }
    x.strokeStyle = '#141414'; x.lineWidth = 16; x.beginPath(); x.arc(512, 250, 130, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
  });
  return FACE[kind];
}
export function player() {
  const g = new THREE.Group();
  g.kinds = {};
  for (const k of ['red', 'yellow', 'green']) {
    const d = drink(k, 1.0); g.add(d); d.visible = false; g.kinds[k] = d;
    const fm = new THREE.MeshStandardMaterial({ map: faceTex('happy'), transparent: true, alphaTest: 0.05, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const r = d.userData.faceR * 1.03 + 0.04, f = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.985, 1.6, 48, 1, true, -1.3, 2.6), fm);
    f.position.y = d.userData.faceY; f.renderOrder = 3; d.add(f); d.userData.faceM = fm;
  }
  g.set = (kind, face) => { for (const k in g.kinds) g.kinds[k].visible = k === kind; const m = g.kinds[kind].userData.faceM, t = faceTex(face); if (m.map !== t) { m.map = t; m.needsUpdate = true; } };
  return g;
}
// a colour pad: a navy disc with a sunburst, a coloured ring
export function pad(col) {
  const g = new THREE.Group();
  const t = canvasTex(512, 512, (x) => { x.fillStyle = '#2b2f8a'; x.beginPath(); x.arc(256, 256, 255, 0, 7); x.fill(); x.strokeStyle = 'rgba(120,130,230,0.45)'; x.lineWidth = 5; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250); x.stroke(); } });
  const d = mesh(new THREE.CircleGeometry(3.3, 48).rotateX(-Math.PI / 2), std('#ffffff', { map: t, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }), g); d.position.y = 0.02;
  const ring = mesh(new THREE.TorusGeometry(3.45, 0.32, 10, 48), std(col, { roughness: 0.35, emissive: col, emissiveIntensity: 0.25 }), g); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; ring.scale.z = 0.5;
  g.ring = ring; return g;
}
export function gem() {
  const m = mesh(new THREE.OctahedronGeometry(0.55, 0), std('#ff3cd2', { roughness: 0.15, metalness: 0.2, emissive: '#c0108f', emissiveIntensity: 0.25, flatShading: true }));
  m.scale.set(1, 0.7, 1); return m;
}
export function spikeRoller() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.0, 20), std('#7a3cff', { roughness: 0.4 }), g).position.y = 1.5;
  const sm = std('#ffd21c', { roughness: 0.35 });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.3 + (i / 14) * 2.6, s = mesh(new THREE.ConeGeometry(0.16, 0.5, 8), sm, g); s.position.set(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55); s.lookAt(Math.cos(a) * 3, y, Math.sin(a) * 3); s.rotateX(Math.PI / 2); }
  return g;
}
export function hammer() {   // a swinging mallet on a post (the pivot at the top)
  const g = new THREE.Group(), pole = std('#6d40ff', { roughness: 0.4 }), cap = std('#ffd21c', { roughness: 0.4 });
  g.arm = new THREE.Group(); g.add(g.arm);
  const h = mesh(new THREE.CylinderGeometry(0.16, 0.16, 6, 12), pole, g.arm); h.position.y = -3;
  const head = mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 24), pole, g.arm); head.rotation.z = Math.PI / 2; head.position.y = -6.2;
  for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.3, 24), cap, g.arm); c.rotation.z = Math.PI / 2; c.position.set(s * 1.25, -6.2, 0); }
  return g;
}

// ---------------------------------------------------------------- the cast (simple FK rigs, facing +z)
// rig: root > hips > torso > neck > head;  torso > arm[s] (shoulder) > elbow[s] > hand;  hips > leg[s] > knee[s] > foot
// limb rotations: .x negative swings forward; arm[0] is the character's right (-x)
function rig(o) {
  const c = { root: new THREE.Group(), hips: new THREE.Group(), torso: new THREE.Group(), neck: new THREE.Group(), head: new THREE.Group(), arms: [], elbow: [], hands: [], legs: [], knee: [], feet: [], o };
  c.root.add(c.hips); c.hips.position.y = o.hipY; c.hips.add(c.torso); c.torso.add(c.neck); c.neck.position.y = o.neckY; c.neck.add(c.head);
  for (const s of [0, 1]) {
    const sx = s === 0 ? -1 : 1;
    const a = new THREE.Group(); a.position.set(sx * o.shX, o.shY, 0); c.torso.add(a); capsule(o.armR, o.ua, o.sleeve, a);
    const e = new THREE.Group(); e.position.y = -o.ua; a.add(e); capsule(o.armR * 0.95, o.fa, o.forearm || o.sleeve, e);
    const h = new THREE.Group(); h.position.y = -o.fa - o.armR * 0.6; e.add(h);
    const glove = mesh(new THREE.SphereGeometry(o.handR, 16, 12), o.glove, h); glove.scale.set(1, 1.1, 0.85);
    const thumb = mesh(new THREE.SphereGeometry(o.handR * 0.42, 10, 8), o.glove, h); thumb.position.set(-sx * o.handR * 0.7, o.handR * 0.25, o.handR * 0.35);
    if (o.cuff) { const cf = mesh(new THREE.TorusGeometry(o.armR * 1.25, o.armR * 0.45, 8, 18), o.cuff, h); cf.rotation.x = Math.PI / 2; cf.position.y = o.handR * 0.85; }
    c.arms.push(a); c.elbow.push(e); c.hands.push(h);
    const l = new THREE.Group(); l.position.set(sx * o.hipX, 0, 0); c.hips.add(l); capsule(o.legR, o.th, o.legM, l);
    const k = new THREE.Group(); k.position.y = -o.th; l.add(k); capsule(o.legR * 0.95, o.sh, o.legM, k);
    const f = new THREE.Group(); f.position.y = -o.sh; k.add(f); o.shoe(f, sx);
    c.legs.push(l); c.knee.push(k); c.feet.push(f);
  }
  c.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  c.reset = () => {
    c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); c.hips.position.set(0, o.hipY, 0); c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0); c.head.scale.setScalar(1);
    for (const s of [0, 1]) { const sx = s === 0 ? -1 : 1; c.arms[s].rotation.set(0, 0, sx * -0.12); c.elbow[s].rotation.set(0, 0, 0); c.hands[s].rotation.set(0, 0, 0); c.legs[s].rotation.set(0, 0, 0); c.knee[s].rotation.set(0, 0, 0); c.feet[s].rotation.set(0, 0, 0); }
  };
  c.soleY = o.hipY - o.th - o.sh - o.soleD;   // standing straight: the sole's height over the root
  return c;
}
function sneaker(red = '#e8202c') {
  return (f, sx) => {
    const sh = mesh(new THREE.SphereGeometry(0.34, 18, 12), std(red, { roughness: 0.4 }), f); sh.scale.set(0.95, 0.7, 1.75); sh.position.set(0, -0.12, 0.26);
    const band = mesh(new THREE.BoxGeometry(0.62, 0.1, 0.2), std('#ffffff', { roughness: 0.45 }), f); band.position.set(0, 0.0, 0.25); band.rotation.x = -0.25;
    const sole = mesh(new THREE.BoxGeometry(0.6, 0.12, 1.15), std('#f4f1e8', { roughness: 0.6 }), f); sole.position.set(0, -0.33, 0.24);
    const sock = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.2, 14), std('#ffffff', { roughness: 0.6 }), f); sock.position.y = 0.1; void sx;
  };
}
function boot(f) {
  const b = mesh(new THREE.SphereGeometry(0.3, 16, 12), std('#17171c', { roughness: 0.35, metalness: 0.2 }), f); b.scale.set(0.95, 0.75, 1.85); b.position.set(0, -0.1, 0.25);
  const top = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 14), std('#17171c', { roughness: 0.35 }), f); top.position.y = 0.12;
  const sole = mesh(new THREE.BoxGeometry(0.52, 0.1, 1.05), std('#4a4a52', { roughness: 0.6 }), f); sole.position.set(0, -0.3, 0.25);
}
// a head group's face proxy: the shapes the Alti sheet wraps (baked into the head's own frame)
function proxyOf(c, parts) { const gs = parts.map(([g, x, y, z, sx = 1, sy = 1, sz = 1]) => g.clone().scale(sx, sy, sz).translate(x, y, z)); c.faceProxy = gs.map((g) => new THREE.Mesh(g, std('#fff'))); c.faceProxy.forEach((m) => { m.visible = false; c.head.add(m); }); }

export function speedster() {   // the blue hedgehog parody (about 4.4 tall)
  const blue = std('#1f4fd8', { roughness: 0.62 }), peach = std('#f2c08e', { roughness: 0.6 }), white = std('#fbfbfb', { roughness: 0.5 });
  const c = rig({ hipY: 1.95, neckY: 1.25, shX: 0.52, shY: 1.0, ua: 0.62, fa: 0.6, armR: 0.11, handR: 0.27, th: 0.78, sh: 0.78, hipX: 0.24, legR: 0.13, soleD: 0.45,
    sleeve: peach, glove: white, cuff: white, legM: blue, shoe: sneaker() });
  // torso: a slim blue body, a peach belly
  const b = mesh(new THREE.SphereGeometry(0.62, 24, 18), blue, c.torso); b.scale.set(0.95, 1.12, 0.8); b.position.y = 0.55;
  const belly = mesh(new THREE.SphereGeometry(0.5, 20, 14), peach, c.torso); belly.scale.set(0.82, 1.0, 0.55); belly.position.set(0, 0.45, 0.24);
  // head: a big blue sphere, a peach muzzle, a black nose, ears, quills sweeping back
  const HR = 1.0; const hd = mesh(new THREE.SphereGeometry(HR, 36, 26), blue, c.head); hd.position.y = 0.95;
  const mz = mesh(new THREE.SphereGeometry(0.58, 28, 20), peach, c.head); mz.scale.set(1.15, 0.72, 0.7); mz.position.set(0, 0.62, 0.66);
  const eyeP = mesh(new THREE.SphereGeometry(0.52, 24, 18), peach, c.head); eyeP.scale.set(1.25, 0.82, 0.55); eyeP.position.set(0, 1.08, 0.66);   // the pale eye patch
  const nose = mesh(new THREE.SphereGeometry(0.13, 14, 10), std('#101014', { roughness: 0.25 }), c.head); nose.scale.set(1.25, 0.85, 1); nose.position.set(0, 0.84, 1.08);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.3, 0.7, 14), blue, c.head); ear.position.set(s * 0.6, 1.8, -0.1); ear.rotation.set(-0.25, 0, s * -0.45);
    const inner = mesh(new THREE.ConeGeometry(0.17, 0.45, 12), peach, c.head); inner.position.set(s * 0.6, 1.74, 0.03); inner.rotation.set(-0.25, 0, s * -0.45);
  }
  const quills = [[0, 1.55, -0.55, -1.9, 0, 1.25], [0.55, 1.2, -0.6, -2.1, 0.55, 1.1], [-0.55, 1.2, -0.6, -2.1, -0.55, 1.1], [0.42, 0.62, -0.62, -2.5, 0.4, 1.0], [-0.42, 0.62, -0.62, -2.5, -0.4, 1.0], [0, 0.3, -0.55, -2.8, 0, 0.9]];
  for (const [x, y, z, rx, rz, L] of quills) { const q = mesh(new THREE.ConeGeometry(0.4, L * 1.5, 14), blue, c.head); q.position.set(x, y, z - 0.35); q.rotation.set(rx, 0, rz); }
  for (const s of [-1, 1]) { const q = mesh(new THREE.ConeGeometry(0.25, 0.9, 10), blue, c.torso); q.position.set(s * 0.25, 0.7, -0.55); q.rotation.set(-2.2, 0, s * 0.3); }
  proxyOf(c, [[new THREE.SphereGeometry(HR, 36, 26), 0, 0.95, 0], [new THREE.SphereGeometry(0.58, 28, 20), 0, 0.62, 0.66, 1.15, 0.72, 0.7], [new THREE.SphereGeometry(0.52, 24, 18), 0, 1.08, 0.66, 1.25, 0.82, 0.55]]);
  c.headH = 1.0; return c;
}

// the moustache: two big bushy lobes of strands sweeping out and up (k scales it)
export function moustache(k = 1, seed = 1) {
  const g = new THREE.Group();
  const ms = ['#e0601c', '#cc4c14', '#f07a2a', '#b8400f'].map((c) => std(c, { roughness: 0.75 }));
  const core = mesh(new THREE.SphereGeometry(0.42 * k, 18, 12), ms[1], g); core.scale.set(1.5, 0.6, 0.7);
  for (const s of [-1, 1]) for (let i = 0; i < 70; i++) {
    const u = R(seed * 100 + i * 3 + (s > 0 ? 7 : 0)), v = R(seed * 50 + i * 5 + 1), w = R(i * 9.1 + seed);
    const len = (0.8 + 1.1 * u) * k, r = (0.1 + 0.09 * v) * k;
    const st = mesh(new THREE.SphereGeometry(r * 1.9, 9, 7), ms[i % 4], g); st.scale.set(1, len / (r * 3.8), 0.75);
    // strands start near the middle and point outward, fanning up and down; the outer ones curl up
    const ang = (v - 0.5) * 0.75 + 0.12 + 0.25 * u * u, base = (0.1 + 0.35 * w) * k;
    st.position.set(s * (base + len * 0.45 * Math.cos(ang)), len * 0.45 * Math.sin(ang) - 0.05 * k, (0.05 - 0.2 * R(i + 3)) * k);
    st.rotation.set(0, 0, s * (-Math.PI / 2 + ang * 0.9));
  }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}
export function doctor() {   // the round red-coated scientist (about 6 tall)
  const red = std('#d81e22', { roughness: 0.5 }), black = std('#17171c', { roughness: 0.45 }), white = std('#fbfbfb', { roughness: 0.5 }), skin = std('#f3c3a0', { roughness: 0.55 }), gold = std('#f2b21c', { roughness: 0.4, metalness: 0.3 });
  const c = rig({ hipY: 2.0, neckY: 2.55, shX: 1.12, shY: 1.75, ua: 0.85, fa: 0.8, armR: 0.17, handR: 0.33, th: 0.82, sh: 0.82, hipX: 0.45, legR: 0.1, soleD: 0.4,
    sleeve: red, glove: white, cuff: gold, legM: black, shoe: boot });
  // the egg body: a red coat, a black waistband, white stripes, gold buttons
  const body = mesh(new THREE.SphereGeometry(1.25, 32, 24), red, c.torso); body.scale.set(1.0, 1.15, 0.92); body.position.y = 1.2;
  const pants = mesh(new THREE.SphereGeometry(1.1, 28, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), black, c.torso); pants.scale.set(1.05, 1.0, 0.95); pants.position.y = 1.3;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const st = mesh(new THREE.BoxGeometry(0.55, 0.09, 0.2), white, c.torso); const y = 1.45 + i * 0.28; st.position.set(s * 0.62, y, 1.0 - i * 0.05); st.rotation.y = s * 0.45; }
  const zip = mesh(new THREE.BoxGeometry(0.06, 1.3, 0.05), std('#b8b8c0', { metalness: 0.6, roughness: 0.3 }), c.torso); zip.position.set(0, 1.4, 1.12); zip.rotation.x = -0.08;
  for (let i = 0; i < 3; i++) { const bt = mesh(new THREE.SphereGeometry(0.08, 10, 8), gold, c.torso); bt.position.set(0.22, 1.25 + i * 0.3, 1.1); }
  const collar = mesh(new THREE.TorusGeometry(0.55, 0.14, 8, 24), red, c.torso); collar.rotation.x = Math.PI / 2; collar.position.y = 2.42;
  // the bald head, a big nose, goggles up on the forehead
  const hd = mesh(new THREE.SphereGeometry(0.85, 32, 24), skin, c.head); hd.scale.set(1, 1.08, 1); hd.position.y = 0.72;
  const nose = mesh(new THREE.SphereGeometry(0.27, 18, 14), std('#f0a888', { roughness: 0.5 }), c.head); nose.position.set(0, 0.6, 0.86); nose.scale.set(1, 0.9, 0.9);
  const band = mesh(new THREE.TorusGeometry(0.86, 0.06, 8, 40), black, c.head); band.position.y = 1.2; band.rotation.x = Math.PI / 2 - 0.3; band.scale.set(1, 1.03, 1);
  for (const s of [-1, 1]) { const rim = mesh(new THREE.TorusGeometry(0.2, 0.07, 10, 22), std('#9aa0aa', { metalness: 0.7, roughness: 0.3 }), c.head); rim.position.set(s * 0.27, 1.38, 0.66); rim.rotation.x = -0.6;
    const lens = mesh(new THREE.CircleGeometry(0.17, 22), std('#4ad0ff', { roughness: 0.1, metalness: 0.3, emissive: '#1a7aa8', emissiveIntensity: 0.3 }), c.head); lens.position.set(s * 0.27, 1.39, 0.69); lens.rotation.x = -0.6; }
  c.stache = moustache(0.8, 3); c.stache.position.set(0, 0.3, 0.9); c.head.add(c.stache);
  c.stacheHome = { p: c.stache.position.clone(), s: 1 };
  proxyOf(c, [[new THREE.SphereGeometry(0.85, 32, 24), 0, 0.72, 0, 1, 1.08, 1]]);
  c.headH = 0.72; return c;
}
export function baby() {   // the doctor's baby: a big bald head, a red onesie (about 2.4 tall)
  const red = std('#d81e22', { roughness: 0.55 }), skin = std('#f6cbab', { roughness: 0.55 }), white = std('#fbfbfb', { roughness: 0.5 }), gold = std('#f2b21c', { roughness: 0.4, metalness: 0.3 });
  const c = rig({ hipY: 0.62, neckY: 0.78, shX: 0.4, shY: 0.6, ua: 0.28, fa: 0.26, armR: 0.1, handR: 0.15, th: 0.28, sh: 0.25, hipX: 0.18, legR: 0.11, soleD: 0.12,
    sleeve: red, glove: skin, legM: red, shoe: (f) => { const b = mesh(new THREE.SphereGeometry(0.16, 12, 10), skin, f); b.scale.set(1, 0.7, 1.4); b.position.set(0, -0.04, 0.06); } });
  const body = mesh(new THREE.SphereGeometry(0.48, 24, 18), red, c.torso); body.scale.set(1, 1.1, 0.9); body.position.y = 0.36;
  for (let i = 0; i < 2; i++) { const bt = mesh(new THREE.SphereGeometry(0.05, 8, 6), gold, c.torso); bt.position.set(0, 0.32 + i * 0.2, 0.43); }
  const col = mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), white, c.torso); col.rotation.x = Math.PI / 2; col.position.y = 0.76;
  const hd = mesh(new THREE.SphereGeometry(0.62, 30, 22), skin, c.head); hd.position.y = 0.5;
  const nose = mesh(new THREE.SphereGeometry(0.11, 12, 10), std('#f0a888', { roughness: 0.5 }), c.head); nose.position.set(0, 0.44, 0.62);
  c.stache = moustache(0.32, 7); c.stache.position.set(0, 0.32, 0.6); c.head.add(c.stache);
  proxyOf(c, [[new THREE.SphereGeometry(0.62, 30, 22), 0, 0.5, 0]]);
  c.headH = 0.5; return c;
}

// the cardboard box the baby is found in: open flaps, tape, a blanket inside
export function cardboardBox() {
  const g = new THREE.Group();
  const tx = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#b98a52'; x.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '90,60,30' : '220,180,120'},0.08)`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 1 + 40 * R(k + 3), 1.5); }
    x.fillStyle = 'rgba(80,50,20,0.25)'; x.fillRect(0, h * 0.48, w, 6); x.fillStyle = 'rgba(60,40,20,0.55)'; x.font = '700 40px Arial'; x.fillText('THIS SIDE UP', 40, 120); x.fillText('↑ ↑', 380, 120); });
  const m = std('#ffffff', { map: tx, roughness: 0.85, side: THREE.DoubleSide });
  const Wd = 2.6, H = 1.45, D = 2.4;
  const wall = (w, h, x, y, z, ry) => { const p = mesh(new THREE.BoxGeometry(w, h, 0.06), m, g); p.position.set(x, y, z); p.rotation.y = ry; return p; };
  wall(Wd, H, 0, H / 2, D / 2, 0); wall(Wd, H, 0, H / 2, -D / 2, 0); wall(D, H, Wd / 2, H / 2, 0, Math.PI / 2); wall(D, H, -Wd / 2, H / 2, 0, Math.PI / 2);
  mesh(new THREE.BoxGeometry(Wd, 0.06, D), m, g).position.y = 0.03;
  // flaps hinged at the top edges, open outward
  const flap = (w, d, x, z, ax, ang) => { const p = new THREE.Group(); p.position.set(x, H, z); g.add(p); const f = mesh(new THREE.BoxGeometry(ax === 'x' ? w : 0.06, 0.06, ax === 'x' ? 0.06 : d), m, p); void f;
    const ff = p.children[0]; ff.geometry = new THREE.BoxGeometry(ax === 'x' ? w : d * 0.95, 0.06, ax === 'x' ? d * 0.95 : w).translate(0, 0, 0); return { p, ang }; };
  void flap;
  for (const [x, z, ry, ang] of [[0, D / 2, 0, -0.5], [0, -D / 2, Math.PI, -0.3], [Wd / 2, 0, Math.PI / 2, -0.7], [-Wd / 2, 0, -Math.PI / 2, -0.45]]) {
    const p = new THREE.Group(); p.position.set(x, H, z); p.rotation.y = ry; g.add(p);
    const w = Math.abs(ry % Math.PI) < 0.1 ? Wd : D, f = mesh(new THREE.BoxGeometry(w, 0.05, 1.05), m, p); f.position.z = 0.52; p.rotation.x = 0; p.children[0].parent.rotateX(ang * -1 + 0); p.rotateX(Math.PI * 0 + ang);
  }
  const tape = mesh(new THREE.BoxGeometry(0.4, 0.02, D + 0.05), std('#d8c49a', { roughness: 0.3, transparent: true, opacity: 0.85 }), g); tape.position.y = 0.065;
  const bl = mesh(new THREE.SphereGeometry(1.0, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#cfd8f5', { roughness: 0.9 }), g); bl.scale.set(1.2, 0.35, 1.1); bl.position.y = 0.06;
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.H = H; return g;
}
