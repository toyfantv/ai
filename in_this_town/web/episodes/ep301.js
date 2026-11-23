// TWIST-001 "Everyone Forgot the Color Blue" (script: video-farm stories/scripts/TWIST-001_everyone_forgot_blue.md). Twist mystery, ~17 s, 9:16.
// A whitewashed island village that has forgotten blue: everything is silver grey but one door. Charlotte touches it and her
// fingertips come away blue; she turns the handle, blue light spills out, and the colour leaves the door as a wave that crosses
// the village, the sea and the sky. The door is left grey.
// The set keeps its real colours all along: engine/colorfront.js drains them in a post pass and gives them back behind the front.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov;... (camera n is used at times whose hundredths are n mod the count)  ?dbgchar=az,dy,dist
//        ?cf=0 (the colour pass off)  ?R=<front radius>  ?open=<door angle>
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
import { KIT_IDS, M, DOOR_C, SEA_Y, village, eggs, forgetMeNot, wearCoat, petals, petalBurst, seaPlane } from '../engine/bluetown.js';

const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const SC = 0.93, D = DOOR_C;
const YAW_DOOR = Math.atan2(-0.6, -0.8);      // how she stands at the door: turned north-west, so the camera west of her sees her face

// the light: a clear key from the south-west on the white fronts; hazier while the colour is gone, crisp when it is back
const SUN = v3(-0.36, 0.7, 0.62);
const GREY = { ...DAY, ...P({ top: '#3d83da', horizon: '#cfe3f3', haze: '#d3e2ee', sunColor: '#fff4e2', hemiSky: '#cfe0f2', hemiGround: '#e2d8c6' }),
  sunDir: SUN, sunI: 2.75, sunDisc: 0.6, sunSize: 1, hemiI: 0.95, amb: 0.2, envI: 0.42, exposure: 0.9, bloom: 0.05, vig: 0, saturation: 1.14, contrast: 0.97, clarity: 0.26,
  bounce: 0.5, fogNear: 420, fogFar: 6200, stars: 0, moon: 0, win: 0, lamp: 0 };
const BLUE = { ...GREY, ...P({ top: '#1463e8', horizon: '#b4dcff', haze: '#c4e3fb', sunColor: '#fff6e6', hemiSky: '#bcdcff', hemiGround: '#e6dcc8' }),
  sunI: 3.0, envI: 0.46, saturation: 1.24, contrast: 1.0, fogNear: 900, fogFar: 9500, bloom: 0.07 };

// ---- helpers (Remakes 11-14, LIM-001) ----
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpYaw = (a, b, k) => a + wrap(b - a) * k;
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * SC, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), a = wrap(yawTo(n, p) - c.root.rotation.y); c.neck.rotation.y = clamp(a, -1.25, 1.25) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.6, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.45) * k; }
// the hand: the end of the forearm (the elbow joint's own space, so a bent arm works too); back = how far up from the very tip
const grip = (c, side, back = 0.3, fwd = 0.1) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -(c.J.fa - back), fwd)); };
const armReach = (c) => (c.J.ua + c.J.fa) * SC;
// where to stand, facing `yaw`, so the straight arm's tip lands on a point: the root slides along the line shoulder -> target
function reachRoot(c, side, target, yaw, r0, slack = 0.05) {
  const p = r0.clone();
  for (let i = 0; i < 3; i++) { place(c, p, yaw); c.root.updateMatrixWorld(true); const sh = c.arms[side].getWorldPosition(v3()), d = target.clone().sub(sh), h = Math.hypot(d.x, d.z);
    const need = Math.sqrt(Math.max(0.01, (armReach(c) - slack) ** 2 - d.y * d.y)); p.x += d.x / h * (h - need); p.z += d.z / h * (h - need); }
  return p;
}

function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const sea = e(0) + 0.32, beside = e(1) + 0.12, cutTouch = s(2) + 0.07, touch = cutTouch + 0.32, fingers = s(2) + 1.62;   // the hand stays on the door until the blue has soaked in, whatever the line's length
  const handle = s(3) - 0.97, press = handle + 0.3, crack = handle + 0.5, ask = s(3) - 0.06;
  const burst = e(3) + 0.38, release = burst + 0.5, ocean = s(4) + 0.84, after = ocean + 2.0;
  return { sea, beside, cutTouch, touch, fingers, handle, press, crack, ask, burst, release, ocean, after, end: ctx.dur };
}
// the front's radius: slow off the door, then away; the sea shot picks the wave up again at the square and runs it to the horizon
function frontR(t, shot) {
  const E = EV;
  if (t < E.release) return 0;
  if (shot === 'ocean') return 12 * Math.exp(3.75 * (t - E.ocean));
  if (t >= E.after) return 60000;
  return 5.5 * (Math.exp(2.25 * (t - E.release)) - 1);
}
// the door: it gives a hand's width, swings in as she looks, is thrown wide by the release, and is shut again by the last shot
const doorOpen = (t) => { const E = EV; return 0.46 * easeOut(clamp((t - E.crack) / 0.5)) + 0.52 * easeInOut(clamp((t - E.ask) / 0.75)) + 0.34 * easeInOut(clamp((t - (E.release + 0.25)) / 0.6)) - 1.32 * smooth(E.ocean + 0.3, E.ocean + 1.5, t); };
const doorGlow = (t) => { const E = EV; const a = smooth(E.crack, E.crack + 0.45, t) * (0.9 + 0.1 * Math.sin(t * 9)); const b = 2.2 * smooth(E.release - 0.3, E.release + 0.05, t); return (a + b) * (1 - smooth(E.release + 0.6, E.release + 1.8, t)); };

// ---- Charlotte ----
function people() {
  const c = makeCharacter({ avatar: 'farm_tw_charlotte', alti: true, skin: '#f2c79a', caustic: false, scale: SC });
  ctx.scene.add(c.root); jointify(c); rs(c); c.root.position.set(0, 0, 0); wearCoat(c); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.ch = c;
  W.flower = forgetMeNot({ size: 1 }); ctx.scene.add(W.flower);
  // where she stands for the touch and for the lever (solved from her arm's length), a little right of the door's middle
  W.TP = v3(D.x + 0.75, D.y + 0.5, D.z + 0.215);                 // the touch point on the boards
  W.rootT = reachRoot(c, 0, W.TP, YAW_DOOR, v3(-1.9, 0, 1.75), 0.04);
  W.rootH = reachRoot(c, 0, W.door.handleTip(-0.12), YAW_DOOR, v3(-1.9, 0, 1.75), 0.18);
  W.rootP = v3(D.x + 0.9, 0, D.z + 2.3);                         // in the doorway, peering in
  W.askCam = v3(D.x + 0.9, D.y + 0.85, D.z - 2.5);               // the camera in the room: out of the leaf's reach (3.5 from the hinge)
}
// the flower in her left hand (arms[1]); the arm carries it: upper arm a little forward, the forearm up (k = how high)
const flowerIn = (c, tilt = 0) => { const g = grip(c, 1, 0.28, 0.16); W.flower.position.copy(g); W.flower.rotation.set(0.12 + tilt, c.root.rotation.y, -0.08); W.flower.visible = true; };
const low = (c) => { c.arms[1].rotation.set(-0.08, 0, 0.22); c.elbow[1].rotation.set(-0.95, 0, 0); };   // the flower held low, at her waist
function carry(c, k = 0.5, out = 0.1) { c.arms[1].rotation.set(-0.25 - 0.45 * k, 0, out + 0.08 * k); c.elbow[1].rotation.set(-1.2 - 0.55 * k, 0, 0); }

function stage(t, shot) {
  const E = EV, c = W.ch, door = W.door;
  door.open(Q.get('open') ? +Q.get('open') : doorOpen(t)); door.lever(smooth(E.press, E.press + 0.16, t) * (1 - smooth(E.crack + 0.5, E.crack + 0.9, t))); door.glow(doorGlow(t));
  W.tip = null;
  if (shot === 'door') { c.root.visible = false; W.flower.visible = false; return; }
  if (shot === 'sea') {                                   // up the lane past the grey dome and the grey sea, her grey flower in her hand
    const u = clamp((t - (E.sea - 0.5)) / (E.beside - E.sea + 0.5)), p = lp3(v3(M(2.4), 0, M(7.5)), v3(M(0.9), 0, M(7.25)), smooth(0, 0.8, u));
    const go = 1 - smooth(0.68, 0.82, u); place(c, p, -Math.PI / 2 - 0.15 + 0.5 * (1 - go)); pose(c, go > 0.02 ? 'walk' : 'idle', t * 0.8);
    c.legs.forEach((l) => { l.rotation.x *= go; }); c.arms[0].rotation.x *= 0.6 * go;
    carry(c, 0.3); c.neck.rotation.y = lerp(-0.5, -0.95, smooth(0.3, 0.8, u)); c.neck.rotation.x = 0.03;   // a slow walk along the wall, then she stops, her eyes on the sea
    face(c, 'neutral', t, 0.2); flowerIn(c, 0.05); return;
  }
  if (shot === 'beside') {                                // she stops beside the door and looks at it
    const u = clamp((t - E.beside) / 0.85), end = W.rootT.clone().add(v3(0.75, 0, 1.0)), p = lp3(v3(M(0.9), 0, M(3.3)), end, easeOut(u));
    place(c, p, lerpYaw(-2.75, YAW_DOOR, smooth(0, 0.8, u)));
    if (u < 1) { pose(c, 'walk', t * 0.86); c.legs.forEach((l) => { l.rotation.x *= 1 - u; }); c.arms[0].rotation.x *= 1 - u; } else pose(c, 'idle', t);
    carry(c, 0.5); lookAtP(c, v3(D.x, D.y + 1.0, D.z), 0.9);
    face(c, 'neutral', t, 0.2); flowerIn(c); return;
  }
  if (shot === 'touch') {                                 // a last step, her fingertips on the boards; the blue soaks into them
    const st = smooth(E.cutTouch - 0.2, E.cutTouch + 0.22, t), p = lp3(W.rootT.clone().add(v3(0.75, 0, 1.0)), W.rootT, st);
    place(c, p, YAW_DOOR); pose(c, 'idle', t); low(c);
    if (st < 1) { const sw = Math.sin(st * Math.PI) * 0.35; c.legs[0].rotation.x = -sw; c.legs[1].rotation.x = sw * 0.6; }
    const r = easeOut(clamp((t - (E.cutTouch - 0.1)) / (E.touch - E.cutTouch + 0.1)));
    c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3());
    aimArm(c, 0, lp3(v3(sh.x - 0.25, sh.y - 1.5, sh.z - 0.55), W.TP, r), 1);
    lookAtP(c, W.TP, 0.85); c.neck.rotation.y = 0.5; c.neck.rotation.x = 0.12; face(c, t > E.touch + 0.25 ? 'shocked' : 'neutral', t, 0.2, { noBlink: true }); flowerIn(c);
    W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'fingers') {                               // she turns into the light and looks at her blue fingertips
    const u = smooth(E.fingers - 0.05, E.fingers + 0.35, t);
    place(c, W.rootT.clone().add(v3(0.25, 0, 0.75)), -0.78); pose(c, 'idle', t); carry(c, 0.05, 0.28);
    c.arms[0].rotation.set(-0.85 - 0.03 * Math.sin(t * 2.2), 0, 0.6); c.elbow[0].rotation.set(-1.7 + 0.3 * (1 - u), 0, 0);
    const hp = grip(c, 0, 0.1, 0.05); lookAtP(c, hp.clone().add(v3(0, 0.3, 0)), 0.4);
    face(c, 'shocked', t, 0.6, { noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'handle') {                                // her hand on the lever; it turns, the door gives, and the light comes out over her
    place(c, W.rootH, YAW_DOOR); pose(c, 'idle', t); low(c);
    const r = easeOut(clamp((t - (E.handle - 0.25)) / 0.45));
    c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3()), d = door.handleTip(-0.12).sub(sh), far = armReach(c) - 0.12; if (d.length() > far) d.setLength(far);
    aimArm(c, 0, lp3(v3(sh.x - 0.2, sh.y - 1.5, sh.z - 0.5), sh.clone().add(d), r), 1);
    const back = smooth(E.crack + 0.12, E.crack + 0.5, t); c.torso.rotation.x = -0.07 * back;
    lookAtP(c, door.gap(D.y + 1.2), 0.85); c.neck.rotation.y = 0.45; c.neck.rotation.x = 0.05;
    face(c, t > E.crack + 0.1 ? 'shocked' : 'neutral', t, 0.35, { noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'ask') {                                   // seen from inside the doorway: she leans to the gap as the door swings in
    const lean = smooth(E.ask, E.ask + 0.7, t), cam = W.askCam.clone().add(v3(0, 0.6, 0));
    place(c, W.rootP, yawTo(W.rootP, cam)); pose(c, 'idle', t); carry(c, 0.45, 0.3);
    c.torso.rotation.x = 0.1 * lean; c.root.position.z -= 0.2 * lean;
    c.arms[0].rotation.set(-0.5, 0, -0.25); c.elbow[0].rotation.set(-0.9, 0, 0);
    lookAtP(c, cam, 0.9);
    face(c, 'happy', t, 0.35, { viseme: talk(3, t), noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'burst') {                                 // the release: she steps back beside the door, an arm up against the light, then looks up
    const u = smooth(E.release - 0.32, E.release + 0.5, t), p = lp3(W.rootP, v3(D.x + 3.6, 0, D.z + 5.2), u);
    place(c, p, lerpYaw(Math.PI - 0.2, Math.PI + 0.5, u)); pose(c, 'idle', t); carry(c, 0.4);
    if (u > 0 && u < 1) { const st = Math.sin(u * Math.PI * 2) * 0.4; c.legs[0].rotation.x = st; c.legs[1].rotation.x = -st; }
    const shield = smooth(E.release - 0.3, E.release, t) * (1 - smooth(E.release + 0.75, E.release + 1.3, t));
    c.arms[0].rotation.set(-1.25 * shield - 0.1, 0, 0.5 * shield + 0.06); c.elbow[0].rotation.set(-1.3 * shield, 0, 0);
    const up = smooth(E.release + 0.7, E.release + 1.4, t); c.neck.rotation.x = -0.5 * up; c.neck.rotation.y = -0.3 * up;
    face(c, t > E.release + 1.0 ? 'happy' : 'gasp', t, 0.4, { noBlink: true }); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  if (shot === 'ocean') {                                 // at the wall, turned to the sea as the colour runs out over it
    place(c, v3(M(1.1), 0, M(7.4)), 0.25); pose(c, 'idle', t); carry(c, 0.7);
    c.arms[0].rotation.set(-0.05, 0, 0.12); c.neck.rotation.x = -0.12;
    face(c, 'happy', t, 0.4); flowerIn(c); W.tip = grip(c, 0, 0.02, 0.05); return;
  }
  // 'after': beside the grey door, the forget-me-not blue in her hand
  { const u = smooth(E.after, E.after + 1.1, t);
    place(c, v3(D.x + 3.4, 0, D.z + 3.9), 0.36); pose(c, 'idle', t); carry(c, 0.8 + 0.15 * u, 0.25);
    c.arms[0].rotation.set(-0.04, 0, 0.1);
    const up = smooth(E.after + 1.0, E.after + 1.9, t);
    c.neck.rotation.x = lerp(0.28, -0.38, up); c.neck.rotation.y = lerp(0.4, -0.1, up);
    face(c, 'happy', t, 0.4); flowerIn(c, -0.1); W.tip = grip(c, 0, 0.02, 0.05); }
}

// ---- shots ----
function shots() {
  const E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // frame 0: the door, the only colour in the village; a slow push in across the square
  add('door', 0, (u) => ({ pos: lp3(v3(D.x, 4.5, 22.5), v3(D.x, 4.6, 19.2), easeInOut(u)), look: v3(D.x, 6.5, 0), fov: 46 }));
  // from above the square: the grey dome, the grey sea, Charlotte coming up the lane with her flower
  add('sea', E.sea, (u) => ({ pos: lp3(v3(M(-6.2), M(2.65), M(2.9)), v3(M(-5.9), M(2.6), M(3.05)), u), look: v3(M(3.5), M(0.85), M(7.6)), fov: 46 }));
  add('beside', E.beside, (u) => ({ pos: lp3(v3(M(-3.4), M(1.5), M(3.75)), v3(M(-3.2), M(1.5), M(3.5)), u), look: v3(M(-0.2), M(1.2), M(0.3)), fov: 58 }));
  // along the house front from the foot of the stairs: her profile, her hand in the doorway against the white jamb
  add('touch', E.cutTouch, (u) => ({ pos: lp3(v3(-10.3, 5.0, 1.95), v3(-9.8, 4.95, 2.0), easeOut(u)), look: v3(-1.5, 4.25, 0.95), fov: 46 }));
  add('fingers', E.fingers, (u) => { const r = W.rootT; return { pos: lp3(v3(r.x - 3.5, 5.0, r.z + 5.7), v3(r.x - 3.3, 5.0, r.z + 5.4), u), look: v3(r.x - 0.5, 4.0, r.z + 0.75), fov: 42 }; });
  add('handle', E.handle, (u) => ({ pos: lp3(v3(-9.6, 4.3, 1.75), v3(-9.2, 4.2, 1.8), easeOut(u)), look: v3(-1.5, 4.0, 0.85), fov: 42 }));
  // from inside the doorway: the door swings off the lens and she is there, asking
  add('ask', E.ask, (u) => ({ pos: W.askCam, look: lp3(v3(D.x + 0.9, D.y + 0.32, D.z + 2), v3(D.x + 0.95, D.y + 0.4, D.z + 2), u), fov: 50 }));
  // the release, head on: the ring of colour leaves the door and climbs the village into the sky
  add('burst', E.burst, (u) => ({ pos: lp3(v3(D.x + 0.8, 4.0, 23), v3(D.x + 0.8, 5.0, 27.6), easeInOut(u)), look: lp3(v3(D.x + 0.2, 8.2, 0), v3(D.x + 0.2, 16.5, -8), easeInOut(u)), fov: 62 }));
  // from the roofs: the front runs out over the square, the dome, the sea, to the horizon
  add('ocean', E.ocean, (u) => ({ pos: lp3(v3(M(-2.0), M(8.5), M(-5.0)), v3(M(-2.0), M(9.1), M(-5.6)), easeOut(u)), look: lp3(v3(M(13.7), M(1.9), M(25.2)), v3(M(20), M(3.4), M(41)), easeOut(u)), fov: 60 }));
  add('after', E.after, (u) => ({ pos: lp3(v3(D.x + 1.7, 4.9, 15.5), v3(D.x + 1.5, 5.6, 22.5), easeInOut(u)), look: lp3(v3(D.x + 1.5, 5.2, 0), v3(D.x + 1.0, 9.8, -4), easeInOut(u)), fov: 54 }));
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 0.5; return Sx;
}

function renderAt(t) {
  const E = EV; let sh = shotAt(W.shots, t);
  const kb = smooth(E.release + 0.1, E.release + 1.9, t);
  const env = kb <= 0 ? GREY : kb >= 1 ? BLUE : mixP(GREY, BLUE, kb);
  applyEnv(ctx, env);
  { const su = W.sea.u; su.uT.value = t; su.uSun.value.copy(env.sunDir); su.uSunC.value.copy(env.sunColor); su.uTop.value.copy(env.top); su.uHor.value.copy(env.horizon); su.uFogC.value.copy(env.haze); su.uFog.value.set(env.fogNear * 3, env.fogFar * 1.1); }
  W.V.update(t); W.clouds.update(t); W.dust.update(t); W.petals.update(t); W.burstP.set(t, E.release);
  stage(t, sh.name);
  ctx.scene.updateMatrixWorld(true);
  // the light out of the doorway
  { const g = doorGlow(t), gp = W.door.gap(D.y + 0.4), inside = sh.name === 'ask'; W.gapL.position.copy(gp).add(v3(0.5, 0, 1.0)); W.gapL.intensity = (inside ? 30 : 70) * g; W.inL.intensity = (inside ? 62 : 420) * g;
    if (inside) W.inL.position.copy(W.askCam).add(v3(0, 0.5, 0)); else W.inL.position.set(D.x, D.y + 0.4, D.z - 3.4);
    W.ray.material.uniforms.amount.value = 0.1 * Math.min(g, 1.6) * (sh.name === 'burst' ? 1 : 0); }
  // the colour front
  { const R = Q.get('R') ? +Q.get('R') : frontR(t, sh.name);
    const spillR = 9 * smooth(E.crack, E.crack + 0.7, t) + 10 * smooth(E.release - 0.3, E.release, t);
    const tipR = W.tip ? 0.66 * SC * smooth(E.touch + 0.05, E.touch + 1.05, t) : 0;
    W.cf.set({ centre: D, R, lag: 5 + R * 0.22, band: 1.15, glow: R > 0 ? 1 - smooth(5200, 9000, R) : 0, keep: W.door.keep, keepOn: 1,
      tip: W.tip || undefined, tipR, tipGlow: 1 - smooth(E.touch + 0.9, E.touch + 1.6, t), spill: W.door.gap(D.y), spillR, ceil: sh.name === 'ocean' ? 190 : 64, amount: Q.get('cf') === '0' ? 0 : 1 }); }
  ctx.ponlai.set({ key: 0.3, strength: 0.42, minEx: 0.78, maxEx: 1.22, local: 0.2, time: t });
  { const dq = Q.get('dbgchar'); if (dq) { const o = dq.split(',').map(Number), c = W.ch, hp = H(c).add(v3(0, -1.3, 0)), f = c.root.rotation.y + o[0] * Math.PI / 180, dist = o[2] || 9; sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, o[1] || 0, Math.cos(f) * dist)), look: hp, fov: 40 }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const q = cq.split(';'), o = q[Math.round(t * 100) % q.length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { ...sh, pos: v3(D.x + 0.7, 4.6, 18.5), look: v3(D.x + 0.7, 5.9, 0), fov: 50 };   // the thumbnail: the door head on, Charlotte beside it
  const wide = sh.name === 'burst' || sh.name === 'ocean' || sh.name === 'after';
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: wide ? 110 : 46, shadows: true, black: 0, captionsOff: L(4).end + 0.75,
    flash: 0.5 * smooth(E.release - 0.12, E.release, t) * (1 - smooth(E.release, E.release + 0.28, t)), flashColor: '#bcd8ff' });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep301', { look: 'pro', avatars: ['farm_tw_charlotte'] }); L = ctx.L;
  await loadPF(KIT_IDS);
  await loadAlti(['neutral', 'surprised', 'shocked', 'gasp', 'happy', 'blink']);
  const { scene, camera } = ctx; camera.near = 0.25; camera.far = 12000; camera.updateProjectionMatrix();
  W.V = village(scene); W.door = W.V.door; await eggs(W.V.group);
  W.sea = seaPlane(scene);
  W.clouds = clouds(scene, { count: 30, spread: 12000, y: 2300, size: 92, seed: 9, drift: 8 }); W.clouds.scale.set(1, 0.46, 1);
  W.dust = dust(scene, { count: 260, color: '#fff6e2', size: 46, height: 14, centre: v3(D.x, 7, 8), pointSize: 0.55, amount: 0.3 });
  W.petals = petals(scene, { count: 80, box: [36, 8, 12.5], centre: v3(D.x, 8.4, 15.6), wind: v3(2.6, 0, 0.35), size: 0.2 });
  W.burstP = petalBurst(scene, { origin: v3(D.x, D.y, D.z + 0.6), count: 150, size: 0.22 });
  // light through the doorway: one at the gap for the wall and her, one inside throwing shadows out across the square
  W.gapL = new THREE.PointLight('#3f8dff', 0, 46, 1.5); scene.add(W.gapL);
  W.inL = new THREE.SpotLight('#4f97ff', 0, 90, 0.62, 0.55, 1.3); W.inL.position.set(D.x, D.y + 0.4, D.z - 3.4); W.inL.target.position.set(D.x + 0.6, 1.2, D.z + 12);
  W.inL.castShadow = true; W.inL.shadow.mapSize.set(1024, 1024); W.inL.shadow.camera.near = 1; W.inL.shadow.camera.far = 80; W.inL.shadow.bias = -0.002; scene.add(W.inL, W.inL.target);
  W.ray = shaft(scene, { from: v3(D.x + 0.9, D.y + 0.3, D.z - 0.6), to: v3(D.x + 2.2, 0.4, D.z + 14), top: 1.3, bottom: 5.5, color: '#5aa2ff', amount: 0 });
  EV = events();
  people();
  W.shots = shots();
  // the Ponlai finish: sea haze under the cliff, metered exposure, local tone mapping, the daylight LUT
  installPonlai(ctx, { fog: { density: 0.02, falloff: 0.012, base: M(SEA_Y) }, key: 0.3, strength: 0.42, minEx: 0.78, maxEx: 1.22, local: 0.2 });
  W.cf = installColorFront(ctx, { blue: '#2f7cff' });
  window.__ep301 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, EV.beside + 1.0, EV);
}
