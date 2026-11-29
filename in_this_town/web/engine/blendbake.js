// blendbake.js: an episode staged in three.js, handed to Blender (video-farm tools/blender/three_take.py renders it).
// The Flicky test (TWIST-002) was staged in Roblox Studio and rebuilt in Blender with real light; this does the same from a
// three.js episode: the director runs every frame (no rendering), and the bake writes
//   scene.glb    every mesh (shader-material meshes, points, sprites, lines and lights left out), each node uniquely named,
//                one animation with the TRS of every node that moves (hidden = scale 0), skinned villagers included
//   bake.json    per frame: the camera (world position, quaternion, vertical fov, the shot's look point, shot and set
//                names, the caption text), the point / spot lights, the material swaps (map / emissiveMap / emissive
//                intensity / opacity / colour, when they change), and the vertex caches' frame ranges
//   tex_<n>.png  every texture a material swaps to (face sheets, villager eyes / mouths)
//   cache_<name>.bin  vertex caches for shader-driven geometry (positions per frame, world space, three.js units)
// Units are three.js's (y up); three_take.py converts to Blender (z up) and scales.
//   node render.js bake <ep> <fps>      (the episode opens with ?bake=1 and calls bakeEpisode from its setup)
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const SKIPMAT = (m) => m && (m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isLineBasicMaterial);
const mats = (o) => (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);

function keep(o) {
  if (o.isLight || o.isCamera || o.isPoints || o.isSprite || o.isLine) return false;
  if (o.isMesh && mats(o).some(SKIPMAT)) return false;
  if (o.userData.noBake) return false;
  return true;
}

async function save(name, data) {
  // data: string or ArrayBuffer / typed array -> window.__bakeSave(name, base64 chunk, append)
  let bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data.buffer ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data);
  const CH = 4 << 20;
  for (let i = 0; i < bytes.length || i === 0; i += CH) {
    const part = bytes.subarray(i, Math.min(bytes.length, i + CH));
    let s = ''; for (let j = 0; j < part.length; j += 0x8000) s += String.fromCharCode.apply(null, part.subarray(j, j + 0x8000));
    await window.__bakeSave(name, btoa(s), i > 0);
    if (!bytes.length) break;
  }
}

function texPNG(tex) {
  const img = tex.image; if (!img || !img.width) return null;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  if (tex.flipY) { g.translate(0, c.height); g.scale(1, -1); }   // the glTF exporter flips these the same way
  if (img.data) { const id = g.createImageData(img.width, img.height); id.data.set(img.data.length === id.data.length ? img.data : new Uint8ClampedArray(id.data.length)); g.putImageData(id, 0, 0); }
  else g.drawImage(img, 0, 0);
  return c.toDataURL('image/png').split(',')[1];
}

// o: { scene, camera, renderAt(t) -> { shot, set, look, caption } (sets ctx.camera, renders nothing), fps, dur,
//      caches: [{ name, index: Uint32Array|null, uv: Float32Array|null, count, at(t) -> Float32Array (world xyz) | null }] }
export async function bakeEpisode(o) {
  const { scene, camera, fps, dur } = o;
  const N = Math.ceil(dur * fps), log = (s) => console.warn('BAKE ' + s);
  // the nodes: everything kept, with its ancestors
  const nodes = []; const isKept = new Set();
  scene.traverse((x) => { if (x !== scene && keep(x)) { let p = x, ok = true; while (p && p !== scene) { if (!keep(p)) { ok = false; break; } p = p.parent; } if (ok) { nodes.push(x); isKept.add(x); } } });
  log(`nodes ${nodes.length}, frames ${N}`);
  const K = nodes.length, first = new Float32Array(K * 10), track = new Map();   // node index -> Float32Array(N * 10)
  const matList = []; const matIdx = new Map();
  for (const x of nodes) if (x.isMesh) for (const m of mats(x)) if (!matIdx.has(m)) { matIdx.set(m, matList.length); matList.push(m); }
  const texId = new Map(), texs = []; const tid = (t) => { if (!t) return -1; if (!texId.has(t)) { texId.set(t, texs.length); texs.push(t); } return texId.get(t); };
  const mstate = (m) => [tid(m.map), tid(m.emissiveMap), +(m.emissiveIntensity ?? 0).toFixed(3), +(m.opacity ?? 1).toFixed(3), m.color ? m.color.getHex() : 0, m.visible === false ? 0 : 1];
  const mFirst = matList.map(mstate), mTrack = new Map();
  const lightsAll = []; scene.traverse((x) => { if (x.isPointLight || x.isSpotLight) lightsAll.push(x); });
  const L = lightsAll.map(() => []), cams = [], caches = (o.caches || []).map((c) => ({ ...c, frames: [], data: [] }));
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const row = (x, out, k) => { const vis = x.visible ? 1 : 0; out[k] = x.position.x; out[k + 1] = x.position.y; out[k + 2] = x.position.z;
    out[k + 3] = x.quaternion.x; out[k + 4] = x.quaternion.y; out[k + 5] = x.quaternion.z; out[k + 6] = x.quaternion.w;
    out[k + 7] = x.scale.x * vis; out[k + 8] = x.scale.y * vis; out[k + 9] = x.scale.z * vis; };
  const tmp = new Float32Array(10);
  for (let f = 0; f < N; f++) {
    const t = f / fps, info = o.renderAt(t) || {};
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (let i = 0; i < K; i++) {
      const x = nodes[i];
      if (f === 0) { row(x, first, i * 10); continue; }
      let tr = track.get(i);
      if (!tr) { row(x, tmp, 0); let same = true; for (let j = 0; j < 10; j++) if (Math.abs(tmp[j] - first[i * 10 + j]) > 1e-5) { same = false; break; }
        if (same) continue; tr = new Float32Array(N * 10); for (let g = 0; g < f; g++) tr.set(first.subarray(i * 10, i * 10 + 10), g * 10); track.set(i, tr); }
      row(x, tr, f * 10);
    }
    matList.forEach((m, i) => { const st = mstate(m); let tr = mTrack.get(i);
      if (!tr) { if (st.every((a, j) => a === mFirst[i][j])) return; tr = []; for (let g = 0; g < f; g++) tr.push(mFirst[i]); mTrack.set(i, tr); }
      tr.push(st); });
    lightsAll.forEach((l, i) => { l.getWorldPosition(v); let vis = l.visible; for (let p = l.parent; p; p = p.parent) vis = vis && p.visible;
      L[i].push([+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3), l.color.getHex(), vis ? +l.intensity.toFixed(3) : 0, +(l.distance || 0).toFixed(2)]); });
    camera.matrixWorld.decompose(v, q, s);
    cams.push({ p: v.toArray().map((a) => +a.toFixed(4)), q: q.toArray().map((a) => +a.toFixed(6)), fov: +camera.fov.toFixed(3),
      look: info.look ? info.look.toArray().map((a) => +a.toFixed(3)) : null, shot: info.shot || '', set: info.set || '', cap: info.caption || '' });
    for (const c of caches) { const a = c.at(t); if (a) { c.frames.push(f); c.data.push(a.slice()); } }
    if (f % 300 === 0) log(`frame ${f}/${N}`);
  }
  // unique names (the glTF nodes and the animation tracks bind by them)
  const names = new Map(); nodes.forEach((x, i) => { names.set(x, x.name); x.name = `n${i}_${(x.name || x.type).replace(/[^A-Za-z0-9_]/g, '').slice(0, 24)}`; });
  matList.forEach((m, i) => { m.userData.__oldName = m.name; m.name = `m${i}_${(m.name || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 20)}`; });
  // the animation
  const times = Float32Array.from({ length: N }, (_, f) => f / fps), tracks = [];
  for (const [i, tr] of track) {
    const x = nodes[i], P = new Float32Array(N * 3), Qv = new Float32Array(N * 4), S = new Float32Array(N * 3);
    for (let f = 0; f < N; f++) { const k = f * 10; P.set(tr.subarray(k, k + 3), f * 3); Qv.set(tr.subarray(k + 3, k + 7), f * 4); S.set(tr.subarray(k + 7, k + 10), f * 3); }
    tracks.push(new THREE.VectorKeyframeTrack(`${x.name}.position`, times, P), new THREE.QuaternionKeyframeTrack(`${x.name}.quaternion`, times, Qv), new THREE.VectorKeyframeTrack(`${x.name}.scale`, times, S));
  }
  log(`moving nodes ${track.size}, swapping materials ${mTrack.size}, textures ${texs.length}`);
  // frame 0's TRS for the export, every kept node visible (hidden-at-0 ones still go into the file)
  const saved = [];
  scene.traverse((x) => { saved.push([x, x.visible]); x.visible = isKept.has(x) || x === scene; });
  nodes.forEach((x, i) => { const k = i * 10; x.position.fromArray(first, k); x.quaternion.fromArray(first, k + 3);
    x.scale.set(first[k + 7] || 1e-4, first[k + 8] || 1e-4, first[k + 9] || 1e-4); });
  const clip = new THREE.AnimationClip('bake', dur, tracks);
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, animations: [clip], maxTextureSize: 2048 });
  for (const [x, vis] of saved) x.visible = vis;
  await save('scene.glb', glb);
  // the swap textures
  const swapTex = new Set(); for (const [, tr] of mTrack) for (const st of tr) { if (st[0] >= 0) swapTex.add(st[0]); if (st[1] >= 0) swapTex.add(st[1]); }
  for (const i of swapTex) { const b = texPNG(texs[i]); if (b) await window.__bakeSave(`tex_${i}.png`, b, false); }
  // the caches
  const cacheMeta = [];
  for (const c of caches) { if (!c.frames.length) continue;
    const buf = new Float32Array(c.frames.length * c.count * 3); c.data.forEach((a, j) => buf.set(a.subarray(0, c.count * 3), j * c.count * 3));
    await save(`cache_${c.name}.bin`, buf);
    if (c.index) await save(`cache_${c.name}_index.bin`, c.index);
    if (c.uv) await save(`cache_${c.name}_uv.bin`, c.uv);
    cacheMeta.push({ name: c.name, count: c.count, frames: c.frames, index: !!c.index, uv: !!c.uv, kind: c.kind || 'mesh', meta: c.meta || {} }); }
  const matSwaps = {}; for (const [i, tr] of mTrack) matSwaps[matList[i].name] = tr;
  const nodeInfo = {}; nodes.forEach((x) => { const ud = x.userData || {}; if (ud.bakeTag) nodeInfo[x.name] = ud.bakeTag; });
  await save('bake.json', JSON.stringify({ fps, frames: N, dur, cams, lights: L.map((r, i) => ({ name: lightsAll[i].name || lightsAll[i].type, type: lightsAll[i].type, frames: r })).filter((l) => l.frames.some((r) => r[4] > 0)),
    matSwaps, matFields: ['map', 'emissiveMap', 'emissiveIntensity', 'opacity', 'color', 'visible'], caches: cacheMeta, tags: nodeInfo, extra: o.extra ? o.extra() : {} }));
  // names back (nothing renders after a bake, but keep the page sane)
  for (const [x, n] of names) x.name = n; matList.forEach((m) => { m.name = m.userData.__oldName; });
  log('done');
  return { frames: N };
}
