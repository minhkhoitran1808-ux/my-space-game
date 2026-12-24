// Vân Kiếm Lục — hình lúc trúng đòn và phản ứng của yêu thú
// Chỉ để nhìn: không đụng vị trí thật (u.pos), máu hay trạng thái.
import * as THREE from 'three';
import { ELEM } from './data.js';
import { rnd } from './state.js';
import { crescentGeo, crescentMat } from './fxlib.js';

// i = { src, tgt, el, crit, w (độ nặng 0..1), dir (hướng đòn), chet, mine }
export function trungDon(g, i) {
  const { tgt, el, crit, w, dir } = i, c = el ? ELEM[el].c : 0xffe0a0, y = tgt.pos.y + tgt.h * 0.55;
  if (tgt.isPlayer) { g.parts.emit(tgt.pos.x, y, tgt.pos.z, { n: crit ? 14 : 7, col: 0xff5a5a, col2: 0xffffff, spd: crit ? 7 : 4, life: 0.4, size: 0.22 }); return; }
  g.parts.emit(tgt.pos.x, y, tgt.pos.z, { n: Math.round(5 + 12 * w), col: c, col2: 0xffffff, spd: 4 + 5 * w, life: 0.35, size: 0.22, vx: dir.x * 5 * w, vz: dir.z * 5 * w });
  vet(g, tgt, crit, el ? c : g.weaponGlow());
  day(tgt, dir, w);
}
// vết chém lóe trên mục tiêu, quay về phía máy quay
function vet(g, tgt, crit, c) {
  const m = new THREE.Mesh(crescentGeo(true), crescentMat(crit ? 0xffd76a : c)), s = (crit ? 0.55 : 0.38) * Math.max(0.8, Math.min(2, tgt.h * 0.6));
  m.position.set(tgt.pos.x, tgt.pos.y + tgt.h * 0.55, tgt.pos.z); m.quaternion.copy(g.camera.quaternion); m.rotateZ(rnd(0, 6.28)); m.scale.setScalar(s); m.renderOrder = 7; g.scene.add(m);
  g.fx.push({ kind: 'slash', mesh: m, t: 0, dur: crit ? 0.2 : 0.14, s });
}

// ---------- yêu thú giật người theo hướng đòn rồi đàn hồi về ----------
function day(u, dir, w) { const P = u.giat ||= { x: 0, z: 0, vx: 0, vz: 0 }, k = (u.boss ? 0.35 : u.elite ? 0.6 : 1) * (0.4 + w) * 5; P.vx += dir.x * k; P.vz += dir.z * k; const l = Math.hypot(P.vx, P.vz); if (l > 9) { P.vx *= 9 / l; P.vz *= 9 / l; } }
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion();
// gọi mỗi khung, sau khi đặt vị trí và hướng của yêu thú
export function phanUng(u, dt) {
  const P = u.giat; if (!P) return; const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n;
  for (let i = 0; i < n; i++) { const d = Math.exp(-13 * h); P.vx = (P.vx - P.x * 230 * h) * d; P.vz = (P.vz - P.z * 230 * h) * d; P.x += P.vx * h; P.z += P.vz * h; }
  const l = Math.hypot(P.x, P.z); u.root.rotation.set(0, u.yaw, 0); if (l < 0.002 && Math.hypot(P.vx, P.vz) < 0.05) { u.giat = null; return; }
  u.root.position.x += P.x * 0.6; u.root.position.z += P.z * 0.6; if (l > 1e-5) u.root.quaternion.premultiply(_q.setFromAxisAngle(_ax.set(P.z / l, 0, -P.x / l), Math.min(0.4, l * 0.9)));
}
