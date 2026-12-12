// ep1025 "How a Log Becomes a Raft" (remake of HowItsBuilt's yw_E9dojmwk): the raft, built in code, in metres inside a group scaled
// by S (3.4 scene units a metre). Raft-local: +z the bow (the logs run along z), x across, y up, the water line at y = 0.
//   raft()   { g, logs[7], ropes[7][2], grooves[7][2], beams[2], beamTies[], deck[], oar, mast, sail, yard, rigging[], boards[3], hut }
//            every part is set from t by the director (nothing keeps state between frames); sail.billow(k, t) bends the sail
//   knife()  a sheath knife (grip at the origin, the blade along +y)
// Heights: log centre LOG_Y, log top LOG_TOP, crossbeam centre BEAM_Y, deck top DECK.
import * as THREE from 'three';
import { v3 } from './core.js';
import { S, hash, canvasTex } from './toaster769.js';

export const N_LOGS = 7, LOG_R = 0.17, LOG_L = 4.2, LOG_DX = 0.355, LOG_Y = 0.03, LOG_TOP = LOG_Y + LOG_R;
export const ROPE_Z = 1.62, BEAM_R = 0.075, BEAM_Z = 1.25, BEAM_Y = LOG_TOP + BEAM_R, POLE_R = 0.035, DECK = BEAM_Y + BEAM_R + 2 * POLE_R;
export const MAST = { base: 0.2, legX: 0.9, h: 4.6, yardY: 4.3, sailW: 2.5, sailH: 2.35 };
export const OAR = { x: 0.7, z: -1.45, post: 0.7 };
export const HUT = { x0: -1.05, x1: 0.25, z0: -1.25, z1: -0.3, h: 1.15 };
export const BOARDS = [{ x: 1.29, z: 0.6 }, { x: -1.29, z: 0.6 }, { x: 0, z: 2.2 }];
export const logX = (i) => (i - (N_LOGS - 1) / 2) * LOG_DX;

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const TX = {};
function textures() {
  if (TX.bark) return;
  TX.bark = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) { const v = hash(i * 1.3); g.fillStyle = v > 0.5 ? `rgba(150,110,70,${0.25 * hash(i * 2)})` : `rgba(40,24,12,${0.3 * hash(i * 3)})`; g.fillRect(hash(i * 5.1) * w, hash(i * 7.3) * h, 2 + 5 * hash(i), 6 + 30 * hash(i * 9)); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(36,20,10,${0.35 + 0.3 * hash(i)})`; g.lineWidth = 2 + 3 * hash(i * 2); const x = hash(i * 11) * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.7, x + 5, h); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(50,30,14,0.7)'; g.beginPath(); g.ellipse(hash(i * 4) * w, hash(i * 8) * h, 7, 11, 0, 0, 7); g.fill(); }
  });
  TX.bark.wrapS = TX.bark.wrapT = THREE.RepeatWrapping;
  TX.end = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9b07a'; g.fillRect(0, 0, w, h);
    for (let r = 120; r > 4; r -= 9 + 4 * hash(r)) { g.strokeStyle = `rgba(150,96,48,${0.45 + 0.3 * hash(r)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(w / 2 + 3 * hash(r * 3), h / 2, r, 0, 7); g.stroke(); }
    g.strokeStyle = '#6a4424'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h / 2, 122, 0, 7); g.stroke();
  });
  TX.rope = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#c9a466'; g.fillRect(0, 0, w, h); for (let i = -4; i < 20; i++) { g.strokeStyle = 'rgba(110,80,40,0.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8 + 16, h); g.stroke(); } });
  TX.rope.wrapS = TX.rope.wrapT = THREE.RepeatWrapping; TX.rope.repeat.set(18, 1);
  TX.pole = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#c99c62'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(110,74,36,0.6)'; g.fillRect(0, (i + hash(i)) * h / 9, w, 3); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,60,30,${0.2 * hash(i)})`; g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2, 12); } });
  TX.pole.wrapS = TX.pole.wrapT = THREE.RepeatWrapping;
  TX.sail = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f1e8d4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 4) { g.fillStyle = 'rgba(160,140,110,0.08)'; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } g.strokeStyle = 'rgba(150,128,96,0.45)'; g.lineWidth = 3; for (const x of [64, 128, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.strokeRect(2, 2, w - 4, h - 4); });
  TX.leaf = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7d9a2e'; g.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) for (let i = 0; i < 26; i++) { const x = i * 11 + (r % 2) * 5, y = r * 22; g.fillStyle = ['#97b23a', '#6d8a26', '#b4b84a', '#87a332'][(r * 7 + i) % 4]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 14, x + 2, y + 30); g.quadraticCurveTo(x - 6, y + 14, x, y); g.fill(); } });
  TX.leaf.wrapS = TX.leaf.wrapT = THREE.RepeatWrapping;
  TX.weave = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d7b878'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(130,90,40,0.35)' : 'rgba(255,240,200,0.25)'; g.fillRect(i * 8, j * 8, 8, 8); } });
  TX.weave.wrapS = TX.weave.wrapT = THREE.RepeatWrapping;
}

function mesh(p, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }
// a pole from a to b (metres, parent space)
export function poleBetween(p, a, b, r, mat) { const d = b.clone().sub(a), L = d.length(); const m = mesh(p, new THREE.CylinderGeometry(r, r, L, 10), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); return m; }

export function raft() {
  textures();
  const g = new THREE.Group(); g.scale.setScalar(S);
  const barkM = std('#ffffff', { map: TX.bark, roughness: 0.9 }), endM = std('#ffffff', { map: TX.end, roughness: 0.85 });
  const ropeM = std('#ffffff', { map: TX.rope, roughness: 0.95 }), poleM = std('#ffffff', { map: TX.pole, roughness: 0.75 });
  const grooveM = std('#3a2414', { roughness: 0.95 });
  const R = { g, logs: [], ropes: [], grooves: [], beams: [], beamTies: [], deck: [], rigging: [] };
  // logs: a group per log (its roll axis is its own z), bark side + end-grain caps, two rope wraps and two grooves each
  for (let i = 0; i < N_LOGS; i++) {
    const lg = new THREE.Group(); lg.position.set(logX(i), LOG_Y, 0); g.add(lg);
    const r = LOG_R * (0.94 + 0.1 * hash(i * 3)), L = LOG_L * (0.97 + 0.05 * hash(i * 7));
    const side = new THREE.CylinderGeometry(r, r * 1.03, L, 20, 1, true); side.rotateX(Math.PI / 2);
    const bm = barkM.clone(); bm.map = TX.bark.clone(); bm.map.needsUpdate = true; bm.map.repeat.set(1, 2); bm.map.offset.set(hash(i * 5), 0);
    mesh(lg, side, bm);
    for (const s of [-1, 1]) { const c = new THREE.CircleGeometry(r * (s > 0 ? 1.03 : 1), 20); c.rotateY(s > 0 ? 0 : Math.PI); mesh(lg, c, endM, 0, 0, s * L / 2); }
    const ro = [], gr = [];
    for (const s of [-1, 1]) {
      const rp = new THREE.Group(); rp.position.z = s * ROPE_Z; lg.add(rp);
      for (let k = 0; k < 3; k++) { const t = mesh(rp, new THREE.TorusGeometry(r + 0.012, 0.016, 8, 28), ropeM); t.position.z = (k - 1) * 0.036; }
      rp.userData.r = r; ro.push(rp);
      const gv = mesh(lg, new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.13, 24, 1, true), grooveM); gv.rotation.x = Math.PI / 2; gv.position.z = s * ROPE_Z; gv.visible = false; gr.push(gv);
    }
    lg.userData.r = r; lg.userData.L = L;
    R.logs.push(lg); R.ropes.push(ro); R.grooves.push(gr);
  }
  // the rope bridges between neighbouring logs (over the top, at each wrap): shown with the lashing
  R.bridges = [];
  for (let i = 0; i < N_LOGS - 1; i++) for (const s of [-1, 1]) { const b = mesh(g, new THREE.BoxGeometry(LOG_DX * 0.6, 0.03, 0.1), ropeM); b.position.set((logX(i) + logX(i + 1)) / 2, LOG_TOP - 0.025, s * ROPE_Z); R.bridges.push(b); }
  // crossbeams (along x) and their ties at every log
  for (const s of [-1, 1]) {
    const bg = new THREE.Group(); bg.position.set(0, BEAM_Y, s * BEAM_Z); g.add(bg);
    const geo = new THREE.CylinderGeometry(BEAM_R, BEAM_R, 2.9, 12); geo.rotateZ(Math.PI / 2); mesh(bg, geo, barkM);
    for (const e of [-1, 1]) { const c = new THREE.CircleGeometry(BEAM_R, 12); c.rotateY(e * Math.PI / 2); mesh(bg, c, endM, e * 1.45, 0, 0); }
    R.beams.push(bg);
    for (let i = 0; i < N_LOGS; i++) { const t = mesh(g, new THREE.TorusGeometry(BEAM_R + 0.012, 0.014, 6, 18), ropeM); t.position.set(logX(i), BEAM_Y - 0.01, s * BEAM_Z); t.rotation.y = Math.PI / 2; t.scale.set(1, 1.5, 1); R.beamTies.push(t); }
  }
  // the deck: thin poles along z on the beams
  for (let k = 0; k < 22; k++) { const x = -1.15 + k * (2.3 / 21); const geo = new THREE.CylinderGeometry(POLE_R, POLE_R, 3.05, 8); geo.rotateX(Math.PI / 2); const m = mesh(g, geo, poleM); m.position.set(x, BEAM_Y + BEAM_R + POLE_R, 0); m.rotation.z = hash(k) * 3; m.userData.y0 = m.position.y; R.deck.push(m); }
  // the steering oar: a post at the stern, the oar pivots on its top (handle forward, blade back in the water)
  { const o = new THREE.Group(); g.add(o); R.oar = o;
    const post = mesh(o, new THREE.CylinderGeometry(0.06, 0.07, OAR.post, 10), barkM); post.position.set(OAR.x, DECK + OAR.post / 2, OAR.z);
    const piv = new THREE.Group(); piv.position.set(OAR.x, DECK + OAR.post, OAR.z); o.add(piv); R.oarPivot = piv;
    const arm = new THREE.Group(); arm.rotation.x = -0.4; piv.add(arm); R.oarArm = arm;   // pitched down toward the stern
    const shaft = new THREE.CylinderGeometry(0.035, 0.035, 4.2, 10); shaft.rotateX(Math.PI / 2); const sh = mesh(arm, shaft, poleM); sh.position.z = -1.5;
    mesh(arm, new THREE.BoxGeometry(0.04, 0.32, 0.9), std('#8c6238', { roughness: 0.8 }), 0, 0, -3.35);
    mesh(arm, new THREE.TorusGeometry(0.075, 0.018, 6, 14), ropeM).rotation.y = Math.PI / 2;
    R.oarHandle = new THREE.Object3D(); R.oarHandle.position.set(0, 0, 0.55); arm.add(R.oarHandle); }
  // the mast: an A-frame (two poles from the deck sides to an apex), a yard, the square sail, stays to bow and stern
  { const m = new THREE.Group(); m.position.set(0, DECK, MAST.base); g.add(m); R.mast = m;   // rotation.x tips it flat (raised = 0)
    const apex = v3(0, MAST.h, 0);
    for (const s of [-1, 1]) poleBetween(m, v3(s * MAST.legX, 0, 0), apex, 0.06, barkM);
    mesh(m, new THREE.SphereGeometry(0.09, 10, 8), ropeM, 0, MAST.h, 0);
    const yard = new THREE.Group(); yard.position.set(0, MAST.yardY, 0.06); m.add(yard); R.yard = yard;
    const yg = new THREE.CylinderGeometry(0.045, 0.045, MAST.sailW + 0.5, 10); yg.rotateZ(Math.PI / 2); mesh(yard, yg, poleM);
    const sg = new THREE.PlaneGeometry(MAST.sailW, MAST.sailH, 14, 14); sg.translate(0, -MAST.sailH / 2 - 0.04, 0);
    const base = sg.attributes.position.array.slice();
    const sm = new THREE.Mesh(sg, std('#ffffff', { map: TX.sail, roughness: 0.85, side: THREE.DoubleSide })); sm.castShadow = true; sm.receiveShadow = true; yard.add(sm); R.sail = sm;
    sm.billow = (k, t, drop = 1) => {   // k: wind fill 0..1; drop: how far the sail is let down from the yard (0..1)
      const p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], u = x / MAST.sailW + 0.5, v = -y / (MAST.sailH + 0.04);
        const yy = y * drop, vv = v * drop, flut = 0.03 * Math.sin(t * 9 + u * 6 + v * 4) * (1 - 0.6 * k);
        p.setXYZ(i, x * (1 - 0.06 * k * Math.sin(Math.PI * vv)), yy, k * 0.62 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, vv * 1.05)) + flut * vv);
      }
      p.needsUpdate = true; sg.computeVertexNormals();
    };
    sm.billow(0, 0);
    const lineM = std('#b89a64', { roughness: 0.9 });
    R.rigging.push(poleBetween(g, v3(0, DECK + MAST.h, MAST.base), v3(0, DECK, 1.95), 0.008, lineM), poleBetween(g, v3(0, DECK + MAST.h, MAST.base), v3(0, DECK, -1.5), 0.008, lineM));
  }
  // daggerboards: planks pushed down outside the outer logs (and one at the bow)
  R.boards = BOARDS.map((b) => { const p = new THREE.Group(); p.position.set(b.x, 0, b.z); g.add(p); mesh(p, new THREE.BoxGeometry(0.05, 2.0, 0.42), std('#a87a48', { roughness: 0.75 }), 0, -0.5, 0); mesh(p, new THREE.BoxGeometry(0.09, 0.08, 0.5), std('#6e4a28'), 0, 0.5, 0); return p; });
  // the hut of leaves: four posts, woven walls, a leaf roof (an open door on the +x side)
  { const h = new THREE.Group(); g.add(h); R.hut = h; const { x0, x1, z0, z1, h: H } = HUT, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    R.hutPosts = []; for (const x of [x0, x1]) for (const z of [z0, z1]) R.hutPosts.push(mesh(h, new THREE.CylinderGeometry(0.04, 0.045, H, 8), barkM, x, DECK + H / 2, z));
    const wm = std('#ffffff', { map: TX.weave, roughness: 0.9, side: THREE.DoubleSide }); wm.map = TX.weave.clone(); wm.map.needsUpdate = true; wm.map.repeat.set(3, 2);
    R.hutWalls = [mesh(h, new THREE.BoxGeometry(x1 - x0, H * 0.92, 0.03), wm, cx, DECK + H * 0.46, z0), mesh(h, new THREE.BoxGeometry(0.03, H * 0.92, z1 - z0), wm, x0, DECK + H * 0.46, cz),
      mesh(h, new THREE.BoxGeometry(x1 - x0, H * 0.92, 0.03), wm, cx, DECK + H * 0.46, z1)];
    const lm = std('#ffffff', { map: TX.leaf, roughness: 0.85, side: THREE.DoubleSide }); lm.map.repeat.set(2, 2);
    const roof = new THREE.Group(); roof.position.set(cx, DECK + H, cz); h.add(roof); R.hutRoof = roof;
    const w = (z1 - z0) / 2 + 0.22, sl = 0.42;
    for (const s of [-1, 1]) { const p = mesh(roof, new THREE.BoxGeometry(x1 - x0 + 0.4, 0.05, Math.hypot(w, sl)), lm); p.position.set(0, sl / 2, s * w / 2); p.rotation.x = s * Math.atan2(sl, w); }
    mesh(roof, new THREE.CylinderGeometry(0.035, 0.035, x1 - x0 + 0.45, 8), poleM, 0, sl, 0).rotation.z = Math.PI / 2; }
  g.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return R;
}

export function knife() {
  const g = new THREE.Group(); g.scale.setScalar(S);
  mesh(g, new THREE.CylinderGeometry(0.018, 0.02, 0.11, 10), std('#4a2c18', { roughness: 0.6 }), 0, 0.055, 0);
  mesh(g, new THREE.BoxGeometry(0.05, 0.012, 0.02), std('#9a9ea4', { metalness: 0.8, roughness: 0.3 }), 0, 0.115, 0);
  const bl = new THREE.Shape(); bl.moveTo(-0.014, 0); bl.lineTo(0.014, 0); bl.lineTo(0.012, 0.12); bl.lineTo(-0.002, 0.16); bl.lineTo(-0.014, 0.12); bl.closePath();
  const geo = new THREE.ExtrudeGeometry(bl, { depth: 0.004, bevelEnabled: false }); geo.translate(0, 0.12, -0.002);
  mesh(g, geo, std('#e6eaee', { metalness: 1, roughness: 0.18 }));
  return g;
}

// a flat ring of foam on the water (scale it; opacity from the director)
export function ringMesh(tex) { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.6, depthWrite: false, map: tex || null })); m.userData.noAO = true; m.frustumCulled = false; return m; }
