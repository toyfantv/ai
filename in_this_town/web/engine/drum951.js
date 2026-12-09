// ep951: the drums, the port-melt head shader, the hot cup / bottle, oven mitts, knife, kick mic, arrows, smoke and air (all procedural)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, v3 } from './core.js';

export const PI = Math.PI, M = 3.1;   // M: scene units per metre (the avatars are about 5.2 units tall)
export const H = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function std(c, o = {}) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o }); }
export function add(par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m; }
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 32, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export function tex(w, h, draw, o = {}) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; }
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ---- glTF props (Polyfork kits, CC0 / the kit's licence; real metres -> M)
const GL = new GLTFLoader(), CACHE = {};
export async function kitPart(kit, name) { const k = kit + '/' + name; if (!CACHE[k]) CACHE[k] = GL.loadAsync(`/web/assets/pfkits/${kit}/${name}.glb`).then((g) => { g.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g.scene; }); return (await CACHE[k]).clone(true); }
export async function place(par, kit, name, x, y, z, ry = 0, s = 1) { const o = await kitPart(kit, name); o.scale.setScalar(M * s); o.position.set(x, y, z); o.rotation.y = ry; par.add(o); return o; }

// ---- drum head: logo / guide ring on a canvas; the port is cut in the shader (uHole: centre x, y in -1..1 of the head, open radius;
// uRing: the hot rim's radius; uGlow: its heat 0..1; uScorch: the browned edge; uCut: x, y, r, the knife's angle so far)
export function headTex({ base = '#f4f1ea', logo = 'TOY FAN', logoCol = '#1a1a1a', logoY = 0.5, logoSize = 0.2, font = '900 italic', guide = null, sparkle = false, rings = 0 } = {}) {
  return tex(1024, 1024, (x, w) => {
    x.fillStyle = base; x.fillRect(0, 0, w, w);
    const r = rnd(7); if (sparkle) for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(255,255,255,${0.04 + 0.08 * r()})`; x.fillRect(r() * w, r() * w, 2, 2); }
    for (let i = 0; i < rings; i++) { x.strokeStyle = 'rgba(0,0,0,0.05)'; x.lineWidth = 3; x.beginPath(); x.arc(512, 512, 470 - i * 7, 0, 7); x.stroke(); }
    if (guide) { x.strokeStyle = guide.col || '#ffffff'; x.lineWidth = guide.w || 40; x.beginPath(); x.arc(512 + guide.x * 512, 512 - guide.y * 512, guide.r * 512, 0, 7); x.stroke(); }
    if (logo) { x.save(); x.translate(512, 1024 * (1 - logoY)); x.font = `${font} ${Math.round(logoSize * 1024)}px Arial Black, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = logoCol; x.fillText(logo, 0, 0); x.restore(); }
  });
}
export function headMat(map, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? 0.42, metalness: 0, side: THREE.DoubleSide, transparent: !!o.clear, opacity: o.clear ? 0.38 : 1, depthWrite: !o.clear });
  const u = { uHole: { value: new THREE.Vector3(0.3, -0.3, 0) }, uRing: { value: 0 }, uGlow: { value: 0 }, uScorch: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vU = uv;');
    s.fragmentShader = 'varying vec2 vU; uniform vec3 uHole; uniform float uRing, uGlow, uScorch; uniform vec4 uCut;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 hp = vU * 2. - 1.; float hd = length(hp - uHole.xy);
        if (uHole.z > 0. && hd < uHole.z) discard;
        float edge = uRing > 0. ? 1. - smoothstep(0., 0.085, abs(hd - uRing)) : 0.;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.09, 0.05), edge * uScorch);
        diffuseColor.a = mix(diffuseColor.a, 1., edge * uScorch);
        if (uCut.z > 0.) { vec2 cq = hp - uCut.xy; float a = atan(-cq.x, -cq.y) + 3.14159; float ld = abs(length(cq) - uCut.z); if (a < uCut.w && ld < 0.007) { diffuseColor.rgb *= 0.12; diffuseColor.a = 1.; } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float g = uRing > 0. ? 1. - smoothstep(0., 0.045, abs(hd - uRing)) : 0.;
        totalEmissiveRadiance += vec3(1.0, 0.36, 0.06) * uGlow * 4.0 * g * g;`);
  };
  m.customProgramCacheKey = () => 'head951' + (o.clear ? 'c' : '');
  return m;
}
// shell wraps
export function wrapTex(kind) {
  return tex(1024, 256, (x, w, h) => {
    const r = rnd(kind.length * 31 + 3);
    if (kind === 'green') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f7a32'); g.addColorStop(0.5, '#2fd35a'); g.addColorStop(1, '#0f7a32'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '210,255,190' : '20,90,30'},${0.3 * r()})`; x.fillRect(r() * w, r() * h, 2, 2); } }
    else if (kind === 'gold') { x.fillStyle = '#c88a3c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { x.strokeStyle = `rgba(${r() > 0.5 ? '120,64,20' : '240,190,110'},${0.15 + 0.2 * r()})`; x.lineWidth = 1 + 3 * r(); const y = r() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 10 * (r() - 0.5), w * 0.6, y + 10 * (r() - 0.5), w, y + 6 * (r() - 0.5)); x.stroke(); } }
    else if (kind === 'black') { x.fillStyle = '#16171b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(255,255,255,${0.05 * r()})`; x.fillRect(r() * w, r() * h, 2, 2); } }
    else if (kind === 'blackpearl') { x.fillStyle = '#20242c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${r() > 0.5 ? '90,110,140' : '10,10,14'},${0.25 * r()})`; x.lineWidth = 3 + 10 * r(); x.beginPath(); x.moveTo(r() * w, 0); x.lineTo(r() * w, h); x.stroke(); } }
    else if (kind === 'sky') { x.fillStyle = '#8cc4e6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${0.08 * r()})`; x.fillRect(r() * w, r() * h, 2, 2); } }
    else if (kind === 'red') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a1410'); g.addColorStop(0.5, '#d0372a'); g.addColorStop(1, '#7a1410'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(255,220,200,${0.12 * r()})`; x.fillRect(r() * w, r() * h, 2, 2); } }
    else { x.fillStyle = kind; x.fillRect(0, 0, w, h); }
  });
}
const CHROME = std('#d8dce2', { metalness: 0.95, roughness: 0.18 });
const DARKM = std('#2a2c31', { metalness: 0.6, roughness: 0.35 });
// a drum: axis +y, the resonant (front) head at +y, the batter head at -y. R radius, D depth. o.front {map, clear}, o.shell kind, o.hoop colour
export function drum(R, D, o = {}) {
  const g = new THREE.Group(), wt = wrapTex(o.shell || 'black'); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(2, 1);
  const shell = add(g, cyl(R, R, D, 64, true), std('#fff', { map: wt, roughness: o.shellRough ?? 0.28, metalness: o.shellMetal ?? 0.1, side: THREE.FrontSide }));
  add(g, cyl(R * 0.985, R * 0.985, D, 48, true), std(o.inside || '#c8a070', { side: THREE.BackSide, roughness: 0.8 }));
  const hoopM = o.hoopM || (o.hoop ? std(o.hoop, { roughness: 0.3, metalness: o.hoop === '#d8dce2' ? 0.9 : 0.15 }) : CHROME);
  for (const s of [-1, 1]) { const h = add(g, new THREE.TorusGeometry(R + 0.015, o.hoopW ?? 0.05, 12, 72), hoopM, 0, s * D / 2, 0, PI / 2); h.scale.z = o.hoopH ?? 2.2; }
  const fm = headMat(o.front?.map || headTex({}), { clear: o.front?.clear }); const fh = add(g, new THREE.CircleGeometry(R, 96), fm, 0, D / 2 + 0.012, 0, -PI / 2); fh.castShadow = false;
  const bh = add(g, new THREE.CircleGeometry(R, 64), std(o.batter || '#2e2a26', { roughness: 0.7, side: THREE.DoubleSide }), 0, -D / 2 - 0.012, 0, PI / 2);
  // lugs: tension rods + claws on both hoops, casings on the shell
  const n = o.lugs ?? (R > 0.8 ? 10 : 8);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * PI * 2, cx = Math.cos(a), cz = Math.sin(a);
    for (const s of [-1, 1]) { const rod = add(g, cyl(0.014, 0.014, D * 0.32, 8), CHROME, cx * (R + 0.07), s * D * 0.33, cz * (R + 0.07)); rod.castShadow = false; add(g, box(0.05, 0.07, 0.08), CHROME, cx * (R + 0.055), s * (D / 2 - 0.02), cz * (R + 0.055), 0, -a); }
    const ca = add(g, new THREE.CapsuleGeometry(0.035, D * 0.24, 4, 8), CHROME, cx * (R + 0.04), 0, cz * (R + 0.04)); ca.castShadow = false;
  }
  return { g, fh, fm, u: fm.userData.u, R, D, shell };
}
// ---- cymbal + stand
export function cymbal(r, o = {}) { const g = new THREE.Group(); const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = r * u; pts.push(new THREE.Vector2(x, (u < 0.12 ? 0.06 * r * (1 - u / 0.12) : 0) + 0.035 * r * (1 - u))); } const m = add(g, new THREE.LatheGeometry(pts, 64), std('#d9a645', { metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide })); m.castShadow = true; return g; }
export function stand(par, x, z, h, tilt = 0.18) { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); add(g, cyl(0.035, 0.035, h, 10), CHROME, 0, h / 2, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = add(g, cyl(0.025, 0.025, 0.95, 8), CHROME, Math.cos(a) * 0.36, 0.28, Math.sin(a) * 0.36); l.rotation.set(Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05); } return g; }
// a whole kit, the bass drum's front head toward +z; returns the bass drum
export function kit(par, o = {}) {
  const k = new THREE.Group(); par.add(k);
  const bd = drum(1.12, 1.35, { shell: o.shell || 'black', front: o.front, hoop: o.hoop }); bd.g.rotation.x = PI / 2; bd.g.position.set(0, 1.16, 0); k.add(bd.g);
  for (const s of [-1, 1]) { const sp = add(k, cyl(0.025, 0.02, 1.0, 8), CHROME, s * 0.95, 0.3, 0.25); sp.rotation.set(0.25, 0, s * 0.55); }
  const sh = o.shell || 'black', T = (R, D, x, y, z, rx, rz) => { const t = drum(R, D, { shell: sh, front: { map: headTex({ logo: '', base: '#f4f1ea' }) }, hoop: o.hoop }); t.g.position.set(x, y, z); t.g.rotation.set(rx, 0, rz); k.add(t.g); return t; };
  T(0.42, 0.42, -0.55, 2.75, 0.15, 0.45, 0.25); T(0.48, 0.48, 0.55, 2.8, 0.15, 0.45, -0.25); const ft = T(0.62, 0.9, 1.8, 1.25, -0.6, 0.05, 0); stand(k, 1.8, -0.6, 0.6);
  const sn = T(0.55, 0.36, -1.5, 2.1, -0.4, 0.15, 0); sn.shell.material.color.set('#e8e8e8'); stand(k, -1.5, -0.4, 1.9);
  const hh = stand(k, -2.5, -0.2, 2.6); const c1 = cymbal(0.55); c1.position.set(0, 2.62, 0); hh.add(c1); const c2 = cymbal(0.55); c2.rotation.x = PI; c2.position.set(0, 2.55, 0); hh.add(c2);
  for (const [x, z, h, r, rz] of [[-1.9, -1.4, 4.2, 0.85, 0.25], [2.2, -1.5, 4.0, 1.0, -0.2], [0.1, -1.9, 4.5, 0.7, 0.1]]) { const s = stand(k, x, z, h); const c = cymbal(r); c.position.set(0, h, 0); c.rotation.set(0.25, 0, rz); s.add(c); }
  add(k, box(0.3, 0.06, 0.7), DARKM, 0, 0.05, -0.95);   // pedal
  return { k, bd };
}
// ---- the hot cup (steel tumbler), the hot bottle; emissive heat ring near the base (uniform via userData.heat)
function heatMat(base, o = {}) { const m = std(base, { metalness: o.metal ?? 0.9, roughness: o.rough ?? 0.22, ...o.m }); const u = { uHeat: { value: 0 } }; m.userData.u = u; m.onBeforeCompile = (s) => { s.uniforms.uHeat = u.uHeat; s.vertexShader = 'varying float vY;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vY = position.y;'); s.fragmentShader = 'varying float vY; uniform float uHeat;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float hk = uHeat * (1. - smoothstep(0.0, ${o.band ?? 0.18}, vY)); totalEmissiveRadiance += vec3(1.0, 0.33, 0.05) * 3.5 * hk * hk; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.35, 0.18, 0.1), 0.6 * uHeat * (1. - smoothstep(0.0, 0.35, vY)));`); }; m.customProgramCacheKey = () => 'heat951' + base; return m; }
export function cup(r = 0.27, h = 0.62) { const g = new THREE.Group(), pts = []; pts.push(new THREE.Vector2(0, 0)); for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(r * (0.98 + 0.12 * u), h * u)); } pts.push(new THREE.Vector2(r * 1.06, h)); const m = heatMat('#a9adb4', { rough: 0.38 }); add(g, new THREE.LatheGeometry(pts, 48), m); add(g, new THREE.TorusGeometry(r * 1.1, 0.02, 8, 48), CHROME, 0, h, 0, PI / 2); add(g, cyl(r, r, 0.02, 48), DARKM, 0, 0.005, 0); add(g, new THREE.CircleGeometry(r * 1.07, 40), std('#3a2a1e', { roughness: 0.15 }), 0, h * 0.78, 0, -PI / 2); return { g, u: m.userData.u, r, h }; }
export function bottle(r = 0.22, h = 0.95) { const g = new THREE.Group(), pts = [[0, 0], [r, 0.01], [r, 0.55 * h], [r * 0.55, 0.72 * h], [r * 0.4, 0.86 * h], [r * 0.42, h]].map(([a, b]) => new THREE.Vector2(a, b)); const m = heatMat('#e9efe6', { metal: 0.05, rough: 0.25 }); add(g, new THREE.LatheGeometry(pts, 40), m); const lab = tex(512, 256, (x) => { x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#4b8a6a'; x.fillRect(0, 40, 512, 28); x.fillRect(0, 190, 512, 18); x.fillStyle = '#7a3a24'; x.font = 'bold 64px Georgia'; x.textAlign = 'center'; x.fillText('SODA', 256, 150); }); add(g, cyl(r * 1.01, r * 1.01, 0.32 * h, 40, true), std('#fff', { map: lab, roughness: 0.6 }), 0, 0.3 * h, 0); add(g, cyl(r * 0.44, r * 0.44, 0.06, 24), std('#c23a2a', { metalness: 0.5, roughness: 0.4 }), 0, h + 0.02, 0); return { g, u: m.userData.u, r, h }; }
// ---- an oven mitt over a hand: built along -y (fingers down), the cuff at +y. style: quilt colour, a pattern
export function mitt(col = '#9aa0a6', pat = 'quilt') {
  const t = tex(256, 256, (x, w) => { x.fillStyle = col; x.fillRect(0, 0, w, w); if (pat === 'quilt') { x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 4; for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i * 32, 256); x.lineTo(i * 32 + 256, 0); x.stroke(); } } else if (pat === 'floral') { const r = rnd(5); for (let i = 0; i < 26; i++) { const cx = r() * w, cy = r() * w, c = ['#e85a8a', '#ffd24a', '#5fb0e8', '#7ad06a'][i % 4]; for (let k = 0; k < 5; k++) { x.fillStyle = c; x.beginPath(); x.arc(cx + 10 * Math.cos(k * 1.256), cy + 10 * Math.sin(k * 1.256), 8, 0, 7); x.fill(); } x.fillStyle = '#fff6c0'; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill(); } } else if (pat === 'silicone') { x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 6; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, i * 30 + 10); x.lineTo(256, i * 30 + 10); x.stroke(); } } }, { repeat: [2, 2] });
  const m = std('#fff', { map: t, roughness: pat === 'silicone' ? 0.45 : 0.9 }), g = new THREE.Group();
  const body = add(g, new THREE.CapsuleGeometry(0.27, 0.6, 8, 20), m, 0, -0.42, 0); body.scale.set(1.15, 1, 0.62);
  const th = add(g, new THREE.CapsuleGeometry(0.11, 0.3, 6, 12), m, 0.36, -0.3, 0.02, 0, 0, 0.55); th.scale.set(1, 1, 0.8);
  add(g, cyl(0.32, 0.3, 0.32, 24, false), std(col, { roughness: 0.9 }), 0, 0.12, 0).scale.set(1.05, 1, 0.7);
  return g;
}
// put a mitt over a character's hand s: from the elbow along the forearm
export function wearMitt(c, s, mt, k = 1) { c.root.updateMatrixWorld(true); const e = c.elbow[s].getWorldPosition(v3()), hnd = c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)), d = hnd.clone().sub(e).normalize(); mt.position.copy(hnd).addScaledVector(d, -0.32 * k); c.elbow[s].getWorldQuaternion(mt.quaternion); mt.scale.setScalar(k); mt.visible = true; }
// ---- utility knife (blade along -y)
export function knife() { const g = new THREE.Group(); add(g, box(0.16, 0.62, 0.1), std('#f2c21c', { roughness: 0.45 }), 0, 0.31, 0); add(g, box(0.17, 0.3, 0.11), std('#2a2a2a'), 0, 0.15, 0); const b = add(g, new THREE.ConeGeometry(0.07, 0.22, 3), std('#e8ecf2', { metalness: 0.9, roughness: 0.15 }), 0, -0.1, 0, PI); b.scale.z = 0.2; return g; }
// ---- kick mic: grille at -z... built along +z (the grille end at +z), its clip and a boom
export function kickMic() { const g = new THREE.Group(), bk = std('#17181b', { roughness: 0.45, metalness: 0.3 }); add(g, cyl(0.2, 0.14, 0.62, 32), bk, 0, 0, 0.1, PI / 2); const gr = tex(256, 256, (x) => { x.fillStyle = '#0d0e12'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#3a3f4c'; for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 8, 4, 4); }, { repeat: [3, 3] }); const s = add(g, new THREE.SphereGeometry(0.22, 32, 16, 0, PI * 2, 0, PI / 2), std('#fff', { map: gr, roughness: 0.5, metalness: 0.6 }), 0, 0, 0.42, PI / 2); s.scale.y = 0.5; add(g, new THREE.TorusGeometry(0.215, 0.02, 8, 40), CHROME, 0, 0, 0.42); add(g, cyl(0.07, 0.07, 0.3, 16), CHROME, 0, 0, -0.32, PI / 2); add(g, box(0.1, 0.2, 0.14), bk, 0, -0.16, -0.25); return g; }
export function boom(par, base, tip) { const g = new THREE.Group(); par.add(g); const v = base.clone(); add(g, cyl(0.03, 0.03, base.y + 0.01, 10), CHROME, v.x, base.y / 2, v.z); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, l = add(g, cyl(0.022, 0.022, 0.7, 8), DARKM, v.x + Math.cos(a) * 0.26, 0.2, v.z + Math.sin(a) * 0.26); l.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } const d = tip.clone().sub(base), b = add(g, cyl(0.022, 0.022, d.length(), 10), DARKM, 0, 0, 0); b.position.copy(base).addScaledVector(d, 0.5); b.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()); return g; }
// ---- the arrows of the original (yellow in the opener, red at the port): a flat outlined arrow pointing along -y, faced to the camera
export function arrow(col) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.38, 0.42); s.lineTo(0.14, 0.42); s.lineTo(0.14, 1.25); s.lineTo(-0.14, 1.25); s.lineTo(-0.14, 0.42); s.lineTo(-0.38, 0.42); s.lineTo(0, 0); const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#2a1606', depthTest: false, transparent: true })); o.scale.setScalar(1.18); o.position.set(0, -0.06, 0); o.renderOrder = 20; const f = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true })); f.renderOrder = 21; f.position.z = 0.001; g.add(o, f); return g; }
// ---- soft smoke puffs (billboards), pure in t: puffs(t, list of {p, t0, t1, n, s})
export function smokeField(scene, map, N = 160) {
  const mats = [], ms = []; for (let i = 0; i < N; i++) { const m = new THREE.MeshBasicMaterial({ map, color: '#e8ded2', transparent: true, depthWrite: false, opacity: 0 }); const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.renderOrder = 9; q.visible = false; scene.add(q); mats.push(m); ms.push(q); }
  let k = 0;
  return { begin() { k = 0; ms.forEach((q) => { q.visible = false; }); },
    puff(cam, p, age, life, seed, sz = 0.5, rise = 1.4, col = null) { if (k >= N || age < 0 || age > life) return; const q = ms[k++], u = age / life; q.visible = true; q.position.set(p.x + Math.sin(seed * 9 + age * 2.1) * 0.25 * u + (H(seed) - 0.5) * 0.3 * u, p.y + rise * age, p.z + Math.cos(seed * 7 + age * 1.7) * 0.25 * u); q.quaternion.copy(cam.quaternion); q.rotateZ(seed * 6 + age * 0.6); q.scale.setScalar(sz * (0.4 + 1.6 * u)); q.material.opacity = 0.55 * Math.sin(PI * Math.min(1, u * 1.15)) ** 1.2; if (col) q.material.color.set(col); },
    stream(cam, t, p, t0, t1, rate, seed, sz, rise, life = 1.4) { for (let i = 0; ; i++) { const b = t0 + i / rate; if (b > Math.min(t, t1)) break; if (t - b < life) this.puff(cam, p, t - b, life, seed + i * 0.37, sz, rise); } } };
}
