// Vân Kiếm Lục — kỹ năng Né Đòn: đọc được chiêu của yêu thú tới đâu là tuỳ thân pháp.
// Thân pháp = cấp nhân vật + bậc Né Đòn, đem so với độ khó của con quái. Kém hơn nó thì không thấy dấu đỏ nào, hơn càng nhiều thì thấy càng sớm, rồi đoán trước cả hướng ra đòn.
import * as THREE from 'three';
import { S, emit } from './state.js';
import { sfx } from './audio.js';
import { warnLine, warnDisc } from './fxlib.js';

export const NE_MAX = 30;
// mỗi mức: hơn con quái ít nhất bao nhiêu điểm thân pháp
export const EYES = [
  { at: -999, n: 'Mù mờ', c: '#c3ccd2', d: 'Không hiện gì, phải tự nhìn tư thế lấy đà' },
  { at: 0, n: 'Thoáng thấy', c: '#ffb3a5', d: 'Dấu đỏ hiện muộn và mờ' },
  { at: 4, n: 'Nhìn rõ', c: '#ff8a6a', d: 'Dấu đỏ hiện ngay, rõ nét' },
  { at: 8, n: 'Nhạy bén', c: '#ffe08a', d: 'Thêm mũi tên chỉ hướng từ lúc nó lấy đà' },
  { at: 12, n: 'Đón trước', c: '#7fe6ff', d: 'Biết tên chiêu và hướng đánh trước khi nó ra đòn' },
];
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const neNeed = n => 30 + 14 * n;
export const neCap = (lv = S.lv) => Math.min(NE_MAX, 4 + lv); // tu vi cao thì bậc Né Đòn mới lên tiếp được
export const neDiff = u => u.lv + (u.boss || u.bong ? 6 : u.elite ? 3 : 0);
export const nePower = () => S.lv + S.ne.n;
export const neMargin = u => nePower() - neDiff(u);
// con nào mạnh hơn mình thì ra đòn nhanh hơn: hơn 1 điểm nhanh thêm 5%, tối đa nhanh gấp 1,7
export const fastAt = m => cl(1 - m * 0.05, 1, 1.7);
export const fastOf = u => !u || u.kind !== 'mob' ? 1 : fastAt(neMargin(u));
export const tierOf = m => { let t = 0; for (let i = 1; i < EYES.length; i++) if (m >= EYES[i].at) t = i; return t; };
export const eye = u => !u || u.kind !== 'mob' ? 4 : tierOf(neMargin(u));
export function neState() { const n = S.ne.n, cap = neCap(); return { n, x: S.ne.x, need: neNeed(n), cap, capped: n >= cap && n < NE_MAX, full: n >= NE_MAX }; }

// độ rõ của dấu cảnh báo ở tiến độ k (0 lúc bắt đầu, 1 lúc đòn giáng xuống)
export function sight(u, k) {
  if (!u || u.kind !== 'mob') return 1; const m = neMargin(u); if (m < 0) return 0; if (m >= 4) return 1;
  const from = 0.55 - m * 0.13; return cl((k - from) / 0.1, 0, 1) * (0.55 + m * 0.12);
}
// Tự động cũng chỉ né theo cái mình thấy; lúc mù thì thỉnh thoảng đọc được tư thế
export function autoSees(f, u, k) { if (sight(u, k) > 0.25) return true; f.gut ??= Math.random() < 0.4; return f.gut && k > 0.6; }

// ---------- luyện: né được một đòn thì cộng điểm ----------
export function neGain(m, perfect, boss, auto) { return 10 * cl(1 - m / 12, 0, 2) * (perfect ? 1.5 : 1) * (boss ? 1.5 : 1) * (auto ? 0.5 : 1); }
export function dodged(g, u, perfect = false) {
  const p = g.player; if (!p || p.dead || !u || u.kind !== 'mob' || g.duel || g.t - (u.neT ?? -9) < 0.7) return; u.neT = g.t;
  const s = neState(), pts = neGain(neMargin(u), perfect, u.boss, g.auto); emit('dodged', { u, pts, perfect });
  if (s.full) return; if (s.capped) { S.ne.x = Math.min(s.need, S.ne.x + pts); return; }
  if (pts < 0.5) return;
  g.text(p.root.position, `Né Đòn +${Math.round(pts)}`, 'miss', p.h + 0.2, '#bff3ff'); S.ne.x += pts;
  while (S.ne.x >= neNeed(S.ne.n) && S.ne.n < neCap()) { S.ne.x -= neNeed(S.ne.n); S.ne.n++; sfx('learn'); g.ring(p.pos, 0x7fe6ff, 3, 0.6); emit('neup', S.ne.n); }
}
// theo dõi một vùng đánh: đã đứng trong đó mà lúc đòn giáng xuống thì ở ngoài
export function watch(g, u, inside, k, w) { const p = g.player; if (!p || p.dead || u?.kind !== 'mob' || k < 0.15) return; if (inside(p)) w.in = true; else if (w.in && k >= 0.97 && !w.done) { w.done = true; if (!(g.t - (u.hitP ?? -9) < 0.8)) dodged(g, u); } }

// ---------- đón trước: mũi tên hướng đánh, chạy từ con quái về phía người chơi ----------
export const MOVE = { tho: { can: 'Cắn', nhay: 'Nguyệt Nhảy', dao: 'Thổ Độn' }, moclinh: { hat: 'Ném hạt', la: 'Phi Diệp', re: 'Rễ Xuyên Địa', quat: 'Quật Tay' }, soi: { can: 'Cắn đôi', vo: 'Truy Phong Trảo', hu: 'Hú Nguyệt' }, gau: { tat: 'Song Trảo', lao: 'Lao húc', dam: 'Địa Chấn', gam: 'Gầm Chấn Sơn', cao: 'Liệt Địa Trảo', troi: 'Thái Sơn Áp Đỉnh' }, hoyeu: { can: 'Cắn', von: 'Ba Bước Vờn', hoa: 'Hồ Hỏa' }, nhendoc: { can: 'Đâm chân', doc: 'Phun độc', to: 'Phun Tơ', tha: 'Thả Mình' }, mocyeu: { quat: 'Quật Tay', re: 'Rễ Trồi', dap: 'Đổ Thân' }, huyetho: { vo3: 'Tam Vồ', quet: 'Quét Đuôi', can: 'Cắn', hoa: 'Hồ Hỏa Liên Châu', nen: 'Cửu Vĩ Trấn Nguyệt' }, tuyetlang: { can: 'Cắn đôi', truy: 'Truy Tuyết', vo: 'Vồ', hu: 'Hú Tuyết' }, bangtinh: { quet: 'Xoay Tinh', ban: 'Tinh Tiễn', gai: 'Địa Băng Thích' }, tuyetnhan: { quat: 'Quật Tay', nen: 'Chấn Tuyết', nem: 'Ném Tuyết', lan: 'Lăn Cầu Tuyết' }, banggiaoboss: { can: 'Đớp', quet: 'Quét Đuôi', phun: 'Hàn Tức', bo: 'Phá Băng Kích', lan: 'Tiềm Long Phá Băng', goi: 'Vạn Lăng Trụy' }, hoalinh: { xoay: 'Hỏa Toàn', cau: 'Hỏa Cầu', sao: 'Lưu Tinh', hut: 'Hấp Hỏa' }, dungnham: { quat: 'Quật Tay', nen: 'Địa Hỏa Quyền', nem: 'Ném Nham', giap: 'Nham Giáp' }, hoanhayeu: { quat: 'Quạt Lửa', vu: 'Hỏa Vũ', bo: 'Bổ Nhào', mua: 'Vũ Trận' }, hoakylan: { huc: 'Song Giác', da: 'Hậu Cước', lao: 'Hỏa Lộ', phun: 'Chân Hỏa', dap: 'Chấn Hỏa Đề', van: 'Đạp Vân', mua: 'Lưu Tinh' }, oanhon: { tat: 'Thủy Tụ', khoc: 'Quỷ Khốc', hoa: 'Bỉ Ngạn', xuyen: 'Nhập Ảnh' }, cuongthi: { dam: 'Thích Trảo', nhay: 'Tam Khiêu', khi: 'Thi Khí', hut: 'Hút Dương', bua: 'Tuột bùa' }, cotma: { chem: 'Song Hái', xoay: 'Luân Hồi Hái', gai: 'Cốt Lâm', dau: 'Phi Đầu', rap: 'Tái Cốt' }, quyvuong: { chem: 'Đoạn Hồn Kiếm', bo: 'Khai Mộ Trảm', xich: 'Tỏa Hồn Xích', bo2: 'U Minh Bộ', hon: 'Vạn Hồn Quy', truy: 'Truy Hồn Đăng', trieu: 'Triệu Hồn' }, phongdieu: { quat: 'Phong Nhận', lao: 'Xuyên Vân', bo: 'Bổ Nhào', loc: 'Toàn Phong' }, loithu: { can: 'Song Trảo', lao: 'Thiểm Điện Bộ', tich: 'Tích Lôi', goi: 'Dẫn Lôi' }, khoiloi: { quet: 'Hoành Kích', dam: 'Trực Kích', nen: 'Trấn Thiên Kích', thu: 'Bát Quái Thuẫn', quang: 'Ngọc Quang' }, loilong: { can: 'Long Nha', quet: 'Quét Đuôi', phun: 'Lôi Tức', bo: 'Cửu Thiên Lôi Tuyến', bay: 'Đằng Vân', cuon: 'Long Quyển Lôi Trì', vu: 'Cửu Thiên Lôi Vũ' } };
export function hint(g, u, name, len, live, zone) {
  if (u.hintFx && !u.hintFx.off) return; const p = g.player; if (!p) return;
  const L = cl(len, 3, 14), m = warnLine(0x59dcff, g.gy, u.pos.x, u.pos.z, u.yaw, L, 0.9), U = m.material.uniforms; g.scene.add(m);
  if (name) g.text(u.root.position, name, 'link', u.h + 0.7, '#9febff');
  if (zone) { const [r, k] = zone, c = warnDisc(0xff3a3a, g.gy, u.pos.x, u.pos.z, r), C = c.material.uniforms, lk = () => u.act && (u.act.ev > 0 || u.act.to || u.act.T); g.scene.add(c); // vòng đỏ mờ hiện trước, nhường chỗ khi vòng thật xuất hiện
    g.fx.push({ kind: 'x', mesh: c, t: 0, upd: (q, dt) => { const on = !u.dead && !lk() && !(u.stunT > 0) && !(u.frozenT > 0) && live(); q.v = cl((q.v || 0) + (on && !q.off ? dt * 7 : -dt * 7), 0, 1); if (!on) q.off = true; if (!q.off) k === undefined ? c.place(p.pos.x, p.pos.z) : c.place(u.pos.x + Math.sin(u.yaw) * k, u.pos.z + Math.cos(u.yaw) * k); C.uK.value = 0; C.uT.value = q.t; C.uOp.value = q.v * 0.6; return q.off && q.v <= 0; } }); }
  const f = { kind: 'x', mesh: m, t: 0, upd: (f, dt) => { const on = !u.dead && !(u.stunT > 0) && !(u.frozenT > 0) && live(), v = f.v = cl((f.v || 0) + (on && !f.off ? dt * 7 : -dt * 9), 0, 1); if (!on) f.off = true; if (!f.off) { const y = u.act && u.act.s.lock <= u.atkT / u.atkDur || u.atkKind === 'charge' && u.atkT >= 0 ? u.yaw : Math.atan2(p.pos.x - u.pos.x, p.pos.z - u.pos.z); m.place(u.pos.x, u.pos.z, y); } U.uK.value = 0; U.uT.value = f.t * 1.6; U.uOp.value = v * 0.95; return f.off && v <= 0; } };
  u.hintFx = f; g.fx.push(f);
}
