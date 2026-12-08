// ep933's street: the mown lawn cut along z = ZC, the house, the pavement and road on the right, the recycling bin, the sky, the rain.
import * as THREE from 'three';
import { v3, rng, lerp } from './core.js';
import { canvasTex } from './props.js';
import { house, std, bx, cyl, texs } from './pool961.js';
import { loadPF, pf } from './shadowtown.js';
import { soilTex } from './fridge993.js';
import { HX, TOP, R1, UB, tex } from './box933.js';

const PFI = ['two-storey-family-house-c63c4a', 'porch-front-cottage-620c29', 'two-story-house-40f6dc', 'mailbox-8e36e8', 'family-crossover-suv-42027f', 'compact-hatchback-386417', 'street-tree-0d33f3', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'potted-shrub-43bd21', 'flower-bed-708e73', 'wooden-fence-section-d72055', 'street-lamp-136745', 'fire-hydrant-b68b17', 'berry-bush-ee4812', 'wildflower-68d3a1'];
export const HOME = { x: -14, z: -24, door: 5.2 };   // the house: its centre, its front, the door's local x
export const WALK = { x0: 17.5, x1: 22.5 }, ROAD = { x0: 23, x1: 41 }, ZC = 0.6;   // the pavement, the road; the cut
export async function street(scene) {
  await loadPF(PFI); const w = {}, R = rng(8), TT = texs(), add = (m) => { scene.add(m); return m; }, P = (id, x, z, ry = 0, s = 1, y = 0) => add(pf(id, { x, y, z, ry, s }));
  // ---- the lawn (mown stripes) and the cut earth
  const lt = canvasTex(1024, 1024, (g, W, H) => { const r = rng(5); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#6aa23a' : '#5a9131'; g.fillRect(0, i * 256, W, 256); } for (let i = 0; i < 26000; i++) { g.strokeStyle = ['rgba(60,108,30,.5)', 'rgba(150,196,78,.45)', 'rgba(98,150,52,.5)', 'rgba(176,196,92,.3)'][Math.floor(r() * 4)]; g.lineWidth = 1 + r(); const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 4 - r() * 10); g.stroke(); } }); lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.anisotropy = 8;
  const pl = (x0, x1, z0, z1, mat, y, tile) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / tile, (z0 + (1 - uv.getY(i)) * (z1 - z0)) / tile); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const m = add(new THREE.Mesh(g, mat)); m.receiveShadow = true; return m; };
  const lawnM = std({ map: lt, roughness: 0.95 }); pl(-160, WALK.x0, -260, ZC, lawnM, 0, 14); pl(ROAD.x1 + 6, 220, -260, ZC, lawnM, 0, 14);
  const st = soilTex(); st.wrapS = THREE.RepeatWrapping; const sm = std({ map: st, bumpMap: st, bumpScale: 3, roughness: 0.95 }); sm.color.setRGB(1.1, 1.18, 1.22);
  { const g = new THREE.PlaneGeometry(380, 44), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * 8.6); const m = add(new THREE.Mesh(g, sm)); m.position.set(30, -22, ZC); m.receiveShadow = true; }
  { const n = 260, im = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), std({ roughness: 0.75 }), n)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color(); for (let i = 0; i < n; i++) { const r = 0.1 + 0.5 * R() ** 3; q.setFromEuler(new THREE.Euler(0, 0, R() * 3)); M.compose(v3(-34 + 80 * R(), -1.6 - 26 * R(), ZC), q, v3(r * 1.5, r, r * 0.5)); im.setMatrixAt(i, M); im.setColorAt(i, C.set(['#c9b495', '#a38e78', '#dcc8a8', '#8a7a6c'][i % 4])); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; }
  add(bx(177, 0.5, 0.25, std({ color: '#5a8a30', roughness: 1 }), WALK.x0 - 88.5, -0.26, ZC, 0.08));   // a lip of turf over the cut
  { const n = 34000, blade = new THREE.ConeGeometry(0.045, 0.6, 3); blade.translate(0, 0.3, 0); const im = add(new THREE.InstancedMesh(blade, std({ roughness: 0.9 }), n)), O = new THREE.Object3D(), C = new THREE.Color(); let k = 0;
    for (let i = 0; i < n; i++) { const x = lerp(-36, WALK.x0 - 0.2, R()), z = ZC - Math.pow(R(), 1.7) * 24, path = z < 0.1 && z > -9.1 && x > -6.1; if (path && x < 6.1) continue; O.position.set(x, -0.03, z); O.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); O.scale.set(1.2, path ? 0.35 : 0.45 + R() * 0.6, 1.2); O.updateMatrix(); im.setMatrixAt(k, O.matrix); im.setColorAt(k++, C.set(['#74a63a', '#8abb48', '#649632', '#a4bf56'][Math.floor(R() * 4)])); } im.count = k; im.receiveShadow = true; im.frustumCulled = false; }
  // ---- pavement, curb, road
  const conc = std({ map: TT.conc, roughness: 0.9, color: '#efe4d2' }), cb = std({ color: '#d8cdb8', roughness: 0.9 });
  for (let i = 0; i < 46; i++) add(bx(WALK.x1 - WALK.x0 - 0.06, 0.6, 5.4, conc, (WALK.x0 + WALK.x1) / 2, -0.14, ZC - 2.75 - i * 5.5, 0.05));
  for (let i = 0; i < 30; i++) add(bx(0.55, 0.9, 8, cb, ROAD.x0 - 0.25, -0.28, ZC - 4 - i * 8.05, 0.06)); add(bx(5.5, 0.5, 260, conc, ROAD.x1 + 3, -0.1, -129, 0));
  const at = canvasTex(512, 512, (g) => { const r = rng(2); g.fillStyle = '#5c5a5c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const c = Math.round(60 + r() * 80); g.fillStyle = `rgba(${c},${c},${c},.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); } }); at.wrapS = at.wrapT = THREE.RepeatWrapping; pl(ROAD.x0, ROAD.x1, -260, ZC, std({ map: at, roughness: 0.85 }), -0.35, 10);
  for (let i = 0; i < 26; i++) add(bx(0.5, 0.02, 4, std({ color: '#f4d98a', roughness: 0.8 }), (ROAD.x0 + ROAD.x1) / 2, -0.33, -4 - i * 9, 0));
  // ---- home
  w.home = add(house(34, 11.5, 22, { door: HOME.door, wins: [{ x: -11, y: 6.2, w: 5, h: 4.6 }, { x: -2, y: 6.2, w: 5, h: 4.6 }, { x: 12.4, y: 6.2, w: 5.2, h: 4.6 }], rh: 9.5 })); w.home.position.set(HOME.x, 0, HOME.z);
  { const d = w.doorway = new THREE.Group(); d.position.set(HOME.door, 0, 0.42); w.home.add(d); d.add(bx(3.4, 7.6, 0.08, std({ color: '#2a1c14', emissive: '#6a3c14', emissiveIntensity: 0.4 }), 0, 4.2, 0.12, 0)); const leaf = w.leaf = new THREE.Group(); leaf.position.set(-1.7, 0.4, 0.3); d.add(leaf); leaf.add(bx(3.3, 7.5, 0.2, std({ color: '#5fae9e', roughness: 0.5 }), 1.65, 3.8, 0, 0.05)); }
  for (const [x, s] of [[-24, 0.8], [-17.5, 0.8], [-13, 0.75], [-4.6, 0.8], [3.4, 0.9]]) P('potted-shrub-43bd21', x, HOME.z + 1.6, x, s);
  for (const x of [-22, -15.2, -2.2, 0.6]) P('flower-bed-708e73', x, HOME.z + 3, x, 0.55);
  for (let i = 0; i < 6; i++) add(bx(2.2, 0.14, 1.4, std({ map: TT.stone, roughness: 0.9 }), HOME.x + HOME.door + (R() - 0.5) * 0.5, 0.05, HOME.z + 4.2 + i * 2, 0.06));
  // ---- the neighbourhood
  P('two-storey-family-house-c63c4a', 8, -84, 0, 1.0); P('porch-front-cottage-620c29', 60, -34, -Math.PI / 2, 1.1); P('two-story-house-40f6dc', 62, -70, -Math.PI / 2, 1.1); P('porch-front-cottage-620c29', -20, -96, 0, 1.1); P('two-storey-family-house-c63c4a', 64, -112, -Math.PI / 2, 1);
  for (const [x, z, s] of [[-34, -30, 1.1], [-30, -60, 1.7], [-6, -62, 1.5], [12, -52, 1.1], [50, -18, 0.9], [51, -52, 1], [50, -90, 1.2], [8, -112, 1.4], [30, -200, 1.8], [10, -180, 1.8], [56, -180, 1.9], [-45, -110, 2], [84, -60, 1.6], [84, -90, 1.8]]) P(R() < 0.5 ? 'broadleaf-oak-997c22' : 'oak-tree-50ee7c', x, z, R() * 6, s);
  for (const z of [-20, -48, -80, -116]) { P('street-tree-0d33f3', 13.4, z, R() * 6, 0.85); P('street-tree-0d33f3', 52, z - 8, R() * 6, 0.85); } for (const z of [-34, -76]) P('street-lamp-136745', 18.2, z, 0, 1);
  P('mailbox-8e36e8', 16.2, -15, -Math.PI / 2, 1.1); P('fire-hydrant-b68b17', 21, -22, 0, 1.2, 0.16); P('family-crossover-suv-42027f', 37.6, -36, 0, 1, -0.35); P('compact-hatchback-386417', 26.8, -62, Math.PI, 1, -0.35);
  for (let i = 0; i < 2; i++) P('wooden-fence-section-d72055', 7 + i * 6.8, -44, 0, 1.1);
  for (let i = 0; i < 26; i++) { const x = -30 + 46 * R(), z = -11 - 9 * R(); if (Math.abs(x - HOME.x - HOME.door) < 3) continue; P('wildflower-68d3a1', x, z, R() * 6, 1); } P('berry-bush-ee4812', 8, -24, 1, 1.5); P('berry-bush-ee4812', 10.5, -29, 2, 1.7);
  for (const [x, z, r, k, c] of [[-120, -330, 120, 0.22, '#7d9a58'], [60, -380, 150, 0.2, '#8aa868'], [220, -330, 110, 0.24, '#7d9a58']]) { const h = add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20), std({ color: c, roughness: 1 }))); h.scale.set(1.3, k, 0.5); h.position.set(x, -4, z); }
  // ---- the recycling bin by the curb, full of flattened boxes
  { const g = w.bin = new THREE.Group(); g.position.set(21.0, 0.16, -9.5); add(g); const bl = std({ color: '#2a78d0', roughness: 0.45 }), cm = std({ map: tex().card, roughness: 0.9 });
    g.add(bx(3.2, 4.0, 3.2, bl, 0, 2.3, 0, 0.18), bx(3.6, 0.45, 3.6, bl, 0, 4.3, 0, 0.15)); const h = new THREE.Group(); h.position.set(0, 4.4, -1.7); h.rotation.x = -0.25; h.add(bx(3.6, 3.4, 0.3, bl, 0, 1.7, 0, 0.12)); g.add(h);
    for (const x of [-1.4, 1.4]) { const c = cyl(0.5, 0.3, std({ color: '#26282c' }), x, 0.45, -1.3); c.rotation.z = Math.PI / 2; g.add(c); }
    for (const [x, z, hh, r] of [[-0.8, 0.2, 3, 0.1], [0, -0.5, 3.6, -0.06], [0.8, 0.5, 2.6, 0.12]]) { const m = bx(1.6, hh, 0.2, cm, x, 4.2, z, 0); m.rotation.z = r; g.add(m); }
    const lo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), std({ map: canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = '#fff6e0'; c.lineWidth = 26; for (let i = 0; i < 3; i++) { c.save(); c.translate(128, 138); c.rotate(i * 2.094); c.beginPath(); c.moveTo(-58, -50); c.lineTo(28, -50); c.stroke(); c.beginPath(); c.moveTo(22, -88); c.lineTo(72, -50); c.lineTo(22, -12); c.fill(); c.restore(); } }), transparent: true, roughness: 0.6 })); lo.position.set(0, 2.4, 1.62); g.add(lo); }
  // ---- the sky
  w.sky = add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uR: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww*vec4(1,1,.99999,1); }', fragmentShader: `varying vec3 d; uniform float uT, uR; float h(vec2 p){ p = floor(p+.5); vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+3.1; a*=.5; } return s; }
    void main(){ vec3 e = normalize(d); float y = max(e.y, 0.); vec3 c = mix(vec3(.86,.72,.52), vec3(.22,.48,.80), smoothstep(0.,.30,y)); c = mix(c, vec3(.08,.26,.60), smoothstep(.25,.9,y)); vec3 rn = mix(vec3(.52,.49,.46), vec3(.27,.30,.36), smoothstep(0.,.5,y)); c = mix(c, rn, uR);
      vec2 p = e.xz/(y+.22)*1.5 + vec2(uT*.012,0.); float f = fb(p+vec2(1.7,.3)), k = smoothstep(.47-.14*uR,.66,f); float lit = clamp((f - fb(p+vec2(.12,-.16)))*3.2+.62, 0., 1.); c = mix(c, mix(mix(vec3(.62,.56,.58), vec3(1.0,.90,.74), lit), mix(vec3(.24,.26,.30), vec3(.52,.50,.48), lit), uR), k*smoothstep(.0,.06,y)); gl_FragColor = vec4(c, 1.); }` }))); w.sky.renderOrder = -10; w.sky.frustumCulled = false; w.sky.userData.noAO = true;
  return w;
}
// ---------------------------------------------------------------- rain: streaks, splash rings on the grass and the roof, drops on the tape
export function rainFX(scene, n = 1500) {
  const mk = (g, m, c) => { const im = new THREE.InstancedMesh(g, m, c); im.frustumCulled = false; im.userData.noAO = true; scene.add(im); return im; }, M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const st = mk(new THREE.BoxGeometry(0.055, 1.7, 0.055), new THREE.MeshBasicMaterial({ color: '#dce6ee', transparent: true, opacity: 0.6, depthWrite: false }), n), ri = mk(new THREE.RingGeometry(0.7, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e6eef2', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), 220);
  const dg = new THREE.SphereGeometry(0.19, 12, 10); { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const k = p.getY(i) / 0.19; p.setXYZ(i, p.getX(i) * (1 - k * 0.7), p.getY(i) * 1.9, p.getZ(i) * (1 - k * 0.7)); } dg.computeVertexNormals(); }
  const dr = mk(dg, std({ color: '#9fd4f4', roughness: 0.08, metalness: 0.2, emissive: '#3c86b8', emissiveIntensity: 0.4 }), 120);
  return { set(t, k, slide, drip) {
    st.visible = ri.visible = k > 0.01; let j = 0;
    if (k > 0.01) {
      for (let i = 0; i < n * k; i++) { const x = -24 + 56 * R1(i), z = -32 + 44 * R1(i + 0.3), y = 32 - ((t * 58 + R1(i + 0.7) * 32) % 32); if (z > 4 || y < (Math.abs(x) < 6.2 && z < 0.6 && z > -9.3 ? TOP : z > 0.6 ? 0.9 : 0)) continue; M.makeTranslation(x, y, z); st.setMatrixAt(j++, M); } st.count = j; st.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 220; i++) { const ph = t * 2.6 + R1(i), c = Math.floor(ph), u = ph - c, s = i * 7.1 + c * 13.3, roof = i % 4 === 0, x = roof ? -5.8 + 11.6 * R1(s) : -18 + 34 * R1(s), z = roof ? -8.8 * R1(s + 1) : 0.4 - 16 * R1(s + 1), inB = !roof && Math.abs(x) < 6.5 && z > -9.4 && z < 0.2, r = inB || (roof && UB.uSog.value > 0.02) || i > 220 * k ? 0.0001 : 0.1 + 0.4 * u; M.compose(v3(x, roof ? TOP + 0.06 : 0.35, z), q, v3(r, r, r)); ri.setMatrixAt(i, M); } ri.instanceMatrix.needsUpdate = true;
    }
    j = 0;
    if (slide > 0) for (let i = 0; i < 44; i++) { const u = (t * (0.55 + 0.3 * R1(i)) + R1(i + 5)) % 1, s = slide * (u > 0.96 ? 0.001 : 1) * (0.7 + 0.6 * R1(i + 2)); const y = lerp(TOP, 0.2, u * u * 0.4 + u * 0.6), z = -0.4 - 8.3 * R1(i + 9), d = y < 5.3 && z < -1.1 && z > -6.3 ? 0.001 : s; M.compose(v3(-HX - 0.16, y, z), q, v3(d * 0.6, d, d)); dr.setMatrixAt(j++, M); }
    if (drip > 0) for (let i = 0; i < 22; i++) { const u = (t * 1.3 + R1(i + 40)) % 1, x = -5 + 10.2 * R1(i + 50), z = -1 - 7 * R1(i + 60); M.compose(v3(x, 16.0 - 7 * u * u, z), q, v3(drip, drip, drip)); dr.setMatrixAt(j++, M); }
    dr.count = j; dr.visible = j > 0; dr.instanceMatrix.needsUpdate = true;
  } };
}
