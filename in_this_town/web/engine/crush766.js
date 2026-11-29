// Episode 766 (UNH-007 "Your Crush Looks Up in Ten Seconds", an original RelatableDZack-style skit): the set, the props and
// the effects. Polyfork models (web/assets/polyfork/, credits in LICENCE_ep766.md): the café storefront, counter, pastry case,
// table sets, parasols, patio heater, flat-screen TV, wall sconce, promenade paving, balustrade railing, lamp posts, bench,
// litter bin, planters and the herring gull (its own Fly clip, held mid-flap). Built here in code: the bistro tables and
// chairs the cast sits on (exact measures for the clipping probe), the patio umbrella rig that snaps shut and reopens, the
// split-flap clock, the SWEET NOTHINGS label, the league-table screen, the transfer form and clipboard, the book, the iced
// drink, the frozen wave (spray that holds in the air), 40,000 butterflies (one instanced mesh, wings flapped in the vertex
// shader), the heart-eclipse impact pass and the heart's shadow caster.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { v3, clamp, lerp, smooth } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { S, loadPF, pf, pfMany, pfBox } from './shadowtown.js';
import { canvasTex } from './popquiz762.js';
import { altiCanvas } from './altiface.js';

export const PF766 = ['cafe-storefront-unit-443728', 'cafe-counter-d8b226', 'cafe-table-set-1868d1', 'patio-heater-1559f3', 'pastry-display-case-8bcce5',
  'balustrade-railing-run-2be0d5', 'promenade-paving-tile-5656ce', 'seafront-litter-bin-2e001f', 'cafe-wall-sconce-1ee40b', 'flat-screen-television-97b1f3',
  'back-to-back-promenade-8c153b', 'cafe-parasol-61a313', 'flower-planter-550bfb', 'seafront-lamp-post-28bada'];
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const shadowAll = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export const SEA_Y = -13;      // the sea under the promenade wall
export const RAIL_Z = -14;     // the promenade's sea edge

// ---------------------------------------------------------------- a bistro chair (sitter faces +z; the seat's centre at the origin's x / z)
export function bistroChair({ seatY = 1.6, r = 0.95, frame = '#2b2f2c', seat = '#c79a5a' } = {}) {
  const g = new THREE.Group(), fm = std(frame, { roughness: 0.45, metalness: 0.35 });
  const weave = canvasTex(256, 256, (x, W, H) => { x.fillStyle = seat; x.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? 'rgba(255,240,210,0.28)' : 'rgba(60,30,10,0.22)'; x.fillRect(i * 16, j * 16, 16, 16); } });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, 0.14, 32), std('#ffffff', { map: weave, roughness: 0.8 })); top.position.y = seatY - 0.07; g.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 40), fm); rim.rotation.x = Math.PI / 2; rim.position.y = seatY - 0.07; g.add(rim);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const L = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, seatY, 8), fm); L.position.set(a * r * 0.62, seatY / 2 - 0.05, b * r * 0.62); L.rotation.set(b * 0.08, 0, -a * 0.08); g.add(L);
  }
  // the back: two posts and a curved band behind the seat (z < 0)
  const bh = 1.7, back = new THREE.Group(); g.add(back);
  for (const a of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, bh, 8), fm); p.position.set(a * r * 0.7, seatY + bh / 2 - 0.05, -r * 0.72); p.rotation.x = -0.12; back.add(p); }
  for (const [y, h] of [[seatY + bh - 0.35, 0.36], [seatY + 0.75, 0.12]]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, h, 24, 1, true, Math.PI * 0.72, Math.PI * 0.56), std(h > 0.2 ? seat : frame, { side: THREE.DoubleSide, map: h > 0.2 ? weave : null }));
    band.position.set(0, y, -0.12); band.rotation.x = -0.12; back.add(band);
  }
  shadowAll(g);
  g.userData = { seatY, r, backZ: -r * 0.72 - 0.06 };
  return g;
}
// a bistro table: a round marble top on a pedestal
export function bistroTable({ topY = 2.6, r = 1.5 } = {}) {
  const g = new THREE.Group(), fm = std('#2b2f2c', { roughness: 0.45, metalness: 0.35 });
  const marble = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#f3f0ea'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(150,150,160,0.35)'; x.lineWidth = 1.5; for (let i = 0; i < 14; i++) { x.beginPath(); let px = hash(i) * W, py = hash(i + 9) * H; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (hash(i * 9 + k) - 0.3) * 50; py += (hash(i * 7 + k + 3) - 0.5) * 40; x.lineTo(px, py); } x.stroke(); } });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 40), std('#ffffff', { map: marble, roughness: 0.3 })); top.position.y = topY - 0.06; g.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 48), fm); edge.rotation.x = Math.PI / 2; edge.position.y = topY - 0.08; g.add(edge);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, topY - 0.1, 12), fm); post.position.y = (topY - 0.1) / 2; g.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.12, 24), fm); base.position.y = 0.06; g.add(base);
  shadowAll(g); g.userData = { topY, r };
  return g;
}

// ---------------------------------------------------------------- the patio umbrella: a two-state rig
// u.set({ close 0..1 (open .. snapped shut into a bell), bend (radians the upper pole leans toward +x), tilt (the canopy's own lean) })
// The hub sits on the top of the upper pole; the canopy hangs from the hub.
export function umbrella({ H = 8.6, joint = 4.0, R = 6.0, ribs = 8, cols = ['#f6f1e7', '#e2584a'] } = {}) {
  const g = new THREE.Group(), pm = std('#e9e4da', { roughness: 0.4, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.35, 24), std('#5b5f62', { roughness: 0.6 })); base.position.y = 0.18; g.add(base);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, joint, 10), pm); lower.position.y = joint / 2; g.add(lower);
  const upper = new THREE.Group(); upper.position.y = joint; g.add(upper);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, H - joint, 10), pm); up.position.y = (H - joint) / 2; upper.add(up);
  const crank = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 16), pm); crank.position.set(0.15, 0.2, 0); crank.rotation.y = Math.PI / 2; upper.add(crank);
  const hub = new THREE.Group(); hub.position.y = H - joint; upper.add(hub);
  const can = new THREE.Group(); hub.add(can);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), pm); fin.position.y = 0.35; can.add(fin);
  const NA = ribs * 8, NS = 16, NV = 3, nr = NS + NV;   // rows: canopy NS + valance NV
  const pos = new Float32Array((NA + 1) * (nr + 1) * 3), col = new Float32Array((NA + 1) * (nr + 1) * 3), idx = [];
  const ca = new THREE.Color(cols[0]).convertSRGBToLinear(), cb = new THREE.Color(cols[1]).convertSRGBToLinear();
  for (let i = 0; i <= NA; i++) for (let j = 0; j <= nr; j++) { const k = i * (nr + 1) + j, panel = Math.floor(((i + 0.5) / NA) * ribs) % 2, c = j > NS ? cb : panel ? cb : ca; col.set([c.r, c.g, c.b], k * 3); }
  for (let i = 0; i < NA; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const fab = new THREE.Mesh(geo, std('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 })); fab.castShadow = true; fab.receiveShadow = true; fab.frustumCulled = false; can.add(fab);
  // ribs (thin bars on the underside, along the panel seams)
  const ribM = []; for (let r = 0; r < ribs; r++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), pm); can.add(m); ribM.push(m); }
  shadowAll(g);
  const prof = (s, phi, close, sag) => {   // the canopy surface point: s 0 (hub) .. 1 (hem), phi round the pole
    const fold = 1 - 0.1 * Math.pow(Math.sin(phi * ribs / 2), 2);                 // panels sag between ribs
    // open: a shallow cone with droop
    const ro = s * R * (0.96 + 0.04 * fold), yo = -s * R * 0.26 - s * s * 0.5 - (1 - fold) * s * 0.25;
    // closed: a bell round the man under it (hub over his head): out to radius RB fast, then straight down
    const RB = 2.55 * (1 - 0.1 * Math.pow(Math.sin(phi * ribs / 2), 2)), q = clamp(s / 0.28), w = clamp((s - 0.28) / 0.72);
    const rc = s < 0.28 ? RB * Math.sin(q * Math.PI / 2) : RB + 0.12 * w, yc = s < 0.28 ? -1.2 * (1 - Math.cos(q * Math.PI / 2)) - 0.3 * q : -1.5 - w * 4.25;
    const k = close; let r = lerp(ro, rc, k), y = lerp(yo, yc, k);
    if (sag) { const d = Math.max(0, Math.cos(phi - sag.phi)); y -= sag.amt * d * s * s; }
    return [Math.cos(phi) * r, y, Math.sin(phi) * r];
  };
  const u = {
    group: g, upper, hub, can, fab, R, H, joint, ribs,
    set({ close = 0, bend = 0, tilt = 0, sag = null } = {}) {
      upper.rotation.z = -bend; can.rotation.z = bend - tilt;
      for (let i = 0; i <= NA; i++) {
        const phi = (i / NA) * Math.PI * 2;
        for (let j = 0; j <= nr; j++) {
          const k = (i * (nr + 1) + j) * 3;
          if (j <= NS) { const p = prof(j / NS, phi, close, sag); pos[k] = p[0]; pos[k + 1] = p[1]; pos[k + 2] = p[2]; }
          else { const p = prof(1, phi, close, sag), v = (j - NS) / NV; pos[k] = p[0] * (1 + 0.004 * v); pos[k + 1] = p[1] - 0.55 * v; pos[k + 2] = p[2] * (1 + 0.004 * v); }
        }
      }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      ribM.forEach((m, r) => { const phi = (r / ribs) * Math.PI * 2, a = prof(0.08, phi, close, sag), b = prof(0.98, phi, close, sag);
        const A = v3(a[0], a[1] - 0.06, a[2]), B = v3(b[0], b[1] - 0.06, b[2]); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, A.distanceTo(B), 1);
        m.quaternion.setFromUnitVectors(v3(0, 1, 0), B.clone().sub(A).normalize()); });
    },
    // the bell's inner radius at a height below the hub (for the clipping probe), in hub space
    bellR(yHub, phi = 0) { const RB = 2.55 * (1 - 0.1 * Math.pow(Math.sin(phi * ribs / 2), 2)); return yHub > -1.5 ? RB * clamp(Math.sqrt(Math.max(0, -yHub) / 1.5)) : RB; },
  };
  u.set({});
  return u;
}

// ---------------------------------------------------------------- the split-flap clock (two cards), digits '0'-'9' and ' '
export function flipClock({ w = 1.9, h = 2.7 } = {}) {
  const g = new THREE.Group(), cache = new Map();
  const card = (ch) => { if (!cache.has(ch)) cache.set(ch, canvasTex(256, 364, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2c2d31'); gr.addColorStop(0.5, '#1d1e21'); gr.addColorStop(1, '#2c2d31'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f4f1e8'; x.font = '900 300px ITTInter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (ch !== ' ') x.fillText(ch, W / 2, H / 2 + 14);
    x.fillStyle = '#0b0b0c'; x.fillRect(0, H / 2 - 3, W, 6); })); return cache.get(ch); };
  const housing = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.9, h + 1.3, 0.7), std('#3a3d42', { roughness: 0.5, metalness: 0.3 })); housing.position.set(0, -0.2, -0.38); g.add(housing);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 1.1, 0.16, 0.8), std('#c9a24a', { roughness: 0.35, metalness: 0.6 })); trim.position.set(0, h / 2 + 0.47, -0.36); g.add(trim);
  const trim2 = trim.clone(); trim2.position.y = -h / 2 - 0.87; g.add(trim2);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 + 0.4, 0.5), new THREE.MeshStandardMaterial({ map: canvasTex(512, 64, (x, W, H) => { x.fillStyle = '#3a3d42'; x.fillRect(0, 0, W, H); x.fillStyle = '#e9dcb6'; x.font = '800 38px ITTInter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SECONDS', W / 2, H / 2 + 2); }), roughness: 0.6 }));
  plate.position.set(0, -h / 2 - 0.45, 0.0); g.add(plate);
  const quad = (half, back = false) => {   // a half card; uv on the matching half of the digit
    const q = new THREE.PlaneGeometry(w, h / 2); if (back) q.rotateY(Math.PI);
    q.translate(0, half > 0 || back ? h / 4 : -h / 4, 0);
    const p = q.attributes.position, uv = q.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, 0.5 + x / w, back ? 0.5 - y / h : 0.5 + y / h); }
    return q;
  };
  const slots = [-1, 1].map((sd) => {
    const s = new THREE.Group(); s.position.x = sd * (w / 2 + 0.06); g.add(s);
    const mk = (geo) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55, color: '#ffffff' })); return m; };
    const top = mk(quad(1)), bot = mk(quad(-1)); s.add(top, bot);
    const flap = new THREE.Group(); s.add(flap); flap.position.z = 0.02;
    const ff = mk(quad(1)), fb = mk(quad(1, true)); fb.position.z = -0.004; flap.add(ff, fb);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w, h / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0 })); sh.position.set(0, -h / 4, 0.005); s.add(sh);
    return { top, bot, flap, ff, fb, sh };
  });
  const setMap = (m, ch) => { const t = card(ch); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } };
  g.userData = { w, h };
  // from / to: two-character strings; k: 0..1 flap progress (each card's flap is offset a little)
  g.set = (from, to, k) => slots.forEach((s, i) => {
    const kk = clamp(k * 1.15 - i * 0.15), a = Math.PI * kk * kk * (3 - 2 * kk), o = from[i], n = to[i];
    setMap(s.top, kk > 0 ? n : o); setMap(s.bot, a > Math.PI / 2 ? n : o); setMap(s.ff, o); setMap(s.fb, n);
    s.flap.rotation.x = a; s.flap.visible = kk > 0 && kk < 1; s.sh.material.opacity = 0.35 * Math.sin(a);
  });
  g.set('10', '10', 0);
  return g;
}

// ---------------------------------------------------------------- small props
export function label(text1, text2, w = 2.6, h = 0.8) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(640, 200, (x, W, H) => {
    x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c77b8f'; x.lineWidth = 8; x.strokeRect(8, 8, W - 16, H - 16);
    x.fillStyle = '#9c2f52'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 64px ITTInter, Arial'; x.fillText(text1, W / 2, H * 0.38);
    x.fillStyle = '#5a4a46'; x.font = 'italic 700 40px ITTInter, Georgia'; x.fillText(text2, W / 2, H * 0.74); }) }));
  m.castShadow = false; return m;
}
export function book({ w = 1.25, h = 1.7, th = 0.32, cover = '#c2566e' } = {}) {   // a hardback, spine along y at x = 0; open(k) swings the covers
  const g = new THREE.Group(), cm = std(cover, { roughness: 0.55 }), pg = std('#f5efdf', { roughness: 0.9 });
  const halves = [-1, 1].map((sd) => {
    const p = new THREE.Group(); g.add(p);
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), cm); c.position.set(sd * w / 2, 0, 0); p.add(c);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, h - 0.08, th / 2 - 0.04), pg); pages.position.set(sd * (w / 2 - 0.02), 0, (th / 4)); p.add(pages);
    return p;
  });
  const lines = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 - 0.3, h - 0.3), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: canvasTex(256, 160, (x, W, H) => { x.fillStyle = 'rgba(60,60,70,0.5)'; for (let i = 0; i < 14; i++) for (const s of [0, 1]) x.fillRect(s * W / 2 + 14, 14 + i * 9.5, W / 2 - 28 - (i % 4) * 9, 3); }) }));
  lines.position.z = th / 2 + 0.002; g.add(lines);
  shadowAll(g);
  // k = 0: open flat (pages up, +z); k = 1: closed (the left half folded onto the right)
  g.set = (k) => { halves[0].rotation.y = -Math.PI * k * 0.98; halves[0].position.z = 0; lines.visible = k < 0.2; };
  g.set(0); g.userData = { w, h, th };
  return g;
}
export function icedDrink() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.27, 1.0, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0, transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide }));
  glass.position.y = 0.5; g.add(glass); glass.userData.noAO = true;
  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.78, 20), std('#e07a3a', { roughness: 0.2, emissive: '#5a2408', emissiveIntensity: 0.3 })); tea.position.y = 0.42; g.add(tea);
  const ice = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), std('#eaf6ff', { roughness: 0.1 })); ice.position.set(0.05, 0.78, 0.02); ice.rotation.set(0.4, 0.3, 0.2); g.add(ice);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 8), std('#e94c6f', { roughness: 0.4 })); straw.position.set(-0.08, 1.05, 0.05); straw.rotation.z = 0.45; g.add(straw);
  g.straw = straw;
  // the straw's top end in the glass's frame
  g.strawTip = () => straw.localToWorld(v3(0, 0.85, 0));
  shadowAll(g);
  return g;
}
export function napkin() { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.7), std('#f7f4ee', { roughness: 0.95 })); m.castShadow = true; m.receiveShadow = true; return m; }
export function pen() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), std('#1f3c8f', { roughness: 0.4 })); g.add(b); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 8), std('#d6d6d6', { metalness: 0.6, roughness: 0.3 })); tip.position.y = -0.43; tip.rotation.x = Math.PI; g.add(tip); shadowAll(g); return g; }
export function clipboard() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.06), std('#9c6b3c', { roughness: 0.7 })); g.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.1), std('#c8c8c8', { metalness: 0.7, roughness: 0.3 })); c.position.set(0, 0.68, 0.05); g.add(c);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.25), std('#ffffff', { map: canvasTex(200, 260, (x, W, H) => { x.fillStyle = '#fdfdf8'; x.fillRect(0, 0, W, H); x.fillStyle = '#222'; x.font = '800 22px ITTInter, Arial'; x.fillText('MATCH LOG', 20, 40); x.fillStyle = '#888'; for (let i = 0; i < 9; i++) x.fillRect(20, 64 + i * 20, W - 40 - (i % 3) * 20, 4); }) }));
  p.position.z = 0.035; g.add(p); shadowAll(g); return g;
}
// the transfer form: "TRANSFER REQUEST", a few lines, the signature drawn to progress s
export function transferForm(w = 1.3, h = 1.7) {
  const cv = document.createElement('canvas'); cv.width = 390; cv.height = 510; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true;
  let last = -1;
  m.set = (s) => { const k = Math.round(clamp(s) * 40); if (k === last) return; last = k; const x = cv.getContext('2d'), W = cv.width, H = cv.height;
    x.fillStyle = '#fbfaf4'; x.fillRect(0, 0, W, H); x.fillStyle = '#1d6b3a'; x.fillRect(0, 0, W, 70);
    x.fillStyle = '#ffffff'; x.font = '900 34px ITTInter, Arial'; x.textAlign = 'center'; x.fillText('TRANSFER REQUEST', W / 2, 48);
    x.textAlign = 'left'; x.fillStyle = '#333'; x.font = '700 22px ITTInter, Arial';
    [['FROM', 'SUNDAY DIV. 9'], ['TO', 'ONE PLACE UP'], ['FEE', '1 x ICED TEA']].forEach(([a, b], i) => { x.fillStyle = '#777'; x.fillText(a, 24, 120 + i * 62); x.fillStyle = '#222'; x.fillText(b, 120, 120 + i * 62); x.fillStyle = '#bbb'; x.fillRect(118, 128 + i * 62, W - 140, 2); });
    x.fillStyle = '#777'; x.fillText('SIGNED', 24, 440); x.fillStyle = '#bbb'; x.fillRect(118, 448, W - 140, 2);
    if (k > 0) { x.strokeStyle = '#1f3c8f'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); const n = Math.round(k / 40 * 60);
      for (let i = 0; i <= n; i++) { const u = i / 60, px = 125 + u * 230, py = 432 - 18 * Math.sin(u * 23) * (0.6 + 0.4 * Math.sin(u * 7)) - (u < 0.1 ? 10 : 0); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
    tx.needsUpdate = true; };
  m.set(0);
  return m;
}
// a newspaper (folded, held open: two pages)
export function newspaper() {
  const g = new THREE.Group();
  const tx = canvasTex(512, 320, (x, W, H) => { x.fillStyle = '#efece3'; x.fillRect(0, 0, W, H); x.fillStyle = '#222'; x.font = '900 34px Georgia, serif'; x.fillText('THE DAILY TIDE', 18, 42); x.fillRect(14, 54, W - 28, 3);
    x.font = '800 22px Georgia, serif'; x.fillText('Local gull', 18, 90); x.fillText('rests on air', 18, 116); x.fillStyle = '#666'; for (let c = 0; c < 4; c++) for (let i = 0; i < 9; i++) x.fillRect(18 + c * 124, 140 + i * 18, 108 - (i % 3) * 12, 5);
    x.fillStyle = '#9aa3ad'; x.fillRect(268, 70, 220, 60); });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, side: THREE.DoubleSide })); p.position.set(sd * 0.68, 0, 0); p.rotation.y = -sd * 0.18; g.add(p); }
  shadowAll(g); return g;
}
// a white cafe apron for the cat (a front panel and a neck strap)
export function apron(w = 1.1, h = 1.2) {
  const g = new THREE.Group(), m = std('#f6f3ec', { roughness: 0.9, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.add(p);
  const pk = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.5, h * 0.22), std('#e3ddd0', { side: THREE.DoubleSide })); pk.position.set(0, -h * 0.12, 0.01); g.add(pk);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(w * 1.25, 0.08, 0.04), m); tie.position.set(0, h * 0.18, -0.02); g.add(tie);
  shadowAll(g); return g;
}
// referee stripes (a canvas map for the eagle's top)
export const stripes = () => { const t = canvasTex(128, 128, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#141414' : '#f4f4f0'; x.fillRect(i * W / 8, 0, W / 8, H); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; };
// a whistle on a cord
export function whistle() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.16, 4, 10), std('#d9d9de', { metalness: 0.8, roughness: 0.25 })); b.rotation.z = Math.PI / 2; g.add(b); shadowAll(g); return g; }

// ---------------------------------------------------------------- the league table on the café TV
// photos: { her: canvas, him: canvas }; set(k): k 0 = his row at the bottom, 1 = moved up one place
export function leagueScreen(photos, w = 5.6, h = 3.15) {
  const cv = document.createElement('canvas'); cv.width = 960; cv.height = 540; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }));
  m.userData.noAO = true;
  const names = ['THE PIER CATS', 'GULL CITY', 'FC LIGHTHOUSE', 'SANDCASTLE UTD', 'SEAWEED ROVERS', 'YOU'];
  let last = -1;
  m.set = (k) => { const q = Math.round(clamp(k) * 30); if (q === last) return; last = q; const x = cv.getContext('2d'), W = 960, H = 540;
    x.fillStyle = '#0e1a3a'; x.fillRect(0, 0, W, H);
    // PREMIER: her, top
    x.fillStyle = '#c9a227'; x.fillRect(0, 0, W, 64); x.fillStyle = '#0e1a3a'; x.font = '900 44px ITTInter, Arial'; x.textAlign = 'left'; x.fillText('PREMIER', 24, 47); x.textAlign = 'right'; x.fillText('PTS', W - 24, 47);
    x.fillStyle = '#1d3266'; x.fillRect(0, 70, W, 96); x.fillStyle = '#ffd54a'; x.font = '900 52px ITTInter, Arial'; x.textAlign = 'left'; x.fillText('1', 22, 136);
    x.drawImage(photos.her, 70, 74, 88, 88); x.fillStyle = '#ffffff'; x.font = '900 46px ITTInter, Arial'; x.fillText('HER', 178, 135); x.textAlign = 'right'; x.fillText('99', W - 24, 135);
    // SUNDAY DIVISION 9
    x.fillStyle = '#7d8aa6'; x.fillRect(0, 178, W, 52); x.fillStyle = '#0e1a3a'; x.textAlign = 'left'; x.font = '900 36px ITTInter, Arial'; x.fillText('SUNDAY DIVISION 9', 24, 216);
    const rh = 50, y0 = 236, e = q / 30, sw = e * e * (3 - 2 * e);
    for (let i = 0; i < 6; i++) {
      let row = i; if (i === 4) row = 4 + sw; if (i === 5) row = 5 - sw;
      const y = y0 + row * rh;
      x.fillStyle = i === 5 ? '#3a1f4a' : row % 2 < 1 ? '#15244a' : '#1a2c57'; x.fillRect(0, y, W, rh - 3);
      x.fillStyle = i === 5 ? '#ff8fb1' : '#c8d2ea'; x.font = '800 30px ITTInter, Arial'; x.textAlign = 'left';
      x.fillText(String(Math.round(row) + 15), 22, y + 35);
      if (i === 5) x.drawImage(photos.him, 70, y + 2, 43, 43);
      x.fillText(names[i], i === 5 ? 126 : 76, y + 35); x.textAlign = 'right'; x.fillText(String(i === 5 ? 0 : 9 - i), W - 24, y + 35);
    }
    tx.needsUpdate = true; };
  m.set(0);
  return m;
}
// a small portrait for the league table: skin square, hair, an Alti face (the face canvas is 700 px)
export function portrait({ skin, hair, face, bows = false, white = false }) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#6f9fd6'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = hair; if (white) { x.beginPath(); x.ellipse(128, 70, 110, 70, 0, 0, Math.PI * 2); x.fill(); } else { x.fillRect(24, 34, 208, 210); }
  x.fillStyle = skin; x.fillRect(48, 56, 160, 170);
  x.drawImage(altiCanvas(face), 18, 30, 220, 220);
  x.fillStyle = hair; if (white) { for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(40 + i * 28, 60); x.lineTo(54 + i * 28, 110); x.lineTo(68 + i * 28, 60); x.fill(); } x.fillRect(30, 26, 196, 42); } else { x.fillRect(40, 30, 176, 40); }
  if (bows) { x.fillStyle = '#ff8fb8'; for (const bx of [40, 216]) { x.beginPath(); x.moveTo(bx, 44); x.lineTo(bx - 26, 26); x.lineTo(bx - 26, 62); x.fill(); x.beginPath(); x.moveTo(bx, 44); x.lineTo(bx + 26, 26); x.lineTo(bx + 26, 62); x.fill(); } }
  return c;
}

// ---------------------------------------------------------------- the gull (Polyfork's herring gull, its Fly clip held at a time)
export async function gull(scale = 3.4) {
  const g = await new GLTFLoader().loadAsync('/web/assets/polyfork/herring-gull-base.glb');
  const m = SkeletonUtils.clone(g.scene); m.scale.setScalar(S * scale / 3.4); shadowAll(m);
  const mix = new THREE.AnimationMixer(m), clip = g.animations.find((a) => a.name === 'Fly') || g.animations[0], act = mix.clipAction(clip); act.play();
  const root = new THREE.Group(); root.add(m);
  root.pose = (tt) => { act.time = ((tt % clip.duration) + clip.duration) % clip.duration; mix.update(0); };
  root.pose(0.2);
  return root;
}

// ---------------------------------------------------------------- spray: white water drops on ballistic paths (the wave against the wall, the splash)
// sp.set(list) with list = [{ t: age, p0, v, s }]: instances placed at p0 + v t - g t^2 / 2
export function spray(scene, n = 900, colour = '#f6fbff') {
  const geo = new THREE.IcosahedronGeometry(1, 1), m = std(colour, { roughness: 0.35, emissive: '#cfe3f2', emissiveIntensity: 0.35, transparent: true, opacity: 0.7, depthWrite: false });
  const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = v3(1, 1, 1), p = v3(), vel = v3(), UP = v3(0, 1, 0);
  im.set = (list, G = 30) => { let k = 0;
    for (const d of list) { if (k >= n) break; if (d.t < 0) continue; p.copy(d.p0).addScaledVector(d.v, d.t); p.y -= 0.5 * G * d.t * d.t; if (d.floor != null && p.y < d.floor) continue;
      const s = d.s * (d.grow ? 1 + d.grow * d.t : 1) * (d.fade ? clamp(1 - d.t / d.fade) : 1); if (s <= 0.001) continue;
      vel.copy(d.v); vel.y -= G * d.t; const spd = vel.length(); q.setFromUnitVectors(UP, vel.multiplyScalar(1 / (spd + 1e-6)));   // each drop a streak along its motion
      sc.set(s * 0.45, s * (d.stretch || 1) * (1 + Math.min(3.2, spd * 0.09)), s * 0.45); M.compose(p, q, sc); im.setMatrixAt(k++, M); }
    im.count = k; im.instanceMatrix.needsUpdate = true; };
  im.set([]);
  return im;
}

// ---------------------------------------------------------------- the splash column: a white crown of water thrown up where he lands
// .set(a): a = seconds since the splash (hidden before); rises fast, hangs, collapses into the sea
export function splashColumn(H = 26, R0 = 2.2) {
  const pts = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2(R0 * (0.42 + 0.58 * Math.pow(1 - y, 3)) + 1.1 * Math.pow(y, 3) + 0.25 * Math.sin(y * 9), y)); }
  const geo = new THREE.LatheGeometry(pts, 40);
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };   // seeded: every render process draws the same streaks
  const alpha = canvasTex(256, 256, (x, W, Hh) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 170; i++) { const cx = rnd() * W, w = 2 + rnd() * 7, top = Hh * (0.02 + 0.3 * rnd());
      const g = x.createLinearGradient(0, top, 0, Hh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0.95)'); x.fillStyle = g; x.fillRect(cx, top, w, Hh - top); } });
  alpha.wrapS = THREE.RepeatWrapping; alpha.repeat.set(3, 1);   // canvas top = the column's top (it frays into streaks there)
  const m = std('#ffffff', { roughness: 0.65, emissive: '#dcecf8', emissiveIntensity: 0.55, transparent: true, alphaMap: alpha, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 2;
  const g = new THREE.Group(); g.add(mesh); g.visible = false;
  g.set = (a) => { g.visible = a > 0 && a < 2.6; if (!g.visible) return;
    const up = 1 - Math.exp(-a * 6), fall = clamp((a - 0.55) / 1.3), h = H * up * (1 - 0.85 * fall * fall);
    mesh.scale.set(1 + 0.6 * a, Math.max(0.01, h), 1 + 0.6 * a); m.opacity = 0.92 * (1 - clamp((a - 1.4) / 1.1)); mesh.rotation.y = a * 0.4; };
  return g;
}

// ---------------------------------------------------------------- butterflies: one instanced mesh, the wings flap in the vertex shader
// bf.place(i, px,py,pz, fx,fy,fz, ux,uy,uz, s): body along f, the wing plane's normal u (orthogonalised here), size s (0 hides)
export function butterflies(n = 40000) {
  const tex = canvasTex(256, 128, (x, W, H) => {
    x.clearRect(0, 0, W, H);
    const wing = (sd) => { x.save(); x.translate(W / 2, H / 2); x.scale(sd, 1);
      x.beginPath(); x.moveTo(4, -6); x.bezierCurveTo(40, -66, 118, -64, 122, -30); x.bezierCurveTo(124, -8, 70, 2, 4, 2); x.closePath();   // forewing (head is +y -> canvas up = -y)
      x.moveTo(4, 4); x.bezierCurveTo(60, 8, 104, 20, 96, 46); x.bezierCurveTo(86, 64, 30, 56, 4, 12); x.closePath();
      const gr = x.createRadialGradient(20, 0, 4, 40, 0, 120); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.75, '#f2f2f2'); gr.addColorStop(1, '#8a8a8a'); x.fillStyle = gr; x.fill();
      x.lineWidth = 7; x.strokeStyle = '#2a2a2a'; x.stroke();
      x.fillStyle = '#ffffff'; for (const [a, b, r] of [[100, -36, 6], [86, -46, 5], [80, 36, 6]]) { x.beginPath(); x.arc(a, b, r, 0, 6.3); x.fill(); }
      x.strokeStyle = 'rgba(40,40,40,0.55)'; x.lineWidth = 2.5; for (const [a, b] of [[110, -40], [90, -12], [80, 40], [60, 30]]) { x.beginPath(); x.moveTo(6, 0); x.quadraticCurveTo(a * 0.5, b * 0.7, a, b); x.stroke(); }
      x.restore(); };
    wing(1); wing(-1);
    x.fillStyle = '#1c1c1c'; x.beginPath(); x.ellipse(W / 2, H / 2, 5, 34, 0, 0, 6.3); x.fill();
  });
  // geometry: a quad in the x-z plane (x = span -1..1, z = body -0.5..0.5), uv over the whole texture; the canvas's up is the head (+z)
  const g = new THREE.BufferGeometry();
  const P = [], UV = [], I = [];
  const NXs = 4; for (let i = 0; i <= NXs * 2; i++) for (let j = 0; j <= 1; j++) { const x = -1 + i / NXs, z = -0.5 + j; P.push(x, 0, z); UV.push((x + 1) / 2, 0.5 + z); }
  for (let i = 0; i < NXs * 2; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; I.push(a, b, c, b, d, c); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
  const ph = new Float32Array(n * 2); for (let i = 0; i < n; i++) { ph[i * 2] = hash(i * 1.37) * 6.283; ph[i * 2 + 1] = 0.8 + 0.5 * hash(i * 2.71 + 3); }
  g.setAttribute('aFl', new THREE.InstancedBufferAttribute(ph, 2));
  const U = { uT: { value: 0 }, uFlap: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFl; uniform float uT, uFlap;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float fa = (0.35 + 0.95 * sin(uT * 19.0 * aFl.y + aFl.x)) * uFlap; float sgn = sign(position.x + 1e-5);
        objectNormal = vec3(-sgn * sin(fa), cos(fa), 0.0);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ax = abs(position.x); transformed = vec3(sgn * ax * cos(fa), ax * sin(fa), position.z);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.45;');
  };
  m.customProgramCacheKey = () => 'bf766';
  const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.noAO = true;
  const pal = ['#ff5fa2', '#ff3d7f', '#ff86c1', '#f04ad0', '#ff9a4a', '#ffd04a', '#c77dff', '#ff6f91'], c = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = hash(i * 3.3 + 1); c.set(pal[r < 0.3 ? 0 : r < 0.5 ? 1 : r < 0.65 ? 2 : r < 0.75 ? 3 : r < 0.84 ? 4 : r < 0.9 ? 5 : r < 0.96 ? 6 : 7]); im.setColorAt(i, c); }
  im.instanceColor.needsUpdate = true;
  const A = im.instanceMatrix.array;
  im.U = U;
  im.place = (i, px, py, pz, fx, fy, fz, ux, uy, uz, s) => {
    const o = i * 16;
    if (!(s > 0)) { for (let k = 0; k < 16; k++) A[o + k] = 0; return; }
    let fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let d = ux * fx + uy * fy + uz * fz; ux -= d * fx; uy -= d * fy; uz -= d * fz; let ul = Math.hypot(ux, uy, uz);
    if (ul < 1e-4) { ux = 0; uy = 1; uz = 0; d = fy; ux -= d * fx; uy -= d * fy; uz -= d * fz; ul = Math.hypot(ux, uy, uz) || 1; if (ul < 1e-4) { ux = 1; uy = 0; uz = 0; ul = 1; } }
    ux /= ul; uy /= ul; uz /= ul;
    const rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx;   // right = u x f
    A[o] = rx * s; A[o + 1] = ry * s; A[o + 2] = rz * s; A[o + 3] = 0;
    A[o + 4] = ux * s; A[o + 5] = uy * s; A[o + 6] = uz * s; A[o + 7] = 0;
    A[o + 8] = fx * s; A[o + 9] = fy * s; A[o + 10] = fz * s; A[o + 11] = 0;
    A[o + 12] = px; A[o + 13] = py; A[o + 14] = pz; A[o + 15] = 1;
  };
  im.done = () => { im.instanceMatrix.needsUpdate = true; };
  return im;
}
// points sampled from text glyphs: lines = [{ text, y, h }] (y: the line's centre, h: the cap height, in plane units); returns
// [[x, y], ...] in plane units, centred on x = 0, each tagged with its line index and x order
export function glyphPoints(lines, step = 0.9) {
  const out = [];
  lines.forEach((L, li) => {
    const px = 8, cv = document.createElement('canvas'), x = cv.getContext('2d');
    x.font = `900 ${L.h * px * 1.38}px ITTInter, Arial`; const tw = x.measureText(L.text).width + 40;
    cv.width = Math.ceil(tw); cv.height = Math.ceil(L.h * px * 1.9); x.font = `900 ${L.h * px * 1.38}px ITTInter, Arial`;
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(L.text, cv.width / 2, cv.height / 2 + L.h * px * 0.05);
    const d = x.getImageData(0, 0, cv.width, cv.height).data, st = Math.max(1, Math.round(step * px));
    for (let j = 0; j < cv.height; j += st) for (let i = 0; i < cv.width; i += st) {
      const jj = j + ((i / st) % 2) * st * 0.5 | 0; if (jj >= cv.height) continue;
      if (d[(jj * cv.width + i) * 4 + 3] > 128) out.push([(i - cv.width / 2) / px, L.y - (jj - cv.height / 2) / px, li, i / cv.width]);
    }
  });
  return out;
}

// ---------------------------------------------------------------- the heart: a flat shadow caster and the eclipse impact pass
export function heartShape(size = 1) {   // a heart about `size` wide, centred, point down, in the x-y plane
  const s = new THREE.Shape(), k = size / 2;
  s.moveTo(0, -0.95 * k);
  s.bezierCurveTo(-0.5 * k, -0.45 * k, -1.0 * k, -0.15 * k, -1.0 * k, 0.28 * k);
  s.bezierCurveTo(-1.0 * k, 0.72 * k, -0.42 * k, 0.92 * k, 0, 0.5 * k);
  s.bezierCurveTo(0.42 * k, 0.92 * k, 1.0 * k, 0.72 * k, 1.0 * k, 0.28 * k);
  s.bezierCurveTo(1.0 * k, -0.15 * k, 0.5 * k, -0.45 * k, 0, -0.95 * k);
  return s;
}
// inside test for the same heart (unit: size 2, i.e. k = 1), for sampling butterfly targets
export function inHeart(x, y) {   // implicit heart (x^2 + y^2 - 1)^3 - x^2 y^3 < 0, scaled to the bezier heart's proportions
  const X = x * 1.12, Y = (y - 0.05) * 1.2 + 0.2;
  const a = X * X + Y * Y - 1; return a * a * a - X * X * Y * Y * Y < 0;
}
export function heartCaster(size) {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(heartShape(size), 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = false; m.userData.noAO = true; m.frustumCulled = false;
  return m;
}
const HeartShader = {
  uniforms: { tDiffuse: { value: null }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uS: { value: 0.3 }, uAmt: { value: 0 }, uAspect: { value: 1080 / 1920 }, uGlow: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uC; uniform float uS, uAmt, uAspect, uGlow, uT; varying vec2 vUv;
    float dot2(vec2 v){ return dot(v, v); }
    float sdHeart(vec2 p){ p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
      return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }
    void main(){
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      vec2 q = (vUv - uC) * vec2(uAspect, 1.0) / uS; q.y += 0.55;    // heart space: the point at the bottom
      float d = sdHeart(q);
      float ang = atan(q.y - 0.5, q.x), r = length(q - vec2(0.0, 0.5));
      float rays = pow(0.5 + 0.5 * sin(ang * 23.0 + sin(ang * 7.0) * 2.0), 6.0) + pow(0.5 + 0.5 * sin(ang * 41.0 + 1.3), 10.0) * 0.6;
      float corona = exp(-max(d, 0.0) * 9.0) * (d > 0.0 ? 1.0 : 0.0);
      float outer = exp(-max(d, 0.0) * 2.4) * rays * step(0.0, d);
      // the impact frame: an ink-dark world, the heart pitch black, a blazing pink-white corona round it
      float L = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 ink = mix(vec3(0.035, 0.02, 0.05), vec3(0.55, 0.16, 0.36), step(0.62, L) * 0.6);
      vec3 hot = mix(vec3(1.0, 0.45, 0.72), vec3(1.0, 0.97, 0.94), clamp(corona * 1.4, 0.0, 1.0));
      vec3 imp = d < 0.0 ? vec3(0.0) : ink + hot * (corona * 2.4 + outer * 1.3);
      col = mix(col, imp, uAmt);
      // after the frame: a soft corona glow round the heart that fades (no flash)
      col += vec3(1.0, 0.72, 0.86) * uGlow * (corona * 0.9 + outer * 0.25);
      gl_FragColor = vec4(col, 1.0); }`,
};
export function heartPass() { return new ShaderPass(HeartShader); }
