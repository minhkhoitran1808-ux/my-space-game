// Vân Kiếm Lục — Trang phục: danh sách bộ, điều kiện mở khóa, lọc dữ liệu lưu. Chỉ để đẹp, không cộng chỉ số
// u: điều kiện. q1: số việc đã xong ở Thanh Vân Cốc; boss: đã hạ yêu vương khu z; cnt: số đếm thành tựu k
// c: màu gốc của bộ [áo, viền]; người chơi vẫn nhuộm được sang màu khác
export const FITS = [
  { id: 'nonla', n: 'Trúc Lâm Ẩn Khách', k: 'Nón lá, áo tơi', c: [0x5f7a58, 0xd8c08a], u: { t: 'q1', n: 7 }, x: 'Xong 7 nhiệm vụ ở Thanh Vân Cốc', d: 'Nón lá, áo tơi rơm, quần xắn gọn và bầu nước bên hông.' },
  { id: 'aochoang', n: 'Phong Trần Lữ Khách', k: 'Áo choàng', c: [0x6a4a3a, 0xc8a060], u: { t: 'q1', n: 14 }, x: 'Xong cả 14 nhiệm vụ ở Thanh Vân Cốc', d: 'Áo choàng dài phủ vai, mũ trùm buông sau gáy, dành cho đường xa.' },
  { id: 'giapnhe', n: 'Trấn Sơn Vệ', k: 'Giáp nhẹ', c: [0x39465c, 0xb23a34], u: { t: 'boss', z: 1 }, x: 'Hạ Huyết Hồ Mẫu ở Huyết Phong Lâm', d: 'Hộ tâm kính, giáp vai ba lớp và giáp vảy che hông.' },
  { id: 'aolong', n: 'Tuyết Lĩnh Hành Giả', k: 'Áo lông', c: [0xdce6ee, 0x5a86b0], u: { t: 'boss', z: 2 }, x: 'Hạ Băng Giao Vương ở Hàn Băng Nguyên', d: 'Cổ lông dày ôm vai, gấu áo và cổ tay viền lông, ủng cao.' },
  { id: 'vayxoe', n: 'Bách Hoa Vũ', k: 'Váy xòe', c: [0xf6cfd8, 0xc8506e], u: { t: 'cnt', k: 'dun', n: 5 }, x: 'Thành tựu: thông quan Bí Cảnh 5 lần', d: 'Váy xòe ba tầng, dải lụa vắt tay và hoa cài tóc.' },
  { id: 'dahanh', n: 'Dạ Vũ Vô Thanh', k: 'Dạ hành', c: [0x2a2c3a, 0x7a5ac0], u: { t: 'cnt', k: 'elite', n: 60 }, x: 'Thành tựu: hạ 60 tinh anh', d: 'Áo bó gọn, khăn che nửa mặt, khăn quàng hai đuôi bay sau lưng.' },
];
export const FIT_BY = Object.fromEntries(FITS.map(f => [f.id, f]));
export const isFit = id => typeof id === 'string' && Object.hasOwn(FIT_BY, id);
/** tiến độ mở khóa [đang có, cần] tính từ bản lưu o */
export function fitProg(f, o) {
  const u = f.u, n = v => (v >= 0 ? Math.floor(v) : 0);
  if (u.t === 'boss') return [o.bossKilled?.[u.z] ? 1 : 0, 1];
  return [Math.min(u.n, n(u.t === 'q1' ? o.q1?.i : o.cnt?.[u.k])), u.n];
}
export const fitMet = (f, o) => { const [v, g] = fitProg(f, o); return v >= g; };
export const fitOwned = (id, o) => Array.isArray(o.fits) && o.fits.includes(id);

const COL = ['robe', 'robe2', 'hair', 'eye', 'skin', 'mark'], OPT = [['sex', 1], ['hs', 4], ['wide', 1], ['stern', 2]];
const int = (v, m) => Number.isInteger(v) && v >= 0 && v <= m;
/** chỉ giữ những mục dung mạo hợp lệ; không còn gì thì trả undefined (vẻ mặc định) */
export function cleanLook(l) {
  if (!l || typeof l !== 'object') return undefined;
  const r = {}; for (const k of COL) if (int(l[k], 0xffffff)) r[k] = l[k];
  for (const [k, m] of OPT) if (int(l[k], m)) r[k] = l[k];
  if (isFit(l.fit)) r.fit = l.fit;
  return Object.keys(r).length ? r : undefined;
}
/** sửa bản lưu cũ hoặc hỏng: bỏ bộ không tồn tại, bỏ trùng, không cho mặc bộ chưa mở */
export function fixFits(o) {
  o.fits = [...new Set((Array.isArray(o.fits) ? o.fits : []).filter(isFit))];
  o.look = cleanLook(o.look); const f = o.look?.fit;
  if (f && !fitOwned(f, o) && !fitMet(FIT_BY[f], o)) { delete o.look.fit; o.look = cleanLook(o.look); }
}
