// ep798 (OddTilt remake "How you invented the bowling pinsetter!", ZbGN-8CujDo): the bowling alley and the invention.
// All code-built (Polyfork decor and the Animal Crossing furniture are placed by the episode):
//   alleySet(scene)   the hall: the lane (maple boards, arrows, gutters), the pin deck and the pit (a moving pit carpet,
//                     a black velvet curtain), neighbour lanes, the masking wall with big colour dots, ceiling light strips,
//                     the approach, the ball return between the lanes, the seating floor; volumetric light cones + motes.
//   pin()             a tenpin (lathe profile from the real one, two red neck stripes, clearcoat). Origin: base centre, +y up.
//   ball(col)         a marbled ball with three finger holes (clearcoat). Origin: centre.
//   sweepBar()        the sweep bar on its rods: b.pose(z, yBottom)
//   pinDeck()         the frame that lowers: a board with ten holes, a gripper cup with three fingers over each spot:
//                     d.pose(yBottom, grip 0..1)
//   trigger()         the yellow paddle the ball hits in the pit: tr.pose(appear 0..1, swing angle)
//   pinWheel()        the scooping wheel (a blue ring with ten cups) behind the pit: w.pose(appear 0..1, angle)
//   hearts(scene)     floating heart sprites
//   motes(scene)      dust motes drifting in the light (pure in t)
//   cones(scene)      volumetric light cones (additive, soft)
import * as THREE from 'three';
import { v3, rng, clamp } from './core.js';

export const PIN_H = 1.55, PIN_R = 0.246, SP = 1.2, ROW = SP * 0.866;
export const BALL_R = 0.43;
export const LANE = { hw: 2.1, gut: 2.8, cap: 5.8, foul: 58, deck0: 2.5, deckEnd: -4.2, pitBack: -8.6, pitY: -1.6, pitHW: 3.2 };
export const FRAME = { x: 3.45, zf: 2.4, zb: -4.5, top: 7.2 };
export const RET_X = -5.6;   // the ball return channel, between this lane and the next
// the ten spots: 1 (head pin, nearest the bowler) .. 10; the bowler looks down -z
export const SPOTS = (() => { const s = []; for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) s.push(v3((j - r / 2) * SP, 0, -r * ROW)); return s; })();

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
function canvasTex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

// ---------------- the pin ----------------
let PIN_GEO = null, PIN_MAT = null;
function pinGeo() {
  if (PIN_GEO) return PIN_GEO;
  // the real profile in inches (radius, height): 15 in tall, 4.766 in at the belly, 1.797 at the neck
  const P = [[0, 0], [1.0, 0], [1.25, 0.12], [1.62, 0.8], [2.0, 1.9], [2.3, 3.4], [2.383, 4.5], [2.32, 5.6], [2.1, 6.8], [1.72, 8.0], [1.25, 9.1],
    [0.95, 9.95], [0.9, 10.6], [0.98, 11.5], [1.17, 12.5], [1.273, 13.5], [1.2, 14.2], [0.95, 14.7], [0.5, 14.97], [0, 15]];
  const k = PIN_H / 15, cr = new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))), pts = [];
  for (let i = 0; i <= 80; i++) { const p = cr.getPoint(i / 80); pts.push(new THREE.Vector2(Math.max(0, p.x) * k, p.y * k)); }
  pts[0].x = 0; pts[pts.length - 1].x = 0;
  const g = new THREE.LatheGeometry(pts, 40);
  // v = height (so the stripes are level bands)
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / PIN_H);
  g.computeVertexNormals();
  PIN_GEO = g;
  const tex = canvasTex(64, 512, (x, w, h) => {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h);
    const band = (a, b) => { x.fillStyle = '#d8202e'; x.fillRect(0, h * (1 - b), w, h * (b - a)); };
    band(0.655, 0.685); band(0.715, 0.745);
    x.fillStyle = 'rgba(180,160,120,0.08)'; x.fillRect(0, h * 0.995, w, h * 0.005);
  });
  PIN_MAT = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0 });
  return g;
}
export function pin() {
  const m = new THREE.Mesh(pinGeo(), PIN_MAT); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData.mesh = m; return g;
}

// ---------------- the ball ----------------
export function ball(c1 = '#1f56d8', c2 = '#69b6ff') {
  const tex = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = c1; x.fillRect(0, 0, w, h);
    const R = rng(7);
    for (let i = 0; i < 70; i++) {   // marbled swirls
      x.strokeStyle = i % 3 ? c2 : '#0b1a4a'; x.globalAlpha = 0.12 + R() * 0.22; x.lineWidth = 4 + R() * 26;
      x.beginPath(); let px = R() * w, py = R() * h; x.moveTo(px, py);
      for (let j = 0; j < 6; j++) { px += (R() - 0.5) * 260; py += (R() - 0.5) * 120; x.quadraticCurveTo(px + (R() - 0.5) * 160, py + (R() - 0.5) * 90, px, py); }
      x.stroke();
    }
    x.globalAlpha = 1;
    // three finger holes near the top (v small = the +y pole)
    for (const [hx, hy, r] of [[0.48, 0.14, 30], [0.56, 0.14, 30], [0.52, 0.27, 38]]) {
      const g = x.createRadialGradient(hx * w, hy * h, 0, hx * w, hy * h, r);
      g.addColorStop(0, '#050505'); g.addColorStop(0.78, '#0a0a0a'); g.addColorStop(0.9, '#3a3a3a'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(hx * w, hy * h, r, r * 1.6, 0, 0, Math.PI * 2); x.fill();
    }
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 48, 32), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }));
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData.mesh = m; return g;
}

// ---------------- the hall ----------------
function laneWood(len) {
  return canvasTex(512, 2048, (x, w, h) => {
    const R = rng(3), n = 39;
    for (let i = 0; i < n; i++) {   // 39 boards across the lane
      const c = 200 + R() * 30 | 0;
      x.fillStyle = `rgb(${c},${(c * 0.7) | 0},${(c * 0.42) | 0})`; x.fillRect(i * w / n, 0, w / n + 1, h);
      for (let j = 0; j < 30; j++) { x.fillStyle = `rgba(120,70,30,${0.05 + R() * 0.07})`; x.fillRect(i * w / n + R() * w / n, R() * h, 1 + R() * 2, 20 + R() * 140); }
      x.fillStyle = 'rgba(80,45,20,0.35)'; x.fillRect(i * w / n, 0, 1, h);
    }
    void len;
  }, [1, 6]);
}
export function alleySet(scene) {
  const g = new THREE.Group(); scene.add(g);
  const L = LANE;
  const wood = laneWood(), woodM = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const darkWood = std('#4a2a1c', { roughness: 0.5 }), cap = std('#2b2f3a', { roughness: 0.55 }), steel = std('#b9c0c8', { roughness: 0.32, metalness: 0.85 });
  const navy = std('#1d2a5a', { roughness: 0.85 }), floorM = std('#2a2340', { roughness: 0.8 });
  const lanes = [0, -11.6, 11.6, -23.2, 23.2];
  for (const lx of lanes) {
    // the lane + deck (one long board run), the gutters, the cappings
    const lane = new THREE.Mesh(new THREE.BoxGeometry(L.hw * 2, 0.3, L.foul - L.deckEnd), woodM);
    lane.position.set(lx, -0.15, (L.foul + L.deckEnd) / 2); lane.receiveShadow = true; g.add(lane);
    for (const s of [-1, 1]) {
      const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, L.foul - L.deckEnd, 20, 1, true, Math.PI / 2, Math.PI), steel);
      gut.rotation.x = Math.PI / 2; gut.rotation.z = 0; gut.position.set(lx + s * (L.hw + 0.35), 0, (L.foul + L.deckEnd) / 2); gut.material.side = THREE.DoubleSide;
      gut.rotation.set(Math.PI / 2, Math.PI, 0); gut.receiveShadow = true; g.add(gut);
      const c = box(L.cap - L.gut, 0.3, L.foul - L.deckEnd + 9, cap, lx + s * (L.gut + (L.cap - L.gut) / 2), -0.15, (L.foul + L.deckEnd) / 2 - 4.5, g); c.castShadow = false;
    }
    // arrows and dots (as decals on the lane)
    const arr = new THREE.Mesh(new THREE.PlaneGeometry(L.hw * 2, 8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 512, (x, w, h) => {
      x.fillStyle = '#4a2c18';
      for (let i = 0; i < 7; i++) { const ax = (i + 1) * w / 8, ay = h * (0.25 + Math.abs(i - 3) * 0.12); x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax - 7, ay + 34); x.lineTo(ax + 7, ay + 34); x.fill(); }
    }) }));
    arr.rotation.x = -Math.PI / 2; arr.position.set(lx, 0.006, 40); g.add(arr);
    // the pit: floor (the pit carpet), side walls, the velvet curtain
    const pitF = box(L.pitHW * 2 + 0.6, 0.2, L.deckEnd - L.pitBack, std('#15151a', { roughness: 0.95 }), lx, L.pitY - 0.1, (L.deckEnd + L.pitBack) / 2, g); pitF.castShadow = false;
    pitF.userData.pit = true;
    for (const s of [-1, 1]) box(0.3, 7 - L.pitY, L.deckEnd - L.pitBack, darkWood, lx + s * (L.pitHW + 0.45), (7 + L.pitY) / 2, (L.deckEnd + L.pitBack) / 2, g);
    const front = box(L.pitHW * 2 + 0.6, -L.pitY, 0.2, darkWood, lx, L.pitY / 2, L.deckEnd - 0.1, g); front.castShadow = false;
    const curt = new THREE.Mesh(new THREE.PlaneGeometry(L.pitHW * 2 + 0.6, 8.6, 60, 1), std('#0b0b10', { roughness: 1, side: THREE.DoubleSide }));
    { const p = curt.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5.2) * 0.12); curt.geometry.computeVertexNormals(); }
    curt.position.set(lx, L.pitY + 4.3, L.pitBack); curt.receiveShadow = true; g.add(curt);
    // the masking wall above the pinsetters: navy with big colour dots
    if (lx === 0) {
      const mw = new THREE.Mesh(new THREE.PlaneGeometry(58, 9), new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(2048, 320, (x, w, h) => {
        x.fillStyle = '#1e2c63'; x.fillRect(0, 0, w, h);
        const cols = ['#f08a5d', '#f9d56e', '#3fb6a8', '#e8505b', '#7bc8f6', '#b388eb'], R = rng(5);
        for (let i = 0; i < 26; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = 0.92; x.beginPath(); x.arc(R() * w, R() * h, 22 + R() * 70, 0, 7); x.fill(); }
        x.globalAlpha = 1;
      }) }));
      mw.position.set(0, 11.6, L.pitBack - 0.2); g.add(mw);
    }
    // lane number plate + a TV screen over the deck
    const tv = box(3.2, 1.8, 0.2, std('#111', { roughness: 0.4 }), lx, 9.0, 7.5, g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.6), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(300, 160, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b6cff'); gr.addColorStop(1, '#1ec8d8'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.fillText('STRIKE!', w / 2, h / 2 + 15);
    }) }));
    scr.material.color.setScalar(0.55); scr.position.set(lx, 9.0, 7.39); scr.rotation.y = Math.PI; g.add(scr);
  }
  // the approach + the seating floor (a carpet), the walls, the ceiling
  const carpet = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#251d4a'; x.fillRect(0, 0, w, h);
    const cols = ['#e8505b', '#f9d56e', '#3fb6a8', '#7bc8f6', '#b388eb'], R = rng(9);
    for (let i = 0; i < 90; i++) { x.strokeStyle = cols[i % 5]; x.lineWidth = 3; x.beginPath(); const cx = R() * w, cy = R() * h; x.arc(cx, cy, 6 + R() * 16, R() * 6, R() * 6 + 2.5); x.stroke(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = cols[(i + 2) % 5]; x.beginPath(); x.arc(R() * w, R() * h, 2 + R() * 4, 0, 7); x.fill(); }
  }, [10, 6]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), std('#ffffff', { map: carpet, roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.01, L.foul + 4 + 20); fl.receiveShadow = true; g.add(fl);
  const appr = new THREE.Mesh(new THREE.PlaneGeometry(L.hw * 2 + 1.4, 7), woodM); appr.rotation.x = -Math.PI / 2; appr.position.set(0, 0.004, L.foul + 3.5); appr.receiveShadow = true; g.add(appr);
  const foul = box(L.hw * 2 + 1.4, 0.02, 0.12, std('#c21a2a'), 0, 0.012, L.foul, g); foul.castShadow = false;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 18), std('#ffffff', { roughness: 0.85, map: canvasTex(2048, 460, (x, w, h) => {
    x.fillStyle = '#8fa2d8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6e83c4'; x.fillRect(0, h * 0.62, w, h * 0.38);
    x.fillStyle = '#f2c94c'; x.fillRect(0, h * 0.6, w, 10);
    const cols = ['#f08a5d', '#3fb6a8', '#e8505b', '#f9d56e'], R = rng(12);
    for (let i = 0; i < 18; i++) { x.fillStyle = cols[i % 4]; x.globalAlpha = 0.85; x.beginPath(); x.arc(R() * w, h * (0.1 + R() * 0.4), 25 + R() * 50, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }) }));
  back.position.set(0, 9, L.foul + 22); back.rotation.y = Math.PI; back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(110, 18), navy); sw.position.set(s * 29, 9, 25); sw.rotation.y = -s * Math.PI / 2; g.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(80, 110), std('#0e1124', { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 16.2, 25); g.add(ceil);
  const stripM = new THREE.MeshBasicMaterial({ color: '#fff4e0', toneMapped: false }); stripM.color.multiplyScalar(2.2);
  for (const lx of [-5.8, 5.8, -17.4, 17.4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 60), stripM); s.position.set(lx, 16.1, 30); g.add(s); }
  // bowling pin wall art behind the seats (big flat pins)
  for (let i = 0; i < 4; i++) { const p = pin(); p.scale.setScalar(2.6); p.position.set(-9 + i * 1.6, 9.6, L.foul + 21.6); g.add(p); }
  // the ball return channel (between this lane and the next) and its hood at the approach
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, L.foul - L.deckEnd + 6), std('#101014', { roughness: 0.9 }));
  trough.position.set(RET_X, 0.04, (L.foul + L.deckEnd) / 2 + 2); g.add(trough);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, L.foul - L.deckEnd + 6, 8), steel); r.rotation.x = Math.PI / 2; r.position.set(RET_X + s * 0.3, 0.2, (L.foul + L.deckEnd) / 2 + 2); g.add(r); }
  // the hood and rack at the approach (balls roll out of the hood onto two rails)
  const hood = new THREE.Group(); hood.position.set(RET_X, 0, L.foul + 5.5); g.add(hood);
  const purple = std('#5b3fa8', { roughness: 0.45 });
  box(1.8, 1.3, 2.2, purple, 0, 0.65, -0.6, hood);
  const hc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 28, 1, false, 0, Math.PI), purple); hc.rotation.set(0, 0, Math.PI / 2); hc.position.set(0, 1.3, -0.6); hc.castShadow = true; hood.add(hc);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 10), steel); r.rotation.x = Math.PI / 2; r.position.set(s * 0.32, 1.05, 1.9); r.castShadow = true; hood.add(r); }
  box(1.8, 1.0, 3.2, purple, 0, 0.5, 1.9, hood);
  return { g, hood, rackY: 1.05 + 0.07 + BALL_R - 0.12, rackZ0: L.foul + 5.5 + 0.6 };
}

// ---------------- the machines ----------------
const barTex = () => canvasTex(512, 64, (x, w, h) => { x.fillStyle = '#e2401f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7c531'; x.fillRect(0, h * 0.38, w, h * 0.24); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, h * 0.92, w, h * 0.08); });
const rodGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 10);
function rod(parent, m) { const r = new THREE.Mesh(rodGeo, m); r.castShadow = true; parent.add(r); return r; }
function setRod(r, a, b) { const d = b.clone().sub(a); r.position.copy(a).addScaledVector(d, 0.5); r.scale.set(1, Math.max(1e-3, d.length()), 1); r.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); }

export function frameRig(scene) {
  const g = new THREE.Group(); scene.add(g);
  const steel = std('#c3cad3', { roughness: 0.3, metalness: 0.85 });
  const F = FRAME;
  for (const x of [-F.x, F.x]) for (const z of [F.zf, F.zb]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, F.top, 14), steel); p.position.set(x, F.top / 2, z); p.castShadow = true; p.receiveShadow = true; g.add(p); }
  for (const x of [-F.x, F.x]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, F.zf - F.zb + 0.4), steel); r.position.set(x, F.top, (F.zf + F.zb) / 2); r.castShadow = true; g.add(r); }
  for (const z of [F.zf, F.zb]) { const r = new THREE.Mesh(new THREE.BoxGeometry(F.x * 2 + 0.3, 0.3, 0.3), steel); r.position.set(0, F.top, z); r.castShadow = true; g.add(r); }
  return g;
}

export function sweepBar(scene) {
  const g = new THREE.Group(); scene.add(g);
  const steel = std('#c3cad3', { roughness: 0.3, metalness: 0.85 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(FRAME.x * 2 - 0.5, 0.62, 0.32), new THREE.MeshPhysicalMaterial({ map: barTex(), roughness: 0.35, clearcoat: 0.6 }));
  bar.castShadow = true; bar.receiveShadow = true; g.add(bar);
  const rods = [rod(g, steel), rod(g, steel)];
  const carts = [-1, 1].map((s) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.6), std('#33363d', { roughness: 0.5, metalness: 0.4 })); c.castShadow = true; g.add(c); return c; });
  g.userData.bar = bar;
  // z: the bar's centre; y: its bottom edge
  g.pose = (z, y) => {
    bar.position.set(0, y + 0.31, z);
    [-1, 1].forEach((s, i) => { const a = v3(s * (FRAME.x - 0.45), y + 0.5, z), b = v3(s * FRAME.x, FRAME.top, z); setRod(rods[i], a, b); carts[i].position.set(s * FRAME.x, FRAME.top - 0.05, z); });
  };
  g.face = (z) => z - 0.16;   // the bar's -z face (it sweeps toward -z)
  g.pose(1.8, 5);
  return g;
}

export function pinDeck(scene) {
  const g = new THREE.Group(); scene.add(g);
  const steel = std('#c3cad3', { roughness: 0.3, metalness: 0.85 }), dark = std('#2b2e35', { roughness: 0.45, metalness: 0.6 });
  const zc = -1.5 * ROW, W = 5.9, D = 4.9, T = 0.36;
  const top = canvasTex(512, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f05a2b'); gr.addColorStop(1, '#d63a20'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (const s of SPOTS) { const px = (s.x / W + 0.5) * w, pz = ((s.z - zc) / D + 0.5) * h; const r = 0.3 / W * w;
      const rg = x.createRadialGradient(px, pz, r * 0.2, px, pz, r * 1.25); rg.addColorStop(0, '#120a08'); rg.addColorStop(0.75, '#1d0f0a'); rg.addColorStop(0.85, '#7a2412'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = rg; x.beginPath(); x.arc(px, pz, r * 1.25, 0, 7); x.fill(); }
    x.strokeStyle = '#f7c531'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
  });
  const mats = [std('#c8361c', { roughness: 0.5 }), std('#c8361c', { roughness: 0.5 }), new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.4, clearcoat: 0.5 }), std('#9a2a14', { roughness: 0.6 }), std('#c8361c', { roughness: 0.5 }), std('#c8361c', { roughness: 0.5 })];
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), mats); board.castShadow = true; board.receiveShadow = true; g.add(board);
  const cups = SPOTS.map((s) => {
    const c = new THREE.Group(); g.add(c);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 20, 1, true), steel); cup.material.side = THREE.DoubleSide; cup.position.y = -0.25; cup.castShadow = true; c.add(cup);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 24), dark); ring.rotation.x = Math.PI / 2; ring.position.y = -0.5; c.add(ring);
    const fingers = [0, 1, 2].map((k) => { const f = new THREE.Group(); f.rotation.y = k * 2.094; c.add(f); const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.1), dark); b.position.set(0, -0.18, 0); const hg = new THREE.Group(); hg.position.set(0, -0.45, 0.3); hg.add(b); f.add(hg); f.userData.h = hg; return f; });
    c.userData = { s, fingers }; return c;
  });
  const rods = [0, 1, 2, 3].map(() => rod(g, steel));
  g.userData.board = board;
  g.pose = (y, grip = 0, glow = 0) => {   // y: the board's bottom
    board.position.set(0, y + T / 2, zc);
    for (const c of cups) { c.position.set(c.userData.s.x, y, c.userData.s.z); c.userData.fingers.forEach((f) => { f.userData.h.rotation.x = -0.55 + 0.75 * grip; }); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => setRod(rods[i], v3(sx * (W / 2 - 0.25), y + T, zc + sz * (D / 2 - 0.25)), v3(sx * (W / 2 - 0.25), FRAME.top, zc + sz * (D / 2 - 0.25))));
    void glow;
  };
  g.zc = zc; g.T = T;
  g.pose(5);
  return g;
}

export function trigger(scene) {
  const g = new THREE.Group(); scene.add(g);
  const yel = new THREE.MeshPhysicalMaterial({ color: '#f6c21c', roughness: 0.35, clearcoat: 0.7 }), steel = std('#c3cad3', { roughness: 0.3, metalness: 0.85 });
  const hinge = new THREE.Group(); g.add(hinge);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.14), yel); plate.position.y = -0.62; plate.castShadow = true; hinge.add(plate);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.15), std('#1b1b1b')); stripe.position.y = -0.9; hinge.add(stripe);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 12), steel); axle.rotation.z = Math.PI / 2; g.add(axle);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), steel); arm.position.set(0.85, 0, -0.62); g.add(arm);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10), steel); post.position.set(0.95, -0.8, -1.3); g.add(post);
  g.pose = (appear, ang) => { g.scale.setScalar(Math.max(1e-3, appear)); hinge.rotation.x = -ang; g.visible = appear > 0.001; };
  g.plate = plate;
  g.pose(0, 0);
  return g;
}

export function pinWheel(scene, R = 2.7) {
  const g = new THREE.Group(); scene.add(g);
  const blue = new THREE.MeshPhysicalMaterial({ color: '#2f7fe0', roughness: 0.3, clearcoat: 0.7 }), steel = std('#c3cad3', { roughness: 0.3, metalness: 0.85 });
  const spin = new THREE.Group(); g.add(spin);
  for (const dz of [-0.32, 0.32]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.11, 10, 96), blue); r.position.z = dz; r.castShadow = true; spin.add(r); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, R, 0.08), steel); s.position.set(Math.sin(a) * R / 2, -Math.cos(a) * R / 2, 0); s.rotation.z = a; spin.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 20), steel); hub.rotation.x = Math.PI / 2; spin.add(hub);
  // cups: a shallow white tray between the two rings at each spoke end
  const cups = [];
  for (let k = 0; k < 10; k++) {
    const c = new THREE.Group(); spin.add(c);
    const a = k / 10 * Math.PI * 2; c.position.set(Math.sin(a) * R, -Math.cos(a) * R, 0); c.rotation.z = a;
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.7), std('#e9eef5', { roughness: 0.4 })); tray.position.y = 0.12; tray.castShadow = true; c.add(tray);
    for (const s of [-1, 1]) { const lip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.7), std('#e9eef5', { roughness: 0.4 })); lip.position.set(s * 0.31, 0.24, 0); c.add(lip); }
    cups.push(c);
  }
  // the stand: two legs in the pit
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), steel); l.position.set(s * 0.9, -1.7, -0.6); l.rotation.z = s * 0.25; g.add(l); }
  g.R = R; g.spin = spin; g.cups = cups;
  // the chute from the top of the wheel to the deck's back edge
  g.pose = (appear, ang) => { g.scale.setScalar(Math.max(1e-3, appear)); spin.rotation.z = ang; g.visible = appear > 0.001; };
  g.pose(0, 0);
  return g;
}

// ---------------- effects ----------------
function heartTex() { return canvasTex(128, 128, (x, w) => { x.fillStyle = '#ff3d6e'; x.beginPath(); const s = w / 128; x.moveTo(64 * s, 112 * s); x.bezierCurveTo(10 * s, 70 * s, 8 * s, 30 * s, 36 * s, 22 * s); x.bezierCurveTo(52 * s, 18 * s, 62 * s, 30 * s, 64 * s, 40 * s); x.bezierCurveTo(66 * s, 30 * s, 76 * s, 18 * s, 92 * s, 22 * s); x.bezierCurveTo(120 * s, 30 * s, 118 * s, 70 * s, 64 * s, 112 * s); x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.ellipse(40 * s, 40 * s, 9 * s, 6 * s, -0.6, 0, 7); x.fill(); }); }
export function hearts(scene, n = 8) {
  const tex = heartTex();
  const pool = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  return { pool, set(t, t0, t1, at) {
    pool.forEach((s, i) => {
      const ph = t0 + i * 0.12, u = (t - ph) / 1.1;
      if (t < ph || t > t1 + 0.4 || u < 0) { s.visible = false; return; }
      const uu = u % 1, a = i * 2.4;
      s.visible = true;
      s.position.copy(at).add(v3(Math.cos(a) * (0.8 + 0.5 * uu), 0.2 + uu * 1.8, Math.sin(a) * 0.5 + 0.4));
      const pop = Math.min(1, uu * 6) * (1 - Math.max(0, uu - 0.75) * 4);
      s.scale.setScalar(0.55 * pop * (1 + 0.12 * Math.sin(t * 14 + i)));
      s.material.opacity = clamp(pop) * (t > t1 ? 1 - (t - t1) / 0.4 : 1);
      s.material.color.setScalar(1.6);
    });
  } };
}

function softTex() { return canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }); }
// dust motes in a box (pure in t: each mote drifts on its own slow orbit)
export function motes(scene, box3, n = 260, color = '#fff1d6') {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTex(), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, opacity: 0.75, sizeAttenuation: true, toneMapped: false }));
  m.frustumCulled = false; scene.add(m);
  const R = rng(21), seeds = Array.from({ length: n }, () => [R(), R(), R(), R(), R()]);
  const sz = box3.getSize(v3());
  m.set = (t) => {
    seeds.forEach(([a, b, c, d, e], i) => {
      const x = box3.min.x + ((a + 0.02 * Math.sin(t * 0.3 + e * 9)) % 1) * sz.x, y = box3.min.y + ((b + t * 0.006 * (0.5 + d)) % 1) * sz.y, z = box3.min.z + ((c + 0.015 * Math.cos(t * 0.25 + d * 7)) % 1) * sz.z;
      pos.set([x, y, z], i * 3);
    });
    geo.attributes.position.needsUpdate = true;
  };
  m.set(0);
  return m;
}
// a volumetric light cone: apex at `from`, pointing at `to`, radius r at the far end; additive and soft at the edges
export function cone(scene, from, to, r, color = '#fff1d6', alpha = 0.07) {
  const len = from.distanceTo(to);
  const geo = new THREE.CylinderGeometry(0.15, r, len, 48, 12, true); geo.translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Color(color) }, a: { value: alpha }, len: { value: len } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = -position.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 col; uniform float a; uniform float len; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float u = clamp(vY/len,0.0,1.0); float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float k = a * edge * smoothstep(0.0,0.12,u) * (1.0-smoothstep(0.7,1.0,u)); gl_FragColor = vec4(col*k, 1.0); }',
  });
  const m = new THREE.Mesh(geo, mat); m.position.copy(from);
  m.quaternion.setFromUnitVectors(v3(0, -1, 0), to.clone().sub(from).normalize());
  m.renderOrder = 4; m.userData.noAO = true; scene.add(m);
  return m;
}
