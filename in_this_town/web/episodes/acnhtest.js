// Check page for engine/acnh.js (Animal Crossing villagers from video-farm tools/acvillager.py export): Rolf walks in past a
// procedural cast member (for scale), Bob talks (mouth sheet), Rolf answers (jaw), blinks, eye changes, a Mixamo reaction.
//   python tools/acvillager.py export rolf bob --clips react_big,cross_punch     (video-farm, once)
//   node render.js stills acnhtest 1 0.5 1.6 3.0 3.4 4.6 5.4
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { makeCharacter } from '../engine/character.js';
import { CAST } from '../engine/cast.js';
import { blinkAt, visemeAt } from '../engine/altiface.js';
import { loadVillagers, makeVillager } from '../engine/acnh.js';

const smooth = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

export async function setup() {
  const ctx = await initStage('acnhtest', { look: 'pro' });
  const { scene } = ctx;
  await loadVillagers(['rolf', 'bob']);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#7fb562', roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const human = makeCharacter({ ...CAST[Object.keys(CAST)[0]], position: v3(0, 0, 0) });
  scene.add(human.root);
  human.root.updateMatrixWorld(true);
  const hb = new THREE.Box3().setFromObject(human.root), H = hb.max.y - hb.min.y;
  const VH = H * 0.72;   // a villager next to a grown-up: child-sized
  human.root.position.set(-2.4 * VH, 0, -3.2 * VH);
  const rolf = makeVillager('rolf', { height: VH }), bob = makeVillager('bob', { height: VH });
  scene.add(rolf.root, bob.root);
  const B = v3(-0.62 * VH, 0, 0), R0 = v3(1.4 * VH, 0, -2.4 * VH), R1 = v3(0.62 * VH, 0, 0.1 * VH);
  const walkT = R0.distanceTo(R1) / rolf.walkSpeed;
  const L1 = { text: 'Rolf! Somebody stole the nose off the statue.', t0: 0.4, t1: 2.6 };
  const L2 = { text: 'It never had a nose.', t0: 3.0, t1: 4.2 };
  const yaw = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    // Rolf: walks in, stops, turns to Bob, answers, then a big reaction
    const u = Math.min(1, t / walkT), rp = R0.clone().lerp(R1, u);
    rolf.root.position.copy(rp);
    const face = yaw(R1, B), walkYaw = yaw(R0, R1);
    rolf.root.rotation.y = t < walkT ? walkYaw : walkYaw + (face - walkYaw) * smooth(Math.min(1, (t - walkT) / 0.4));
    if (t < walkT) rolf.body('walk', t, { blend: t > walkT - 0.25 ? ['idle', t, (t - (walkT - 0.25)) / 0.25] : null });
    else if (t < 4.5) rolf.body(t > L2.t0 && t < L2.t1 ? 'talk' : 'idle', t);
    else rolf.body('react_big', t - 4.5, { loop: false, blend: t < 4.75 ? ['idle', t, 1 - (t - 4.5) / 0.25] : null });
    rolf.face({ eyes: t > 4.5 && t < 5.4 ? 'wide' : t > L2.t0 && t < L2.t0 + 0.6 ? 'happy' : blinkAt(t, 0.2) ? 'shut' : 'open',
      talk: visemeAt(L2.text, L2.t0, L2.t1, t) });
    // Bob: talks to the camera then to Rolf
    bob.root.position.copy(B);
    bob.root.rotation.y = t < 2.6 ? 0.35 : 0.35 + (yaw(B, rolf.root.position) - 0.35) * smooth(Math.min(1, (t - 2.6) / 0.5));
    bob.body(t > L1.t0 && t < L1.t1 ? 'talk' : 'idle', t + 1.3);
    bob.face({ eyes: blinkAt(t, 0.7) ? 'shut' : t > 4.5 ? 'squint' : 'open', talk: visemeAt(L1.text, L1.t0, L1.t1, t) });
    human.root.rotation.y = 0.5;
      const sh = t < 2.6 ? { pos: v3(0, VH * 0.8, VH * 4.6), look: v3(0, VH * 0.5, -0.8 * VH), fov: 46 }
      : t < 4.5 ? { pos: v3(R1.x - 1.4 * VH, VH * 0.7, R1.z + VH * 2.0), look: v3(R1.x, VH * 0.6, R1.z), fov: 40 }
        : { pos: v3(1.6 * VH, VH * 0.8, VH * 3.2), look: v3(0.1 * VH, VH * 0.45, 0), fov: 44 };
    frame(ctx, t, sh, { steady: true });
    return 'acnhtest';
  }, 3.2, {});
}
