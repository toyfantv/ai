// ep767 "You've Rowed Four Thousand Miles" (video-farm UNH-008): the props, built in code. Authored in metres, scaled to scene
// units (S = 3.4 a metre, the Polyfork convention). Nothing here keeps state between frames: the director (web/episodes/ep767.js)
// sets every value from t.
//   racket(colour)     a tennis racket: grip, throat, oval head, string bed (alpha grid); grip at the origin, head along +y
//   bouquet()          the giant bouquet: a paper cone, ~70 flower heads, leaves, a satin bow; .set({ wilt }) droops and fades it
//   card(text, kind)   a folded handmade card (handwriting + a sticker on the inside page); .set({ open })
//   cafeTable()        a round bistro table with a linen cloth; teacup(), pen()
//   fountain()         a round stone garden fountain (inner radius 2.4 m, rim 0.5 m) with a spouting urn on a plinth at one side;
//                      .update(t) runs its water; .splash = the landing wave (set by the director)
//   hedge(len), swan() a clipped hedge run and the swan topiary (and the untrimmed bush it was): .set({ swan: 0..1 })
//   strawHat(), shears(), thumbGlove(), overallBib()
//   seaplane()         a small high-wing floatplane (white, red trim): .prop spins, .door opens (hinged at its front edge)
//   fishSchool(n)      instanced code-built fish: .set(list of { p, yaw, pitch, s, colour }); heroFish({ rose, wink })
//   globe(R)           the small planet for "the world is round": ocean shader, a coastline, cloud wisps, atmosphere rim
//   wakeDots(n)        the dotted line of the wake (instanced white dots placed by the director)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, clamp, lerp } from './core.js';

export const S = 3.4;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
const shad = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
const hash = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, parent) { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); b.position.set(x, y, z); if (parent) parent.add(b); return b; }
// the S-scaled wrapper carries the inner group's handles (set, update, heads...) so the director calls them on what it holds
const KEEP = ['set', 'update', 'heads', 'mats', 'baseCols', 'water', 'jet', 'jetM', 'urn', 'stone', 'door', 'prop', 'blur', 'wink', 'saucer', 'topY'];
const wrapS = (g) => { const o = new THREE.Group(); o.add(g); o.scale.setScalar(S); o.inner = g; for (const k of KEEP) if (g[k] !== undefined) o[k] = g[k]; return o; };

// ---------------------------------------------------------------- tennis racket (0.68 m)
export function racket(frameCol = '#d8323b', gripCol = '#f4f4f0') {
  const g = new THREE.Group();
  const fm = std(frameCol, { roughness: 0.35 }), gm = std(gripCol, { roughness: 0.8 }), dk = std('#1e1f24', { roughness: 0.5 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.2, 8), gm); grip.position.y = 0.04; g.add(grip);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 8), dk); cap.position.y = -0.062; g.add(cap);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 8), fm); shaft.position.y = 0.19; g.add(shaft);
  for (const s of [-1, 1]) { const th = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.14, 6), fm); th.position.set(s * 0.034, 0.29, 0); th.rotation.z = -s * 0.5; g.add(th); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40), fm); ring.scale.set(0.125, 0.165, 0.12); ring.position.y = 0.5; g.add(ring);
  const tex = canvasTex(128, 160, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(245,245,235,1)'; x.lineWidth = 2.2; for (let i = 6; i < W; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 6; j < H; j += 9) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); } });
  const strings = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, roughness: 0.6 }));
  strings.scale.set(0.12, 0.158, 1); strings.position.y = 0.5; g.add(strings);
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- the giant bouquet (about 1.5 m tall, origin at the cone's tip)
export function bouquet() {
  const g = new THREE.Group();
  const wrapTex = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#f2c8d4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(255,255,255,${0.15 + 0.2 * hash(i)})`; x.lineWidth = 2; x.beginPath(); x.moveTo(hash(i + 3) * W, 0); x.lineTo(hash(i + 5) * W, H); x.stroke(); } });
  const wrapM = new THREE.MeshStandardMaterial({ map: wrapTex, roughness: 0.75, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.05, 0.95, 18, 1, true), wrapM); cone.position.y = 0.475; g.add(cone);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.04, 0.9, 18, 1, true), std('#e9e3cf', { side: THREE.DoubleSide, roughness: 0.8 })); inner.position.y = 0.47; g.add(inner);
  const stems = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 10), std('#4f7a35')); stems.position.y = -0.05; g.add(stems);
  // a satin bow round the waist
  const bowM = std('#d8264d', { roughness: 0.3 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 24), bowM); band.rotation.x = Math.PI / 2; band.position.y = 0.17; g.add(band);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 16), bowM); l.position.set(s * 0.07, 0.17, 0.15); l.scale.set(1, 0.55, 1); l.rotation.z = s * 0.3; g.add(l);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.008), bowM); tail.position.set(s * 0.04, 0.06, 0.15); tail.rotation.z = s * 0.25; g.add(tail); }
  // the heads: on a dome over the cone's mouth
  const heads = new THREE.Group(); heads.position.y = 0.95; g.add(heads);
  const roseG = (() => { const parts = []; for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.05 - k * 0.014, 0.022, 6, 12); t.rotateX(Math.PI / 2); t.translate(0, k * 0.018, 0); parts.push(t); } parts.push(new THREE.SphereGeometry(0.03, 8, 6).translate(0, 0.05, 0)); return mergeGeometries(parts); })();
  const daisyG = (() => { const parts = []; for (let k = 0; k < 10; k++) { const p = new THREE.SphereGeometry(1, 6, 4); p.scale(0.055, 0.008, 0.017); p.translate(0.055, 0, 0); p.rotateY(k * Math.PI / 5); parts.push(p); } return mergeGeometries(parts); })();
  const centreG = new THREE.SphereGeometry(0.025, 8, 6);
  const leafG = new THREE.SphereGeometry(1, 6, 4).scale(0.05, 0.012, 0.14).translate(0, 0, 0.11);
  const COLS = ['#d91e3c', '#f05d84', '#fbe9ef', '#ff9a3c', '#c2185b', '#f7d24a', '#ffffff', '#e8507a'];
  const mats = new Map(); const M = (c) => { if (!mats.has(c)) mats.set(c, std(c, { roughness: 0.55 })); return mats.get(c); };
  g.heads = [];
  const N = 70;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, phi = Math.acos(1 - u * 0.95), th = i * 2.39996;
    const r = 0.46 * Math.sin(phi), y = 0.3 * Math.cos(phi) - 0.06;
    const piv = new THREE.Group(); piv.position.set(r * Math.cos(th), y, r * Math.sin(th));
    const dir = v3(Math.cos(th) * Math.sin(phi), Math.cos(phi) * 1.2, Math.sin(th) * Math.sin(phi)).normalize();
    piv.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    const kind = hash(i * 7) < 0.62 ? 'rose' : 'daisy', col = COLS[Math.floor(hash(i * 13) * COLS.length)];
    const sc = 0.85 + 0.6 * hash(i * 3);
    if (kind === 'rose') { const m = new THREE.Mesh(roseG, M(col)); m.scale.setScalar(sc); piv.add(m); }
    else { const m = new THREE.Mesh(daisyG, M(col === '#d91e3c' ? '#ffffff' : col)); m.scale.setScalar(sc); piv.add(m); const c = new THREE.Mesh(centreG, M('#f2b51e')); c.position.y = 0.008; c.scale.setScalar(sc); piv.add(c); }
    heads.add(piv); g.heads.push({ piv, dir, base: piv.quaternion.clone() });
  }
  for (let i = 0; i < 26; i++) { const th = i * 0.95 + 0.3, l = new THREE.Mesh(leafG, M(i % 2 ? '#3f7d2e' : '#5a9a3a')); l.position.set(Math.cos(th) * 0.38, -0.08, Math.sin(th) * 0.38); l.rotation.set(0.4 - 0.5 * hash(i), -th + Math.PI / 2, 0); heads.add(l); }
  g.mats = [...mats.values(), wrapM];
  g.baseCols = g.mats.map((m) => m.color.clone());
  // wilt: the heads droop outward and down, the colours fade toward a tired brown
  const brown = new THREE.Color('#8a6a4a');
  g.set = ({ wilt = 0 } = {}) => {
    const q = new THREE.Quaternion();
    for (const h of g.heads) { const ax = v3(h.dir.z, 0, -h.dir.x).normalize(); q.setFromAxisAngle(ax, -1.1 * wilt); h.piv.quaternion.copy(q).multiply(h.base); }
    g.mats.forEach((m, i) => { m.color.copy(g.baseCols[i]).lerp(brown, (i === g.mats.length - 1 ? 0.25 : 0.55) * wilt); });
  };
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- a handmade card: 0.2 x 0.14 m, folded down the middle (two pages)
export function card(lines, kind = 'heart') {
  const g = new THREE.Group();
  const inside = canvasTex(1024, 720, (x, W, H) => {
    x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(150,120,80,${0.03 + 0.04 * hash(i)})`; x.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2, 2); }
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
    // left page: a doodled border of little hearts / suns
    x.fillStyle = kind === 'sun' ? '#f2a81d' : '#e8507a';
    for (let i = 0; i < 9; i++) { x.save(); x.translate(60 + (i % 3) * 140, 120 + Math.floor(i / 3) * 190); x.rotate((hash(i) - 0.5) * 0.6); x.font = '76px "Segoe UI Emoji", sans-serif'; x.globalAlpha = 0.45; x.fillText(kind === 'sun' ? '☀' : '♥', 0, 0); x.restore(); }
    // right page: the handwriting
    x.fillStyle = '#2a3b8f'; x.textAlign = 'center';
    const fam = '"Segoe Print", "Ink Free", "Comic Sans MS", cursive';
    lines.forEach((l, i) => { x.font = `${i === lines.length - 1 && lines.length > 2 ? 64 : 72}px ${fam}`; x.fillText(l, W * 0.75, 200 + i * 118); });
    // the sticker
    x.save(); x.translate(W * 0.88, H * 0.82); x.rotate(-0.25);
    if (kind === 'sun') { x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.stroke(); x.fillStyle = '#5a3b12'; x.font = 'bold 44px sans-serif'; x.fillText('◡', 0, 22); x.fillRect(-20, -18, 9, 14); x.fillRect(12, -18, 9, 14); }
    else { x.fillStyle = '#ff5d8f'; x.beginPath(); x.moveTo(0, 50); x.bezierCurveTo(-90, -10, -40, -80, 0, -32); x.bezierCurveTo(40, -80, 90, -10, 0, 50); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.stroke(); }
    x.restore();
  });
  const back = canvasTex(256, 180, (x, W, H) => { x.fillStyle = kind === 'sun' ? '#9fd4f0' : '#f6b8c8'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(hash(i) * W, hash(i + 9) * H, 4 + 6 * hash(i + 4), 0, 7); x.fill(); } });
  const w = 0.2, h = 0.14;
  const mk = (u0, u1, flip) => { const geo = new THREE.PlaneGeometry(w / 2, h); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, lerp(u0, u1, uv.getX(i))); geo.translate(flip * w / 4, 0, 0); return geo; };
  const pm = new THREE.MeshStandardMaterial({ map: inside, roughness: 0.85 }), bm = new THREE.MeshStandardMaterial({ map: back, roughness: 0.85 });
  const L = new THREE.Group(), R = new THREE.Group(); g.add(L, R);
  const lf = new THREE.Mesh(mk(0, 0.5, -1), pm), lb = new THREE.Mesh(mk(0, 0.5, -1), bm); lb.rotation.y = Math.PI; lb.position.z = -0.0012; L.add(lf, lb);
  const rf = new THREE.Mesh(mk(0.5, 1, 1), pm), rb = new THREE.Mesh(mk(0.5, 1, 1), bm); rb.rotation.y = Math.PI; rb.position.z = -0.0012; R.add(rf, rb);
  lb.geometry = lb.geometry.clone(); lb.geometry.translate(0, 0, 0); { const p = lb.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); }
  rb.geometry = rb.geometry.clone(); { const p = rb.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); }
  g.set = ({ open = 1 } = {}) => { const a = (1 - open) * Math.PI * 0.5; L.rotation.y = a; R.rotation.y = -a; };
  g.set({ open: 0.85 });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return wrapS(g);
}

// ---------------------------------------------------------------- the terrace table, a teacup, a pen
export function cafeTable() {
  const g = new THREE.Group();
  const iron = std('#2b2e33', { roughness: 0.45, metalness: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.04, 24), iron); base.position.y = 0.02; g.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 12), iron); col.position.y = 0.38; g.add(col);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 40), std('#d9d2c4', { roughness: 0.4 })); top.position.y = 0.735; g.add(top);
  const linenTex = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e5c9a8'; x.lineWidth = 6; for (let i = 0; i < W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } });
  linenTex.wrapS = linenTex.wrapT = THREE.RepeatWrapping; linenTex.repeat.set(2, 2);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.445, 0.5, 0.2, 40, 1, true), new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.9, side: THREE.DoubleSide })); cloth.position.y = 0.655; g.add(cloth);
  const clothTop = new THREE.Mesh(new THREE.CircleGeometry(0.445, 40), new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.9 })); clothTop.rotation.x = -Math.PI / 2; clothTop.position.y = 0.752; g.add(clothTop);
  // a little vase of sweet peas in the middle
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.12, 12), std('#9fc7cf', { roughness: 0.1, metalness: 0.1 })); vase.position.y = 0.815; g.add(vase);
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), std(['#c58bd8', '#f29ab9', '#ffffff', '#d96fa0', '#b48be0'][i])); f.position.set(Math.cos(i * 1.3) * 0.03, 0.9 + 0.02 * hash(i), Math.sin(i * 1.3) * 0.03); g.add(f); }
  g.topY = 0.752;
  return shad(wrapS(g));
}
export function teacup() {
  const g = new THREE.Group(), por = std('#fbfbf7', { roughness: 0.25 }), rimM = std('#c9a04a', { roughness: 0.3, metalness: 0.6 });
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(0.028 + 0.017 * Math.pow(u, 0.7), u * 0.055)); }
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: '#fbfbf7', roughness: 0.25, side: THREE.DoubleSide })); g.add(cup);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), por); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002; g.add(bottom);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.041, 24), std('#a0612b', { roughness: 0.15 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.046; g.add(tea);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.002, 4, 32), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.055; g.add(rim);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12, Math.PI * 1.3), por); hd.position.set(0.05, 0.03, 0); hd.rotation.z = -Math.PI * 0.65; g.add(hd);
  const sauc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.008, 24), por); sauc.position.y = -0.004;
  g.saucer = wrapS(sauc); shad(g.saucer);
  return shad(wrapS(g));
}
export function pen() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.13, 10), std('#1f3e8c', { roughness: 0.3 })); b.position.y = 0.065; g.add(b);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.016, 10), std('#d9b44a', { metalness: 0.8, roughness: 0.3 })); tip.rotation.x = Math.PI; tip.position.y = -0.008; g.add(tip);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.05, 0.003), std('#d9b44a', { metalness: 0.8, roughness: 0.3 })); clip.position.set(0, 0.1, 0.006); g.add(clip);
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- the stone fountain
export const FOUNT = { rIn: 2.4, rOut: 2.78, rim: 0.5, water: 0.38 };
export function fountain() {
  const g = new THREE.Group();
  const stoneTex = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#d8cfbd'; x.fillRect(0, 0, W, H); for (let i = 0; i < 3000; i++) { const v = 150 + 70 * hash(i); x.fillStyle = `rgba(${v},${v - 8},${v - 22},0.25)`; x.fillRect(hash(i + 1) * W, hash(i + 2) * H, 3 + 5 * hash(i + 3), 3 + 5 * hash(i + 4)); } x.strokeStyle = 'rgba(90,80,64,0.35)'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, H); x.stroke(); } });
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(6, 1);
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 });
  const { rIn, rOut, rim } = FOUNT;
  // the basin wall: a lathe (outer face, a rounded coping, inner face, the floor)
  const prof = [[rOut, 0], [rOut, rim - 0.08], [rOut + 0.05, rim - 0.05], [rOut + 0.05, rim], [rIn - 0.03, rim], [rIn - 0.03, rim - 0.05], [rIn, rim - 0.08], [rIn, 0.06], [0.0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
  const wall = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 72), stone); g.add(wall);
  // the floor tiles under the water (blue-green glazed)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(rIn, 48), std('#5f9fa4', { roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.065; g.add(floor);
  // the water: a gently rippling surface (normals from two scrolling noise layers), a little see-through
  const nTex = canvasTex(256, 256, (x, W, H) => { const img = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.sin(i * 0.15 + Math.sin(j * 0.09) * 2) * 0.5 + Math.sin(j * 0.21 + i * 0.05) * 0.5; const k = (j * W + i) * 4; img.data[k] = 128 + 50 * a; img.data[k + 1] = 128 + 50 * Math.cos(j * 0.13 + i * 0.07); img.data[k + 2] = 255; img.data[k + 3] = 255; } x.putImageData(img, 0, 0); });
  nTex.colorSpace = THREE.NoColorSpace; nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping; nTex.repeat.set(3, 3);
  const wm = new THREE.MeshPhysicalMaterial({ color: '#5fb6c2', roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.78, normalMap: nTex, normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 1, clearcoatRoughness: 0.05 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(rIn, 64), wm); water.rotation.x = -Math.PI / 2; water.position.y = FOUNT.water; water.receiveShadow = true; g.add(water); g.water = water;
  // the urn on its plinth just outside the rim (+z side), spouting into the basin
  const urn = new THREE.Group(); urn.position.set(0, 0, rOut + 0.45); g.add(urn);
  rbox(0.7, 1.1, 0.7, 0.05, stone, 0, 0.55, 0, urn);
  rbox(0.82, 0.08, 0.82, 0.03, stone, 0, 1.12, 0, urn);
  const urnPts = [[0.08, 0], [0.16, 0.05], [0.12, 0.18], [0.2, 0.3], [0.36, 0.48], [0.4, 0.56], [0.34, 0.58]].map(([r, y]) => new THREE.Vector2(r, y));
  const u = new THREE.Mesh(new THREE.LatheGeometry(urnPts, 28), stone); u.position.y = 1.16; urn.add(u);
  const uw = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), wm); uw.rotation.x = -Math.PI / 2; uw.position.y = 1.72; urn.add(uw);
  // the jet: an arc of falling water from the urn's lip into the basin (a ribbon tube with a scrolling streak shader)
  const curve = new THREE.QuadraticBezierCurve3(v3(0, 1.72, -0.32), v3(0, 2.0, -0.95), v3(0, FOUNT.water, -1.55));
  const jetM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform float uT; void main(){ float s = 0.55 + 0.45 * sin(vU.x * 60.0 - uT * 25.0 + sin(vU.y * 30.0) * 2.0); float e = smoothstep(0.0, 0.15, vU.x) ; gl_FragColor = vec4(mix(vec3(0.55, 0.8, 0.88), vec3(1.0), s * 0.6), (0.45 + 0.35 * s) * e); }' });
  const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.04, 8, false), jetM); jet.position.copy(urn.position); g.add(jet); jet.userData.noAO = true;
  g.jet = jet; g.jetM = jetM; g.urn = urn; g.stone = stone;
  g.update = (t) => { jetM.uniforms.uT.value = t; nTex.offset.set(t * 0.03, t * 0.021); };
  shad(g); water.castShadow = false; jet.castShadow = false;
  return wrapS(g);
}

// ---------------------------------------------------------------- clipped hedges and the swan topiary
export function leafMat(base = '#3f7a35') {
  const tex = canvasTex(256, 256, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const g0 = 70 + 90 * hash(i); x.fillStyle = `rgba(${g0 * 0.45 | 0},${g0 | 0},${g0 * 0.35 | 0},0.5)`; x.beginPath(); x.ellipse(hash(i + 1) * W, hash(i + 2) * H, 3 + 3 * hash(i + 3), 2 + 2 * hash(i + 4), hash(i + 5) * 3, 0, 7); x.fill(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
}
export function hedge(len, h = 1.5, d = 0.9, mat = leafMat()) {
  const m = mat.clone(); m.map = mat.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(len / 1.2, h / 1.2);
  const b = new THREE.Mesh(new RoundedBoxGeometry(len, h, d, 4, 0.22), m); b.position.y = h / 2;
  const g = new THREE.Group(); g.add(b); return shad(wrapS(g));
}
// the swan: body, a curved neck, the head; the bush it was trimmed from (a lumpy mound) fades out as the swan fades in
export function swan(mat = leafMat('#467f38')) {
  const g = new THREE.Group();
  const sw = new THREE.Group(); g.add(sw);
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.5, 1.0, 3, 0.15), mat); plinth.position.y = 0.25; g.add(plinth);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat); body.scale.set(0.62, 0.42, 0.42); body.position.set(-0.1, 0.82, 0); sw.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 12), mat); tail.rotation.z = Math.PI / 2 + 0.5; tail.position.set(-0.75, 1.0, 0); sw.add(tail);
  for (const s of [-1, 1]) { const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat); wing.scale.set(0.5, 0.26, 0.1); wing.position.set(-0.15, 0.98, s * 0.37); wing.rotation.z = 0.25; sw.add(wing); }
  const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.35, 0.9, 0), v3(0.55, 1.25, 0), v3(0.42, 1.7, 0), v3(0.58, 1.95, 0)]), 20, 0.1, 10, false), mat); sw.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mat); head.scale.set(1.3, 0.9, 0.9); head.position.set(0.66, 1.98, 0); sw.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 10), mat); beak.rotation.z = -Math.PI / 2; beak.position.set(0.88, 1.95, 0); sw.add(beak);
  const bush = new THREE.Group(); g.add(bush);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), mat); const r = 0.42 + 0.18 * hash(i); b.scale.set(r, r * 0.9, r); b.position.set((hash(i + 3) - 0.5) * 1.0, 0.75 + hash(i + 7) * 0.9, (hash(i + 5) - 0.5) * 0.55); bush.add(b); }
  g.set = ({ swan = 0 } = {}) => { sw.visible = swan > 0.5; bush.visible = swan <= 0.5; };
  g.set({ swan: 0 });
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- worn and held props (metres; the director scales them to the wearer)
export function strawHat() {
  const g = new THREE.Group();
  const tex = canvasTex(256, 64, (x, W, H) => { x.fillStyle = '#e3c578'; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 6) { x.fillStyle = 'rgba(150,110,40,0.35)'; x.fillRect(i, 0, 2, H); } for (let j = 0; j < H; j += 8) { x.fillStyle = 'rgba(255,240,190,0.3)'; x.fillRect(0, j, W, 2); } });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(4, 1);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.015, 36), m); g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.14, 24), m); crown.position.y = 0.075; g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.035, 24, 1, true), std('#c0392b', { side: THREE.DoubleSide })); band.position.y = 0.03; g.add(band);
  return shad(g);
}
export function shears() {
  const g = new THREE.Group();
  const steel = std('#cfd5dc', { roughness: 0.25, metalness: 0.85 }), wood = std('#8a5a2f', { roughness: 0.7 });
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.rotation.y = s * 0.18; g.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.006, 0.3), steel); blade.position.set(0, 0, 0.17); arm.add(blade);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.28, 8), wood); handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, -0.14); arm.add(handle);
    g['arm' + (s > 0 ? 'R' : 'L')] = arm;
  }
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), steel); g.add(pivot);
  g.snip = (k) => { g.armR.rotation.y = 0.04 + 0.22 * k; g.armL.rotation.y = -0.04 - 0.22 * k; };
  return shad(g);
}
// a white cartoon glove with the thumb up (ep762's thumbGlove: the villagers' mitt hands can't make the gesture)
export function thumbGlove() {
  const g = new THREE.Group(), m = std('#fbfbf8', { roughness: 0.55 }), line = std('#2c2c33', { roughness: 0.6 });
  const fist = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.14, 0.13, 3, 0.05), m); g.add(fist);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.07, 4, 8), m); f.rotation.z = Math.PI / 2; f.position.set(0.02, 0.045 - i * 0.032, 0.068); g.add(f); }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.09, 4, 8), m); th.position.set(-0.05, 0.12, 0.02); th.rotation.z = 0.12; g.add(th);
  const nail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.006), std('#f1d9d9', { roughness: 0.4 })); nail.position.set(-0.056, 0.17, 0.05); g.add(nail);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.07, 16), m); cuff.position.set(0.0, -0.1, 0); g.add(cuff);
  const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.087, 0.006, 4, 24), line); c1.rotation.x = Math.PI / 2; c1.position.set(0, -0.08, 0); g.add(c1);
  return shad(g);
}
// removal overalls: a denim bib with two straps and a pocket badge (worn on a tiger's chest bone)
export function overallBib() {
  const g = new THREE.Group();
  const den = canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#3b5f93'; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 3) { x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(i, 0, 1, H); } x.strokeStyle = '#d9a640'; x.setLineDash([5, 4]); x.lineWidth = 2; x.strokeRect(10, 10, W - 20, H - 20); });
  const m = new THREE.MeshStandardMaterial({ map: den, roughness: 0.85 });
  const bib = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.24, 0.035, 2, 0.012), m); g.add(bib);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.02), m); st.position.set(s * 0.09, 0.2, -0.02); st.rotation.x = -0.35; g.add(st); const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 10), std('#d9b44a', { metalness: 0.8, roughness: 0.3 })); bt.rotation.x = Math.PI / 2; bt.position.set(s * 0.09, 0.1, 0.022); g.add(bt); }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#f4e2b0'; x.fillRect(0, 0, W, H); x.fillStyle = '#7a3a1a'; x.font = 'bold 50px sans-serif'; x.textAlign = 'center'; x.fillText('MOVERS', W / 2, 82); }), roughness: 0.8 }));
  badge.position.set(0, -0.02, 0.019); g.add(badge);
  return shad(g);
}

// ---------------------------------------------------------------- the seaplane: ~8.4 m long, 10.6 m span, floats; nose +z
export function seaplane() {
  const g = new THREE.Group();
  const white = std('#f4f5f2', { roughness: 0.35 }), red = std('#d62f2f', { roughness: 0.4 }), glass = std('#26384a', { roughness: 0.08, metalness: 0.3 }), dark = std('#2a2d33', { roughness: 0.5 }), metal = std('#b9c0c8', { roughness: 0.3, metalness: 0.7 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 4.6, 8, 20), white); fus.rotation.x = Math.PI / 2; fus.scale.set(1, 1, 1.0); fus.position.set(0, 1.9, 0.4); g.add(fus);
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.18, 3.2, 16), white); tailBoom.rotation.x = -Math.PI / 2; tailBoom.position.set(0, 2.05, -3.4); g.add(tailBoom);
  const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.735, 4.4, 4, 20, 1), red); stripe.rotation.x = Math.PI / 2; stripe.scale.set(1, 1, 0.14); stripe.position.set(0, 1.85, 0.4); g.add(stripe);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 1.1), red); fin.position.set(0, 2.85, -4.6); fin.rotation.x = -0.35; g.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.8), white); stab.position.set(0, 2.15, -4.7); g.add(stab);
  const wing = new THREE.Mesh(new RoundedBoxGeometry(10.6, 0.16, 1.6, 2, 0.06), white); wing.position.set(0, 2.85, 0.6); g.add(wing);
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.17, 1.61), red); tip.position.set(s * 4.75, 2.85, 0.6); g.add(tip);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6), metal); strut.position.set(s * 1.7, 2.05, 0.6); strut.rotation.z = s * 1.05; g.add(strut);
    // the floats
    const fl = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 4.0, 6, 14), white); fl.rotation.x = Math.PI / 2; fl.position.set(s * 1.25, 0.28, 0.5); g.add(fl);
    const fls = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 4.0), red); fls.position.set(s * 1.25 + s * 0.27, 0.3, 0.5); g.add(fls);
    for (const z of [-0.6, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), metal); p.position.set(s * 0.95, 0.95, z); p.rotation.z = s * 0.45; g.add(p); } }
  // cockpit and cabin windows
  const ws = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); ws.scale.set(0.98, 0.7, 1.1); ws.position.set(0, 2.2, 2.1); ws.rotation.x = 0.35; g.add(ws);
  for (const s of [-1, 1]) for (const z of [0.4, -0.6]) { const w = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.42, 0.62, 2, 0.08), glass); w.position.set(s * 0.71, 2.15, z); g.add(w); }
  // the door (left side, -x): hinged at its front edge, swings outward
  const door = new THREE.Group(); door.position.set(-0.73, 1.92, 1.25); g.add(door);
  const leaf = new THREE.Mesh(new RoundedBoxGeometry(0.05, 1.05, 0.85, 2, 0.04), white); leaf.position.set(0, 0, -0.43); door.add(leaf);
  const dwin = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.38, 0.52, 2, 0.06), glass); dwin.position.set(0, 0.18, -0.43); door.add(dwin);
  const gap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.0, 0.8), dark); gap.position.set(-0.7, 1.92, 0.82); g.add(gap);
  g.door = door;
  // the nose and the propeller
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.6, 20), red); cowl.rotation.x = Math.PI / 2; cowl.position.set(0, 1.9, 3.35); g.add(cowl);
  const spin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 16), metal); spin.rotation.x = Math.PI / 2; spin.position.set(0, 1.9, 3.85); g.add(spin);
  const prop = new THREE.Group(); prop.position.set(0, 1.9, 3.72); g.add(prop);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.04), dark); b.position.y = 0.55; const p = new THREE.Group(); p.rotation.z = i * Math.PI * 2 / 3; p.add(b); prop.add(p); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), new THREE.MeshBasicMaterial({ color: '#dddddd', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })); blur.position.z = 0.02; prop.add(blur); blur.userData.noAO = true;
  g.prop = prop; g.blur = blur;
  g.set = ({ t = 0, rpm = 0, door: d = 0 } = {}) => { prop.rotation.z = t * rpm; blur.material.opacity = clamp(rpm / 40) * 0.35; prop.children.forEach((c, i) => { if (i < 3) c.visible = rpm < 30; }); door.rotation.y = -d * 1.4; };
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- fish: instanced, code-built (0.45 m long, nose +z)
function fishGeo() {
  const body = new THREE.SphereGeometry(1, 16, 10); body.scale(0.07, 0.11, 0.21);
  const tail = new THREE.ConeGeometry(0.1, 0.14, 4); tail.rotateX(-Math.PI / 2); tail.scale(0.25, 1, 1); tail.translate(0, 0, -0.25);
  const dor = new THREE.ConeGeometry(0.05, 0.14, 3); dor.scale(0.2, 1, 1); dor.translate(0, 0.11, -0.02); dor.rotateX(-0.6);
  return mergeGeometries([body, tail, dor].map((g) => g.toNonIndexed()));
}
export function fishSchool(n) {
  const g = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.15 });
  const body = new THREE.InstancedMesh(fishGeo(), bm, n); body.castShadow = true; body.frustumCulled = false; g.add(body);
  const eyeG = new THREE.SphereGeometry(0.022, 8, 6), em = std('#101014', { roughness: 0.2 }), wm = std('#ffffff', { roughness: 0.3 });
  const eyes = new THREE.InstancedMesh(eyeG, em, n * 2); eyes.frustumCulled = false; g.add(eyes);
  const whites = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 6), wm, n * 2); whites.frustumCulled = false; g.add(whites);
  const COLS = ['#ff8a2a', '#f7c531', '#3fb3e8', '#ff5e6c', '#9ad04b', '#c78cff', '#f2f2f2', '#2f7fd6'];
  for (let i = 0; i < n; i++) body.setColorAt(i, new THREE.Color(COLS[i % COLS.length]));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = v3(1, 1, 1), P = v3(), off = v3();
  g.set = (list) => {
    for (let i = 0; i < n; i++) {
      const f = list[i];
      if (!f) { M.makeScale(0, 0, 0); body.setMatrixAt(i, M); eyes.setMatrixAt(i * 2, M); eyes.setMatrixAt(i * 2 + 1, M); whites.setMatrixAt(i * 2, M); whites.setMatrixAt(i * 2 + 1, M); continue; }
      E.set(f.pitch || 0, f.yaw || 0, f.roll || 0, 'YXZ'); Q.setFromEuler(E); SC.setScalar(S * (f.s || 1));
      M.compose(f.p, Q, SC); body.setMatrixAt(i, M);
      for (const s of [0, 1]) {
        off.set((s ? 1 : -1) * 0.055, 0.03, 0.12).multiplyScalar(S * (f.s || 1)).applyQuaternion(Q); P.copy(f.p).add(off);
        M.compose(P, Q, SC); whites.setMatrixAt(i * 2 + s, M);
        off.set((s ? 1 : -1) * 0.072, 0.03, 0.13).multiplyScalar(S * (f.s || 1)).applyQuaternion(Q); P.copy(f.p).add(off);
        M.compose(P, Q, SC); eyes.setMatrixAt(i * 2 + s, M);
      }
    }
    body.instanceMatrix.needsUpdate = true; eyes.instanceMatrix.needsUpdate = true; whites.instanceMatrix.needsUpdate = true;
  };
  return g;
}
// the two fish with a part: one carries a rose in its mouth, one winks (an eyelid)
export function heroFish({ colour = '#ff8a2a', rose = false, wink = false } = {}) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(fishGeo(), std(colour, { roughness: 0.3, metalness: 0.15 })); g.add(b);
  const eyes = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), std('#ffffff', { roughness: 0.3 })); w.position.set(s * 0.056, 0.03, 0.12); g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), std('#101014', { roughness: 0.2 })); p.position.set(s * 0.078, 0.03, 0.13); g.add(p);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.037, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(colour, { roughness: 0.4 })); lid.position.copy(w.position); lid.rotation.z = s * Math.PI / 2; lid.scale.set(1, 1, 1); g.add(lid); lid.visible = false;
    eyes.push({ w, p, lid, s });
  }
  // lips
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.012, 6, 14), std('#ff6f8a', { roughness: 0.4 })); lip.position.set(0, -0.01, 0.205); g.add(lip);
  if (rose) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), std('#3f7a2e')); stem.rotation.z = Math.PI / 2; stem.position.set(0.08, -0.01, 0.215); g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), std('#4f8f37')); leaf.scale.set(0.04, 0.006, 0.02); leaf.position.set(0.12, 0.0, 0.225); g.add(leaf);
    const parts = []; for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.035 - k * 0.01, 0.016, 6, 12); t.translate(0, 0, k * 0.012); parts.push(t); }
    const head = new THREE.Mesh(mergeGeometries(parts), std('#d0102e', { roughness: 0.45 })); head.rotation.y = Math.PI / 2; head.position.set(0.24, -0.01, 0.215); g.add(head);
  }
  g.wink = (k) => { const e = eyes[1]; e.lid.visible = k > 0.05; e.p.visible = k < 0.6; e.lid.scale.set(1, 1, 1); e.lid.rotation.x = (1 - k) * -1.5; };
  g.set = ({ wink: wk = 0 } = {}) => { if (wink) g.wink(wk); };
  return shad(wrapS(g));
}

// ---------------------------------------------------------------- the small planet (radius R scene units) for "the world is round"
export function globe(R = 1800) {
  const g = new THREE.Group();
  const u = { uT: { value: 0 }, uSun: { value: v3(0.4, 0.8, 0.3).normalize() }, uLand: { value: v3(0, 0, 1) } };
  const m = new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vW; uniform float uT; uniform vec3 uSun, uLand;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
      void main(){
        vec3 n = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float land = smoothstep(0.52, 0.56, fbm(n * 3.2) * 0.65 + 0.35 * smoothstep(0.55, 0.95, dot(n, normalize(uLand))));
        float shore = smoothstep(0.42, 0.52, fbm(n * 3.2) * 0.65 + 0.35 * smoothstep(0.55, 0.95, dot(n, normalize(uLand)))) - land;
        vec3 sea = mix(vec3(0.03, 0.18, 0.38), vec3(0.08, 0.42, 0.62), fbm(n * 14.0 + uT * 0.02));
        vec3 grass = mix(vec3(0.25, 0.5, 0.2), vec3(0.55, 0.62, 0.32), fbm(n * 20.0));
        vec3 c = mix(sea, grass, land); c = mix(c, vec3(0.35, 0.75, 0.78), shore * 0.7);
        c = mix(c, vec3(0.92, 0.85, 0.66), smoothstep(0.0, 0.04, land) * (1.0 - smoothstep(0.04, 0.12, land)) * 0.6);
        float cl = smoothstep(0.55, 0.75, fbm(n * 5.0 + vec3(uT * 0.01, 0.0, 0.0)));
        float L = max(dot(n, uSun), 0.0) * 0.85 + 0.25;
        c = mix(c * L, vec3(1.0) * (0.6 + 0.5 * L), cl * 0.75);
        vec3 Rf = reflect(-V, n); c += vec3(1.0, 0.9, 0.7) * pow(max(dot(Rf, uSun), 0.0), 60.0) * (1.0 - land) * 0.8;
        float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0); c = mix(c, vec3(0.55, 0.78, 1.0), rim * 0.65);
        gl_FragColor = vec4(c, 1.0); }` });
  const sph = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), m); g.add(sph); sph.userData.noAO = true;
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vW; void main(){ vec3 V = normalize(cameraPosition - vW); float r = pow(1.0 - abs(dot(normalize(vN), V)), 2.5); gl_FragColor = vec4(vec3(0.45, 0.7, 1.0) * r * 0.9, r); }' }));
  g.add(atm); atm.userData.noAO = true;
  g.u = u; g.R = R;
  return g;
}
export function wakeDots(n) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n);
  m.frustumCulled = false; m.userData.noAO = true; return m;
}

// ---------------------------------------------------------------- a big bag of crisps (0.34 m), the "snacks"
export function snackBag() {
  const g = new THREE.Group();
  const tex = canvasTex(256, 320, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffcf2e'); gr.addColorStop(1, '#ff8a1c'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = '#d6262f'; x.beginPath(); x.ellipse(W / 2, H * 0.42, 110, 60, -0.15, 0, 7); x.fill(); x.fillStyle = '#fff7e0'; x.font = 'bold 64px "Arial Black", sans-serif'; x.textAlign = 'center'; x.fillText('CRISPS', W / 2, H * 0.47);
    x.fillStyle = '#f7d36b'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(60 + i * 34, H * 0.78 + (i % 2) * 14, 26, 18, i, 0, 7); x.fill(); } });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.35 });
  const geo = new RoundedBoxGeometry(0.24, 0.34, 0.07, 3, 0.03); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - Math.pow(Math.abs(y) / 0.17, 4) * 0.75; p.setZ(i, p.getZ(i) * k); }   // pillowed, crimped ends
  geo.computeVertexNormals();
  const b = new THREE.Mesh(geo, m); b.position.y = 0.17; g.add(b);
  return shad(wrapS(g));
}
// the stern's name board: REBOUND in gold leaf on a dark blue transom plate (0.62 x 0.17 m), facing -z
export function sternName() {
  const tex = canvasTex(1024, 280, (x, W, H) => { x.fillStyle = '#1d2f55'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e3b64a'; x.lineWidth = 10; x.strokeRect(18, 18, W - 36, H - 36);
    const gr = x.createLinearGradient(0, 60, 0, 220); gr.addColorStop(0, '#fff1b0'); gr.addColorStop(0.5, '#e8b23c'); gr.addColorStop(1, '#a86f12');
    x.fillStyle = gr; x.font = 'bold 168px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('REBOUND', W / 2, H / 2 + 8);
    x.strokeStyle = 'rgba(80,50,10,0.6)'; x.lineWidth = 3; x.strokeText('REBOUND', W / 2, H / 2 + 8); });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.17), m); pl.rotation.y = Math.PI;
  const g = new THREE.Group(); g.add(pl); return wrapS(g);
}
