// The Island That Keeps Me, the REBOOT (ISLE-R01..R06, 2026-11-30; crash-sandbox stories/scripts/ISLE-R00_series_bible.md): the
// base every episode of the serial shares. One island (isle.js's buildIsland, seed 11) with every place at a fixed spot, so the
// dock, Kai's house, the plaza, the noticeboard, the sunset palm and the hill look the same in all six episodes; the cast (real
// Roblox avatars with Alti faces, normal eyes: no Flicky emoji-eyes in this series), the staff (animal villagers, local models:
// engine/acnh.js, never named on screen) in green Resident Services vests with leaf pins and clipboards; the props; the light
// per set (warm / dusk / lamp / night / sepia) and the Ponlai finish. Episodes: web/episodes/isleRNN.js (isleR01 the first).
//
//   const R = await setupIsleR(ctx, { villagers: ['buck', 'julia', ...] });   // the world, the light; R.P the places
//   const lead = makeLead(); const noa = await makeTrend('trend_y2k_girl');      // the cast (repainted: see OUTFIT)
//   const horse = makeStaff('buck', { clipboard: 'L' });                       // a staff animal: the vest, the pin, a clipboard
//   each frame: applySet(ctx, R, set, t)  then pose, then frame()
// Everything animated takes t, so a frame depends only on t (the Blender bake replays it).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp, smooth } from './core.js';
import { applyEnv, P, DAY } from './stage.js';
import { makeCharacter } from './character.js';
import { farm } from './farm_cast.js';
import { installPonlai, heightFog } from './ponlook.js';
import { seaSky, loadPlate } from './nightglass.js';
import { palmTime, palms, scatter, rockGeo, bushGeo } from './isles.js';
import { makeVillager, loadProp } from './acnh.js';
import { buildIsland, tex, hash, paHorn, leaf, lei } from './isle.js';
import { Batch, surf, paint } from './kit.js';

export { lei, leaf, paHorn, tex, hash };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const fwdOf = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
export const rightOf = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
export { yawTo };

// ================================================================== light per set
// WARM: a golden low sun from the sea side (the key), little flat fill; DUSK: the sun on the horizon past the point; LAMP: a house
// at dusk lit by its lamp (the sun off); NIGHT: cold blue, one practical a shot; SEPIA: Kai's memories (ep5-6) only.
const SUN_WARM = v3(-0.42, 0.36, 0.83), SUN_DUSK = v3(-0.5, 0.05, 0.86);
export const WARM = { ...DAY, ...P({ top: '#4f86d0', horizon: '#ffd9a8', haze: '#f2d2a2', sunColor: '#ffc684', hemiSky: '#ffe2bc', hemiGround: '#a8834e' }),
  sunDir: SUN_WARM, sunI: 3.5, sunDisc: 0, hemiI: 0.72, amb: 0.1, envI: 0.42, exposure: 1.0, bloom: 0.1, vig: 0, saturation: 1.14, contrast: 1.06,
  clarity: 0.3, bounce: 0.45, fogNear: 260, fogFar: 1800, stars: 0, moon: 0, win: 0, lamp: 0 };
export const DUSK = { ...WARM, ...P({ top: '#34428a', horizon: '#ff8a4c', haze: '#e88c66', sunColor: '#ff8442', hemiSky: '#c89aa8', hemiGround: '#5a4038' }), sunDir: SUN_DUSK, sunI: 2.5, hemiI: 0.55 };
export const LAMP = { ...DUSK, ...P({ top: '#1c2350', horizon: '#6a4a6a', haze: '#3a3050', sunColor: '#ff9a60', hemiSky: '#a08878', hemiGround: '#4a3424' }), sunI: 0.25, hemiI: 0.55, amb: 0.08, envI: 0.2, bounce: 0.2 };
export const NIGHT = { ...WARM, ...P({ top: '#040814', horizon: '#14203e', haze: '#0a1022', sunColor: '#8ea8ff', hemiSky: '#2a3a70', hemiGround: '#0c0c14' }),
  sunDir: v3(-0.5, 0.75, -0.3), sunI: 0.45, hemiI: 0.28, amb: 0.05, envI: 0.12, bounce: 0.08, saturation: 1.05, contrast: 1.08, bloom: 0.2, fogNear: 220, fogFar: 1400 };
export const SEPIA = { ...WARM, ...P({ top: '#a89c78', horizon: '#c8bc98', haze: '#b8ac88', sunColor: '#e8dcb8', hemiSky: '#e6dcbc', hemiGround: '#7a6e50' }),
  sunDir: v3(0.1, 1, 0.15), sunI: 0.5, hemiI: 1.15, amb: 0.25, envI: 0.35, bounce: 0.2, saturation: 0.75, contrast: 0.98, bloom: 0.08 };
export const ENVS = { warm: WARM, dusk: DUSK, lamp: LAMP, night: NIGHT, sepia: SEPIA, black: NIGHT };
const HF = { warm: { colour: '#f2d8b0', density: 0.0018, top: 3, falloff: 0.05 }, dusk: { colour: '#e8a07a', density: 0.0024, top: 3, falloff: 0.05 },
  lamp: { colour: '#3a3050', density: 0.004, top: 4, falloff: 0.05 }, sepia: { colour: '#c8bc98', density: 0.004, top: 3, falloff: 0.08 }, night: { colour: '#0e1630', density: 0.006, top: 6, falloff: 0.05 } };
const PL = { warm: { key: 0.2, strength: 0.38, maxEV: 0.6 }, dusk: { key: 0.19, strength: 0.38, maxEV: 0.6 }, lamp: { key: 0.15, strength: 0.36, maxEV: 0.6 },
  sepia: { key: 0.22, strength: 0.4, maxEV: 0.6 }, night: { key: 0.12, strength: 0.35, maxEV: 0.6 }, black: { key: 0.12, strength: 0, maxEV: 0.1 } };

// ================================================================== the cast
// Kai: the castaway (farm_isle_castaway: messy brown hair, torn undershirt, frayed denim shorts, tanned) with an Alti face (normal
// eyes, blinks; he never speaks: no lip sync). His woven straw hat is c.hat (hide it until the staff hand it to him).
let HAT = null;
// Lucas, the lead (the castaway; named Kai in the first drafts: makeKai stays as an alias)
export const makeKai = (o) => makeLead(o);
export function makeLead(o = {}) {
  const c = makeCharacter(farm('isle_castaway', { alti: { size: 0.84 }, skin: '#c48a64', caustic: false, ...(o.scale ? { scale: o.scale } : {}) }));
  c.hat = new THREE.Group(); c.head.add(c.hat);
  const srcOf = (m) => m.material.map?.image?.src || m.material.map?.source?.data?.src || '';
  [...c.head.children].forEach((m) => { if (m.isMesh && /Straw_Hat/i.test(srcOf(m))) c.hat.add(m); });
  if (!HAT && c.hat.children.length) {   // a copy for props (the old hat, the hat in the horse's hoof): the brim's underside at y 0
    const g = new THREE.Group(); c.hat.children.forEach((m) => g.add(new THREE.Mesh(m.geometry, m.material)));
    const b = new THREE.Box3().setFromObject(g), ctr = b.getCenter(v3()); g.children.forEach((m) => m.position.set(-ctr.x, -b.min.y, -ctr.z));
    HAT = g; HAT.userData.size = b.getSize(v3());
  }
  c.root.updateMatrixWorld(true);
  { const b = new THREE.Box3(); c.hat.children.forEach((m) => b.expandByObject(m)); const hInv = new THREE.Matrix4().copy(c.head.matrixWorld).invert();
    c.hatLocal = b.isEmpty() ? null : b.clone().applyMatrix4(hInv); }   // the hat's box in head space (where a carried hat lands)
  cutFringe(c, (m) => m.parent === c.hat);
  measure(c);
  c.face = faceFn(c);
  return c;
}
// the fringe: drop the hair triangles in front of the eyes so the face reads (head-local)
function cutFringe(c, keep = () => false) {
  c.root.updateMatrixWorld(true);
  const hInv = new THREE.Matrix4().copy(c.head.matrixWorld).invert(), box3 = new THREE.Box3();
  c.headParts?.forEach((m) => { m.geometry.computeBoundingBox(); box3.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld))); });
  if (box3.isEmpty()) return;
  const cz = (box3.min.z + box3.max.z) / 2, Hh = box3.max.y - box3.min.y, top = box3.min.y + Hh * 0.8, lo = box3.min.y + Hh * 0.28, hx = (box3.max.x - box3.min.x) / 2, cx = (box3.min.x + box3.max.x) / 2;
  c.head.traverse((m) => { if (!m.isMesh || c.headParts.includes(m) || m === c.faceSheet || keep(m)) return;
    const M = new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld), g = m.geometry.clone(), q = g.attributes.position, n = g.index ? g.index.count : q.count, kept = [], p = new THREE.Vector3();
    const inBox = (i) => { p.fromBufferAttribute(q, i).applyMatrix4(M); return p.z > cz + 0.05 && p.y < top && p.y > lo && Math.abs(p.x - cx) < hx * 0.92; };
    for (let i = 0; i < n; i += 3) { const ids = g.index ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)] : [i, i + 1, i + 2]; if (!ids.some(inBox)) kept.push(...ids); }
    if (kept.length < n) { g.setIndex(kept); m.geometry = g; } });
}
// the rig's lengths at rest (poses, the seat heights, the reach)
function measure(c) {
  c.root.updateMatrixWorld(true);
  const len = (grp) => { const b = new THREE.Box3(); grp.traverse((m) => { if (m.isMesh && m.parent === grp) b.expandByObject(m); }); const p = grp.getWorldPosition(v3()); return p.y - b.min.y; };
  const all = new THREE.Box3().setFromObject(c.root);
  c.dims = { arm: len(c.arms[0]), leg: len(c.legs[0]), torso: c.neck.getWorldPosition(v3()).y - c.hips.getWorldPosition(v3()).y, height: all.max.y - all.min.y,
    hip: c.hips.getWorldPosition(v3()).y - c.root.position.y, head: all.max.y - c.neck.getWorldPosition(v3()).y };
}
// the face: an Alti preset with its blink; talk = [text, t0, t1] lip-syncs a line (visemeAt)
import { blinkAt, visemeAt, loadAlti } from './altiface.js';
function faceFn(c) { const ph = hash(c.avatar?.length || 3) * 2; return (expr = 'neutral', t = 0, talk = null) => {
  const vis = talk ? visemeAt(talk[0], talk[1], talk[2], t) : null; c.setFace(expr, { blink: blinkAt(t, ph), viseme: vis || undefined }); }; }
export const ALTI_PRESETS = ['neutral', 'happy', 'surprised', 'shocked', 'nervous', 'sad', 'smug', 'angry', 'skeptic', 'smirk', 'bored', 'laugh'];
export const loadFaces = () => loadAlti(ALTI_PRESETS);

// The trendy cast (engine/farm_cast.js group "Trendy"): real avatars with Alti faces. The exports lose their LAYERED clothing (the
// skirts, some tops) and read as unclothed: OUTFIT repaints the skin-coloured pixels of the named body parts in the episode
// (precedents ep765 plaidBottoms, ep766 coquetteOutfit, ep767 skirtLegs, ep768 pastelSkirt). Check front / back / side / seated
// stills of every avatar before a render (crash-sandbox memory farm-avatars-missing-layered-clothing.md).
export const CAST = {
  lucas: 'isle_castaway', noa: 'trend_y2k_girl', milo: 'trend_soft_boy', tyler: 'trend_street_boy', celeste: 'trend_oldmoney_girl',
  egirl: 'trend_egirl', emo: 'trend_emo_boy', kawaii: 'trend_kawaii_girl', coquette: 'trend_coquette_girl', tech: 'trend_tech_boy', rich: 'trend_rich_boy',
};
const pleat = (cols, w = 16) => (x) => { const u = ((x % w) + w) % w; return u < 1 ? cols[0] : u < w / 2 ? cols[1] : cols[2]; };
const plaidOf = (base, line, stripe, w = 24) => (x, y) => { const u = ((x % w) + w) % w, v = ((y % w) + w) % w; let c = base; if (u < 3 || v < 3) c = line; if (u === Math.floor(w / 2) || v === Math.floor(w / 2)) c = stripe; return c; };
const denim = (x, y) => { const k = hash(x * 0.37 + y * 1.13) * 18; return [64 + k, 92 + k, 130 + k]; };
// parts: regex over the texture file name; fill(px, py) -> [r, g, b]
export const OUTFIT = {
  trend_oldmoney_girl: [{ parts: /t_(LeftUpperLeg|RightUpperLeg|LowerTorso)\.jpg/, full: true, fill: pleat([[18, 22, 40], [34, 40, 70], [28, 33, 58]]) }],   // the navy pleated skirt
  trend_egirl: [{ parts: /t_(LeftUpperLeg|RightUpperLeg|LowerTorso)\.jpg/, full: true, fill: plaidOf([34, 30, 36], [70, 66, 74], [150, 30, 50]) }],         // the plaid chain skirt
  trend_kawaii_girl: [{ parts: /t_(LeftUpperLeg|RightUpperLeg|LowerTorso)\.jpg/, full: true, fill: pleat([[150, 134, 176], [198, 184, 222], [172, 156, 198]], 18) }],   // the pastel skirt
  trend_coquette_girl: [{ parts: /t_(LeftUpperLeg|RightUpperLeg|LowerTorso)\.jpg/, full: true, fill: plaidOf([226, 96, 140], [242, 150, 182], [255, 226, 236], 28) }],
  trend_y2k_girl: [{ parts: /t_(LowerTorso)\.jpg/, fill: denim }, { parts: /t_(UpperTorso)\.jpg/, fill: () => [236, 120, 170], lowerOnly: 0.0 }],   // the low-rise jeans' waist, the pink track top
};
export async function repaint(c, rules, o = {}) {
  if (!rules) return 0;
  const done = new Map(); let n = 0;
  const skin = new THREE.Color(o.skin || c.spec?.skin || '#e8bea0'), sr = skin.r * 255, sg = skin.g * 255, sb = skin.b * 255;
  const isSkin = (r, g, b) => Math.abs(r - sr) + Math.abs(g - sg) + Math.abs(b - sb) < (o.tol ?? 70) && r > g && g > b * 0.9;
  const paintTex = async (tex, rule) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    const key = src + '|' + rules.indexOf(rule);
    if (done.has(key)) return done.get(key);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    let k = 0;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], g = a[i + 1], b = a[i + 2];
      if (rule.full ? a[i + 3] < 8 : !isSkin(r, g, b)) continue;
      const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), col = rule.fill(px, py), sh = rule.full ? 0.94 + 0.12 * hash(px * 0.13 + py * 7.1) : Math.min(1.08, Math.max(0.8, (r + g + b) / (sr + sg + sb)));
      a[i] = col[0] * sh; a[i + 1] = col[1] * sh; a[i + 2] = col[2] * sh; k++;
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(key, t); console.warn(`repaint ${src.split('/').pop()}: ${k} px`); return t;
  };
  const meshes = []; c.root.traverse((m) => { if (m.isMesh && m.material && m.material.map && !c.headParts?.includes(m) && m !== c.faceSheet) meshes.push(m); });
  for (const m of meshes) { const src = m.material.map.image?.currentSrc || m.material.map.image?.src || ''; const rule = rules.find((r) => r.parts.test(src));
    if (!rule) continue; const t = await paintTex(m.material.map, rule); m.material = m.material.clone(); m.material.map = t; m.material.needsUpdate = true; n++; }
  return n;
}
export async function makeTrend(key, o = {}) {
  const c = makeCharacter(farm(key, { alti: { size: 0.84 }, caustic: false, ...o }));
  cutFringe(c);
  if (o.repaint !== false) await repaint(c, OUTFIT['trend_' + key.replace(/^trend_/, '')] || OUTFIT[key], { tol: o.tol });
  measure(c); c.face = faceFn(c); c.key = key;
  return c;
}
export const LEAD_AVATARS = ['farm_isle_castaway'];
export const castAvatars = (keys) => keys.map((k) => 'farm_' + (CAST[k] || k));

// rig helpers for the avatars (rigid limbs; the hips at c.hipY)
export function rest(c) {
  c.root.visible = true; c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.hips.position.set(0, c.hipY ?? 2, 0); c.hips.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? -1 : 1) * 0.06); });
  c.legs.forEach((l) => l.rotation.set(0, 0, 0));
}
export function walk(c, ph, amp = 0.55) {
  const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
  c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.hips.position.y = (c.hipY ?? 2) + Math.abs(Math.cos(ph)) * 0.08;
}
// seated on a ledge / cot / rock whose top is at the root: thighs forward, (rigid) legs out over the edge, knees together
export function sit(c, o = {}) {
  c.legs.forEach((l, i) => { l.rotation.set(-Math.PI / 2 + (o.drop ?? 0.35), 0, (i ? 1 : -1) * (o.splay ?? 0.02)); });
  c.hips.position.y = o.hip ?? 0.5; c.torso.rotation.x = o.lean ?? 0.04;
}
export function kneel(c, o = {}) {   // on both knees, the shins back along the ground
  c.legs.forEach((l) => { l.rotation.x = Math.PI / 2 - 0.05; }); c.hips.position.y = o.hip ?? (c.dims ? c.dims.leg * 0.45 : 0.9); c.torso.rotation.x = o.lean ?? 0.25;
}
export const head = (c) => { c.root.updateMatrixWorld(true); return c.head.getWorldPosition(v3()); };
export const hand = (c, side = 1, along = 1) => { c.root.updateMatrixWorld(true); return c.arms[side].localToWorld(v3(0, -(c.dims?.arm ?? 1.9) * along, 0)); };
// aim an arm (shoulder pivot) so the hand points at a world point
export function aimArm(c, side, target, k = 1) {
  c.root.updateMatrixWorld(true);
  const a = c.arms[side], sh = a.getWorldPosition(v3()), d = target.clone().sub(sh).normalize();
  const pInv = new THREE.Quaternion(); a.parent.getWorldQuaternion(pInv).invert();
  const local = d.applyQuaternion(pInv);
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), local);
  a.quaternion.slerp(q, k);
}

// ================================================================== the staff (the mayor's army): animal villagers in green vests
// the shirt materials go Resident Services green; a leaf pin on the chest; a clipboard in a hand. Model ids in code only.
const VEST = new THREE.Color('#3f8f4a');
export function makeStaff(id, o = {}) {
  const v = makeVillager(id, { unit: o.unit ?? VU });
  if (o.vest !== false) v.model.traverse((m) => { if (!m.isMesh) return;
    const mats = [].concat(m.material).map((mm) => { if (!/top|tops|shirt|cloth|wear|body_?t|cos|vest|coat|onepiece|jacket/i.test(mm.name)) return mm;
      const c = mm.clone(); c.map = null; c.color.copy(VEST); c.roughness = 0.85; return c; });
    m.material = Array.isArray(m.material) ? mats : mats[0]; });
  v.root.userData.bakeTag = 'villager:' + (o.tag || id);
  if (o.pin !== false) { const p = leafPin(); v.pin = p; v.root.add(p); }
  if (o.clipboard) { v.board = clipboard(); v.root.add(v.board); v.boardSide = o.clipboard; }
  v.staffPose = (t) => {   // after body(): the pin on the chest, the clipboard at the wrist
    v.root.updateMatrixWorld(true);
    const ch = v.model.getObjectByName('Spine_2') || v.model.getObjectByName('Spine_1') || v.model.getObjectByName('Spine') || v.model;
    if (v.pin) { const p = ch.getWorldPosition(v3()); const inv = v.root.matrixWorld.clone().invert(); p.applyMatrix4(inv); v.pin.position.set(p.x + v.height * 0.06, p.y + v.height * 0.02, p.z + v.height * 0.2); }
    if (v.board) { const w = v.model.getObjectByName('Wrist_' + v.boardSide) || v.model.getObjectByName('Hand_' + v.boardSide);
      if (w) { const p = w.getWorldPosition(v3()).applyMatrix4(v.root.matrixWorld.clone().invert()); v.board.position.copy(p).add(v3(0, -0.15, 0.25)); v.board.rotation.set(-0.4, 0, 0); } }
  };
  return v;
}
export const VU = 0.8 * 5.3;   // a typical villager's height in scene units (the old series' scale)
// the head bone of a villager: turn it (after body()) to look at a point
// a villager's head turned toward `target` (k 0..1): a WORLD-space yaw (clamped to maxYaw, measured from where the model
// faces: root yaw + its fx turn) and a gentle pitch about the head's horizontal axis, applied on top of the clip's pose. The
// old version applied the delta in the bone's own tilted frame and ignored fx.turn: heads rolled sideways or twisted past
// 180 degrees (the dodo pilot, the horse; the user, 2026-12-01).
export function vLook(v, target, k = 1, o = {}) {
  const h = v.model.getObjectByName('Head') || v.model.getObjectByName('Neck'); if (!h || k <= 0) return;
  v.root.updateMatrixWorld(true);
  const hp = h.getWorldPosition(v3()), d = target.clone().sub(hp), flat = Math.hypot(d.x, d.z); if (flat < 1e-4) return;
  const face = v.root.rotation.y + (v.model.rotation.y || 0), a = Math.atan2(d.x, d.z) - face, mx = o.maxYaw ?? 1.0;
  const yaw = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -mx, mx) * k;
  const pitch = clamp(o.pitch ?? Math.atan2(d.y, flat), -0.6, 0.6) * (o.pitchK ?? 0.5) * k;
  const look = v3(Math.sin(face + yaw), 0, Math.cos(face + yaw)), left = v3(0, 1, 0).cross(look).normalize();
  const dq = new THREE.Quaternion().setFromAxisAngle(left, -pitch).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw));
  const wq = h.getWorldQuaternion(new THREE.Quaternion()), pq = h.parent.getWorldQuaternion(new THREE.Quaternion());
  h.quaternion.copy(pq.invert().multiply(dq.multiply(wq)));
}

// keep standing / walking avatars out of the palm trunks, the houses' sloped canvas walls and each other (the user,
// 2026-12-01: "a character clips a tree ... characters clip the tent ... clip each other"). Call it after every pose, before
// the camera: `movers` may be pushed, `fixed` (the lead on his authored path) never moves. Sitting / raised characters (more
// than o.dy above the ground: a rock, a cot, a seat, a house deck) are left alone, as is a doorway corridor and the middle of
// a room. Returns Map(character -> the offset it moved): move anything it carries by the same offset.
export function deClip(R, movers, fixed = [], o = {}) {
  const P = R.P;
  // a palm: the trunk at chest height (isles.js palms(): kind i % 2 leans (0.35, 0.1) or (-0.13, 0.25) per unit of scale there,
  // turned by ry; 0.86 x scale thick at the base)
  const trunkAt = (p, i) => { const [lx, lz] = i % 2 ? [-0.13, 0.25] : [0.35, 0.1], s = p.s || 1, c = Math.cos(p.ry || 0), n = Math.sin(p.ry || 0);
    return { x: p.x + (lx * c + lz * n) * s, z: p.z + (-lx * n + lz * c) * s, r: 0.86 * s + 1.35 }; };
  const solids = R.__solids || (R.__solids = [...(R.palmList || []).map(trunkAt),
    ...(P.plaza && P.plaza.palm ? [trunkAt({ x: P.plaza.palm.x, z: P.plaza.palm.z, s: 1.25, ry: 0.3 }, 0)] : []), ...(o.solids || [])]);
  const homes = [P.kai, ...(P.houses || [])].filter(Boolean), pr = o.personR ?? 2.6;
  const up = (c) => c.root.position.y - R.gm(c.root.position.x, c.root.position.z);
  const skip = o.skip || [], solidOnly = o.solidOnly || [];   // skip: sitting / staged this frame; solidOnly: kept off trees and walls, never pushed by people
  const standing = (c) => c && c.root.visible && !skip.includes(c) && Math.abs(up(c)) < (o.dy ?? 1.0);
  const others = [...movers, ...fixed, ...solidOnly].filter((c) => c && c.root.visible), moved = new Map();
  for (let it = 0; it < 8; it++) for (const c of [...movers, ...solidOnly]) {
    if (!standing(c)) continue; const p = c.root.position, p0 = p.clone(), dy = up(c);
    for (const s of solids) { const dx = p.x - s.x, dz = p.z - s.z, dd = Math.hypot(dx, dz); if (dd < s.r) { const f = (s.r - dd) / Math.max(dd, 1e-3); p.x += dx * f; p.z += dz * f; } }
    for (const h of homes) {
      h.g.updateMatrixWorld(true); const l = h.g.worldToLocal(p.clone()), hw = h.g.dims.Wd / 2 + 0.8, hl = h.g.dims.L / 2 + 0.8;
      if (Math.abs(l.x) >= hw || Math.abs(l.z) >= hl) continue;
      if ((Math.abs(l.x) < 2.6 && l.z > 0) || (Math.abs(l.x) < hw - 3.4 && Math.abs(l.z) < hl - 1.4)) continue;   // the doorway, the room
      if (hw - Math.abs(l.x) < hl - Math.abs(l.z)) l.x = Math.sign(l.x || 1) * hw; else l.z = Math.sign(l.z || 1) * hl;
      const w = h.g.localToWorld(l); p.x = w.x; p.z = w.z; }
    for (const q of others) {
      if (q === c || solidOnly.includes(c)) continue; const qp = q.root.position, dx = p.x - qp.x, dz = p.z - qp.z, dd = Math.hypot(dx, dz);
      if (dd < pr && Math.abs(p.y - qp.y) < 3) { const f = (pr - dd) / Math.max(dd, 1e-3) * (movers.includes(q) && standing(q) ? 0.5 : 1); p.x += (dd < 1e-3 ? 1 : dx) * f; p.z += dz * f; } }
    if (p.distanceToSquared(p0) > 1e-8) { p.y = R.gm(p.x, p.z) + dy; moved.set(c, (moved.get(c) || v3()).add(p.clone().sub(p0))); }
  }
  return moved;
}

// ================================================================== props
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const shadowAll = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
export function leafPin() { const l = leaf(0.32); l.material = l.material.clone(); l.material.side = THREE.DoubleSide; l.userData.noAO = true; return l; }
export function clipboard() {
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.05), std('#9a6a3c'));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.82), std('#f4f0e4', { map: tex(128, 160, (c, W, H) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, W, H); c.fillStyle = '#7a8a9a'; for (let i = 0; i < 9; i++) c.fillRect(14, 30 + i * 13, 60 + hash(i) * 40, 3); c.fillStyle = '#3f8f4a'; c.fillRect(14, 10, 40, 8); }) }));
  paper.position.z = 0.03; const clip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.08), std('#c8ccd2', { metalness: 0.7, roughness: 0.3 })); clip.position.set(0, 0.48, 0.04);
  g.add(b, paper, clip); return shadowAll(g);
}
// the ticket: FRESH START in big cheerful type, ONE WAY small underneath (and in the small type on the back)
export function ticketR(o = {}) {
  const W = 512, H = 256;
  const front = tex(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#fff1b8'); g.addColorStop(1, '#ffc9dc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(420, 120, 62, 0, 7); c.fill();
    c.fillStyle = '#3aa86a'; c.fillRect(408, 86, 9, 74); for (const r of [0.35, -0.4, 1.2]) { c.beginPath(); c.ellipse(412, 86, 44, 13, r, 0, 7); c.fill(); }
    c.fillStyle = '#f2c070'; c.beginPath(); c.ellipse(420, 170, 64, 14, 0, 0, 7); c.fill();
    c.fillStyle = '#e2507a'; c.font = '900 64px Arial'; c.fillText('FRESH', 28, 96); c.fillText('START', 28, 160);
    c.fillStyle = '#1e7fb8'; c.font = 'bold 18px Arial'; c.fillText('ONE WAY', 30, 196);
    c.fillStyle = '#8a7060'; c.font = '12px Arial'; c.fillText('a new life in paradise  *  all inclusive  *  non-refundable', 30, 222);
    c.setLineDash([8, 8]); c.strokeStyle = '#b08060'; c.lineWidth = 3; c.strokeRect(10, 10, W - 20, H - 20);
  });
  const back = tex(W, H, (c) => {
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, W, H); c.fillStyle = '#9a8f80'; c.font = '13px Arial';
    for (let i = 0; i < 9; i++) c.fillText('the resident agrees to remain on the island until the move-in balance is paid in full. one way.', 18, 30 + i * 18);
    c.fillStyle = '#3f8f4a'; c.font = 'bold 22px Arial'; c.fillText('RESIDENT SERVICES', 22, 220);
  });
  const g = new THREE.Group(), w = o.w ?? 1.7, h = w / 2, geo = new THREE.PlaneGeometry(w, h);
  const a = new THREE.Mesh(geo, std('#ffffff', { map: front, roughness: 0.6 })); g.add(a);
  const b = new THREE.Mesh(geo, std('#ffffff', { map: back, roughness: 0.7 })); b.rotation.y = Math.PI; g.add(b);
  g.front = a; return g;
}
// a canvas duffel bag; its handle at the top (y = h)
export function bag() {
  const g = new THREE.Group(), m = std('#3f6d8a', { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.0, 16), m); body.rotation.z = Math.PI / 2; body.position.y = 0.62; g.add(body);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), std('#2a4a60')); e.position.set(s * 1.0, 0.62, 0); e.rotation.y = s * Math.PI / 2; g.add(e); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 16, Math.PI), std('#2a2a2a')); strap.position.y = 1.18; g.add(strap);
  g.dims = { w: 2.0, h: 1.6, d: 1.24 }; return shadowAll(g);
}
export function notebook() {
  const g = new THREE.Group(), cover = std('#6a3a22', { roughness: 0.6 });
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.84), cover); l.position.x = -0.32; const r = l.clone(); r.position.x = 0.32; g.add(l, r);
  const page = tex(128, 160, (c, W, H) => { c.fillStyle = '#f6efdc'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2a2a50'; c.lineWidth = 2; for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(10, 18 + i * 14); for (let x = 10; x < 10 + 40 + hash(i) * 70; x += 6) c.lineTo(x, 18 + i * 14 + Math.sin(x * 0.7 + i) * 2); c.stroke(); } });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.78), std('#ffffff', { map: page })); p.rotation.x = -Math.PI / 2; p.position.set(s * 0.31, 0.032, 0); g.add(p); }
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), std('#1a1a1a', { metalness: 0.4, roughness: 0.4 })); pen.rotation.set(Math.PI / 2, 0, 0.5); pen.position.set(0.3, 0.08, 0.1); g.add(pen); g.pen = pen;
  return shadowAll(g);
}
// a coconut drink with a straw (its bottom at y 0)
export function coconut() {
  const g = new THREE.Group(), nut = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), std('#5a3a1c', { roughness: 0.9 })); nut.scale.y = 0.9; nut.position.y = 0.38; g.add(nut);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), std('#f4f0e0')); top.rotation.x = -Math.PI / 2; top.position.y = 0.72; g.add(top);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), std('#ff5aa0')); straw.position.set(0.08, 0.98, 0); straw.rotation.z = -0.25; g.add(straw);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.12, 10), std('#ffd040')); umb.position.set(-0.12, 1.05, 0.05); umb.rotation.z = 0.4; g.add(umb);
  return shadowAll(g);
}
// a straw hat as a prop; old: sun-bleached nearly white, the brim frayed, a K inked inside the band (the cliffhanger)
export function hatProp(o = {}) {
  const g = new THREE.Group();
  if (!HAT) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 0.8, 20), std('#d9b66a')); m.position.y = 0.4; g.add(m); return g; }
  const h = HAT.clone(true); g.add(h);
  if (o.old) h.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set('#fff6e6').multiplyScalar(1.0); m.material.roughness = 0.95;
    const mp = m.material.map; if (mp && mp.image) { const im = mp.image; const cv = document.createElement('canvas'); cv.width = im.width || 256; cv.height = im.height || 256; const c = cv.getContext('2d'); c.drawImage(im, 0, 0, cv.width, cv.height);
      const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const L = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = L * 0.45 + 150; a[i + 1] = L * 0.42 + 140; a[i + 2] = L * 0.35 + 118; } c.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = mp.flipY; t.wrapS = mp.wrapS; t.wrapT = mp.wrapT; m.material.map = t; m.material.color.set('#ffffff'); } } });
  const S = HAT.userData.size || v3(3, 1.2, 3);
  if (o.old) {   // frayed straws round the brim, and the band inside the crown with the K
    const fm = std('#efe2c4', { roughness: 1 }), N = 46, fr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 0.34), fm, N), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + hash(i) * 0.1, r = S.x * 0.5 * (0.97 + hash(i + 3) * 0.06); q.setFromEuler(new THREE.Euler(0.2 * (hash(i + 5) - 0.5), -a, 0.3 * (hash(i + 9) - 0.5)));
      M.compose(v3(Math.cos(a) * r, 0.08 + hash(i + 7) * 0.05, Math.sin(a) * r * (S.z / S.x)), q, v3(1, 1, 0.6 + hash(i + 1))); fr.setMatrixAt(i, M); }
    fr.castShadow = true; g.add(fr);
    const bandT = tex(512, 64, (c, W, H) => { c.fillStyle = '#d8c8a0'; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(120,100,70,${0.15 + hash(i) * 0.2})`; c.fillRect(hash(i + 1) * W, 0, 2, H); }
      c.fillStyle = 'rgba(40,40,70,0.82)'; c.font = '900 46px Georgia'; c.textAlign = 'center'; c.fillText('L', W * 0.75, 48); });
    const crownR = Math.min(S.x, S.z) * 0.27;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(crownR, crownR, 0.32, 32, 1, true), std('#ffffff', { map: bandT, side: THREE.BackSide, roughness: 0.9 }));
    band.position.y = 0.24; g.add(band); g.band = band;
    // the sweatband's rim at the crown opening, under the brim: the K inked on it at local -x (seen when the hat is turned over)
    const rimT = tex(256, 256, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = '#d8c8a0'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.arc(W / 2, H / 2, W / 2 * 0.72, 0, 7, true); c.fill();
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(120,100,70,${0.12 + hash(i) * 0.2})`; const a = hash(i + 1) * 6.28; c.fillRect(W / 2 + Math.cos(a) * W * 0.43, H / 2 + Math.sin(a) * H * 0.43, 2, 6); }
      c.save(); c.translate(W * 0.07 + 6, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = 'rgba(40,40,70,0.85)'; c.font = '900 40px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('L', 0, 0); c.restore(); });
    const rim = new THREE.Mesh(new THREE.RingGeometry(crownR * 0.72 / 0.72 * 0.75, crownR * 1.04, 48), std('#ffffff', { map: rimT, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }));
    rim.geometry = new THREE.CircleGeometry(crownR * 1.04, 48); rim.rotation.x = Math.PI / 2; rim.position.y = -0.03; g.add(rim); g.rim = rim;
    g.bandK = v3(-crownR * 0.93, -0.03, 0);
  }
  return shadowAll(g);
}
// ---- the seaplane: a high-wing single-engine on two floats; nose +z, its LEFT side (+x) has Kai's window; origin at the waterline.
// g.seatKai / g.seatPilot (local: the seat top), g.windowKai (local: the back-left window's centre on the glass), g.prop, g.hatchL.
export function seaplane() {
  const g = new THREE.Group(), b = new Batch();
  const white = paint('#f4f2ec', { roughness: 0.4 }), stripe = paint('#e2507a', { roughness: 0.45 }), teal = paint('#1e9aa8', { roughness: 0.45 }), dark = paint('#2a2e34', { roughness: 0.6 }), metal = paint('#b8bec6', { roughness: 0.3, metalness: 0.6 });
  const FL = 3.4, W = 5.2, Hc = 6.4, z0 = -6.5, z1 = 5.2, wy0 = 3.1, wy1 = 5.3;   // floor height, cabin width / height, cabin z, the window band (above the floor)
  const y = (h) => FL + h, L = z1 - z0;
  // the floor, the roof, the back wall
  b.box(white, W, 0.3, L, 0, y(0), (z0 + z1) / 2, { r: 0.05 }); b.box(white, W, 0.3, L + 1, 0, y(Hc), (z0 + z1) / 2 + 0.5, { r: 0.1 });
  b.box(white, W, Hc, 0.3, 0, y(Hc / 2), z0, { r: 0.05 });
  // the two sides with their window openings (front pair: z 1.6..4.4; back pair: z -3.6..0.4)
  for (const s of [-1, 1]) { const x = s * W / 2;
    b.box(white, 0.3, wy0, L, x, y(wy0 / 2), (z0 + z1) / 2, { r: 0.05 });                      // below the windows
    b.box(white, 0.3, Hc - wy1, L, x, y((wy1 + Hc) / 2), (z0 + z1) / 2, { r: 0.05 });           // above
    for (const [za, zb] of [[z0, -3.6], [0.4, 1.6], [4.4, z1]]) b.box(white, 0.3, wy1 - wy0, zb - za, x, y((wy0 + wy1) / 2), (za + zb) / 2); // the posts between
    b.box(stripe, 0.34, 0.32, L, x * 1.01, y(wy0 - 0.5), (z0 + z1) / 2); b.box(teal, 0.34, 0.18, L, x * 1.01, y(wy0 - 0.85), (z0 + z1) / 2); }
  // the nose: the engine cowling and the windscreen frame
  b.box(white, W * 0.92, Hc * 0.62, 3.0, 0, y(Hc * 0.31), z1 + 1.5, { r: 0.6 });
  b.cyl(dark, 1.1, 1.3, 0.6, 0, y(Hc * 0.34), z1 + 3.1, { rx: Math.PI / 2 });
  b.box(white, W, 0.35, 0.4, 0, y(Hc - 0.1), z1 + 0.1); b.box(white, 0.35, Hc - wy0, 0.4, W / 2 - 0.15, y((wy0 + Hc) / 2), z1 + 0.1); b.box(white, 0.35, Hc - wy0, 0.4, -W / 2 + 0.15, y((wy0 + Hc) / 2), z1 + 0.1);
  // the tail boom, the fin, the tailplane
  b.box(white, W * 0.7, Hc * 0.6, 7, 0, y(Hc * 0.62), z0 - 3.5, { r: 0.5 }); b.box(white, 1.6, 2.4, 4, 0, y(Hc * 0.72), z0 - 8, { r: 0.4 });
  b.box(white, 0.3, 5.0, 3.6, 0, y(Hc + 1.6), z0 - 9.2, { r: 0.12 }); b.box(stripe, 0.34, 1.0, 3.0, 0, y(Hc + 2.6), z0 - 9.4);
  b.box(white, 10, 0.25, 2.4, 0, y(Hc * 0.8), z0 - 9.4, { r: 0.1 });
  // the wing on the roof, its struts
  b.box(white, 34, 0.45, 4.0, 0, y(Hc + 0.5), 1.8, { r: 0.18 }); b.box(stripe, 34.1, 0.47, 0.6, 0, y(Hc + 0.5), 3.4);
  for (const s of [-1, 1]) { const st = new THREE.CylinderGeometry(0.1, 0.1, 1, 6); const a = v3(s * W / 2, y(0.6), 1.5), c = v3(s * 8.5, y(Hc + 0.3), 1.8); const m = a.clone().lerp(c, 0.5), d = c.clone().sub(a);
    b.add(metal, st.clone().scale(1, d.length(), 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())).translate(m.x, m.y, m.z)); }
  // the floats and their struts
  for (const s of [-1, 1]) { const x = s * 4.0;
    const f = new THREE.CapsuleGeometry(0.85, 13, 6, 16); f.rotateX(Math.PI / 2); f.scale(1, 0.8, 1); f.translate(x, 0.55, -0.5); b.add(white, f);
    b.box(teal, 0.2, 0.3, 13, x + s * 0.8, 0.6, -0.5);
    for (const z of [-3.5, 3.0]) { const st = new THREE.CylinderGeometry(0.12, 0.12, 1, 6); const a = v3(x, 1.2, z), c = v3(s * W / 2 * 0.8, FL, z * 0.8); const m = a.clone().lerp(c, 0.5), d = c.clone().sub(a);
      b.add(metal, st.clone().scale(1, d.length(), 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())).translate(m.x, m.y, m.z)); } }
  // the seats: two in front, a bench in the back
  const seat = paint('#c86a3a', { roughness: 0.8 });
  for (const [x, z, w] of [[1.2, 2.4, 1.9], [-1.2, 2.4, 1.9], [0, -1.8, W - 0.6]]) { b.box(seat, w, 0.5, 1.8, x, y(1.3), z, { r: 0.15 }); b.box(seat, w, 2.4, 0.4, x, y(2.6), z - 0.95, { r: 0.15 }); b.box(dark, w * 0.6, 1.3, 0.8, x, y(0.65), z); }
  // the panel, the throttle
  b.box(dark, W - 0.6, 1.0, 0.8, 0, y(3.0), z1 - 0.5, { r: 0.12 });
  b.done(g);
  const thr = new THREE.Group(); { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), std('#333')); rod.position.y = 0.35; const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std('#111')); knob.position.y = 0.72; thr.add(rod, knob); }
  thr.position.set(0.2, y(3.45), z1 - 0.9); thr.rotation.x = -0.5; g.add(thr); g.throttle = thr;
  // the glass: the four side windows and the windscreen (thin, barely tinted)
  const glass = new THREE.MeshStandardMaterial({ color: '#cfe8f0', transparent: true, opacity: 0.14, roughness: 0.04, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  glass.name = 'isle_glass';
  for (const s of [-1, 1]) for (const [za, zb] of [[-3.6, 0.4], [1.6, 4.4]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, wy1 - wy0), glass); p.rotation.y = s * Math.PI / 2; p.position.set(s * (W / 2 + 0.06), y((wy0 + wy1) / 2), (za + zb) / 2); p.userData.noAO = true; g.add(p); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.6, Hc - wy0), glass); p.position.set(0, y((wy0 + Hc) / 2), z1 + 0.35); p.rotation.x = -0.25; p.userData.noAO = true; g.add(p); }
  // the propeller (spun by t)
  const prop = new THREE.Group(); prop.position.set(0, y(Hc * 0.34), z1 + 3.5);
  for (let i = 0; i < 3; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 0.08), std('#1a1a1a', { roughness: 0.4 })); bl.position.y = 1.5; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / 3; arm.add(bl); prop.add(arm); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 32), new THREE.MeshBasicMaterial({ color: '#888', transparent: true, opacity: 0.12, depthWrite: false })); prop.add(disc); prop.disc = disc;
  g.add(prop); g.prop = prop;
  shadowAll(g);
  g.seatKai = v3(1.3, y(1.55), -1.75); g.seatPilot = v3(1.2, y(1.55), 2.35);
  g.windowKai = v3(W / 2 + 0.06, y((wy0 + wy1) / 2), -1.6); g.floorY = y(0); g.dims = { W, Hc, FL, z0, z1, wy0, wy1 };
  g.spin = (t, rpm = 1) => { prop.rotation.z = t * 40 * rpm; prop.disc.visible = rpm > 0.3; };
  return g;
}
// the dock: plank deck on posts, from the sand (z 0) out over the lagoon (+z); the deck top at y = deckY (local)
export function dockR(len = 44, o = {}) {
  const g = new THREE.Group(), b = new Batch(), plank = surf('plank', '#b98d5e', { roughness: 0.8 }), post = paint('#5a4030'), rope = paint('#d8c79a'), W = o.w ?? 7.4;
  plank.userData.span = 5;
  for (let z = 0; z < len; z += 1.4) b.box(plank, W, 0.3, 1.26, Math.sin(z * 9) * 0.08, 0, z, { r: 0.05, ry: Math.sin(z * 3) * 0.01 });
  for (const s of [-1, 1]) { b.box(post, 0.45, 0.45, len, s * (W / 2 - 0.4), -0.4, len / 2, { r: 0.06 }); for (let z = 2; z < len; z += 7) { b.cyl(post, 0.4, 0.48, 12, s * (W / 2 + 0.1), -5.8, z); b.box(rope, 1.0, 0.36, 1.0, s * (W / 2 + 0.1), 0.35, z, { r: 0.16 }); } }
  // the end platform (wider): where the seaplane ties up
  for (let x = -W; x <= W; x += 1.4) b.box(plank, 1.26, 0.3, 8, x + 0.7, 0.01, len + 3.6, { r: 0.05 });
  for (const [x, z] of [[-W, len], [W, len], [-W, len + 7.4], [W, len + 7.4]]) b.cyl(post, 0.45, 0.5, 12, x, -5.6, z);
  b.done(g); g.deckY = 0.15; g.len = len; g.W = W; g.endW = W * 2 + 1.4;
  return shadowAll(g);
}
// the welcome desk: a little counter with a flower garland across its front; the notebook on top (g.book)
export function welcomeDesk() {
  const g = new THREE.Group(), b = new Batch(), wood = surf('plank', '#e8dcc0', { roughness: 0.8 }), top = paint('#8a6240');
  b.box(wood, 4.4, 2.6, 1.6, 0, 1.3, 0, { r: 0.08 }); b.box(top, 4.8, 0.2, 2.0, 0, 2.7, -0.1, { r: 0.06 }); b.done(g);
  const cols = ['#ff6fa8', '#ffd84a', '#ffffff', '#ff8a3d', '#c86bff'], geo = new THREE.IcosahedronGeometry(0.22, 1);
  cols.forEach((col, k) => { const m = new THREE.InstancedMesh(geo, std(col, { roughness: 0.6 }), 8), M = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) { const u = (i * cols.length + k) / 40, x = -2.1 + u * 4.2, yy = 2.35 - Math.sin(u * Math.PI) * 0.75; M.compose(v3(x, yy, 0.85), new THREE.Quaternion(), v3(1, 0.8, 1)); m.setMatrixAt(i, M); }
    m.castShadow = true; g.add(m); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), std('#ffffff', { map: tex(512, 112, (c, W, H) => { c.fillStyle = '#3f8f4a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff8e0'; c.font = 'bold 54px Georgia'; c.textAlign = 'center'; c.fillText('WELCOME', W / 2, 74); }) }));
  sign.position.set(0, 0.9, 0.81); g.add(sign);
  g.book = notebook(); g.book.position.set(0.9, 2.82, -0.1); g.add(g.book);
  g.top = 2.8; return shadowAll(g);
}
// the noticeboard, the series' fixed angle: RESIDENT BALANCES (one call per episode with its numbers), a straw-hat doodle by Lucas's
// line, a green leaf pinned through the top corner like a logo, a song-cover poster, the TOY FAN TV card; staff: the STAFF rows (ep3+)
export function noticeboardR({ rows, staff = null, kai = 'LUCAS' } = {}) {
  const g = new THREE.Group(), b = new Batch(), wood = surf('plank', '#8a6240'), post = paint('#5e3f28');
  b.box(wood, 7, 4.6, 0.35, 0, 5.2, 0, { r: 0.08 }); b.cyl(post, 0.22, 0.26, 8, -3.2, 4, -0.25); b.cyl(post, 0.22, 0.26, 8, 3.2, 4, -0.25);
  b.box(paint('#6a4a2e'), 7.6, 0.4, 0.6, 0, 7.6, 0.1, { r: 0.06 }); b.done(g);
  const list = tex(512, 640, (c, W, H) => {
    c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, W, H); c.fillStyle = '#2f7a3c'; c.font = '900 38px Georgia'; c.textAlign = 'center'; c.fillText('RESIDENT BALANCES', W / 2, 56);
    c.strokeStyle = '#2f7a3c'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 70); c.lineTo(W - 40, 70); c.stroke();
    c.textAlign = 'left';
    const all = staff ? rows.concat([['', ''], ['STAFF', '']], staff) : rows;
    const step = Math.min(52, 520 / all.length);
    all.forEach(([n, v, note], i) => { if (!n) return; const me = n === kai; const yy = 112 + i * step;
      c.font = me ? '900 30px Courier New' : n === 'STAFF' ? 'bold 26px Georgia' : '24px Courier New'; c.fillStyle = me ? '#8a1010' : '#3a2a1a';
      c.fillText(n, 40, yy); if (v) c.fillText(v, 200, yy); if (note) { c.font = 'bold 15px Courier New'; c.fillText(note, 200, yy + 18); }
      if (me) { c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath(); c.arc(410, yy - 12, 14, Math.PI, 0); c.stroke(); c.beginPath(); c.ellipse(410, yy - 10, 32, 7, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(138,16,16,0.85)'; c.lineWidth = 4; c.strokeRect(28, yy - 34, W - 56, note ? 62 : 46); g.userData.kaiRow = yy; } });
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.75), std('#ffffff', { map: list, roughness: 0.85 })); paper.position.set(-0.9, 5.2, 0.19); paper.rotation.z = 0.02; g.add(paper);
  const L = new THREE.TextureLoader(), poster = (url, w, h, x, y, rz) => { const t = L.load(url); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: t, roughness: 0.8 })); m.position.set(x, y, 0.19); m.rotation.z = rz; g.add(m); return m; };
  poster('/web/assets/eggs/llamacorn.jpg', 1.35, 1.35, 2.15, 6.15, -0.06);
  const card = tex(256, 128, (c, W, H) => { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffdf3a'; c.font = '900 40px Arial'; c.textAlign = 'center'; c.fillText('TOY FAN', W / 2, 56); c.fillStyle = '#fff'; c.fillText('TV', W / 2, 102); });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), std('#ffffff', { map: card, roughness: 0.6 })); cm.position.set(2.75, 3.5, 0.2); cm.rotation.z = -0.1; g.add(cm);
  const lf = leaf(0.9); lf.position.set(-2.15, 6.85, 0.26); lf.rotation.z = 0.7; g.add(lf); g.leaf = lf;
  for (const [x, y] of [[-2.15, 7.0], [0.4, 7.0], [2.15, 6.78], [2.75, 3.65]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), paint('#d02020')); p.position.set(x, y, 0.25); g.add(p); }
  g.paper = paper; return shadowAll(g);
}
// a hand-painted board sign on two posts
export function boardSign(text, o = {}) {
  const g = new THREE.Group(), w = o.w ?? 6, h = o.h ?? 1.5;
  const t = tex(Math.round(w * 110), Math.round(h * 110), (c, W, H) => { c.fillStyle = o.bg || '#f4ead0'; c.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(90,60,30,${0.05 + hash(i) * 0.08})`; c.fillRect(0, hash(i + 3) * H, W, 2); }
    c.fillStyle = o.fg || '#2f7a3c'; c.font = `${o.weight || 'bold'} ${Math.round(H * (o.size ?? 0.5))}px ${o.font || 'Georgia'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = String(text).split('\n'); lines.forEach((ln, i) => c.fillText(ln, W / 2, H * (i + 0.5) / lines.length + 2)); c.strokeStyle = o.frame || '#7a5230'; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); });
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), [std('#7a5230'), std('#7a5230'), std('#7a5230'), std('#7a5230'), std('#ffffff', { map: t }), std('#7a5230')]);
  board.position.y = o.at ?? 0; g.add(board);
  if (o.posts) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, o.posts, 8), std('#5a4030')); p.position.set(s * (w / 2 - 0.4), o.posts / 2 - 0.2, -0.12); g.add(p); }
  return shadowAll(g);
}
// a torch on a pole (its flame light, intensity set per frame); the flame flickers with t
export function torch() {
  const g = new THREE.Group(), l = new THREE.PointLight('#ff9a40', 0, 26, 1.6); l.position.y = 0.2; g.add(l);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcc70', toneMapped: false })); fl.scale.y = 1.5; g.add(fl);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.8, 6), std('#4a3220')); st.position.y = -1.0; g.add(st);
  g.light = l; g.flame = fl; g.set = (t, on, i = 0) => { g.visible = on; l.intensity = on ? 30 + 6 * Math.sin(t * 23 + i * 5) : 0; fl.scale.set(1, 1.4 + 0.2 * Math.sin(t * 17 + i), 1); };
  return g;
}
// ---- a house: Kai's (and everyone's) small canvas home: an A-frame tent dressed as a room (a cot along one side, a woven mat, a lamp
// on a crate, a window flap tied back in the back wall with the light through it); a front flap that drops shut (setFlap 0..1).
export function house(o = {}) {
  const g = new THREE.Group(), L = o.len ?? 16, Wd = o.w ?? 16, Hh = o.h ?? 12.5, hw = Wd / 2;
  const canvasT = tex(256, 256, (c, W, H) => { c.fillStyle = '#d8cfae'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,250,230' : '120,105,80'},0.06)`; c.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2, 2); }
    c.strokeStyle = 'rgba(110,95,70,0.35)'; c.lineWidth = 2; for (let y = 0; y < H; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
  canvasT.wrapS = canvasT.wrapT = THREE.RepeatWrapping; canvasT.repeat.set(2, 2);
  const cm = new THREE.MeshStandardMaterial({ map: canvasT, color: o.colour || '#efe4c2', roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color('#ffb060'), emissiveMap: canvasT, emissiveIntensity: 0 });
  cm.name = 'house_canvas';
  const slope = (s) => { const gg = new THREE.BufferGeometry(); const P = [s * hw, 0, -L / 2, 0, Hh, -L / 2, 0, Hh, L / 2, s * hw, 0, -L / 2, 0, Hh, L / 2, s * hw, 0, L / 2];
    gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1].map((v, i) => (i % 2 ? v * Hh / 6 : v * L / 6)), 2)); gg.computeVertexNormals(); return gg; };
  for (const s of [-1, 1]) { const m = new THREE.Mesh(slope(s), cm); g.add(m); }
  // the back wall with a window: the triangle minus a square (wx0..wx1, wy0..wy1), as a few triangles
  { const wx = 1.6, wy0 = 3.2, wy1 = 6.0, xAt = (y) => hw * (1 - y / Hh), P = [];
    const tri = (a, b, c) => P.push(...a, ...b, ...c), z = -L / 2;
    tri([-hw, 0, z], [hw, 0, z], [xAt(wy0), wy0, z]); tri([-hw, 0, z], [xAt(wy0), wy0, z], [-xAt(wy0), wy0, z]);
    tri([-xAt(wy0), wy0, z], [-wx, wy0, z], [-xAt(wy1), wy1, z]); tri([-wx, wy0, z], [-wx, wy1, z], [-xAt(wy1), wy1, z]);
    tri([wx, wy0, z], [xAt(wy0), wy0, z], [xAt(wy1), wy1, z]); tri([wx, wy0, z], [xAt(wy1), wy1, z], [wx, wy1, z]);
    tri([-xAt(wy1), wy1, z], [xAt(wy1), wy1, z], [0, Hh, z]);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v, i) => (i % 3 === 0 ? [v / 6] : i % 3 === 1 ? [v / 6] : [])), 2)); gg.computeVertexNormals();
    g.add(new THREE.Mesh(gg, cm));
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, wx * 2 + 0.4, 10), cm); roll.rotation.z = Math.PI / 2; roll.position.set(0, wy1 + 0.25, z + 0.15); g.add(roll);
    g.windowC = v3(0, (wy0 + wy1) / 2, z); }
  // the front: two flaps tied back, the doorway between; the drop flap (closed at night)
  for (const s of [-1, 1]) { const f = new THREE.BufferGeometry(); const fp = [s * hw, 0, L / 2, s * hw * 0.3, 0, L / 2 + 0.25, 0, Hh, L / 2]; f.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); f.computeVertexNormals(); g.add(new THREE.Mesh(f, cm)); }
  { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-hw * 0.32, 0, 0, hw * 0.32, 0, 0, 0, Hh * 0.98, 0], 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); f.computeVertexNormals();
    const shut = new THREE.Mesh(f, cm); shut.position.set(0, Hh * 0.98, L / 2 + 0.28); const piv = new THREE.Group(); piv.position.set(0, 0, 0); shut.geometry.translate(0, -Hh * 0.98, 0); piv.add(shut); g.add(piv); g.flapShut = shut;
    g.setFlap = (k) => { shut.visible = k > 0.01; shut.scale.set(1, Math.max(0.01, k), 1); }; g.setFlap(0); }
  // the floor: boards, a woven mat
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), std('#8a6a48', { roughness: 0.95, map: tex(256, 256, (c, W, H) => { c.fillStyle = '#8a6a48'; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'; c.fillRect(0, i * 32, W, 30); c.fillStyle = 'rgba(40,25,10,0.5)'; c.fillRect(0, i * 32 + 30, W, 2); } }) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; g.add(floor);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), std('#ffffff', { roughness: 1, map: tex(256, 192, (c, W, H) => { c.fillStyle = '#c9a66a'; c.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 8) { c.fillStyle = (i / 8) % 2 ? '#b08a50' : '#d8b87a'; c.fillRect(i, 0, 4, H); } c.strokeStyle = '#a83a2a'; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); }) }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(1.6, 0.06, 1.8); g.add(mat);
  // the cot along the left side (-x), its top at cotTop; clear underneath (the bag, the old hat)
  const b = new Batch(), frame = paint('#4a4038'), cloth = paint('#6d7458');
  const cotX = o.cotX ?? -(hw - 3.4), cotTop = o.cotTop ?? 1.7, cotZ = o.cotZ ?? -0.5, cotL = 8.4;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(frame, 0.12, 0.12, cotTop, cotX + x * 1.45, cotTop / 2, cotZ + z * (cotL / 2 - 0.3));
  for (const x of [-1, 1]) b.box(frame, 0.16, 0.16, cotL, cotX + x * 1.5, cotTop - 0.08, cotZ);
  b.done(g);
  const sheet = new THREE.Mesh(new RoundedBoxGeometry(3.1, 0.22, cotL - 0.2, 2, 0.08), std('#6d7458', { roughness: 0.95 })); sheet.position.set(cotX, cotTop + 0.05, cotZ); g.add(sheet);
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.32, 1.6, 2, 0.12), std('#c84a3a', { roughness: 0.95 })); blanket.position.set(cotX, cotTop + 0.32, cotZ + cotL / 2 - 1.3); g.add(blanket);
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.4, 1.2, 2, 0.18), std('#efe8d6')); pillow.position.set(cotX, cotTop + 0.36, cotZ - cotL / 2 + 1.0); g.add(pillow);
  g.cot = { x: cotX, top: cotTop + 0.16, z: cotZ, L: cotL, sheet };
  // the lamp on a crate (right side, by the bed's foot); its light (intensity per frame), the glass glows
  const crate = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.6, 1.6, 2, 0.06), std('#9a7448', { roughness: 0.9, map: tex(128, 128, (c, W, H) => { c.fillStyle = '#9a7448'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(60,40,20,0.6)'; for (let y = 0; y < H; y += 32) c.fillRect(0, y, W, 3); c.fillRect(0, 0, 4, H); c.fillRect(W - 4, 0, 4, H); }) }));
  const lampP = v3(o.lampX ?? cotX + 4.3, 0.8, o.lampZ ?? cotZ + 3.4); crate.position.copy(lampP); g.add(crate);
  const lamp = new THREE.Group(); lamp.position.set(lampP.x, 1.6, lampP.z); g.add(lamp);
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 14), std('#5a4a30', { metalness: 0.5, roughness: 0.4 })); base.position.y = 0.11; lamp.add(base);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.9 })); gl.scale.y = 1.3; gl.position.y = 0.62; lamp.add(gl);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.16, 12), std('#5a4a30', { metalness: 0.5, roughness: 0.4 })); cap.position.y = 1.08; lamp.add(cap);
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 14, Math.PI), std('#5a4a30')); hdl.position.y = 1.18; lamp.add(hdl);
    const l = new THREE.PointLight('#ffb468', 0, 40, 1.3); l.position.y = 0.62; l.castShadow = !!o.lampShadow; if (l.castShadow) { l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; } lamp.add(l);
    lamp.light = l; lamp.glass = gl; }
  g.lamp = lamp; g.lampP = lampP;
  g.setLamp = (k) => { lamp.light.intensity = 190 * k; lamp.glass.material.emissiveIntensity = 2.6 * k; cm.emissiveIntensity = 0.12 * k * (o.glowOut ?? 1); };
  g.setLamp(0);
  g.dims = { L, Wd, Hh }; g.canvasMat = cm; g.door = v3(0, 0, L / 2 + 0.4);
  // the slope's height at local x (the clipping test for anything inside)
  g.roofAt = (x) => Hh * (1 - Math.abs(x) / hw);
  return shadowAll(g);
}
// ---- the sunset palm on the point: leaning out to sea, its trunk carved (N + a scratched-out letter; old weathered hearts below)
export function sunsetPalm(o = {}) {
  const g = new THREE.Group(), H = o.h ?? 26, lean = o.lean ?? 0.42;
  const bark = tex(256, 1024, (c, W, Hh) => { c.fillStyle = '#8a7258'; c.fillRect(0, 0, W, Hh); for (let y = 0; y < Hh; y += 22) { c.fillStyle = `rgba(60,44,30,${0.35 + hash(y) * 0.25})`; c.fillRect(0, y, W, 5); c.fillStyle = 'rgba(200,180,150,0.12)'; c.fillRect(0, y + 6, W, 3); }
    // the carving, on the side facing the sea (u ~0.5), low on the trunk
    const cx = W * 0.5, cy = Hh * 0.84; c.save(); c.translate(cx, cy); c.strokeStyle = 'rgba(232,212,176,0.95)'; c.lineWidth = 5; c.lineCap = 'round';
    c.font = 'bold 34px Georgia'; c.fillStyle = 'rgba(232,212,176,0.95)'; c.textAlign = 'center'; c.fillText('N +', -18, 0);
    c.beginPath(); for (let i = 0; i < 9; i++) { c.moveTo(14 + hash(i) * 4, -30 + i * 3); c.lineTo(46 + hash(i + 3) * 4, -6 + i * 3 - 18); } c.stroke();   // the scratched-out letter
    for (let k = 0; k < 7; k++) { const yy = 34 + k * 30, s = 0.55 + hash(k) * 0.2, x = (hash(k + 5) - 0.5) * 20; c.save(); c.translate(x, yy); c.scale(s, s); c.globalAlpha = 0.35 + 0.08 * (6 - k) / 6; c.beginPath(); c.moveTo(0, 10); c.bezierCurveTo(-26, -8, -12, -26, 0, -12); c.bezierCurveTo(12, -26, 26, -8, 0, 10); c.stroke(); c.restore(); }
    c.restore(); });
  bark.wrapS = THREE.RepeatWrapping; bark.offset.x = o.carveTurn ?? 0;   // turn the carving round the trunk to face a camera
  const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(v3(0, u * H, Math.sin(u * 1.2) * H * lean * 0.75 * u)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunkG = new THREE.TubeGeometry(curve, 40, 0.75, 14, false);
  { const p = trunkG.attributes.position, uv = trunkG.attributes.uv; for (let i = 0; i < p.count; i++) { const u = uv.getX(i); const r = lerp(1.0, 0.62, u); const c = curve.getPointAt(Math.min(1, u)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, p.getY(i), c.z + (p.getZ(i) - c.z) * r); } trunkG.computeVertexNormals(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }   // canvas x = round the trunk, canvas y = up it
  const tm = std('#ffffff', { map: bark, roughness: 0.92 }); tm.name = 'palm_bark';
  const trunk = new THREE.Mesh(trunkG, tm); g.add(trunk);
  // the crown: drooping fronds
  const top = curve.getPointAt(1), fm = std('#3f8a3a', { roughness: 0.7, side: THREE.DoubleSide }); fm.name = 'palm_frond';
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + hash(i) * 0.3, Ln = 8 + hash(i + 2) * 3; const fg = new THREE.PlaneGeometry(2.6, Ln, 2, 10); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, Ln / 2);
    const p = fg.attributes.position; for (let k = 0; k < p.count; k++) { const s = p.getZ(k), f = Math.abs(p.getX(k)) / 1.3; p.setY(k, s * 0.35 - s * s / Ln * 0.9 - f * 0.3); p.setX(k, p.getX(k) * (1 - s / Ln * 0.7)); }
    fg.rotateY(a); fg.translate(top.x, top.y, top.z); fg.computeVertexNormals(); g.add(new THREE.Mesh(fg, fm)); }
  for (let i = 0; i < 3; i++) { const n = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), std('#5a4024')); n.position.copy(top).add(v3(Math.cos(i * 2.1) * 0.7, -0.6, Math.sin(i * 2.1) * 0.7)); g.add(n); }
  g.curve = curve; g.carve = curve.getPointAt(0.16); g.top = top;
  return shadowAll(g);
}
// a sitting rock: flat-topped, its top at y = top (local), with a tide pool beside it (g.pool: the water's centre)
export function pointRocks(o = {}) {
  const g = new THREE.Group(), rm = new THREE.MeshStandardMaterial({ color: '#3a3a3e', roughness: 0.7, flatShading: true }); rm.name = 'rock_dark';
  const top = o.top ?? 2.2;
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.4, top, 9, 1), rm); seat.position.y = top / 2; seat.rotation.y = 0.3; g.add(seat);
  { const p = seat.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * (1 + hash(i) * 0.25)); p.setZ(i, p.getZ(i) * (1 + hash(i + 7) * 0.25)); } seat.geometry.computeVertexNormals(); }
  const rg = rockGeo(4), list = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + hash(i) * 0.4, r = 6 + hash(i + 3) * 4; list.push({ x: Math.cos(a) * r, y: -0.6 + hash(i + 2) * 0.8, z: Math.sin(a) * r, s: 1.4 + hash(i + 4) * 1.6, ry: hash(i + 5) * 6 }); }
  scatter(g, rg, rm, list.filter((p) => !(p.z > 3 && Math.abs(p.x) < 4)));
  // the tide pool: a ring of low rocks round a small disc of water, in front of the seat (+z, seaward)
  const pc = v3(o.poolX ?? 2.6, 0.5, o.poolZ ?? 6.4);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshStandardMaterial({ color: '#1e6a78', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.copy(pc); water.userData.bakeTag = 'pool_water'; g.add(water);
  const ring = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ring.push({ x: pc.x + Math.cos(a) * 2.2, y: 0.1, z: pc.z + Math.sin(a) * 2.2, s: 0.7 + hash(i + 30) * 0.4, ry: hash(i + 31) * 6 }); }
  scatter(g, rg, rm, ring);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), std('#2a3a34', { roughness: 1 })); bed.rotation.x = -Math.PI / 2; bed.position.set(pc.x, 0.2, pc.z); g.add(bed);
  g.top = top; g.pool = pc; g.seatR = 3.6;
  return shadowAll(g);
}

// ================================================================== the world: one island, every place at a fixed spot
// P.dock (foot, dir, side, deckY, end, moor), P.desk, P.path, P.plaza (c, dir, side, board, palm, horn, resTent), P.kai (the lead's house: Lucas),
// P.houses (the others: Milo's next door first), P.point (rocks, palm, seat, pool, toSea), P.hill (sign, torches, trees). Kept
// identical for every episode: change a place here and every later episode moves with it.
export async function buildWorld(scene, o = {}) {
  const isl = buildIsland(scene); const R = { scene, island: isl.I.group, sea: isl.sea, ground: isl.ground, at: isl.at, P: {} };
  const rc = new THREE.Raycaster(), dn = v3(0, -1, 0);
  R.gm = (x, z) => { R.island.updateMatrixWorld(true); rc.set(v3(x, 300, z), dn); const h = rc.intersectObject(R.island, true)[0]; return h ? h.point.y : R.ground(x, z); };
  const onG = (p, dy = 0) => { p.y = R.gm(p.x, p.z) + dy; return p; }; R.onG = onG;
  const aB = Math.PI / 2, P = R.P;
  // ---- the dock (S1-S6, S12): from the sand at aD out over the lagoon
  { const aD = aB - 0.32, dir = v3(Math.cos(aD), 0, Math.sin(aD)), side = v3(-dir.z, 0, dir.x), deckY = 2.0;
    let foot = R.at(0.8, aD); for (let u = 0.8; u < 1.2; u += 0.002) { const p = R.at(u, aD); if (R.gm(p.x, p.z) < deckY - 0.15) { foot = p; break; } }
    foot.y = deckY; const D = dockR(46); D.position.copy(foot).addScaledVector(dir, -2); D.position.y = deckY - D.deckY; D.rotation.y = Math.atan2(dir.x, dir.z); scene.add(D);
    const start = foot.clone().addScaledVector(dir, -2), end = start.clone().addScaledVector(dir, D.len);
    P.dock = { g: D, aD, dir, side, deckY, foot, start, end, yawOut: Math.atan2(dir.x, dir.z), yawIn: Math.atan2(-dir.x, -dir.z),
      at: (s, d = 0) => start.clone().addScaledVector(dir, s).addScaledVector(side, d).setY(deckY),
      moor: end.clone().addScaledVector(dir, 3.6).addScaledVector(side, D.endW / 2 + 4.6).setY(0) };   // the seaplane's mooring: beside the end platform
    // the sand path from the dock foot up to the plaza (a pale strip)
    const desk = welcomeDesk(); P.desk = { g: desk }; desk.position.copy(P.dock.at(D.len + 2.0, -5.2)); desk.rotation.y = P.dock.yawIn + Math.PI / 2 + 0.25; scene.add(desk); }
  // ---- the plaza (S8-S11, S20): ep1's place
  { const aP = aB + 0.18, PZ = {}; P.plaza = PZ;
    PZ.c = onG(R.at(0.52, aP)); PZ.dir = v3(Math.cos(aP), 0, Math.sin(aP)); PZ.side = v3(-PZ.dir.z, 0, PZ.dir.x); PZ.yawOut = Math.atan2(PZ.dir.x, PZ.dir.z);
    PZ.resTent = await loadProp('resident_service_tent', { height: VU * 2.4 }); PZ.resTent.position.copy(onG(PZ.c.clone().addScaledVector(PZ.dir, -17))); PZ.resTent.rotation.y = PZ.yawOut; scene.add(PZ.resTent);
    { const s = boardSign('SPA  ·  RELAXATION DAYS', { w: 7.5, h: 1.3, fg: '#2f7a3c', bg: '#fbf1dc', size: 0.5, posts: 4.2, at: 3.6 }); s.position.copy(onG(PZ.c.clone().addScaledVector(PZ.dir, -9.5).addScaledVector(PZ.side, 5))); s.rotation.y = PZ.yawOut - 0.15; scene.add(s); PZ.spa = s; }
    PZ.board = onG(PZ.c.clone().addScaledVector(PZ.side, 14).addScaledVector(PZ.dir, 4)); PZ.boardYaw = PZ.yawOut - 0.35;
    PZ.palm = onG(PZ.c.clone().addScaledVector(PZ.side, -8).addScaledVector(PZ.dir, 2)); palms(scene, [{ x: PZ.palm.x, y: PZ.palm.y, z: PZ.palm.z, s: 1.25, ry: 0.3 }]);
    R.horn = paHorn(); PZ.horn = PZ.palm.clone().add(v3(0, 11, 0)).addScaledVector(PZ.dir, 0.9); R.horn.position.copy(PZ.horn); R.horn.rotation.y = PZ.yawOut - 0.4; R.horn.rotation.x = 0.25; scene.add(R.horn);
    // the boardCam: the series' fixed angle on the noticeboard, over Kai's shoulder
    const bf = fwdOf(PZ.boardYaw), br = rightOf(PZ.boardYaw);
    PZ.boardStand = onG(PZ.board.clone().addScaledVector(bf, 4.4).addScaledVector(br, -1.4)); PZ.boardCam = PZ.board.clone().addScaledVector(bf, 10.5).addScaledVector(br, -0.4).add(v3(0, 7.6, 0));
    PZ.boardLook = PZ.board.clone().add(v3(0, 4.9, 0)).addScaledVector(br, 0.7); }
  // ---- Kai's house (S7, S8, S21-S24) and the others round the plaza; their fronts face the plaza's centre
  { const PZ = P.plaza, hs = [];
    const put = (p, colour, kai) => { const h = house({ colour, lampShadow: kai }); onG(p); let mx = -1e9; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) mx = Math.max(mx, R.gm(p.x + i, p.z + j)); p.y = mx + 0.05;
      const yaw = yawTo(p, PZ.c); h.position.copy(p); h.rotation.y = yaw; scene.add(h); h.updateMatrixWorld(true);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(17.5, 6, 17.5), std('#7a5a3a', { roughness: 0.9 })); deck.position.copy(p).add(v3(0, -3.02, 0)); deck.rotation.y = yaw; deck.receiveShadow = deck.castShadow = true; scene.add(deck);
      return { g: h, p, yaw, door: h.localToWorld(v3(0, 0, h.dims.L / 2 + 1.4)), deck }; };
    const aK = aB + 0.18 - 0.3;
    P.kai = put(R.at(0.64, aK), '#f2e6c6', true);
    P.kai.cotSeat = P.kai.g.localToWorld(v3(P.kai.g.cot.x, P.kai.g.cot.top, P.kai.g.cot.z + 1.2));
    const spots = [[0.66, aK + 0.26, '#f0c8d0'], [0.6, aK - 0.26, '#cfe0f0'], [0.43, aB + 0.18 + 0.48, '#e8e0a8'], [0.36, aB + 0.18 + 0.2, '#d8f0d0'], [0.38, aB + 0.18 - 0.4, '#f4d8b0']];
    for (const [u, a, col] of spots) hs.push(put(R.at(u, a), col, false));
    P.houses = hs; P.milo = hs[0]; }
  // ---- the point (S13-S19): the sitting rock, the sunset palm leaning out to sea, the tide pool
  { const aR = aB + 0.42, toSea = v3(Math.cos(aR), 0, Math.sin(aR)), side = v3(-toSea.z, 0, toSea.x);
    let c = R.at(0.9, aR); for (let u = 0.86; u < 1.2; u += 0.002) { const p = R.at(u, aR); if (R.gm(p.x, p.z) < 1.2) { c = p; break; } }
    c.y = Math.max(0.2, R.gm(c.x, c.z));
    const rocks = pointRocks({ top: 2.2 }); rocks.position.copy(c); rocks.rotation.y = Math.atan2(toSea.x, toSea.z); scene.add(rocks); rocks.updateMatrixWorld(true);
    const palm = sunsetPalm(); palm.position.copy(rocks.localToWorld(v3(-3.6, 0, -1.2))); palm.position.y = c.y; palm.rotation.y = Math.atan2(toSea.x, toSea.z) + 0.35; scene.add(palm);
    P.point = { c, toSea, side, rocks, palm, yawSea: Math.atan2(toSea.x, toSea.z), top: c.y + rocks.top, pool: rocks.localToWorld(rocks.pool.clone()),
      seat: (d) => rocks.localToWorld(v3(d, rocks.top, 1.2)) }; }
  // ---- the hill (S20 background): the CLOSED FOR LANDSCAPING sign at the path's foot, dark trees, torches (ep3: the markers)
  { const H = {}; P.hill = H; const aH = aB - 0.05;
    H.c = onG(R.at(0.16, aH)); H.fwd = v3(-Math.cos(aH), 0, -Math.sin(aH)); H.side = v3(-H.fwd.z, 0, H.fwd.x);
    H.signP = onG(P.plaza.c.clone().addScaledVector(P.plaza.dir, -24).addScaledVector(P.plaza.side, -16));
    const s = boardSign('CLOSED FOR\nLANDSCAPING', { w: 3.8, h: 2.0, fg: '#8a2a1a', bg: '#f4ead0', size: 0.36, posts: 3.2, at: 2.4 }); s.position.copy(H.signP); s.rotation.y = yawTo(H.signP, P.plaza.c); scene.add(s); H.sign = s;
    const trunkM = std('#2a2018', { roughness: 0.9 }), leafM = new THREE.MeshStandardMaterial({ color: '#1c3a24', roughness: 0.9, flatShading: true });
    const tl = [], ll = []; for (let i = 0; i < 22; i++) { const p = H.c.clone().addScaledVector(H.fwd, -8 + hash(i + 200) * 22).addScaledVector(H.side, (i - 10.5) * 4.0 + hash(i + 7) * 2); p.y = R.gm(p.x, p.z);
      tl.push({ x: p.x, y: p.y + 6, z: p.z, s: 1 }); ll.push({ x: p.x, y: p.y + 13 + hash(i) * 3, z: p.z, s: 3.4 + hash(i + 1) * 1.6, ry: hash(i + 2) * 6 }); }
    scatter(scene, new THREE.CylinderGeometry(0.5, 0.8, 12, 8), trunkM, tl); scatter(scene, bushGeo(), leafM, ll);
    H.torches = [0, 1, 2].map(() => { const f = torch(); scene.add(f); return f; });
    H.torchAt = (i, t) => { const base = H.c.clone().addScaledVector(H.side, (i - 1) * 9).addScaledVector(H.fwd, 4 + i * 3), p = base.addScaledVector(H.side, Math.sin(t * 0.4 + i * 2) * 3).addScaledVector(H.fwd, Math.cos(t * 0.33 + i) * 2); return onG(p, 2.2); }; }
  // ---- palms everywhere else, kept off the places
  { const pl = [];
    for (let i = 0; i < 34; i++) { const a = aB - 0.9 + i * 0.056, u = 0.78 + hash(i) * 0.08; const p = R.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.0 + hash(i + 3) * 0.5, ry: hash(i + 5) * 6 }); }
    for (let i = 0; i < 22; i++) { const a = hash(i + 40) * Math.PI * 2, u = 0.3 + hash(i + 41) * 0.45; const p = R.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.1 + hash(i + 42) * 0.4, ry: hash(i + 43) * 6 }); }
    const keep = [[P.plaza.c, 22], [P.plaza.board, 8], [P.kai.p, 12], ...P.houses.map((h) => [h.p, 11]), [P.dock.foot, 9], [P.point.c, 14], [P.hill.signP, 6], [P.plaza.resTent.position, 12]];
    R.palmList = pl.filter((p) => keep.every(([c, r]) => Math.hypot(p.x - c.x, p.z - c.z) > r)).map((p) => ({ ...p, y: R.gm(p.x, p.z) }));
    palms(scene, R.palmList);
    // bushes and grass tufts round the plaza
    const bm = new THREE.MeshStandardMaterial({ color: '#3f7a32', roughness: 0.85, flatShading: true }), bl = [];
    for (let i = 0; i < 26; i++) { const a = aB + 0.18 + (hash(i + 90) - 0.5) * 1.4, u = 0.42 + hash(i + 91) * 0.3, p = R.at(u, a); p.y = R.gm(p.x, p.z);
      if (keep.every(([c, r]) => Math.hypot(p.x - c.x, p.z - c.z) > r * 0.8)) bl.push({ x: p.x, y: p.y + 0.6, z: p.z, s: 0.9 + hash(i + 92) * 0.8, ry: hash(i + 93) * 6 }); }
    scatter(scene, bushGeo(), bm, bl); }
  // ---- the sun's disc for the sunset (DUSK shots looking out to sea), far away
  { const d = new THREE.Mesh(new THREE.CircleGeometry(38, 40), new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false, fog: false })); d.userData.bakeTag = 'sun_disc'; d.userData.noAO = true;
    d.position.copy(SUN_DUSK.clone().normalize().multiplyScalar(1700)); d.position.y = 26; d.lookAt(0, 0, 0); scene.add(d); R.sunDisc = d; }
  return R;
}

// ================================================================== the look: Ponlai plates, height fog, the finish; per set each frame
export async function installLook(ctx, R) {
  const scene = ctx.scene;
  const plate = async (name, fb) => { for (const u of [`/web/assets/ponlai/${name}.jpg`, `/web/assets/ponlai/${fb}.jpg`]) { const r = await fetch(u, { method: 'HEAD' }); if (r.ok) return loadPlate(u); } return null; };
  const ring = async (pre, fbs, pitch) => { const ps = []; for (let i = 0; i < 6; i++) { const tx = await plate(`${pre}${i}`, fbs[i % fbs.length]); if (tx) ps.push({ tex: tx, yaw: -i * 60, pitch, fov: 54, aspect: 16 / 9, gain: 1 }); } return ps; };
  R.sky = [seaSky(scene, await ring('isle_day', ['fight_sky0', 'fight_sky1', 'fight_sky2', 'fight_sky3', 'fight_sky4', 'fight_sky5'], 8), { gain: 1.0, sea: '#2d649e', sky: '#5a86c8' }),
    seaSky(scene, await ring('isle_dusk', ['heart_dusk'], 8), { gain: 1.0, sea: '#3a3a5a', sky: '#e08a68' }),
    seaSky(scene, await ring('isle_night', ['rule_n0', 'rule_n1', 'rule_n2', 'rule_s0'], 10), { gain: 0.9, twinkle: 0.5, sea: '#05080f', sky: '#0c1426' })];
  if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
  R.hf = heightFog(scene, HF.warm);
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDepth = - mvPosition.z;
    vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
  #endif`;
  R.pl = installPonlai(ctx, { ...PL.warm, highlight: 4, localTone: { hinge: 0.18, high: 0.22, low: 0.14, width: 90 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.99, 0.97], shadows: { tint: [-0.004, 0.0, 0.012], sat: 1.04 }, mids: { tint: [0.006, 0.002, -0.004], sat: 1.05 }, highs: { tint: [0.01, 0.004, -0.008], sat: 1.0 }, contrast: 0.08 } });
  R.hf.hookAll?.();
  // camera clearance: pull a static camera in toward its subject until nothing sits between them (palms, houses, the hill)
  const rc = new THREE.Raycaster(), skip = (o) => { for (let q = o; q; q = q.parent) if (q.userData && /^(lead|villager|cast)/.test(q.userData.bakeTag || '')) return true; return false; };
  R.clearCam = (cam, tgt, quiet) => { scene.updateMatrixWorld(true); const d = cam.clone().sub(tgt), L = d.length(); d.normalize(); rc.set(tgt, d); rc.far = L;
    const h = rc.intersectObjects(scene.children, true).find((x) => x.object.isMesh && x.object.visible && !(x.object.material && x.object.material.transparent) && !skip(x.object) && x.distance > 1.2);
    if (h && !quiet) console.warn('CLEAR moved ' + (L - h.distance + 0.8).toFixed(1));
    return h ? tgt.clone().addScaledVector(d, h.distance - 0.8) : cam; };
}
export function applySet(ctx, R, set, t) {
  const e = ENVS[set] || WARM; applyEnv(ctx, e);
  const s = R.sea; s.u.uT.value = t; s.u.uTop.value.copy(e.top); s.u.uHor.value.copy(e.horizon); s.u.uFogC.value.copy(e.haze); s.u.uSun.value.copy(e.sunDir).normalize(); s.u.uSunC.value.copy(e.sunColor);
  s.u.uDim.value = set === 'night' ? 0.25 : set === 'lamp' ? 0.45 : set === 'sepia' ? 0.8 : 1;
  R.sky.forEach((k, i) => { k.visible = (set === 'warm' && i === 0) || ((set === 'dusk' || set === 'lamp') && i === 1) || (set === 'night' && i === 2); });
  { const h = HF[set] || HF.warm, u = R.hf.U; u.hfColour.value.set(h.colour); u.hfDensity.value = h.density; u.hfTop.value = h.top; u.hfFalloff.value = h.falloff; }
  if (R.pl) R.pl.set(PL[set] || PL.warm);
  R.sunDisc.visible = set === 'dusk';
  palmTime(t);
}
