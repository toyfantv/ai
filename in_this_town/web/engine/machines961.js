// ep961: the mini excavator (articulated, built here) and the water truck (Sketchfab, models/sf961_tanker).
import * as THREE from 'three';
import { v3, clamp } from './core.js';
import { std, bx, cyl, shade, raw } from './pool961.js';

// the excavator faces -x; .aim(wx, wy) puts the bucket's teeth at that world x, y
export function excavator() {
  const g = new THREE.Group(), y = std({ color: '#f2b01e', roughness: 0.45 }), dk = std({ color: '#26282b', roughness: 0.7 }), st = std({ color: '#8d9298', metalness: 0.7, roughness: 0.35 });
  const ext = (pts, d, m) => new THREE.Mesh(new THREE.ExtrudeGeometry(pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: d, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), m);
  for (const z of [-2.2, 2.2]) { const sh = new THREE.Shape(); sh.absarc(-2.6, 0.9, 0.85, Math.PI / 2, Math.PI * 1.5); sh.absarc(2.6, 0.9, 0.85, -Math.PI / 2, Math.PI / 2); const t = ext(sh, 1.1, dk); t.position.z = z - 0.55; g.add(t);
    for (let i = 0; i < 5; i++) { const c = cyl(0.48, 1.36, st, -2.6 + i * 1.3, 0.9, z); c.rotation.x = Math.PI / 2; g.add(c); } for (let i = 0; i < 9; i++) g.add(bx(0.25, 0.16, 1.3, dk, -2.6 + i * 0.65, 1.85, z), bx(0.25, 0.16, 1.3, dk, -2.6 + i * 0.65, 0, z)); }
  g.add(bx(0.5, 1.4, 5.2, y, -4.4, 0.9, 0), bx(1.8, 0.5, 0.5, y, -3.6, 0.9, 1), bx(1.8, 0.5, 0.5, y, -3.6, 0.9, -1), cyl(1.4, 0.6, dk, 0, 2.0, 0));
  const h = new THREE.Group(); h.position.y = 2.3; g.add(h); h.add(bx(5.6, 0.6, 4.2, y, 0.3, 0.2, 0, 0.2), bx(2.0, 2.4, 4.0, y, 2.6, 1.6, 0, 0.5), bx(0.1, 1.0, 2.8, dk, 3.62, 1.6, 0), bx(1.6, 0.5, 1.6, dk, 0.5, 0.75, 0.3, 0.15), bx(0.4, 1.9, 1.6, dk, 1.4, 1.9, 0.3, 0.15));
  for (const [x, z] of [[-1.9, 1.95], [-1.9, -1.95], [1.9, 1.95], [1.9, -1.95]]) h.add(bx(0.2, 7.0, 0.2, dk, x, 3.6, z)); h.add(bx(4.6, 0.35, 4.5, y, 0, 7.2, 0, 0.15));
  for (const z of [-0.5, 1.1]) { h.add(cyl(0.07, 1.5, st, -1.0, 1.2, z)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.17), dk); b.position.set(-1, 2.0, z); h.add(b); }
  const A = 10.5, B = 7, boom = new THREE.Group(), stick = new THREE.Group(), bucket = new THREE.Group(); boom.position.set(-2.6, 0.9, -0.2); h.add(boom);
  // links drawn along +x in a frame turned to face -x
  const flip = new THREE.Group(); flip.rotation.y = Math.PI; boom.add(flip);
  const arm = new THREE.Group(); flip.add(arm); const b0 = ext([[0, -0.5], [0.3, 0.6], [A * 0.45, 2.1], [A, 0.35], [A, -0.35], [A * 0.45, 0.95]], 0.8, y); b0.position.z = -0.4; arm.add(b0);
  const r1 = cyl(0.22, 4.4, st, A * 0.26, 0.25, 0.62); r1.rotation.z = -1.2; const r2 = cyl(0.24, 4.4, dk, A * 0.7, 2.0, 0); r2.rotation.z = 1.25; arm.add(r1, r2);
  stick.position.x = A; arm.add(stick); stick.add(bx(B + 0.8, 0.8, 0.7, y, B / 2 - 0.3, 0, 0, 0.15)); const pin = cyl(0.4, 1.1, dk); pin.rotation.x = Math.PI / 2; stick.add(pin); bucket.position.x = B; stick.add(bucket);
  const bk = new THREE.Shape(); bk.moveTo(-0.4, 0.3); bk.quadraticCurveTo(1.9, 0.9, 2.1, -0.6); bk.quadraticCurveTo(1.9, -2.0, 0.2, -2.2); bk.lineTo(0.2, -2.0); bk.quadraticCurveTo(1.6, -1.7, 1.8, -0.6); bk.quadraticCurveTo(1.5, 0.4, -0.3, 0.0);
  const bkm = new THREE.Mesh(new THREE.ExtrudeGeometry(bk, { depth: 2.2, bevelEnabled: false }), st); bkm.position.z = -1.1; bucket.add(bkm); const sd = new THREE.Shape(); sd.moveTo(-0.3, 0.2); sd.quadraticCurveTo(1.9, 0.8, 2.0, -0.6); sd.quadraticCurveTo(1.8, -1.9, 0.2, -2.1); for (const z of [-1.1, 1.1]) { const s = new THREE.Mesh(new THREE.ShapeGeometry(sd), std({ color: '#777c82', side: THREE.DoubleSide })); s.position.z = z; bucket.add(s); } for (let i = 0; i < 4; i++) bucket.add(bx(0.7, 0.14, 0.22, dk, -0.1, -2.12, -0.8 + i * 0.53));
  shade(g);
  g.aim = (wx, wy) => { g.updateMatrixWorld(true); const o = boom.getWorldPosition(v3()), dx = Math.max(1, o.x - wx), dy = wy + 2 - o.y, D = clamp(Math.hypot(dx, dy), Math.abs(A - B) + 0.4, A + B - 0.15), a0 = Math.atan2(dy, dx), al = Math.acos(clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1)), be = Math.acos(clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1));
    arm.rotation.z = a0 + al; stick.rotation.z = -(Math.PI - be); bucket.rotation.z = -(a0 + al) + (Math.PI - be) - 0.1; };
  return g;
}

export function tanker() {
  const m = raw('tanker'), t = new THREE.Group(), g = new THREE.Group(); t.add(m); t.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(m); const s = b.getSize(v3()); m.scale.multiplyScalar(30 / Math.max(s.x, s.z)); t.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(m); const c = b.getCenter(v3()); m.position.x -= c.x; m.position.z -= c.z; m.position.y -= b.min.y; if (s.z > s.x) t.rotation.y = -Math.PI / 2; g.add(shade(t)); return g;
}
