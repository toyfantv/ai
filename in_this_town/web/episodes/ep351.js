// TWIST-001 long cut, "Everyone Forgot the Color Blue" at one minute (episode 351; the 17 s short is episode 301, whose set,
// door, coat and colour pass this reuses). Script: video-farm stories/scripts/TWIST-001_everyone_forgot_blue_60s.md.
// A whitewashed island village that has forgotten blue. The boats, the domes, the window flowers are grey; the paint shop sells
// forty greys; nobody misses it. Charlotte does: her grandma said her flower was the colour of the sea. The fisherman says the
// sea is grey, kid, always has been. She knocks on the one blue door, and something knocks back. Her fingertips come away blue,
// she opens it, the colour runs out over the village, the sea and the sky; the door is left grey. "Huh. Blue." She hangs the
// flower on the door's ring. The next morning, everyone forgets red.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov;...  ?dbgchar=az,dy,dist[,who]  ?cf=0  ?R=<front radius>  ?open=<door angle>
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3 } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, mixP } from '../engine/stage.js';
import { dust, clouds, shaft } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { installColorFront } from '../engine/colorfront.js';
import { KIT_IDS, M, DOOR_C, SEA_Y, village, eggs, forgetMeNot, wearCoat, petals, petalBurst, seaPlane, put, paintStall } from '../engine/bluetown.js';

const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
let ctx, L, EV, CAPS;
const FM_AV = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('fm')) || 'farm_ep29_old';
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const SC = 0.93, D = DOOR_C;
const YAW_DOOR = Math.atan2(-0.6, -0.8);
// the fisherman's stand on the lane (metres -> units): his crates, where he stands, where Charlotte stops to ask him
const FISH = v3(M(-5.6), 0, M(1.05)), FCRATE = v3(M(-6.45), 0, M(1.0)), ASK = v3(M(-7.55), 0, M(1.75));
const ARCH = v3(M(-13.27), 0, M(-1.3));
const STALL = v3(M(16), 0, M(0.55));
const GERA = v3(M(-1.62), M(0.35), M(0.28));            // the red geraniums beside the door (the kit's), where red goes first

const SUN = v3(-0.36, 0.7, 0.62);
const GREY = { ...DAY, ...P({ top: '#3d83da', horizon: '#cfe3f3', haze: '#d3e2ee', sunColor: '#fff4e2', hemiSky: '#cfe0f2', hemiGround: '#e2d8c6' }),
  sunDir: SUN, sunI: 2.75, sunDisc: 0.6, sunSize: 1, hemiI: 0.95, amb: 0.2, envI: 0.42, exposure: 0.9, bloom: 0.05, vig: 0, saturation: 1.14, contrast: 0.97, clarity: 0.26,
  bounce: 0.5, fogNear: 420, fogFar: 6200, stars: 0, moon: 0, win: 0, lamp: 0 };
const BLUE = { ...GREY, ...P({ top: '#1463e8', horizon: '#b4dcff', haze: '#c4e3fb', sunColor: '#fff6e6', hemiSky: '#bcdcff', hemiGround: '#e6dcc8' }),
  sunI: 3.0, envI: 0.46, saturation: 1.24, contrast: 1.0, fogNear: 900, fogFar: 9500, bloom: 0.07 };
// the next morning: a low warm sun from the east, long shadows across the lane
const MORN = { ...BLUE, ...P({ top: '#2f7ce6', horizon: '#ffe1c0', haze: '#f2dcc8', sunColor: '#ffd9a8', hemiSky: '#cfe2ff', hemiGround: '#e8d6bd' }),
  sunDir: v3(0.78, 0.36, 0.5), sunI: 2.6, envI: 0.4, exposure: 0.92, saturation: 1.2 };

// ---- helpers ----
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpYaw = (a, b, k) => a + wrap(b - a) * k;
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * SC, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), a = wrap(yawTo(n, p) - c.root.rotation.y); c.neck.rotation.y = clamp(a, -1.25, 1.25) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.6, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.45) * k; }
const grip = (c, side, back = 0.3, fwd = 0.1) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -(c.J.fa - back), fwd)); };
const armReach = (c) => (c.J.ua + c.J.fa) * SC;
function reachRoot(c, side, target, yaw, r0, slack = 0.05) {
  const p = r0.clone();
  for (let i = 0; i < 3; i++) { place(c, p, yaw); c.root.updateMatrixWorld(true); const sh = c.arms[side].getWorldPosition(v3()), d = target.clone().sub(sh), h = Math.hypot(d.x, d.z);
    const need = Math.sqrt(Math.max(0.01, (armReach(c) - slack) ** 2 - d.y * d.y)); p.x += d.x / h * (h - need); p.z += d.z / h * (h - need); }
  return p;
}
// a caption chunk's start time, by its text (for cuts on a word)
const capT = (txt, after = 0) => { const c = CAPS.find((k) => k.text === txt && k.start >= after); return c ? c.start : after; };
// walking along a path of points at a speed (units a second), from t0; returns { p, yaw, moving, phase }
function walkPath(pts, t0, speed, t) {
  let d = Math.max(0, (t - t0) * speed), i = 0;
  for (; i < pts.length - 1; i++) { const s = pts[i].distanceTo(pts[i + 1]); if (d <= s) break; d -= s; }
  if (i >= pts.length - 1) { const a = pts[pts.length - 2], b = pts[pts.length - 1]; return { p: b.clone(), yaw: yawTo(a, b), moving: false }; }
  const a = pts[i], b = pts[i + 1], u = d / a.distanceTo(b); return { p: lp3(a, b, u), yaw: yawTo(a, b), moving: true };
}
const ENTER = () => [ARCH.clone(), v3(M(-13.0), 0, M(2.0)), v3(M(-9.2), 0, M(2.6))];
const enterWalk = (t) => walkPath(ENTER(), EV.enter - 0.2, 3.1, t);
const pathLen = (pts) => pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0);

function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const sea = e(0) + 0.32, boats = capT('THE BOATS.') - 0.05, domes = capT('THE DOMES.') - 0.05, flowers = capT('THE FLOWERS') - 0.05;
  const paint = s(3) - 0.1, lane = s(4) - 0.12, enter = s(5) - 0.3, flower = e(5) + 0.15, askfish = s(7) - 0.25, fish = s(8) - 0.15;
  const walk = e(8) + 0.2, knock = e(9) - 0.05, k1 = knock + 0.35, k2 = k1 + 0.32, a1 = k2 + 0.95, a2 = a1 + 0.3, a3 = a2 + 0.3;
  const cutTouch = s(11) + 0.07, touch = cutTouch + 0.32, fingers = Math.min(s(11) + 1.62, s(12) - 0.3);
  const handle = s(13) - 0.97, press = handle + 0.3, crack = handle + 0.5, ask = s(13) - 0.06;
  const burst = e(13) + 0.38, release = burst + 0.5, ocean = s(14) + 0.84, sky = ocean + 2.7, domes2 = sky + 2.1, flowers2 = domes2 + 1.0;
  const fishsea = s(15) - 0.5, after = e(15) + 0.35, hang = e(16) + 0.1, red = s(17) - 0.35, forget = capT('EVERYONE FORGOT RED.', s(17)) + 0.1;
  return { sea, boats, domes, flowers, paint, lane, enter, flower, askfish, fish, walk, knock, k1, k2, a1, a2, a3, cutTouch, touch, fingers, handle, press, crack, ask,
    burst, release, ocean, sky, domes2, flowers2, fishsea, after, hang, red, forget, end: ctx.dur };
}
function frontR(t, shot) {
  const E = EV;
  if (t < E.release) return 0;
  if (shot === 'ocean') return 12 * Math.exp(3.75 * (t - E.ocean));
  if (t >= E.sky) return 60000;
  return 5.5 * (Math.exp(2.25 * (t - E.release)) - 1);
}
const doorOpen = (t) => { const E = EV; const jolt = [E.a1, E.a2, E.a3].reduce((s, a) => s - 0.012 * Math.exp(-(((t - a) / 0.05) ** 2)), 0);
  return jolt + 0.46 * easeOut(clamp((t - E.crack) / 0.5)) + 0.52 * easeInOut(clamp((t - E.ask) / 0.75)) + 0.34 * easeInOut(clamp((t - (E.release + 0.25)) / 0.6)) - 1.32 * smooth(E.ocean + 0.3, E.ocean + 1.5, t); };
const doorGlow = (t) => { const E = EV; const a = smooth(E.crack, E.crack + 0.45, t) * (0.9 + 0.1 * Math.sin(t * 9)); const b = 2.2 * smooth(E.release - 0.3, E.release + 0.05, t); return (a + b) * (1 - smooth(E.release + 0.6, E.release + 1.8, t)); };

// ---- the cast ----
function people() {
  const c = makeCharacter({ avatar: 'farm_tw_charlotte', alti: true, skin: '#f2c79a', caustic: false, scale: SC });
  ctx.scene.add(c.root); jointify(c); rs(c); wearCoat(c); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.ch = c;
  const f = makeCharacter({ avatar: FM_AV, alti: true, skin: '#d8a47a', caustic: false, scale: 1.0 });
  ctx.scene.add(f.root); jointify(f); rs(f); f.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.fm = f;
  W.flower = forgetMeNot({ size: 1 }); ctx.scene.add(W.flower);
  W.TP = v3(D.x + 0.75, D.y + 0.5, D.z + 0.215);
  W.KP = v3(D.x + 0.55, D.y + 0.95, D.z + 0.215);                 // where she knocks: the boards above the lock rail
  W.rootT = reachRoot(c, 0, W.TP, YAW_DOOR, v3(-1.9, 0, 1.75), 0.04);
  W.rootK = reachRoot(c, 0, W.KP, YAW_DOOR, v3(-1.9, 0, 1.75), 0.1);
  W.rootH = reachRoot(c, 0, W.door.handleTip(-0.12), YAW_DOOR, v3(-1.9, 0, 1.75), 0.18);
  W.rootP = v3(D.x + 0.9, 0, D.z + 2.3);
  W.askCam = v3(D.x + 0.9, D.y + 0.85, D.z - 2.5);
  W.back = W.rootT.clone().add(v3(0.75, 0, 1.0));                  // a step back from the door
  // her walk to the door: round the front of his crates, then up to the knocking spot
  W.toDoor = [ASK.clone(), v3(M(-6.4), 0, M(2.55)), v3(M(-3.2), 0, M(2.4)), W.rootK.clone()];
  W.knocker = () => { W.door.leaf.updateMatrixWorld(true); return W.door.leaf.localToWorld(v3(W.door.W / 2, M(0.05) + W.door.H * 0.69 - 0.12, 0.3)); };
  W.yawA = -Math.PI / 2 - 0.55;                                    // after: east of the door, turned to its ring
  W.rootA = reachRoot(c, 1, W.knocker(), W.yawA, v3(D.x + 4, 0, D.z + 2.5), 0.15);
}
const flowerIn = (c, tilt = 0) => { const g = grip(c, 1, 0.28, 0.16); W.flower.position.copy(g); W.flower.rotation.set(0.12 + tilt, c.root.rotation.y, -0.08); W.flower.visible = true; };
const low = (c) => { c.arms[1].rotation.set(-0.08, 0, 0.22); c.elbow[1].rotation.set(-0.95, 0, 0); };
function carry(c, k = 0.5, out = 0.1) { c.arms[1].rotation.set(-0.25 - 0.45 * k, 0, out + 0.08 * k); c.elbow[1].rotation.set(-1.2 - 0.55 * k, 0, 0); }

// the fisherman at his crates: sorting the catch, or turned to someone
function fisher(t, shot) {
  const E = EV, f = W.fm;
  if (!['lane', 'askfish', 'fish', 'walk', 'fishsea'].includes(shot)) { f.root.visible = false; return; }
  const toHer = yawTo(FISH, ASK);
  if (shot === 'fishsea') {                                        // the colour is back: he looks out over the wall at the sea
    const u = smooth(E.fishsea - 0.1, E.fishsea + 0.5, t);
    place(f, FISH, lerpYaw(-Math.PI / 2, 0.35, u)); pose(f, 'idle', t);
    f.arms[0].rotation.set(-0.7 * (1 - u), 0, -0.1); f.arms[1].rotation.set(-0.7 * (1 - u), 0, 0.1);
    f.neck.rotation.x = -0.08; f.neck.rotation.y = 0.15;
    face(f, 'happy', t, 0.5, { viseme: talk(15, t) }); return;
  }
  const turned = shot === 'askfish' || shot === 'fish' ? smooth(E.askfish + 0.2, E.askfish + 0.9, t) * (1 - smooth(E.walk + 0.6, E.walk + 1.4, t)) : 0;
  place(f, FISH, lerpYaw(-Math.PI / 2 - 0.25, toHer, turned)); pose(f, 'idle', t);
  // working: both hands down in the crate, a slow sort
  const w = 1 - turned, sw = Math.sin(t * 2.3);
  f.arms[0].rotation.set(-0.95 * w - 0.05, 0, -0.08 + 0.1 * sw * w); f.arms[1].rotation.set(-0.95 * w - 0.05 + 0.12 * sw * w, 0, 0.08);
  f.elbow?.[0]?.rotation.set(-0.5 * w, 0, 0); f.elbow?.[1]?.rotation.set(-0.5 * w, 0, 0);
  f.torso.rotation.x = 0.18 * w; f.neck.rotation.x = 0.35 * w;
  if (turned > 0.5 && (shot === 'askfish' || shot === 'fish')) lookAtP(f, H(W.ch), 0.8 * turned);
  face(f, 'neutral', t, 0.5, { viseme: talk(8, t) });
}

function stage(t, shot) {
  const E = EV, c = W.ch, door = W.door;
  door.open(Q.get('open') ? +Q.get('open') : doorOpen(t)); door.lever(smooth(E.press, E.press + 0.16, t) * (1 - smooth(E.crack + 0.5, E.crack + 0.9, t))); door.glow(doorGlow(t));
  // after the release the door's own paint is grey (the pass no longer keeps it), so a flower on it keeps its blue
  const weathered = t >= E.after; W.doorMats.forEach(([m, c0]) => m.color.copy(weathered ? W.doorGrey : c0));
  W.tip = null;
  fisher(t, shot);
  if (['door', 'sea', 'boats', 'domes', 'flowers', 'paint', 'lane', 'sky', 'domes2', 'flowers2', 'fishsea'].includes(shot)) {
    c.root.visible = false; W.flower.visible = false; return;
  }
  if (shot === 'red') {                                    // the next morning: she is not here; her flower hangs on the grey door
    c.root.visible = false; W.flower.visible = true; W.flower.position.copy(W.knocker()); W.flower.rotation.set(0.25, 0, 0.35); return;
  }
  if (shot === 'enter' || shot === 'flower') {           // out of the arch and along the lane, her grey flower held up
    const r = enterWalk(t);
    place(c, r.p, r.yaw); pose(c, r.moving ? 'walk' : 'idle', t * 0.8);
    if (r.moving) { c.legs.forEach((l) => { l.rotation.x *= 0.85; }); c.arms[0].rotation.x *= 0.5; }
    const up = shot === 'flower' ? smooth(E.flower, E.flower + 0.6, t) : 0;
    carry(c, 0.3 + 0.6 * up, 0.12 + 0.12 * up); flowerIn(c, 0.15 * up);
    if (up > 0) lookAtP(c, W.flower.position.clone().add(v3(0, 0.6, 0)), 0.75 * up); else c.neck.rotation.y = -0.15;
    face(c, shot === 'flower' ? 'neutral' : 'neutral', t, 0.2, { viseme: talk(6, t) }); return;
  }
  if (shot === 'askfish' || shot === 'fish') {            // stopped across his crates, asking
    place(c, ASK, yawTo(ASK, FISH) - 0.15); pose(c, 'idle', t); carry(c, 0.35, 0.12);
    lookAtP(c, H(W.fm), 0.85);
    face(c, 'neutral', t, 0.2, { viseme: talk(7, t) }); flowerIn(c); return;
  }
  if (shot === 'walk') {                                   // past his crates to the blue door
    const r = walkPath(W.toDoor, E.walk + 0.15, pathLen(W.toDoor) / Math.max(1.5, E.knock - E.walk - 0.35), t);
    place(c, r.p, r.moving ? r.yaw : YAW_DOOR); pose(c, r.moving ? 'walk' : 'idle', t * 0.86);
    if (r.moving) { c.legs.forEach((l) => { l.rotation.x *= 0.85; }); c.arms[0].rotation.x *= 0.6; }
    carry(c, 0.3); lookAtP(c, v3(D.x, D.y + 1.0, D.z), 0.6);
    face(c, 'neutral', t, 0.2); flowerIn(c); return;
  }
  if (shot === 'knock' || shot === 'hello') {                                  // two knocks; a beat; three knocks answer from inside; she steps back
    const back = smooth(E.a1 + 0.05, E.a2 + 0.25, t), p = lp3(W.rootK, W.back, back);
    place(c, p, YAW_DOOR); pose(c, 'idle', t); low(c);
    const raise = smooth(E.knock, E.k1 - 0.08, t) * (1 - smooth(E.k2 + 0.25, E.k2 + 0.7, t));
    const d = Math.min(Math.abs(t - E.k1), Math.abs(t - E.k2)), tap = smooth(0.0, 0.14, d);
    c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3());
    const off = v3(0.15, 0.1, 0.55).multiplyScalar(0.3 + 0.7 * tap), aim = W.KP.clone().add(off);
    aimArm(c, 0, lp3(v3(sh.x - 0.25, sh.y - 1.5, sh.z - 0.55), aim, raise), 1);
    c.elbow[0].rotation.set(-0.35 * raise, 0, 0);
    c.torso.rotation.x = -0.1 * back;
    const hello = smooth(L(10).start - 0.3, L(10).start + 0.2, t);
    lookAtP(c, v3(D.x, D.y + 0.8, D.z), 0.85); c.neck.rotation.x -= 0.05 * hello;
    face(c, t > E.a1 + 0.05 ? 'shocked' : 'neutral', t, 0.2, { noBlink: t > E.a1, viseme: talk(10, t) }); flowerIn(c); return;
  }
  if (shot === 'touch') {
    const st = smooth(E.cutTouch - 0.2, E.cutTouch + 0.22, t), p = lp3(W.back, W.rootT, st);
    place(c, p, YAW_DOOR); pose(c, 'idle', t); low(c);
    if (st < 1) { const sw = Math.sin(st * Math.PI) * 0.35; c.legs[0].rotation.x = -sw; c.legs[1].rotation.x = sw * 0.6; }
    const r = easeOut(clamp((t - (E.cutTouch - 0.1)) / (E.touch - E.cutTouch + 0.1)));
    c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3());
    aimArm(c, 0, lp3(v3(sh.x - 0.25, sh.y - 1.5, sh.z - 0.55), W.TP, r), 1);
    lookAtP(c, W.TP, 0.85); c.neck.rotation.y = 0.5; c.neck.rotation.x = 0.12; face(c, t > E.touch + 0.25 ? 'shocked' : 'neutral', t, 0.2, { noBlink: true }); flowerIn(c);
    W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'fingers') {                               // she looks at her blue fingertips: "It's warm."
    const u = smooth(E.fingers - 0.05, E.fingers + 0.35, t);
    place(c, W.rootT.clone().add(v3(0.25, 0, 0.75)), -0.78); pose(c, 'idle', t); carry(c, 0.05, 0.28);
    c.arms[0].rotation.set(-0.85 - 0.03 * Math.sin(t * 2.2), 0, 0.6); c.elbow[0].rotation.set(-1.7 + 0.3 * (1 - u), 0, 0);
    const hp = grip(c, 0, 0.1, 0.05); lookAtP(c, hp.clone().add(v3(0, 0.3, 0)), 0.4);
    face(c, t > L(12).start - 0.1 ? 'happy' : 'shocked', t, 0.6, { noBlink: t < L(12).start, viseme: talk(12, t) }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'handle') {
    place(c, W.rootH, YAW_DOOR); pose(c, 'idle', t); low(c);
    const r = easeOut(clamp((t - (E.handle - 0.25)) / 0.45));
    c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3()), d = door.handleTip(-0.12).sub(sh), far = armReach(c) - 0.12; if (d.length() > far) d.setLength(far);
    aimArm(c, 0, lp3(v3(sh.x - 0.2, sh.y - 1.5, sh.z - 0.5), sh.clone().add(d), r), 1);
    const back = smooth(E.crack + 0.12, E.crack + 0.5, t); c.torso.rotation.x = -0.07 * back;
    lookAtP(c, door.gap(D.y + 1.2), 0.85); c.neck.rotation.y = 0.45; c.neck.rotation.x = 0.05;
    face(c, t > E.crack + 0.1 ? 'shocked' : 'neutral', t, 0.35, { noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'ask') {
    const lean = smooth(E.ask, E.ask + 0.7, t), cam = W.askCam.clone().add(v3(0, 0.6, 0));
    place(c, W.rootP, yawTo(W.rootP, cam)); pose(c, 'idle', t); carry(c, 0.45, 0.3);
    c.torso.rotation.x = 0.1 * lean; c.root.position.z -= 0.2 * lean;
    c.arms[0].rotation.set(-0.5, 0, -0.25); c.elbow[0].rotation.set(-0.9, 0, 0);
    lookAtP(c, cam, 0.9);
    face(c, 'happy', t, 0.35, { viseme: talk(13, t), noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'burst') {
    const u = smooth(E.release - 0.32, E.release + 0.5, t), p = lp3(W.rootP, v3(D.x + 3.6, 0, D.z + 5.2), u);
    place(c, p, lerpYaw(Math.PI - 0.2, Math.PI + 0.5, u)); pose(c, 'idle', t); carry(c, 0.4);
    if (u > 0 && u < 1) { const st = Math.sin(u * Math.PI * 2) * 0.4; c.legs[0].rotation.x = st; c.legs[1].rotation.x = -st; }
    const shield = smooth(E.release - 0.3, E.release, t) * (1 - smooth(E.release + 0.75, E.release + 1.3, t));
    c.arms[0].rotation.set(-1.25 * shield - 0.1, 0, 0.5 * shield + 0.06); c.elbow[0].rotation.set(-1.3 * shield, 0, 0);
    const up = smooth(E.release + 0.7, E.release + 1.4, t); c.neck.rotation.x = -0.5 * up; c.neck.rotation.y = -0.3 * up;
    face(c, t > E.release + 1.0 ? 'happy' : 'gasp', t, 0.4, { noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'ocean') {
    place(c, v3(M(1.1), 0, M(7.4)), 0.25); pose(c, 'idle', t); carry(c, 0.7);
    c.arms[0].rotation.set(-0.05, 0, 0.12); c.neck.rotation.x = -0.12;
    face(c, 'happy', t, 0.4); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  // 'after': beside the grey door, the forget-me-not blue in her hand: "Thanks, Grandma." Then she hangs it on the ring.
  { const turn = smooth(E.hang - 0.45, E.hang + 0.05, t), p0 = v3(D.x + M(1.05), 0, D.z + M(1.25));
    place(c, lp3(p0, W.rootA, turn), lerpYaw(yawTo(p0, v3(M(-2.8), 0, M(3.8))) + 0.35, W.yawA, turn)); pose(c, 'idle', t);
    if (turn > 0 && turn < 1) { const st = Math.sin(turn * Math.PI) * 0.3; c.legs[0].rotation.x = st; c.legs[1].rotation.x = -st; }
    const reach = smooth(E.hang, E.hang + 0.55, t), letGo = t > E.hang + 0.62;
    if (reach <= 0) { carry(c, 0.85, 0.2); flowerIn(c, -0.1); }
    else {
      c.arms[0].rotation.set(-0.05, 0, 0.1); c.arms[1].rotation.set(-0.1, 0, 0.15);
      c.root.updateMatrixWorld(true); const sh = c.arms[1].getWorldPosition(v3()), kn = W.knocker();
      const rest = sh.clone().add(v3(0.3, -1.2, -0.4)), back = smooth(E.hang + 0.75, E.hang + 1.3, t);
      aimArm(c, 1, lp3(lp3(rest, kn, reach), rest, back), 1); c.elbow[1].rotation.set(-0.25 * (1 - back), 0, 0);
      if (letGo) { W.flower.position.copy(kn); W.flower.rotation.set(0.25, 0, 0.35); W.flower.visible = true; } else flowerIn(c, -0.1);
    }
    lookAtP(c, turn > 0.5 ? W.knocker() : v3(D.x, D.y + 1.3, D.z), turn > 0.5 ? 0.8 : 0.55);
    face(c, 'happy', t, 0.4, { viseme: talk(16, t) }); }
}

// ---- shots ----
function shots() {
  const E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('door', 0, (u) => ({ pos: lp3(v3(D.x, 4.5, 22.5), v3(D.x, 4.6, 19.2), easeInOut(u)), look: v3(D.x, 6.5, 0), fov: 46 }));
  // from above the square: the grey dome, the grey sea (the old opening's sea shot, without her)
  add('sea', E.sea, (u) => ({ pos: lp3(v3(M(-6.2), M(2.65), M(2.9)), v3(M(-5.9), M(2.6), M(3.05)), u), look: v3(M(3.5), M(0.85), M(7.6)), fov: 46 }));
  // the montage: a grey boat far below, the chapel dome over the wall, the blossom under the hero house's window
  const boats = (u) => ({ pos: lp3(v3(M(10.2), M(1.6), M(7.6)), v3(M(10.4), M(1.55), M(7.8)), u), look: lp3(v3(M(14), M(SEA_Y + 1), M(96)), v3(M(14.3), M(SEA_Y + 1), M(96)), u), fov: 15 });
  const domes = (u) => ({ pos: lp3(v3(8, 15, 6), v3(9.2, 15.4, 6.6), u), look: v3(25.5, 1.5, 23), fov: 58 });
  const flowers = (u) => ({ pos: lp3(v3(M(1.75), M(1.3), M(3.3)), v3(M(1.65), M(1.28), M(3.0)), easeOut(u)), look: v3(M(1.1), M(0.85), M(0.2)), fov: 50 });
  add('boats', E.boats, boats); add('domes', E.domes, domes); add('flowers', E.flowers, flowers);
  // the paint shop: forty tins, forty greys
  add('paint', E.paint, (u) => ({ pos: lp3(v3(STALL.x - M(1.0), M(1.55), STALL.z + M(4.6)), v3(STALL.x - M(0.7), M(1.5), STALL.z + M(4.0)), easeOut(u)), look: v3(STALL.x + M(0.1), M(1.25), STALL.z - M(0.2)), fov: 52 }));
  // down the lane: the fisherman at his crates, washing overhead, the one blue door nearest us
  add('lane', E.lane, (u) => ({ pos: lp3(v3(M(2.2), M(2.1), M(3.7)), v3(M(1.6), M(2.0), M(3.5)), u), look: v3(M(-6.5), M(1.0), M(0.9)), fov: 52 }));
  // she comes out of the arch
  add('enter', E.enter, (u) => ({ pos: lp3(v3(M(-10.6), M(1.45), M(4.3)), v3(M(-10.9), M(1.45), M(4.1)), u), look: v3(M(-12.6), M(1.05), M(0.6)), fov: 54 }));
  // walking with her, the flower held up: a medium from ahead of her
  add('flower', E.flower, (u, t) => { const h = enterWalk(t ?? E.flower).p.add(v3(0, 5.6, 0)); return { pos: h.clone().add(v3(M(1.55), M(-0.1), M(2.3))), look: h.clone().add(v3(M(0.15), M(-0.5), M(0.1))), fov: 54 }; });
  // across the crates: the two of them, from the sea side
  add('askfish', E.askfish, (u) => ({ pos: lp3(v3(M(-4.3), M(1.6), M(4.0)), v3(M(-4.45), M(1.58), M(3.8)), u), look: v3(ASK.x, M(1.15), ASK.z), fov: 48 }));
  add('fish', E.fish, (u) => ({ pos: lp3(v3(M(-8.0), M(1.62), M(3.6)), v3(M(-7.9), M(1.6), M(3.45)), u), look: v3(FISH.x, M(1.35), FISH.z), fov: 46 }));
  // past the crates to the door
  add('walk', E.walk, (u) => ({ pos: lp3(v3(M(1.8), M(1.6), M(6.6)), v3(M(1.6), M(1.6), M(6.2)), u), look: v3(M(-3.4), M(1.1), M(0.9)), fov: 54 }));
  // the knock: her and the door from the square side
  add('knock', E.knock, (u) => ({ pos: lp3(v3(-13, 5.6, 7.5), v3(-12.4, 5.5, 7.0), u), look: v3(-1.6, 4.2, 0), fov: 46 }));
  // the answer: her profile along the house front as the knocks come back
  add('hello', E.a1 - 0.12, (u) => ({ pos: lp3(v3(-12.6, 5.1, 2.3), v3(-12.2, 5.05, 2.25), u), look: v3(-1.6, 4.35, 0.9), fov: 52 }));
  add('touch', E.cutTouch, (u) => ({ pos: lp3(v3(-10.3, 5.0, 1.95), v3(-9.8, 4.95, 2.0), easeOut(u)), look: v3(-1.5, 4.25, 0.95), fov: 46 }));
  add('fingers', E.fingers, (u) => { const r = W.rootT; return { pos: lp3(v3(r.x - 3.5, 5.0, r.z + 5.7), v3(r.x - 3.3, 5.0, r.z + 5.4), u), look: v3(r.x - 0.5, 4.0, r.z + 0.75), fov: 44 }; });
  add('handle', E.handle, (u) => ({ pos: lp3(v3(-9.6, 4.3, 1.75), v3(-9.2, 4.2, 1.8), easeOut(u)), look: v3(-1.5, 4.0, 0.85), fov: 42 }));
  add('ask', E.ask, (u) => ({ pos: W.askCam, look: lp3(v3(D.x + 0.9, D.y + 0.32, D.z + 2), v3(D.x + 0.95, D.y + 0.4, D.z + 2), u), fov: 50 }));
  add('burst', E.burst, (u) => ({ pos: lp3(v3(D.x + 0.8, 4.0, 23), v3(D.x + 0.8, 5.0, 27.6), easeInOut(u)), look: lp3(v3(D.x + 0.2, 8.2, 0), v3(D.x + 0.2, 16.5, -8), easeInOut(u)), fov: 62 }));
  add('ocean', E.ocean, (u) => ({ pos: lp3(v3(M(-2.0), M(8.5), M(-5.0)), v3(M(-2.0), M(9.1), M(-5.6)), easeOut(u)), look: lp3(v3(M(13.7), M(1.9), M(25.2)), v3(M(20), M(3.4), M(41)), easeOut(u)), fov: 60 }));
  // the colour back: up past the bell tower into a blue sky, petals on the wind
  add('sky', E.sky, (u) => ({ pos: lp3(v3(M(-0.6), M(1.3), M(7.0)), v3(M(-0.4), M(1.6), M(6.4)), easeInOut(u)), look: lp3(v3(M(0), M(4.5), M(-6)), v3(M(0.3), M(10.5), M(-9)), easeInOut(u)), fov: 62 }));
  add('domes2', E.domes2, domes); add('flowers2', E.flowers2, flowers);
  add('fishsea', E.fishsea, (u) => ({ pos: lp3(v3(M(-4.3), M(1.55), M(4.6)), v3(M(-4.45), M(1.55), M(4.3)), u), look: v3(FISH.x - M(0.05), M(1.4), FISH.z), fov: 46 }));
  add('after', E.after, (u) => ({ pos: lp3(v3(M(-2.9), M(1.5), M(3.9)), v3(M(-2.7), M(1.5), M(3.65)), u), look: v3(M(-0.35), M(1.2), M(0.25)), fov: 54 }));
  // the next morning: the grey door, the blue flower on its ring, red geraniums at its foot (then not red)
  add('red', E.red, (u) => ({ pos: lp3(v3(M(-1.85), M(0.95), M(2.9)), v3(M(-1.8), M(0.92), M(2.45)), easeInOut(u)), look: v3(M(-1.4), M(0.62), M(0)), fov: 60 }));
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 0.5; return Sx;
}

function renderAt(t) {
  const E = EV; let sh = shotAt(W.shots, t);
  const kb = smooth(E.release + 0.1, E.release + 1.9, t);
  let env = kb <= 0 ? GREY : kb >= 1 ? BLUE : mixP(GREY, BLUE, kb);
  if (sh.name === 'red') env = MORN;
  applyEnv(ctx, env);
  { const su = W.sea.u; su.uT.value = t; su.uSun.value.copy(env.sunDir); su.uSunC.value.copy(env.sunColor); su.uTop.value.copy(env.top); su.uHor.value.copy(env.horizon); su.uFogC.value.copy(env.haze); su.uFog.value.set(env.fogNear * 3, env.fogFar * 1.1); }
  W.V.update(t); W.clouds.update(t); W.dust.update(t); W.petals.update(t); W.burstP.set(t, E.release);
  stage(t, sh.name);
  ctx.scene.updateMatrixWorld(true);
  { const g = doorGlow(t), gp = W.door.gap(D.y + 0.4), inside = sh.name === 'ask'; W.gapL.position.copy(gp).add(v3(0.5, 0, 1.0)); W.gapL.intensity = (inside ? 30 : 70) * g; W.inL.intensity = (inside ? 62 : 420) * g;
    if (inside) W.inL.position.copy(W.askCam).add(v3(0, 0.5, 0)); else W.inL.position.set(D.x, D.y + 0.4, D.z - 3.4);
    W.ray.material.uniforms.amount.value = 0.1 * Math.min(g, 1.6) * (sh.name === 'burst' ? 1 : 0); }
  { const R = Q.get('R') ? +Q.get('R') : frontR(t, sh.name);
    const spillR = 9 * smooth(E.crack, E.crack + 0.7, t) + 10 * smooth(E.release - 0.3, E.release, t);
    const tipR = W.tip ? 0.66 * SC * smooth(E.touch + 0.05, E.touch + 1.05, t) : 0;
    const fR = sh.name === 'red' ? M(9) * easeInOut(clamp((t - E.forget) / 1.6)) : 0;
    W.cf.set({ centre: D, R, lag: 5 + R * 0.22, band: 1.15, glow: R > 0 ? 1 - smooth(5200, 9000, R) : 0, keep: W.door.keep, keepOn: t >= E.after ? 0 : 1,
      tip: W.tip || undefined, tipR, tipGlow: 1 - smooth(E.touch + 0.9, E.touch + 1.6, t), spill: W.door.gap(D.y), spillR,
      forget: GERA.clone().add(v3(-M(2.5), 0, 0)), forgetR: fR, ceil: sh.name === 'ocean' ? 190 : 64, amount: Q.get('cf') === '0' ? 0 : 1 }); }
  ctx.ponlai.set({ key: 0.3, strength: 0.42, minEx: 0.78, maxEx: 1.22, local: 0.2, time: t });
  { const dq = Q.get('dbgchar'); if (dq) { const o = dq.split(','), c = o[3] === 'f' ? W.fm : W.ch, hp = H(c).add(v3(0, -1.3, 0)), f = c.root.rotation.y + (+o[0]) * Math.PI / 180, dist = +o[2] || 9; sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, +o[1] || 0, Math.cos(f) * dist)), look: hp, fov: 40 }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const q = cq.split(';'), o = q[Math.round(t * 100) % q.length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { ...sh, pos: v3(D.x + 0.7, 4.6, 18.5), look: v3(D.x + 0.7, 5.9, 0), fov: 50 };
  const wide = ['burst', 'ocean', 'sky', 'lane', 'sea', 'domes', 'domes2', 'walk'].includes(sh.name);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: wide ? 110 : 46, shadows: true, black: 0, captionsOff: L(17).end + 0.75,
    flash: 0.5 * smooth(E.release - 0.12, E.release, t) * (1 - smooth(E.release, E.release + 0.28, t)), flashColor: '#bcd8ff' });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep351', { look: 'pro', avatars: ['farm_tw_charlotte', FM_AV] }); L = ctx.L;
  { const r = await fetch('/build/ep351/timeline.json'); CAPS = r.ok ? (await r.json()).captions : []; }
  await loadPF([...KIT_IDS, 'wooden-crate-e46521']);
  await loadAlti(['neutral', 'surprised', 'shocked', 'gasp', 'happy', 'blink']);
  const { scene, camera } = ctx; camera.near = 0.25; camera.far = 12000; camera.updateProjectionMatrix();
  W.V = village(scene); W.door = W.V.door; await eggs(W.V.group);
  // the fisherman's crates; the paint shop on the lane east of the arch
  put(W.V.group, 'fish-crate-3c3f7b', -6.45, 0, 1.0, 0.2, { s: 1.15 }); put(W.V.group, 'wooden-crate-e46521', -6.55, 0, 0.35, -0.3, { s: 1.0 });
  W.stall = paintStall(); W.stall.position.copy(STALL); W.V.group.add(W.stall);
  // the door's paint materials (blue), and the weathered grey it is left with
  W.doorMats = []; W.doorGrey = new THREE.Color('#8e9094');
  W.door.leaf.traverse((m) => { if (m.isMesh && m.material?.color) { const hsl = {}; m.material.color.getHSL(hsl); if (hsl.s > 0.3 && hsl.h > 0.5 && hsl.h < 0.75) W.doorMats.push([m.material, m.material.color.clone()]); } });
  W.sea = seaPlane(scene);
  W.clouds = clouds(scene, { count: 30, spread: 12000, y: 2300, size: 92, seed: 9, drift: 8 }); W.clouds.scale.set(1, 0.46, 1);
  W.dust = dust(scene, { count: 260, color: '#fff6e2', size: 46, height: 14, centre: v3(D.x, 7, 8), pointSize: 0.55, amount: 0.3 });
  W.petals = petals(scene, { count: 80, box: [36, 8, 12.5], centre: v3(D.x, 8.4, 15.6), wind: v3(2.6, 0, 0.35), size: 0.2 });
  W.burstP = petalBurst(scene, { origin: v3(D.x, D.y, D.z + 0.6), count: 150, size: 0.22 });
  W.gapL = new THREE.PointLight('#3f8dff', 0, 46, 1.5); scene.add(W.gapL);
  W.inL = new THREE.SpotLight('#4f97ff', 0, 90, 0.62, 0.55, 1.3); W.inL.position.set(D.x, D.y + 0.4, D.z - 3.4); W.inL.target.position.set(D.x + 0.6, 1.2, D.z + 12);
  W.inL.castShadow = true; W.inL.shadow.mapSize.set(1024, 1024); W.inL.shadow.camera.near = 1; W.inL.shadow.camera.far = 80; W.inL.shadow.bias = -0.002; scene.add(W.inL, W.inL.target);
  W.ray = shaft(scene, { from: v3(D.x + 0.9, D.y + 0.3, D.z - 0.6), to: v3(D.x + 2.2, 0.4, D.z + 14), top: 1.3, bottom: 5.5, color: '#5aa2ff', amount: 0 });
  EV = events();
  people();
  W.shots = shots();
  installPonlai(ctx, { fog: { density: 0.02, falloff: 0.012, base: M(SEA_Y) }, key: 0.3, strength: 0.42, minEx: 0.78, maxEx: 1.22, local: 0.2 });
  W.cf = installColorFront(ctx, { blue: '#2f7cff' });
  window.__ep351 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, EV.knock + 1.0, EV);
}
