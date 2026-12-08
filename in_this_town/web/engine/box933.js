// ep933's set kit (remake of Pile To Palace t081mEnZIho "How a Giant Cardboard Box Becomes a House"): the cardboard house, its props.
// Studs (3.4 a metre). The house is cut open along z = 0 (the camera looks from +z): x +-HX, two boxes BH tall, z -BD..0.
// The street around it is engine/street933.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, rng, lerp, clamp } from './core.js';
import { canvasTex } from './props.js';
import { std, bx, cyl, shade } from './pool961.js';

export const HX = 6, BH = 8.6, BD = 9, T = 0.4, F1 = 0.3, F2 = BH + 0.35, TOP = BH * 2;       // half width, box height, depth, wall, floors, roof
export const HO = { x0: -2.6, x1: HX - T, z: -4.2 };                                            // the hole in the ceiling (z..0)
export const WIN = [{ x0: -0.8, x1: 2.2, y0: 11.5, y1: 14.5 }, { x0: -4.4, x1: -1.4, y0: 11.5, y1: 14.5 }];   // the windows in the upper back wall
export const DOOR = { y1: 5, z0: -6, z1: -1.4 };
export const SC = { n: 6, x0: -2.2, w: 1.3, h: (F2 - F1) / 6, z0: -3.9, z1: -0.5 };              // the shoe box stairs
export const stepX = (i) => SC.x0 + SC.w * (i + 0.5), stepY = (i) => F1 + SC.h * (i + 1);
export const UB = { uBx: { value: 0 }, uDark: { value: 1 }, uSog: { value: 0 }, uWet: { value: 0 } };
export const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// inside the house uDark dims everything; sog: the soggy walls bulge and sag (cardboard, tape)
export function patch(m, sog = false) {
  if (m.userData.p933) return m; m.userData.p933 = 1;
  const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), prev = m.onBeforeCompile, pk = own ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    if (own) prev.call(m, s, r); Object.assign(s.uniforms, UB);
    s.vertexShader = 'varying vec3 vB933; uniform float uBx, uSog;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (sog ? `{ vec3 w = (modelMatrix*vec4(transformed,1.)).xyz; w.x -= uBx; float e = w.x/6.; float hy = clamp(w.y/17.2,0.,1.);
        vec3 d = vec3(e*(.75*sin(hy*9.4)*hy + .4*sin(w.z*.55)*hy), -1.25*(1.-e*e)*smoothstep(9.5,17.,w.y) - .5*(1.-e*e)*smoothstep(6.,8.,w.y)*(1.-smoothstep(9.2,10.,w.y)), 0.); transformed += d*uSog; }` : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix*q;\n#endif\n vB933 = (modelMatrix*q).xyz; vB933.x -= uBx; }');
    s.fragmentShader = 'varying vec3 vB933; uniform float uDark, uWet;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (sog ? 'diffuseColor.rgb *= mix(vec3(1.), vec3(.50,.44,.40)*(.9+.2*sin(vB933.x*1.3+vB933.y*.8)*sin(vB933.y*.6+vB933.z)), uWet);' : ''))
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (abs(vB933.x) < 5.7 && vB933.z < -.03 && vB933.z > -8.75 && vB933.y > .2 && vB933.y < 17.) gl_FragColor.rgb *= uDark;');
  };
  m.customProgramCacheKey = () => pk + 'b933' + sog; m.needsUpdate = true; return m;
}

// ---------------------------------------------------------------- cardboard
const TX = {};
export function tex() {
  if (TX.card) return TX;
  const rp = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  TX.card = rp(canvasTex(1024, 1024, (g, W, H) => { const R = rng(4); g.fillStyle = '#c8a780'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) { g.fillStyle = `rgba(120,78,36,${0.05 + 0.03 * R()})`; g.fillRect(0, y, W, 6); }
    for (let i = 0; i < 14000; i++) { g.fillStyle = R() < 0.5 ? `rgba(96,58,22,${0.05 + 0.14 * R()})` : `rgba(244,212,160,${0.05 + 0.14 * R()})`; g.fillRect(R() * W, R() * H, 2 + 9 * R(), 1 + R()); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '110,70,30' : '236,200,150'},0.05)`; g.beginPath(); g.ellipse(R() * W, R() * H, 40 + 120 * R(), 30 + 60 * R(), R() * 3, 0, 7); g.fill(); } }));
  TX.edge = rp(canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#5c3b1d'; g.fillRect(0, 0, W, H); g.strokeStyle = '#eac793'; g.lineWidth = 15; g.lineJoin = 'round'; g.beginPath(); for (let x = -32; x <= 160; x += 2) { const y = 64 + 36 * Math.sin((x / 128) * Math.PI * 4); x === -32 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.fillStyle = '#e3bd87'; g.fillRect(0, 0, W, 18); g.fillRect(0, 110, W, 18); }));
  TX.print = canvasTex(1024, 1024, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = 'rgba(74,42,18,.88)'; g.textAlign = 'center'; g.font = '900 190px Arial'; g.fillText('FRIDGE', 512, 250); g.font = '700 74px Arial'; g.fillText('EXTRA LARGE', 512, 350); for (const x of [300, 512]) { g.beginPath(); g.moveTo(x, 470); g.lineTo(x + 90, 600); g.lineTo(x + 38, 600); g.lineTo(x + 38, 740); g.lineTo(x - 38, 740); g.lineTo(x - 38, 600); g.lineTo(x - 90, 600); g.fill(); } g.fillRect(200, 770, 420, 20); g.lineWidth = 16; g.strokeRect(690, 480, 190, 300); g.font = '900 60px Arial'; g.fillText('TOP', 785, 560); g.font = '900 96px Arial'; g.fillText('FRAGILE', 512, 940); });
  return TX;
}
let cardM, edgeM;
function mats() {
  if (cardM) return; const t = tex();
  cardM = patch(std({ map: t.card, bumpMap: t.card, bumpScale: 0.6, roughness: 0.9, color: '#fbf0e2' }), true);
  edgeM = patch(std({ map: t.edge, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), true);
}
const plainCard = () => std({ map: tex().card, roughness: 0.9, color: '#f4e6d4' });
// a slab of card by its corners, subdivided so it can sag, UVs in studs
export function wall(x0, x1, y0, y1, z0, z1, par) {
  mats(); const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = (a) => Math.max(1, Math.round(a / 0.8)), g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(N.getX(i)) > 0.5) uv.setXY(i, z / 9, y / 9); else if (Math.abs(N.getY(i)) > 0.5) uv.setXY(i, x / 9, z / 9); else uv.setXY(i, x / 9, y / 9); }
  const m = new THREE.Mesh(g, cardM); m.castShadow = m.receiveShadow = true; par.add(m); return m;
}
// the corrugated edge on a z plane (facing the camera), running along its longer side
export function edge(x0, x1, y0, y1, z, par) {
  mats(); const w = x1 - x0, h = y1 - y0, vert = h > w, L = vert ? h : w, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 0.8)), Math.max(1, Math.round(h / 0.8))), uv = g.attributes.uv, p = g.attributes.position; g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const rep = Math.max(1, Math.round(L / 0.55));
  for (let i = 0; i < uv.count; i++) { const a = vert ? p.getY(i) - y0 : p.getX(i) - x0, b = vert ? (p.getX(i) - x0) / w : (p.getY(i) - y0) / h; uv.setXY(i, rep * a / L, b); }
  const m = new THREE.Mesh(g, edgeM); m.receiveShadow = true; par.add(m); return m;
}
function xEdge(x, y0, y1, z0, z1, par) { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * Math.round((z1 - z0) / 0.55)); g.rotateY(Math.PI / 2); g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2); par.add(new THREE.Mesh(g, edgeM)); }

export function boxHouse(scene) {
  mats(); const G = new THREE.Group(); scene.add(G); const A = new THREE.Group(), B = new THREE.Group(), H = { G, A, B }; G.add(A, B);
  const X = HX, e = 0.012;
  // ---- the fridge's box (A)
  wall(-X, X, 0, F1, -BD, 0, A); edge(-X, X, 0, F1, e, A);
  wall(-X, -X + T, DOOR.y1, BH - T, -BD, 0, A); wall(-X, -X + T, F1, DOOR.y1, -BD, DOOR.z0, A); wall(-X, -X + T, F1, DOOR.y1, DOOR.z1, 0, A); edge(-X, -X + T, F1, BH - T, e, A);
  wall(X - T, X, F1, BH - T, -BD, 0, A); edge(X - T, X, F1, BH - T, e, A); wall(-X + T, X - T, F1, BH - T, -BD, -BD + T, A);
  const lid = (y0, y1, par, key) => {
    wall(-X, HO.x0, y0, y1, HO.z, 0, par); wall(-X, X, y0, y1, -BD, HO.z, par); wall(HO.x1, X, y0, y1, HO.z, 0, par);
    const p = H[key] = new THREE.Group(); par.add(p); wall(HO.x0, HO.x1, y0, y1, HO.z, 0, p); edge(HO.x0, HO.x1, y0, y1, e, p);
    edge(-X, HO.x0, y0, y1, e, par); edge(HO.x1, X, y0, y1, e, par); const c = H[key + 'c'] = new THREE.Group(); par.add(c); edge(HO.x0, HO.x1, y0, y1, HO.z + e, c); xEdge(HO.x0 + e, y0, y1, HO.z, 0, c);
  };
  lid(BH - T, BH, A, 'p1');
  // the cut-out door, folded outward like a flap
  { const f = H.flap = new THREE.Group(); f.position.set(-X, F1, DOOR.z0); A.add(f); const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, DOOR.y1 - F1 - 0.15, DOOR.z1 - DOOR.z0 - 0.1), plainCard()); m.position.set(0, (DOOR.y1 - F1) / 2, (DOOR.z1 - DOOR.z0) / 2); m.castShadow = m.receiveShadow = true; f.add(m); f.rotation.y = -1.9; }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), std({ map: tex().print, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.y = -Math.PI / 2; m.position.set(-X - 0.02, 6.75, -4.6); A.add(m); H.print = m; }
  // ---- the second box (B)
  lid(BH, F2, B, 'p2'); wall(-X, -X + T, F2, TOP - T, -BD, 0, B); edge(-X, -X + T, F2, TOP - T, e, B); wall(X - T, X, F2, TOP - T, -BD, 0, B); edge(X - T, X, F2, TOP - T, e, B); wall(-X, X, TOP - T, TOP, -BD, 0, B); edge(-X, X, TOP - T, TOP, e, B);
  { const z0 = -BD, z1 = -BD + T, a = -X + T, b = X - T, w2 = WIN[1], w1 = WIN[0];
    wall(a, b, F2, w1.y0, z0, z1, B); wall(a, b, w1.y1, TOP - T, z0, z1, B); wall(a, w2.x0, w1.y0, w1.y1, z0, z1, B); wall(w2.x1, w1.x0, w1.y0, w1.y1, z0, z1, B); wall(w1.x1, b, w1.y0, w1.y1, z0, z1, B);
    H.wp = WIN.map((w) => { const g = new THREE.Group(); B.add(g); wall(w.x0, w.x1, w.y0, w.y1, z0, z1, g); return g; });
    const lm = new THREE.MeshBasicMaterial({ color: '#fff0c8', toneMapped: false });
    H.lines = WIN.map((w) => {
      const c = [[w.x1, w.y1], [w.x0, w.y1], [w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1]], L = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), lm); m.userData.noAO = true; m.visible = false; B.add(m); return m; });
      return { at: (k) => { const s = Math.min(3, Math.floor(k * 4)), u = k * 4 - s; return v3(lerp(c[s][0], c[s + 1][0], u), lerp(c[s][1], c[s + 1][1], u), z1); },
        set: (k) => L.forEach((m, i) => { const u = clamp(k * 4 - i); m.visible = u > 0.01; if (!m.visible) return; const x0 = c[i][0], y0 = c[i][1], x1 = lerp(x0, c[i + 1][0], u), y1 = lerp(y0, c[i + 1][1], u); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.03); m.scale.set(Math.abs(x1 - x0) + 0.13, Math.abs(y1 - y0) + 0.13, 1); }) };
    }); }
  // the panel that falls, and the kerf on the ceiling as the saw goes
  { const p = H.panel = new THREE.Group(); G.add(p); const w = HO.x1 - HO.x0 - 0.1, d = -HO.z, t = F2 - BH + T, m = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), plainCard()); m.castShadow = m.receiveShadow = true; p.add(m); const q = tex().edge.clone(); q.repeat.set(13, 1); q.needsUpdate = true; const ed = new THREE.Mesh(new THREE.PlaneGeometry(w, t), std({ map: q, roughness: 0.9 })); ed.position.z = d / 2 + 0.012; p.add(ed); }
  H.kerf = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.12), std({ color: '#3a2412' })); G.add(H.kerf);
  stairs(H); wrap(H); tape(H); furniture(H); H.posters = []; return H;
}
function stairs(H) {
  const cols = ['#e8503f', '#2f8fe0', '#f2b632', '#3aa97a', '#5a5f70', '#ece3d2', '#f08a3a'], L = [];
  for (let i = 0; i < SC.n; i++) for (let k = 0; k < 2 * (i + 1); k++) for (let z = 0; z < 2; z++) L.push({ i, k, z });
  const h = SC.h / 2, d = (SC.z1 - SC.z0) / 2, M = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color(), zAx = v3(0, 0, 1);
  const body = new THREE.InstancedMesh(new RoundedBoxGeometry(SC.w - 0.1, h * 0.66, d - 0.1, 2, 0.04), patch(std({ roughness: 0.6 })), L.length), top = new THREE.InstancedMesh(new RoundedBoxGeometry(SC.w - 0.03, h * 0.34, d - 0.03, 2, 0.04), patch(std({ roughness: 0.6 })), L.length);
  L.forEach((b, n) => { const a = Math.floor(R1(n * 1.7 + b.z) * 7), c = (a + 1 + Math.floor(R1(n * 3.1) * 5)) % 7; body.setColorAt(n, C.set(cols[a])); top.setColorAt(n, C.set(cols[c])); });
  for (const im of [body, top]) { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; H.G.add(im); }
  // f(column) -> { k: shown, x, y: offset, r: tilt } ; a column moves as one stack
  H.stairs = { set(f) {
    let any = false;
    L.forEach((b, n) => { const o = f(b.i), s = o.k > 0 ? 1 : 0.0001; any = any || o.k > 0; q.setFromAxisAngle(zAx, o.r || 0); const z = SC.z0 + d * (b.z + 0.5);
      const at = (dy) => v3(stepX(b.i) + o.x - Math.sin(o.r || 0) * dy, F1 + o.y + Math.cos(o.r || 0) * dy, z + (o.z || 0));
      M.compose(at(h * (b.k + 0.33)), q, v3(s, s, s)); body.setMatrixAt(n, M); M.compose(at(h * (b.k + 0.83)), q, v3(s, s, s)); top.setMatrixAt(n, M); });
    body.visible = top.visible = any; body.instanceMatrix.needsUpdate = top.instanceMatrix.needsUpdate = true;
  } };
}
function wrap(H) {
  const t = canvasTex(512, 512, (g) => { g.fillStyle = '#b9d2de'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) { const x = i * 37 + (j % 2) * 18 + 12, y = j * 37 + 14, q = g.createRadialGradient(x - 5, y - 5, 1, x, y, 16); q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, '#dcebf2'); q.addColorStop(1, '#8fb0c2'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); } });
  H.wrap = WIN.map((w) => { const g = new THREE.Group(); H.B.add(g); g.add(new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0 + 0.5, w.y1 - w.y0 + 0.5), patch(std({ map: t, bumpMap: t, bumpScale: 4, roughness: 0.2, transparent: true, opacity: 0.8, emissive: '#ffd9a0', emissiveIntensity: 0.12, side: THREE.DoubleSide, depthWrite: false })))); for (const s of [-1, 1]) g.add(bx(0.3, 0.8, 0.03, patch(std({ color: '#c58c3c', roughness: 0.3 })), s * (w.x1 - w.x0 + 0.4) / 2, 1.35, 0.02, 0)); g.home = v3((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, -BD + T + 0.06); return g; });
  H.shafts = WIN.map((w) => { const g = new THREE.BufferGeometry(), z = -BD + T + 0.05, dx = 1.2; g.setAttribute('position', new THREE.Float32BufferAttribute([w.x0 + dx, F2 + 0.05, -2.6, w.x1 + dx, F2 + 0.05, -2.6, w.x1, w.y1, z, w.x0, w.y1, z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.,.82,.5)*k*.22*pow(max(u.y, 0.), 1.2)*smoothstep(0.,.1,u.x)*smoothstep(0.,.1,1.-u.x),1.); }' })); m.userData.noAO = true; m.renderOrder = 5; H.B.add(m); return m; });
}
// packing tape: bands round the outside (left wall, front edges, back, right), growing from the front; three over the roof; the roll
function tape(H) {
  const X = HX, G = H.G, tm = patch(std({ color: '#b5762a', roughness: 0.5, metalness: 0, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), true);
  const mk = (w, h, d, x, y, z, par) => { const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w)), 2, Math.max(1, Math.round(d))); g.translate(x, y, z); const m = new THREE.Mesh(g, tm); m.receiveShadow = true; par.add(m); return m; };
  H.bands = [1.3, 5.75, BH, 11.2, 13.9, 16.3].map((y, n) => { const g = new THREE.Group(), h = 1.15, L = new THREE.Group(); G.add(g); g.add(L);
    if (n === 0) { mk(0.05, h, 1.35, -X - 0.04, y, -0.7, L); mk(0.05, h, 2.95, -X - 0.04, y, -7.5, L); } else mk(0.05, h, BD, -X - 0.04, y, -BD / 2, L);
    const rest = new THREE.Group(); g.add(rest); mk(0.05, h, BD, X + 0.04, y, -BD / 2, rest); mk(X * 2, h, 0.05, 0, y, -BD - 0.04, rest).visible = n < 3; mk(T + 0.1, h, 0.05, -X + T / 2, y, 0.05, g); mk(T + 0.1, h, 0.05, X - T / 2, y, 0.05, rest); g.L = L; g.rest = rest; g.y = y; return g; });
  H.roofT = [-3.5, 0, 3.5].map((x) => mk(1.15, 0.05, BD, x, TOP + 0.04, -BD / 2, G));
  const r = H.roll = new THREE.Group(); r.add(cyl(1.1, 1.1, std({ color: '#b5762a', roughness: 0.25 }), 0, 0, 0, 1.1, 36), cyl(0.72, 1.14, std({ color: '#e6cfa4' })), cyl(0.6, 1.16, std({ color: '#4a3018' }))); G.add(r);
}
function furniture(H) {
  const G = H.G;
  { const b = H.bag = new THREE.Group(), t = canvasTex(512, 256, (g, W, hh) => { g.fillStyle = '#2f9fe0'; g.fillRect(0, 0, W, hh); for (let x = 0; x < W; x += 52) { g.fillStyle = 'rgba(0,40,90,.3)'; g.fillRect(x, 0, 5, hh); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 8, 0, 14, hh); } g.fillStyle = '#f2b632'; g.fillRect(0, 118, W, 16); });
    const rb = (w, h, d, m, x, y) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(w, h, d) * 0.46), patch(m)); o.position.set(x, y, 0); b.add(o); };
    rb(4.9, 0.55, 2.1, std({ map: t, roughness: 0.6 }), 0, 0.28); rb(1.5, 0.35, 2.3, std({ color: '#1f6fb4', roughness: 0.7 }), -2.4, 0.2); rb(1.1, 0.55, 1.7, std({ color: '#f6efe0', roughness: 0.9 }), -2.4, 0.6); shade(b); G.add(b); }
  { const l = H.lamp = new THREE.Group(), rd = patch(std({ color: '#d8392c', roughness: 0.35 })), st = patch(std({ color: '#3a3430', roughness: 0.4, metalness: 0.6 }));
    l.glass = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb04a', emissiveIntensity: 1.2, roughness: 0.2 });
    l.add(cyl(0.75, 0.5, rd, 0, 0.25, 0, 0.62), cyl(0.5, 1.2, l.glass, 0, 1.1, 0), cyl(0.68, 0.22, rd, 0, 1.8, 0, 0.6), cyl(0.45, 0.4, rd, 0, 2.1, 0, 0.2));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; l.add(cyl(0.05, 1.3, st, Math.cos(a) * 0.58, 1.1, Math.sin(a) * 0.58)); }
    const hn = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 30, Math.PI), st); hn.position.y = 1.9; l.add(hn); shade(l); G.add(l); H.lampL = new THREE.PointLight('#ffae5c', 0, 14, 1.4); G.add(H.lampL); }
  { const f = H.fridge = new THREE.Group(), rd = patch(std({ color: '#e0392e', roughness: 0.28 })), ch = patch(std({ color: '#e8e4dc', metalness: 0.9, roughness: 0.2 }));
    f.add(bx(2.9, 4.3, 2.6, rd, 0, 2.3, 0, 0.3), bx(2.95, 1.3, 0.35, rd, 0, 3.72, 1.3, 0.14), bx(2.95, 2.7, 0.35, rd, 0, 1.6, 1.3, 0.14), bx(0.18, 0.8, 0.2, ch, -1.05, 3.6, 1.58), bx(0.18, 1.5, 0.2, ch, -1.05, 2.0, 1.58), bx(0.8, 0.22, 0.05, ch, 0.7, 3.95, 1.5, 0.02));
    for (const x of [-1.1, 1.1]) for (const z of [-0.9, 0.9]) f.add(cyl(0.16, 0.2, std({ color: '#2a2624' }), x, 0.1, z)); G.add(f); }
}
// the easter eggs: two song covers on the right wall upstairs, a TOY FAN TV card on the back one
export async function posters(H) {
  const L = new THREE.TextureLoader(), put = (t, w, h, x, y, z, ry, rz) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, ry, rz); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), patch(std({ map: t, roughness: 0.7 }))); m.receiveShadow = true; g.add(m, bx(0.5, 0.22, 0.02, std({ color: '#f2e4b8' }), 0, h / 2, 0.03, 0)); H.G.add(g); H.posters.push(g); };
  for (const [f, z, y, r] of [['llamacorn', -6.9, 13.6, 0.05], ['roblox_song', -4.3, 13.0, -0.06]]) { const t = await L.loadAsync(`/web/assets/eggs/${f}.jpg`); t.colorSpace = THREE.SRGBColorSpace; put(t, 2.2, 2.2, HX - T - 0.04, y, z, -Math.PI / 2, r); }
  put(canvasTex(512, 256, (g) => { g.fillStyle = '#ffd24a'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#c8281e'; g.font = '900 92px Arial'; g.textAlign = 'center'; g.fillText('TOY FAN', 256, 112); g.fillText('TV', 256, 212); }), 1.7, 0.85, 4.0, 15.3, -BD + T + 0.04, 0, 0.06);
}
// a hand saw: the grip at the origin, the blade up +y
export function saw() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.32, 0); s.lineTo(0.34, 0);
  for (let i = 0; i < 18; i++) { s.lineTo(0.41 - 0.008 * i, 0.07 + i * 0.16); s.lineTo(0.34 - 0.008 * i, 0.14 + i * 0.16); } s.lineTo(-0.12, 3.0); s.closePath();
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), std({ color: '#d8dce0', metalness: 0.7, roughness: 0.28 })); b.position.set(0, 0.35, -0.025);
  g.add(b, bx(0.75, 0.85, 0.22, std({ color: '#ef8a1f', roughness: 0.5 }), 0, 0.05, 0, 0.1)); return shade(g);
}
