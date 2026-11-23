// LORE-002 (episode 122): Our Shadows Leave Before We Do. A seaside town at golden hour where a shadow walks off before its
// owner does, and everyone knows what that means: shoes by the door, a stopped clock, free bread. Today the narrator's little
// sister Sadie's shadow runs for the old bridge; Mrs. Dunn shouts not to follow it; he catches her ten steps out; her shadow
// stops on the far side and waits; the stones crack; it comes back for her and pulls them both across as the bridge drops
// into the sea behind their heels. On the road home lie the shadows that "left": they were never saying goodbye.
// The independent shadow is a real cast shadow: an invisible copy of its owner (engine/shadowbay.js `ghost`) stands, walks and
// stretches in the sun while the owner casts nothing. The town is Polyfork models, the sky and far sea a Ponlai panorama,
// the establishing shot a Ponlai clip with the set drawn over it by the same camera (video-farm tools/ponlai_pano.py).
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nodome=1 (painted sky)   ?noclip=1 (the establishing shot without its Ponlai clip)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { FARM } from '../engine/farm_cast.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { Batch, paint } from '../engine/kit.js';
import { loadPF, PF_IDS, bay, ponDome, water, ghost, castOn, setSun, SD, SHL, SEA_Y, TW, STREET_YAW, FACE_SEA, BR, HOUSE_Z, houseX, SLOT, roadY, lolly, loaf, knitCap, stringBag } from '../engine/shadowbay.js';

const S = 3.4;
const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
let ctx, L, EV, CAP = [];
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const skinOf = (av) => (FARM[av.replace(/^farm_/, '')] || {}).skin || '#f2c79a';
// the cast (avatar, scale); a `G` copy is an invisible shadow caster
const AV = { sadie: ['farm_ep39_sophie_b', 0.62], bro: ['farm_grayson', 0.92], dunn: ['farm_grandma', 0.86], fisher: ['farm_ep31_walt', 0.95], clock: ['farm_grandpa', 0.92], baker: ['farm_baker', 0.9],
  n1: ['farm_ep30_sweeper', 0.94], n2: ['farm_ep35_nora', 0.9], n3: ['farm_finn', 0.93], n4: ['farm_ep31_ivy', 0.92] };
const GH = { sadieG: 'sadie', broG: 'bro', dunnG: 'dunn', fisherG: 'fisher', g0: 'clock', g1: 'baker', g2: 'n1', g3: 'n2', g4: 'n3', g5: 'n4', g6: 'clock', g7: 'n2', g8: 'n1', g9: 'baker' };
const ROADG = ['dunnG', 'fisherG', 'g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9'];

const GOLD = { ...DAY, ...P({ top: '#5f6fa8', horizon: '#ffcfa2', haze: '#f0c6a6', sunColor: '#ffc98f', hemiSky: '#b0b4d8', hemiGround: '#c9a07a' }), sunDir: SD, sunI: 4.5, sunDisc: 0, hemiI: 0.8, amb: 0.1, envI: 0.28,
  exposure: 1.0, bloom: 0.1, vig: 0, saturation: 1.14, contrast: 1.05, bounce: 0.3, fogNear: 700, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };

const SUN_EL = 10;
const capT = (word, after = 0) => { const c = CAP.find((x) => x.start >= after - 0.01 && x.text.toUpperCase().includes(word)); return c ? c.start : after; };
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end, tow = e(17) + 0.3;
  return { peel0: 0.5, next: s(1) - 0.04, shoes: s(2) - 0.04, ran: s(3) - 0.04, bolt1: s(3) + 0.8, bolt: s(4) - 0.04, estab: s(5) - 0.04,
    clocks: s(6) - 0.04, stop: capT('CLOCKMAKER', s(6)) + 1.0, dunn: s(7) - 0.04, bread: capT('SHE GETS', s(7)) - 0.08, stand: s(8) - 0.04, gotyou: s(9) - 0.25,
    nearly: s(10) - 0.04, letgo: s(11) - 0.04, bolt2: s(11) + 0.55, dont: s(12) - 0.14, runs: s(13) - 0.1, run0: s(13) - 0.3, catchT: s(14) + 0.95, catch: s(14) - 0.04,
    far: s(15) - 0.04, arrive: s(15) + 0.95, crack: s(16) - 0.04, crackT: s(16) + 0.3, back: s(17) - 0.04, stretch: s(17) + 0.1, join: e(17) - 0.15,
    tow, tow2: tow + 1.45, land: tow + 2.5, waited: s(18) - 0.45, road: s(19) - 0.04, peel: s(20) - 0.04, peelT: s(20) + 0.4, step: s(20) + 1.45, first: s(21) - 0.04, end: ctx.dur };
}

// ---- helpers ----
const armLen = (c) => { if (!c._alen) { c.reset(); const r = c.root.rotation.clone(), p = c.root.position.clone(); c.root.rotation.set(0, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3()), bx = new THREE.Box3(); c.arms[0].traverse((o) => { if (o.isMesh && !o.userData.worn) bx.expandByObject(o); }); c._alen = sh.y - bx.min.y - 0.12 * (c.spec.scale || 1); c.root.rotation.copy(r); c.root.position.copy(p); c.root.updateMatrixWorld(true); } return c._alen; };
const handOf = (c, side) => { c.root.updateMatrixWorld(true); const s = c.spec.scale || 1; return c.arms[side].localToWorld(v3(0, -armLen(c) / s, 0.1)); };
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.quaternion.identity(); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const HC = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.8, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.isGhost) return; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).speak || L(i).text.replace(/[“”]/g, ''), L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), a = wrap(yawTo(n, p) - c.root.rotation.y); c.neck.rotation.y = clamp(a, -1.2, 1.2) * k; c.neck.rotation.x = -Math.atan2(p.y - n.y - 0.6, Math.hypot(p.x - n.x, p.z - n.z)) * 0.6 * k; }
const fwdY = (yaw, d = 1) => v3(Math.sin(yaw) * d, 0, Math.cos(yaw) * d);
const X = Math.PI / 2;                        // facing +x: down the bridge, up the road, the way the shadows lie
const SDIR = fwdY(STREET_YAW);                // down the street toward the bridge
// one character's whole pose onto its ghost (same rig)
function mirror(g, c) { g.root.visible = c.root.visible; g.root.position.copy(c.root.position); g.root.quaternion.copy(c.root.quaternion); g.root.scale.copy(c.root.scale); g.hips.position.y = c.hips.position.y;
  g.torso.rotation.copy(c.torso.rotation); g.neck.rotation.copy(c.neck.rotation); g.head.rotation.copy(c.head.rotation);
  c.arms.forEach((a, i) => g.arms[i].quaternion.copy(a.quaternion)); c.legs.forEach((l, i) => g.legs[i].rotation.copy(l.rotation));
  c.knee?.forEach((k, i) => g.knee[i].rotation.copy(k.rotation)); c.elbow?.forEach((k, i) => g.elbow[i].rotation.copy(k.rotation)); }
// sitting on the ground, knees up a little, hands back
function sitGround(c, p, yaw, t, o = {}) { place(c, p, yaw); const s = c.spec.scale || 1; c.hips.position.y = (c.hipY ?? 2) - ((c.hipY ?? 2) * s - 0.62 * s) / s; c.legs.forEach((l, i) => { l.rotation.x = -1.32 + (i ? 0.1 : 0); if (c.knee) c.knee[i].rotation.x = o.knee ?? 0.5; });
  c.torso.rotation.x = o.lean ?? -0.12; c.arms.forEach((a, i) => { a.rotation.x = 0.55; a.rotation.z = (i ? 1 : -1) * 0.25; }); }
// a crouch (knees bent deep)
function crouch(c, p, yaw) { place(c, p, yaw); const s = c.spec.scale || 1, drop = 1.15; c.hips.position.y = (c.hipY ?? 2) - drop; c.legs.forEach((l, i) => { l.rotation.x = -1.25; if (c.knee) c.knee[i].rotation.x = 2.1; }); c.torso.rotation.x = 0.55; void s; }

// ---- where things happen ----
const S0 = TW(-40, 6), B0 = TW(-47.5, 3.4);                 // Sadie and her brother when her shadow lets go
const MOUTH = v3(2, 0, 0.5), FARX = 104, CATCH = 26;         // the bridge mouth, where her shadow waits, where he catches her
const F0 = TW(-132, 3);                                      // the fisherman, mid-street
const LEG1 = S0.distanceTo(MOUTH);
// her shadow's run: off her feet, down the street, over the bridge (tau = seconds since it let go; tA = when it gets there)
function shadowRun(tau, tA) {
  const t1 = 0.2 + (LEG1 - 2.2) / 22; let d;
  if (tau < t1) d = 2.2 * smooth(0, 0.2, tau) + 22 * Math.max(0, tau - 0.2); else d = LEG1 + (FARX - MOUTH.x) * clamp((tau - t1) / (tA - t1));
  if (d < LEG1) return { p: lp3(S0, MOUTH, d / LEG1), yaw: yawTo(S0, MOUTH), d };
  return { p: v3(MOUTH.x + d - LEG1, 0, lerp(MOUTH.z, 0, clamp((d - LEG1) / 12))), yaw: X, d };
}
// along the street, then onto the bridge
function runPath(a, d) { const l1 = a.distanceTo(MOUTH); if (d < l1) return { p: lp3(a, MOUTH, d / l1), yaw: yawTo(a, MOUTH) }; return { p: v3(MOUTH.x + d - l1, 0, lerp(MOUTH.z, 0, clamp((d - l1) / 10))), yaw: X }; }
const fallAt = (x) => EV.tow + 0.1 + (x - 9) / 32;
const towX = (t) => { const u = clamp((t - EV.tow) / 2.5); return CATCH + 76 * (0.5 * u + 0.5 * (1 - (1 - u) * (1 - u))); };

// ---- people ----
async function retex(c, re, fn) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material) || !o.material.map) return; seen.add(o.material); const m = o.material;
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!re.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, col = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
      for (let i = 0; i < a.length; i += 4) { col.setRGB(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255); col.getHSL(hsl); if (fn(hsl) === false) continue; col.setHSL(hsl.h, hsl.s, hsl.l); a[i] = col.r * 255; a[i + 1] = col.g * 255; a[i + 2] = col.b * 255; }
      g.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = m.map.flipY; t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT; m.map = t; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
async function people() {
  const mk = (k, avatar, scale) => { const c = makeCharacter({ avatar, alti: true, skin: skinOf(avatar), caustic: false, scale }); ctx.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.key = k; c.root.visible = false; rs(c); c.root.updateMatrixWorld(true); armLen(c); W[k] = c; return c; };
  for (const [k, [avatar, scale]] of Object.entries(AV)) mk(k, avatar, scale);
  // Sadie's jacket: yellow -> orange; her wellies red. The fisherman's jumper -> a yellow oilskin
  await retex(W.sadie, /Torso|Arm/, (h) => { if (h.h > 0.09 && h.h < 0.2 && h.s > 0.3) { h.h = 0.062; h.s = Math.min(1, h.s * 1.1); h.l *= 0.96; } else return false; });
  await retex(W.sadie, /LowerLeg|Foot/, (h) => { h.h = 0.0; h.s = 0.78; h.l = clamp(0.2 + h.l * 0.55, 0.2, 0.55); });
  await retex(W.fisher, /Torso|Arm/, (h) => { if (h.l < 0.06) return false; h.h = 0.125; h.s = 0.85; h.l = clamp(0.3 + h.l * 0.75, 0.3, 0.62); });
  for (const [k, src] of Object.entries(GH)) { const [avatar, scale] = AV[src]; mk(k, avatar, scale * (k.startsWith('g') && k.length === 2 ? 0.92 + (k.charCodeAt(1) % 5) * 0.035 : 1)); }
  const onHead = (c, g, y = -0.05, o = {}) => { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const bx = new THREE.Box3(); c.head.traverse((m) => { if (m.isMesh && !m.userData.worn && !m.userData.noAO) bx.expandByObject(m); }); const top = c.head.worldToLocal(v3(0, bx.max.y, 0)).y, f = c.head.worldToLocal(v3(1, 0, 0)).sub(c.head.worldToLocal(v3(0, 0, 0))).length(), r = (bx.max.x - bx.min.x) / 2 * f * (o.s || 1); g.position.set(o.x || 0, top + y * r, o.z || 0); g.scale.setScalar(r); g.traverse((m) => { m.userData.worn = true; if (m.isMesh) m.castShadow = true; }); c.head.add(g); return g; };
  for (const k of ['fisher', 'fisherG']) onHead(W[k], knitCap('#27507c'), -0.42, { s: 1.07 });
  for (const k of ['dunn', 'dunnG']) { const b = stringBag(); b.traverse((m) => { m.userData.worn = true; if (m.isMesh) m.castShadow = true; }); b.scale.setScalar(1 / (W[k].spec.scale || 1)); W[k].arms[0].add(b); b.position.set(0, -armLen(W[k]) / (W[k].spec.scale || 1) + 0.1, 0.1); W[k].bag = b; }
  Object.keys(GH).forEach((k) => ghost(W[k]));
  W.all = [...Object.keys(AV), ...Object.keys(GH)].map((k) => W[k]);
  W.hB = (() => { const c = W.bro; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(c.root).max.y; })();
  W.hS = (() => { const c = W.sadie; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(c.root).max.y; })();
}
function hideAll() { W.all.forEach((c) => { c.root.visible = false; }); }

// ---- the stagings ----
// the opening: the fisherman, his shadow walking off, the neighbours on their steps
function stOpen(t, key) {
  const E = EV, f = W.fisher, g = W.fisherG;
  place(f, F0, STREET_YAW); pose(f, 'still', t); f.torso.rotation.x = 0.02; castOn(f, false);
  if (key === 'next') { f.neck.rotation.x = 0.28 * smooth(E.next + 0.3, E.next + 1.3, t); f.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.05; }); }
  face(f, key === 'next' ? 'sad' : 'neutral', t, 0.2);
  const d = 1.5 * smooth(E.peel0, E.peel0 + 0.55, t) + 6.4 * Math.max(0, t - E.peel0 - 0.45);
  if (d <= 0) mirror(g, f); else { place(g, F0.clone().addScaledVector(SDIR, d), STREET_YAW); pose(g, 'walk', (t - E.peel0) * 0.92); }
  // neighbours on the doorsteps: they look, then look away
  const k = key === 'next' ? smooth(E.next + 0.25, E.next + 1.1, t) : 0;
  [[W.n1, TW(houseX(8) + 3.0, HOUSE_Z + 1.9), 0.4], [W.n3, TW(houseX(10) - 1.5, HOUSE_Z + 1.9), -0.45], [W.n4, TW(houseX(7) + 2.0, HOUSE_Z + 2.2), 0.55]].forEach(([c, p, away], i) => {
    place(c, p, FACE_SEA + away * k); pose(c, 'idle', t + i); lookAtP(c, HC(f), 0.8 * (1 - k)); c.neck.rotation.x += 0.42 * k; face(c, 'sad', t, i * 0.4, { closed: k > 0.8 && i === 1 }); });
  if (key === 'shoes') { const bp = W.B.boots.getWorldPosition(v3()), c = W.n2, p = bp.clone().add(fwdY(FACE_SEA, 0.9)).add(fwdY(FACE_SEA + X, 3.3)); p.y = 0;
    crouch(c, p, yawTo(p, bp)); const kk = smooth(E.shoes + 0.25, E.shoes + 1.0, t); aimArm(c, 1, bp.clone().add(v3(0, 1.5, 0)), kk); lookAtP(c, bp, 0.9); face(c, 'sad', t, 0.3);
    W.B.boots.rotation.y = 0.5 * (1 - smooth(E.shoes + 0.7, E.shoes + 1.25, t)); }
}
// this evening on the promenade: the walk, the shadow letting go, the run (tau: seconds since it let go)
function stToday(t, key, tau, tB) {
  const E = EV, s = W.sadie, b = W.bro, g = W.sadieG, tease = t < E.estab;
  const arrive = tB - 0.35, run0 = tease ? 1e9 : E.run0;
  castOn(s, false); castOn(b, true);
  // the walk in, the freeze
  let ps = S0.clone(), pb = B0.clone(), walking = t < arrive;
  if (walking) { ps.addScaledVector(SDIR, -6.2 * (arrive - t)); pb.addScaledVector(SDIR, -6.2 * (arrive - t)); }
  if (t < run0) {
    place(s, ps, STREET_YAW); pose(s, walking ? 'walk' : 'idle', t * 1.15); place(b, pb, STREET_YAW); pose(b, walking ? 'walk' : 'idle', t);
    aimArm(s, 1, HC(s).add(fwdY(STREET_YAW, 0.9)).add(v3(0, -0.95 - 0.35 * smooth(0.1, 0.5, tau), 0)).add(fwdY(STREET_YAW + X, -0.5)), 1);   // the lolly, halfway to her mouth
    if (tau > 0.05) { s.neck.rotation.x = 0.5 * smooth(0.1, 0.45, tau); lookAtP(b, HC(s), 0.6 * smooth(0.3, 0.8, tau)); }
    face(s, tau > 0.15 ? 'shocked' : 'happy', t, 0.3, { noBlink: tau > 0.15 }); face(b, tau > 0.6 ? 'surprised' : 'neutral', t, 0.6);
  } else {
    const ds = Math.min(25 * (t - run0), LEG1 + CATCH - MOUTH.x), rs_ = runPath(S0, ds), tb = t - run0 - 0.3, lb = B0.distanceTo(MOUTH) + CATCH - 1.3 - MOUTH.x;
    place(s, rs_.p, rs_.yaw); pose(s, 'run', t * 1.25); s.arms[1].rotation.x = -1.3; face(s, 'surprised', t, 0.3);
    if (tb < 0) { place(b, B0, STREET_YAW); pose(b, 'idle', t); lookAtP(b, HC(s), 0.8); } else { const rb = runPath(B0, Math.min(lb, lb * clamp(tb / (E.catchT - run0 - 0.3)))); rb.p.z += 1.55 * smooth(MOUTH.x, CATCH - 4, rb.p.x); place(b, rb.p, rb.yaw); pose(b, 'run', t * 1.1); b.arms.forEach((a) => { a.rotation.x -= 0.5; }); }
    face(b, 'scared', t, 0.6);
  }
  // her shadow
  if (tau <= 0) mirror(g, s); else { const r = shadowRun(tau, E.arrive - E.bolt2); place(g, r.p, r.yaw); pose(g, 'run', tau * 1.2); }
  // the lolly: in her hand, then on the stones
  const lo = W.lolly; lo.visible = true;
  if (t < run0) { lo.position.copy(handOf(s, 1)); lo.rotation.set(0.2, STREET_YAW, 0); } else { const u = clamp((t - run0) / 0.4); lo.position.copy(S0).add(v3(1.2, lerp(2.6, 0.1, u * u), 0.8)); lo.rotation.set(u * 1.5, 1.0 + u * 3, X * u); }
  // Mrs. Dunn on the bakery step
  const dp = W.dunnAt; place(W.dunn, dp, yawTo(dp, S0)); pose(W.dunn, 'idle', t); castOn(W.dunn, false);
  const kd = smooth(E.dont - 0.3, E.dont + 0.15, t) * (tease ? 0 : 1); aimArm(W.dunn, 1, HC(W.dunn).add(yawToV(dp, MOUTH).multiplyScalar(4)).add(v3(0, -0.4, 0)), kd);
  lookAtP(W.dunn, tease || t < E.dont + 1.2 ? HC(s) : MOUTH, 0.8); face(W.dunn, kd > 0.5 ? 'scared' : 'neutral', t, 0.5, { viseme: talk(12, t), noBlink: kd > 0.5 });
}
const yawToV = (a, b) => b.clone().sub(a).setY(0).normalize();
// on the bridge: caught, the shadow at the far end, the crack, the shadow coming back, the tow, the landing
function stBridge(t, key) {
  const E = EV, s = W.sadie, b = W.bro, g = W.sadieG;
  castOn(s, false); castOn(b, true);
  const towing = t >= E.tow, landed = t >= E.land;
  if (!towing) {
    const k = smooth(E.catchT - 0.1, E.catchT + 0.2, t), strain = 0.5 + 0.5 * Math.sin(t * 5);
    place(s, v3(CATCH, 0, 0), X); pose(s, 'idle', t); s.torso.rotation.x = 0.3 - 0.04 * strain; s.legs[0].rotation.x = -0.35; s.legs[1].rotation.x = 0.3;
    const reach = t < E.crackT ? 1 : 1 - smooth(E.crackT, E.crackT + 0.4, t);
    aimArm(s, 0, v3(CATCH + 6, 3.4, -1.0), 0.9 * reach); aimArm(s, 1, v3(CATCH + 6, 3.1, 1.0), 0.9 * reach);
    place(b, v3(CATCH - 1.3, 0, 1.55), X - 0.3); pose(b, 'idle', t); b.torso.rotation.x = -0.12; b.legs[0].rotation.x = 0.3; b.legs[1].rotation.x = -0.4; if (b.knee) b.knee[1].rotation.x = 0.35;
    const waist = v3(CATCH + 0.5, W.hS * 0.5, 0); aimArm(b, 0, waist.clone().add(v3(0.4, 0, -1.0)), k); aimArm(b, 1, waist.clone().add(v3(0.4, 0, 1.0)), k);
    if (t > E.crackT) { const kk = smooth(E.crackT, E.crackT + 0.5, t); s.neck.rotation.x = 0.6 * kk; b.neck.rotation.x = 0.5 * kk; }
    if (key === 'back') { const kk = smooth(E.stretch + 0.4, E.join, t); s.neck.rotation.x = lerp(0.6, 0.15, kk); b.neck.rotation.x = lerp(0.5, 0.1, kk); }
    face(s, t > E.crackT ? 'scared' : 'surprised', t, 0.3, { noBlink: true }); face(b, t > E.crackT ? 'shocked' : 'scared', t, 0.6, { noBlink: t > E.crackT });
  } else if (!landed) {
    const x = towX(t), u = clamp((t - E.tow) / 2.5), sp = 1 - smooth(0.8, 1, u);
    place(s, v3(x, 0, 0), X); pose(s, 'idle', t); s.torso.rotation.x = -0.36 * sp; s.legs.forEach((l, i) => { l.rotation.x = -0.52 * sp + (i ? 0.08 : 0); }); s.hips.position.y -= 0.12 * sp;
    s.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 1.25; a.rotation.x = -0.5; });
    place(b, v3(x - 1.5, 0, 1.6), X - 0.12); pose(b, 'run', t * 1.5); b.torso.rotation.x = 0.3; aimArm(b, 0, v3(x + 0.3, W.hS * 0.5, -0.9), 1); aimArm(b, 1, v3(x + 0.3, W.hS * 0.5, 0.9), 1);
    face(s, 'shocked', t, 0.3, { noBlink: true }); face(b, 'scared', t, 0.6, { noBlink: true });
  } else {
    const k = smooth(E.land, E.land + 0.35, t);
    sitGround(s, v3(102.6, 0, -0.4), X - 0.42, t, { knee: 0.6, lean: -0.1 }); sitGround(b, v3(100.0, 0, -3.0), X - 0.2, t, { knee: 1.0, lean: -0.42 });
    s.root.position.y += 0.7 * (1 - k); b.root.position.y += 0.5 * (1 - k); face(s, 'surprised', t, 0.3); face(b, 'nervous', t, 0.6, { closed: t < E.land + 0.6 });
  }
  // her shadow: waiting at the far end; turning to face them; stretching back to her heels; then hers again, long, as it tows
  if (t < E.stretch) { const tau = t - E.bolt2, r = shadowRun(tau, E.arrive - E.bolt2), turn = smooth(E.arrive + 0.15, E.arrive + 0.7, t);
    place(g, r.p, X + Math.PI * turn); pose(g, t < E.arrive ? 'run' : 'idle', t < E.arrive ? tau * 1.2 : t); if (turn >= 1) { const wv = smooth(E.arrive + 0.9, E.arrive + 1.4, t); g.arms[1].rotation.z = 2.4 * wv; g.arms[1].rotation.x = Math.sin(t * 7) * 0.25 * wv; } }
  else if (t < E.join) { const u = easeInOut(clamp((t - E.stretch) / (E.join - E.stretch))), x = lerp(FARX, CATCH - 0.3, u); place(g, v3(x, 0, 0), -X); pose(g, 'idle', t); g.root.scale.y = Math.max(1, (FARX + W.hS * SHL - x) / (W.hS * SHL)); }
  else if (!landed) { mirror(g, s); g.root.scale.y = Math.max(1, (FARX + W.hS * SHL - s.root.position.x) / (W.hS * SHL)); }
  else { g.root.visible = false; castOn(s, true); }
}
// the far side: "it waited for me", the road of shadows, his own letting go, walking after it
function stFar(t, key) {
  const E = EV, s = W.sadie, b = W.bro, g = W.broG;
  castOn(s, true); W.sadieG.root.visible = false;
  const ry = (x) => roadY(x) + 0.12;
  // the shadows that left, up the road
  ROADG.forEach((k, i) => { const c = W[k], x = 150 + i * 13.5 + (i > 1 ? 8 : 0), z = [-3.6, 3.4, 0.2, -3.9, 3.8, -0.4][i % 6]; place(c, v3(x, ry(x), z), X + (i % 3 - 1) * 0.12); pose(c, 'idle', t + i * 0.7); if (i % 4 === 2) { c.arms[1].rotation.z = 2.5; c.arms[1].rotation.x = Math.sin(t * 5 + i) * 0.3; } if (i % 5 === 3) c.arms.forEach((a, j) => { a.rotation.z = (j ? 1 : -1) * 0.9; }); });
  if (key === 'waited' || key === 'road') {
    const up = key === 'road' ? smooth(E.road - 0.2, E.road + 0.5, t) : 0;
    sitGround(s, v3(102.6, 0, -0.4), X - 0.42, t, { knee: 0.6, lean: -0.1 }); const sh = v3(108, 0, 1.5);
    const kl = smooth(L(18).start - 0.2, L(18).start + 0.25, t); lookAtP(s, lp3(sh, v3(111, 3.6, 4.5), kl), 0.9);
    face(s, kl > 0.4 ? 'happy' : 'surprised', t, 0.3, { viseme: talk(18, t) });
    if (up < 1) { sitGround(b, v3(100.0, 0, -3.0), X - 0.2, t, { knee: 1.0, lean: lerp(-0.42, -0.1, up) }); } else { place(b, v3(100.0, 0, -3.0), X); pose(b, 'idle', t); }
    castOn(b, true); g.root.visible = false; lookAtP(b, key === 'road' ? v3(170, 6, 0) : HC(s), 0.8); face(b, key === 'road' ? 'surprised' : 'nervous', t, 0.6);
    return;
  }
  // his shadow lets go of his shoes and starts up the road; she steps off it; they follow, hand in hand
  const PB = v3(126, ry(126), 0.2), walkT = E.first + 0.25, wd = 5.4 * Math.max(0, t - walkT);
  castOn(b, false);
  const pb = PB.clone().add(v3(wd, 0, 0)); pb.y = ry(pb.x); place(b, pb, X); pose(b, wd > 0 ? 'walk' : 'idle', t);
  const gd = 1.4 * smooth(E.peelT, E.peelT + 0.5, t) + 5.4 * Math.max(0, t - E.peelT - 0.4), gp = PB.clone().add(v3(gd, 0, 0)); gp.y = ry(gp.x);
  if (gd <= 0) mirror(g, b); else { place(g, gp, X); pose(g, 'walk', (t - E.peelT) * 0.95); }
  const kst = easeInOut(clamp((t - E.step) / 0.55)), sx = PB.x + 13.2, hop = Math.sin(Math.PI * kst) * 0.5;
  let ps = v3(sx, ry(sx) + hop, 0.3 + 3.9 * kst), yawS = lerp(-X, X, smooth(E.step + 0.2, E.step + 0.9, t));
  const join = smooth(walkT - 0.2, walkT + 1.3, t);
  if (wd > 0 || t > walkT - 0.2) { const tx = Math.max(sx, pb.x + 0.6); ps = v3(tx, ry(tx), 4.2 - 2.0 * join); yawS = X; }
  place(s, ps, yawS); pose(s, wd > 0 && pb.x + 0.6 >= sx ? 'walk' : 'idle', t * 1.2);
  if (t < E.step) { s.neck.rotation.x = 0.55 * smooth(E.peelT + 0.2, E.peelT + 0.7, t); lookAtP(b, HC(s), 0.5); } else if (join <= 0) lookAtP(s, gp.clone().add(v3(16, 0, 0)), 0.8);
  face(s, t > E.step + 0.3 ? 'happy' : 'surprised', t, 0.3); face(b, t > E.step ? 'happy' : 'neutral', t, 0.6);
  if (join > 0) { const mid = lp3(handOf(b, 0), handOf(s, 1), 0.5); aimArm(b, 0, mid, join); aimArm(s, 1, mid, join); }   // hands (arms[0] is the right arm: she walks on his right)
}

// ---- shots ----
function shots() {
  const E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const TWv = (x, y, z) => TW(x, z, y);
  // L0: behind the fisherman, looking down the sun: his shadow lies up the frame, lets go of his boots and walks off
  add('open', 0, (u) => ({ pos: F0.clone().add(v3(24, lerp(26.5, 26, u), 0.8)), look: F0.clone().add(v3(10, 0, 0.6)), fov: 52, span: 80 }));
  // L1: from the sea wall: alone on the lit cobbles, nothing at his feet; the neighbours look away
  add('next', E.next, (u) => ({ pos: TWv(-112 - u * 1.2, 6.2, 11.5), look: TWv(-131.4, 1.7, 1.6), fov: 56, span: 80 }));
  // L2: the boots on his step
  add('shoes', E.shoes, (u) => { const bp = W.B.boots.getWorldPosition(v3()); return { pos: bp.clone().add(fwdY(FACE_SEA, 12 - u * 0.6)).add(fwdY(FACE_SEA + X, -1.5)).add(v3(0, 3.6, 0)), look: bp.clone().add(v3(0, 1.7, 0)).add(fwdY(FACE_SEA + X, 2.0)), fov: 46, span: 40 }; });
  // L3: today: Sadie mid-step, her shadow jerks off her wellies and bolts
  add('ran', E.ran, (u) => ({ pos: S0.clone().add(v3(21, 10.5, 9.5)), look: S0.clone().add(v3(6.5, 0.8, 0.6)), fov: 52, span: 70 }));
  // L4: high along the street: the small shadow sprinting for the bridge
  add('bolt', E.bolt, (u, t) => { const r = shadowRun(t - E.bolt1, E.arrive - E.bolt2).p; return { pos: r.clone().add(v3(-19, 15.5, 2.2)), look: r.clone().add(v3(10, 0, 0.4)), fov: 50, span: 90 }; });
  // L5: the establishing shot (a Ponlai clip under the set; this path is its camera, in units)
  add('estab', E.estab, (u) => ({ pos: lp3(v3(-34, 20, 8), v3(-24, 16.5, 6), u).multiplyScalar(S), look: v3(30, 2, 0).multiplyScalar(S), fov: 46, span: 300, focus: v3(40, 0, 0) }));
  // L6: the clock wall
  add('clocks', E.clocks, (u) => { const c = W.B.clocks.getWorldPosition(v3()); return { pos: c.clone().add(fwdY(FACE_SEA, 19 - u * 1.0)).add(fwdY(FACE_SEA + X, -2.3)).add(v3(0, 6.0, 0)), look: c.clone().add(v3(0, 5.6, 0)).add(fwdY(FACE_SEA + X, -2.3)), fov: 46, span: 60 }; });
  // L7: Mrs. Dunn in the sun with nothing behind her; then the loaf at the bakery door
  add('dunn', E.dunn, (u, t) => { const m = dunnWalk(t); return { pos: m.clone().add(v3(21, 23, 0.4)), look: m.clone().add(v3(8.5, 0, 0.2)), fov: 52, span: 80 }; });
  add('bread', E.bread, (u) => { const d = W.dunnAt; return { pos: d.clone().add(fwdY(FACE_SEA, 0.6)).add(fwdY(FACE_SEA + X, -12 + u * 0.6)).add(v3(0, 4.4, 0)), look: d.clone().add(v3(0, 3.7, 0)).add(fwdY(FACE_SEA, -1.7)), fov: 50, span: 50 }; });
  // L8: Sadie hopping along his shadow; L9: "Got you."
  add('stand', E.stand, (u, t) => { const b = broWalk(t); return { pos: b.clone().add(v3(30, 11, 13)), look: b.clone().add(v3(11.5, 1.0, 0.5)), fov: 52, span: 80 }; });
  add('gotyou', E.gotyou, (u) => { const p = W.gotAt; return { pos: p.clone().add(v3(-8.2 + u * 0.4, 3.5, 2.3)), look: p.clone().add(v3(0, 2.25, 0.1)), fov: 54, span: 50 }; });
  // L10: nearly at the bridge (behind them, their shadows pointing at it)
  add('nearly', E.nearly, (u, t) => { const m = lp3(S0, B0, 0.5).addScaledVector(SDIR, -6.2 * Math.max(0, E.bolt2 - 0.35 - t)); return { pos: m.clone().add(v3(-27, 17, -1.5)), look: m.clone().add(v3(10, 0, 1.0)), fov: 52, span: 90 }; });
  // L11: at her wellies: it lets go
  add('letgo', E.letgo, (u) => ({ pos: S0.clone().add(v3(12.5, 7.8, 1.6)), look: S0.clone().add(v3(3.6, 0.2, 0.5)), fov: 52, span: 50 }));
  // L12: Mrs. Dunn: "Don't follow it!"
  add('dont', E.dont, (u) => { const d = W.dunnAt, f = yawToV(d, S0), sd = v3(f.z, 0, -f.x); return { pos: d.clone().addScaledVector(f, 7.4).addScaledVector(sd, 1.6).add(v3(0, 4.9, 0)), look: d.clone().add(v3(0, 4.0, 0)), fov: 52, span: 50 }; });
  // L13: she runs after it, onto the bridge; he sprints after her
  add('runs', E.runs, (u, t) => { const r = runPath(S0, Math.min(25 * Math.max(0, t - E.run0), LEG1 + CATCH - MOUTH.x)).p; return { pos: v3(10, 6.8, 12.5), look: r.clone().add(v3(1.5, 2.0, 0)), fov: 56, span: 100 }; });
  // L14: he catches her ten steps out
  add('catch', E.catch, (u) => ({ pos: v3(CATCH + 11, 9.2 - u * 0.4, -11.5), look: v3(lerp(CATCH - 6, CATCH - 0.8, easeOut(u)), 2.4, 0.6), fov: 54, span: 60 }));
  // L15: a long lens down the deck: her shadow stops on the far side, turns, waits
  add('far', E.far, (u, t) => { const k = smooth(E.far + 0.5, E.far + 1.2, t);
    return { pos: v3(CATCH - 34, 36, 3.0), look: lp3(v3(CATCH + 5, 0, 0.9), v3(FARX + 3.5, 0, 0), k), fov: lerp(30, 10.5, k), span: lerp(96, 64, k), focus: lp3(v3(CATCH + 12, 0, 0), v3(FARX + 9, 0, 0), k) }; });
  // L16: the crack, at their feet
  add('crack', E.crack, (u) => ({ pos: v3(CATCH + 7.5 - u, 10.5, 7.5), look: v3(CATCH + 1.5 + u * 2.5, 0.4, 0.6), fov: 52, span: 50 }));
  // L17: her shadow comes back for her
  add('back', E.back, (u) => ({ pos: v3(-13 - u * 2, 31, -2.0), look: v3(lerp(66, 58, u), 0, 0), fov: 34, span: 96, focus: v3(64, 0, 0) }));
  // the tow: from the far end (they come at us, the bridge falling behind), then from the side as the last span holds
  add('tow', E.tow, (u, t) => ({ pos: v3(113, 5.8, 3.4), look: v3(towX(t) - 4, 2.6, 0), fov: 50, span: 100, focus: v3(60, 0, 0) }));
  add('tow2', E.tow2, (u) => ({ pos: v3(128 - u * 2, 15.5, 30), look: v3(lerp(78, 86, u), -2.5, 0), fov: 52, span: 110, focus: v3(70, 0, 0) }));
  // L18: "It waited for me."
  add('waited', E.waited, (u) => ({ pos: v3(109.8 - u * 0.3, 3.6, 3.4), look: v3(102.5, 1.05, -0.6), fov: 50, span: 50 }));
  // L19: up the road home: the shadows that left, and nobody to cast them
  add('road', E.road, (u) => ({ pos: v3(92 - u * 2, 13.5 + u, -3), look: v3(lerp(160, 176, u), roadY(170), 0), fov: 44, span: 120, focus: v3(170, 0, 0) }));
  // L20: his own lets go; she steps off it
  add('peel', E.peel, (u) => ({ pos: v3(155.5, 22.5 - u, 2.4), look: v3(139.5, 0, 1.0), fov: 52, span: 80 }));
  // L21: they follow it up the road, the golden sea behind
  add('first', E.first, (u) => ({ pos: v3(169 + u * 1.5, 13.2, 4.6), look: v3(133, 1.6, 0.8), fov: 50, span: 100, focus: v3(138, 0, 0) }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const dunnWalk = (t) => TW(-84, 2).addScaledVector(SDIR, 4.4 * (t - EV.dunn));
const broWalk = (t) => TW(-104, 3.6).addScaledVector(SDIR, 4.6 * Math.min(t - EV.stand, EV.gotyou + 0.3 - EV.stand));
const TODAY = ['ran', 'bolt', 'nearly', 'letgo', 'dont', 'runs'], BRIDGE = ['catch', 'far', 'crack', 'back', 'tow', 'tow2'], FARSIDE = ['waited', 'road', 'peel', 'first'], MEMORY = ['clocks', 'dunn', 'bread', 'stand', 'gotyou'];

function renderAt(t) {
  const E = EV; let sh = shotAt(W.shots, t); const key = sh.name, B = W.B;
  applyEnv(ctx, GOLD);
  hideAll(); W.lolly.visible = false; W.loaf.visible = false; B.boots.rotation.y = 0;
  // the bridge: whole until the tow; fallen for good once the story is on the far side
  const fall = { at: fallAt, loose: [[CATCH + 4.8, BR.w / 2 - 0.55, E.crackT + 0.75]] }, tBr = MEMORY.includes(key) || t < E.crack ? 0 : t;
  B.bridge.set(tBr, tBr ? fall : null); B.spray.set(t, t >= E.tow ? fall : null);
  { const xf = 9 + 32 * (t - E.tow - 0.1); B.crack.set(t >= E.tow ? Math.max(13, xf + 1.5) : 13, t >= E.crackT && !MEMORY.includes(key) ? 13 + 60 * easeOut(clamp((t - E.crackT) / 1.5)) : 0); }
  B.clocks.set(t, { 0: -9, 5: -9, 7: -9, 14: -9, 12: E.stop }); B.update(t);
  // people, by shot
  if (['open', 'next', 'shoes'].includes(key)) stOpen(t, key);
  else if (TODAY.includes(key)) { const tB = t < E.estab ? E.bolt1 : E.bolt2; stToday(t, key, t - tB, tB); }
  else if (BRIDGE.includes(key)) stBridge(t, key);
  else if (FARSIDE.includes(key)) stFar(t, key);
  else if (key === 'clocks') { const c = W.clock, bd = B.clocks.getWorldPosition(v3()), p = bd.clone().add(fwdY(FACE_SEA, 2.0)).add(fwdY(FACE_SEA + X, -4.6)); p.y = 0;
    place(c, p, yawTo(p, bd.clone().add(fwdY(FACE_SEA + X, -3.5)))); pose(c, 'idle', t); const k = smooth(E.stop - 0.9, E.stop - 0.05, t) * (1 - smooth(E.stop + 0.9, E.stop + 1.5, t)); aimArm(c, 0, B.clocks.at(12).add(fwdY(FACE_SEA, 0.3)), k); lookAtP(c, B.clocks.at(12), 0.9); face(c, 'sad', t, 0.2); }
  else if (key === 'dunn' || key === 'bread') { const d = W.dunn, bk = W.baker, at = W.dunnAt, door = at.clone().add(fwdY(FACE_SEA, -3.4)); castOn(d, false);
    if (key === 'dunn') { const m = dunnWalk(t), sd = fwdY(STREET_YAW + X, 1); place(d, m.clone().addScaledVector(sd, 2.3), STREET_YAW); pose(d, 'walk', t * 0.85); face(d, 'neutral', t, 0.4);
      place(W.n3, m.clone().addScaledVector(sd, -2.4).addScaledVector(SDIR, -1.2), STREET_YAW); pose(W.n3, 'walk', t); lookAtP(W.n3, HC(d), 0.5); face(W.n3, 'happy', t, 0.1);
      place(bk, door, FACE_SEA); pose(bk, 'idle', t); face(bk, 'neutral', t, 0.7); }
    else { place(d, at, FACE_SEA + Math.PI); pose(d, 'idle', t); place(bk, door, FACE_SEA - 0.7); pose(bk, 'idle', t);
      const give = smooth(E.bread + 0.35, E.bread + 1.0, t), take = smooth(E.bread + 1.0, E.bread + 1.5, t), mid = lp3(HC(bk), HC(d), 0.5).add(v3(0, -1.5, 0));
      aimArm(d, 1, mid.clone().add(v3(0, -0.3, 0)), (1 - give * 0.4)); aimArm(bk, 0, HC(d).add(v3(0, -1.6, 0)), 0.7 * smooth(E.bread, E.bread + 0.4, t) * (1 - take)); aimArm(bk, 1, mid, give * (1 - take * 0.5)); if (take > 0.3) aimArm(d, 0, mid, take);
      W.loaf.visible = true; W.loaf.position.copy(take < 0.5 ? handOf(bk, 1) : handOf(d, 0)).add(v3(0, 0.25, 0)); W.loaf.rotation.set(0, FACE_SEA + X, 0);
      lookAtP(d, HC(bk), 0.8); lookAtP(bk, HC(d), 0.35); face(d, take > 0.5 ? 'happy' : 'neutral', t, 0.4); face(bk, 'neutral', t, 0.7); } }
  else if (key === 'stand' || key === 'gotyou') { const b = W.bro, s = W.sadie, pb = broWalk(t), stop = t > E.gotyou + 0.3; castOn(b, true); castOn(s, true); W.sadieG.root.visible = false;
    place(b, pb, STREET_YAW); pose(b, stop ? 'idle' : 'walk', t * 0.95); face(b, 'happy', t, 0.6);
    // she hops from landing to landing along his shadow (it lies along +x from his feet); the last hop is onto its head
    const T = 0.52, at = (k) => broWalk(E.stand + k * T).add(v3(W.hB * SHL * 0.44 + (k % 2) * 1.6, 0, 0.3)), kq = (t - E.stand) / T, k0 = Math.floor(kq), u = kq - k0, kL = Math.floor((E.gotyou - E.stand) / T);
    let ps, air = 0; if (k0 < kL) { ps = lp3(at(k0), at(k0 + 1), smooth(0.15, 0.85, u)); air = Math.sin(Math.PI * smooth(0.15, 0.85, u)); } else { const u2 = clamp((t - (E.stand + kL * T)) / 0.6); ps = lp3(at(kL), W.gotAt, smooth(0.1, 0.9, u2)); air = Math.sin(Math.PI * smooth(0.1, 0.9, u2)) * 1.3; }
    const turned = smooth(E.gotyou + 0.45, E.gotyou + 0.8, t); ps.y = air * 1.35;
    place(s, ps, lerp(X, -X, turned)); pose(s, 'idle', t); s.legs.forEach((l, i) => { l.rotation.x = -0.55 * air; if (s.knee) s.knee[i].rotation.x = 1.0 * air; }); s.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.5 + 0.8 * air); });
    if (turned > 0.5) { lookAtP(s, HC(b), 0.9); aimArm(s, 1, HC(s).add(v3(-2.5, 0.2, 0.6)), smooth(L(9).start, L(9).start + 0.25, t) * (1 - smooth(L(9).end, L(9).end + 0.3, t))); } else s.neck.rotation.x = 0.4;
    face(s, turned > 0.5 ? 'grin' : 'happy', t, 0.3, { viseme: talk(9, t) }); lookAtP(b, HC(s), 0.6); }
  // light, look, camera
  const dq = Q.get('dbgcam'); if (dq) { const o = dq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; }
  const estab = key === 'estab', clip = estab && W.clip && !Q.get('noclip');
  if (clip) { const kf = clamp((t - E.estab) * W.clip.fps, 0, W.clip.n - 1), k = Math.floor(kf), f = W.clip.frames[k], f2 = W.clip.frames[Math.min(k + 1, W.clip.n - 1)], u = kf - k;
    sh = { ...sh, pos: lp3(v3(...f.pos), v3(...f2.pos), u).multiplyScalar(S), look: lp3(v3(...f.look), v3(...f2.look), u).multiplyScalar(S), fov: f.vfov };
    const tex = W.clip.tex.get(k) || W.clip.tex.get(k - 1); if (tex) ctx.scene.background = tex; }
  W.dome.visible = !clip; W.seaShadow.visible = false; W.sea.uFade.value.set(clip ? 90 : 500, clip ? 330 : 1500);
  W.fill.intensity = { gotyou: 26, dont: 20, waited: 46, first: 30 }[key] || 0; W.fill.position.copy(sh.pos).add(v3(0, 1.5, 0));
  ctx.ponlai.set({ time: t, memory: MEMORY.includes(key) ? 0.3 : 0, local: 0.26, key: 0.2, minEx: 0.8, maxEx: ['tow', 'first', 'waited', 'estab'].includes(key) ? 1.05 : 1.35 });
  W.focus = (sh.focus || sh.look).clone().setY(0);
  ctx.scene.updateMatrixWorld(true);
  W.dome.follow({ position: sh.pos }); W.sea.follow({ position: sh.pos }); W.sea.uT.value = t;
  const shake = key === 'crack' ? 0.22 * smooth(E.crackT, E.crackT + 0.3, t) : key === 'back' ? 0.12 : key === 'tow' ? 0.5 : key === 'tow2' ? 0.4 * (1 - smooth(E.land, E.land + 0.8, t)) : 0;
  frame(ctx, t, sh, { steady: t < 5.2 || ['far', 'back', 'estab', 'road'].includes(key), shake, shadowSpan: sh.span || 70, shadows: true, black: 0 });
  return sh.name;
}

// the channel's easter eggs: a noticeboard by the bakery with the two song covers and a TOY FAN TV card
async function eggBoard(parent) {
  const load = (u) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [ll, so] = await Promise.all([load('/web/assets/eggs/llamacorn.jpg'), load('/web/assets/eggs/roblox_song.jpg')]);
  const g = new THREE.Group(), b = new Batch(), wood = paint('#5b4433', { roughness: 0.8 });
  b.box(wood, 6.2, 4.4, 0.25, 0, 5.2, 0, { r: 0.06 }); for (const sx of [-1, 1]) b.box(wood, 0.35, 7.6, 0.35, sx * 2.8, 3.8, -0.05, { r: 0.05 }); b.box(paint('#d9c7a2', { roughness: 0.9 }), 5.7, 3.9, 0.06, 0, 5.2, 0.14, { r: 0.02 }); b.done(g);
  const card = (tex, x, y, w, h, rz) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })); p.position.set(x, y, 0.19); p.rotation.z = rz; g.add(p); };
  card(ll, -1.55, 5.55, 2.1, 2.1, 0.05); card(so, 1.0, 5.75, 2.0, 2.0, -0.06);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff7df'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#c0392b'; x.lineWidth = 10; x.strokeRect(8, 8, 496, 112); x.fillStyle = '#c0392b'; x.font = '900 70px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TOY FAN TV', 256, 68);
  const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace; card(tt, 0.6, 3.95, 2.6, 0.65, 0.03);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); parent.add(g); return g;
}

export async function setup() {
  ctx = await initStage('ep122', { look: 'pro', avatars: [...new Set(Object.values(AV).map((a) => a[0]))] }); L = ctx.L;
  CAP = ctx.TL.captions || [];
  EV = events();
  await loadAlti(['neutral', 'happy', 'sad', 'grin', 'shocked', 'surprised', 'nervous', 'scared', 'blink']);
  await loadPF(PF_IDS);
  const { scene, camera } = ctx; camera.far = 9000; camera.near = 0.2; camera.updateProjectionMatrix();
  installPonlai(ctx, { fog: { density: 0.006, falloff: 0.03, base: SEA_Y }, key: 0.2, strength: 0.5, local: 0.26 });
  ctx.sky.mesh.visible = false;
  // the Ponlai panorama (sky, horizon, far sea) and the water that reflects it
  let tex = null, meta = {};
  if (!Q.get('nodome')) try { const pn = Q.get('pano') || 'lore002_sky'; meta = await (await fetch(`/web/assets/ponlai/${pn}.json`)).json(); tex = await new THREE.TextureLoader().loadAsync(`/web/assets/ponlai/${pn}.jpg`); } catch (e) { tex = null; }
  // The plate's sun stands at 6 degrees (Ponlai hour 17.49: below 8 its sky turns from blue daylight to gold). At 6 a
  // shadow is 9.5 heights long and gets a tenth of the sun: a faint streak, not a person. The set's sun keeps the
  // plate's heading and stands at 10 (5.7 heights), where the shadows still read as the people they belong to.
  setSun(+Q.get('el') || SUN_EL);
  W.dome = ponDome(ctx, tex, meta); W.sea = water(scene, W.dome, {});
  W.seaShadow = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.32 })); W.seaShadow.position.y = SEA_Y + 0.4; W.seaShadow.receiveShadow = true; W.seaShadow.userData.noAO = true; W.seaShadow.visible = false; scene.add(W.seaShadow);
  // the establishing shot's Ponlai clip: its frames (build/ep122/clip/NNNNN.jpg) and the camera each was drawn with
  try { const info = await (await fetch('/build/ep122/clip/info.json')).json(); W.clip = { frames: info.frames, n: info.frames.length, fps: info.fps || 60, tex: new Map() }; } catch (e) { W.clip = null; }
  W.B = bay(scene);
  W.dunnAt = TW(houseX(SLOT.bakery) + (+Q.get('door') || -1.6), HOUSE_Z + 5.4);
  W.lolly = lolly(); W.lolly.scale.setScalar(1.25); W.lolly.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(W.lolly);
  W.loaf = loaf(); W.loaf.scale.setScalar(0.72); W.loaf.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(W.loaf);
  { const eb = await eggBoard(W.B.town); eb.position.set(houseX(SLOT.bakery) - 9.6, 0, HOUSE_Z + 0.5); }
  W.fill = new THREE.PointLight('#ffe6c8', 0, 60, 1.6); scene.add(W.fill);
  await people();
  W.gotAt = broWalk(EV.gotyou + 0.3).add(v3(W.hB * SHL * 0.84, 0, 0.3));
  W.shots = shots();
  // the sun's shadow map follows what the shot is about (a long lens looks far past the camera)
  { const r0 = ctx.composer.render.bind(ctx.composer), sun = ctx.sun; ctx.composer.render = (...a) => { if (W.focus) { const d = sun.position.clone().sub(sun.target.position); sun.target.position.copy(W.focus); sun.position.copy(W.focus).add(d); sun.target.updateMatrixWorld(true); sun.updateMatrixWorld(true); } r0(...a); }; }
  window.__ep122 = { W, THREE, ctx, L, EV };
  const out = expose(ctx, renderAt, EV.join - 0.05, EV);   // the thumbnail: her shadow stretched back along the bridge to her heels
  // the clip's frames load as the frames that need them come up (a frame stays a function of t)
  if (W.clip) { const r0 = window.__render, pad = (k) => String(k).padStart(5, '0');
    window.__render = async (t) => { if (t >= EV.estab - 0.05 && t < EV.clocks) { const k = clamp(Math.floor((t - EV.estab) * W.clip.fps), 0, W.clip.n - 1);
        for (const j of [k - 1, k]) if (j >= 0 && !W.clip.tex.has(j)) { const tx = await new THREE.TextureLoader().loadAsync(`/build/ep122/clip/${pad(j)}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; W.clip.tex.set(j, tx); }
        for (const [j, tx] of W.clip.tex) if (j < k - 1 || j > k) { tx.dispose(); W.clip.tex.delete(j); } }
      return r0(t); }; }
  return out;
}
