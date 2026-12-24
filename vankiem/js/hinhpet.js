// Vân Kiếm Lục — ngoại hình linh thú theo chặng sao: chặng thường là hình gốc của loài, chặng cam, đỏ, vàng là ba hình khác hẳn (PET.md)
import { buildCreature } from './models.js';
import { SAO, changOf, toOf } from './bacpet.js';
import { HINH as A } from './hinh-thu.js';
import { HINH as B } from './hinh-manh.js';
import { HINH as C } from './hinh-chim.js';
import { HINH as D } from './hinh-la.js';

/** HINH[id] = [cam, đỏ, vàng], mỗi mục { n: tên, look: { body, acc, glow }, co, goc, dung(L, K) } */
export const HINH = { ...A, ...B, ...C, ...D };
/** hình của loài b ở chặng c 0..3: { n, arch, look }. Chưa vẽ hình riêng thì dùng hình gốc gắn thêm sừng giáp */
export function hinhOf(b, c) {
  const F = c && HINH[b.id]?.[c - 1];
  return F ? { n: F.n, arch: 'hinh', co: F.co || 1, goc: F.goc, look: { ...F.look, size: 1, khoa: b.id + c, dung: F.dung } } : { n: b.n, arch: b.arch, co: 1, look: { ...b.look, bac: [0, 3, 6, 8][c] } };
}
const TI = b => b.arch === 'serpent' ? 0.55 : 0.85, GOC = new Map();
/** chiều cao lúc chưa có sao (mét), làm mốc cho mọi chặng */
export function caoGoc(b) { if (!GOC.has(b.id)) { const m = buildCreature(b.arch, b.look, TI(b)); GOC.set(b.id, m.height); m.M.dispose(); } return GOC.get(b.id); }
// cỡ của hình tiến hóa lúc đủ 5 sao, theo chặng: [thấp nhất, cao nhất, nửa bề ngang, nửa bề dài] (mét). Con nhỏ vẫn ra dáng, con cánh rộng không che người chơi ở màn dọc
const CO = [null, [0.8, 1.7, 1.15, 1.7], [1.05, 2, 1.3, 2.1], [1.35, 2.3, 1.5, 2.6]], KHO = new Map();
/** nửa bề ngang và nửa bề dài của một hình, tính theo chiều cao của nó */
function khoHinh(b, c, model) {
  const k = b.id + c; if (KHO.has(k)) return KHO.get(k);
  const F = hinhOf(b, c), m = model || buildCreature(F.arch, F.look, F.arch === 'hinh' ? 1 : TI(b)); let w = 0, l = 0;
  m.root.traverse(x => { if (x.isSkinnedMesh) { const g = x.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox, s = x.parent.scale.x / m.height; w = Math.max(w, -min.x * s, max.x * s); l = Math.max(l, -min.z * s, max.z * s); } });
  const r = { w, l }; KHO.set(k, r); if (!model) m.M.dispose(); return r;
}
/** chiều cao trong cảnh ở cấp sao t (mét) */
export function caoPet(b, t, model) {
  const h0 = caoGoc(b), c = changOf(t); if (!c) return h0 * toOf(t, h0);
  const [lo, hi, W, L] = CO[c], e = toOf(c * SAO + SAO, h0), K = khoHinh(b, c, model), h = Math.min(hi, Math.max(lo, h0 * e)) * hinhOf(b, c).co;
  return Math.min(h, W / K.w, L / K.l) * toOf(t, h0) / e;
}
/** dựng linh thú đúng cỡ: { model, to: tỉ lệ đã phóng cho model.root, h: chiều cao, w: nửa bề ngang } */
export function dungPet(b, t) {
  const F = hinhOf(b, changOf(t)), model = buildCreature(F.arch, F.look, F.arch === 'hinh' ? 1 : TI(b)), h = caoPet(b, t, model), to = h / model.height; model.root.scale.setScalar(to); return { model, to, h, w: khoHinh(b, changOf(t), model).w * h };
}
