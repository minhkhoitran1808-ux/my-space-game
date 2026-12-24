// Vân Kiếm Lục — bậc và sao của linh thú: luật, giá, tỉ lệ và nguồn nguyên liệu. Chỉ có số, không vẽ, không đụng bản lưu đang chơi.
// Mọi linh thú bắt đầu ở bậc E 1 sao. Đủ 5 sao thì đột phá lên bậc sau, về lại 1 sao. Tư chất (Phàm, Linh, Thánh, Thần) quyết định sức gốc.
// n: tên, c: màu, to: độ lớn, eq: sức quy đổi, lv: cấp nhân vật cần có để lên bậc này
// hon: Thú Hồn cho mỗi lần thăng sao trong bậc
// da, bac: Hóa Hình Thạch và Bạc cho mỗi lần đột phá LÊN bậc này; p: tỉ lệ gốc (%), sure: lần thứ mấy thì chắc chắn thành
export const BAC = [
  { n: 'E', c: '#9aa7ad', to: 1, eq: 1, lv: 1, hon: 12 },
  { n: 'D', c: '#6fcf7b', to: 1.1, eq: 1.35, lv: 10, hon: 30, da: 3, bac: 800, p: 100, sure: 1 },
  { n: 'C', c: '#4fd0c0', to: 1.2, eq: 2, lv: 20, hon: 70, da: 8, bac: 5000, p: 85, sure: 2 },
  { n: 'B', c: '#5aa9f0', to: 1.32, eq: 3, lv: 30, hon: 150, da: 18, bac: 25000, p: 70, sure: 3 },
  { n: 'A', c: '#b07cff', to: 1.45, eq: 4, lv: 40, hon: 380, da: 32, bac: 80000, p: 55, sure: 4 },
  { n: 'S', c: '#f0a23c', to: 1.6, eq: 5, lv: 50, hon: 700, da: 50, bac: 200000, p: 40, sure: 5 },
  { n: 'SR', c: '#ff7a4a', to: 1.75, eq: 6, lv: 60, hon: 1200, da: 70, bac: 450000, p: 30, sure: 6 },
  { n: 'SSR', c: '#ff5a8a', to: 1.92, eq: 6.6, lv: 70, hon: 2200, da: 95, bac: 900000, p: 20, sure: 8 },
  { n: 'UR', c: '#ffe27a', to: 2.1, eq: 7.2, lv: 80, hon: 3500, da: 125, bac: 1800000, p: 12, sure: 10 },
];
export const SAO = 5, BAC_MAX = BAC.length - 1;
const EQ_END = 7.5;            // sức quy đổi mà UR hướng tới
export const CAO = 2.6;        // linh thú không cao quá ngần này mét, để không che màn hình dọc
export const TRA = 0.8;        // hoàn nguyên trả lại ngần này nguyên liệu đã dùng
export const TANG = [['tieuho', 1], ['ngoctho', 15], ['hoanha', 30]]; // Vân Nhi tặng [linh thú, cấp nhân vật]: không triệu hồi vẫn đủ đội

const cl = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(+x) ? Math.floor(+x) : a));
/** đưa về { k: bậc 0..8, s: sao 1..5 } hợp lệ; nhận cả số sao 1..6 của bản trước 0.45 */
export const docBac = x => typeof x === 'number' ? { k: [0, 2, 3, 4, 5, 6][cl(x, 1, 6) - 1], s: 1 } : { k: cl(x?.k, 0, BAC_MAX), s: cl(x?.s, 1, SAO) };
/** sức quy đổi theo thang sao cũ: E 1 sao = 1 sao cũ, SR 1 sao = 6 sao cũ. Bốn lần thăng sao đi 60% quãng, đột phá đi nốt 40% */
export const eqOf = (k, s) => BAC[k].eq + ((BAC[k + 1]?.eq ?? EQ_END) - BAC[k].eq) * 0.6 * (s - 1) / (SAO - 1);
/** sức của một linh thú: b là phần chỉ số cộng cho chủ, d là sát thương mỗi đòn theo Công của chủ. C: tư chất (một mục của CRAR).
 * Sức gốc theo tư chất, còn phần lớn lên theo bậc gần như nhau ở mọi loài: nuôi bằng đồ cày thì ai cũng được, tỉ trọng gacha không phình theo bậc */
export const suc = (C, k, s) => { const e = eqOf(k, s) - 1; return { b: C.b + Math.max(0.25 * C.b, 0.035) * e, d: C.d + Math.max(0.25 * C.d, 0.075) * e }; };
/** hệ số nhân lượng trị thương */
export const multOf = (k, s) => 1 + 0.25 * (eqOf(k, s) - 1);
/** độ lớn so với bậc E; h0: chiều cao ở bậc E (mét). Con vốn đã to thì lớn chậm lại nhưng bậc nào cũng to thêm */
export const toOf = (k, h0 = 1) => 1 + (BAC[k].to - 1) / (BAC[BAC_MAX].to - 1) * (Math.max(1.16, Math.min(BAC[BAC_MAX].to, CAO / h0)) - 1);
export const tenBac = o => `${BAC[o.k].n} ${o.s}★`;

// ---------- sưu tập: đếm bản sao từng nhận, đủ mốc thì tự lên một dấu ----------
const MOC = [1, 3, 6, 10, 15];
export const dauOf = n => 1 + MOC.filter(m => n >= m).length;
export const dauKe = n => MOC.find(m => n < m) ?? null;
/** Thú Hồn nhận từ một bản sao, theo tư chất */
export const HON_DUP = [4, 8, 20, 60];

// ---------- giá và tỉ lệ ----------
/** việc kế tiếp của một linh thú: { t: 'sao' | 'bac' | 'max', hon, da, bac, lv, p, lan, sure } ; p: tỉ lệ lần này (%), lan: đây là lần thử thứ mấy ở mốc này */
export function buoc(b) {
  if (b.s < SAO) return { t: 'sao', hon: BAC[b.k].hon, da: 0, bac: 0, lv: 1, p: 100 };
  const B = BAC[b.k + 1]; if (!B) return { t: 'max' };
  const lan = (b.f || 0) + 1;
  return { t: 'bac', hon: 0, da: B.da, bac: B.bac, lv: B.lv, p: lan >= B.sure ? 100 : Math.min(95, Math.round(B.p * (1 + 0.25 * (lan - 1)))), lan, sure: B.sure };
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
/** một linh thú trong bản lưu: k bậc, s sao, n bản sao đã nhận, f số lần đột phá hụt liền, h và d Thú Hồn và Thạch đã dùng, g mốc [bậc, sao] không hoàn nguyên thấp hơn */
export const newPet = () => ({ k: 0, s: 1, n: 0, f: 0, h: 0, d: 0 });
/** chuyển bản lưu cũ (s 1..6 sao, c bản sao dư) và sửa số hỏng. tu(id): tư chất 0..3 */
export function fixPets(o, tu) {
  for (const k of ['hon', 'da']) o[k] = Math.max(0, Math.floor(+o[k]) || 0);
  if (!Array.isArray(o.tang)) o.tang = [];
  for (const id in o.beasts) {
    const b = o.beasts[id];
    if (b.k === undefined) {
      const s = cl(b.s, 1, 6), c = cl(b.c, 0, 1e6), q = docBac(s);
      o.beasts[id] = { ...newPet(), ...q, n: s * (s - 1) / 2 + c, ...(q.k ? { g: [q.k, q.s] } : {}) }; o.hon += c * HON_DUP[tu(id)];
      continue;
    }
    Object.assign(b, docBac(b)); for (const k of ['n', 'f', 'h', 'd']) b[k] = Math.max(0, Math.floor(+b[k]) || 0);
  }
}
