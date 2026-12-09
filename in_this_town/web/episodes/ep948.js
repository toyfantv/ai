// ep948 "How You Invented Noise Cancelling Headphones": a shot-for-shot remake of Odd Tilt's YouTube Short TAsZmUcvke0 (28 s, 9:16)
// on its ORIGINAL soundtrack (tools/ep948/mkep.py). One set: a bedroom at night, a man in bed against the wall his roommate's bed
// bounces on; the noise is a red sound-wave tube from orange rings on the wall, the anti-noise a blue one, the girlfriend a pink
// zigzag. Warm amber key (the bedside lamp) with warm bounce and a rim. Metres in the set; M() = 3.4 units a metre.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?noov=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P as PAL, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as D from '../engine/drive938.js';
const { S, M } = T7, { rbox, box, cyl, mesh, std, ctex, put } = D, PI = Math.PI;
let ctx; const W = {}, Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep948', qn = (k, d) => +(Q.get(k) ?? d);
const ROOM = { ...DAY, ...PAL({ top: '#2a2040', horizon: '#6a4c66', haze: '#50406e', sunColor: '#ffd2a0', hemiSky: '#efdccb', hemiGround: '#8a6a4c' }), sunDir: v3(-0.55, 0.8, 0.5), sunI: qn('sun', 2.3), hemiI: qn('hemi', 0.95), amb: 0.12, envI: 0.3, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.0), contrast: qn('con', 1.06), clarity: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const WALLX = 0.62;                       // the wall shared with the roommate (x = +0.62, the man's left)
const RING = [WALLX - 0.012, 0.98, -0.5];  // the noise's rings on it
// ---- rig helpers (ep938's)
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.order = 'YXZ'; c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(c.sc); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.legs.forEach((l) => { l.visible = true; }); c.elbow.forEach((l) => { l.visible = true; }); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  if (k <= 0) return; c.root.updateMatrixWorld(true); const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3()), to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al)), zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl), qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k); joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, p, pole = v3(0, -1, 0.2), k = 1) => ik(c, c.arms[c.sd[sd]], c.elbow[c.sd[sd]], c.J.ua, c.J.fa, p, pole, k);
const hand = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[c.sd[sd]].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const loc = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S).divideScalar(c.root.scale.x)); };   // metres from the feet; +x is the character's own left
const dirL = (c, x, y, z) => loc(c, x, y, z).sub(loc(c, 0, 0, 0));
const face = (c, n, t, o = {}) => c.setFace(n, { blink: o.closed ? true : o.open ? false : blinkAt(t, c.ph) });
const LIE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(1, 0, 0), v3(0, 0, -1), v3(0, 1, 0)));
// on his back in the bed, head on the pillow; legs under the quilt (hidden), forearms kept
function lie(c, b, o = {}) { rs(c); c.root.visible = true; b.updateWorldMatrix(true, false); c.root.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion())).multiply(LIE); c.root.position.copy(b.localToWorld(v3(0, D.MT + qn('ly', 0.13), qn('lz', -0.9) + c.topY * c.sc / S))); c.torso.rotation.x = o.sit ?? qn('tx', 0.12); c.neck.rotation.set(o.nx ?? qn('nx', 0.22), o.ny || 0, o.nz || 0); c.legs.forEach((l) => { l.visible = false; }); c.root.updateMatrixWorld(true); }
// ---- the sound waves: tubes rebuilt every frame from a polyline and a displacement
function waveTube(col, r) { const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.32, metalness: 0, emissive: col, emissiveIntensity: 0.22 }); const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.castShadow = true; o.receiveShadow = false; o.r = r; o.frustumCulled = false; return o; }
function setTube(o, pts) { if (pts.length < 2) { o.visible = false; return; } o.visible = true; o.geometry.dispose(); o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.min(420, pts.length * 3), o.r * S, 10, false); }
// a polyline (metres) -> evenly spaced samples [{p, n, d}] (p point, n the side direction, d distance from its start)
function samples(poly, step, side) { const out = []; let d = 0; for (let i = 0; i < poly.length - 1; i++) { const a = poly[i], b = poly[i + 1], L = a.distanceTo(b), dir = b.clone().sub(a).normalize(), n = side(dir); const k0 = i === 0 ? 0 : 1, nn = Math.max(1, Math.ceil(L / step)); for (let k = k0; k <= nn; k++) out.push({ p: a.clone().lerp(b, k / nn), n, d: d + L * k / nn }); d += L; } return { s: out, L: d }; }
const flatSide = (dir) => { const n = v3(-dir.z, 0, dir.x); return n.lengthSq() < 1e-6 ? v3(0, 0, 1) : n.normalize(); };
const tri = (x) => (2 / PI) * Math.asin(Math.sin(x));
// ---- the headphones, fitted to his head in the neck's own frame (units = the head's half width)
function headphones(c) {
  c.sc = 1; rs(c); c.root.updateMatrixWorld(true); const v = v3(), hp = [], all = [];
  c.neck.traverse((o) => { if (!o.isMesh) return; const pa = o.geometry.attributes.position, onHead = o === c.head || o.parent === c.head || c.head === o.parent; for (let k = 0; k < pa.count; k += 2) { v.fromBufferAttribute(pa, k); const p = c.neck.worldToLocal(o.localToWorld(v.clone())); all.push(p); if (onHead) hp.push(p); } });
  const hb = new THREE.Box3().setFromPoints(hp.length > 50 ? hp : all), ab = new THREE.Box3().setFromPoints(all), cx = (hb.min.x + hb.max.x) / 2, cz = (hb.min.z + hb.max.z) / 2, hw = (hb.max.x - hb.min.x) / 2, ey = lerp(hb.min.y, hb.max.y, 0.42), top = ab.max.y;
  const g = new THREE.Group(); g.position.set(cx, ey, cz); c.neck.add(g); const u = hw, R = u * 1.22;
  const teal = std('#2fc4ae', { roughness: 0.35 }), dark = std('#2a2c33', { roughness: 0.45 }), pad = std('#1f5e58', { roughness: 0.8 }), foamM = std('#f4efe6', { roughness: 0.95 }), blk = std('#18191d', { roughness: 0.4 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, u * 0.085, 14, 60, PI), dark); band.scale.y = (top - ey + u * 0.16) / R; band.castShadow = true; g.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, u * 0.06, 10, 60, PI * 0.7), std('#3a3d46', { roughness: 0.6 })); band2.rotation.z = PI * 0.15; band2.scale.y = band.scale.y; band2.position.z = -u * 0.02; g.add(band2);
  const cups = [], r = u * 0.6;
  for (const s of [1, -1]) {
    const cup = new THREE.Group(); cup.position.set(s * (u * 1.02 + u * 0.22), -u * 0.06, 0); g.add(cup);
    const stem = cyl(u * 0.07, u * 0.07, u * 0.5, dark, -s * u * 0.02, r * 0.95, 0, cup); stem.castShadow = true;
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, u * 0.36, 40), teal); sh.rotation.z = PI / 2; sh.position.x = s * u * 0.1; sh.castShadow = true; cup.add(sh);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 40, 16, 0, PI * 2, 0, PI * 0.28), teal); cap.rotation.z = -s * PI / 2; cap.position.x = s * (u * 0.28 - r * 0.98 * Math.cos(PI * 0.28)); cap.castShadow = true; cup.add(cap);
    const cush = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, u * 0.12, 14, 40), pad); cush.rotation.y = PI / 2; cush.position.x = -s * u * 0.12; cup.add(cush);
    const foam = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, u * 0.33, 20, 48), foamM); foam.rotation.y = PI / 2; foam.position.x = -s * u * 0.2; foam.castShadow = true; foam.visible = false; cup.add(foam);
    const mic = new THREE.Group(); mic.position.set(s * u * 0.3, -r * 0.55, r * 0.25); cup.add(mic); const stalk = cyl(u * 0.05, u * 0.05, u * 0.24, blk, s * u * 0.1, 0, 0, mic); stalk.rotation.z = PI / 2; mesh(new THREE.SphereGeometry(u * 0.11, 20, 14), blk, s * u * 0.24, 0, 0, mic); mic.visible = false;
    const chip = new THREE.Group(); chip.position.set(s * u * 0.12, 0, r * 1.0); chip.rotation.y = PI / 2; cup.add(chip); const pcb = rbox(u * 0.04, r * 0.8, r * 0.8, u * 0.02, std('#3cae4a', { roughness: 0.5 }), 0, 0, 0, chip); pcb.castShadow = false; rbox(u * 0.06, r * 0.56, r * 0.56, u * 0.02, blk, s * u * 0.02, 0, 0, chip); rbox(u * 0.065, r * 0.4, r * 0.4, u * 0.01, std('#2a2b2f', { roughness: 0.3, metalness: 0.4 }), s * u * 0.025, 0, 0, chip);
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) box(u * 0.05, u * 0.025, u * 0.08, std('#c8c2b0', { metalness: 0.8, roughness: 0.3 }), s * u * 0.0, -r * 0.24 + i * r * 0.1, e * r * 0.33, chip);
    chip.visible = false;
    cups.push({ cup, foam, mic, chip, cush, s });
  }
  g.u = u; g.r = r; g.cups = cups; g.base = g.position.clone(); return g;
}
function shots() {
  const L = [], add = (t0, name, f) => L.push({ name, t0: () => t0, f: (u, t) => { const [a, b, fov, o] = f(u, t); return { set: 'B', pos: M(...a), look: M(...b), fov: fov || 50, ...o }; } });
  const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), H = () => W.H, C = () => W.C, at = (p, d) => [p.x + d[0], p.y + d[1], p.z + d[2]];
  add(0, 'wide1', (u) => [at(H(), [-0.62 + 0.06 * u, 1.38 - 0.06 * u, 1.62 - 0.1 * u]), at(H(), [0.14, -0.06, 0.5]), 56]);
  add(3.3, 'top1', (u) => [at(H(), [0.04, 1.2 - 0.06 * u, 0.66]), at(H(), [0.06, -0.1, 0.2]), 52]);
  add(6.6, 'mic', (u, t) => { const k = easeInOut(smooth(7.62, 8.0, t)); return [at(C(), mix([0.08, 0.66, 0.28], [0.08, 0.86, 0.36], k)), at(C(), mix([0.14, 0, -0.02], [0.16, 0, -0.02], k)), 46]; });
  add(8.0, 'cancel', (u) => [at(C(), [0.08 + 0.02 * u, 0.86 - 0.04 * u, 0.36]), at(C(), [0.16, 0, -0.02]), 48]);
  add(10.6, 'genius', (u) => [at(H(), [0.0, 0.8 - 0.04 * u, 0.2]), at(H(), [0.01, 0, -0.02]), 50]);
  add(11.93, 'keepup', (u) => [at(H(), [0.14, 1.0 - 0.05 * u, 0.4]), at(H(), [0.17, -0.05, 0.02]), 50]);
  add(14.5, 'chip', (u) => [at(C(), [0.07 + 0.02 * u, 0.68, 0.28]), at(C(), [0.14, 0, -0.02]), 46]);
  add(16.17, 'adjust', (u) => [at(H(), [0.15, 0.98 - 0.06 * u, 0.38]), at(H(), [0.18, -0.05, 0.02]), 50]);
  add(18.2, 'clever', (u) => [at(H(), [-0.05, 0.78 - 0.03 * u, 0.2]), at(H(), [0.02, 0, -0.02]), 50]);
  add(19.0, 'butnow', (u) => [at(H(), [0.03, 0.95, 0.36]), at(H(), [0.04, -0.05, 0.04]), 50]);
  add(19.3, 'gf', (u, t) => [at(H(), [-0.55 + 0.05 * u, 1.42 - 0.08 * u, 1.66 - 0.1 * u]), at(H(), [0.16, 0.04, 0.48]), 56, { shake: t > 19.45 && t < 20.7 ? 0.25 : 0 }]);
  add(20.9, 'gaps', (u, t) => { const k = easeInOut(smooth(23.55, 24.05, t)); return [at(C(), mix([0.07, 0.66, 0.28], [0.08, 0.8, 0.34], k)), at(C(), mix([0.14, -0.03, -0.02], [0.15, -0.03, -0.02], k)), 48]; });
  add(26.33, 'sleep', (u) => [at(H(), [-0.72 + 0.05 * u, 1.3 - 0.06 * u, 2.05 - 0.15 * u]), at(H(), [0.1, -0.08, 0.6]), 56]);
  L.forEach((x, i) => { x.t1 = () => (L[i + 1] ? L[i + 1].t0() : ctx.dur + 1); }); return L;
}
// ---- the man, shot by shot
function poses(t, nm) {
  const c = W.man, hp = W.hp, sit = nm === 'gf' ? 0.12 + 0.2 * easeOut(smooth(19.35, 19.6, t)) : undefined;
  lie(c, W.bed, { sit, nx: nm === 'gf' ? 0.32 : undefined, ny: nm === 'sleep' ? -0.12 : nm === 'top1' && t > 5.0 && t < 5.9 ? 0.12 * Math.sin(t * 9) : 0 });
  // the headphones: carried above his face, then lowered onto his ears
  const off = t < 1.75 ? 1 : 1 - easeInOut(smooth(1.75, 2.85, t)), spread = 1 + 0.12 * (t < 3 ? smooth(1.4, 1.8, t) * (1 - smooth(2.6, 2.9, t)) : 0);
  hp.position.copy(hp.base).add(v3(0, -hp.u * 0.5 * off, hp.u * 3.4 * off)); hp.rotation.x = -0.5 * off; hp.cups.forEach((q) => { q.cup.position.x = q.s * (hp.u * 1.24) * spread; q.cup.position.y = -hp.u * 0.06; });
  hp.cups.forEach((q) => { q.mic.visible = t > 6.95; q.mic.scale.setScalar(easeOut(smooth(6.95, 7.15, t)) * (1 + 0.25 * Math.sin(clamp((t - 6.95) / 0.3) * PI))); const ck = smooth(14.95, 15.25, t); q.chip.visible = t > 14.95; q.chip.position.z = hp.r * 1.0 + hp.u * 2.2 * (1 - easeOut(ck)); q.chip.rotation.z = 0.6 * (1 - ck); const fk = easeOut(smooth(24.3, 24.6, t)); q.foam.visible = fk > 0; q.foam.scale.setScalar(Math.max(0.01, fk * (1 + 0.15 * Math.sin(clamp((t - 24.3) / 0.45) * PI)))); q.cush.visible = fk < 0.6; });
  c.root.updateMatrixWorld(true);
  const cupW = (s) => hp.cups[s === 'L' ? 0 : 1].cup.localToWorld(v3(hp.cups[s === 'L' ? 0 : 1].s * hp.u * 0.3, -hp.u * 0.1, -hp.u * 0.1));
  const head = W.headP(c), chest = (x, y = -0.43, z = 0.12) => head.clone().add(dirL(c, x, y, z));
  const P = { L: v3(1, 0, 0.3), R: v3(-1, 0, 0.3) }, PD = { L: v3(1, -0.6, 0.4), R: v3(-1, -0.6, 0.4) };
  const crossed = () => { arm(c, 'L', head.clone().add(dirL(c, qn('ax', 0.22), qn('ay', -1.1), qn('az', 0.04))), PD.L); arm(c, 'R', head.clone().add(dirL(c, -qn('ax', 0.22), qn('ay', -1.1), qn('az', 0.04))), PD.R); };
  const onCups = (k = 1) => { arm(c, 'L', cupW('L'), P.L, k); arm(c, 'R', cupW('R'), P.R, k); };
  let fc = 'neutral', fo = {};
  switch (nm) {
    case 'wide1': onCups(); fc = t < 2.85 ? 'focused' : 'neutral'; break;
    case 'top1': if (t < 3.95) { onCups(); fc = 'skeptic'; } else if (t < 4.95) { crossed(); fc = 'neutral'; } else if (t < 5.95) { onCups(); fc = 'scream'; fo = { open: 1 }; } else { arm(c, 'L', head.clone().add(dirL(c, 0.22, -1.1, 0.04)), PD.L); arm(c, 'R', head.clone().add(dirL(c, 0.02 + 0.03 * Math.sin(t * 14), 0.02, 0.1)), PD.R); fc = 'skeptic'; fo = { closed: 1 }; } break;
    case 'mic': case 'cancel': crossed(); fc = 'neutral'; break;
    case 'genius': crossed(); fc = 'smug'; fo = { closed: 1 }; break;
    case 'keepup': crossed(); if (t > 13.05) { fc = 'scream'; fo = { open: 1 }; } else fc = t > 12.4 ? 'skeptic' : 'neutral'; break;
    case 'chip': crossed(); fc = 'focused'; break;
    case 'adjust': crossed(); fc = 'neutral'; break;
    case 'clever': crossed(); fc = 'smug'; fo = { closed: 1 }; break;
    case 'butnow': crossed(); fc = 'neutral'; break;
    case 'gf': onCups(); fc = 'scream'; fo = { open: 1 }; break;
    case 'gaps': crossed(); fc = t < 24.6 ? 'skeptic' : 'happy'; break;
    case 'sleep': crossed(); fc = 'sleepy'; fo = { closed: 1 }; break;
  }
  face(c, fc, t, fo);
  // stash: the left cup's outer face (the wave's end), its lower edge (the gap) and the ear under it
  hp.updateMatrixWorld(true); const q = hp.cups[0];
  W.cupOut = q.cup.localToWorld(t > 6.95 ? v3(hp.u * 0.64, -hp.r * 0.55, hp.r * 0.25) : v3(hp.u * 0.32, 0, 0)).divideScalar(S);
  W.gapOut = q.cup.localToWorld(v3(hp.u * 0.1, -hp.r * 0.25, -hp.r * 1.25)).divideScalar(S);
  W.gapIn = q.cup.localToWorld(v3(-hp.u * 0.15, -hp.r * 0.1, -hp.r * 0.95)).divideScalar(S);
  W.ear = q.cup.localToWorld(v3(-hp.u * 0.25, 0, -hp.r * 0.2)).divideScalar(S);
  W.foamOut = q.cup.localToWorld(v3(-hp.u * 0.05, -hp.r * 0.2, -hp.r * 1.28)).divideScalar(S);
}
// ---- the noise (red), the anti-noise (blue) and the girlfriend (pink), pure in t
function waves(t) {
  const A = v3(...RING), B = W.cupOut.clone(), poly = [B, A];   // from the cup out to the wall
  const { s, L } = samples(poly, 0.004, flatSide), lam = 0.15, ph = (d) => 2 * PI * (d / lam + t * 1.7);
  const env = (d) => smooth(0, 0.03, d) * (1 - smooth(L - 0.02, L, d));
  const q = smooth(11.95, 12.55, t) * (1 - smooth(16.6, 17.4, t) * 0), amp = 0.055 * (1 + 0.35 * q + 0.25 * smooth(13.05, 13.3, t) * (1 - smooth(14.4, 14.6, t)));
  const red = (d) => { const x = ph(d); const plain = Math.sin(x), wild = 0.7 * Math.sin(x) + 0.45 * Math.sin(2.3 * x + 1.3 + t * 3) + 0.3 * tri(4.1 * x + t * 5); return lerp(plain, wild, q); };
  const Lb = L * 0.62 * easeOut(smooth(8.2, 8.9, t)), cancel = smooth(9.6, 10.3, t) * (1 - smooth(11.95, 12.35, t)) + smooth(17.35, 17.95, t), match = smooth(16.6, 17.3, t);
  const inB = (d) => (Lb > 0 ? 1 - smooth(Lb - 0.03, Lb, d) : 0);
  const rp = [], bp = [];
  for (const e of s) { const k = inB(e.d), y = 0.012 * Math.sin(e.d * 9 + t), r = red(e.d) * amp * env(e.d) * (1 - cancel * k); rp.push(e.p.clone().addScaledVector(e.n, r).add(v3(0, y, 0)).multiplyScalar(S));
    if (e.d <= Lb) { const blueShape = lerp(Math.sin(ph(e.d) + 0.4 * q), red(e.d), match), b = -blueShape * amp * env(e.d) * (1 - cancel) * (0.6 + 0.4 * k); bp.push(e.p.clone().addScaledVector(e.n, b).add(v3(0, y + 0.002, 0)).multiplyScalar(S)); } }
  setTube(W.red, rp); setTube(W.blue, bp.length > 3 ? bp : []);
  // pink: from low on the wall, under the cup's lower edge, into the ear; after the foam it stops at the cushion
  const pk = smooth(19.4, 20.3, t);
  if (pk <= 0) { W.pink.visible = false; return; }
  const P0 = v3(RING[0], RING[1] - 0.16, RING[2] + 0.06), blocked = t > 24.5, ppoly = blocked ? [P0, W.foamOut] : [P0, W.gapOut, W.gapIn, W.ear];
  const ps = samples(ppoly, 0.003, (dir) => v3(0, 1, 0)), pp = []; const L0 = ps.L * (1 - pk);
  for (const e of ps.s) { const dd = ps.L - e.d; if (dd > ps.L - L0) continue; const a = 0.022 * smooth(0, 0.02, e.d) * (blocked ? 1 : 1 - 0.6 * smooth(ps.L - 0.08, ps.L, e.d)); pp.push(e.p.clone().addScaledVector(flatSide(W.gapOut.clone().sub(P0).normalize()), tri(2 * PI * (dd / 0.045 + t * 3.2)) * a).multiplyScalar(S)); }
  setTube(W.pink, pp.length > 3 ? pp.reverse() : []);
}
function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name;
  applyEnv(ctx, ROOM); W.set.u.visible = true;
  poses(t, nm); waves(t);
  // the rings on the wall: the roommate's bed, through the wall; they shake harder while he swears / she screams
  const hard = (t > 4.8 && t < 6.6) || (t > 13 && t < 14.6) || (t > 19.3 && t < 21);
  W.rings.forEach((r, i) => { const p = (t * 1.3 + i / 3) % 1; r.scale.setScalar(0.35 + 0.95 * p); r.material.opacity = Math.min(1, 1.2 * (1 - p)) * (hard ? 1 : 0.85); r.position.y = RING[1] + (hard ? 0.004 * Math.sin(t * 60 + i) : 0); });
  W.rattle.forEach((o, i) => { o.rotation.z = (hard ? 0.05 : 0.015) * Math.sin(t * 31 + i * 2); });
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.sky.mesh.position.copy(sh.pos);
  W.lamp.intensity = qn('lampi', 9); W.fill.intensity = qn('filli', 2.2);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 3 * S; W.rim.position.copy(sh.look).addScaledVector(fw, d).addScaledVector(rt, d).add(v3(0, d * 0.9, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); W.rim.intensity = qn('rim', 0.7); }
  let afx = {}; if (t >= 5.12 && t < 5.12 + 1 / 60) afx = { impact: 1, cx: 0.5, cy: 0.35 }; if (t > 5.14 && t < 5.9) afx = { focus: 0.45, cx: 0.5, cy: 0.33 };
  if (t > 19.35 && t < 20.8) afx = { focus: 0.4, cx: 0.5, cy: 0.42 }; W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: sh.shake || 0, shadowSpan: 6, captionsOff: ctx.dur - 0.02 });
  return nm;
}
function buildSet(scene) {
  const X = D.mkset(scene), m = X.m; W.set = X; const nc = (o) => { o.traverse((x) => { x.castShadow = false; }); return o; };
  const wallM = std('#8eaac4', { roughness: 0.92 }), trim = std('#f3e7d2', { roughness: 0.6 });
  // walls: back (z = -1.18), the shared wall (x = +0.62), a far left wall; floor
  nc(box(4.2, 2.8, 0.12, wallM, -1.5, 1.38, -1.24, m)); nc(box(0.12, 2.8, 5.0, wallM, WALLX + 0.06, 1.38, 1.2, m)); nc(box(0.12, 2.8, 5.0, wallM, -3.5, 1.38, 1.2, m));
  const fl = D.woodFloor('#b97a44', [3, 3]); box(4.4, 0.06, 5.2, fl, -1.4, -0.03, 1.4, m).castShadow = false;
  nc(box(4.2, 0.12, 0.03, trim, -1.5, 0.06, -1.165, m)); nc(box(0.03, 0.12, 5.0, trim, WALLX - 0.015, 0.06, 1.2, m));
  rbox(1.9, 0.02, 1.4, 0.01, std('#a8503a', { roughness: 1 }), -1.15, 0.01, 0.9, m); rbox(1.7, 0.022, 1.2, 0.01, std('#e8b070', { roughness: 1 }), -1.15, 0.012, 0.9, m);
  // the bed: mustard headboard, white sheets, a quilted mustard duvet
  const bed = D.bed(1.04, { wood: '#cfa250', pillow: '#fbf6ee' }); bed.position.set(0, 0, 0); m.add(bed); W.bed = bed;
  for (let i = 0; i < 7; i++) rbox(0.15, 0.95, 0.05, 0.025, std('#d6ac58', { roughness: 0.8 }), -0.45 + i * 0.15, 0.68, -1.075, bed);
  const qt = ctex(512, 512, (g, w, h) => { g.fillStyle = '#dcb65e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,226,150,.55)'; g.lineWidth = 7; for (let y = -64; y < h + 64; y += 128) for (let x = -64; x < w + 64; x += 128) { g.beginPath(); g.moveTo(x, y + 64); g.bezierCurveTo(x + 30, y + 10, x + 98, y + 118, x + 128, y + 64); g.stroke(); g.beginPath(); g.arc(x + 64, y + 64, 26, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(150,96,20,.35)'; g.lineWidth = 3; for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  qt.wrapS = qt.wrapT = THREE.RepeatWrapping; qt.repeat.set(2, 2);
  const duvet = D.blanket(1.04, '#ffffff', { z0: qn('dz', -0.05), h: 0.22, bw: 0.5 }); duvet.material.map = qt; duvet.material.color.set('#ffffff'); duvet.material.roughness = 0.88; bed.add(duvet); W.duvet = duvet;
  rbox(1.0, 0.04, 0.5, 0.02, std('#f7f2ea', { roughness: 0.9 }), 0, D.MT + 0.0, -0.2, bed).castShadow = false;
  // the shared wall: a shelf of books and ornaments (they rattle), a framed landscape
  const sh = new THREE.Group(); sh.position.set(WALLX - 0.12, 1.5, -0.2); m.add(sh); rbox(0.22, 0.035, 0.9, 0.01, std('#c98d4e', { roughness: 0.55 }), 0, 0, 0, sh); for (const z of [-0.3, 0.3]) rbox(0.03, 0.12, 0.03, 0.01, std('#7a5030'), 0.09, -0.07, z, sh);
  W.rattle = [];
  [['#e9d7a8', 0.2], ['#d0563a', 0.22], ['#5c8fc4', 0.18], ['#f0c95a', 0.21], ['#7fb07a', 0.19]].forEach(([c, h], i) => { const b = rbox(0.15, h, 0.04, 0.008, std(c, { roughness: 0.7 }), 0, 0.02 + h / 2, -0.38 + i * 0.045, sh); W.rattle.push(b); });
  for (let i = 0; i < 3; i++) { const o = new THREE.Group(); o.position.set(-0.01, 0.02, 0.05 + i * 0.1); sh.add(o); cyl(0.022, 0.028, 0.09 + 0.03 * (i % 2), std('#f6f2ec', { roughness: 0.4 }), 0, 0.05, 0, o); mesh(new THREE.SphereGeometry(0.026, 14, 10), std('#f6f2ec', { roughness: 0.4 }), 0, 0.11 + 0.03 * (i % 2), 0, o); W.rattle.push(o); }
  { const o = new THREE.Group(); o.position.set(0, 0.02, 0.33); sh.add(o); cyl(0.04, 0.045, 0.06, std('#d0602e'), 0, 0.03, 0, o); mesh(new THREE.SphereGeometry(0.045, 14, 10), std('#4f9a3c', { roughness: 0.8 }), 0, 0.09, 0, o); W.rattle.push(o); }
  const pic = D.landscape(); pic.position.set(WALLX - 0.02, 1.62, 0.75); pic.rotation.y = -PI / 2; m.add(pic); W.rattle.push(pic);
  // the back wall: a poster, a clock
  const po = D.nightRide(); po.position.set(-1.15, 1.45, -1.17); m.add(po); const ck = D.clock12(); ck.position.set(-2.1, 1.9, -1.15); m.add(ck);
  // left: bedside table with the warm lamp, a plant, drawers
  put('bedside-table-3f2b80', m, -0.88, 0, -0.85, 0); put('table-lamp-e25998', m, -0.92, qn('nsh', 0.56), -0.92, 0.4); put('floor-houseplant-8fad17', m, -1.6, 0, -0.85); put('chest-of-drawers-cbe3e7', m, -2.6, 0, -0.8);
  const phone = rbox(0.075, 0.01, 0.15, 0.008, std('#18181c', { roughness: 0.3 }), -0.76, qn('nsh', 0.56) + 0.006, -0.72, m); phone.rotation.y = 0.3;
  // the noise rings on the shared wall
  W.rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.0065, 10, 64), new THREE.MeshStandardMaterial({ color: '#f08a32', emissive: '#e86a1a', emissiveIntensity: 0.45, roughness: 0.4, transparent: true })); r.rotation.y = PI / 2; r.position.set(...RING); r.castShadow = false; m.add(r); return r; });
  // the waves
  W.red = waveTube('#f2553f', 0.0085); W.blue = waveTube('#5eb4ee', 0.0095); W.pink = waveTube('#ff7fc4', 0.006); scene.add(W.red, W.blue, W.pink);
  // lights: the lamp (warm key at night), a warm bounce off the duvet, a rim from behind
  W.lamp = new THREE.PointLight('#ffb46a', 9, 6 * S, 1.4); W.lamp.position.copy(M(-0.9, 1.0, -0.85)); W.lamp.castShadow = true; W.lamp.shadow.mapSize.set(1024, 1024); W.lamp.shadow.bias = -0.002; scene.add(W.lamp);
  W.fill = new THREE.PointLight('#ffcf96', 2.2, 5 * S, 1.6); W.fill.position.copy(M(-0.4, 1.9, 1.4)); scene.add(W.fill);
  W.rim = new THREE.DirectionalLight('#ffd0a0', 0.7); scene.add(W.rim, W.rim.target);
}
export async function setup() {
  const AV = { man: 'farm_ep31_janitor' };
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) }); const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '64px', top: '1180px', webkitTextStroke: '12px #000', textShadow: '0 5px 0 rgba(0,0,0,0.45)' }); ctx.capFade = false;
  await loadAlti(['neutral', 'scream', 'focused', 'happy', 'smug', 'skeptic', 'sleepy', 'blink']);
  await loadPF(['bedside-table-3f2b80', 'table-lamp-e25998', 'floor-houseplant-8fad17', 'chest-of-drawers-cbe3e7']);
  const c = makeCharacter({ avatar: AV.man, alti: true, skin: '#eab48c', caustic: false, scale: 1 }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.sc = 1; c.ph = 0.4; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const l = c.root.worldToLocal(c.arms[0].getWorldPosition(v3())).x > 0; c.sd = { L: l ? 0 : 1, R: l ? 1 : 0 }; const hb = new THREE.Box3().setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.topY = hb.max.y; c.sc = qn('msc', 0.82);
  console.warn('CAST', AV.man, 'top', (hb.max.y / S).toFixed(2), 'hip', (c.hipY / S).toFixed(2));
  W.man = c; W.headP = (q) => { q.root.updateMatrixWorld(true); return q.neck.localToWorld(q.eyeL.clone()); };
  W.hp = headphones(c); c.sc = qn('msc', 0.82); rs(c);
  buildSet(scene);
  lie(c, W.bed); W.scene.updateMatrixWorld(true); W.H = W.headP(c).divideScalar(S); W.C = W.hp.cups[0].cup.getWorldPosition(v3()).divideScalar(S);
  console.warn('HEAD', W.H.toArray().map((x) => x.toFixed(2)).join(','), 'CUP', W.C.toArray().map((x) => x.toFixed(2)).join(','));
  W.fxA = installActionFX(ctx); W.shots = shots(); window.__ep948 = { W, THREE, ctx };
  return expose(ctx, renderAt, 10.8, {});
}
