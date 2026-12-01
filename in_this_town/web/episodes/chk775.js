// ep775 model check page: still t = n shows model n (front three-quarter view, its size printed; ?view=front|side|top).
//   bash tools/ep771/st.sh chk775 0.3 0 1 2 ...
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as X from '../engine/unh770.js';

const S = 3.4;
const PFS = ['multifunction-printer-3aa70b', 'kite-shield-343e62', 'faction-banner-pole-39835b', 'commander-s-tent-c8b8b5', 'soldiers-tent-4bd5b9', 'saddled-horse-da86d3',
  'yellow-tang-base', 'sea-anemone-base', 'sea-fan-bafd49', 'sea-whip-e56668', 'sea-turtle-base', 'wooden-fence-section-d72055', 'school-door-set-2523aa'];
const SFS = [['sf775_octopus', 1.6], ['sf775_dragon', 1.9], ['sf775_sub', 1.6], ['sf775_stapler', 0.2], ['sf775_helmet', 0.45], ['sf775_pillow', 0.7], ['sf775_earth', 1.0], ['sf775_lance', 3.2], ['sf_astro_helmet', 0.45], ['sf_knight_helmet', 0.4]];

export async function setup() {
  const ctx = await initStage('chk775', { look: 'pro' });
  await loadPF(PFS);
  const list = [...PFS.map((id) => ({ id, make: async () => pf(id, {}) })), ...SFS.map(([id, size]) => ({ id, make: async () => { const m = await X.loadModel(id); m.traverse((o) => { if (o.isMesh) console.warn('MESH', id, o.name, o.isSkinnedMesh ? 'skinned' : ''); if (o.isBone && /tent|arm|leg|bone|Bone/i.test(o.name)) console.warn('BONE', id, o.name, o.parent && o.parent.name); }); return X.fitModel(m, { size }); } }))];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#9aa4ad', roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ctx.scene.add(ground);
  const ref = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 1.0 * S, 0.05 * S), new THREE.MeshStandardMaterial({ color: '#d4483b' })); ref.position.set(-0.9 * S, 0.5 * S, 0); ctx.scene.add(ref);
  const objs = []; for (const it of list) { const o = await it.make(); o.visible = false; ctx.scene.add(o); objs.push(o); }
  let shown = -1, holder = null, r = 8;
  return expose(ctx, (t) => {
    const i = Math.min(list.length - 1, Math.round(t));
    if (i !== shown) {
      if (holder) holder.visible = false;
      holder = objs[i]; holder.visible = true; holder.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(holder), sz = b.getSize(v3());
      console.warn('MODEL', i, list[i].id, 'size m', (sz.x / S).toFixed(2), (sz.y / S).toFixed(2), (sz.z / S).toFixed(2), 'min y', (b.min.y / S).toFixed(2));
      r = Math.max(1.4 * S, sz.length() * 0.75); holder.userData.c = b.getCenter(v3()); shown = i;
    }
    applyEnv(ctx, { ...DAY, vig: 0, bloom: 0 });
    const c = holder.userData.c, vq = new URLSearchParams(location.search).get('view');
    const pos = vq === 'top' ? v3(c.x + 0.01, c.y + r * 1.3, c.z + 0.02) : vq === 'front' ? v3(c.x, c.y, c.z + r * 1.2) : vq === 'side' ? v3(c.x + r * 1.2, c.y, c.z) : v3(c.x + r * 0.55, c.y + r * 0.35, c.z + r * 1.0);
    frame(ctx, t, { pos, look: c, fov: 45 }, { steady: true });
    return list[i].id;
  }, 0.5);
}
