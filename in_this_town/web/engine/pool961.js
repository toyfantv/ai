// ep961 (remake of Kaikx3D's "Your crush wants to get in the pool with you so you build one", YouTube Short dI8eFsPNYGE): the set kit.
// A backyard cut along z = 0 (the camera looks from +z): the lawn and the house behind, the earth's section below, and the pool in it,
// built up stage by stage. Units: studs (3.4 a metre). The water is engine/water961.js, the machines engine/machines961.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, rng, lerp, clamp } from './core.js';
import { canvasTex } from './props.js';

export const S = 3.4;
export const X0 = -13, X1 = 13, ZB = -13, SH = -4.2, DP = -10, XA = -3, XB = 5, LV = -0.85;   // the pool's inside: ends, back, floors, slope, water line
export const profile = [[X0, 0], [X0, SH], [XA, SH], [XB, DP], [X1, DP], [X1, 0]];
const outer = [[X0 - 1, 0], [X0 - 1, SH - 1], [XA - 0.35, SH - 1], [XB - 0.35, DP - 1], [X1 + 1, DP - 1], [X1 + 1, 0]];
export const floorY = (x) => (x < XA ? SH : x < XB ? lerp(SH, DP, (x - XA) / (XB - XA)) : DP);
export const outerY = (x) => (x < XA ? SH - 1 : x < XB ? lerp(SH - 1, DP - 1, (x - XA) / (XB - XA)) : DP - 1);
export const xAt = (y) => (y >= SH ? X0 : lerp(XA, XB, clamp((y - SH) / (DP - SH))));
export const LEDS = [v3(-9, -2.6, ZB + 0.12), v3(0, -2.8, ZB + 0.12), v3(9, -3.2, ZB + 0.12), v3(X1 - 0.12, -3.2, -6)];
export const TAPX = v3(-4, 0, -17);
const slideC = new THREE.CatmullRomCurve3([v3(17.2, 9.3, -9), v3(15.8, 8.9, -9), v3(14.0, 6.6, -9), v3(12.2, 4.6, -9), v3(10.6, 2.6, -9), v3(9.2, 1.1, -9), v3(8.0, 0.75, -9)]);
export const slideAt = (u) => slideC.getPoint(clamp(u));
export const slideTan = (u) => slideC.getTangent(clamp(u));

const PF = new Map(), IDS = ['backyard-garden-shed-38d79f', 'backyard-barbecue-grill-84d4ef', 'pool-lounger-9c6e46', 'flamingo-pool-float-be0902', 'potted-shrub-43bd21', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'street-tree-0d33f3', 'flower-bed-708e73', 'flowering-magnolia-dd76cb', 'bougainvillea-cb4728', 'shovel-997c4d', 'cafe-parasol-61a313', 'pool-towel-stand-53865f'];
export async function loadSet961() {
  const l = new GLTFLoader();
  await Promise.all(IDS.map(async (id) => PF.set(id, (await l.loadAsync(`/web/assets/polyfork/${id}.glb`)).scene)));
  PF.set('tanker', (await l.loadAsync('/web/assets/models/sf961_tanker/model.glb')).scene);
}
export const shade = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
export const raw = (id) => SkeletonUtils.clone(PF.get(id));
export function pf(id, x = 0, y = 0, z = 0, ry = 0, s = 1) { const m = raw(id); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; return shade(m); }
export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
export function bx(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.06) { const m = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)) : new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function cyl(r, h, mat, x = 0, y = 0, z = 0, r2 = r, n = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function tube(pts, r, mat, n = 60, rs = 12) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15), n, r, rs), mat); m.castShadow = m.receiveShadow = true; return m; }
const wrapT = (t, a = 1, b = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };

const TX = {};
export function texs() {
  if (TX.dirt) return TX;
  const speck = (g, W, H, R, n, cols, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${cols[Math.floor(R() * cols.length)]},${a0 + R() * (a1 - a0)})`; g.beginPath(); g.ellipse(R() * W, R() * H, s0 + R() * (s1 - s0), (s0 + R() * (s1 - s0)) * 0.7, R() * 3, 0, 6.3); g.fill(); } };
  TX.dirt = wrapT(canvasTex(1024, 1024, (g, W, H) => { const R = rng(3); g.fillStyle = '#84603f'; g.fillRect(0, 0, W, H);
    speck(g, W, H, R, 500, ['96,58,30', '150,102,62', '112,72,40'], 0.15, 0.4, 14, 60); speck(g, W, H, R, 2600, ['70,42,22', '172,122,78', '130,86,50'], 0.2, 0.5, 2, 9); speck(g, W, H, R, 130, ['168,150,128', '128,112,96'], 0.6, 0.9, 4, 13);
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(58,34,18,.35)'; g.lineWidth = 1 + R() * 2; let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 40; y += R() * 26; g.lineTo(x, y); } g.stroke(); } }));
  TX.grass = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(5); g.fillStyle = '#6c9a3a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { g.strokeStyle = ['rgba(84,128,44,.6)', 'rgba(134,172,70,.5)', 'rgba(66,104,36,.5)', 'rgba(160,176,84,.35)'][Math.floor(R() * 4)]; g.lineWidth = 1 + R(); const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y - 4 - R() * 9); g.stroke(); } }));
  TX.wood = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(7); for (let p = 0; p < 4; p++) { const c = new THREE.Color('#b0763f').offsetHSL(0, 0, (R() - 0.5) * 0.08); g.fillStyle = '#' + c.getHexString(); g.fillRect(0, p * 128, W, 128);
    for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(88,48,20,${0.1 + R() * 0.22})`; g.lineWidth = 1 + R() * 2; const y = p * 128 + R() * 124; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + (R() - 0.5) * 16, 340, y + (R() - 0.5) * 16, W, y); g.stroke(); } g.fillStyle = 'rgba(40,20,8,.75)'; g.fillRect(0, p * 128, W, 4); } }));
  TX.roof = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(9); g.fillStyle = '#7a2d16'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) { const x = c * 64 + (r % 2) * 32, y = r * 64, col = new THREE.Color('#c9552a').offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.1), gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#' + col.clone().multiplyScalar(0.55).getHexString()); gr.addColorStop(1, '#' + col.getHexString()); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 2, y + 1, 60, 62, [2, 2, 22, 22]); g.fill(); } }));
  TX.brick = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(11); g.fillStyle = '#bda992'; g.fillRect(0, 0, W, H); for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const col = new THREE.Color('#a4553c').offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.1, (R() - 0.5) * 0.12); g.fillStyle = '#' + col.getHexString(); g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } speck(g, W, H, R, 1500, ['60,30,20', '220,190,160'], 0.05, 0.16, 1, 3); }));
  TX.stucco = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(13); g.fillStyle = '#e6d3b0'; g.fillRect(0, 0, W, H); speck(g, W, H, R, 4000, ['200,178,140', '248,234,208', '180,160,126'], 0.1, 0.3, 1, 5); }));
  TX.stone = wrapT(canvasTex(512, 256, (g, W, H) => { const R = rng(15); g.fillStyle = '#d8c5a4'; g.fillRect(0, 0, W, H); speck(g, W, H, R, 1400, ['150,130,100', '245,232,210', '190,170,138'], 0.15, 0.35, 1, 6); }));
  TX.conc = wrapT(canvasTex(512, 512, (g, W, H) => { const R = rng(17); g.fillStyle = '#9a958c'; g.fillRect(0, 0, W, H); speck(g, W, H, R, 300, ['120,116,108', '176,170,160'], 0.1, 0.25, 10, 50); speck(g, W, H, R, 3500, ['90,86,80', '200,195,186'], 0.15, 0.4, 1, 4); }));
  return TX;
}
const rep = (t, a, b) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };

// the liner's uniforms: mode 0 = wooden formwork, 1 = concrete; how far (world x) the formwork, plaster and tiles have got; the pour's height
export const LU = { uWood: { value: -99 }, uPl: { value: -99 }, uTi: { value: -99 }, uRise: { value: -99 }, uMode: { value: 0 } };
function linerMat() {
  const T = texs(), m = std({ color: '#ffffff', roughness: 0.9, map: T.conc, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LU, { tWood: { value: T.wood } });
    s.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix*vec4(transformed,1.)).xyz; vWn = normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = 'varying vec3 vWp; varying vec3 vWn; uniform float uWood, uPl, uTi, uMode; uniform sampler2D tWood; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.99,78.23)))*43758.5); }\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 q = abs(vWn.x) > .7 ? vWp.zy : abs(vWn.z) > .7 ? vWp.xy : vWp.xz*vec2(1.15,1.);
      vec3 cc = texture2D(map, q/7.).rgb; float rg = .92;
      if (uMode < .5) { if (vWp.x > uWood) discard; vec3 wd = texture2D(tWood, q/6.).rgb; cc = wd*1.2; }
      else { vec2 c = floor(q/.8), f = fract(q/.8); float r = hh(c);
        float pl = smoothstep(.0,.25, uPl - vWp.x + 1.2*sin(vWp.y*1.7+vWp.z*1.3)); cc = mix(cc, vec3(.86,.82,.74)*(.96+.06*hh(floor(q*3.))), pl);
        if (vWp.x + (r - .5)*2.4 < uTi) {
          float band = step(-1.0, vWp.y); vec3 a = mix(vec3(.10,.40,.66), vec3(.20,.55,.80), r); a = mix(a, r < .45 ? vec3(.02,.09,.34) : r < .8 ? vec3(.04,.18,.48) : vec3(.14,.40,.72), band);
          vec2 fw = fwidth(q/.8); vec2 gr = smoothstep(vec2(.035)-fw, vec2(.035)+fw, f)*smoothstep(vec2(.035)-fw, vec2(.035)+fw, 1.-f); float g = gr.x*gr.y; g = mix(g, .93, clamp(max(fw.x,fw.y)*2.-.3, 0., 1.));
          cc = mix(vec3(.70,.80,.84), a*(.92+.16*hh(c+3.)), g); rg = mix(.85, .5, g); } }
      diffuseColor.rgb *= cc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rg;');
  };
  m.customProgramCacheKey = () => 'liner961'; return m;
}

// a house: front wall at z = 0 facing +z, w x h x d, gable roof with its ridge along x
export function house(w, h, d, o = {}) {
  const T = texs(), g = new THREE.Group(), tl = o.brick ? 5 : 12, base = o.brick ? T.brick : T.stucco, white = std({ color: '#f4ecdc', roughness: 0.5 }), glass = std({ color: '#43617a', roughness: 0.08, metalness: 0.3, emissive: '#ffb35a', emissiveIntensity: 0 }); g.glass = glass;
  const sh = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map((p) => new THREE.Vector2(...p))), q0 = o.open;
  if (q0) sh.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(q0.x + a * q0.w / 2, q0.y + b * q0.h / 2))));
  const front = new THREE.Mesh(new THREE.ShapeGeometry(sh), std({ map: rep(base, 1 / tl, 1 / tl), roughness: 0.92 })); front.receiveShadow = front.castShadow = true; g.add(front);
  const side = std({ map: rep(base, d / tl, h / tl), roughness: 0.92 }); for (const s of [-1, 1]) g.add(bx(0.3, h, d, side, s * (w / 2 - 0.15), h / 2, -d / 2, 0));
  g.add(bx(w, h, 0.3, side, 0, h / 2, -d, 0));
  const rh = o.rh ?? d * 0.34, ov = 1.3, sl = Math.hypot(d / 2 + ov, rh), roofM = std({ map: rep(T.roof, w / 7, sl / 7), roughness: 0.75 });
  for (const s of [1, -1]) { const p = bx(w + 2 * ov, 0.35, sl + 0.2, roofM, 0, h + rh / 2 - 0.1, -d / 2 + s * (d / 4 + ov / 2), 0); p.rotation.x = s * Math.atan2(rh, d / 2 + ov); g.add(p); }
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh - 0.3)])), std({ color: o.brick ? '#9a543c' : '#dcc6a0', side: THREE.DoubleSide })); t.rotation.y = Math.PI / 2; t.position.set(s * (w / 2 - 0.1), h, -d / 2); g.add(t); }
  g.add(bx(w + 2 * ov, 0.55, 0.5, white, 0, h - 0.5, ov + 0.1), cyl(0.16, h, white, w / 2 - 0.6, h / 2, 0.25));
  const win = (q, open) => { const f = new THREE.Group(); f.position.set(q.x, q.y, 0.1);
    for (const [bw, bh, x, y] of [[q.w + 0.5, 0.3, 0, q.h / 2], [q.w + 0.9, 0.4, 0, -q.h / 2], [0.3, q.h, q.w / 2, 0], [0.3, q.h, -q.w / 2, 0]]) f.add(bx(bw, bh, 0.5, white, x, y, 0));
    if (!open) f.add(bx(q.w, q.h, 0.06, glass, 0, 0, -0.04, 0), bx(0.14, q.h, 0.2, white, 0, 0, 0.08), bx(q.w, 0.14, 0.2, white, 0, q.h * 0.12, 0.08)); g.add(f); };
  (o.wins || []).forEach((q) => win(q)); if (q0) { win(q0, true); g.add(bx(q0.w + 4, q0.h + 4, 0.2, std({ color: '#c9a878', emissive: '#7a4a20', emissiveIntensity: 0.35 }), q0.x, q0.y, -4, 0)); }
  if (o.door != null) { const dm = std({ color: '#5fae9e', roughness: 0.5 }); g.add(bx(4.0, 8.2, 0.4, white, o.door, 4.1, 0.1), bx(3.4, 7.8, 0.5, dm, o.door, 3.9, 0.15)); for (const y of [2.1, 5.6]) g.add(bx(2.4, 2.5, 0.1, std({ color: '#539c8d' }), o.door, y, 0.45)); g.add(cyl(0.18, 0.3, std({ color: '#d9b060', metalness: 0.8, roughness: 0.3 }), o.door + 1.3, 3.9, 0.6), bx(6, 0.5, 3, std({ map: T.stone }), o.door, 0.25, 1.5)); }
  return g;
}

export function world(scene) {
  const T = texs(), w = {}, R = rng(21), add = (m) => { scene.add(m); return m; };
  // ---- the earth: the cut face with the hole in it, the lawn round the hole, the hole's dirt walls ----
  const dirtM = std({ map: T.dirt, roughness: 1, color: '#e8dccc' });   // the cut: dark topsoil, then bands of clay and sand
  dirtM.onBeforeCompile = (s) => { s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWp;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float yy = vWp.y + .5*sin(vWp.x*.23) + .25*sin(vWp.x*.71+1.) + .1*sin(vWp.x*2.3); vec3 bd = vec3(1.); bd = mix(bd, vec3(.66,.60,.56), smoothstep(-2.1,-1.6,yy)); bd = mix(bd, vec3(1.22,1.12,.92), smoothstep(-7.4,-7.0,yy)*(1.-smoothstep(-5.6,-5.2,yy))); bd = mix(bd, vec3(.84,.78,.75), smoothstep(-13.5,-13.,yy)*(1.-smoothstep(-11.2,-10.8,yy))); bd = mix(bd, vec3(1.12,1.1,1.06), 1.-smoothstep(-19.,-18.4,yy)); diffuseColor.rgb *= bd;'); };
  { const pts = [[-90, 0], [-90, -80], [90, -80], [90, 0], ...outer.slice().reverse()].map((p) => new THREE.Vector2(...p)), g = new THREE.ShapeGeometry(new THREE.Shape(pts)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 17, uv.getY(i) / 17); w.cut = add(new THREE.Mesh(g, dirtM)); w.cut.receiveShadow = true; }
  const grassM = std({ map: T.grass, roughness: 0.95 });
  for (const [x0, x1, z0, z1] of [[-90, X0 - 1, -130, 0], [X1 + 1, 90, -130, 0], [X0 - 1, X1 + 1, -130, ZB - 1]]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), grassM)), uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 9, (z0 + uv.getY(i) * (z1 - z0)) / 9); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; }
  const hw = std({ map: rep(T.dirt, 1.2, 0.7), color: '#c79a78', roughness: 1, side: THREE.DoubleSide });
  for (const s of [X0 - 1, X1 + 1]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(14, 12), hw)); m.rotation.y = Math.PI / 2; m.position.set(s, -6, -7); m.receiveShadow = true; }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(28, 12), hw)); m.position.set(0, -6, ZB - 1); m.receiveShadow = true; }
  // the soil still in the hole: its top a heightfield, its front on the cut
  { const N = 70, NZ = 12, g = new THREE.PlaneGeometry(1, 1, N, NZ), gf = new THREE.PlaneGeometry(1, 1, N, 1); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const top = add(new THREE.Mesh(g, std({ map: T.dirt, vertexColors: true, roughness: 1, side: THREE.DoubleSide }))), fr = add(new THREE.Mesh(gf, dirtM)); top.receiveShadow = fr.receiveShadow = true; top.castShadow = true; top.frustumCulled = fr.frustumCulled = false; const C = new THREE.Color(), green = new THREE.Color('#8fe05a'), brown = new THREE.Color('#d6aa86');
    w.soil = { set(f) { top.visible = fr.visible = !!f; if (!f) return; const p = g.attributes.position, u = g.attributes.uv, c = g.attributes.color, q = gf.attributes.position, u2 = gf.attributes.uv;
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, x = lerp(X0 - 1, X1 + 1, i / N), z = lerp(ZB - 1, 0.03, j / NZ), y = f(x, z); p.setXYZ(k, x, y + (j === NZ ? 0.0 : 0), z); u.setXY(k, x / 17, z / 17); C.copy(y > -0.06 ? green : brown); c.setXYZ(k, C.r, C.g, C.b); }
      for (let i = 0; i <= N; i++) { const x = lerp(X0 - 1, X1 + 1, i / N), y = f(x, 0), y2 = Math.min(y, outerY(x)) - 0.4; q.setXYZ(i, x, y, 0.004); q.setXYZ(i + N + 1, x, y2, 0.004); u2.setXY(i, x / 17, y / 17); u2.setXY(i + N + 1, x / 17, y2 / 17); }
      p.needsUpdate = u.needsUpdate = c.needsUpdate = q.needsUpdate = u2.needsUpdate = true; g.computeVertexNormals(); gf.computeVertexNormals(); } }; }
  // ---- the pool: the inside (liner) and the concrete's section ----
  { const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), pr = profile;
    for (let i = 0; i < pr.length - 1; i++) { const [x0, y0] = pr[i], [x1, y1] = pr[i + 1]; quad([x0, y0, 0], [x1, y1, 0], [x1, y1, ZB], [x0, y0, ZB]); }
    const bg = new THREE.ShapeGeometry(new THREE.Shape(pr.map((p) => new THREE.Vector2(...p)))).toNonIndexed(), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) pos.push(bp.getX(i), bp.getY(i), ZB);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
    w.liner = add(new THREE.Mesh(g, linerMat())); w.liner.receiveShadow = true;
    const sec = new THREE.Shape([...outer, ...profile.slice().reverse()].map((p) => new THREE.Vector2(...p))), cm = std({ map: rep(T.conc, 0.14, 0.14), roughness: 0.95, color: '#cfc6b8' });
    cm.onBeforeCompile = (s) => { s.uniforms.uRise = LU.uRise; s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWp; uniform float uRise;\n' + s.fragmentShader.replace('void main() {', 'void main() { if (vWp.y > uRise + .12*sin(vWp.x*2.)) discard;'); };
    w.sec = add(new THREE.Mesh(new THREE.ShapeGeometry(sec), cm)); w.sec.position.z = 0.008; w.sec.receiveShadow = true; }
  // the coping (stone slabs round the rim)
  w.coping = add(new THREE.Group()); { const m = std({ map: T.stone, roughness: 0.8 }); const run = (x0, z0, x1, z1, n) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, al = Math.abs(x1 - x0) > 1, L = (al ? Math.abs(x1 - x0) : Math.abs(z1 - z0)) / n - 0.05; w.coping.add(bx(al ? L : 1.5, 0.32, al ? 1.5 : L, m, lerp(x0, x1, a), 0.1, lerp(z0, z1, a), 0.05)); } }; run(X0 - 1.4, ZB - 0.65, X1 + 1.4, ZB - 0.65, 12); run(X0 - 0.65, ZB + 0.1, X0 - 0.65, 0, 6); run(X1 + 0.65, ZB + 0.1, X1 + 0.65, 0, 6); }
  // the rebar cage between the formwork and the earth, seen on the cut
  w.rebar = add(new THREE.Group()); { const m = std({ color: '#a8623a', metalness: 0.5, roughness: 0.5 }), mid = profile.map((p, i) => [(p[0] + outer[i][0]) / 2, (p[1] + outer[i][1]) / 2]);
    for (let i = 0; i < mid.length - 1; i++) { const a = v3(mid[i][0], mid[i][1], 0), b = v3(mid[i + 1][0], mid[i + 1][1], 0), n = Math.ceil(a.distanceTo(b) / 0.9), d = b.clone().sub(a).normalize(), nn = v3(-d.y, d.x, 0).multiplyScalar(0.46);
      for (let k = 0; k < n; k++) { const p = a.clone().lerp(b, k / n), q = a.clone().lerp(b, (k + 1) / n), g = new THREE.Group(); for (const z of [0.1, -1.4]) g.add(tube([p.clone().setZ(z), q.clone().setZ(z)], 0.09, m, 2, 6)); g.add(tube([p.clone().add(nn).setZ(0.1), p.clone().sub(nn).setZ(0.1)], 0.08, m, 2, 6), tube([p.clone().setZ(0.16), p.clone().setZ(-12)], 0.07, m, 2, 6)); w.rebar.add(g); } } }
  w.form = add(new THREE.Group()); { const m = std({ map: T.wood, color: '#e8c89a' }); for (const [x, y] of [[-11, -1.2], [-6, -1.2], [1, -1.6], [7, -1.6], [12, -1.6]]) w.form.add(bx(0.35, 0.5, 12, m, x, y, -6.9)); w.form.add(bx(26, 0.4, 0.4, m, 0, -1.4, -10)); }
  // ---- LED lamps, the skimmer, the steps and rails ----
  w.ledM = std({ color: '#f4f8f8', emissive: '#bff4ff', emissiveIntensity: 0, roughness: 0.3 }); w.leds = add(new THREE.Group());
  LEDS.forEach((p, i) => { const g = new THREE.Group(), d = cyl(0.5, 0.12, w.ledM), r = cyl(0.62, 0.08, std({ color: '#d8dde0', metalness: 0.8, roughness: 0.25 })); d.rotation.x = r.rotation.x = Math.PI / 2; d.position.z = 0.03; g.add(d, r); g.position.copy(p); if (i === 3) g.rotation.y = -Math.PI / 2; w.leds.add(g); });
  w.ledL = [[-8, -2.2], [1, -3], [9, -4]].map(([x, y]) => { const l = new THREE.PointLight('#a6ecec', 0, 22, 1.6); l.position.set(x, y, -7); add(l); return l; });
  w.skim = add(new THREE.Group()); w.skim.add(bx(2.0, 1.1, 0.2, std({ color: '#f2f0ea', roughness: 0.4 }), 3, -0.75, ZB + 0.08), bx(1.5, 0.6, 0.24, std({ color: '#1c2a36' }), 3, -0.8, ZB + 0.09));
  w.steps = add(new THREE.Group()); { const m = std({ color: '#7fb9d8', roughness: 0.35 }); for (let i = 0; i < 4; i++) { const ty = -1.0 - i * 0.85; w.steps.add(bx(1.5, ty - SH, 5, m, X0 + 0.75 + i * 1.45, (ty + SH) / 2, -4.2, 0.05)); }
    const st = std({ color: '#e6eaec', metalness: 0.95, roughness: 0.14 }); for (const z of [-1.5, -6.9]) w.steps.add(tube([v3(X0 - 1.6, 0.1, z), v3(X0 - 1.6, 2.6, z), v3(X0 - 1.1, 3.1, z), v3(X0 + 0.2, 3.0, z), v3(X0 + 5.6, -1.2, z), v3(X0 + 5.8, SH + 0.1, z)], 0.14, st)); }
  // ---- the deck: boards that go down one after another ----
  w.deck = add(new THREE.Group()); { const mats = [0, 1, 2].map((i) => { const m = std({ map: rep(T.wood, 1, 0.25), color: ['#d98f56', '#c87f48', '#e09c64'][i], roughness: 0.6 }); m.map.offset.y = i * 0.25; return m; }); let k = 0; const pl = (L, x, z) => w.deck.add(bx(L, 0.36, 0.95, mats[k++ % 3], x, 0.24, z, 0.05));
    for (let z = -0.5; z > -14; z -= 1) { pl(9.4, -19.2, z); pl(6, 17.4, z); } for (let z = -14.95; z > -23; z -= 1) pl(44.4, -1.7, z); }
  // ---- sand filter, pump, pipes; the heat pump ----
  w.filter = add(new THREE.Group()); { const bl = std({ color: '#3f7fb5', roughness: 0.35 }), dk = std({ color: '#2b3238', roughness: 0.6 }), pv = std({ color: '#f4f1e8', roughness: 0.4 }); w.filter.position.set(-19.5, 0, -7.5); w.filter.add(bx(6, 0.9, 4, std({ map: T.conc }), 0.4, 0.2, 0));
    w.filter.add(shade(new THREE.Mesh(new THREE.LatheGeometry([[0, 0.6], [1.25, 0.65], [1.5, 1.1], [1.55, 3.3], [1.3, 4.1], [0.7, 4.55], [0, 4.6]].map((p) => new THREE.Vector2(...p)), 40), bl))); w.filter.add(cyl(0.55, 0.5, dk, 0, 4.8, 0), cyl(0.9, 0.16, dk, 0, 5.1, 0));
    for (const y of [1.15, 3.3]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.07, 10, 40), dk); r.rotation.x = Math.PI / 2; r.position.y = y; w.filter.add(r); }
    const pu = cyl(0.65, 1.9, bl, 2.6, 1.4, 0.2); pu.rotation.z = Math.PI / 2; w.filter.add(pu, bx(1.4, 0.3, 1.2, dk, 2.6, 0.75, 0.2));
    w.filter.add(tube([v3(0.5, 4.8, 0), v3(1.6, 4.8, 0.3), v3(2.2, 3.4, 0.3), v3(2.2, 1.6, 0.2)], 0.2, pv), tube([v3(3.5, 1.4, 0.2), v3(4.1, 1.4, 0.4), v3(4.1, 0.2, 0.4)], 0.2, pv), tube([v3(-0.5, 4.8, 0), v3(-1.7, 4.8, 0.4), v3(-1.7, 0.2, 0.4)], 0.2, pv)); shade(w.filter); }
  w.pipes = add(new THREE.Group()); { const pv = std({ color: '#f6f3ea', roughness: 0.35 }); for (const [x0, y] of [[-21.2, -2.0], [-15.4, -3.4]]) { w.pipes.add(tube([v3(x0, 0, -0.1), v3(x0, y + 0.3, -0.1), v3(x0 + 0.3, y, 0.12), v3(X0 - 0.1, y, 0.12)], 0.22, pv)); const c = cyl(0.32, 0.4, pv, X0 - 0.95, y, 0.12); c.rotation.z = Math.PI / 2; w.pipes.add(c); } }
  w.heat = add(new THREE.Group()); { const wh = std({ color: '#f1eadb', roughness: 0.45 }), dk = std({ color: '#23282c' }); w.heat.position.set(-27, 0, -12.5); w.heat.add(bx(5, 4.2, 2, wh, 0, 2.6, 0, 0.2), bx(5.6, 0.9, 2.6, std({ map: T.conc }), 0, 0.15, 0)); const ring = cyl(1.65, 0.1, dk, -0.6, 2.6, 1.0, 1.65, 40); ring.rotation.x = Math.PI / 2; w.heat.add(ring); w.fan = new THREE.Group(); w.fan.position.set(-0.6, 2.6, 1.08);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2; p.add(bx(0.55, 1.35, 0.05, std({ color: '#5c6670' }), 0, 0.75, 0)); w.fan.add(p); } w.heat.add(w.fan); for (let i = 1; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(i * 0.4, 0.035, 6, 40), wh); t.position.set(-0.6, 2.6, 1.16); w.heat.add(t); } for (let i = 0; i < 6; i++) w.heat.add(bx(0.9, 0.1, 0.06, dk, 1.75, 1.8 + i * 0.35, 1.02)); }
  // ---- the pergola and its sail; the fence; the slide ----
  const wm = std({ map: T.wood, color: '#b87246', roughness: 0.7 });
  w.perg = add(new THREE.Group()); { w.perg.position.set(5, 0.4, 0); w.posts = []; w.beams = []; for (const x of [-7, 7]) for (const z of [-15.6, -21.8]) { const b = bx(0.8, 9.6, 0.8, wm, x, 4.8, z); w.perg.add(b); w.posts.push(b); } for (const z of [-15.6, -21.8]) w.beams.push(bx(16, 0.7, 0.5, wm, 0, 9.4, z)); for (let i = 0; i < 8; i++) w.beams.push(bx(0.35, 0.6, 8.2, wm, -7 + i * 2, 10.0, -18.7)); w.perg.add(...w.beams);
    const g = new THREE.PlaneGeometry(14, 6.6, 24, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 7, y = p.getY(i) / 3.3; p.setZ(i, -0.45 * (1 - x * x) * (1 - y * y) + 0.3 * x * y); } g.computeVertexNormals(); w.sail = new THREE.Mesh(g, std({ color: '#fff3dc', side: THREE.DoubleSide, roughness: 0.9, emissive: '#5a4020', emissiveIntensity: 0.25 })); w.sail.rotation.x = -Math.PI / 2; w.sail.position.set(0, 10.75, -18.7); w.sail.castShadow = w.sail.receiveShadow = true; w.perg.add(w.sail); }
  w.fence = add(new THREE.Group()); { const m = [0, 1].map((i) => std({ map: T.wood, color: i ? '#a9683c' : '#b8754a' })); for (let i = 0; i < 24; i++) w.fence.add(bx(0.4, 10, 1.46, m[i % 2], 21.6, 5, -0.9 - i * 1.5, 0.05)); }
  w.slide = add(new THREE.Group()); { for (const x of [16.6, 20]) for (const z of [-7.0, -11]) w.slide.add(bx(0.6, 11, 0.6, wm, x, 5.9, z)); w.slide.add(bx(4.2, 0.5, 4.6, wm, 18.3, 8.8, -9)); for (const z of [-7.0, -11]) w.slide.add(bx(3.6, 0.35, 0.35, wm, 18.3, 11, z)); for (let i = 0; i < 8; i++) w.slide.add(bx(0.35, 0.25, 3.6, wm, 20.3, 1 + i, -9));
    const n = 60, nu = 16, pos = [], idx = []; for (let i = 0; i <= n; i++) { const p = slideC.getPoint(i / n), t = slideC.getTangent(i / n), nn = v3(t.y, -t.x, 0); for (let j = 0; j <= nu; j++) { const a = Math.PI * (j / nu), z = -Math.cos(a) * 1.35, h = (1 - Math.sin(a)) * 1.15; pos.push(p.x + nn.x * h, p.y + nn.y * h, p.z + z); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); w.slide.add(shade(new THREE.Mesh(g, std({ color: '#2f8fd6', roughness: 0.25, side: THREE.DoubleSide })))); for (const j of [0, nu]) { const pts = []; for (let i = 0; i <= n; i += 2) { const k = (i * (nu + 1) + j) * 3; pts.push(v3(pos[k], pos[k + 1], pos[k + 2])); } w.slide.add(tube(pts, 0.16, std({ color: '#ffc93a', roughness: 0.4 }), 80)); } }
  // ---- houses, garden ----
  w.home = add(house(46, 11.5, 20, { door: -9, wins: [{ x: -17, y: 6.2, w: 5, h: 4.6 }, { x: -1, y: 6.2, w: 5, h: 4.6 }, { x: 8, y: 6.2, w: 5, h: 4.6 }, { x: 16.5, y: 6.2, w: 4, h: 4.6 }], rh: 9 })); w.home.position.set(-6, 0, -44);
  w.nb = add(house(24, 20, 22, { brick: true, open: { x: -6.5, y: 13.2, w: 4.8, h: 5 }, wins: [{ x: 4, y: 13.2, w: 4.4, h: 5 }, { x: 4, y: 4.6, w: 4.4, h: 4.6 }], rh: 8 })); w.nb.position.set(37, 0, -16);
  for (const [x, z, s] of [[-44, -70, 1.2], [-30, -80, 1.6], [-8, -86, 1.3], [16, -82, 1.5], [34, -72, 1.4], [60, -60, 1.6], [-58, -50, 1.5]]) add(pf(R() < 0.5 ? 'broadleaf-oak-997c22' : 'oak-tree-50ee7c', x, 0, z, R() * 6, s));
  add(pf('flowering-magnolia-dd76cb', -36, 0, -32, 1, 0.9)); add(pf('street-tree-0d33f3', 21, 0, -40, 1, 0.8)); add(pf('bougainvillea-cb4728', -28, 0, -42, 0, 0.8));
  add(pf('backyard-garden-shed-38d79f', -29.5, 0, -28, 0.25, 0.8)); add(pf('backyard-barbecue-grill-84d4ef', -11, 0, -33, 0.3, 1)); for (const x of [-21, -6.5, 6, 14]) add(pf('potted-shrub-43bd21', x, 0, -41.5, x, 0.8)); for (const x of [-24, -2, 3]) add(pf('flower-bed-708e73', x, 0, -40.5, x, 0.45));
  w.lounge = add(new THREE.Group()); w.lounge.add(pf('pool-lounger-9c6e46', -11.4, 0.42, -19, 0.2, 1), pf('cafe-parasol-61a313', -14.2, 0.42, -20.5, 0, 1), pf('pool-towel-stand-53865f', -18.5, 0.42, -20, 0.4, 0.8));
  w.float = add(pf('flamingo-pool-float-be0902', 7, LV, -5, 2.6, 0.75));
  { const m = std({ map: T.wood, color: '#8a5634' }); for (let i = 0; i < 30; i++) { if (i > 24) add(bx(0.3, 4.6, 1.3, m, 23.2, 2.3, -1 - i * 1.4)); w.low = w.low || add(new THREE.Group()); if (i <= 24) w.low.add(bx(0.3, 4.6, 1.3, m, 23.2, 2.3, -1 - i * 1.4)); add(bx(0.3, 4.6, 1.3, m, -35, 2.3, -1 - i * 1.4)); } }
  // grass blades (three sets: the pool's own ground, the deck's, the rest)
  const blade = new THREE.ConeGeometry(0.045, 0.6, 3); blade.translate(0, 0.3, 0); const sets = { pool: [], deck: [], rest: [] };
  for (let i = 0; i < 70000; i++) { const x = lerp(-34, 23, R()), z = -Math.pow(R(), 1.5) * 43, wet = Math.hypot((x + 16.6) / 2.3, (z + 3) / 1.5) < 1; if (wet) continue; const inP = x > X0 - 1.6 && x < X1 + 1.6 && z > ZB - 1.6, inD = x > -24.2 && x < 20.6 && z > -23.6; (inP ? sets.pool : inD ? sets.deck : sets.rest).push([x, z]); }
  w.lawn = add(new THREE.Mesh(new THREE.PlaneGeometry(28, 14).rotateX(-Math.PI / 2), std({ map: rep(T.grass, 28 / 9, 14 / 9), roughness: 0.95 }))); w.lawn.position.set(0, 0.012, ZB / 2 - 0.5); w.lawn.receiveShadow = true; w.grass = {}; const O = new THREE.Object3D(), C = new THREE.Color(); for (const [k, l] of Object.entries(sets)) { const im = new THREE.InstancedMesh(blade, std({ roughness: 0.9 }), l.length); l.forEach(([x, z], i) => { O.position.set(x, -0.03, z); O.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); O.scale.set(1, 0.4 + R() * 0.5, 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, C.set(['#79a83c', '#8dbb4a', '#679434', '#a7bf58'][Math.floor(R() * 4)])); }); im.receiveShadow = true; im.frustumCulled = false; w.grass[k] = add(im); }
  // the garden tap, its hose and reel
  w.hose = add(new THREE.Group()); { const gr = std({ color: '#3f9a5c', roughness: 0.5 }), br = std({ color: '#d9a445', metalness: 0.85, roughness: 0.3 }); w.hose.add(bx(0.6, 4, 0.6, std({ map: T.wood, color: '#8a5634' }), TAPX.x, 2, TAPX.z)); const s = cyl(0.16, 1, br, TAPX.x, 3.3, TAPX.z + 0.6); s.rotation.x = Math.PI / 2; w.hose.add(s, cyl(0.14, 0.5, br, TAPX.x, 3.05, TAPX.z + 1.05), bx(0.8, 0.1, 0.16, br, TAPX.x, 3.75, TAPX.z + 0.6));
    w.hose.add(tube([v3(TAPX.x, 2.9, TAPX.z + 1.05), v3(TAPX.x + 0.1, 0.8, TAPX.z + 1.3), v3(TAPX.x + 1.5, 0.25, TAPX.z + 1.9), v3(5, 0.25, TAPX.z + 2.4), v3(8, 0.5, -14.6), v3(8.3, 0.55, -13.2), v3(8.3, 0.3, -12.75)], 0.16, gr, 90)); const reel = new THREE.Group(); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.17, 10, 36), gr); t.position.x = i * 0.3; t.rotation.y = Math.PI / 2; reel.add(t); } for (const x of [-0.3, 1.5]) { const d = cyl(1.25, 0.1, std({ color: '#2f7d4a' })); d.rotation.z = Math.PI / 2; d.position.x = x; reel.add(d); } reel.position.set(TAPX.x + 1.8, 1.25, TAPX.z + 0.2); w.hose.add(shade(reel)); }
  w.outline = add(new THREE.Group()); { const m = std({ color: '#fffaf0', emissive: '#807860', emissiveIntensity: 0.5 }); w.outline.add(bx(26, 0.1, 0.35, m, 0, 0.12, ZB, 0), bx(0.35, 0.1, 13, m, X0, 0.12, ZB / 2, 0), bx(0.35, 0.1, 13, m, X1, 0.12, ZB / 2, 0)); for (const [x, z] of [[X0, ZB], [X1, ZB], [X0, -0.6], [X1, -0.6]]) w.outline.add(bx(0.3, 2.2, 0.3, wm, x, 1.1, z)); }
  // string lights (night)
  w.bulbM = std({ color: '#ffe2a8', emissive: '#ffb04a', emissiveIntensity: 0 }); w.string = add(new THREE.Group());
  for (const [a, b] of [[v3(-24, 10.5, -41), v3(-2, 10.8, -15.2)], [v3(12.5, 10.8, -15.2), v3(21.4, 10.4, -2)], [v3(21.4, 10.4, -2), v3(21.4, 10.4, -36)], [v3(-2, 10.8, -15.2), v3(12.5, 10.8, -15.2)], [v3(-28, 11, -18), v3(-2, 10.8, -15.2)]]) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, p = a.clone().lerp(b, u); p.y -= 4 * u * (1 - u) * 1.5; pts.push(p); if (i < 12) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), w.bulbM); s.position.copy(p).y -= 0.3; w.string.add(s); } } w.string.add(tube(pts, 0.04, std({ color: '#2a2018' }), 40, 5)); }
  w.nightL = [[-6, 9, -16], [14, 8.5, -13], [-20, 8, -10], [-4.8, 8, 7]].map((p) => { const l = new THREE.PointLight('#ffae5c', 0, 46, 1.5); l.position.set(...p); add(l); return l; });
  // the sky: a dome with clouds, stars at night
  w.sky = add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uN: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww*vec4(1,1,.99999,1); }', fragmentShader: `varying vec3 d; uniform float uT, uN; float h(vec2 p){ p = floor(p+.5); vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+3.1; a*=.5; } return s; }
    void main(){ vec3 e = normalize(d); float y = max(e.y, 0.); vec3 c = mix(vec3(.86,.70,.48), vec3(.22,.48,.80), smoothstep(0.,.30,y)); c = mix(c, vec3(.08,.26,.60), smoothstep(.25,.9,y));
      vec2 p = e.xz/(y+.22)*1.5 + vec2(uT*.012,0.); float f = fb(p+vec2(1.7,.3)), k = smoothstep(.47,.66,f); float lit = clamp((f - fb(p+vec2(.12,-.16)))*3.2+.62, 0., 1.); c = mix(c, mix(vec3(.62,.56,.58), vec3(1.0,.90,.74), lit), k*smoothstep(.0,.06,y));
      vec3 ni = mix(vec3(.16,.09,.12), vec3(.018,.03,.085), smoothstep(0.,.35,y)); vec3 g = floor(e*230.); float s = fract(sin(dot(g,vec3(12.9,78.2,45.1)))*43758.5); ni += step(.997,s)*vec3(.9,.85,.7)*(.6+.4*sin(uT*3.+s*90.))*(1.-k); ni = mix(ni, vec3(.06,.06,.11), k*.6);
      gl_FragColor = vec4(mix(c, ni, uN), 1.); }` }))); w.sky.renderOrder = -10; w.sky.frustumCulled = false; w.sky.userData.noAO = true;
  return w;
}
