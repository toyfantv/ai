// ep771 model check page: still t = n shows model n (front three-quarter view, its size printed). Avatars at t >= 100:
// t = 100 + yawDeg/10 (+0.5 seated) lines up the ep771 cast for the clothing check.
//   node render.js stills chk771 0.3 0 1 2 ...
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';

const S = 3.4;
const PFS = ['school-wall-module-a09ccd', 'school-door-set-2523aa', 'locker-bank-1784b8', 'teaching-board-7ba611', 'wall-clock-0c555c', 'teacher-s-desk-381eeb',
  'pupil-table-1eebd1', 'stacking-pupil-chair-738aac', 'wall-display-board-626293', 'exit-sign-aa48ad', 'trophy-cabinet-e963ac', 'wall-bars-2ab841',
  'basketball-backboard-2624e9', 'folding-dining-table-7b68ce', 'lab-bench-740e7b', 'coat-peg-rail-5e07ae', 'fire-extinguisher-74d502', 'class-tv-trolley-2f9fa2',
  'faculty-office-desk-a6575a', 'office-chair-7c9874', 'filing-cabinet-f8a251', 'mop-bucket-trolley-ed94e7', 'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661',
  'school-floor-tile-2da3a7', 'internal-partition-wall-27d2b1', 'library-shelf-run-570904', 'pupil-backpack-d9b5fb'];
const SFS = [['sf771_swan', 0.8], ['sf771_tuba', 0.9], ['sf771_baguette', 0.65], ['sf771_lockers', 1.8], ['sf771_lockers2', 1.8], ['sf771_desk', 0.75], ['sf771_pencil', 0.19], ['sf771_mic', 0.5], ['sf_volcano', 0.6]];
const CODE = [['sharpener', () => SC.crankSharpener()], ['trifold', () => SC.triFold()], ['calendar', () => SC.dayCalendar()], ['speaker', () => SC.paSpeaker()], ['rosette', () => SC.rosette()], ['nameplate', () => SC.nameplate()], ['tentcard', () => SC.tentCard()]];

export async function setup() {
  const ctx = await initStage('chk771', { look: 'pro' });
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
