// Vân Kiếm Lục — độ hiếm và cấp sao của linh thú: luật, giá, tỉ lệ và nguồn nguyên liệu. Chỉ có số, không vẽ, không đụng bản lưu đang chơi.
// Độ hiếm (E, D, C, B, A, S, SR, SSR, UR) là của loài, cố định, nằm ở CRAR (data.js). Thứ nâng được là cấp sao t từ 0 tới 20:
// 5 sao thường, 5 sao cam, 5 sao đỏ, 5 sao vàng. Bước sang màu mới (5 lên 6, 10 lên 11, 15 lên 16) là một lần tiến hóa: ngoại hình đổi hẳn.
export const SAO = 5, T_MAX = 20, C_MAX = 3;
// n: tên màu, c: màu sao. lv, da, bac, p (%), sure: cấp nhân vật, giá, tỉ lệ gốc và lần chắc chắn của lần tiến hóa VÀO chặng này
export const CHANG = [
  { n: 'thường', c: '#e6edf2' },
  { n: 'cam', c: '#ff9a3c', lv: 20, da: 10, bac: 8000, p: 80, sure: 2 },
  { n: 'đỏ', c: '#ff4d5e', lv: 45, da: 40, bac: 90000, p: 50, sure: 4 },
  { n: 'vàng', c: '#ffd84a', lv: 70, da: 200, bac: 1200000, p: 25, sure: 6 },
];
// theo cấp sao 0..20. EQ: sức quy đổi (0 sao = 1). HON, DA: Thú Hồn và Hóa Hình Thạch để thăng LÊN cấp này (lần tiến hóa tính theo CHANG)
const EQ = [1, 1.15, 1.3, 1.5, 1.7, 1.9, 2.4, 2.6, 2.8, 3, 3.2, 3.9, 4.15, 4.4, 4.65, 4.9, 5.7, 6.1, 6.5, 6.95, 7.5];
const HON = [0, 10, 20, 30, 40, 50, 0, 90, 110, 140, 160, 0, 320, 400, 470, 560, 0, 5000, 6500, 8500, 10500];
const DA = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 15, 20, 25, 0, 60, 90, 130, 170];
const TO = [1, 1.02, 1.04, 1.06, 1.08, 1.1, 1.26, 1.29, 1.32, 1.35, 1.38, 1.55, 1.59, 1.63, 1.67, 1.71, 1.9, 1.95, 2, 2.05, 2.1];
export const CAO = 2.6;        // linh thú không cao quá ngần này mét, để không che màn hình dọc
export const TRA = 0.8;        // hoàn nguyên trả lại ngần này nguyên liệu đã dùng
export const TANG = [['tieuho', 1], ['ngoctho', 15], ['hoanha', 30]]; // Vân Nhi tặng [linh thú, cấp nhân vật]: không triệu hồi vẫn đủ đội

const cl = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(+x) ? Math.floor(+x) : a));
/** chặng màu 0..3 của một cấp sao */
export const changOf = t => t <= SAO ? 0 : Math.ceil(t / SAO) - 1;
/** số sao đang sáng ở chặng hiện tại, 0..5 */
export const saoOf = t => t - changOf(t) * SAO;
export const eqOf = t => EQ[t];
export const tenSao = t => t ? `${saoOf(t)} sao ${CHANG[changOf(t)].n}` : 'chưa có sao';
/** đưa về cấp sao 0..20. Nhận: { t }, { k bậc, s sao } của bản 0.45, hoặc số sao 1..6 của bản trước 0.45. Đổi từ luật cũ luôn làm tròn lên nên sức không giảm */
export function docSao(x) {
  if (x && typeof x === 'object' && x.t !== undefined) return cl(x.t, 0, T_MAX);
  let e; if (typeof x === 'number') e = cl(x, 1, 6); else { const B = [1, 1.35, 2, 3, 4, 5, 6, 6.6, 7.2, 7.5], k = cl(x?.k, 0, 8), s = cl(x?.s, 1, 5); e = B[k] + (B[k + 1] - B[k]) * 0.6 * (s - 1) / 4; }
  const i = EQ.findIndex(v => v >= e - 1e-6); return i < 0 ? T_MAX : i;
}
/** sức của một linh thú: b là phần chỉ số cộng cho chủ, d là sát thương mỗi đòn theo Công của chủ. C: độ hiếm (một mục của CRAR).
 * Sức gốc theo độ hiếm, còn phần lớn lên theo sao gần như nhau ở mọi loài: nuôi bằng đồ cày thì ai cũng được, tỉ trọng gacha không phình theo sao */
export const suc = (C, t) => { const e = EQ[t] - 1; return { b: C.b + Math.max(0.25 * C.b, 0.035) * e, d: C.d + Math.max(0.25 * C.d, 0.075) * e }; };
/** hệ số nhân lượng trị thương */
export const multOf = t => 1 + 0.25 * (EQ[t] - 1);
/** độ lớn so với lúc chưa có sao; h0: chiều cao lúc chưa có sao (mét). Con vốn đã to thì lớn chậm lại nhưng sao nào cũng to thêm */
export const toOf = (t, h0 = 1) => 1 + (TO[t] - 1) / (TO[T_MAX] - 1) * (Math.max(1.16, Math.min(TO[T_MAX], CAO / h0)) - 1);

// ---------- sưu tập: đếm bản sao từng nhận, đủ mốc thì tự lên một dấu ----------
const MOC = [1, 3, 6, 10, 15];
export const dauOf = n => 1 + MOC.filter(m => n >= m).length;
export const dauKe = n => MOC.find(m => n < m) ?? null;
/** Thú Hồn nhận từ một bản sao, theo độ hiếm E tới UR */
export const HON_DUP = [4, 5, 6, 8, 10, 20, 25, 60, 80];

// ---------- giá và tỉ lệ ----------
/** việc kế tiếp của một linh thú: { v: 'sao' | 'hoa' | 'max', hon, da, bac, lv, p, lan, sure } ; p: tỉ lệ lần này (%), lan: đây là lần thử thứ mấy ở mốc này */
export function buoc(b) {
  const t = b.t + 1; if (t > T_MAX) return { v: 'max' };
  if (t <= SAO || (t - 1) % SAO) return { v: 'sao', hon: HON[t], da: DA[t], bac: 0, lv: 1, p: 100 };
  const B = CHANG[changOf(t)], lan = (b.f || 0) + 1;
  return { v: 'hoa', hon: 0, da: B.da, bac: B.bac, lv: B.lv, p: lan >= B.sure ? 100 : Math.min(95, Math.round(B.p * (1 + 0.25 * (lan - 1)))), lan, sure: B.sure };
}

// ---------- nguồn nguyên liệu: { hon, da } ----------
const ng = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const NGUON = {
  thuong: () => ({ hon: Math.random() < 0.1 ? 1 : 0, da: 0 }),
  tinhanh: () => ({ hon: ng(2, 4), da: Math.random() < 0.08 ? 1 : 0 }),
  boss: (zi, first) => ({ hon: 10 + zi * 2, da: first ? 3 : zi >= 4 ? ng(1, 2) : 1 }),
  bicanh: i => ({ hon: 15 + i * 10, da: 1 + i }),
  thap: (f, boss) => ({ hon: boss ? 10 + Math.floor(f / 4) : 4 + Math.floor(f / 8), da: boss ? 2 + Math.floor(f / 30) : 0 }), // lần đầu qua tầng
  cong: f => ({ hon: 5 + Math.floor(f / 2), da: Math.ceil(f / 25) }), // cống phẩm tháp mỗi ngày
  dangnhap: () => ({ hon: 10, da: 1 }),
  bequan: mins => ({ hon: Math.floor(mins / 12), da: Math.floor(mins / 240) }),
};
export const NGUON_CHU = ['Yêu vương các vùng: chắc chắn có Thú Hồn và Hóa Hình Thạch', 'Tinh anh: Thú Hồn, 8% có Hóa Hình Thạch', 'Yêu thú thường: 10% có Thú Hồn', 'Bí Cảnh (3 lượt có thưởng mỗi ngày)', 'Trấn Yêu Tháp: lần đầu qua tầng, cống phẩm ngày, đổi Tháp Ấn', 'Điểm danh mỗi ngày và bế quan', 'Triệu hồi trùng: đổi thành Thú Hồn'];

// ---------- bản lưu ----------
/** một linh thú trong bản lưu: t cấp sao 0..20, n bản sao đã nhận, f số lần tiến hóa hụt liền, h và d Thú Hồn và Thạch đã dùng, g cấp sao không hoàn nguyên thấp hơn */
export const newPet = () => ({ t: 0, n: 0, f: 0, h: 0, d: 0 });
/** chuyển bản lưu cũ (0.45: k bậc, s sao; trước đó: s 1..6 sao, c bản sao dư) và sửa số hỏng. hiem(id): độ hiếm 0..8 */
export function fixPets(o, hiem) {
  for (const k of ['hon', 'da']) o[k] = Math.max(0, Math.floor(+o[k]) || 0);
  if (!Array.isArray(o.tang)) o.tang = [];
  for (const id in o.beasts) {
    let b = o.beasts[id];
    if (b.t === undefined && b.k !== undefined) { const { k, s, f, g, ...r } = b; b = o.beasts[id] = { ...newPet(), ...r, t: docSao(b), f: 0 }; if (Array.isArray(g)) b.g = docSao({ k: g[0], s: g[1] }); }
    else if (b.t === undefined) { const s = cl(b.s, 1, 6), c = cl(b.c, 0, 1e6), t = docSao(s); b = o.beasts[id] = { ...newPet(), t, n: s * (s - 1) / 2 + c, ...(t ? { g: t } : {}) }; o.hon += c * HON_DUP[hiem(id)]; }
    b.t = docSao(b); for (const k of ['n', 'f', 'h', 'd']) b[k] = Math.max(0, Math.floor(+b[k]) || 0); if (b.g !== undefined) b.g = Math.min(b.t, docSao({ t: b.g }));
  }
}
