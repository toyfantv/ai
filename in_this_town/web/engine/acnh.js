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
const EYES = { open: 0, half: 1, shut: 2, happy: 5, wide: 6, squint: 7 };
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

export function makeVillager(id, { height = 1 } = {}) {
  const L = LIB.get(id);
  if (!L) throw new Error(`acnh: ${id} not loaded (loadVillagers first; export it with video-farm tools/acvillager.py export ${id})`);
  const { man, g, sheets } = L;
  const model = SkeletonUtils.clone(g.scene);
  const root = new THREE.Group(); root.name = `acnh_${id}`;
  root.add(model); model.scale.multiplyScalar(height / (man.height || 1));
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
  const v = {
    id, root, model, man, clips: Object.keys(acts), mixer,
    walkSpeed: man.walkSpeed * height, runSpeed: man.runSpeed * height,
    duration: dur,
    // the body: one clip at its local time, optionally crossfaded with another ([clip, time, weight of that other])
    body(name, time, { loop = true, blend = null, speed = 1 } = {}) {
      for (const a of Object.values(acts)) a.setEffectiveWeight(0);
      const set = (n, tt, w, lp) => {
        const a = acts[n] || acts.idle; const d = a.getClip().duration || 1;
        a.enabled = true; a.setEffectiveWeight(w); a.time = lp ? ((tt % d) + d) % d : Math.max(0, Math.min(tt, d - 1e-4));
      };
      const wb = blend ? Math.max(0, Math.min(1, blend[2])) : 0;
      set(name, time * speed, 1 - wb, loop);
      if (blend && wb > 0) set(blend[0], blend[1], wb, blend[3] ?? true);
      mixer.update(0);
      return v;
    },
    // the face: eyes by name or sheet frame, talk 0-1 / a viseme / null
    face({ eyes = 'open', talk = 0 } = {}) {
      if (sheetMat.eye) {
        const s = sheets.eye, f = typeof eyes === 'number' ? eyes : EYES[eyes] ?? 0, i = s.index[f] ?? 0;
        if (sheetMat.eye.map !== s.tex[i]) { sheetMat.eye.map = s.tex[i]; sheetMat.eye.needsUpdate = true; }
      }
      const amt = typeof talk === 'number' ? talk : talk ? VIS[talk] ?? 0.5 : 0;
      if (man.talk === 'jaw' && jaw && jaw.bone) jaw.bone.quaternion.copy(jaw.q0).slerp(jaw.q1, amt);
      else if (man.talk === 'texture' && sheetMat.mouth) {
        const mf = man.mouthFrames || [0, 1, 2], s = sheets.mouth;
        const f = amt < 0.15 ? mf[0] : amt < 0.5 ? mf[1] : mf[2], i = s.index[f] ?? 0;
        if (sheetMat.mouth.map !== s.tex[i]) { sheetMat.mouth.map = s.tex[i]; sheetMat.mouth.needsUpdate = true; }
      }
      return v;
    },
  };
  v.body('idle', 0).face();
  return v;
}
