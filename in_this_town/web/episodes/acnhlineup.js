// Lineup check for engine/acnh.js (Animal Crossing villagers from video-farm `tools/acvillager.py export --starter`): six villagers
// of six species walk in beside three NPCs, props and a real Roblox avatar (farm bacon_hair) for scale, then act: Bob talks (mouth
// sheet), Rolf waves, Julian cheers and hops, Apollo claps, Drago gets a shock, Phil shrugs, Blathers answers (jaw), Timmy nods,
// everyone blinks. 8 s, 9:16. Shots: wide 0-5.4, Bob + Rolf close 5.4-6.6, Blathers + Timmy close 6.6-8.
//   node render.js stills acnhlineup 0.5 1.2 2.6 3.6 4.4 5.0 5.8 6.2 7.0 7.6
//   RENDER_QUERY="all=1"   every exported villager / NPC in rows (t = 0.5 front, 1.5 side, 2.5 back; 3.5 talking + wide eyes)
//   RENDER_QUERY="cam=rolf" a close look at one of the lineup
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { makeCharacter } from '../engine/character.js';
import { farm } from '../engine/farm_cast.js';
import { loadVillagers, makeVillager, walkBetween, talkEnvelope, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';

const smooth = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const ALL = ['bob', 'raymond', 'ankha', 'punchy', 'rosie', 'tangy', 'rolf', 'bianca', 'apollo', 'amelia', 'julian', 'colton', 'peaches',
  'alfonso', 'drago', 'phil', 'queenie', 'sprocket', 'blathers', 'crazy_redd', 'daisy_mae', 'dodo', 'wilbur', 'flick', 'gulliver',
  'mable_able', 'reese', 'rover', 'timmy_tommy_nook', 'zipper_t_bunny'];

export async function setup() {
  const q = new URLSearchParams(location.search);
  const ctx = await initStage('acnhlineup', { look: 'pro', avatars: ['farm_bacon_hair'] });
  const { scene } = ctx;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#86bf63', roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const human = makeCharacter({ ...farm('bacon_hair'), caustic: false });
  scene.add(human.root); human.root.updateMatrixWorld(true);
  const hb = new THREE.Box3().setFromObject(human.root), H = hb.max.y - hb.min.y;
  const U = 0.8 * H;   // a typical villager (relHeight 1) at 0.8 of a grown-up avatar
  console.warn(`acnhlineup: avatar height ${H.toFixed(2)}, villager unit ${U.toFixed(2)}`);

  if (q.get('all')) return allRows(ctx, q, human, H, U);

  const ids = ['bob', 'rolf', 'apollo', 'julian', 'drago', 'phil', 'blathers', 'timmy_tommy_nook', 'reese'];
  await loadVillagers(ids);
  const V = Object.fromEntries(ids.map((id) => [id, makeVillager(id, { unit: U })]));
  for (const v of Object.values(V)) scene.add(v.root);
  for (const v of Object.values(V)) console.warn(`${v.id}: height ${v.height.toFixed(2)} (${(v.height / H).toFixed(2)} of the avatar), clips ${v.clips.join(' ')}`);
  // props: Moai behind, a bell bag and an apple in front, the Aries chair at the side
  const moai = await loadProp('moai_statue', { unit: U }); moai.position.set(-2.6 * U, 0, -2.2 * U); moai.rotation.y = 0.4; scene.add(moai);
  const bag = await loadProp('bell_bag', { unit: U }); bag.position.set(0.35 * U, 0, 1.1 * U); scene.add(bag);
  const apple = await loadProp('apple', { unit: U }); apple.position.set(-0.45 * U, 0, 1.15 * U); scene.add(apple);
  const aries = await loadProp('ftr_zodiac_aries', { unit: U }); aries.position.set(2.5 * U, 0, -1.9 * U); aries.rotation.y = -0.5; scene.add(aries);
  const liberty = await loadProp('statue_of_liberty', { unit: U }); liberty.position.set(2.7 * U, 0, -3.2 * U); scene.add(liberty);

  // the front row walks in from behind; the back row stands
  const front = ['bob', 'rolf', 'apollo', 'julian', 'drago', 'phil'];
  const spot = (i) => v3((i - 2.5) * 0.7 * U, 0, 0.2 * U);
  const start = (i) => v3((i - 2.5) * 0.6 * U + (i % 2 ? 0.3 : -0.3) * U, 0, -4.2 * U);
  const back = { blathers: v3(-0.55 * U, 0, -1.3 * U), timmy_tommy_nook: v3(0.3 * U, 0, -1.25 * U), reese: v3(1.45 * U, 0, -1.15 * U) };
  human.root.position.set(-1.6 * U, 0, -1.5 * U);
  const camPos = v3(0, 1.0 * U, 8.4 * U);
  const BOB = [3.2, 5.9], BLA = [6.7, 7.9];

  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    front.forEach((id, i) => {
      const v = V[id], t0 = 0.15 * i, t1 = t0 + 2.4;
      walkBetween(v, t, t0, t1, start(i), spot(i), { face: camPos });
      const loc = t - 3.0;
      let eyes = blinkEyes(t, i + 1);
      if (id === 'rolf' && t > 3.0) v.body('wave', loc, { blend: loc < 0.25 ? ['idle', t, 1 - loc / 0.25] : null });
      if (id === 'julian' && t > 3.6) { v.body('cheer', t - 3.6, { blend: t < 3.85 ? ['idle', t, 1 - (t - 3.6) / 0.25] : null }); v.fx({ hop: hopAt(t, 4.0) ?? hopAt(t, 4.7) }); eyes = 'happy'; }
      if (id === 'apollo' && t > 3.3) v.body('clap', t - 3.3, { blend: t < 3.55 ? ['idle', t, 1 - (t - 3.3) / 0.25] : null });
      if (id === 'drago' && t > 4.3) { v.body('shock', t - 4.3); if (t < 5.4) eyes = 'wide'; }
      if (id === 'phil' && t > 4.9) { v.body('shrug', t - 4.9); if (t < 6.1) eyes = 'half'; }
      if (id === 'bob' && t > BOB[0] && t < BOB[1]) { v.body('talk', t, { blend: t < BOB[0] + 0.3 ? ['idle', t, 1 - (t - BOB[0]) / 0.3] : null }); eyes = t < BOB[0] + 0.6 ? 'happy' : eyes; }
      v.face({ eyes, talk: id === 'bob' ? talkEnvelope(t, BOB, { seed: 3 }) : 0 });
    });
    for (const [id, p] of Object.entries(back)) {
      const v = V[id]; v.root.position.copy(p);
      v.root.rotation.y = Math.atan2(camPos.x - p.x, camPos.z - p.z) + (id === 'blathers' && t > BLA[0] ? 0.35 : 0);
      if (id === 'blathers' && t > BLA[0] && t < BLA[1]) v.body('talk', t);
      else if (id === 'timmy_tommy_nook' && t > 5.0) v.body('nod', t - 5.0);
      else if (id === 'reese' && t > 6.0) v.body('point', t);
      else v.body('idle', t + 0.7);
      v.face({ eyes: id === 'blathers' && t > BLA[0] && t < BLA[0] + 0.5 ? 'wide' : blinkEyes(t, id.length + 7),
        talk: id === 'blathers' ? talkEnvelope(t, BLA, { seed: 5 }) : id === 'timmy_tommy_nook' ? talkEnvelope(t, [6.9, 7.8]) : 0 });
    }
    human.root.rotation.y = 0;
    const who = q.get('cam');
    let sh;
    if (who && V[who]) {
      // gest=<clip>: play that clip on the framed one (one-shots loop over their length), facing the camera
      const g = q.get('gest');
      if (g) { const v = V[who]; v.body(g, t % Math.max(0.1, v.duration(g))); v.face({ eyes: 'open' }); }
      const p = V[who].root.position, h = V[who].height;
      sh = { pos: v3(p.x + 0.4 * h, h * 0.75, p.z + 2.6 * h), look: v3(p.x, h * 0.55, p.z), fov: 40 };
    } else if (t < 5.4) sh = { pos: camPos, look: v3(0, 1.25 * U, -0.6 * U), fov: 50 };
    else if (t < 6.6) sh = { pos: v3(-1.3 * U, 0.95 * U, 3.0 * U), look: v3(-1.4 * U, 0.55 * U, 0.2 * U), fov: 42 };
    else sh = { pos: v3(-0.1 * U, 2.4 * U, 0.6 * U), look: v3(-0.1 * U, 0.4 * U, -1.3 * U), fov: 46 };   // over the front row
    frame(ctx, t, sh, { steady: true });
    return 'acnhlineup';
  }, 4.4, {});
}

// every exported villager / NPC in rows of six, turning: front, side, back, then talking with wide eyes
async function allRows(ctx, q, human, H, U) {
  const ids = (q.get('ids') || ALL.join(',')).split(',');
  const ok = [];
  for (const id of ids) { try { await loadVillagers([id]); ok.push(id); } catch (e) { console.warn(`acnhlineup: ${id} missing (${e.message})`); } }
  const cols = +(q.get('cols') || 4), rows = Math.ceil(ok.length / cols);
  const list = ok.map((id, i) => {
    const v = makeVillager(id, { unit: U }); ctx.scene.add(v.root);
    v.root.position.set(((i % cols) - (cols - 1) / 2) * 1.0 * U, 0, -Math.floor(i / cols) * 1.6 * U);
    return v;
  });
  human.root.position.set(((cols - 1) / 2 + 0.9) * U, 0, 0);
  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    const yaw = t < 1 ? 0 : t < 2 ? Math.PI / 2 : t < 3 ? Math.PI : 0;
    list.forEach((v, i) => {
      v.root.rotation.y = yaw;
      v.body(t < 3 ? 'idle' : 'talk', t);
      v.face({ eyes: t < 3 ? 'open' : 'wide', talk: t < 3 ? 0 : 0.9 });
    });
    human.root.rotation.y = yaw;
    const D = (cols + 1) * 0.5 * U / Math.tan(0.24) + (rows - 1) * 0.8 * U, zc = -(rows - 1) * 0.8 * U;
    frame(ctx, t, { pos: v3(0.3 * U, D * 0.42, zc + D * 0.9), look: v3(0.3 * U, 0.4 * U, zc), fov: 50 }, { steady: true });
    return 'acnhlineup';
  }, 0.5, {});
}
