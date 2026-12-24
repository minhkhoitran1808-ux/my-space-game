// Vân Kiếm Lục — cảm giác lực: khựng hình, máy quay, và chỗ nối các phần (dáng ra chiêu, hình trúng đòn, tiếng)
// Mọi thứ ở đây chỉ để nhìn và nghe: không đổi sát thương, hồi chiêu, vùng đánh. Giao kèo: LUC.md
import * as THREE from 'three';
import { S } from './state.js';
import { SKILL_BY, LINKS, GUARDS } from './data.js';
import { THE } from './thechieu.js';
import { trungDon } from './trungdon.js';
import { khoiChieu } from './vetdanh.js';
import { sfx } from './audio.js';

const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const calm = () => !!S.set.calm;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// hệ của một chiêu theo mã: 'tuloi' | 'link:tamlien' | 'guard:kimquang' | 'ult:hoa'
export function heCua(id) {
  const [k, v] = id.includes(':') ? id.split(':') : ['sk', id];
  return k === 'ult' ? v : k === 'link' ? LINKS[v]?.el : k === 'guard' ? GUARDS.find(x => x.id === v)?.el || 'kim' : SKILL_BY[v]?.el || 'kiem';
}

// ---------- ra chiêu ----------
// gọi ngay sau khi chiêu bắt đầu, cho cả đối thủ trực tuyến
export function raChieu(g, u, id) {
  const st = u.state; st.sk = has(THE, id) ? id : null; st.sT = 0;
  khoiChieu(g, u, id, heCua(id));
  if (!u.isPlayer) return;
  sfx('chieu', id);
  const f = _d.set(Math.sin(u.yaw), 0, Math.cos(u.yaw));
  if (id.startsWith('ult:')) { may(g).thu = 1; giat(g, f, -0.16); } else giat(g, f, id.startsWith('link:') ? 0.1 : 0.06);
}

// vệt sáng theo lưỡi kiếm trong dáng chiêu: THE[mã].vet = [từ giây, tới giây]; undefined là theo đòn đánh thường
export function vetKiem(u) { const s = u.state, D = s.sk && THE[s.sk]; return D && s.sT < D.T ? !!D.vet && s.sT >= D.vet[0] && s.sT <= D.vet[1] : undefined; }

// ---------- trúng đòn ----------
// gọi từ Game.damage cho mọi đòn có sát thương, trừ sát thương theo thời gian.
// w: độ nặng 0..1. Đánh thường đã có khựng hình riêng ở swingHit nên không cộng thêm ở đây
export function trung(g, src, tgt, d, mul, crit, o) {
  if (d <= 0) return;
  const w = cl(mul / 3.4 + (crit ? 0.15 : 0), 0.1, 1), dir = new THREE.Vector3(tgt.pos.x - src.pos.x, 0, tgt.pos.z - src.pos.z);
  if (dir.lengthSq() < 0.01) dir.set(Math.sin(src.yaw || 0), 0, Math.cos(src.yaw || 0)); else dir.normalize();
  trungDon(g, { src, tgt, el: o.el || null, crit, w, dir, chet: tgt.dead, mine: src.isPlayer });
  if (!src.isPlayer || g.dangChem) return;
  const M = may(g); M.n++; if (w > M.w) { M.w = w; M.dir.copy(dir); } // gom mọi cú trúng trong một khung thành một nhịp
}

// ---------- thời gian ----------
// Khựng hình của chiêu có ngân sách, và được trả lại bằng cách chạy nhanh hơn một chút ngay sau đó,
// nên tổng thời gian trận đấu không dài ra.
const NGAN = 0.2, HOI = 0.2, TRA = 1.14; // giây khựng tối đa dồn lại, tốc độ hồi mỗi giây, tốc độ lúc trả
export function dung(g, t) { const M = may(g); t = Math.min(t, M.quy, 0.11); if (t < 0.02 || t <= M.stop) return; M.quy -= t - M.stop; M.stop = M.stop0 = t; }
export function nhip(g, dt) {
  const M = may(g); M.quy = Math.min(NGAN, M.quy + HOI * dt);
  if (M.n) {
    const w = cl(M.w + Math.min(0.2, 0.04 * (M.n - 1)), 0, 1); M.n = 0; M.w = 0;
    if (!g.duel?.online && w > 0.4) dung(g, 0.03 + 0.06 * (w - 0.4) / 0.6);
    giat(g, M.dir, 0.05 + 0.13 * w); g.shake = Math.max(g.shake, 0.28 * w);
  }
  let k = 1;
  if (M.stop > 0) { M.stop -= dt; k = M.stop > M.stop0 * 0.35 ? 0.06 : 0.45; } // khựng hẳn rồi nhả dần, không bật lại đột ngột
  else if (M.no > 0) k = TRA;
  M.no = Math.max(0, M.no + dt * (1 - k)); return dt * k;
}

// ---------- máy quay ----------
const _d = new THREE.Vector3(), _r = new THREE.Vector3();
function may(g) { return g._luc ||= { n: 0, w: 0, dir: new THREE.Vector3(), stop: 0, stop0: 0, no: 0, quy: NGAN, x: new THREE.Vector3(), v: new THREE.Vector3(), thu: 0, fov: 0, t: 0 }; }
// đẩy máy quay một cú theo hướng thế giới rồi tự đàn hồi về
export function giat(g, dir, s) { if (!S.set.camShake || calm()) return; const M = may(g); M.v.addScaledVector(dir, s * 26); if (M.v.lengthSq() > 64) M.v.setLength(8); }
const song = (t, a) => Math.sin(t * 61 + a) * 0.55 + Math.sin(t * 97 + a * 2.3) * 0.3 + Math.sin(t * 37 + a * 4.1) * 0.35;
// trả về độ lệch vị trí; g.shake là biên độ rung như trước, nhưng rung theo sóng trơn chứ không nhảy ngẫu nhiên từng khung
export function mayQuay(g, dt) {
  const M = may(g); M.t += dt;
  for (let n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; n--;) { M.v.addScaledVector(M.x, -260 * h).multiplyScalar(Math.exp(-24 * h)); M.x.addScaledVector(M.v, h); }
  _r.copy(M.x);
  if (g.shake > 0) { const s = Math.min(1.2, g.shake) * (calm() ? 0.02 : S.set.camShake ? 0.24 : 0.04); _r.x += song(M.t, 0) * s; _r.y += song(M.t, 2) * s; _r.z += song(M.t, 4) * s; g.shake = Math.max(0, g.shake - dt * (1.6 + g.shake * 1.6)); }
  M.thu = Math.max(0, M.thu - dt * 1.7); const k = M.thu; M.fov = calm() || !S.set.camShake ? 0 : -5 * Math.sin(Math.min(1, (1 - k) * 1.0) * Math.PI) * (k > 0 ? 1 : 0); // tuyệt kỹ: ống kính siết vào rồi mở ra
  return _r;
}
export const ongKinh = g => g._luc?.fov || 0;
