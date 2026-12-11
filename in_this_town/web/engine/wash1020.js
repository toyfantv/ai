// ep1020 (OddTilt remake "How you invented the washing machine!", YouTube Short epl5fHH4Ozw): the set kit.
//   leopardTex()        a tan hide with dark leopard rosettes (the cast's outfits)
//   briefs()            the white briefs with a blue waistband: the band's centre at the origin, the body hanging down -y, the
//                       front toward +z. .band (the band's half-width .hw), .wet(k) darkens / blues it
//   stink(n)            green wavy stink lines: .set(t, k) (k 0..1 how strong), a Group placed above the smelly thing
//   bird()              a round blue bird: .set(flap, dead) (dead: wings out, X eyes)
//   washboard()         a wooden frame with a ridged board; its scrub face toward +z, the bottom at y 0
//   washer()            the barrel washer: an A-frame stand, the drum (.drum spins about x) with hoops, the hatch (+x end cap) with
//                       the briefs inside (.inner), holes (.holes[i]), the crank on the -x end (.crank, .grip), the teal motor
//                       (.motor), the concrete block in the stand (.block). .AX = the axle height
//   washingMachine()    a white front-loader (its door toward +z, the bottom at y 0); .door glass shows the briefs
//   river(scene, o)     a strip of shallow water across the plain along x: { y, z0, z1, inside(x, z) }
// Units: studs (S = 3.4 a metre). Everything is set from t by the episode.
import * as THREE from 'three';
import { v3, rng } from './core.js';
import { canvasTex } from './props.js';
import { barkMat } from './forest.js';

const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };

export function leopardTex(seed = 3) {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(seed); c.fillStyle = '#c99a5a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(150,100,50,0.18)' : 'rgba(235,200,140,0.16)'; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 6, 1 + r() * 3, r() * 3, 0, 7); c.fill(); }
    // rosettes: a broken dark ring round a slightly darker centre (tiled: drawn at the wrap too)
    for (let i = 0; i < 46; i++) {
      const x0 = r() * w, y0 = r() * h, s = 14 + r() * 14, rot = r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        const x = x0 + dx, y = y0 + dy; if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue;
        c.save(); c.translate(x, y); c.rotate(rot);
        c.fillStyle = '#a8703a'; c.beginPath(); c.ellipse(0, 0, s * 0.7, s * 0.55, 0, 0, 7); c.fill();
        c.fillStyle = '#2a170c'; const n = 3 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + r() * 0.4, sp = 0.7 + r() * 0.5; c.beginPath(); c.ellipse(Math.cos(a + sp / 2) * s * 0.85, Math.sin(a + sp / 2) * s * 0.7, s * 0.42, s * 0.2, a + sp / 2 + Math.PI / 2, 0, 7); c.fill(); }
        c.restore();
      }
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = '#2a170c'; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 5, 2 + r() * 4, r() * 3, 0, 7); c.fill(); }
  });
}

// ---------------- the briefs ----------------
export function briefs(scale = 1, worn = false) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.62, side: THREE.DoubleSide });
  const blue = new THREE.MeshStandardMaterial({ color: '#8ec2ec', roughness: 0.5, side: THREE.DoubleSide });
  const R = 0.82 * scale, H = 1.25 * scale;
  // the body: a lathe tapering to the gusset, squashed front to back, the leg openings as a scalloped rim near the bottom
  const prof = []; for (let i = 0; i <= 18; i++) { const u = i / 18; prof.push(new THREE.Vector2(worn ? R * (1 - 0.06 * u) : R * (1 - 0.62 * Math.pow(u, 1.25)) + 0.01, -u * (worn ? H * 0.5 : H))); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 40), white); body.scale.z = 0.62; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const gus = new THREE.Mesh(new THREE.SphereGeometry(R * 0.39, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white); gus.position.y = -H; gus.scale.set(1, 0.35, 0.62); gus.castShadow = true; if (!worn) g.add(gus);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.02, 0.24 * scale, 40, 1, true), blue); band.position.y = -0.1 * scale; band.scale.z = 0.62; band.castShadow = true; g.add(band);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.035 * scale, 6, 40), blue); lip.rotation.x = Math.PI / 2; lip.scale.y = 0.62; g.add(lip);   // scale y: the torus's own y is the world z after the rotation
  g.band = band; g.hw = R; g.depth = R * 0.62; g.H = worn ? H * 0.5 : H; g.worn = worn;
  const base = [white.color.clone(), blue.color.clone()];
  g.wet = (k) => { white.color.copy(base[0]).lerp(new THREE.Color('#bcd6e6'), k); blue.color.copy(base[1]).lerp(new THREE.Color('#5d9ccc'), k); white.roughness = 0.62 - 0.4 * k; };
  return g;
}

// ---------------- the stink lines ----------------
export function stink(n = 4) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#b5dc5a', emissive: '#7eb028', emissiveIntensity: 0.55, roughness: 0.5 });
  g.lines = [];
  for (let i = 0; i < n; i++) {
    const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push(v3(Math.sin(u * Math.PI * 3.2) * 0.16, u * 1.9, 0)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045, 6, false), mat); m.frustumCulled = false; g.add(m); g.lines.push(m);
  }
  g.set = (t, k) => {
    g.visible = k > 0.01;
    g.lines.forEach((m, i) => { const ph = (t * 0.55 + i / n) % 1; const a = (i / n - 0.5) * 1.4;
      m.position.set(Math.sin(a) * 0.7, ph * 1.4 - 0.1, Math.cos(a) * 0.15); m.rotation.y = a; m.rotation.z = Math.sin(t * 2.3 + i) * 0.12;
      const s = k * Math.sin(Math.PI * ph); m.scale.set(1 + 0.2 * Math.sin(t * 4 + i), Math.max(1e-3, s), 1); m.visible = s > 0.03; });
  };
  return g;
}

// ---------------- the bird ----------------
export function bird() {
  const g = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: '#4f9be6', roughness: 0.5 }), belly = new THREE.MeshStandardMaterial({ color: '#cfe6fb', roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), blue); body.scale.set(0.8, 0.75, 1.15); body.castShadow = true; g.add(body);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), belly); bl.position.set(0, -0.12, 0.12); bl.scale.set(0.7, 0.6, 0.95); g.add(bl);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), blue); head.position.set(0, 0.32, 0.5); head.castShadow = true; g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#f2a531', roughness: 0.5 })); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.3, 0.84); g.add(beak);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4), blue); tail.rotation.x = -Math.PI / 2 - 0.3; tail.scale.set(1.4, 1, 0.3); tail.position.set(0, 0.05, -0.65); g.add(tail);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.3 });
  const eyes = [], xs = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM); e.position.set(s * 0.22, 0.4, 0.72); g.add(e); eyes.push(e);
    const x = new THREE.Group(); for (const r of [0.8, -0.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.03), eyeM); b.rotation.z = r; x.add(b); } x.position.set(s * 0.24, 0.4, 0.73); x.rotation.y = s * 0.5; g.add(x); xs.push(x);
  }
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.36, 0.12, 0.05); const w = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8), blue); w.scale.set(1.2, 0.12, 0.6); w.position.x = s * 0.5; w.castShadow = true; p.add(w); g.add(p); p.s = s; return p; });
  g.set = (flap, dead = false) => { wings.forEach((p) => { p.rotation.z = p.s * (dead ? -0.15 : flap); }); eyes.forEach((e) => { e.visible = !dead; }); xs.forEach((x) => { x.visible = dead; }); };
  g.set(0); return g;
}

// ---------------- the washboard ----------------
export function washboard() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#a07548', roughness: 0.8 }), pale = new THREE.MeshStandardMaterial({ color: '#c99a66', roughness: 0.75 });
  const W = 2.3, H = 2.6;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.22), wood); p.position.set(s * W / 2, H / 2, 0); p.castShadow = true; g.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.32, 0.3), wood); top.position.set(0, H - 0.05, 0); top.castShadow = true; g.add(top);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.68, 0.08), pale); back.position.set(0, H * 0.48, -0.05); back.castShadow = true; g.add(back);
  const rg = new THREE.CylinderGeometry(0.07, 0.07, W - 0.05, 10);
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(rg, pale); m.rotation.z = Math.PI / 2; m.position.set(0, H * 0.18 + i * (H * 0.6 / 11), 0.02); m.castShadow = true; g.add(m); }
  g.H = H; g.W = W; return g;
}

// ---------------- the barrel washer ----------------
export function washer() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#94693f', roughness: 0.82 }), stave = new THREE.MeshStandardMaterial({ map: rep(staveTex(), 1, 1), roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: '#8b97a6', roughness: 0.35, metalness: 0.7 });
  const L = 3.4, R = 1.55, AX = 2.9; g.AX = AX; g.L = L; g.R = R;
  // the stand: an A-frame at each end, two base rails, a cross brace
  const seg = (a, b, r, parent = g, m = wood) => { const len = a.distanceTo(b), s = new THREE.Mesh(new THREE.BoxGeometry(r, len, r), m); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); s.castShadow = true; s.receiveShadow = true; parent.add(s); return s; };
  for (const sx of [-1, 1]) { const x = sx * (L / 2 + 0.35); seg(v3(x, 0.15, -1.5), v3(x, AX, 0), 0.26); seg(v3(x, 0.15, 1.5), v3(x, AX, 0), 0.26); seg(v3(x, 0.9, -1.05), v3(x, 0.9, 1.05), 0.2);
    const bear = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 14), wood); bear.rotation.z = Math.PI / 2; bear.position.set(x, AX, 0); bear.castShadow = true; g.add(bear); }
  for (const sz of [-1, 1]) seg(v3(-(L / 2 + 0.35), 0.15, sz * 1.5), v3(L / 2 + 0.35, 0.15, sz * 1.5), 0.28);
  // the drum: bulging staves, two hoops, end caps, the hatch on the +x cap
  const d = new THREE.Group(); d.position.set(0, AX, 0); g.add(d); g.drum = d;
  const prof = []; for (let i = 0; i <= 16; i++) { const u = i / 16 - 0.5; prof.push(new THREE.Vector2(R * (0.86 + 0.14 * Math.cos(u * Math.PI)), u * L)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), stave); body.rotation.z = -Math.PI / 2; body.castShadow = true; body.receiveShadow = true; d.add(body);
  for (const hx of [-0.3, 0.3]) { const h = new THREE.Mesh(new THREE.TorusGeometry(R * (0.86 + 0.14 * Math.cos(hx * Math.PI)) + 0.02, 0.055, 8, 48), metal); h.rotation.y = Math.PI / 2; h.position.x = hx * L; d.add(h); }
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 40), new THREE.MeshStandardMaterial({ map: rep(staveTex(), 1, 1), roughness: 0.75 })); c.rotation.y = sx * Math.PI / 2; c.position.x = sx * L / 2; d.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.86, 0.06, 8, 40), metal); rim.rotation.y = Math.PI / 2; rim.position.x = sx * L / 2; d.add(rim); }
  // the hatch: a dark round window on the +x cap with the briefs crumpled inside
  { const hz = new THREE.Group(); hz.position.set(L / 2 + 0.01, 0, 0); hz.rotation.y = Math.PI / 2; d.add(hz); g.hatch = hz;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 1 })); hz.add(hole);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 8, 32), metal); hz.add(ring);
    const inner = new THREE.Group(); inner.position.z = 0.02; hz.add(inner); g.inner = inner;
    const w = new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.6 }), bl = new THREE.MeshStandardMaterial({ color: '#8ec2ec', roughness: 0.5 });
    const lump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), w); lump.scale.set(1.1, 0.75, 0.2); inner.add(lump);
    const bb = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 20, 4), bl); bb.scale.set(1.3, 0.8, 0.4); bb.position.set(0.05, 0.12, 0.06); inner.add(bb);
    const foam = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#cfe8ff', emissiveIntensity: 0.15 });
    g.suds = []; const r = rng(31); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 + r() * 0.1, 10, 8), foam); const a = r() * 6.28, rr = r() * 0.45; s.position.set(Math.cos(a) * rr, Math.sin(a) * rr - 0.15, 0.05); s.scale.z = 0.5; inner.add(s); g.suds.push(s); } }
  // the holes: dark discs in a lattice over the staves (children of the drum, popped in by the episode)
  g.holes = [];
  { const hm = new THREE.MeshStandardMaterial({ color: '#1a120c', roughness: 1 }), hg = new THREE.CircleGeometry(0.13, 14);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 14; k++) { const x = (i - 2.5) / 5 * L * 0.82, a = k / 14 * Math.PI * 2 + (i % 2) * Math.PI / 14, rr = R * (0.86 + 0.14 * Math.cos((x / L) * Math.PI)) + 0.012;
      if (Math.abs(x) < 0.08 * L + 0.2 && Math.abs(Math.abs(x) - 0.3 * L) < 0.2) continue;
      const m = new THREE.Mesh(hg, hm); m.position.set(x, Math.cos(a) * rr, Math.sin(a) * rr); m.lookAt(v3(x, Math.cos(a) * rr * 2, Math.sin(a) * rr * 2)); m.visible = false; d.add(m); g.holes.push({ m, x, a }); } }
  // the crank on the -x end: an arm and a handle (turns with the drum)
  { const c = new THREE.Group(); c.position.set(-(L / 2 + 0.35), AX, 0); g.add(c); g.crank = c;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 10), metal); shaft.rotation.z = Math.PI / 2; shaft.position.x = -0.3; c.add(shaft);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.2), wood); arm.position.set(-0.7, 0.38, 0); arm.castShadow = true; c.add(arm);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 10), wood); hd.rotation.z = Math.PI / 2; hd.position.set(-1.0, 0.76, 0); hd.castShadow = true; c.add(hd);
    g.grip = v3(-1.2, 0.76, 0); }
  // the motor (replaces the crank): a teal ribbed can on a little cradle, a yellow terminal box
  { const m = new THREE.Group(); m.position.set(-(L / 2 + 0.35) - 1.1, AX, 0); g.add(m); g.motor = m;
    const teal = new THREE.MeshStandardMaterial({ color: '#33b7c9', roughness: 0.35, metalness: 0.25 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 32), teal); can.rotation.z = Math.PI / 2; can.castShadow = true; m.add(can);
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.05, 6, 32), teal); f.rotation.y = Math.PI / 2; f.position.x = -0.6 + i * 0.2; m.add(f); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 32), metal); cap.rotation.z = Math.PI / 2; cap.position.x = -0.8; m.add(cap);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.55), new THREE.MeshStandardMaterial({ color: '#f2c531', roughness: 0.5 })); box.position.set(0, 1.12, 0); box.castShadow = true; m.add(box);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, AX - 0.85, 0.9), wood); foot.position.set(0, -(AX - 0.85) / 2 - 0.85, 0); foot.castShadow = true; m.add(foot);
    const axl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10), metal); axl.rotation.z = Math.PI / 2; axl.position.x = 1.05; m.add(axl);
    g.plug = v3(-0.6, 1.3, 0); }
  // the concrete block bolted into the stand (between the rails, under the drum)
  { const b = new THREE.Mesh(new THREE.BoxGeometry(L + 0.2, 0.9, 2.2), new THREE.MeshStandardMaterial({ map: rep(concreteTex(), 2, 1), roughness: 0.95 })); b.position.set(0, 0.46, 0); b.castShadow = true; b.receiveShadow = true; g.add(b); g.block = b;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const bo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 6), metal); bo.position.set(sx * (L / 2 - 0.2), 0.95, sz * 0.8); b.add(bo); bo.position.sub(b.position); } }
  return g;
}

export function washingMachine() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.32, metalness: 0.05 }), chrome = new THREE.MeshStandardMaterial({ color: '#c9d0d8', roughness: 0.18, metalness: 0.9 });
  const W = 3.4, H = 3.9, D = 3.3;
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), white); box.position.y = H / 2; box.castShadow = true; box.receiveShadow = true; g.add(box);
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.08, D + 0.04), new THREE.MeshStandardMaterial({ color: '#e6e8eb', roughness: 0.4 })); top.position.y = H; g.add(top);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.62, 0.06), new THREE.MeshStandardMaterial({ color: '#e1e4e8', roughness: 0.35 })); panel.position.set(0, H - 0.42, D / 2 + 0.02); g.add(panel);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 24), chrome); knob.rotation.x = Math.PI / 2; knob.position.set(0.95, H - 0.42, D / 2 + 0.1); g.add(knob);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.26), new THREE.MeshStandardMaterial({ color: '#16222c', emissive: '#4fd0ff', emissiveIntensity: 0.35, roughness: 0.2 })); scr.position.set(-0.1, H - 0.42, D / 2 + 0.06); g.add(scr);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), chrome); b.position.set(-1.25 + i * 0.25, H - 0.42, D / 2 + 0.07); g.add(b); }
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.05), new THREE.MeshStandardMaterial({ color: '#eceef1', roughness: 0.35 })); drawer.position.set(-1.05, H - 0.42, D / 2 + 0.04); g.add(drawer);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.14, 14, 48), chrome); ring.position.set(0, 1.62, D / 2 + 0.06); g.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40), new THREE.MeshStandardMaterial({ color: '#4b6a80', roughness: 0.08, metalness: 0.3 })); glass.position.set(0, 1.62, D / 2 + 0.03); g.add(glass);
  // the briefs inside, against the glass
  { const w = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshStandardMaterial({ color: '#e8eef3', roughness: 0.6 })); w.scale.set(1.2, 0.7, 0.15); w.position.set(0.05, 1.45, D / 2 + 0.035); g.add(w);
    const bb = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 20, 4), new THREE.MeshStandardMaterial({ color: '#8ec2ec', roughness: 0.5 })); bb.scale.set(1.3, 0.8, 0.2); bb.position.set(0.1, 1.62, D / 2 + 0.04); g.add(bb); }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), chrome); handle.position.set(1.05, 1.62, D / 2 + 0.12); g.add(handle);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: '#d8dbe0', roughness: 0.4 })); kick.position.set(0, 0.2, D / 2 + 0.01); g.add(kick);
  g.W = W; g.H = H; g.D = D;
  return g;
}

// ---------------- the river ----------------
export function river(scene, { zc = 19, hw = 4.6, len = 900 } = {}) {
  const r = rng(17);
  // the water: light sky-blue, glossy, ripple-normalled; a muddy, sandy bank either side
  const nrm = canvasTex(512, 512, (c, w, h) => { c.fillStyle = 'rgb(128,128,255)'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 40; const gd = c.createRadialGradient(x, y, 0, x, y, s); gd.addColorStop(0, `rgba(${110 + r() * 40},${110 + r() * 40},255,0.6)`); gd.addColorStop(1, 'rgba(128,128,255,0)'); c.fillStyle = gd; c.beginPath(); c.ellipse(x, y, s, s * 0.4, 0, 0, 7); c.fill(); } });
  nrm.colorSpace = THREE.NoColorSpace;
  const wm = new THREE.MeshStandardMaterial({ color: '#86c8ea', roughness: 0.12, metalness: 0.0, normalMap: rep(nrm, 60, 2), normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.2 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(len, hw * 2, 1, 1), wm); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.06, zc); water.receiveShadow = true; scene.add(water);
  const sand = new THREE.MeshStandardMaterial({ map: rep(canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b39a6c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(120,96,64,0.4)', 'rgba(200,180,140,0.35)', 'rgba(140,120,80,0.3)'][i % 3]; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2, r() * 3, 0, 7); c.fill(); } }), 120, 1), roughness: 0.95 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.3, 1, 1), sand); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.04, zc + s * (hw + 0.6)); b.receiveShadow = true; scene.add(b); }
  const out = { y: 0.06, zc, hw, z0: zc - hw, z1: zc + hw, water, mat: wm, inside: (x, z) => Math.abs(z - zc) < hw + 1.4 };
  return out;
}

function staveTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(41); c.fillStyle = '#c08a52'; c.fillRect(0, 0, w, h);
    const n = 14; for (let k = 0; k < n; k++) { const x = k / n * w, cw = w / n; c.fillStyle = `hsl(${28 + r() * 8},${26 + r() * 10}%,${46 + r() * 12}%)`; c.fillRect(x, 0, cw, h);
      for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(90,55,25,${0.1 + r() * 0.2})`; c.lineWidth = 1 + r(); const xx = x + r() * cw; c.beginPath(); c.moveTo(xx, 0); c.bezierCurveTo(xx + (r() - 0.5) * 6, h * 0.3, xx + (r() - 0.5) * 6, h * 0.6, xx + (r() - 0.5) * 4, h); c.stroke(); }
      c.fillStyle = 'rgba(60,35,15,0.6)'; c.fillRect(x, 0, 2.5, h); }
  });
}
function concreteTex() {
  return canvasTex(256, 256, (c, w, h) => {
    const r = rng(5); c.fillStyle = '#b9b5ad'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(80,76,70,0.16)' : 'rgba(255,255,250,0.14)'; c.beginPath(); c.arc(r() * w, r() * h, 0.5 + r() * 2, 0, 7); c.fill(); }
  });
}
