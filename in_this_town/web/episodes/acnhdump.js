// Check page for the ACNH 2.0.0 dump exports (video-farm tools/acvillager.py export <dump ids>): a row of dump characters
// beside the rip's Bob for scale, props behind them (a sofa in a colour variant, an oak, Nook's Cranny, a street lamp).
//   python tools/acvillager.py export jay marshal isabelle kk_slider blathers_nh ant05 bob_nh
//   python tools/acvillager.py export ftr_simple_sofa_l --body 2 --fabric 3; ... export idr_obj_tree_oak00 strc_market_a02 ftr_streetlamp_flag
//   node render.js stills acnhdump 0.5 1.5 3.5          (t < 1 front, 1-2 side, 3+ talking with wide eyes)
//   RENDER_QUERY="ids=a,b,c&props=x,y"                 other ids
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { loadVillagers, makeVillager, loadProp } from '../engine/acnh.js';

export async function setup() {
  const q = new URLSearchParams(location.search);
  const ctx = await initStage('acnhdump', { look: 'pro' });
  const { scene } = ctx;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#86bf63', roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const U = 1;
  const ids = (q.get('ids') || 'bob,bob_nh,jay,marshal,isabelle,kk_slider,blathers_nh,ant05').split(',');
  const ok = [];
  for (const id of ids) { try { await loadVillagers([id]); ok.push(id); } catch (e) { console.warn(`acnhdump: ${id} missing (${e.message})`); } }
  const list = ok.map((id, i) => {
    const v = makeVillager(id, { unit: U }); scene.add(v.root);
    v.root.position.set((i - (ok.length - 1) / 2) * 0.95 * U, 0, 0);
    return v;
  });
  const props = (q.get('props') || 'ftr_simple_sofa_l,idr_obj_tree_oak00,strc_market_a02,ftr_streetlamp_flag').split(',');
  const at = [[-3.2, -1.6], [-5.6, -4.2], [0.6, -5.2], [4.2, -2.0]];
  for (const [i, id] of props.entries()) {
    try {
      const p = await loadProp(id, { unit: U });
      p.position.set(at[i % at.length][0] * U, 0, at[i % at.length][1] * U); scene.add(p);
    } catch (e) { console.warn(`acnhdump: prop ${id} missing (${e.message})`); }
  }
  const W = ok.length * 0.95 * U;
  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    const yaw = t < 1 ? 0 : t < 2 ? Math.PI / 2 : t < 3 ? Math.PI : 0;
    list.forEach((v, i) => {
      v.root.rotation.y = yaw;
      v.body(t < 3 ? 'idle' : 'talk', t + i * 0.3);
      v.face({ eyes: t < 3 ? 'open' : 'wide', talk: t < 3 ? 0 : 0.9 });
    });
    frame(ctx, t, { pos: v3(0, 2.4 * U, W * 1.35 + 2 * U), look: v3(0, 0.9 * U, -1.8 * U), fov: 50 }, { steady: true });
    return 'acnhdump';
  }, 0.5, {});
}
