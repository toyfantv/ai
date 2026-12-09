// ep950: flying above the clouds. A cloud sea below and cumulus towers around, as camera-facing puff sprites that scroll
// past (the plane stays at the origin, nose +z, and the sky moves). Warm-topped, cool-bottomed puffs. Pure function of t.
import * as THREE from 'three';
import { lerp } from './core.js';

const R = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// a puff: soft overlapping balls, sunlit warm on top, cool and a little darker underneath
function puffTex(seed) {
  return canvasTex(512, 512, (c, w) => {
    c.clearRect(0, 0, w, w); c.filter = 'blur(9px)';
    const balls = [];
    for (let i = 0; i < 20; i++) { const u = R(seed + i * 3.1); balls.push([w * (0.2 + 0.6 * u), w * (0.42 + 0.22 * R(seed + i * 7.3)) - w * 0.12 * Math.sin(u * Math.PI), w * (0.09 + 0.12 * R(seed + i * 5.7))]); }
    for (const [x, y, r] of balls) { const g = c.createRadialGradient(x, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(255,250,240,0.95)'); g.addColorStop(0.45, 'rgba(246,240,232,0.8)'); g.addColorStop(0.75, 'rgba(220,226,238,0.35)'); g.addColorStop(1, 'rgba(200,212,230,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    // shade the underside: multiply a vertical gradient over what is drawn
    c.globalCompositeOperation = 'source-atop';
    const v = c.createLinearGradient(0, w * 0.25, 0, w * 0.75); v.addColorStop(0, 'rgba(255,236,206,0.25)'); v.addColorStop(0.55, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,138,170,0.45)');
    c.filter = 'none'; c.fillStyle = v; c.fillRect(0, 0, w, w);
    // fade the alpha to nothing well inside the square, so no quad edge ever shows
    c.globalCompositeOperation = 'destination-in'; const e = c.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w * 0.49); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = e; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over';
  });
}

export function skyWorld(scene, { speed = 38 } = {}) {
  const G = new THREE.Group(); scene.add(G);
  const texs = [1, 2, 3, 4].map((s) => puffTex(s * 17.3));
  const mats = texs.map((map) => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: true }));
  const items = [];
  const put = (x, y, z, sx, sy, k, tint) => { const m = mats[k % mats.length].clone(); m.color.set(tint || '#ffffff'); const s = new THREE.Sprite(m); s.scale.set(sx, sy, 1); s.position.set(x, y, z); s.userData.noAO = true; s.userData.p = s.position.clone(); G.add(s); items.push(s); return s; };
  const L = 1600;   // the scroll period along z
  // the sea: a floor of puffs
  for (let i = 0; i < 560; i++) { const x = (R(i) - 0.5) * 1100, z = (R(i + 0.5) - 0.5) * L, w = 40 + 70 * R(i + 0.2);
    if (R(i + 0.9) < 0.3 || Math.sin(x * 0.011 + 1.7) * Math.sin(z * 0.009) > 0.45) continue;
    put(x, -40 + 10 * R(i + 0.7), z, w, w * (0.42 + 0.15 * R(i + 0.3)), i, R(i + 0.4) < 0.3 ? '#e8ecf2' : '#fbf5ec'); }
  // towers: cumulus heaps rising from the sea, some at the plane's height
  for (let c = 0; c < 30; c++) {
    const a = R(c + 40) * Math.PI * 2, d = 130 + 380 * Math.pow(R(c + 41), 0.8), cx = Math.cos(a) * d, cz = (R(c + 42) - 0.5) * L, top = -10 + 60 * R(c + 43), wide = 28 + 40 * R(c + 44);
    const n = 10 + Math.floor(R(c + 45) * 10);
    for (let k = 0; k < n; k++) { const u = k / (n - 1), y = lerp(-34, top, u), w = wide * (1.1 - 0.55 * u) * (0.8 + 0.4 * R(c * 31 + k));
      put(cx + (R(c * 13 + k) - 0.5) * wide * 0.9, y, cz + (R(c * 17 + k) - 0.5) * wide * 0.7, w * 1.3, w * 0.8, c + k, '#fcf6ee'); }
  }
  // a hazy floor under the puffs so no sky shows through the gaps far off
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshBasicMaterial({ color: '#cfd8e4', fog: true }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -46; floor.userData.noAO = true; G.add(floor);
  G.update = (t, sp = speed) => {
    const off = t * sp;
    for (const s of items) { const p = s.userData.p; let z = p.z - off; z = ((z + L / 2) % L + L) % L - L / 2; s.position.set(p.x, p.y, z); }
  };
  return G;
}
