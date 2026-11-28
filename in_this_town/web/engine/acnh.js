// Animal Crossing villagers (the user's ripped ACNH models; video-farm tools/acvillager.py makes them): rigged GLBs with their own
// clips, eye / mouth texture sheets and a jaw, posed as a pure function of t like everything else here.
//
//   python tools/acvillager.py export rolf bob --clips react_big,cross_punch      (in the video-farm repo, D:\Claude\crash-sandbox)
//   -> web/assets/models/local/acnh/<id>/ villager.glb, villager.json, eye_<n>.png, mouth_<n>.png   (git-ignored: Nintendo's models,
//      never committed or uploaded; the copyright risk on monetised videos is the user's call)
//
//   await loadVillagers(['rolf', 'bob']);
//   const rolf = makeVillager('rolf', { height: 3.4 }); scene.add(rolf.root);
//   each frame:  rolf.root.position.copy(p); rolf.root.rotation.y = yaw;          (the villager faces +Z at yaw 0)
//                rolf.body('walk', t);                                             (looping clip at its local time)
//                rolf.body('react_big', t - t0, { loop: false, blend: ['idle', t, 1 - u] })   (a crossfade: the other clip and its weight)
//                rolf.face({ eyes: blinkAt(t, 0.3) ? 'shut' : 'open', talk: visemeAt(text, t0, t1, t) });
// Clips: idle, walk, run, talk (a gesturing loop) + the Mixamo ones exported; walk / run travel v.walkSpeed / v.runSpeed units a
// second at the stride their clip loops at. eyes: open / half / shut / happy / wide / squint or the sheet's frame number (each
// villager's sheet differs a little: `python tools/acvillager.py faces <id>` in video-farm prints it). talk: 0-1, a viseme from
// visemeAt(), or null; it drives the `jaw` clip's bone (tigers, horses, eagles, Blathers...) or the mouth sheet (cats, Rover...).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const BASE = '/web/assets/models/local/acnh/';
const LIB = new Map();
const EYES = { open: 0, half: 1, shut: 2, angry: 3, sad: 4, happy: 5, wide: 6, squint: 7 };   // villager.json `eyes` overrides per model
const VIS = { A: 1, O: 0.85, CH: 0.55, L: 0.5, R: 0.5, W: 0.45, TH: 0.4, S: 0.35, F: 0.3 };

async function loadOne(id) {
  const man = await (await fetch(`${BASE}${id}/villager.json`)).json();
  const g = await new GLTFLoader().loadAsync(`${BASE}${id}/villager.glb`);
  const tl = new THREE.TextureLoader();
  const sheets = {};
  for (const [part, s] of Object.entries(man.sheets || {})) {
    const tex = await Promise.all(s.frames.map((f) => tl.loadAsync(`${BASE}${id}/${f}`)));
    for (const t of tex) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; }
    sheets[part] = { material: s.material, tex, index: Object.fromEntries(s.frames.map((f, i) => [+f.match(/_(\d+)\.png$/)[1], i])) };
  }
  LIB.set(id, { man, g, sheets });
  console.warn(`acnh ${id}: clips ${g.animations.map((a) => a.name + ':' + a.duration.toFixed(2)).join(' ')}; talk ${man.talk}`);
}

export async function loadVillagers(ids) {
  await Promise.all(ids.filter((id) => !LIB.has(id)).map(loadOne));
}

// height: the villager's full height in scene units; or unit: the height of a typical villager, so species keep their
// relative sizes (villager.json relHeight: Timmy 0.67, a horse with its horns 1.25)
export function makeVillager(id, { height, unit } = {}) {
  const L = LIB.get(id);
  if (!L) throw new Error(`acnh: ${id} not loaded (loadVillagers first; export it with video-farm tools/acvillager.py export ${id})`);
  const { man, g, sheets } = L;
  if (height == null) height = unit != null ? unit * (man.relHeight || 1) : 1;
  const model = SkeletonUtils.clone(g.scene);
  const root = new THREE.Group(); root.name = `acnh_${id}`;
  root.add(model); model.scale.multiplyScalar(height / (man.height || 1));
  const baseScale = model.scale.clone();
  const eyeMap = { ...EYES, ...(man.eyes || {}) };
  // the sheet materials get a copy per villager, so two of the same species don't share a face
  const sheetMat = {};
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    // Nintendo's metal / roughness maps come through the FBX -> glTF trip as a metallic sheen that greys the fur: matte it
    for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.metalness = 0; m.metalnessMap = null; m.roughness = Math.max(m.roughness, 0.7); }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      const part = Object.keys(sheets).find((p) => sheets[p].material === m.name || m.name.startsWith(sheets[p].material));
      if (!part) return m;
      const c = sheetMat[part] || (sheetMat[part] = m.clone());
      return c;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  for (const [part, m] of Object.entries(sheetMat)) {  // the sheet frames inherit the GLB map's sampling
    const base = m.map;
    if (base) for (const t of sheets[part].tex) { t.wrapS = base.wrapS; t.wrapT = base.wrapT; t.channel = base.channel; t.needsUpdate = true; }
  }
  const mixer = new THREE.AnimationMixer(model);
  const acts = {};
  let jaw = null;
  for (const clip of g.animations) {
    if (clip.name === 'jaw') {
      // the exporter may sample every bone into the clip: the jaw is the one whose quaternion moves
      const moves = (k) => { const n = k.values.length / 4; return [0, 1, 2, 3].some((j) => Math.abs(k.values[j] - k.values[(n - 1) * 4 + j]) > 1e-3); };
      const tr = clip.tracks.find((k) => k.name.endsWith('.quaternion') && /mouth/i.test(k.name) && moves(k))
        || clip.tracks.find((k) => k.name.endsWith('.quaternion') && moves(k));
      if (tr) {
        const bone = model.getObjectByName(tr.name.slice(0, -'.quaternion'.length));
        const v = tr.values, n = v.length / 4;
        jaw = { bone, q0: new THREE.Quaternion().fromArray(v, 0), q1: new THREE.Quaternion().fromArray(v, (n - 1) * 4) };
      }
      continue;
    }
    const a = mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); acts[clip.name] = a;
  }
  const dur = (n) => (acts[n] ? acts[n].getClip().duration : 0);
  const loops = man.loops || {};
  let talkBob = 0;   // a rig with neither jaw nor mouth sheet (Timmy, Mabel) bobs a little while it talks instead
  const fxReset = () => { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.copy(baseScale); };
  const v = {
    id, root, model, man, clips: Object.keys(acts), mixer, height,
    walkSpeed: man.walkSpeed * height, runSpeed: man.runSpeed * height,
    hipHeight: (man.hipHeight ?? 0.5) * height,
    duration: dur, has: (n) => !!acts[n],
    // the body: one clip at its local time, optionally crossfaded with another ([clip, time, weight of that other]).
    // It also resets fx() (hop / lean / squash), so call body() then fx() every frame.
    body(name, time, { loop = loops[name] ?? true, blend = null, speed = 1 } = {}) {
      for (const a of Object.values(acts)) a.setEffectiveWeight(0);
      fxReset();
      const set = (n, tt, w, lp) => {
        const a = acts[n] || acts.idle; const d = a.getClip().duration || 1;
        a.enabled = true; a.setEffectiveWeight(w); a.time = lp ? ((tt % d) + d) % d : Math.max(0, Math.min(tt, d - 1e-4));
      };
      const wb = blend ? Math.max(0, Math.min(1, blend[2])) : 0;
      set(name, time * speed, 1 - wb, loop);
      if (blend && wb > 0) set(blend[0], blend[1], wb, blend[3] ?? loops[blend[0]] ?? true);
      mixer.update(0);
      // an export without the hand-keyed gestures: a wave falls back to a side-to-side sway
      if (name === 'wave' && !acts.wave) model.rotation.z = 0.12 * Math.sin(2 * Math.PI * 1.6 * time) * (1 - wb);
      return v;
    },
    // whole-body cartoon moves on top of the clip, all pure in their arguments (pivot: the feet):
    //   hop: a hop's progress from hopAt() (-0.2..0 crouch, 0..1 in the air, 1..1.2 landing), hopHeight: of the height
    //   lean: forward (+) / back (-) radians, tilt: sideways radians, turn: extra yaw, squash: [sx, sy]
    fx({ hop = null, hopHeight = 0.35, lean = 0, tilt = 0, turn = 0, squash = null } = {}) {
      fxReset();
      let sx = 1, sy = 1, y = 0;
      if (hop != null && hop > -0.2 && hop < 1.2) {
        if (hop < 0) { const k = Math.sin(Math.PI * (hop + 0.2) / 0.2); sy -= 0.16 * k; sx += 0.08 * k; }
        else if (hop <= 1) { y = 4 * hop * (1 - hop) * hopHeight * height; const k = Math.abs(Math.cos(Math.PI * hop)); sy += 0.1 * k; sx -= 0.05 * k; }
        else { const k = Math.sin(Math.PI * (hop - 1) / 0.2); sy -= 0.18 * k; sx += 0.09 * k; }
      }
      if (squash) { sx *= squash[0]; sy *= squash[1]; }
      sy *= 1 + talkBob;
      model.position.y = y;
      model.rotation.set(lean, turn, -tilt, 'YXZ');
      model.scale.set(baseScale.x * sx, baseScale.y * sy, baseScale.z * sx);
      return v;
    },
    // the face: eyes by name (villager.json `eyes`: open half shut angry sad happy wide squint) or sheet frame,
    // talk 0-1 (talkEnvelope) / a viseme / null. Call it after body() / fx().
    face({ eyes = 'open', talk = 0 } = {}) {
      if (sheetMat.eye) {
        const s = sheets.eye, f = typeof eyes === 'number' ? eyes : eyeMap[eyes] ?? 0, i = s.index[f] ?? 0;
        if (sheetMat.eye.map !== s.tex[i]) { sheetMat.eye.map = s.tex[i]; sheetMat.eye.needsUpdate = true; }
      }
      const amt = Number.isFinite(talk) ? Math.max(0, Math.min(1, talk)) : talk ? VIS[talk] ?? 0.5 : 0;
      talkBob = 0;
      if (man.talk === 'jaw' && jaw && jaw.bone) jaw.bone.quaternion.copy(jaw.q0).slerp(jaw.q1, amt);
      else if (man.talk === 'texture' && sheetMat.mouth) {
        const mf = man.mouthFrames || [0, 1, 2], s = sheets.mouth;
        const f = amt < 0.15 ? mf[0] : amt < 0.5 ? mf[1] : mf[2], i = s.index[f] ?? 0;
        if (sheetMat.mouth.map !== s.tex[i]) { sheetMat.mouth.map = s.tex[i]; sheetMat.mouth.needsUpdate = true; }
      } else if (amt > 0) {
        talkBob = 0.035 * amt; model.scale.y *= 1 + talkBob;
      }
      return v;
    },
  };
  v.body('idle', 0).face();
  return v;
}

// ---------------------------------------------------------------- helpers, all pure functions of t
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth01 = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);   // villagers face +Z at yaw 0

// walk (or run) v from `from` to `to` between t0 and t1: sets v.root's position and heading and the walk clip at the time
// that keeps its feet planted (cadence follows the speed), crossfading from / to idle at the ends (ease: seconds of the
// speed ramp). Before t0 it stands at `from` facing the walk; after t1 it stands at `to` and turns to `face` (a yaw or a
// point) over 0.4 s. Returns { pos, yaw, moving, u }. Call fx() / face() after it (body() resets fx).
export function walkBetween(v, t, t0, t1, from, to, { clip = 'walk', ease = 0.25, face = null, idle = 'idle' } = {}) {
  const T = Math.max(1e-3, t1 - t0), D = Math.hypot(to.x - from.x, to.z - from.z);
  const u = clamp01((t - t0) / T), r = Math.min(0.45, ease / T), vmax = 1 / (1 - r);
  const s = u < r ? vmax * u * u / (2 * r) : u > 1 - r ? 1 - vmax * (1 - u) * (1 - u) / (2 * r) : vmax * (u - r / 2);
  const pos = new THREE.Vector3(from.x + (to.x - from.x) * s, from.y ?? 0, from.z + (to.z - from.z) * s);
  let yaw = D > 1e-4 ? yawTo(from, to) : v.root.rotation.y;
  if (t > t1 && face != null) {
    const target = typeof face === 'number' ? face : yawTo(to, face);
    const d = ((target - yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    yaw += d * smooth01((t - t1) / 0.4);
  }
  v.root.position.copy(pos); v.root.rotation.y = yaw;
  const speed = clip === 'run' ? v.runSpeed : v.walkSpeed;
  const w = 1 - Math.min(smooth01((t - t0) / 0.2), smooth01((t1 - t) / 0.2));   // idle weight at the ends
  v.body(clip, (s * D) / Math.max(1e-4, speed), { blend: w > 0 ? [idle, t, w] : null });
  return { pos, yaw, moving: t > t0 && t < t1, u };
}

// Animalese-style jaw flapping, 0..1: timing is [t0, t1] (one line), or a list of [t0, t1] / {t0, t1} word spans.
// About `rate` syllables a second, each its own height (seeded), closing between words.
export function talkEnvelope(t, timing, { rate = 9, seed = 1 } = {}) {
  if (!timing || !timing.length) return 0;
  const spans = typeof timing[0] === 'number' ? [timing] : timing.map((w) => (Array.isArray(w) ? w : [w.t0 ?? w.start, w.t1 ?? w.end]));
  for (let k = 0; k < spans.length; k++) {
    const [a, b] = spans[k];
    if (t < a || t >= b) continue;
    const n = Math.max(1, Math.round((b - a) * rate)), L = (b - a) / n, i = Math.floor((t - a) / L), f = (t - a) / L - i;
    const amp = 0.55 + 0.45 * hash(seed * 97 + k * 13 + i);
    const edge = smooth01((t - a) / 0.04) * smooth01((b - t) / 0.04);
    return amp * Math.pow(Math.sin(Math.PI * f), 0.7) * edge;
  }
  return 0;
}

// eyes for a blink schedule seeded per villager: 'half' 'shut' 'half' over 0.14 s every 2.2-4.5 s, else `open`
export function blinkEyes(t, seed = 1, open = 'open') {
  let b = 0.4 + 1.6 * hash(seed);
  for (let k = 0; b <= t && k < 1000; k++) {
    const d = t - b;
    if (d < 0.14) return d >= 0.05 && d < 0.10 ? 'shut' : 'half';
    b += 2.2 + 2.3 * hash(seed * 31 + k);
  }
  return open;
}

// a hop's progress for fx({ hop }): a crouch for `crouch` s before t0, in the air t0..t0+dur, a landing squash after
export function hopAt(t, t0, dur = 0.45, crouch = 0.12) {
  if (t < t0 - crouch || t > t0 + dur + 0.1) return null;
  if (t < t0) return -0.2 * (t0 - t) / crouch;
  if (t <= t0 + dur) return (t - t0) / dur;
  return 1 + 0.2 * (t - t0 - dur) / 0.1;
}

// the root height that seats v (playing 'sit') on a seat whose top is at seatY
export const sitAt = (v, seatY) => seatY - v.hipHeight * 0.62;

// ---------------------------------------------------------------- props (fruit, bell bag, Moai, zodiac furniture, the tent...)
const PROPS = new Map();
// await loadProp('moai_statue', { unit: VH }) -> a THREE.Group standing on y=0, centred: height in scene units, or unit =
// a typical villager's height (prop.json height is in villager heights: the Moai is 1.6, an apple 0.29)
export async function loadProp(id, { height, unit = 1 } = {}) {
  if (!PROPS.has(id)) {
    PROPS.set(id, (async () => {
      const man = await (await fetch(`${BASE}${id}/prop.json`)).json();
      const g = await new GLTFLoader().loadAsync(`${BASE}${id}/prop.glb`);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.metalness = 0; m.metalnessMap = null; m.roughness = Math.max(m.roughness, 0.7); }
      });
      return { man, g };
    })());
  }
  const { man, g } = await PROPS.get(id);
  const root = new THREE.Group(); root.name = `acnh_prop_${id}`;
  const m = g.scene.clone(true);
  m.scale.setScalar(height != null ? height / man.height : unit);
  root.add(m); root.userData.man = man;
  return root;
}
