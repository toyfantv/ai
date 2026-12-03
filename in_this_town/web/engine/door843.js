// ep843 (INV-043 "How You Invented the Revolving Door"): the sets and props built in code. Units are studs (3.4 a metre, a
// farm avatar ~5.3 tall). The lobby (marble floor, warm walls, the curtain-wall front at z = 0 with a 12-stud opening at
// x -6..6), the building's facade above it (the TOY FAN TOWER sign), the swing door, the vestibule's outer door set, the
// revolving door (drum glass, steel mullions, canopy, four wings on a shaft, rubber seals, breakaway hinges), the roof
// turboshaft with twin exhaust stacks, an ice block, the thermometer, the TOY FAN TV poster, a fireplace, a cocoa mug, a
// wrench, a drill, a magazine, and the snow / wind streaks (instanced, pure in t). Everything faces +z = the street.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';
import { marbleTex, textTex } from './pigeon806.js';

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
export const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = null) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; };
const ctex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };

// glass: a clear, slightly blue pane that never writes depth (no sorting holes), drawn after the opaque world
export const glassMat = (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#cfe8f5', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.0,
  clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4, ...o });
export const steel = () => std('#59626c', { metalness: 0.85, roughness: 0.32 });
export const DOOR = { R: 6.2, H: 9.2, OPEN: 6, WALL_H: 17 };   // the drum's radius, its glass height, the opening's half width

// ---------------- the lobby: floor, three walls, ceiling; the front wall is built by frontWall() ----------------
export function lobby({ W = 64, D = 46, H = 17 } = {}) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: 0.22, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -D / 2; fl.receiveShadow = true; g.add(fl);
  const wall = std('#e8dccb', { roughness: 0.8 }), wood = std('#7a4a2c', { roughness: 0.55 });
  box(W, H, 1, wall, 0, H / 2, -D - 0.5, g); box(1, H, D, wall, -W / 2 - 0.5, H / 2, -D / 2, g); box(1, H, D, wall, W / 2 + 0.5, H / 2, -D / 2, g);
  box(W + 2, 1, D + 1, std('#f3eee6'), 0, H + 0.5, -D / 2, g).castShadow = false;
  // walnut slats on the back wall, the gold TOY FAN TOWER letters
  for (let i = 0; i < 26; i++) box(0.7, 12, 0.5, wood, -19 + i * 1.52, 7.5, -D + 0.3, g);
  const lt = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.6), new THREE.MeshStandardMaterial({ map: textTex('TOY FAN TOWER', { w: 1400, h: 200, bg: null, ink: '#e6c068', size: 150 }), transparent: true, metalness: 0.8, roughness: 0.25, emissive: '#5a4210', emissiveIntensity: 0.5 }));
  lt.position.set(0, 14.6, -D + 0.6); g.add(lt);
  // skirting and a rug in front of the lounge
  box(W, 0.5, 0.3, wood, 0, 0.25, -D + 0.15, g);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), std('#9a3a34', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-20, 0.03, -16); rug.receiveShadow = true; g.add(rug);
  // ceiling pendants (warm)
  for (const [x, z] of [[-14, -12], [0, -12], [14, -12], [-14, -30], [0, -30], [14, -30]]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.6, 24), new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffd9a0', emissiveIntensity: 1.6 })); l.position.set(x, H - 2.6, z); g.add(l);
    box(0.08, 2.3, 0.08, std('#333'), x, H - 1.2, z, g); }
  return shadow(g);
}

// the front wall at z = 0: glass curtain panels with steel mullions from x = -W/2 to W/2, an opening of 2*OPEN at x = 0, and
// the facade above (stone, windows, the TOY FAN TOWER sign); `open` widens the opening (the drum is wider than the doors)
export function frontWall({ W = 64, H = 17, open = DOOR.OPEN, up = 70 } = {}) {
  const g = new THREE.Group(), gl = glassMat({ opacity: 0.14 }), st = steel();
  const panel = (x0, x1) => { const w = x1 - x0, m = new THREE.Mesh(new THREE.PlaneGeometry(w, H - 1.2), gl); m.position.set((x0 + x1) / 2, (H - 1.2) / 2 + 0.6, 0); m.renderOrder = 5; g.add(m); };
  const n = 4;
  for (const s of [-1, 1]) { const a = open, b = W / 2; for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; panel(s * x0, s * x1); }
    for (let i = 0; i <= n; i++) { const x = s * (a + (b - a) * i / n); box(0.45, H, 0.6, st, x, H / 2, 0, g); } }
  box(W, 0.6, 0.7, st, 0, 0.3, 0, g); box(W, 1.2, 0.9, st, 0, H - 0.6, 0, g);
  box(2 * open, H - DOOR.H - 1.6, 0.9, st, 0, (H + DOOR.H + 0.4) / 2 + 0.6, 0, g);   // the transom over the door
  // the facade above: stone with window bands
  const win = ctex(512, 512, (x, w, h) => { x.fillStyle = '#c9b9a2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#93b6cf'); gr.addColorStop(1, '#4d6f8c'); x.fillStyle = gr; x.fillRect(i * w / 4 + 14, 60, w / 4 - 28, h - 160); x.fillStyle = '#6d5f4e'; x.fillRect(i * w / 4 + 8, h - 100, w / 4 - 16, 14); } }, [W / 16, 5]);
  const fac = box(W + 2, up, 2, new THREE.MeshStandardMaterial({ map: win, roughness: 0.85 }), 0, H + up / 2, 0.2, g);
  // the sign over the entrance
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.4), new THREE.MeshStandardMaterial({ map: textTex('TOY FAN TOWER', { w: 1400, h: 160, bg: '#1d2430', ink: '#ffd27a', size: 120 }), emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 }));
  sg.position.set(0, H + 2.6, 1.3); g.add(sg);
  box(W + 3, 0.8, 4, std('#e9e3da'), 0, H + 0.4, 1.2, g);   // a cornice (snow sits on it)
  g.facade = fac;
  return shadow(g);
}

// ---------------- the swing door (hinged at x = hingeX, closing across the opening); door.swing(a) rotates it ----------------
export function swingDoor(w = 6, h = DOOR.H, hingeSide = 1) {
  const g = new THREE.Group(), leaf = new THREE.Group(); g.add(leaf);
  const st = steel(), gl = glassMat({ opacity: 0.2 });
  const sx = -hingeSide;    // the leaf extends from the hinge toward the other side
  box(0.3, h, 0.35, st, sx * 0.15, h / 2, 0, leaf); box(0.3, h, 0.35, st, sx * (w - 0.15), h / 2, 0, leaf);
  box(w, 0.5, 0.35, st, sx * w / 2, 0.25, 0, leaf); box(w, 0.4, 0.35, st, sx * w / 2, h - 0.2, 0, leaf);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, h - 0.9), gl); p.position.set(sx * w / 2, h / 2 + 0.05, 0); p.renderOrder = 6; leaf.add(p);
  for (const z of [-0.45, 0.45]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 10), std('#c9ccd2', { metalness: 0.9, roughness: 0.2 })); bar.position.set(sx * (w - 0.9), 4.6, z); leaf.add(bar); }
  g.leaf = leaf; g.swing = (a) => { leaf.rotation.y = a; };
  g.handle = (z = 0.45) => { leaf.updateMatrixWorld(true); return leaf.localToWorld(v3(sx * (w - 0.9), 4.4, z)); };
  return shadow(g);
}

// ---------------- the vestibule: glass side walls and a roof from z = 0 to z = L (the outer door set at z = L) ----------------
export function vestibule(L = 10, w = DOOR.OPEN, h = DOOR.H + 1) {
  const g = new THREE.Group(), st = steel(), gl = glassMat({ opacity: 0.16 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L, h - 0.6), gl); p.rotation.y = Math.PI / 2; p.position.set(s * w, h / 2, L / 2); p.renderOrder = 5; g.add(p);
    box(0.4, h, 0.4, st, s * w, h / 2, L, g); box(0.35, 0.5, L, st, s * w, 0.25, L / 2, g); box(0.35, 0.5, L, st, s * w, h - 0.25, L / 2, g); }
  box(2 * w + 0.8, 0.6, L + 0.4, st, 0, h + 0.3, L / 2, g);
  box(2 * w, h - DOOR.H, 0.5, st, 0, (h + DOOR.H) / 2, L, g);
  return shadow(g);
}

// ---------------- the revolving door ----------------
// the drum: two curved glass walls (each `wallDeg` wide) on the ±x sides, the openings at ±z; steel mullions at the four
// arc ends (where a body leaving the drum must not touch), a floor disc and a canopy. rev.spin(a) turns the wing group.
export function revolvingDoor({ R0 = DOOR.R, H = DOOR.H, wallDeg = 100 } = {}) {
  const g = new THREE.Group(), st = steel(), gl = glassMat({ opacity: 0.17 });
  const wa = THREE.MathUtils.degToRad(wallDeg);
  g.mullions = [];
  g.walls = [];
  for (const c of [Math.PI / 2, -Math.PI / 2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, H - 0.8, 48, 1, true, c - wa / 2, wa), gl); w.position.y = H / 2; w.renderOrder = 6; g.add(w); g.walls.push(w);
    for (const e of [c - wa / 2, c + wa / 2]) { const m = box(0.42, H + 0.6, 0.42, st, R0 * Math.sin(e), (H + 0.6) / 2, R0 * Math.cos(e), g); g.mullions.push(m); }
    // a curved base and head rail
    for (const y of [0.25, H - 0.2]) { const rr = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.2, 6, 48, wa), st); rr.rotation.x = Math.PI / 2; rr.rotation.z = -(c - wa / 2) + Math.PI / 2 - wa; rr.position.y = y;
      // a torus arc starts at +x and runs counter-clockwise in its plane: place it on the wall's arc
      rr.rotation.set(-Math.PI / 2, 0, 0); const holder = new THREE.Group(); holder.rotation.y = c - wa / 2 - Math.PI / 2; holder.add(rr); g.add(holder); }
  }
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.3, R0 + 0.3, 0.12, 64), std('#3c4048', { metalness: 0.6, roughness: 0.35 })); fl.position.y = 0.06; fl.receiveShadow = true; g.add(fl);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.5, R0 + 0.5, 1.4, 64), st); can.position.y = H + 0.7; g.add(can);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.55, R0 + 0.55, 0.5, 64), std('#c9a24a', { metalness: 0.9, roughness: 0.25 })); band.position.y = H + 0.75; g.add(band);
  // the wings: four glass panes in steel frames on a shaft; seals (black rubber on the outer and bottom edges) and hinges hidden
  const wings = new THREE.Group(); g.add(wings); g.wings = wings; g.wingList = []; g.seals = []; g.hinges = [];
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, H + 0.4, 20), std('#c9ccd2', { metalness: 0.9, roughness: 0.2 })); shaft.position.y = (H + 0.4) / 2; wings.add(shaft);
  const wl = R0 - 0.28, wg = glassMat({ opacity: 0.22 }), seal = std('#141414', { roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const wing = new THREE.Group(); wing.rotation.y = i * Math.PI / 2; wings.add(wing);
    const leaf = new THREE.Group(); leaf.position.x = 0.38; wing.add(leaf);    // the breakaway hinge turns `leaf` about the shaft edge
    box(wl - 0.38, 0.35, 0.3, st, (wl - 0.38) / 2, 0.45, 0, leaf); box(wl - 0.38, 0.35, 0.3, st, (wl - 0.38) / 2, H - 0.3, 0, leaf);
    box(0.32, H - 0.3, 0.3, st, wl - 0.38 - 0.16, (H - 0.3) / 2 + 0.3, 0, leaf);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(wl - 0.8, H - 1.1), wg); p.position.set((wl - 0.38) / 2 - 0.1, H / 2 + 0.05, 0); p.renderOrder = 7; leaf.add(p);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 10), std('#c9ccd2', { metalness: 0.9, roughness: 0.2 })); bar.rotation.z = Math.PI / 2; bar.position.set((wl - 0.38) * 0.55, 4.4, 0.42); leaf.add(bar);
    const bar2 = bar.clone(); bar2.position.z = -0.42; leaf.add(bar2);
    // the seal strips (scaled in along the edge by sealK) and the hinge brackets
    const s1 = box(0.22, H - 0.5, 0.5, seal, wl - 0.38 + 0.05, (H - 0.5) / 2 + 0.25, 0, leaf); s1.scale.y = 0.001; s1.visible = false;
    const s2 = box(wl - 0.4, 0.22, 0.5, seal, (wl - 0.38) / 2, 0.22, 0, leaf); s2.scale.x = 0.001; s2.visible = false;
    g.seals.push(s1, s2);
    for (const y of [1.6, H - 1.6]) { const h = box(0.5, 0.9, 0.62, std('#d23b2a', { metalness: 0.5, roughness: 0.4 }), 0.1, y, 0, leaf); h.visible = false; g.hinges.push(h); }
    wing.leaf = leaf; g.wingList.push(wing);
  }
  // the spin blur: a translucent striped cylinder shown instead of the wings at high speed (no strobing, no double images)
  const blurTex = ctex(512, 64, (x, w, h) => { for (let i = 0; i < w; i++) { const a = 0.35 + 0.45 * Math.pow(Math.abs(Math.sin(i / w * Math.PI * 4)), 6); x.fillStyle = `rgba(220,240,255,${a})`; x.fillRect(i, 0, 1, h); } }, [1, 1]);
  g.blur = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.3, R0 - 0.3, H - 0.6, 64, 1, true), new THREE.MeshBasicMaterial({ map: blurTex, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, color: '#bfe6ff' }));
  g.blur.position.y = H / 2; g.blur.renderOrder = 8; g.add(g.blur);
  g.spin = (a) => { wings.rotation.y = a; };
  g.sealK = (k) => { g.seals.forEach((s, i) => { s.visible = k > 0.01; if (i % 2 === 0) s.scale.y = Math.max(0.001, k); else s.scale.x = Math.max(0.001, k); }); };
  return shadow(g);
}

// ---------------- the roof turboshaft: a nacelle with an intake, a gearbox down to the canopy and twin exhaust stacks ----------------
export function turboshaft() {
  const g = new THREE.Group(), metal = std('#7d858d', { metalness: 0.85, roughness: 0.3 }), dark = std('#2c3036', { metalness: 0.7, roughness: 0.4 }), yel = std('#f2b632', { roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 6.5, 28), metal); body.rotation.z = Math.PI / 2; body.position.y = 3.4; g.add(body);
  const intake = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.2, 1.2, 28, 1, true), dark); intake.rotation.z = Math.PI / 2; intake.position.set(-3.8, 3.4, 0); g.add(intake);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 20), std('#d9dde2', { metalness: 0.9, roughness: 0.2 })); cone.rotation.z = Math.PI / 2; cone.position.set(-4.2, 3.4, 0); g.add(cone); g.cone = cone;
  for (let i = 0; i < 5; i++) box(0.12, 3.6, 0.12, yel, -2 + i, 3.4, 1.75, g);
  box(3.2, 1.8, 3.2, dark, 0, 1.1, 0, g);                       // the gearbox onto the shaft
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 16), metal); col.position.y = 0.2; g.add(col);
  g.stacks = [];
  for (const z of [-1.0, 1.0]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, 4.4, 20, 1, true), std('#3a3530', { metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide })); s.position.set(3.2, 5.0, z * 1.15); s.rotation.z = -0.45; g.add(s);
    const tip = new THREE.Object3D(); tip.position.set(4.25, 7.0, z * 1.15); g.add(tip); g.stacks.push(tip); }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshStandardMaterial({ map: textTex('TFT-2000', { w: 512, h: 150, bg: '#f2b632', ink: '#1b1b1b', size: 100 }), roughness: 0.6 }));
  plate.position.set(0, 3.4, 1.72); g.add(plate);
  return shadow(g);
}

// exhaust flames: additive cones that flicker (pure in t), one per stack tip, pointing along `dir`
export function flames(n = 2) {
  const g = new THREE.Group(); g.list = [];
  for (let i = 0; i < n; i++) {
    const f = new THREE.Group();
    for (const [r, l, c, o] of [[0.75, 4.4, '#ff6a1a', 0.55], [0.5, 3.2, '#ffb347', 0.75], [0.28, 2.2, '#fff4c8', 0.95]]) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 18, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      m.position.y = l / 2; m.rotation.x = Math.PI; m.userData.noAO = true; f.add(m); }
    g.add(f); g.list.push(f);
  }
  g.set = (t, k, tips, dir) => { g.visible = k > 0.01; g.list.forEach((f, i) => { if (!tips[i]) return; tips[i].updateMatrixWorld(true); f.position.copy(tips[i].getWorldPosition(v3()));
    f.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); const fl = 0.8 + 0.25 * Math.sin(t * 47 + i * 2) + 0.15 * Math.sin(t * 83 + i); f.scale.set(k * (0.9 + 0.1 * Math.sin(t * 61 + i)), k * fl * 1.6, k * (0.9 + 0.1 * Math.sin(t * 61 + i))); }); };
  return g;
}

// ---------------- the ice block (toon frost round a body): an icy box with cracks and a frost rim ----------------
export function iceBlock(w = 4.2, h = 7.0, d = 3.4) {
  const g = new THREE.Group();
  const tex = ctex(256, 512, (x, W2, H2) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W2, H2);
    x.strokeStyle = 'rgba(150,200,235,0.9)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); let px = R(i) * W2, py = R(i + 7) * H2; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R(i * 5 + k) - 0.5) * 120; py += (R(i * 3 + k + 1) - 0.5) * 160; x.lineTo(px, py); } x.stroke(); }
    const gr = x.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(200,230,250,0)'); x.fillStyle = gr; x.fillRect(0, 0, W2, H2 * 0.25); });
  const m = new THREE.MeshPhysicalMaterial({ color: '#a9dcf7', map: tex, transparent: true, opacity: 0.42, roughness: 0.15, clearcoat: 1, depthWrite: false, emissive: '#2a6d9a', emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 3, 2), m); b.position.y = h / 2;
  const P = b.geometry.attributes.position; for (let i = 0; i < P.count; i++) { P.setX(i, P.getX(i) * (1 + (R(i) - 0.5) * 0.08)); P.setZ(i, P.getZ(i) * (1 + (R(i + 3) - 0.5) * 0.08)); }
  b.geometry.computeVertexNormals(); b.renderOrder = 9; g.add(b);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry, 20), new THREE.LineBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.9 })); edge.position.copy(b.position); g.add(edge);
  // frost spikes round the base
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2 + R(i) * 1.4, 5), new THREE.MeshStandardMaterial({ color: '#e6f6ff', roughness: 0.2, emissive: '#5a9ac0', emissiveIntensity: 0.2 })); const a = i / 9 * 6.283;
    s.position.set(Math.cos(a) * w * 0.55, 0.4, Math.sin(a) * d * 0.55); s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(s); }
  g.mat = m; g.edge = edge;
  return g;
}

// ---------------- small props ----------------
export function thermometer(reading = '72°F') {
  const g = new THREE.Group();
  box(2.2, 5.2, 0.25, std('#f6f2ea', { roughness: 0.5 }), 0, 0, 0, g);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 12), std('#ffffff', { roughness: 0.1 })); tube.position.set(-0.4, 0.3, 0.2); g.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), std('#d6261e', { emissive: '#7a0a05', emissiveIntensity: 0.4 })); bulb.position.set(-0.4, -1.7, 0.2); g.add(bulb);
  const red = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 10), std('#d6261e', { emissive: '#7a0a05', emissiveIntensity: 0.4 })); red.position.set(-0.4, -1.5, 0.25); g.add(red); g.red = red;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: textTex(reading, { w: 400, h: 200, bg: '#f6f2ea', ink: '#c3162b', size: 130 }) })); lab.position.set(0.45, 0.8, 0.14); g.add(lab);
  g.level = (k) => { const L = 0.2 + 3.2 * k; red.scale.y = L; red.position.y = -1.6 + L / 2; };
  g.level(0.75);
  return shadow(g);
}
// the TOY FAN TV — WINTER SYNTH poster: a framed print (snowflake, synth keys, the title)
export function poster() {
  const tex = ctex(600, 840, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2a6b'); gr.addColorStop(0.6, '#5a2a8a'); gr.addColorStop(1, '#ff3399'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#bff0ff'; x.lineWidth = 10; x.lineCap = 'round'; const cx = w / 2, cy = 300;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150); x.stroke();
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); x.lineTo(cx + Math.cos(a) * 90 + Math.cos(a + s * 0.8) * 45, cy + Math.sin(a) * 90 + Math.sin(a + s * 0.8) * 45); x.stroke(); } }
    x.fillStyle = '#f4f4f4'; x.fillRect(60, 520, w - 120, 110); x.fillStyle = '#111'; for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) x.fillRect(90 + i * 50, 520, 26, 66);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = '900 88px ITTInter'; x.fillText('TOY FAN TV', cx, 720); x.font = '900 52px ITTInter'; x.fillStyle = '#7ff3ff'; x.fillText('WINTER SYNTH', cx, 790);
  });
  const g = new THREE.Group();
  box(5.0, 6.9, 0.25, std('#1a1a1a', { roughness: 0.4 }), 0, 0, 0, g);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 6.44), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 })); p.position.z = 0.14; g.add(p);
  return shadow(g);
}
// a fireplace in the side wall: stone surround, a dark box, logs and a flickering fire (fire.set(t))
export function fireplace() {
  const g = new THREE.Group(), stone = std('#8c8174', { roughness: 0.95 });
  box(8, 7.5, 1.4, stone, 0, 3.75, 0, g); box(9, 0.6, 2.0, std('#5b4a3a'), 0, 7.6, 0.2, g);
  box(5, 4.0, 1.0, std('#141010', { roughness: 1 }), 0, 2.4, 0.3, g);
  for (const [x, r] of [[-0.8, 0.3], [0.7, -0.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3, 10), std('#5a3a22')); l.rotation.set(0, r, Math.PI / 2); l.position.set(x * 0.6, 0.8, 0.85); g.add(l); }
  const fl = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.45 - i * 0.05, 1.8 + R(i) * 0.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb347' : '#ff7a1a', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(-1 + i * 0.5, 1.8, 0.95); g.add(m); fl.push(m); }
  const light = new THREE.PointLight('#ff9a4a', 30, 26, 1.6); light.position.set(0, 2.5, 2.5); g.add(light);
  g.set = (t) => { fl.forEach((m, i) => { const k = 0.85 + 0.2 * Math.sin(t * 13 + i * 1.7) + 0.1 * Math.sin(t * 29 + i); m.scale.set(1, k, 1); m.position.y = 1.2 + 0.9 * k * 0.5; }); light.intensity = 30 * (0.9 + 0.1 * Math.sin(t * 17)); };
  return shadow(g);
}
export function mug() {
  const g = new THREE.Group(), cer = std('#f2f0ea', { roughness: 0.35 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#c3162b', roughness: 0.35, side: THREE.DoubleSide })); c.position.y = 0.45; g.add(c);
  const b = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), cer); b.rotation.x = -Math.PI / 2; b.position.y = 0.02; g.add(b);
  const coco = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), std('#5a3220', { roughness: 0.3 })); coco.rotation.x = -Math.PI / 2; coco.position.y = 0.78; g.add(coco);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#c3162b', roughness: 0.35 })); h.rotation.z = -Math.PI / 2; h.position.set(0.42, 0.45, 0); g.add(h);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 3, 2), std('#ffffff')); m.visible = false; g.add(m); }
  return shadow(g);
}
export function wrench(len = 1.6) {
  const g = new THREE.Group(), m = std('#b9bfc6', { metalness: 0.9, roughness: 0.25 });
  box(0.22, len, 0.1, m, 0, 0, 0, g);
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 8, 16, Math.PI * 1.4), m); head.position.y = len / 2 + 0.2; head.rotation.z = Math.PI * 0.8; g.add(head);
  return shadow(g);
}
// a pneumatic drill (pistol-grip, a hose)
export function drill() {
  const g = new THREE.Group(), y = std('#f2b632', { roughness: 0.5 }), d = std('#2a2a2a');
  box(0.5, 0.55, 1.5, y, 0, 0.3, 0, g); box(0.38, 0.9, 0.45, d, 0, -0.35, -0.3, g);
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.9, 8), std('#cfd3d8', { metalness: 0.9, roughness: 0.2 })); bit.rotation.x = Math.PI / 2; bit.position.set(0, 0.3, 1.2); g.add(bit); g.bit = bit;
  return shadow(g);
}
export function magazine() {
  const tex = ctex(256, 340, (x, w, h) => { x.fillStyle = '#ff3399'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 46px ITTInter'; x.textAlign = 'center'; x.fillText('SYNTH', w / 2, 60); x.fillText('WEEKLY', w / 2, 108);
    x.fillStyle = '#1ab2ff'; x.fillRect(30, 140, w - 60, 160); });
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.6 })); p.position.x = s * 0.45; p.rotation.y = s * 0.35; g.add(p); }
  return g;
}
export function phone() {
  const g = new THREE.Group(); box(0.42, 0.8, 0.07, std('#111', { roughness: 0.3 }), 0, 0, 0, g);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.7), new THREE.MeshBasicMaterial({ color: '#7fd3ff', toneMapped: false })); s.position.z = 0.04; g.add(s);
  return g;
}
export function bolts(n = 6, r = 2.4) {
  const g = new THREE.Group(), m = std('#c9ccd2', { metalness: 0.9, roughness: 0.2 });
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 6), m); const a = i / n * 6.283; b.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(b); }
  return g;
}

// ---------------- streaks: snow flakes / wind lines / glass shards / papers, instanced, a pure function of the list ----------------
// list [{ t0, pos, vel, dur, size, len, color, g, spin, floor, drag }]
export function streaks(scene, n = 3000, geo = new THREE.BoxGeometry(0.1, 0.1, 1), mat = null) {
  const im = new THREE.InstancedMesh(geo, mat || new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: true, transparent: true, opacity: 0.85, depthWrite: false }), n);
  im.frustumCulled = false; im.userData.noAO = true; im.renderOrder = 10; scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), V = v3(), Sx = v3(), C = new THREE.Color(), Z = v3(0, 0, 1), E = new THREE.Euler();
  im.setColorAt(0, C.set('#fff'));
  return { im, set(t, list) { let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
      const g = d.g ?? 0, dr = d.drag ?? 0;
      const f = dr > 0 ? (1 - Math.exp(-dr * a)) / dr : a;
      P.copy(d.pos).addScaledVector(d.vel, f); P.y -= 0.5 * g * a * a; if (d.floor != null && P.y < d.floor) P.y = d.floor;
      V.copy(d.vel).multiplyScalar(dr > 0 ? Math.exp(-dr * a) : 1); V.y -= g * a;
      const sp = V.length(), s = d.size ?? 1;
      if (d.spin) { E.set(a * d.spin + d.t0 * 3, a * d.spin * 0.7, a * d.spin * 0.4); Q.setFromEuler(E); Sx.set(s, s, s); }
      else { Q.setFromUnitVectors(Z, sp > 1e-4 ? V.clone().divideScalar(sp) : Z); Sx.set(s, s, Math.max(s, (d.len ?? 0.04) * sp)); }
      const fd = d.fade === false ? 1 : clamp(Math.min(a / 0.08, (d.dur - a) / 0.25));
      Sx.multiplyScalar(Math.max(0.001, fd));
      M.compose(P, Q, Sx); im.setMatrixAt(k, M); im.setColorAt(k, C.set(d.color || '#ffffff').multiplyScalar(d.bright ?? 1)); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
}

// the snow-covered street: a snowy ground plane with ploughed lanes, kerbs, sidewalks along z, cross streets every `block`
export function snowStreet({ x0 = -140, x1 = 900, zWalk = [0, 12], zRoad = [12, 34], zFar = [34, 46], block = 120 } = {}) {
  const g = new THREE.Group();
  const snowTex = ctex(512, 512, (x, w, h) => { x.fillStyle = '#eef4fa'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const c = 225 + R(i) * 30 | 0; x.fillStyle = `rgba(${c - 10},${c},${Math.min(255, c + 12)},0.5)`; x.fillRect(R(i + 1) * w, R(i + 2) * h, 2 + R(i + 3) * 3, 2); } }, [40, 4]);
  const roadTex = ctex(512, 256, (x, w, h) => { x.fillStyle = '#c9d2dc'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(110,118,128,0.55)'; x.fillRect(0, h * (0.15 + i * 0.13), w, 10 + R(i) * 8); }
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + R(i) * 0.4})`; x.fillRect(R(i + 1) * w, R(i + 2) * h, 3, 2); } }, [20, 1]);
  const L = x1 - x0, cx = (x0 + x1) / 2;
  const pl = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  const sm = new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.75, color: '#ffffff' });
  pl(L, zWalk[1] - zWalk[0], sm, cx, 0.35, (zWalk[0] + zWalk[1]) / 2);
  pl(L, zRoad[1] - zRoad[0], new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 }), cx, 0.05, (zRoad[0] + zRoad[1]) / 2);
  pl(L, zFar[1] - zFar[0], sm, cx, 0.35, (zFar[0] + zFar[1]) / 2);
  pl(L, 400, sm, cx, 0.0, -200 - 0.5);                         // behind the buildings (never seen through)
  pl(L, 400, sm, cx, 0.0, zFar[1] + 200);
  // kerbs with snow banks
  for (const z of [zRoad[0], zRoad[1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, L, 8, 1), sm); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 0.6); b.position.set(cx, 0.15, z + (z === zRoad[0] ? 0.6 : -0.6)); b.receiveShadow = true; g.add(b); }
  return g;
}
