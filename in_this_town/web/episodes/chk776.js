// ep776 model check page: still t = n shows model n (front three-quarter view, its size printed). Avatars at t >= 100:
// t = 100 + yawDeg/10 (+0.5 seated) lines up the ep771 cast for the clothing check.
//   node render.js stills chk771 0.3 0 1 2 ...
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as X from '../engine/unh770.js';

const S = 3.4;
const PFS = ['tyrannosaurus-rex-adf79f', 'penguin-base', 'cycad-05ad50', 'giant-horsetail-stand-3a4f94', 'williamsonia-7b0a4f', 'araucaria-monkey-puzzle-7c109d',
  'dawn-redwood-001c29', 'hanging-vine-run-4184f3', 'volcanic-boulder-cluster-7e29ea', 'tropical-fern-bush-c70147', 'banana-plant-978d7f', 'taro-plant-8c0493',
  'moss-covered-stump-7253ab', 'fumarole-vent-8280ba', 'pteranodon-e88e96', 'boulder-field-cluster-08e364', 'kids-snow-fort-c31153', 'football-goal-78fee1',
  'club-moss-mat-edcb1b', 'lava-rock-pile-d56d19', 'bar-stool-0de3c8', 'tree-fern-78320e', 'fern-clump-90ff4b', 'folding-dining-table-7b68ce'];
const SFS = [['sf776_trex', 3.6], ['sf776_catapult', 3.0], ['sf776_penguin', 0.9], ['sf776_katana', 1.0], ['sf776_kabuto', 0.5], ['sf776_skeleton', 1.7], ['sf776_camera', 1.6],
  ['sf776_softbox', 2.0], ['sf776_comb', 0.2], ['sf_pirate_ship', 12]];
const CODE = [];

export async function setup() {
  const ctx = await initStage('chk776', { look: 'pro' });
  await loadPF(PFS);
  const list = [...PFS.map((id) => ({ id, make: async () => pf(id, {}) })), ...SFS.map(([id, size]) => ({ id, make: async () => X.fitModel(await X.loadModel(id), { size }) })), ...CODE.map(([id, f]) => ({ id, make: async () => f() }))];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#9aa4ad', roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ctx.scene.add(ground);
  const ref = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 1.0 * S, 0.05 * S), new THREE.MeshStandardMaterial({ color: '#d4483b' })); ref.position.set(-0.9 * S, 0.5 * S, 0); ctx.scene.add(ref);
  const objs = []; for (const it of list) { const o = await it.make(); o.visible = false; ctx.scene.add(o); objs.push(o); }
  let shown = -1, holder = null, r = 8;
  return expose(ctx, (t) => {
    const i = Math.min(list.length - 1, Math.round(t));
    if (i !== shown) {
      if (holder) holder.visible = false;
      holder = objs[i]; holder.visible = true;
      holder.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(holder), sz = b.getSize(v3());
      console.warn('MODEL', i, list[i].id, 'size m', (sz.x / S).toFixed(2), (sz.y / S).toFixed(2), (sz.z / S).toFixed(2), 'min y', (b.min.y / S).toFixed(2));
      r = Math.max(1.4 * S, sz.length() * 0.75); holder.userData.c = b.getCenter(v3()); shown = i;
    }
    applyEnv(ctx, { ...DAY, vig: 0, bloom: 0 });
    const c = holder.userData.c;
    const vq = new URLSearchParams(location.search).get('view');
    const pos = vq === 'top' ? v3(c.x + 0.01, c.y + r * 1.3, c.z + 0.02) : vq === 'front' ? v3(c.x, c.y, c.z + r * 1.2) : vq === 'side' ? v3(c.x + r * 1.2, c.y, c.z) : v3(c.x + r * 0.55, c.y + r * 0.35, c.z + r * 1.0);
    frame(ctx, t, { pos, look: c, fov: 45 }, { steady: true });
    return list[i].id;
  }, 0.5);
}
