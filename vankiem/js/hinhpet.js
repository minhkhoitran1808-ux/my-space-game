// Vân Kiếm Lục — ngoại hình linh thú theo chặng sao: chặng thường là hình gốc của loài, chặng cam, đỏ, vàng là ba hình khác hẳn (PET.md)
import { buildCreature } from './models.js';
import { changOf, toOf } from './bacpet.js';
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
/** chiều cao trong cảnh ở cấp sao t (mét) */
export const caoPet = (b, t) => { const h = caoGoc(b), c = changOf(t); return h * toOf(t, h) * hinhOf(b, c).co; };
/** dựng linh thú đúng cỡ: { model, to: tỉ lệ đã phóng cho model.root, h: chiều cao } */
export function dungPet(b, t) {
  const F = hinhOf(b, changOf(t)), model = buildCreature(F.arch, F.look, F.arch === 'hinh' ? 1 : TI(b)), h = caoPet(b, t), to = h / model.height; model.root.scale.setScalar(to); return { model, to, h };
}
