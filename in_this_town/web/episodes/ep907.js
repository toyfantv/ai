// ep907 "Two Time Loses His Limbs": a remake of YouTube RYQNZJhA8nU (Raze24), shot for shot on its ORIGINAL soundtrack
// (build/ep907/mix.wav; tools/ep907/mktl.py makes the timeline from its words), 12.7 s, 9:16. On a suburban street (Polyfork's
// Neighborhood Pathways kit, engine/door741.js suburb(), CC BY 4.0) a gunman in a black suit, fedora and shades demands the
// turkey; the spiky-haired kid laughs that the gun isn't even loaded. Bang: an arm. "You just used your last bullet!" Bang: the
// other arm. "Running on empty now!" Bang, bang: a leg, then the other, and his torso drops onto the road. "Shed, give him the
// turkey!" Every limb shot is bigger than the last: a longer hit-stop, an impact frame, a colour-to-mono beat (only the blood
// and the limb keep colour), a punch-in or a whip pan, the limb spinning off and bouncing, toon blood, muzzle flash, tracer,
// a brass casing, speed / focus lines. Cast: procedural blocky bodies with Alti Wyre faces (no real avatars: their limbs come
// off). Vivid and clear (no Ponlai), warm amber key, render samples 1 (no sub-frame accumulation, no ghosting).
// Every state is a pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1  ?nohs=1 (no hit-stop)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { splinters } from '../engine/tree805.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { bloodFX, muzzleFlashes, tracers } from '../engine/tactical.js';
import * as K from '../engine/vfxkit/index.js';
import { suburb } from '../engine/door741.js';

let ctx;
const W = { ttTurn: -1 };
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- the timeline (the original's words, build/ep907/timeline.json; gunshots from its waveform) ----
const T = { what: 1.54, oh: 2.08, bet: 3.1, s1: 4.84, you: 5.5, s2: 8.26, run: 9.26, s3: 10.80, s4: 11.02, shed: 11.32, turkey: 12.08, end: 12.63 };
const SHOTS = [T.s1, T.s2, T.s3, T.s4];
// escalation per limb shot: hit-stop frames, mono-beat seconds, blood amount, launch speed
const ESC = [
  { hold: 3, mono: 0.12, blood: 36, power: 1.0, v: 15, up: 12, spin: 15 },
  { hold: 5, mono: 0.18, blood: 50, power: 1.2, v: 19, up: 13, spin: 19 },
  { hold: 6, mono: 0.22, blood: 62, power: 1.25, v: 21, up: 15, spin: 22 },
  { hold: 8, mono: 0.34, blood: 80, power: 1.35, v: 24, up: 17, spin: 26 },
];
const CATCH = 0.16;   // after a hit-stop the action catches back up to real time over this long
// visual time: frozen for each hit-stop, then a quick catch-up (the soundtrack never stops)
function ftOf(t) {
  if (Q.get('nohs')) return t;
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const h = SHOTS[i], d = ESC[i].hold / 60;
    if (t >= h && t < h + d) return h;
    if (t >= h + d && t < h + d + CATCH) return h + (t - h - d) * (d + CATCH) / CATCH;
  }
  return t;
}

// ---- the street (kit z 2 m = world 6.8 is the road's centre line) ----
const TT0 = v3(-62, 0, 8.2), SH0 = v3(-40, 0, 8.2), SHED0 = v3(-67.5, 0, 2.8);

// ---- helpers (ep851's) ----
const _m4 = new THREE.Matrix4();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function rs(c) {
  c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ';
  c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.visible = true; }); c.legs.forEach((l) => { l.rotation.set(0, 0, 0); l.visible = true; });
  c.hips.position.y = 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0;
}
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.6) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], s = c.root.getWorldScale(v3()).x * QS, a = c.J.ua * s, b = c.J.fa * s, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
const handOf = (c, s = 0) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
const chest = (c) => { c.root.updateMatrixWorld(true); return c.torso.localToWorld(v3(0, 1.2, 0)); };
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function face(c, name, t, ph, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme || undefined }); }
// the talking mouth: the line's letters spread over its words
function talk(t, i) { const l = ctx.TL.lines[i]; if (!l) return null; return visemeAt(l.text, l.start, l.end + 0.05, t); }

// ---- props ----
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// a chunky blocky pistol: origin at the grip's top (where the hand closes), +z out of the muzzle
function pistol() {
  const g = new THREE.Group(), metal = std('#26292f', { metalness: 0.55, roughness: 0.32 }), dark = std('#15161a', { roughness: 0.55 }), wood = std('#6b3d22', { roughness: 0.7 });
  g.slide = new THREE.Group(); g.add(g.slide);
  box(0.36, 0.34, 1.62, metal, 0, 0.36, 0.42, g.slide);
  for (let i = 0; i < 5; i++) box(0.38, 0.22, 0.04, dark, 0, 0.38, -0.25 + i * 0.09, g.slide);                    // serrations
  box(0.08, 0.08, 0.1, dark, 0, 0.56, 1.12, g.slide); box(0.2, 0.08, 0.08, dark, 0, 0.56, -0.3, g.slide);        // sights
  box(0.3, 0.2, 1.3, dark, 0, 0.12, 0.45, g);                                                                     // frame
  const grip = box(0.32, 1.0, 0.48, wood, 0, -0.38, -0.12, g); grip.rotation.x = 0.22;
  box(0.34, 0.12, 0.5, dark, 0, -0.9, -0.22, g);                                                                  // the magazine's base
  const tg = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI), dark); tg.rotation.set(Math.PI, Math.PI / 2, 0); tg.position.set(0, 0.02, 0.32); g.add(tg);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), dark); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.38, 1.25); g.add(bar);
  g.muzzle = v3(0, 0.38, 1.36); g.port = v3(0.2, 0.5, 0.45);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// a roast turkey drumstick: origin at the bone's knuckle (the hand), the meat up +y
function drumstick() {
  const g = new THREE.Group(), bone = std('#f4ecd8', { roughness: 0.45 }), meat = new THREE.MeshToonMaterial({ color: '#6e3814' });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.8, 10), bone); b.position.y = 0.2; g.add(b);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bone); k.position.set(s * 0.09, -0.2, 0); g.add(k); }
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), meat); m.scale.set(0.82, 1.6, 0.82); m.position.y = 1.15; g.add(m);
  const crisp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshToonMaterial({ color: '#b26a30' })); crisp.position.set(0.25, 1.2, 0.3); crisp.scale.set(1, 1.2, 0.5); g.add(crisp);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// the cut ends: a toon-red disc with a darker rim and a bone stub
function wound(r, along = 'y') {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 20), new THREE.MeshToonMaterial({ color: '#6a0008' }));
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.08, 20), new THREE.MeshToonMaterial({ color: '#d0101e', emissive: '#5a0008', emissiveIntensity: 0.4 }));
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, 0.12, 12), std('#f6efdf', { roughness: 0.4 }));
  g.add(rim, inner, bone);
  if (along === 'x') g.rotation.z = Math.PI / 2;
  return g;
}

// ---- the cast ----
// jointify() reads each mesh's GEOMETRY bounds (captured avatars are baked that way); makeCharacter's parts sit at mesh.position,
// so unbaked it pulled every leg, shoe, sleeve and hand onto its pivot (the soles ended a stud above the road: final 487).
function bakeLimbs(c) {
  const bake = (m) => { m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); };
  [...c.legs, ...c.arms].forEach((g) => g.children.filter((m) => m.isMesh).forEach(bake));
  // the sleeve in two, so there is a real elbow: y 0.13 .. -0.95 and -0.65 .. -1.37 (they overlap)
  c.arms.forEach((g) => {
    const m = g.children.filter((x) => x.isMesh)[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / (b.max.y - b.min.y), k).translate(0, (y0 + y1) / 2, 0);
    const lo = m.clone(); lo.geometry = piece(-0.65, -1.37, 0.985); m.geometry = piece(0.13, -0.95, 1); g.add(lo);
  });
}
// the lowest point of what he stands on: the visible legs, else the torso's block
const _bc = new THREE.Vector3();
function soleY(c) {
  c.root.updateMatrixWorld(true); let lo = 1e9; const list = [];
  c.legs.forEach((l) => { if (l.visible) l.traverse((m) => { if (m.isMesh) list.push(m); }); });
  if (!list.length) list.push(c.torso.children.find((m) => m.isMesh));
  for (const m of list) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); }
  return lo;
}
// soles on the road (airborne: only never below it)
function plant(c, air = false) { const d = soleY(c) - W.floor; if (!air || d < 0) c.root.position.y -= d; c.root.updateMatrixWorld(true); }
// soft contact shadows: one under each sole, the dropped torso and each limb
function contactShadows(scene) {
  const tex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const list = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: '#06060f', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = -1; m.visible = false; scene.add(m); list.push(m); }
  let n = 0;
  const put = (p, w, d, yaw, h, k = 0.9) => { const m = list[n++]; const a = k * (1 - clamp(h / 1.6)); m.visible = a > 0.02; m.position.set(p.x, W.floor + 0.045, p.z); m.scale.set(w, 1, d); m.rotation.y = yaw; m.material.opacity = a; };
  return () => {
    n = 0; list.forEach((m) => { m.visible = false; });
    for (const c of [W.tt, W.gun0, W.shed]) {
      const yaw = c.root.rotation.y; let any = false;
      c.legs.forEach((l) => { if (!l.visible) return; any = true; const p = l.localToWorld(v3(0, -2, 0.07)); put(p, 2.0, 2.4, yaw, Math.max(0, p.y - W.floor)); });
      if (!any) { const p = c.torso.localToWorld(v3(0, 0, 0)); put(p, 3.4, 2.4, yaw, Math.max(0, p.y - W.floor)); }
    }
    W.limbs.forEach((L) => { if (!L.obj.visible) return; const p = L.obj.position, ax = v3(0, 1, 0).applyQuaternion(L.obj.quaternion); put(p, 1.9, 3.0, Math.atan2(ax.x, ax.z), Math.max(0, p.y - W.floor - 0.5)); });
  };
}
function castOf(spec, cache) {
  const c = makeCharacter({ caustic: false, scale: QS, ...spec });
  // Alti Wyre faces on the procedural head; its own drawn face planes off
  c.neck.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry').forEach((m) => { m.visible = false; m.userData.off = true; });
  c.lid = null;
  attachAlti(c, [c.head], { ...spec, alti: true }, cache);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  bakeLimbs(c); jointify(c);
  W.scene.add(c.root);
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  return c;
}

// ---- limb physics: precomputed once (deterministic), looked up by time ----
const SIMDT = 1 / 480, SIMN = 480 * 3;
function simulate(L) {
  // L: { p0, q0, v, w, corners (local), floor }
  const p = L.p0.clone(), q = L.q0.clone(), v = L.v.clone(), w = L.w.clone(), out = [];
  const tq = new THREE.Quaternion(), tmp = v3(), G = 34;
  let rest = false, down = false;
  for (let i = 0; i < SIMN; i++) {
    out.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w]);
    if (rest) continue;
    v.y -= G * SIMDT; p.addScaledVector(v, SIMDT);
    const wl = w.length(); if (wl > 1e-6) { tq.setFromAxisAngle(tmp.copy(w).divideScalar(wl), wl * SIMDT); q.premultiply(tq).normalize(); }
    // the lowest corner against the road
    let lo = 1e9; for (const c of L.corners) { const y = tmp.copy(c).applyQuaternion(q).add(p).y; if (y < lo) lo = y; }
    if (lo < L.floor || down) {   // down: it has stopped bouncing, so it stays on the road while it tips flat
      p.y += L.floor - lo;
      if (down) v.y = 0; else if (v.y < 0) { v.y = -v.y * 0.27; v.x *= 0.6; v.z *= 0.6; w.multiplyScalar(0.5); if (v.y < 1.6) v.y = 0; }
      const sp = Math.hypot(v.x, v.z);
      if (v.y === 0) { down = true;   // sliding: friction, and the limb settles onto its broadest face
        v.x *= Math.pow(0.02, SIMDT); v.z *= Math.pow(0.02, SIMDT); w.multiplyScalar(Math.pow(1e-6, SIMDT));
        const up = v3(0, 1, 0).applyQuaternion(q.clone().invert()); const ax = Math.abs(up.x) > Math.abs(up.z) ? 'x' : 'z';   // never on its end: a limb lies on a long face
        const want = v3(); want[ax] = Math.sign(up[ax]); const qa = new THREE.Quaternion().setFromUnitVectors(want.clone().applyQuaternion(q), v3(0, 1, 0)).multiply(q);
        q.slerp(qa, 1 - Math.pow(1e-6, SIMDT));
        if (sp < 0.05 && w.length() < 0.05 && Math.abs(Math.abs(up[ax]) - 1) < 1e-4) rest = true;
      }
    }
  }
  return out;
}

// ---- Two Time ----
function poseTT(t) {
  const c = W.tt; rs(c);
  const ft = t;
  c.root.position.copy(TT0); c.root.position.y = W.floor; c.root.rotation.y = Math.PI / 2;   // faces +x (the gunman)
  const gone = SHOTS.map((s) => ft >= s);
  // which limb each shot takes: the near arm, the far arm, the near leg, the far leg
  c.arms[0].visible = !gone[0]; c.arms[1].visible = !gone[1]; c.legs[0].visible = !gone[2]; c.legs[1].visible = !gone[3];
  W.wounds.forEach((w, i) => { w.visible = gone[i]; });
  let fc = 'smirk', look = chest(W.gun0) , vis = null;
  // the body: breathing; flinches back at each hit
  const br = Math.sin(t * 2.2) * 0.02;
  c.torso.rotation.x = br;
  for (let i = 0; i < 4; i++) { const a = ft - SHOTS[i]; if (a >= 0 && a < 0.5) { const k = Math.sin(clamp(a / 0.5) * Math.PI) * (1 - a / 0.5); c.torso.rotation.x -= 0.32 * k * ESC[i].power; c.torso.rotation.z += (i % 2 ? -1 : 1) * 0.2 * k; } }
  if (ft < T.s1) {                                              // the taunt: hands out, "come on"
    fc = ft < T.what ? 'skeptic' : ft < T.oh ? 'smirk' : 'smug';
    const g = smooth(T.oh - 0.2, T.oh + 0.2, ft) * (1 - smooth(T.s1 - 0.2, T.s1, ft));
    const sw = Math.sin(ft * 5) * 0.15 * g;
    c.root.updateMatrixWorld(true);
    reach(c, 0, side(c, 0, 2.5 + sw, 2.0 + 0.5 * g, 0.8 * g + 0.2), v3(c.sx[0], -1, -0.3));
    reach(c, 1, side(c, 1, 2.5 - sw, 2.0 + 0.5 * g, 0.8 * g + 0.2), v3(c.sx[1], -1, -0.3));
    vis = talk(ft, 2) || talk(ft, 3);
  } else if (ft < T.s2) {                                       // one arm: hurt, then smug again
    const a = ft - T.s1;
    fc = a < 0.55 ? 'scream' : ft < T.you - 0.1 ? 'pain' : 'smirk';
    if (ft > 7.55) fc = 'smug';
    c.root.updateMatrixWorld(true);
    if (!gone[0]) relax(c, 0);
    reach(c, 1, side(c, 1, 1.75, 2.6 + (ft > T.you ? 0.9 * smooth(T.you, T.you + 0.3, ft) : 0), ft > T.you ? 1.3 : 0.4), v3(c.sx[1], -1, -0.3));   // a finger raised at "your last bullet"
    vis = talk(ft, 4);
  } else if (ft < T.s3) {
    const a = ft - T.s2;
    fc = a < 0.55 ? 'scream' : ft < T.run ? 'pain' : 'nervous';
    vis = talk(ft, 5);
    c.torso.rotation.x += Math.sin(ft * 9) * 0.03 * smooth(T.run, T.run + 0.3, ft);
  } else if (ft < T.s4) {                                       // one leg: lurches toward the missing one
    const a = ft - T.s3, k = smooth(0, 0.18, a);
    c.root.rotation.z = -0.22 * k;
    c.legs[1].rotation.z = 0.22 * k;   // the last sole stays flat on the road
    fc = 'scream';
  } else {                                                      // no legs: the torso drops onto the road
    const a = ft - T.s4, h = 2, fall = Math.sqrt(2 * h * QS / 34);
    const y = a < fall ? h - 0.5 * 34 / QS * a * a : 0;
    const b = a - fall; const bounce = b > 0 && b < 0.2 ? Math.sin(b / 0.2 * Math.PI) * 0.35 : 0;
    c.hips.position.y = Math.max(0.06, y) + bounce;
    c.root.rotation.z = -0.22 * (1 - smooth(0, fall + 0.25, a)) + (b > 0 ? 0.08 * Math.sin(b * 14) * Math.exp(-b * 6) : 0);
    fc = a < 0.45 ? 'scream' : ft < T.shed - 0.05 ? 'dizzy' : 'terrified';
    vis = talk(ft, 6);
  }
  { const a = ft - T.s4, fall = Math.sqrt(2 * 2 * QS / 34); plant(c, a >= 0 && a < fall + 0.2); }
  lookAtP(c, headP(W.gun0), 0.8); if (ft > T.s4) c.neck.rotation.y += 0.55 * smooth(T.shed - 0.1, T.shed + 0.15, ft) * W.ttTurn;   // his face stays to the camera
 
  face(c, fc, t, 0.3, { noBlink: ['scream', 'dizzy', 'terrified'].includes(fc), viseme: vis });
  c.root.updateMatrixWorld(true);
}

// ---- the gunman ----
function aimAt(i) {   // where shot i lands: the limb's centre at that moment
  return W.hitP[i];
}
function poseGun(t) {
  const c = W.gun0; rs(c);
  const ft = t;
  c.root.position.copy(SH0); c.root.position.y = W.floor; c.root.rotation.y = -Math.PI / 2;   // faces -x
  let fc = ft < 1.0 ? 'angry' : 'smug', vis = talk(ft, 0);
  // the target: Two Time's chest, then each limb before its shot
  let tgt = chest(W.tt);
  for (let i = 0; i < 4; i++) if (ft > SHOTS[i] - (i === 3 ? 0.12 : 0.9) && ft < SHOTS[i] + 0.25) tgt = aimAt(i);
  if (ft > T.s4 + 0.25) tgt = chest(W.tt).add(v3(0, -1.5, 0));
  W.aimT = tgt;
  c.root.updateMatrixWorld(true);
  const sh = c.arms[0].getWorldPosition(v3());
  let dir = tgt.clone().sub(sh).normalize();
  // the recoil kick: the barrel flips up and settles
  let kick = 0; for (let i = 0; i < 4; i++) { const a = ft - SHOTS[i]; if (a >= 0 && a < 0.35) kick = Math.max(kick, (0.32 + 0.06 * i) * Math.exp(-a * 14) * Math.min(1, a * 60 + 0.4)); }
  dir.applyAxisAngle(v3(0, 0, 1).applyQuaternion(c.root.quaternion).normalize(), 0);   // (no roll)
  const up = v3(0, 1, 0); const rgt = dir.clone().cross(up).normalize(); dir.applyAxisAngle(rgt, kick).normalize();
  const L = (c.J.ua + c.J.fa) * QS * 0.985;
  reach(c, 0, sh.clone().addScaledVector(dir, L), v3(c.sx[0] * 0.3, -1, 0));
  // the left hand: on his hip
  reach(c, 1, side(c, 1, 1.35, 2.2, 0.35), v3(c.sx[1], -0.4, -1));
  c.torso.rotation.x = -kick * 0.25;
  fc = ft < 1.0 ? 'angry' : ft < T.s1 - 0.3 ? 'smug' : 'focused';
  for (let i = 0; i < 4; i++) if (ft >= SHOTS[i] && ft < SHOTS[i] + 0.6) fc = i === 3 ? 'grin' : 'smirk';
  if (ft > T.s4 + 0.6) fc = 'smug';
  c.root.updateMatrixWorld(true);
  plant(c); lookAtP(c, tgt, 0.75);
  face(c, fc, t, 0.7, { viseme: vis });
  c.root.updateMatrixWorld(true);
  // the pistol in his hand, along the forearm
  const hand = handOf(c, 0), elb = c.elbow[0].getWorldPosition(v3()), fwd = hand.clone().sub(elb).normalize();
  W.pistol.position.copy(hand).addScaledVector(fwd, -0.12);
  W.pistol.up.copy(v3(0, 1, 0)); W.pistol.lookAt(W.pistol.position.clone().add(fwd));
  // the slide blows back on each shot
  let sl = 0; for (let i = 0; i < 4; i++) { const a = ft - SHOTS[i]; if (a >= 0 && a < 0.12) sl = Math.max(sl, Math.sin(a / 0.12 * Math.PI)); }
  W.pistol.slide.position.z = -0.42 * sl;
  W.pistol.updateMatrixWorld(true);
}

// ---- Shed ----
function poseShed(t) {
  const c = W.shed; rs(c); const ft = t;
  c.root.position.copy(SHED0); c.root.position.y = W.floor; c.root.rotation.y = yawTo(SHED0, SH0) - 0.35 - 0.75 * smooth(T.s4 + 0.4, T.turkey, t);
  let fc = 'neutral', vis = null, cower = 0;
  for (let i = 0; i < 4; i++) { const a = ft - SHOTS[i]; if (a >= 0 && a < 1.2) cower = Math.max(cower, Math.sin(clamp(a / 0.15) * Math.PI / 2) * (1 - smooth(0.6, 1.2, a))); }
  if (ft < T.what) fc = 'nervous'; else if (ft < 2.1) { fc = 'surprised'; vis = talk(ft, 1); } else if (ft < T.s1) fc = 'nervous'; else fc = 'terrified';
  if (cower > 0.3) fc = 'scared';
  c.root.updateMatrixWorld(true);
  // the drumstick in the right hand at the chest (held out to the gunman at the end), the left hand up when he flinches
  const give = smooth(T.turkey - 0.15, T.turkey + 0.3, ft);
  const hold = side(c, 0, 1.2, 2.0, 1.3).lerp(side(c, 0, 1.2, 2.1, 2.0), give);
  reach(c, 0, hold, v3(c.sx[0], -1, -0.3));
  reach(c, 1, side(c, 1, 1.0, lerp(2.6, 5.0, cower), lerp(0.6, 1.6, cower)), v3(c.sx[1], -1, -0.3));
  c.torso.rotation.x = -0.12 * cower; 
  plant(c);
  lookAtP(c, ft < T.s1 ? headP(W.gun0) : ft < T.shed ? chest(W.tt) : headP(W.gun0), lerp(0.8, 0.15, smooth(T.shed, T.turkey, ft)));
  face(c, fc, t, 0.1, { noBlink: fc === 'terrified' || fc === 'scared', viseme: vis });
  c.root.updateMatrixWorld(true);
  const hand = handOf(c, 0), elb = c.elbow[0].getWorldPosition(v3()), fwd = hand.clone().sub(elb).normalize();
  W.turkey.position.copy(hand).addScaledVector(fwd, 0.05);
  W.turkey.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0, 1, 0).lerp(fwd.clone().multiplyScalar(-1), 0.15).normalize());
  W.turkey.rotateX(-0.25);
  W.turkey.updateMatrixWorld(true);
}

// ---- the flying limbs ----
function limbsAt(ft) {
  W.limbs.forEach((L, i) => {
    const a = ft - SHOTS[i]; L.obj.visible = a >= 0;
    if (!L.obj.visible) return;
    const k = Math.min(SIMN - 1, Math.max(0, Math.floor(a / SIMDT))), s = L.path[k];
    L.obj.position.set(s[0], s[1], s[2]); L.obj.quaternion.set(s[3], s[4], s[5], s[6]);
    L.obj.updateMatrixWorld(true);
  });
}

// ---- particles: muzzle smoke, casings, puffs where limbs land ----
function particles(t, ft) {
  const dl = [], sl = [];
  W.pistol.updateMatrixWorld(true);
  for (let i = 0; i < 4; i++) {
    const s = SHOTS[i]; if (ft < s) continue;
    const mz = W.muzzleAt[i], dir = W.dirAt[i];
    for (let j = 0; j < 6 + i * 2; j++) dl.push({ t0: s + j * 0.01, pos: mz.clone(), vel: dir.clone().multiplyScalar(3 + R(j + i * 9) * 3).add(v3((R(j + 3) - 0.5) * 2, 1 + R(j + 5), (R(j + 7) - 0.5) * 2)), size: 0.7 + 0.2 * i, grow: 2.4, dur: 1.1, color: '#f0eee8', alpha: 0.5, rise: 0.7 });
    // the brass casing: out of the port, up and to the gunman's right, tumbling onto the road
    sl.push({ t0: s + 0.02, pos: W.portAt[i].clone(), vel: W.ejectAt[i].clone(), dur: 2.5, size: 1, len: 1, color: '#e0b23e', g: 34, floor: W.floor + 0.08, spin: 22 });
    // a puff where the limb first hits the road
    const L = W.limbs[i]; if (L.land != null && ft > s + L.land) for (let j = 0; j < 6; j++) dl.push({ t0: s + L.land + j * 0.01, pos: L.landP.clone().add(v3((R(j + 40 + i) - 0.5) * 1.5, 0.2, (R(j + 41 + i) - 0.5) * 1.5)), vel: v3((R(j + 42) - 0.5) * 4, 0.8, (R(j + 43) - 0.5) * 4), size: 0.9, grow: 2, dur: 0.8, color: '#d9d2c4', alpha: 0.4, rise: 0.3 });
  }
  if (ft > T.s4 + 0.3) { const p = W.tt.root.position.clone(); for (let j = 0; j < 10; j++) dl.push({ t0: T.s4 + 0.3 + j * 0.01, pos: p.clone().add(v3((R(j + 60) - 0.5) * 3, 0.2, (R(j + 61) - 0.5) * 3)), vel: v3((R(j + 62) - 0.5) * 6, 1, (R(j + 63) - 0.5) * 6), size: 0.7, grow: 1.8, dur: 0.4, color: '#d9d2c4', alpha: 0.3, rise: 0.2 }); }
  W.smoke.set(ft, dl); W.casings.set(ft, sl);
}

// ---- shots (9:16; action wide, full bodies; punch-ins as short inserts) ----
function shots() {
  const S = [], add = (name, t0, f) => S.push({ name, t0: () => t0, f, t1: () => 0 });
  const mid = () => TT0.clone().lerp(SH0, 0.5);
  add('demand', 0, (u) => { const h = headP(W.gun0); return { pos: h.clone().add(v3(lerp(-11.5, -10.2, u), -1.4, lerp(9.5, 8.6, u))), look: h.clone().add(v3(-1.2, -2.5, 0)), fov: 52 }; });
  add('what', 1.42, (u) => { const a = headP(W.shed), b = headP(W.tt); const m = a.clone().lerp(b, 0.5); return { pos: m.clone().add(v3(lerp(5.5, 5.0, u), -0.8, 15.5)), look: m.clone().add(v3(0.6, -3.5, 0)), fov: 52 }; });
  add('taunt', 2.0, (u) => { const h = headP(W.tt); return { pos: h.clone().add(v3(lerp(8.6, 7.8, u), -1.2, lerp(10.5, 9.6, u))), look: h.clone().add(v3(0.3, -2.7, 0)), fov: 54 }; });
  // limb shot 1: a 3/4 wide over the gunman's shoulder
  add('w1', 4.5, (u) => ({ pos: v3(lerp(-26.5, -27.5, u), 5.6, 13.6), look: v3(-58, 3.4, 7.8), fov: 40 }));
  add('p1', 4.93, (u) => { const L = W.limbs[0].obj.getWorldPosition(v3()); return { pos: L.clone().add(v3(4.5 - 1.2 * u, 1.6, 7.5 - 1.5 * u)), look: L, fov: 46 }; });
  add('w1b', 5.13, (u) => ({ pos: v3(-28.5, 6.2, 15.0), look: v3(-61, 2.8, 9.0), fov: 44 }));
  add('onearm', 5.42, (u) => { const h = headP(W.tt); return { pos: h.clone().add(v3(lerp(9.6, 8.6, u), -1.0, lerp(11.5, 10.4, u))), look: h.clone().add(v3(0.2, -2.7, 0)), fov: 56 }; });
  // limb shot 2: the reverse 3/4 from in front of Two Time, a whip pan after the arm
  add('w2', 8.02, (u, t) => { const ft = W.ft; const L = W.limbs[1].obj.visible ? W.limbs[1].obj.getWorldPosition(v3()) : TT0.clone().add(v3(0, 3, 0)); const k = smooth(T.s2 + 0.1, T.s2 + 0.45, ft);
    const base = v3(-51, 0.6, 7.8); return { pos: v3(lerp(-85, -86, u), lerp(5.0, 5.4, u), 15.5), look: base.lerp(v3(L.x, Math.max(1.5, L.y), L.z), k * 0.96), fov: 42 }; });
  add('empty', 9.18, (u) => { const h = headP(W.tt); return { pos: h.clone().add(v3(lerp(10.5, 9.6, u), -0.6, lerp(12.5, 11.5, u))), look: h.clone().add(v3(-0.6, -2.6, -0.5)), fov: 58 }; });
  // limb shots 3 and 4: a low wide, a punch-in on the drop
  add('w3', 10.55, (u) => ({ pos: v3(lerp(-30, -31.5, u), 2.8, 13.8), look: v3(-58, 3.0, 8.2), fov: 40 }));
  add('p3', 11.07, (u) => { const p = W.tt.root.position; return { pos: p.clone().add(v3(1.5 - 0.6 * u, 2.6, -9.8)), look: p.clone().add(v3(0, 1.6, 0)), fov: 50 }; });
  add('w3b', 11.19, (u) => ({ pos: v3(-32, 3.2, 14.5), look: v3(-60, 1.8, 8.5), fov: 42 }));
  add('torso', 11.32, (u) => { const p = W.tt.root.position; return { pos: p.clone().add(v3(lerp(7.5, 6.7, u), 2.6, lerp(10.5, 9.5, u))), look: p.clone().add(v3(-1.0, 1.4, -0.3)), fov: 58 }; });
  add('shed', 12.0, (u) => { const h = headP(W.shed); return { pos: h.clone().add(v3(lerp(-1.8, -1.4, u), -0.5, lerp(12.4, 11.4, u))), look: h.clone().add(v3(0.9, -2.8, 0)), fov: 56 }; });
  S.sort((a, b) => a.t0() - b.t0());
  S.forEach((x, i) => { if (S[i + 1]) { const v = S[i + 1].t0(); x.t1 = () => v; } }); S[S.length - 1].t1 = () => ctx.dur + 1; void mid; return S;
}

// ---- colour, impact frames, speed lines ----
function hitIdx(t, span) { for (let i = 3; i >= 0; i--) { const h = SHOTS[i]; if (t >= h && t < h + span(i)) return i; } return -1; }
function colourAt(t) {
  const cm = W.cm; if (Q.get('nocm')) return cm.set({ mono: 0 });
  const i = hitIdx(t, (k) => ESC[k].hold / 60 + ESC[k].mono);
  if (i < 0) return cm.set({ mono: 0 });
  const end = SHOTS[i] + ESC[i].hold / 60 + ESC[i].mono, k = 1 - smooth(end - 0.05, end, t);
  return cm.set({ mono: k, contrast: 1.55, only: [W.limbs[i].obj, W.blood.mesh, W.blood.line, ...(i === 3 ? [W.limbs[2].obj] : [])], keepSat: 1.5, tint: '#ffffff' });
}
// impact frames (one clean two-tone frame on contact; the last shot gets two): actionfx impact 1 = white on black, 2 = inverted
function impactAt(t) {
  const f = Math.round(t * 60);
  const plan = { [Math.round(T.s1 * 60)]: 1, [Math.round(T.s2 * 60)]: 2, [Math.round(T.s3 * 60)]: 1, [Math.round(T.s4 * 60)]: 2, [Math.round(T.s4 * 60) + 1]: 1 };
  return plan[f] || 0;
}
function vfx(t, ft, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  for (let i = 0; i < 4; i++) { const q = K.remap(t, SHOTS[i] + ESC[i].hold / 60, SHOTS[i] + ESC[i].hold / 60 + 0.4 + 0.05 * i); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = (0.03 + 0.008 * i) * (1 - q); at(W.hitP[i]); } }
  if (im.uChroma) im.uChroma.value = 0;   // no colour split: its offset copies of every edge read as ghosting (final 487)
  const sh = W.shotName, f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  let focus = 0; for (let i = 0; i < 4; i++) focus = Math.max(focus, f(SHOTS[i], 0.3 + 0.08 * i, 0.6 + 0.12 * i));
  if (sh === 'p1' || sh === 'p3') focus = Math.max(focus, 0.75);
  const streak = (sh === 'w2' && ft > T.s2 + 0.08 && ft < T.s2 + 0.5) ? 0.75 : (sh === 'w1' && ft > T.s1 && ft < T.s1 + 0.3) ? 0.45 : (sh === 'w3' && ft > T.s3 && ft < T.s4 + 0.3) ? 0.55 : 0;
  // the focus centre: the hit point on screen
  let cx = 0.5, cy = 0.45; const hi = hitIdx(t, (k) => 0.45 + 0.08 * k);
  if (hi >= 0) { const p = W.hitP[hi].clone().project(cam); cx = clamp(p.x * 0.5 + 0.5, 0.15, 0.85); cy = clamp(0.5 - p.y * 0.5, 0.15, 0.85); }
  W.afx.set(t, { focus, streak, angle: sh === 'w2' ? 0.05 : -0.25, cx, cy, impact: impactAt(t) });
}

// ---- the frame ----
function renderAt(t) {
  const ft = ftOf(t); W.ft = ft;
  applyEnv(ctx, W.ENV);
  for (let pass = 0; pass < 2; pass++) { poseTT(ft); poseShed(ft); poseGun(ft); W.scene.updateMatrixWorld(true); }
  limbsAt(ft); W.contact();
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(';')[Math.round(t * 100) % cq.split(';').length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // camera shake after each shot, harder each time (from the end of the hit-stop)
  let shake = 0; for (let i = 0; i < 4; i++) { const a = t - SHOTS[i] - ESC[i].hold / 60; if (a > 0 && a < 0.45) shake = Math.max(shake, (0.5 + 0.3 * i) * (1 - a / 0.45)); }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x); W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // muzzle flash (2-3 frames), its light, the tracer
  W.flashes.clear();
  let fl = 0;
  for (let i = 0; i < 4; i++) { const a = ft - SHOTS[i]; if (a >= 0 && a < 0.05) { const k = 1 - a / 0.05 * 0.5; W.flashes.set(i, W.muzzleAt[i], W.dirAt[i], k, 1.4 + 0.35 * i); fl = Math.max(fl, k); } }
  W.flashes.end(); W.mLight.intensity = fl * 90; W.mLight.position.copy(W.muzzleAt[0]);
  W.tracers.update(ft);
  W.blood.update(ft);
  particles(t, ft);
  vfx(t, ft, cam);
  colourAt(t);
  const flash = SHOTS.reduce((m, s, i) => (t >= s && t < s + 1 / 60 * (1 + (i > 1 ? 1 : 0)) ? Math.max(m, 0.18 + 0.06 * i) : m), 0);
  frame(ctx, ft, sh, { steady: !sh.name.startsWith('w'), shake, flash, flashColor: '#fff6e8', shadowSpan: 60, capT: t });
  ctx.cap.style.opacity = '1';
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep907', { look: 'pro' });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '92px', top: '1290px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green{color:#5dff6a}#cap .orange{color:#ffa63a}#cap .pink{color:#ff6ad5}'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'smug', 'smirk', 'skeptic', 'angry', 'focused', 'grin', 'surprised', 'nervous', 'scared', 'terrified', 'scream', 'pain', 'dizzy', 'shocked', 'blink']);
  // ---- light: the warm recipe (ep850 flag): an amber key, a cool dim fill, vivid and clear (no Ponlai, no haze, no bloom) ----
  W.ENV = { ...DAY, ...P({ top: '#3f86d8', horizon: '#ffd8aa', haze: '#eccfae', sunColor: '#ffd29e', hemiSky: '#c4d4ee', hemiGround: '#6a5a44' }),
    sunDir: v3(qn('sx', -0.38), 0.62, qn('sz', 0.7)), sunI: qn('sun', 2.15), sunDisc: 0, hemiI: qn('hem', 0.55), amb: 0.06, envI: 0.38, bounce: 0.3, exposure: qn('ex', 1.22),
    bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
  applyEnv(ctx, W.ENV);
  W.rims = [new THREE.DirectionalLight('#ff3399', 0.9), new THREE.DirectionalLight('#1ab2ff', 1.0)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  // ---- the street ----
  W.sub = await suburb(scene);
  // the parked school bus would stand in the shoot-out: off the street
  for (const id of ['yellow-school-bus']) { try { W.sub.place.of(id).forEach((o) => { o.visible = false; }); } catch (e) { console.warn('hide ' + id, e.message); } }
  W.sub.group.updateMatrixWorld(true);
  { const rc = new THREE.Raycaster(v3(-55, 60, 8), v3(0, -1, 0)); const hs = rc.intersectObject(W.sub.group, true).filter((h) => { let o = h.object, v = true; while (o) { v = v && o.visible; o = o.parent; } return v; }); W.floor = hs.length ? hs[0].point.y : 0;
    console.warn('floor hits ' + hs.slice(0, 3).map((h) => h.point.y.toFixed(2) + ':' + h.object.name).join(' ')); }
  // an A-frame sign on the far pavement: the TOY FAN TV card and the two song covers (the easter eggs)
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]);
    const card = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); });
    const sign = (tex, p, ry, wd = 3.4, ht = 3.4) => { const g = new THREE.Group(); const legM = std('#3a3a40'); box(wd + 0.4, ht + 0.4, 0.2, std('#fbfbf6'), 0, ht / 2 + 1.6, 0, g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, ht), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); m.position.set(0, ht / 2 + 1.6, 0.11); g.add(m);
      box(0.18, 1.8, 0.18, legM, -wd / 2, 0.9, 0, g); box(0.18, 1.8, 0.18, legM, wd / 2, 0.9, 0, g); g.position.copy(p); g.rotation.y = ry; scene.add(g); return g; };
    if (ll) sign(ll, v3(-80, W.floor, -7.5), 0.25); if (so) sign(so, v3(-48, W.floor, -7.8), -0.1); sign(card, v3(-64, W.floor, -8.2), 0.05, 5.2, 2.6); }
  // ---- the cast ----
  U.skinGlow = 0.12;
  const cache = {};
  const sun = canvasTex(256, 256, (x, w) => { x.translate(w / 2, w / 2); x.strokeStyle = '#2f4f86'; x.fillStyle = '#2f4f86'; x.lineWidth = 9; for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(30, -10); x.quadraticCurveTo(80, -40, 100, 10); x.lineTo(60, 8); x.fill(); } x.beginPath(); x.arc(0, 0, 30, 0, 7); x.stroke(); });
  const blame = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d4202c'; x.font = '900 52px Arial'; x.textAlign = 'center'; x.fillText('BLAME', w / 2, 92); x.fillText('JOHN.', w / 2, 150); x.fillStyle = '#f5cd30'; x.fillRect(108, 166, 40, 36); x.fillStyle = '#2c64c8'; x.fillRect(108, 202, 40, 40); });
  W.tt = castOf({ skin: '#f1f0ec', shirt: '#1f2d4a', sleeves: '#1f2d4a', pants: '#8b93a3', shoes: '#e6e8ee', hair: '#1b2740', hairStyle: 'spiky' }, cache);
  W.gun0 = castOf({ skin: '#eeeae4', shirt: '#17181d', sleeves: '#17181d', pants: '#17181d', shoes: '#7a4426', hair: '#111114', hairStyle: 'short', collar: '#f4f4f4' }, cache);
  W.shed = castOf({ skin: '#f5cd30', shirt: '#f6f6f2', sleeves: '#f6f6f2', pants: '#2c64c8', shoes: '#22252c', hair: '#3a2416', hairStyle: 'bacon' }, cache);
  const decal = (c, tex, y = 1.05) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); d.position.set(0, y, 0.505); c.torso.add(d); };
  decal(W.tt, sun); decal(W.shed, blame, 1.0);
  // the gunman: a black fedora with a red band, shades, a tie
  { const n = W.gun0.neck; const hat = new THREE.Group(); const hm = std('#1d1d22', { roughness: 0.75 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.12, 0.08, 28), hm); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 0.62, 28), hm); crown.position.y = 0.34;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.745, 0.75, 0.14, 28), std('#b01822')); band.position.y = 0.1; hat.add(brim, crown, band); hat.position.set(0, 1.38, 0); hat.rotation.x = -0.06; n.add(hat);
    hat.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const gl = std('#08080a', { roughness: 0.15, metalness: 0.4 }); for (const s of [-1, 1]) box(0.5, 0.3, 0.06, gl, s * 0.3, 0.8, 0.66, n); box(0.2, 0.06, 0.06, gl, 0, 0.86, 0.66, n);
    box(0.24, 1.0, 0.04, std('#7a0d14'), 0, 1.25, 0.52, W.gun0.torso); }
  W.pistol = pistol(); scene.add(W.pistol);
  W.turkey = drumstick(); W.turkey.scale.setScalar(0.78); scene.add(W.turkey);
  // the cut ends on the body (shoulders: on the torso's sides; hips: under the torso)
  W.wounds = [];
  { const c = W.tt; const ws = [[c.arms[0], 'x'], [c.arms[1], 'x'], [c.legs[0], 'y'], [c.legs[1], 'y']];
    ws.forEach(([lp, ax], i) => { const w = wound(i < 2 ? 0.4 : 0.42, ax); const p = lp.position.clone();
      if (i < 2) { w.position.set(Math.sign(p.x) * 1.02, 1.25, 0); c.torso.add(w); } else { w.position.set(p.x, -0.02, 0); c.hips.add(w); }
      w.visible = false; W.wounds.push(w); }); }
  // ---- the limbs that come off: copies of Two Time's own, with a cut end ----
  W.limbs = [];
  { const c = W.tt; [c.arms[0], c.arms[1], c.legs[0], c.legs[1]].forEach((src, i) => {
      const body = src.clone(true); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.visible = true;
      const obj = new THREE.Group(); obj.add(body); obj.scale.setScalar(QS);
      const cap = wound(i < 2 ? 0.46 : 0.46); cap.position.set(0, i < 2 ? 0.13 : 0.03, 0); body.add(cap);
      obj.updateMatrixWorld(true); const cen = obj.worldToLocal(new THREE.Box3().setFromObject(body).getCenter(v3())); body.position.copy(cen).negate();
      obj.matrixAutoUpdate = true; obj.visible = false; scene.add(obj); W.limbs.push({ obj, src, cen }); }); }
  W.contact = contactShadows(scene);
  W.smoke = smoke(scene, 220);
  W.casings = splinters(scene, 12, new THREE.CylinderGeometry(0.07, 0.07, 0.24, 10).rotateX(Math.PI / 2));
  W.afx = installActionFX(ctx);
  // ---- the moments of the four shots: where the gun is, where each bullet lands, where each limb starts ----
  W.ft = 0; W.hitP = [0, 1, 2, 3].map(() => v3());
  W.muzzleAt = []; W.dirAt = []; W.portAt = []; W.ejectAt = [];
  for (let i = 0; i < 4; i++) {
    const t0 = SHOTS[i] - 1e-3;
    poseTT(t0); poseShed(t0); W.scene.updateMatrixWorld(true);
    const L = W.limbs[i]; const box3 = new THREE.Box3().setFromObject(L.src);
    W.hitP[i] = box3.getCenter(v3()).add(v3(0, i < 2 ? 0.35 : 0.4, 0));
    poseGun(t0); poseTT(t0); W.scene.updateMatrixWorld(true);
    L.src.updateMatrixWorld(true);
    const p0 = v3(), q0 = new THREE.Quaternion(), s0 = v3(); L.src.matrixWorld.decompose(p0, q0, s0); p0.copy(L.src.localToWorld(L.cen.clone()));
    const mz = W.pistol.localToWorld(W.pistol.muzzle.clone()), port = W.pistol.localToWorld(W.pistol.port.clone());
    const dir = W.hitP[i].clone().sub(mz).normalize();
    W.muzzleAt.push(mz); W.dirAt.push(dir); W.portAt.push(port);
    const right = dir.clone().cross(v3(0, 1, 0)).normalize();
    W.ejectAt.push(right.multiplyScalar(-4 - R(i) * 2).add(v3(0, 7 + R(i + 5) * 2, 0)).add(dir.clone().multiplyScalar(-1.2)));
    // the corners of the limb in its own frame (its pivot is the shoulder / hip)
    const o = L.obj; o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(QS); o.updateMatrixWorld(true);
    const lb = new THREE.Box3(); o.traverse((m) => { if (m.isMesh && m.visible) lb.expandByObject(m); });
    const corners = []; for (const x of [lb.min.x, lb.max.x]) for (const y of [lb.min.y, lb.max.y]) for (const z of [lb.min.z, lb.max.z]) corners.push(v3(x, y, z));
    const e = ESC[i], bulletDir = dir.clone().setY(0).normalize();
    const v = bulletDir.clone().multiplyScalar(e.v).add(v3(0, e.up, 0)).add(v3(0, 0, [0.9, 0.4, 1.3, 1.8][i]));   // all away from Shed (north-west of Two Time)
    const w = v3(R(i * 3 + 1) - 0.5, R(i * 3 + 2) - 0.5, R(i * 3 + 3) - 0.5).normalize().add(v3(0, 0, 0.6)).normalize().multiplyScalar(e.spin);
    L.path = simulate({ p0, q0, v, w, corners, floor: W.floor + 0.02 });
    // the first touch of the road (for the puff)
    for (let k = 1; k < L.path.length; k++) { if (k > 1 && L.path[k][1] > L.path[k - 1][1] && L.path[k - 1][1] < L.path[k - 2][1]) { L.land = k * SIMDT; L.landP = v3(L.path[k][0], W.floor, L.path[k][2]); break; } }
  }
  // blood: a burst out of each wound along the bullet, a gush back the other way, drips from the stumps, a pool at the end
  W.stump = (i) => { const w = W.wounds[i]; w.updateMatrixWorld(true); return w.getWorldPosition(v3()); };
  const bev = [];
  for (let i = 0; i < 4; i++) {
    const e = ESC[i];
    bev.push({ t: SHOTS[i], p: W.hitP[i].clone(), dir: W.dirAt[i].clone().add(v3(0, 0.25, 0)), n: e.blood, power: e.power });
    bev.push({ t: SHOTS[i] + 0.06, p: W.hitP[i].clone(), dir: W.dirAt[i].clone().multiplyScalar(-0.6).add(v3(0, 0.9, i < 2 ? 0.4 : 0)), n: Math.round(e.blood * 0.3), power: e.power * 0.7,
      ...(i < 2 ? { drip: () => W.stump(i), dripN: 10 } : {}) });
  }
  bev.push({ t: T.s4 + 0.3, p: TT0.clone().setY(W.floor + 0.6), dir: v3(0, 1, 0), n: 3, power: 0.3, pool: { at: () => W.tt.root.position.clone(), r: 3.2 } });
  W.blood = bloodFX(scene, bev, { floor: W.floor + 0.03, size: 0.85, seed: 907, gravity: 40 });
  W.flashes = muzzleFlashes(scene, 4, { bright: 2.0 });
  W.mLight = new THREE.PointLight('#ffc070', 0, 40, 1.6); scene.add(W.mLight);
  W.tracers = tracers(scene, SHOTS.map((s, i) => ({ t: s, a: W.muzzleAt[i].clone(), b: W.hitP[i].clone().addScaledVector(W.dirAt[i], 30), speed: 420 })), { len: 5, bright: 2.6 });
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.limbs.forEach((L) => W.cm.keep(L.obj)); W.cm.keep(W.blood.mesh); W.cm.keep(W.blood.line);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  renderer.compile(scene, camera);
  window.__ep907 = { W, THREE, ctx, T };
  console.warn('ep907 floor ' + W.floor.toFixed(2) + ' shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' ') + ' land ' + W.limbs.map((L) => (L.land ?? -1).toFixed(2)).join(',') + ' rest ' + W.limbs.map((L) => L.path[L.path.length - 1].slice(0, 3).map((x) => x.toFixed(1)).join(',')).join(' | '));
  { const at = (x, z) => { const rc = new THREE.Raycaster(v3(x, 60, z), v3(0, -1, 0)); const h = rc.intersectObject(W.sub.group, true).find((q) => { let o = q.object, v = true; while (o) { v = v && o.visible; o = o.parent; } return v; }); return h ? h.point.y.toFixed(3) : '?'; };
    console.warn('limbs flat at (s after the shot): ' + W.limbs.map((L) => { const e = L.path[L.path.length - 1]; let k = L.path.length - 1; while (k > 0 && Math.abs(L.path[k][1] - e[1]) < 0.02) k--; return (k * SIMDT).toFixed(2); }).join(' '));
    console.warn('road height: ' + [TT0, SH0, SHED0, ...W.limbs.map((L) => { const q = L.path[L.path.length - 1]; return v3(q[0], 0, q[2]); })].map((p) => at(p.x, p.z)).join(' '));
    for (const t of [0.5, 3, 6, 9.5, 10.9, 11.1, 11.6, 12.4]) { poseTT(t); poseShed(t); poseGun(t); console.warn('soles over the road t=' + t + ': ' + [W.tt, W.gun0, W.shed].map((c) => (soleY(c) - W.floor).toFixed(3)).join(' ')); } }
  return expose(ctx, (t) => renderAt(t), 11.4, T);
}
