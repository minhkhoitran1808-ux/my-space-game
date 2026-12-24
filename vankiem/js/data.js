// Vân Kiếm Lục — dữ liệu game (cảnh giới, vùng đất, yêu thú, trang bị, linh thú, thần binh)

export const VERSION = '0.46.0';

// ---------- Cảnh giới tu luyện: mỗi cảnh giới 10 tầng (10 cấp) ----------
export const REALMS = [
  { n: 'Luyện Khí', c: '#a7d8b0' },
  { n: 'Trúc Cơ', c: '#86cfd8' },
  { n: 'Kim Đan', c: '#ecc964' },
  { n: 'Nguyên Anh', c: '#d39be8' },
  { n: 'Hóa Thần', c: '#f07c66' },
  { n: 'Luyện Hư', c: '#93aeff' },
  { n: 'Hợp Thể', c: '#7fe3c4' },
  { n: 'Đại Thừa', c: '#ffd27a' },
  { n: 'Độ Kiếp', c: '#c9c3ff' },
  { n: 'Chân Tiên', c: '#ffffff' },
];
// Đan dược đột phá: ở cấp 10·k cần viên PILLS[k-1] để lên cấp tiếp theo
export const PILLS = [
  'Trúc Cơ Đan', 'Kết Đan Quả', 'Nguyên Anh Tinh Hoa', 'Hóa Thần Lộ', 'Hư Không Thạch',
  'Hợp Thể Linh Chi', 'Đại Thừa Kim Liên', 'Độ Kiếp Lôi Châu', 'Tiên Linh Dịch',
];
// thiên kiếp: Căn Cơ (0–100) cho Đạo Tâm, tay nghề quyết định mất bao nhiêu. Chỉ số theo lần đột phá thứ 1..7
export const TRIB = {
  base: 40, art: 20, med: 20, dan: 20, pot: 20, kiep: 10, kiepMax: 2,       // nguồn Căn Cơ: tu vi, tâm pháp, Sinh Lực, đan hộ thân, ngộ ra sau mỗi lần thất bại
  artAt: [4, 6, 9, 12, 15, 17, 19],                                        // tổng bậc 4 chiêu đang mang để đạt trọn điểm tâm pháp
  hp0: 60, hp1: 0.4, dmg: [11, 15, 22], mul: [0.7, 0.9, 1, 1.05, 1.1, 1.15, 1.2], n: [6, 9, 9, 12, 12, 15, 15],
  gather: 2.4, rest: 0.9, lead: [1.45, 1.2, 1], gap: [1.8, 1.5, 1.25], // giây: tụ khí, nghỉ giữa đợt, thời gian vòng co, khoảng cách hai tia
  perfect: 0.14, good: 0.36, late: 0.2, cut: 0.35, auto: 0.85, loss: 0.3,
};
// lưới Đan Điền: mỗi Linh Ấn là một mảnh ghép 2–4 ô mang một hệ
export const DAN = {
  cell: 4, link: 6, core: 3, five: 10,          // điểm cộng hưởng: mỗi ô lấp, mỗi cặp tương sinh kề nhau, mỗi mảnh chạm lõi, đủ năm hệ
  pt: 0.05,                                     // mỗi điểm cộng hưởng: +0,05% Công, Sinh lực và Phòng
  stat: { hoa: ['atkP', 0.6], bang: ['hpP', 0.9], kiem: ['cdmg', 1.6], loi: ['skill', 0.9], phong: ['aspd', 0.55] }, // mỗi ô, phẩm thấp nhất
  mult: [1, 1.35, 1.8, 2.4], q: [['Phàm', '#b9bfb6'], ['Linh', '#6fcf7b'], ['Huyền', '#5aa9f0'], ['Thiên', '#f0a23c']],
  cap: 40, fuse: 2, ref: [1, 78, 118, 140, 140, 140, 140], // ref: điểm cộng hưởng để đạt trọn Căn Cơ theo cảnh giới
  drop: { normal: [0.03, [78, 19, 3, 0]], elite: [0.3, [45, 38, 15, 2]], boss: [1, [10, 45, 36, 9]] }, // tỉ lệ rơi, trọng số phẩm
  lv: 11, core2: ['', 'Đạo Cơ', 'Kim Đan', 'Nguyên Anh', 'Nguyên Thần', 'Hư Đan', 'Hợp Đan', 'Đại Thừa Đan'],
};
export const LEVEL_CAP = 80; // mỗi vùng đất 10 cấp, đang mở 8 vùng

export function realmOf(lv) {
  const i = Math.min(9, Math.floor((lv - 1) / 10));
  const t = ((lv - 1) % 10) + 1;
  return { i, t, n: REALMS[i].n, c: REALMS[i].c, name: `${REALMS[i].n} · tầng ${t}` };
}
export const expNeed = lv => Math.floor(60 + 25 * Math.pow(lv, 1.8));

// ---------- Phẩm cấp trang bị ----------
export const GRADES = [
  { n: 'Phàm phẩm', c: '#b9bfb6', m: 1.0, subs: 0 },
  { n: 'Linh phẩm', c: '#6fcf7b', m: 1.25, subs: 1 },
  { n: 'Huyền phẩm', c: '#5aa9f0', m: 1.6, subs: 2 },
  { n: 'Địa phẩm', c: '#b57ff0', m: 2.1, subs: 3 },
  { n: 'Thiên phẩm', c: '#f0a23c', m: 2.8, subs: 4 },
  { n: 'Tiên phẩm', c: '#f2545b', m: 3.7, subs: 4 },
];

export const SLOTS = [
  { k: 'wpn', n: 'Kiếm', main: 'atk', b: 12, g: 3.4 },
  { k: 'head', n: 'Phát quan', main: 'hp', b: 50, g: 16 },
  { k: 'robe', n: 'Đạo bào', main: 'def', b: 5, g: 1.6 },
  { k: 'wrist', n: 'Hộ uyển', main: 'atk', b: 6, g: 1.7 },
  { k: 'boot', n: 'Vân hài', main: 'hp', b: 35, g: 11 },
  { k: 'jade', n: 'Ngọc bội', main: 'def', b: 3, g: 1.0 },
];
export const SLOT_BY = Object.fromEntries(SLOTS.map(s => [s.k, s]));

export const STAT_NAMES = {
  atk: 'Công', hp: 'Sinh lực', def: 'Phòng', crit: 'Bạo kích', cdmg: 'ST bạo kích',
  aspd: 'Tốc đánh', ls: 'Hút máu', skill: 'ST kỹ năng', cdr: 'Giảm hồi chiêu',
  atkP: 'Công %', hpP: 'Sinh lực %', defP: 'Phòng %', gold: 'Bạc rơi thêm',
};
export const PCT_STATS = new Set(['crit', 'cdmg', 'aspd', 'ls', 'skill', 'cdr', 'atkP', 'hpP', 'defP', 'gold']);

export const SUBS = [
  { k: 'atkP', min: 2, max: 5 },
  { k: 'hpP', min: 3, max: 6 },
  { k: 'defP', min: 3, max: 6 },
  { k: 'crit', min: 1, max: 3.5 },
  { k: 'cdmg', min: 4, max: 10 },
  { k: 'aspd', min: 2, max: 5 },
  { k: 'ls', min: 0.5, max: 1.5 },
  { k: 'skill', min: 3, max: 7 },
];

// Tên trang bị theo ô, ghép với tiền tố theo phẩm
export const ITEM_NAMES = {
  wpn: ['Thiết Kiếm', 'Thanh Đồng Kiếm', 'Tùng Văn Kiếm', 'Trảm Yêu Kiếm', 'Ngọc Cốt Kiếm', 'Hàn Thiết Kiếm'],
  head: ['Mộc Trâm', 'Ngọc Quan', 'Kim Thoa', 'Vân Quan', 'Bạch Ngọc Trâm'],
  robe: ['Thanh Sam', 'Vân Văn Bào', 'Huyền Y', 'Hạc Vũ Bào', 'Tử Kim Bào'],
  wrist: ['Bố Uyển', 'Thú Bì Uyển', 'Đồng Hộ Uyển', 'Long Lân Uyển'],
  boot: ['Thảo Hài', 'Vân Hài', 'Đạp Vân Ngoa', 'Phong Hành Hài'],
  jade: ['Thanh Ngọc Bội', 'Hồ Điệp Bội', 'Long Văn Bội', 'Hộ Tâm Ngọc'],
};
export const GRADE_PREFIX = ['', 'Linh ', 'Huyền ', 'Địa ', 'Thiên ', 'Tiên '];

// ---------- Thần binh (chỉ có từ gacha Thần Binh Các) ----------
// p: hiệu ứng riêng. aspd/crit/ls/skill/cdr cộng thẳng chỉ số; wave/thunder là hiệu ứng chiến đấu
export const DIVINE = [
  { id: 'thanhphong', n: 'Thanh Phong Kiếm', g: 4, col: 0x8ff0d0, fx: { aspd: 12 }, d: 'Tốc đánh +12%' },
  { id: 'tudien', n: 'Tử Điện Kiếm', g: 4, col: 0xb98cff, fx: { thunder: 15 }, d: '15% khi chém gọi sét đánh (120% Công)' },
  { id: 'huyetam', n: 'Huyết Ẩm Kiếm', g: 4, col: 0xff5a5a, fx: { ls: 4 }, d: 'Hút máu +4%' },
  { id: 'hansuong', n: 'Hàn Sương Kiếm', g: 4, col: 0xbfe8ff, fx: { crit: 8 }, d: 'Bạo kích +8%' },
  { id: 'luuvan', n: 'Lưu Vân Kiếm', g: 4, col: 0xffffff, fx: { cdr: 15 }, d: 'Giảm hồi chiêu 15%' },
  { id: 'thaihu', n: 'Thái Hư Thần Kiếm', g: 5, col: 0x7ad7ff, fx: { wave: 1, skill: 20 }, d: 'Nhát chém thứ 3 phóng kiếm khí, ST kỹ năng +20%' },
  { id: 'cuutieu', n: 'Cửu Tiêu Lôi Kiếm', g: 5, col: 0xd9a8ff, fx: { thunder: 30, crit: 6 }, d: '30% gọi sét khi chém, Bạo kích +6%' },
  { id: 'vanco', n: 'Vạn Cổ Trường Thanh', g: 5, col: 0x9cffb0, fx: { ls: 5, aspd: 15 }, d: 'Hút máu +5%, Tốc đánh +15%' },
];
export const DIVINE_BY = Object.fromEntries(DIVINE.map(d => [d.id, d]));

// ---------- Linh thú (gacha Linh Thú Các) ----------
// độ hiếm của loài, cố định: b phần chỉ số cộng cho chủ, d sát thương mỗi đòn, h lượng trị thương mỗi lần theo Sinh lực của chủ, dup Linh thạch khi trùng quá nhiều, p tỉ lệ triệu hồi (%). Cấp sao nằm ở bacpet.js
export const CRAR = [
  { n: 'E', c: '#9aa7ad', b: 0.04, d: 0.14, h: 0.025, dup: 5, p: 26 },
  { n: 'D', c: '#6fcf7b', b: 0.045, d: 0.15, h: 0.026, dup: 5, p: 20 },
  { n: 'C', c: '#4fd0c0', b: 0.05, d: 0.16, h: 0.027, dup: 5, p: 14 },
  { n: 'B', c: '#5aa9f0', b: 0.08, d: 0.2, h: 0.037, dup: 15, p: 19 },
  { n: 'A', c: '#b07cff', b: 0.09, d: 0.22, h: 0.038, dup: 15, p: 12 },
  { n: 'S', c: '#f0a23c', b: 0.14, d: 0.3, h: 0.049, dup: 50, p: 5 },
  { n: 'SR', c: '#ff7a4a', b: 0.15, d: 0.315, h: 0.051, dup: 50, p: 3 },
  { n: 'SSR', c: '#ff5a8a', b: 0.22, d: 0.45, h: 0.061, dup: 150, p: 0.7 },
  { n: 'UR', c: '#ffe27a', b: 0.23, d: 0.46, h: 0.063, dup: 150, p: 0.3 },
];
// arch: kiểu dáng 3D (quad/flyer/blob/serpent/biped). st: chỉ số tăng. ro: vai trò khi chiến đấu
export const BEASTS = [
  { id: 'ngoctho', n: 'Ngọc Thỏ', r: 0, st: 'hp', ro: 'heal', arch: 'quad', look: { body: 0xf4f1ea, acc: 0xffb3c6, ear: 'long', size: 0.5, legs: 0.5 } },
  { id: 'tieuho', n: 'Tiểu Hồ', r: 0, st: 'atk', ro: 'melee', arch: 'quad', look: { body: 0xe8893a, acc: 0xfff2e0, ear: 'fox', tails: 1, size: 0.55 } },
  { id: 'thanhtuoc', el: 'phong', n: 'Thanh Tước', r: 1, st: 'crit', ro: 'ranged', arch: 'flyer', look: { body: 0x4fa3d9, acc: 0xe9f6ff, size: 0.45, bird: 'swallow' } },
  { id: 'thuylinh', el: 'bang', n: 'Thủy Linh', r: 2, st: 'def', ro: 'ranged', arch: 'blob', look: { body: 0x5fc7e8, acc: 0xffffff, size: 0.55, glow: 0x9be8ff } },
  { id: 'hoanha', el: 'hoa', n: 'Hỏa Nha', r: 1, st: 'atk', ro: 'ranged', arch: 'flyer', look: { body: 0x2b2326, acc: 0xff7a3a, size: 0.45, bird: 'crow' } },
  { id: 'bachlang', n: 'Bạch Lang', r: 3, st: 'atk', ro: 'melee', arch: 'quad', look: { body: 0xe9edf2, acc: 0x8fb4d6, ear: 'wolf', tails: 1, size: 0.75 } },
  { id: 'thanhloan', el: 'phong', n: 'Thanh Loan', r: 4, st: 'crit', ro: 'ranged', arch: 'flyer', look: { body: 0x3fc1b0, acc: 0xf5e27a, size: 0.6, tailLong: 1, bird: 'phoenix' } },
  { id: 'kimthiem', n: 'Kim Thiềm', r: 3, st: 'gold', ro: 'ranged', arch: 'blob', look: { body: 0xe0b84a, acc: 0xc0392b, size: 0.6, toad: 1 } },
  { id: 'tudieu', el: 'loi', n: 'Tử Điện Điêu', r: 4, st: 'crit', ro: 'burst', arch: 'flyer', look: { body: 0x6a4fb3, acc: 0xe0d0ff, size: 0.65, glow: 0xc9a8ff, bird: 'raptor' } },
  { id: 'mocinh', n: 'Mộc Linh Tinh', r: 3, st: 'hp', ro: 'heal', arch: 'biped', look: { body: 0x7a5a3a, acc: 0x7fd06a, size: 0.6, leafy: 1 } },
  { id: 'cuuvi', n: 'Cửu Vĩ Hồ', r: 6, st: 'mix', ro: 'burst', arch: 'quad', look: { body: 0xfaf3e6, acc: 0xff8fb0, ear: 'fox', tails: 9, size: 0.8, glow: 0xffb3d0 } },
  { id: 'hoaphuong', el: 'hoa', n: 'Hỏa Phượng', r: 6, st: 'atk', ro: 'burst', arch: 'flyer', look: { body: 0xff5a2a, acc: 0xffd24a, size: 0.8, tailLong: 1, glow: 0xff8a3a, bird: 'phoenix' } },
  { id: 'bachho', n: 'Bạch Hổ', r: 6, st: 'atk', ro: 'melee', arch: 'quad', look: { body: 0xf3f3f0, acc: 0x30343a, ear: 'cat', tails: 1, size: 0.95, stripes: 1 } },
  { id: 'banggiao', el: 'bang', n: 'Băng Giao', r: 5, st: 'def', ro: 'slow', arch: 'serpent', look: { body: 0x9fd8ff, acc: 0xffffff, size: 0.7, horns: 1, glow: 0xc8f0ff } },
  { id: 'thanhlong', el: 'loi', n: 'Thanh Long', r: 8, st: 'mix', ro: 'burst', arch: 'serpent', look: { body: 0x2fa37a, acc: 0xf2d16b, size: 0.95, horns: 1, whisker: 1, glow: 0x7affd0 } },
  { id: 'kylan', el: 'hoa', n: 'Kỳ Lân', r: 7, st: 'all', ro: 'burst', arch: 'quad', look: { body: 0xe8c25a, acc: 0x3fb7a0, ear: 'horse', horn: 1, tails: 1, size: 1.0, glow: 0xffe08a, flame: 1 } },
  // ---- 0.6: thêm 30 linh thú ----
  { id: 'hoangkhuyen', n: 'Hoàng Khuyển', r: 0, st: 'def', ro: 'melee', arch: 'quad', look: { body: 0xd9a35a, acc: 0xfff0d6, ear: 'round', tails: 1, size: 0.55 } },
  { id: 'linhmieu', n: 'Linh Miêu', r: 1, st: 'crit', ro: 'melee', arch: 'quad', look: { body: 0x8a8f99, acc: 0xf2f2f2, ear: 'cat', tails: 1, size: 0.5, stripes: 1 } },
  { id: 'huynhtrung', el: 'loi', n: 'Huỳnh Trùng', r: 0, st: 'crit', ro: 'ranged', arch: 'flyer', look: { body: 0x3a3f2a, acc: 0xf6ff7a, size: 0.35, glow: 0xeaff6a, bird: 'firefly' } },
  { id: 'ngocthiem', el: 'bang', n: 'Ngọc Thiềm', r: 1, st: 'hp', ro: 'heal', arch: 'blob', look: { body: 0x8fe0c0, acc: 0xffffff, size: 0.5, toad: 1 } },
  { id: 'thachquy', n: 'Thạch Quy', r: 0, st: 'def', ro: 'melee', arch: 'quad', look: { body: 0x8a8578, acc: 0x5f8a4a, ear: 'round', size: 0.6, legs: 0.5, rocky: 1, tails: 1, shell: 0x6a665a } },
  { id: 'hongtri', el: 'hoa', n: 'Hồng Trĩ', r: 2, st: 'atk', ro: 'ranged', arch: 'flyer', look: { body: 0xd8452f, acc: 0xffd06a, size: 0.45, tailLong: 1, bird: 'pheasant' } },
  { id: 'luctrichu', n: 'Lục Tri Chu', r: 1, st: 'atk', ro: 'slow', arch: 'spider', look: { body: 0x3f7a3a, acc: 0xc9ff8a, size: 0.45 } },
  { id: 'tuyetdiem', el: 'bang', n: 'Tuyết Điêm', r: 2, st: 'hp', ro: 'melee', arch: 'quad', look: { body: 0xffffff, acc: 0x9fc8e8, ear: 'cat', tails: 1, size: 0.45, furry: 1 } },
  { id: 'phongdiep', el: 'phong', n: 'Phong Điệp', r: 2, st: 'crit', ro: 'heal', arch: 'flyer', look: { body: 0x6fd6c8, acc: 0xffb3e6, size: 0.35, glow: 0xb8fff0, bird: 'butterfly' } },

  { id: 'xichlang', el: 'hoa', n: 'Xích Lang', r: 4, st: 'atk', ro: 'melee', arch: 'quad', look: { body: 0xb8402a, acc: 0xffb36a, ear: 'wolf', tails: 1, size: 0.75, flame: 1 } },
  { id: 'hanbangho', el: 'bang', n: 'Hàn Băng Hồ', r: 4, st: 'def', ro: 'slow', arch: 'quad', look: { body: 0xcfeeff, acc: 0x6ab8e8, ear: 'fox', tails: 3, size: 0.65, crystal: 1, glow: 0xa8e4ff } },
  { id: 'loivien', n: 'Lôi Viên', el: 'loi', r: 4, st: 'atk', ro: 'burst', arch: 'biped', look: { body: 0x5a4a7a, acc: 0xf0e06a, size: 0.7, furry: 1, glow: 0xd8c8ff } },
  { id: 'mochu', n: 'Mộc Hùng', r: 3, st: 'hp', ro: 'melee', arch: 'quad', look: { body: 0x6b4a2e, acc: 0x8fd06a, ear: 'round', size: 0.8, legs: 0.7, bulky: 1, leafy: 1 } },
  { id: 'uhonphach', n: 'U Hồn Phách', r: 4, st: 'crit', ro: 'ranged', arch: 'blob', look: { body: 0x7a6ad8, acc: 0xe8e0ff, size: 0.55, ghost: 1, glow: 0xb8a8ff } },
  { id: 'kimtri', n: 'Kim Trĩ', r: 3, st: 'gold', ro: 'ranged', arch: 'flyer', look: { body: 0xf0c040, acc: 0xc0392b, size: 0.55, tailLong: 1, glow: 0xffe48a, bird: 'pheasant' } },
  { id: 'thanhxa', el: 'phong', n: 'Thanh Xà', r: 3, st: 'crit', ro: 'slow', arch: 'serpent', look: { body: 0x3fb07a, acc: 0xe8ffcf, size: 0.55 } },
  { id: 'nhamtri', n: 'Nham Tri Chu', r: 3, st: 'def', ro: 'melee', arch: 'spider', look: { body: 0x5a4a3e, acc: 0xff8a3a, size: 0.6, rocky: 1, eye: 0xffb03a } },
  { id: 'nguyetlu', n: 'Nguyệt Lộc', r: 4, st: 'hp', ro: 'heal', arch: 'quad', look: { body: 0xe8dcc8, acc: 0xb8d8ff, ear: 'horse', horns: 1, tails: 1, size: 0.75, legs: 0.9, glow: 0xd8e8ff, antler: 0xd8e4f4 } },
  { id: 'hoatinh', el: 'hoa', n: 'Hỏa Tinh Linh', r: 3, st: 'atk', ro: 'ranged', arch: 'blob', look: { body: 0xff7a2a, acc: 0xffe06a, size: 0.5, flame: 1, glow: 0xffa84a } },

  { id: 'lietdiem', el: 'loi', n: 'Liệt Điện Báo', r: 5, st: 'crit', ro: 'melee', arch: 'quad', look: { body: 0x2a2a3a, acc: 0x8ad8ff, ear: 'cat', tails: 1, size: 0.85, stripes: 1, glow: 0x9ae0ff } },
  { id: 'huyenquy', el: 'bang', n: 'Huyền Quy', r: 5, st: 'def', ro: 'slow', arch: 'quad', look: { body: 0x2a4a5a, acc: 0x9ae8d8, ear: 'round', size: 0.95, legs: 0.5, bulky: 1, crystal: 1, glow: 0x7ae8e0, shell: 0x1f3a4a } },
  { id: 'bangphuong', el: 'bang', n: 'Băng Phượng', r: 6, st: 'mix', ro: 'burst', arch: 'flyer', look: { body: 0xa8e0ff, acc: 0xffffff, size: 0.8, tailLong: 1, crystal: 1, glow: 0xc8f0ff, bird: 'phoenix' } },
  { id: 'tuanhho', n: 'Tử Ảnh Hồ', r: 5, st: 'crit', ro: 'burst', arch: 'quad', look: { body: 0x5a3a7a, acc: 0xff9ae0, ear: 'fox', tails: 5, size: 0.8, ghost: 1, glow: 0xd08aff } },
  { id: 'kimsi', n: 'Kim Sư', r: 5, st: 'all', ro: 'melee', arch: 'quad', look: { body: 0xe8b84a, acc: 0xb8602a, ear: 'round', tails: 1, size: 1.0, furry: 1, bulky: 1, mane: 0x9a4a1e } },
  { id: 'phongdieu', el: 'phong', n: 'Phong Thần Điêu', r: 5, st: 'atk', ro: 'burst', arch: 'flyer', look: { body: 0x4a8ab8, acc: 0xf0f8ff, size: 0.85, tailLong: 1, glow: 0x9ae8ff, bird: 'raptor' } },
  { id: 'cotlong', n: 'Cốt Long Hồn', r: 6, st: 'mix', ro: 'ranged', arch: 'serpent', look: { body: 0xe8e0d0, acc: 0x6affc8, size: 0.75, bony: 1, horns: 1, glow: 0x6affc8 } },

  { id: 'chutuoc', el: 'hoa', n: 'Chu Tước', r: 8, st: 'mix', ro: 'burst', arch: 'flyer', look: { body: 0xe8302a, acc: 0xffd84a, size: 1.0, tailLong: 1, flame: 1, glow: 0xff7a3a, bird: 'phoenix' } },
  { id: 'huyenvu', el: 'bang', n: 'Huyền Vũ', r: 7, st: 'all', ro: 'slow', arch: 'quad', look: { body: 0x2a3a4a, acc: 0x5ad8a8, ear: 'round', size: 1.05, legs: 0.5, bulky: 1, rocky: 1, glow: 0x7affd8, shell: 0x1c2632, snake: 0x2f7a5a } },
  { id: 'loibang', el: 'loi', n: 'Lôi Bằng', r: 7, st: 'crit', ro: 'burst', arch: 'flyer', look: { body: 0x3a2a6a, acc: 0xffe84a, size: 1.0, tailLong: 1, glow: 0xb89aff, bird: 'raptor' } },
  { id: 'bachtrach', el: 'phong', n: 'Bạch Trạch', r: 7, st: 'all', ro: 'heal', arch: 'quad', look: { body: 0xfafaff, acc: 0x8ac8ff, ear: 'horse', horn: 1, tails: 3, size: 0.95, furry: 1, glow: 0xd8f0ff } },
];
export const BEAST_BY = Object.fromEntries(BEASTS.map(b => [b.id, b]));
export const ROLE_NAMES = { melee: 'Cận chiến', ranged: 'Đánh xa', heal: 'Trị thương', burst: 'Bộc phá diện rộng', slow: 'Băng hàn làm chậm' };
export const BSTAT_NAMES = { atk: 'Công', hp: 'Sinh lực', def: 'Phòng', crit: 'Bạo kích', mix: 'Công + Sinh lực', gold: 'Bạc + Phòng', all: 'Toàn chỉ số' };

// ---------- Yêu thú ----------
// arch như linh thú; at: melee | ranged | charge. hp/atk: hệ số
// zone: [máu, công] nhân thêm khi yêu vương xuất hiện ở vùng đất, chỉnh theo Auto để trận ngang cấp dài 50–60 giây. Trấn Yêu Tháp có giờ giới hạn nên không nhân
export const MOBS = {
  tho: { n: 'Thỏ Yêu', arch: 'yeu', at: 'melee', spd: 3.2, hp: 0.8, atk: 0.8, yeu: 1, look: { yeu: 'tho', body: 0xd9c7a8, acc: 0xff8f8f, ear: 'long', size: 1.3, legs: 0.5, eye: 0xff3b3b } },
  moclinh: { n: 'Mộc Linh', arch: 'yeu', at: 'ranged', spd: 2.0, hp: 1.0, atk: 1.0, yeu: 1, look: { yeu: 'moc', body: 0x6e4f33, acc: 0x8fd06a, size: 1.12, leafy: 1, eye: 0xfff06a } },
  soi: { n: 'Lang Yêu', arch: 'yeu', at: 'charge', spd: 4.2, hp: 1.1, atk: 1.2, yeu: 1, look: { yeu: 'lang', body: 0x5b5f66, acc: 0xc9ccd2, ear: 'wolf', tails: 1, size: 1.12, eye: 0xffd23a } },
  // cổ yêu trong Bí Cảnh
  nguyetquy: { n: 'Nguyệt Giáp Cổ Quy', arch: 'quad', at: 'charge', spd: 2.6, hp: 1.1, atk: 0.95, boss: 1, look: { body: 0x35566a, acc: 0x9ae8f0, tails: 1, size: 2.1, legs: 0.55, bulky: 1, shell: 0x1c3a52, glow: 0x7adcff, eye: 0xc8f8ff } },
  minhphuong: { n: 'Phần Thiên Minh Phượng', arch: 'flyer', at: 'ranged', spd: 3.6, hp: 0.95, atk: 1, boss: 1, look: { body: 0xb82a1e, acc: 0xffb03a, bird: 'phoenix', size: 2.0, glow: 0xff7a2a, eye: 0xfff0a0 } },
  cokimsu: { n: 'Thái Cổ Kim Sư', arch: 'quad', at: 'charge', spd: 4.4, hp: 1, atk: 1.05, boss: 1, look: { body: 0xd8a840, acc: 0xfff0c0, ear: 'round', tails: 1, size: 2.1, bulky: 1, mane: 0x9a3a1a, glow: 0xffc83a, eye: 0xff5a2a } },
  gau: { n: 'Hắc Hùng Vương', arch: 'yeu', at: 'charge', spd: 3.4, hp: 1, atk: 1, boss: 1, zone: [13, 2], yeu: 1, look: { yeu: 'hung', body: 0x2a2522, acc: 0xc9a46a, ear: 'round', tails: 0, size: 1.3, legs: 0.8, eye: 0xff4a2a, bulky: 1 } },

  hoyeu: { n: 'Hồ Yêu', arch: 'yeu', at: 'melee', spd: 4.0, hp: 0.9, atk: 1.1, yeu: 1, look: { yeu: 'ho', body: 0xb8432f, acc: 0xffe0c8, ear: 'fox', tails: 3, size: 1.12, eye: 0xffe14a } },
  nhendoc: { n: 'Độc Chu', arch: 'yeu', at: 'ranged', spd: 3.0, hp: 1.0, atk: 1.0, yeu: 1, look: { yeu: 'chu', body: 0x3a2340, acc: 0x9cff5a, size: 1.05, eye: 0xff3b3b } },
  mangto: { n: 'Màn tơ', arch: 'web', at: 'none', spd: 0, hp: 1, atk: 0, look: { body: 0xf2ecff } },
  mocyeu: { n: 'Mộc Yêu Già', arch: 'yeu', at: 'melee', spd: 1.9, hp: 1.6, atk: 1.2, yeu: 1, still: 1, look: { yeu: 'gia', body: 0x4a2e22, acc: 0xd2452f, size: 1.12, leafy: 1, eye: 0xff6a3a } },
  huyetho: { n: 'Huyết Hồ Mẫu', arch: 'yeu', at: 'charge', spd: 4.6, hp: 1.5, atk: 1, boss: 1, zone: [12, 6], yeu: 1, look: { yeu: 'homau', body: 0x8f1f2a, acc: 0xffd0d0, ear: 'fox', tails: 6, size: 2.0, eye: 0xffee55, glow: 0xff3355 } },

  cotbang: { n: 'Cột băng có người', arch: 'cot', at: 'melee', spd: 0, hp: 1, atk: 0, look: {} },
  tuyetlang: { n: 'Tuyết Lang', arch: 'yeu', at: 'charge', spd: 4.4, hp: 1.0, atk: 1.15, yeu: 1, look: { yeu: 'tuyet', body: 0xeef3f8, acc: 0x9cc4e8, ear: 'wolf', tails: 1, size: 1.12, eye: 0x4ad0ff } },
  bangtinh: { n: 'Băng Tinh', arch: 'yeu', at: 'ranged', spd: 2.2, hp: 0.9, atk: 1.1, yeu: 1, look: { yeu: 'tinh', body: 0x9fdcff, acc: 0xffffff, size: 1.1, crystal: 1, glow: 0xb8ecff, eye: 0x1a4a8a } },
  tuyetnhan: { n: 'Tuyết Nhân', arch: 'yeu', at: 'melee', spd: 2.0, hp: 1.8, atk: 1.3, yeu: 1, look: { yeu: 'nhan', body: 0xf2f2f2, acc: 0x9aa9b8, size: 1.12, furry: 1, eye: 0x2a6aff } },
  banggiaoboss: { n: 'Băng Giao Vương', arch: 'yeu', at: 'ranged', spd: 3.0, hp: 1, atk: 1, boss: 1, zone: [19.5, 8], yeu: 1, look: { yeu: 'giao', body: 0x6fb8e8, acc: 0xeaf8ff, size: 1.25, horns: 1, glow: 0x9be8ff, eye: 0xffffff } },

  dada: { n: 'Đá nung', arch: 'da', at: 'melee', spd: 0, hp: 1, atk: 0, look: {} },
  hoalinh: { n: 'Hỏa Linh', arch: 'yeu', at: 'ranged', spd: 2.8, hp: 0.8, atk: 1.2, yeu: 1, look: { yeu: 'linh', body: 0xff6a2a, acc: 0xffd24a, size: 1.05, flame: 1, glow: 0xff8a3a, eye: 0x2a0a00 } },
  dungnham: { n: 'Dung Nham Thạch Nhân', arch: 'yeu', at: 'melee', spd: 1.7, hp: 2.0, atk: 1.3, yeu: 1, look: { yeu: 'nham', body: 0x3a3030, acc: 0xff5a1a, size: 1.1, rocky: 1, eye: 0xffaa2a, glow: 0xff5a1a } },
  hoanhayeu: { n: 'Hỏa Nha Yêu', arch: 'yeu', at: 'ranged', spd: 3.6, hp: 0.8, atk: 1.1, yeu: 1, look: { yeu: 'nha', body: 0x1c1416, acc: 0xff4a1a, size: 1.15, eye: 0xffd23a, glow: 0xff6a2a, bird: 'crow' } },
  hoakylan: { n: 'Hỏa Kỳ Lân', arch: 'yeu', at: 'charge', spd: 4.0, hp: 1, atk: 1, boss: 1, zone: [23, 8], yeu: 1, look: { yeu: 'ky', body: 0xc23a1a, acc: 0xffd24a, ear: 'horse', horn: 1, tails: 1, size: 1.25, flame: 1, glow: 0xff7a2a, eye: 0xffff88 } },

  oanhon: { n: 'Oan Hồn', arch: 'yeu', at: 'ranged', spd: 2.6, hp: 0.8, atk: 1.2, yeu: 1, look: { yeu: 'hon', body: 0xbfd8d0, acc: 0x7affd0, size: 1.05, ghost: 1, glow: 0x7affd0, eye: 0x0a2a20 } },
  cuongthi: { n: 'Cương Thi', arch: 'yeu', at: 'charge', spd: 2.6, hp: 1.4, atk: 1.3, yeu: 1, look: { yeu: 'cuong', body: 0x7f9a8a, acc: 0x3a2a5a, size: 1.05, hat: 1, eye: 0xff2a2a, hop: 1 } },
  cotma: { n: 'Cốt Ma', arch: 'yeu', at: 'melee', spd: 2.4, hp: 1.1, atk: 1.25, yeu: 1, look: { yeu: 'cot', body: 0xe8e2cf, acc: 0x4a4a52, size: 1.1, bony: 1, eye: 0x7affd0 } },
  quyvuong: { n: 'U Minh Quỷ Vương', arch: 'yeu', at: 'ranged', spd: 2.6, hp: 1, atk: 1, boss: 1, zone: [22.5, 10], yeu: 1, look: { yeu: 'quy', body: 0x2a1f3a, acc: 0x9a6aff, size: 1.2, horns: 1, eye: 0xff3a6a, glow: 0x9a6aff, robe: 1 } },

  phongdieu: { n: 'Phong Điêu', arch: 'yeu', at: 'ranged', spd: 4.2, hp: 0.9, atk: 1.2, yeu: 1, look: { yeu: 'dieu', body: 0xd8e4f0, acc: 0x6a8ab0, size: 1.0, eye: 0xffd23a, bird: 'raptor' } },
  loithu: { n: 'Lôi Thú', arch: 'yeu', at: 'melee', spd: 3.8, hp: 1.2, atk: 1.25, yeu: 1, look: { yeu: 'loi', body: 0x3a4a8a, acc: 0xfff06a, ear: 'cat', tails: 1, size: 0.95, glow: 0xb8c8ff, eye: 0xfff06a, stripes: 1 } },
  khoiloi: { n: 'Thiên Binh Khôi Lỗi', arch: 'yeu', at: 'melee', spd: 2.0, hp: 1.9, atk: 1.3, yeu: 1, look: { yeu: 'khoi', body: 0xb8a070, acc: 0x4a6a9a, size: 1.05, rocky: 1, eye: 0x7ad7ff, glow: 0x7ad7ff } },
  sahat: { n: 'Sa Hạt', arch: 'yeu', at: 'melee', spd: 3.4, hp: 1.0, atk: 1.2, yeu: 1, look: { yeu: 'cap', body: 0xc8843c, acc: 0x7a3ac8, size: 1.15, eye: 0xd890ff, glow: 0xc07aff } },
  satich: { n: 'Sa Tích', arch: 'yeu', at: 'melee', spd: 3.0, hp: 1.6, atk: 1.25, yeu: 1, look: { yeu: 'vay', body: 0xd8a860, acc: 0xe0603a, size: 1.22, eye: 0xffd23a, horns: 1 } },
  dungbinh: { n: 'Đất Nung Binh', arch: 'yeu', at: 'melee', spd: 2.5, hp: 1.5, atk: 1.3, yeu: 1, look: { yeu: 'nung', body: 0xb8704a, acc: 0x3a8a8a, size: 1, rocky: 1, eye: 0xffc040, glow: 0xffc040 } },
  satrung: { n: 'Thôn Thiên Sa Trùng', arch: 'yeu', at: 'ranged', spd: 3.0, hp: 1.1, atk: 1.15, boss: 1, zone: [21.5, 10], yeu: 1, look: { yeu: 'trung', body: 0xb87a4a, acc: 0xffb43a, size: 1.3, eye: 0xffd070, glow: 0xffc050 } },
  loilong: { n: 'Cửu Thiên Lôi Long', arch: 'yeu', at: 'ranged', spd: 3.4, hp: 1.05, atk: 1.15, boss: 1, zone: [21.5, 10], yeu: 1, look: { yeu: 'long', body: 0x3a3fa8, acc: 0xfff06a, size: 1.15, horns: 1, whisker: 1, glow: 0xc8d0ff, eye: 0xffff88 } },

  cuada: { n: 'Cua Đá', arch: 'yeu', at: 'melee', spd: 2.3, hp: 1.8, atk: 1.25, yeu: 1, look: { yeu: 'cua', body: 0x5d6f78, acc: 0xc4502c, size: 1.05, rocky: 1, eye: 0x6affe0, glow: 0x6affe0 } },
  suadien: { n: 'Sứa Điện', arch: 'yeu', at: 'ranged', spd: 2.6, hp: 0.85, atk: 1.2, yeu: 1, look: { yeu: 'sua', body: 0xa65ad8, acc: 0xff9ad0, size: 1.0, ghost: 1, glow: 0x8af4ff, eye: 0x8af4ff } },
  nguyen: { n: 'Ngư Nhân', arch: 'yeu', at: 'melee', spd: 3.4, hp: 1.2, atk: 1.25, yeu: 1, look: { yeu: 'ngu', body: 0x2f9288, acc: 0xe8743a, size: 1.0, eye: 0xffe27a, glow: 0xffe27a } },
  haigiao: { n: 'Hải Giao Vương', arch: 'yeu', at: 'ranged', spd: 2.8, hp: 1.1, atk: 1.15, boss: 1, zone: [20, 10], yeu: 1, look: { yeu: 'giao7', body: 0x178a8e, acc: 0xe0453a, size: 1.15, horns: 1, whisker: 1, glow: 0x7afff0, eye: 0x7afff0 } },
};

// ---------- Vùng đất ----------
// lv: [thấp, cao]. pal: màu trời / sương / mặt đất / cây. flora: kiểu cây cỏ
export const ZONES = [
  { n: 'Thanh Vân Cốc', res: null, weak: null, lv: [1, 10], mobs: ['tho', 'moclinh', 'soi'], boss: 'gau', flora: 'bamboo',
    pal: { sky: 0x9fd0e6, fog: 0xcfe6df, ground: 0x6fa35a, ground2: 0x8dbb63, rock: 0x8a9488, leaf: 0x5fae4a, trunk: 0x9bc26a },
    d: 'Thung lũng trúc xanh dưới chân núi, nơi tu sĩ mới nhập môn rèn kiếm.' },
  { n: 'Huyết Phong Lâm', res: 'loi', weak: 'hoa', lv: [10, 20], mobs: ['hoyeu', 'nhendoc', 'mocyeu'], boss: 'huyetho', flora: 'maple',
    pal: { sky: 0x8fb6d8, fog: 0xf6d9bd, ground: 0x7a5a3a, ground2: 0x9a6a3f, rock: 0x7a6a62, leaf: 0xd2452f, trunk: 0x4a3226 },
    d: 'Mê cung khe núi dưới rừng phong đỏ. Cây Thần Thụ ở giữa chỉ đường cho kẻ lạc.' },
  { n: 'Hàn Băng Nguyên', res: 'bang', weak: 'hoa', lv: [20, 30], mobs: ['tuyetlang', 'bangtinh', 'tuyetnhan'], boss: 'banggiaoboss', flora: 'pine',
    pal: { sky: 0xc8dcef, fog: 0xe4eef7, ground: 0xe8eef4, ground2: 0xcfdbe6, rock: 0x8fa3b5, leaf: 0x3f6a5f, trunk: 0x4a3a30 },
    d: 'Vòng tròn quanh hồ băng. Đi đường bờ thì chắc chân, cắt ngang hồ thì nhanh mà trơn.' },
  { n: 'Hỏa Diệm Sơn', res: 'hoa', weak: 'bang', lv: [30, 40], mobs: ['hoalinh', 'dungnham', 'hoanhayeu'], boss: 'hoakylan', flora: 'dead',
    pal: { sky: 0x4a4070, fog: 0x9a6468, ground: 0x6e5048, ground2: 0x7a4a36, rock: 0x4a3a3e, leaf: 0xff6a2a, trunk: 0x1a1210 },
    d: 'Đường xoắn ốc hai vòng lên miệng núi lửa. Dung nham cắt ngang đường, chỉ qua được bằng cầu.' },
  { n: 'U Minh Cổ Mộ', res: 'kiem', weak: 'loi', lv: [40, 50], mobs: ['oanhon', 'cuongthi', 'cotma'], boss: 'quyvuong', flora: 'grave',
    pal: { sky: 0x1e2c66, fog: 0x4a6a94, ground: 0x3f6460, ground2: 0x4c4a70, rock: 0x5a6284, leaf: 0x7affd0, trunk: 0x2a2626 },
    d: 'Lăng mộ của tông môn đã diệt vong: bốn bậc đất, ba cổng lớn, sông Vong Xuyên cắt ngang đường lên Minh Điện.' },
  { n: 'Thiên Không Đảo', res: 'loi', weak: 'phong', lv: [50, 60], mobs: ['phongdieu', 'loithu', 'khoiloi'], boss: 'loilong', flora: 'cloud',
    pal: { sky: 0x3f86e8, fog: 0xb9d6f8, ground: 0x8fc47a, ground2: 0xb5d88f, rock: 0xd8d2c0, leaf: 0xf2a6c8, trunk: 0x6a4a3a },
    d: 'Những hòn đảo trôi trên mây, nơi lôi long canh giữ cửa trời.' },
  { n: 'Thương Hải Long Cung', res: 'bang', weak: 'loi', lv: [60, 70], mobs: ['cuada', 'suadien', 'nguyen'], boss: 'haigiao', flora: 'sea',
    pal: { sky: 0x3f9fe6, fog: 0xbfe6f0, ground: 0xd8c898, ground2: 0x8fc47a, rock: 0x7f8a90, leaf: 0x5fc08a, trunk: 0x8a6a4a },
    d: 'Quần đảo giữa biển lớn. Triều rút thì bãi cát lộ ra thành đường tắt, triều đầy thì đi cầu gỗ cho nhanh.' },
  { n: 'Vạn Lý Hoàng Sa', res: 'hoa', weak: 'bang', lv: [70, 80], mobs: ['sahat', 'satich', 'dungbinh'], boss: 'satrung', flora: 'cloud',
    pal: { sky: 0x2f8fd8, fog: 0xf4d8a4, ground: 0xe0b068, ground2: 0xf0cc88, rock: 0xc8855a, leaf: 0x7aae4a, trunk: 0x8a5a3c },
    d: 'Biển cát chôn vùi thành Lâu Sa. Bão cát kéo tới từng đợt, dưới cồn có thứ đang bơi.' },
];

// ---------- Kỹ năng: ngũ hành, phản ứng tổ hợp, chiêu nối ----------
// Mỗi chiêu mang một hệ. Trúng đích để lại dấu hệ; chiêu hệ khác đánh vào dấu sẽ kích nổ phản ứng.
export const ELEM = {
  kiem: { n: 'Kiếm', ch: '剑', c: 0x9fe8ff, css: '#9fe8ff', mark: 'Kiếm ấn', md: 'Cộng dồn tối đa 3 tầng, đủ 3 tầng thì chiêu hệ khác kích nổ Vạn Kiếm Phá.' },
  loi: { n: 'Lôi', ch: '雷', c: 0xc69bff, css: '#c69bff', mark: 'Điện tích', md: 'Quái ra đòn chậm một nửa.' },
  bang: { n: 'Băng', ch: '冰', c: 0x8fe0ff, css: '#8fe0ff', mark: 'Băng hàn', md: 'Làm chậm 40%. Đủ 3 tầng thì đóng băng 1,5 giây.' },
  hoa: { n: 'Hỏa', ch: '火', c: 0xff8a3a, css: '#ff9a4a', mark: 'Thiêu đốt', md: 'Mất máu liên tục trong 4 giây.' },
  phong: { n: 'Phong', ch: '风', c: 0x9affc8, css: '#9affc8', mark: 'Hất tung', md: 'Bị hất lên không 0,8 giây, không thể ra đòn.' },
};
// kind: proj (phóng xa) | aoe (quanh thân/mục tiêu) | dash (lướt) | buff
// lv: tự lĩnh ngộ khi đạt cấp. book: phải gom đủ 10 tàn trang bí kíp.
// link: { after: 'combo3' | 'dodge' | 'react', to: id chiêu nối } — điều kiện xảy ra thì nút sáng 2,5 giây
// CÂN BẰNG: mọi con số nằm ở đây, hàm thi triển (skills.js, chieumoi.js) chỉ đọc lại.
//   mul: hệ số Công mỗi lần trúng · p: tham số riêng · up[3], up[5]: tham số đổi khi chiêu lên bậc đó (không tính trong luận kiếm)
//   p.duel: phần sát thương giữ lại trong luận kiếm (chiêu lướt gần như luôn trúng nên phải giảm)
//   Trong mô tả: {%x} là hệ số viết thành phần trăm, {x} là số thường; chữ tự đổi theo số.
export const SKILLS = [
  { id: 'kiemkhi', n: 'Kiếm Khí Trảm', el: 'kiem', kind: 'proj', lv: 1, cd: 5, mp: 20, mul: 3.0, rng: 11, link: { after: 'combo3', to: 'tamlien' },
    p: { size: 1, back: 0 }, up: { 3: { size: 1.4, d: 'Vầng kiếm khí to gấp {size} lần.' }, 5: { back: 0.25, d: 'Kiếm khí bay ngược về, chém lần nữa bằng {%back} sát thương.' } },
    d: 'Phóng vầng kiếm khí trăng khuyết bay xa, xuyên qua mọi kẻ địch ({%mul} Công).' },
  { id: 'tuloi', n: 'Tử Lôi Chưởng', el: 'loi', kind: 'proj', lv: 3, cd: 6, mp: 22, mul: 3.3, rng: 10, link: { after: 'react', to: 'loidinh' },
    p: { chain: 2, chainMul: 0.6, chainR: 6.5, echo: 0, echoR: 3 }, up: { 3: { chain: 3, d: 'Phóng điện sang {chain} kẻ.' }, 5: { echo: 0.12, d: 'Lôi cầu nổ thêm lần hai, {%echo} sát thương trong {echoR} trượng.' } },
    d: 'Đẩy ra một quả lôi cầu tự bám mục tiêu, nổ khi chạm địch rồi phóng điện sang {chain} kẻ gần nhất ({%mul} Công, điện lan bằng {%chainMul} sát thương).' },
  { id: 'vankiem', n: 'Vạn Kiếm Quy Tông', el: 'kiem', kind: 'aoe', lv: 5, cd: 12, mp: 35, mul: 1.1, rng: 12, aoe: 1, link: { after: 'react', to: 'cukiem' },
    p: { n: 10, r: 3.4, aim: 0 }, up: { 3: { n: 11, d: 'Gọi {n} thanh phi kiếm.' }, 5: { aim: 0.5, d: 'Một nửa số kiếm tự tìm kẻ địch mà rơi.' } },
    d: 'Gọi {n} thanh phi kiếm giáng xuống vùng quanh mục tiêu (mỗi kiếm {%mul} Công, mỗi kiếm cộng 1 Kiếm ấn).' },
  { id: 'hanbang', n: 'Hàn Băng Liên', el: 'bang', kind: 'aoe', lv: 8, cd: 8, mp: 25, mul: 4.0, rng: 4.5, aoe: 1, link: { after: 'dodge', to: 'bangphong' },
    p: { r: 4.5, st: 2, again: 0 }, up: { 3: { r: 5, d: 'Băng liên nở rộng {r} trượng.' }, 5: { again: 0.1, d: 'Sau nửa giây băng liên nở lần hai, {%again} sát thương.' } },
    d: 'Băng liên nở quanh thân, gai băng đâm lên trúng mọi kẻ địch trong {r} trượng ({%mul} Công, {st} tầng Băng hàn).' },
  { id: 'toanphong', n: 'Toàn Phong Trảm', el: 'phong', kind: 'aoe', lv: 15, cd: 9, mp: 28, mul: 0.66, rng: 3.5, aoe: 1, link: { after: 'combo3', to: 'phongthang' },
    p: { r: 3.5, dur: 1.2, every: 0.2, end: 0 }, up: { 3: { dur: 1.4, d: 'Xoáy lâu hơn: {dur} giây.' }, 5: { end: 0.6, d: 'Dứt chiêu bung một vòng gió lớn, {%end} sát thương một nhát, đẩy lùi kẻ địch.' } },
    d: 'Xoay kiếm thành lốc xoáy trong {dur} giây, cứ {every} giây chém một lần quanh thân (mỗi lần {%mul} Công), hất tung kẻ địch.' },
  { id: 'lietdiem', n: 'Liệt Diễm Phù', el: 'hoa', kind: 'proj', book: 1, cd: 7, mp: 25, mul: 2.7, rng: 12, aoe: 1, link: { after: 'combo3', to: 'hoahoan' },
    p: { r: 3, pool: 0, poolT: 1.5, twin: 0 }, up: { 3: { pool: 0.05, d: 'Để lại biển lửa {poolT} giây, mỗi 0,5 giây đốt {%pool} sát thương.' }, 5: { twin: 0.1, d: 'Ném kèm hai hỏa phù nhỏ, mỗi lá {%twin} sát thương.' } },
    d: 'Ném hỏa phù nổ tung tại mục tiêu, thiêu đốt mọi kẻ địch trong {r} trượng ({%mul} Công).' },
  { id: 'loidon', n: 'Lôi Độn', el: 'loi', kind: 'dash', book: 1, cd: 8, mp: 20, mul: 3.6, rng: 9, link: { after: 'dodge', to: 'loianh' },
    p: { trail: 0, back: 0, duel: 0.65 }, up: { 3: { trail: 0.2, d: 'Đường lướt nổ sét lần nữa, {%trail} sát thương.' }, 5: { back: 0.15, d: 'Lướt trúng địch thì hoàn lại {%back} hồi chiêu.' } },
    d: 'Hóa thành tia sét lướt 9 trượng về phía trước, miễn thương khi lướt, chém mọi kẻ địch trên đường ({%mul} Công, trong luận kiếm còn {%duel} sát thương).' },
  { id: 'suongtoa', n: 'Sương Tỏa Trận', el: 'bang', kind: 'aoe', book: 1, cd: 14, mp: 35, mul: 0.85, rng: 12, aoe: 1, link: { after: 'react', to: 'bangliet' },
    p: { r: 4, dur: 3, every: 0.5, end: 0 }, up: { 3: { dur: 3.5, d: 'Hàn trận giữ được {dur} giây.' }, 5: { end: 0.5, d: 'Tan trận thì vỡ tung, {%end} sát thương một nhịp và 2 tầng Băng hàn.' } },
    d: 'Bày hàn trận bán kính {r} trượng tại mục tiêu trong {dur} giây, mỗi {every} giây gây {%mul} Công và 1 tầng Băng hàn.' },
  { id: 'hoalong', n: 'Hỏa Long Châm', el: 'hoa', kind: 'proj', book: 1, cd: 6, mp: 22, mul: 1.15, rng: 11, link: { after: 'react', to: 'longviem' },
    p: { n: 3, gap: 0.24, boom: 0, boomR: 2 }, up: { 3: { n: 4, d: 'Bắn {n} mũi hỏa châm.' }, 5: { boom: 0.05, d: 'Trúng địch thì nổ lan {boomR} trượng, {%boom} sát thương.' } },
    d: 'Bắn {n} mũi hỏa châm xòe hình quạt, mỗi mũi {%mul} Công và thiêu đốt kẻ trúng.' },
  { id: 'phongdon', n: 'Phong Độn', el: 'phong', kind: 'dash', book: 1, cd: 7, mp: 18, mul: 3.1, rng: 8, link: { after: 'dodge', to: 'phonganh' },
    p: { eye: 0, eyeR: 3, eyeN: 3, qi: 0, duel: 0.6 }, up: { 3: { eye: 0.07, d: 'Cuối đường để lại mắt gió hút địch, {eyeN} nhịp, mỗi nhịp {%eye} sát thương.' }, 5: { qi: 8, d: 'Lướt trúng địch thì hồi ngay lượt né và tích {qi} Khí.' } },
    d: 'Cưỡi gió lướt 8 trượng, miễn thương khi lướt, hất tung mọi kẻ địch trên đường ({%mul} Công, trong luận kiếm còn {%duel} sát thương).' },
  // ----- năm chiêu cao cấp, mỗi hệ một chiêu -----
  { id: 'thienloi', n: 'Thiên Lôi Dẫn', el: 'loi', kind: 'aoe', lv: 25, cd: 10, mp: 30, mul: 0.9, rng: 12, aoe: 1,
    p: { n: 5, every: 0.35, r: 2.2, last: 1 }, up: { 3: { n: 6, d: 'Gọi {n} tia sét.' }, 5: { last: 1.4, d: 'Tia cuối mạnh gấp {last} lần.' } },
    d: 'Đặt lôi ấn lên mục tiêu, {n} tia sét lần lượt giáng theo nó, mỗi tia nổ {r} trượng ({%mul} Công).' },
  { id: 'xichviem', n: 'Xích Viêm Tức', el: 'hoa', kind: 'aoe', lv: 35, cd: 9, mp: 30, mul: 0.58, rng: 6, aoe: 1,
    p: { n: 6, every: 0.2, len: 7, arc: 0.9, burst: 0 }, up: { 3: { len: 8.5, d: 'Lửa phun xa {len} trượng.' }, 5: { burst: 2.5, d: 'Hơi cuối bùng nổ, gấp {burst} lần sát thương một nhịp.' } },
    d: 'Phun lửa hình quạt dài {len} trượng, đốt {n} nhịp (mỗi nhịp {%mul} Công). Vừa phun vừa di chuyển và xoay người được.' },
  { id: 'bangxuyen', n: 'Băng Xuyên Phá', el: 'bang', kind: 'proj', lv: 45, cd: 9, mp: 30, mul: 4.7, rng: 11, aoe: 1,
    p: { len: 12, w: 1.6, st: 2, side: 0 }, up: { 3: { st: 3, d: 'Trúng là đóng băng ngay ({st} tầng Băng hàn).' }, 5: { side: 0.1, d: 'Mọc thêm hai hàng băng chếch hai bên, {%side} sát thương.' } },
    d: 'Đập đất, một hàng băng nhọn mọc thẳng {len} trượng, đâm mọi kẻ địch trên đường ({%mul} Công, {st} tầng Băng hàn).' },
  { id: 'phongnhan', n: 'Phong Nhận Hồi Hoàn', el: 'phong', kind: 'proj', lv: 55, cd: 8, mp: 28, mul: 0.9, rng: 9, aoe: 1,
    p: { n: 3, gap: 0.35, len: 9, T: 1.1, heal: 0 }, up: { 3: { n: 4, d: 'Ném {n} lưỡi gió.' }, 5: { heal: 0.01, d: 'Mỗi lưỡi trúng địch lúc quay về hồi {%heal} sinh lực.' } },
    d: 'Ném {n} lưỡi gió bay xa {len} trượng rồi quay về tay, chém cả lượt đi lẫn lượt về (mỗi lượt {%mul} Công, hất tung).' },
  { id: 'ngukiem', n: 'Ngự Kiếm Thuật', el: 'kiem', kind: 'buff', lv: 65, cd: 13, mp: 38, mul: 1.9, rng: 12,
    p: { n: 6, every: 0.3, r: 13, last: 0, lastR: 3 }, up: { 3: { n: 7, d: 'Gọi {n} thanh phi kiếm.' }, 5: { last: 0.4, d: 'Thanh cuối nổ kiếm khí {lastR} trượng, thêm {%last} sát thương.' } },
    d: '{n} thanh phi kiếm xòe sau lưng, lần lượt tự bay tới kẻ địch gần nhất (mỗi kiếm {%mul} Công, cộng 1 Kiếm ấn). Vừa bay vừa đánh tiếp được.' },
];
export const SKILL_BY = Object.fromEntries(SKILLS.map(s => [s.id, s]));
// chiêu nối: không tốn hồi chiêu, không tốn linh lực
export const LINKS = {
  tamlien: { n: 'Tam Liên Kiếm Khí', el: 'kiem', mul: 1.7, d: 'Ba vầng kiếm khí tỏa hình quạt (mỗi vầng {%mul} Công).' },
  loidinh: { n: 'Lôi Đình Vạn Quân', el: 'loi', mul: 3.0, d: 'Sét giáng xuống tối đa 6 kẻ địch trong 10 trượng (mỗi tia {%mul} Công).' },
  bangphong: { n: 'Băng Phong Ấn', el: 'bang', mul: 3.5, d: 'Hàn khí bùng nổ 6 trượng, đóng băng tức thì mọi kẻ địch ({%mul} Công).' },
  longviem: { n: 'Long Viêm Bạo', el: 'hoa', mul: 2.8, d: 'Hỏa long xoáy bùng nổ tại mục tiêu, thiêu đốt mọi kẻ địch trong 4 trượng ({%mul} Công).' },
  phonganh: { n: 'Phong Ảnh Liên Trảm', el: 'phong', mul: 1.0, d: 'Hóa thành 5 bóng gió chém liên tiếp quanh mục tiêu (mỗi nhát {%mul} Công, hất tung).' },
  phongthang: { n: 'Phong Thăng Thiên', el: 'phong', mul: 3.2, d: 'Cuồng phong cuốn kẻ địch quanh 4,5 trượng lên trời 1,4 giây ({%mul} Công).' },
  cukiem: { n: 'Cự Kiếm Trấn Thế', el: 'kiem', mul: 3.2, p: { r: 3.6, st: 3 }, d: 'Một thanh cự kiếm cắm xuống mục tiêu, chấn {r} trượng ({%mul} Công, {st} Kiếm ấn).' },
  hoahoan: { n: 'Hỏa Hoàn Liệt Địa', el: 'hoa', mul: 2.4, p: { r: 6.5 }, d: 'Vòng lửa lan từ chân ra {r} trượng, thiêu đốt mọi kẻ nó quét qua ({%mul} Công).' },
  loianh: { n: 'Lôi Ảnh Truy Hồn', el: 'loi', mul: 1.4, p: { n: 5, r: 8, same: 3 }, d: 'Tia sét nảy {n} lần giữa các kẻ địch gần nhau (mỗi lần {%mul} Công, một kẻ trúng tối đa {same} lần).' },
  bangliet: { n: 'Thiên Băng Liệt', el: 'bang', mul: 3.2, p: { len: 5, st: 2 }, d: 'Bốn đường băng nứt tỏa chữ thập từ mục tiêu, dài {len} trượng ({%mul} Công, {st} tầng Băng hàn).' },
};
export const LINK_CD = { combo3: 5, dodge: 5, react: 5 }; // giây nghỉ của một chiêu nối sau khi thi triển
export const LINK_WHEN = { combo3: 'sau nhát chém thứ 3', dodge: 'ngay sau khi lướt né', react: 'khi vừa kích nổ một phản ứng' };
// chiêu hộ thân (ô riêng). T: thời gian giữ, heal: phần sinh lực hồi, mul: hệ số Công lúc bung ra
export const GUARDS = [
  { id: 'kimquang', n: 'Kim Quang Hộ Thể', lv: 12, cd: 18, mp: 30, mul: 1.5, c: '#ffd76a', p: { T: 5, heal: 0.2 },
    d: 'Kim quang bao phủ thân: giảm 50% sát thương nhận trong {T} giây, hồi {%heal} sinh lực, đánh bật kẻ địch xung quanh ({%mul} Công).' },
  { id: 'huyenbang', n: 'Huyền Băng Giáp', lv: 30, cd: 20, mp: 32, mul: 1.5, c: '#8fe0ff', el: 'bang', p: { T: 4, heal: 0.08, every: 1, tick: 0.2, r: 4.5 },
    d: 'Giáp băng giảm 50% sát thương nhận trong {T} giây, hồi {%heal} sinh lực. Mỗi giây tỏa hàn khí {r} trượng ({%tick} Công, 1 tầng Băng hàn), tan giáp thì vỡ tung ({%mul} Công).' },
  { id: 'phongthan', n: 'Phong Thần Bộ', lv: 50, cd: 18, mp: 28, mul: 1.2, c: '#9affc8', el: 'phong', p: { T: 5, heal: 0.1, spd: 1.35, dodge: 2 },
    d: 'Mượn sức gió {T} giây: chạy nhanh gấp {spd} lần, lượt né hồi nhanh gấp {dodge} lần, không bị làm chậm. Hồi {%heal} sinh lực và hất tung kẻ địch quanh thân ({%mul} Công). Không giảm sát thương nhận.' },
];
// tuyệt kỹ: cần đầy 100 Khí tổ hợp, theo hệ chiếm đa số trong bộ chiêu
export const ULTS = {
  kiem: { n: 'Vạn Kiếm Triều Tông', el: 'kiem', mul: 1.1, d: '30 thanh phi kiếm trút xuống 7 trượng quanh thân trong 1,6 giây (mỗi kiếm {%mul} Công).' },
  loi: { n: 'Cửu Thiên Lôi Phạt', el: 'loi', mul: 2.0, d: 'Ba đợt thiên lôi, mỗi đợt giáng xuống tối đa 6 kẻ địch trong 14 trượng (mỗi tia {%mul} Công).' },
  bang: { n: 'Thiên Sương Cửu Liên', el: 'bang', mul: 2.0, d: 'Chín đóa băng liên nở xoắn ốc quanh thân trong 1,2 giây, mỗi đóa {%mul} Công và 2 tầng Băng hàn.' },
  hoa: { n: 'Hỏa Long Phần Thiên', el: 'hoa', mul: 1.6, d: 'Hỏa long lao thẳng 16 trượng, nổ 8 lần dọc đường (mỗi lần {%mul} Công, thiêu đốt).' },
  phong: { n: 'Cuồng Phong Diệt Thế', el: 'phong', mul: 0.65, d: 'Cuồng phong 5 trượng theo người trong 3 giây, cuốn và chém mỗi 0,25 giây ({%mul} Công), hất tung kẻ địch.' },
};
// Phá Thế: phản ứng trên yêu vương / tinh anh tích thanh Phá Thế, đầy thì choáng và nhận thêm sát thương
export const BREAK = { boss: 20, elite: 34, link: 8, stunBoss: 3, stunElite: 3.5, dmg: 1.35 };
export const QI_MAX = 100;
// Khắc hệ theo vùng: quái kháng hệ res (-35%), yếu hệ weak (+40%)
// ---------- Trấn Yêu Tháp ----------
// Mỗi tầng: vài đợt yêu thú của một vùng, khắc hệ xoay vòng; cứ 5 tầng có một yêu vương.
export const TOWER_UNLOCK = 2; // mở khi đã mở vùng thứ 2 (hạ Hắc Hùng Vương)
export function towerFloor(f) {
  const zi = Math.min(ZONES.length - 1, Math.floor((f - 1) / 5)), Z = ZONES[zi];
  const E = ['loi', 'bang', 'hoa', 'phong', 'kiem'];
  const boss = f % 5 === 0;
  return {
    f, zi, lv: Math.min(70, 6 + f * 2), mobs: Z.mobs, boss: boss ? Z.boss : null,
    waves: boss ? 2 : 3, n: 4 + Math.min(4, (f - 1) % 5 + Math.floor(f / 10)),
    res: E[f % 5], weak: E[(f + 2) % 5], elite: Math.min(0.35, 0.08 + f * 0.01), time: boss ? 150 : 120,
  };
}
// ---------- Bí Cảnh: 5 ải liên tiếp, sau mỗi ải chọn 1 phúc duyên, ải cuối gặp cổ yêu ----------
export const DUN_FREE = 3; // số lượt nhận thưởng mỗi ngày
export const DUNGEONS = [
  { id: 'thuynguyet', n: 'Thủy Nguyệt Động', lv: 12, res: 'bang', weak: 'loi', mobs: ['tho', 'bangtinh', 'tuyetlang'], boss: 'nguyetquy', set: 'nguyet', arena: 'thuy', d: 'Hang băng dưới đáy hồ, nơi ánh trăng không bao giờ tắt. Rùa cổ ngủ trong đó đã nghìn năm.' },
  { id: 'phanvu', n: 'Phần Vũ Đài', lv: 28, res: 'hoa', weak: 'bang', mobs: ['hoalinh', 'hoanhayeu', 'dungnham'], boss: 'minhphuong', set: 'phuong', arena: 'minh', d: 'Đài tế của tộc phượng. Lông vũ rơi xuống vẫn còn cháy.' },
  { id: 'kimsudien', n: 'Kim Sư Điện', lv: 45, res: 'kiem', weak: 'phong', mobs: ['cuongthi', 'khoiloi', 'loithu'], boss: 'cokimsu', set: 'sutu', arena: 'kim', d: 'Điện vàng bỏ hoang giữa biển cát. Tượng sư tử trước cửa vẫn thở.' },
];
export const dungeonFloor = (i, plv) => { const D = DUNGEONS[i]; return { dun: i, f: i + 1, zi: Math.min(5, i * 2 + 1), lv: Math.max(D.lv, Math.min(LEVEL_CAP, plv)), mobs: D.mobs, boss: D.boss, waves: 5, n: 5, res: D.res, weak: D.weak, elite: 0.12, time: 300 }; };
// trang bị theo bộ: chỉ rơi trong Bí Cảnh, ô nào cũng có trừ kiếm
export const SETS = {
  nguyet: { n: 'Nguyệt Giáp', c: '#8fe0ff', b2: { hpP: 10, defP: 10 }, b4: { hpP: 12, ls: 3 } },
  phuong: { n: 'Phượng Vũ', c: '#ff9a5a', b2: { skill: 12 }, b4: { skill: 18, cdr: 10 } },
  sutu: { n: 'Sư Vương', c: '#ffd76a', b2: { atkP: 8 }, b4: { crit: 8, cdmg: 25 } },
};
// phúc duyên: chỉ có tác dụng trong lượt đi Bí Cảnh. st: cộng chỉ số; còn lại xử lý trong game.js
export const BLESS = [
  { id: 'cuong', n: 'Cuồng Kiếm', d: 'Công +18%', mul: { atk: 1.18 } },
  { id: 'tho', n: 'Trường Sinh', d: 'Sinh lực tối đa +25%, hồi ngay phần tăng thêm', mul: { hp: 1.25 } },
  { id: 'giap', n: 'Kim Cương Thể', d: 'Phòng +40%', mul: { def: 1.4 } },
  { id: 'nhan', n: 'Thiên Nhãn', d: 'Bạo kích +12%', add: { crit: 12 } },
  { id: 'sat', n: 'Sát Ý', d: 'ST bạo kích +35%', add: { cdmg: 35 } },
  { id: 'toc', n: 'Tật Phong', d: 'Tốc đánh +18%', add: { aspd: 18 } },
  { id: 'phap', n: 'Pháp Thông', d: 'ST kỹ năng +25%', add: { skill: 25 } },
  { id: 'luu', n: 'Lưu Chuyển', d: 'Giảm hồi chiêu 15%', add: { cdr: 15 } },
  { id: 'huyet', n: 'Huyết Tế', d: 'Hút máu +3%', add: { ls: 3 } },
  { id: 'loi', n: 'Lôi Phạt', d: 'Mỗi nhát trúng có thêm 18% gọi sét', fx: { thunder: 18 } },
  { id: 'khi', n: 'Kiếm Khí', d: 'Nhát đâm phóng ra kiếm khí', fx: { wave: 1 }, once: 1 },
  { id: 'xuan', n: 'Hồi Xuân', d: 'Hạ một yêu thú hồi 4% sinh lực', kill: 0.04 },
  { id: 'ho', n: 'Hộ Mệnh', d: 'Đầu mỗi ải có khiên giảm nửa sát thương trong 8 giây', shield: 8, once: 1 },
  { id: 'nguyen', n: 'Tụ Nguyên', d: 'Đầu mỗi ải tích sẵn 60 khí tuyệt kỹ', qi: 60, once: 1 },
];
export const AFFINITY = { res: 0.65, weak: 1.4 };
// Giáp nguyên tố của yêu vương: dựng khi còn 50% sinh lực, giảm 60% sát thương.
// Vỡ khi điểm giáp về 0: đòn hệ khắc -1, phản ứng -2; tự vỡ sau 12 giây.
export const SHIELD = { at: 0.5, pts: 6, weak: 1, react: 2, cut: 0.4, maxT: 12, stun: 3.5 };
// chiêu đặc trưng của yêu vương
export const BOSS_SIG = { gau: 'Gầm Chấn Sơn', huyetho: 'Huyết Ảnh Phân Thân', banggiaoboss: 'Băng Lộ Hàn Tuyến', hoakylan: 'Hỏa Lộ Liệt Địa', quyvuong: 'Triệu Hồn Âm Binh', loilong: 'Cửu Thiên Lôi Tuyến', haigiao: 'Thương Hải Triều', satrung: 'Thiên Sa Trùng Nha',
  nguyetquy: 'Toàn Giáp Băng Luân', minhphuong: 'Vũ Lạc Phần Thiên', cokimsu: 'Sư Hống Chấn Thiên' };
// phản ứng: thứ tự kiểm tra từ trên xuống
export const REACTIONS = {
  vankiempha: { n: 'Vạn Kiếm Phá', a: 'kiem', b: '*', c: '#bfefff', mul: 1.6, d: 'Kiếm ấn đủ 3 tầng + chiêu hệ khác: các kiếm ấn nổ tung, mỗi tầng {%mul} Công.' },
  vobang: { n: 'Vỡ Băng', a: 'bang', b: 'loi', c: '#b8f0ff', mul: 3.6, d: 'Băng + Lôi: {%mul} Công, chắc chắn bạo kích nếu địch đang bị đóng băng.' },
  bochoi: { n: 'Bốc Hơi', a: 'bang', b: 'hoa', c: '#ffffff', mul: 3.2, d: 'Băng + Hỏa: {%mul} Công và xóa mọi dấu trên địch.' },
  quatai: { n: 'Quá Tải', a: 'loi', b: 'hoa', c: '#ffb07a', mul: 2.4, p: { r: 4 }, d: 'Lôi + Hỏa: nổ lan {r} trượng, {%mul} Công, đẩy lùi.' },
  hoaloc: { n: 'Hỏa Lốc', a: 'hoa', b: 'phong', c: '#ffa040', mul: 0.55, p: { dur: 3, every: 0.3, r: 3.2, gap: 4, again: 1.2 }, d: 'Hỏa + Phong: lốc lửa tại chỗ {dur} giây, hút và thiêu kẻ địch xung quanh ({%mul} Công mỗi {every} giây). Gần lốc đang cháy thì gây ngay {%again} Công.' },
  loibao: { n: 'Lôi Bạo Không Trung', a: 'loi', b: 'phong', c: '#d8b8ff', mul: 1.3, p: { air: 2.4 }, d: 'Lôi + Phong: 3 tia sét giáng xuống địch (mỗi tia {%mul} Công, thành {%air} nếu địch đang bị hất tung).' },
};
export const BURN = { mul: 0.18, every: 0.5 }; // dấu Thiêu đốt
// tàn trang bí kíp rơi theo vùng
export const BOOK_DROPS = [['loidon', 'tuloi', 'kiemkhi'], ['lietdiem', 'hoalong', 'toanphong'], ['suongtoa', 'hoalong', 'lietdiem', 'vankiem', 'thienloi'], ['suongtoa', 'phongdon', 'hanbang', 'xichviem', 'thienloi'], ['loidon', 'suongtoa', 'hoalong', 'bangxuyen', 'xichviem'], ['phongdon', 'suongtoa', 'loidon', 'hoalong', 'vankiem', 'phongnhan', 'bangxuyen'], ['hanbang', 'suongtoa', 'loidon', 'phongdon', 'lietdiem', 'phongnhan', 'ngukiem'], ['hoalong', 'lietdiem', 'phongdon', 'toanphong', 'vankiem', 'xichviem', 'ngukiem']];
export const PAGES_LEARN = 10;
export const TIER_MUL = 0.05; // mỗi bậc chiêu cộng thêm chừng này sát thương
export const tierCost = t => 5 * t; // số trang để lên bậc t+1
export const TIER_MAX = 5;
// tham số của chiêu ở một bậc: p gốc, rồi đè bằng up[3], up[5]
const paramMemo = {};
export function skillParams(sk, tier = 1) {
  const k = tier >= 5 ? 5 : tier >= 3 ? 3 : 1, id = sk.id + k;
  return paramMemo[id] || (paramMemo[id] = { ...sk.p, ...(k >= 3 ? sk.up?.[3] : null), ...(k >= 5 ? sk.up?.[5] : null) });
}
// chữ mô tả lấy số từ chính bảng số ở trên
const soVN = v => String(Math.round(v * 100) / 100).replace('.', ',');
const fillText = (t, v) => t.replace(/\{(%?)(\w+)\}/g, (_, pc, k) => pc ? soVN(v[k] * 100) + '%' : soVN(v[k]));
for (const o of [...SKILLS, ...Object.values(LINKS), ...GUARDS, ...Object.values(ULTS), ...Object.values(REACTIONS)]) {
  o.d = fillText(o.d, { mul: o.mul, ...o.p });
  for (const t in o.up || {}) o.up[t].d = fillText(o.up[t].d, { mul: o.mul, ...o.p, ...o.up[3], ...o.up[t] });
}
// hệ của đòn chém thứ 3 theo thần binh
export const WPN_EL = { tudien: 'loi', cuutieu: 'loi', hansuong: 'bang', huyetam: 'hoa', thanhphong: 'phong', luuvan: 'phong' };

// ---------- Cư dân Tân Thủ Thôn ----------
// act: việc NPC làm khi bấm nút chính. prop: đồ mang theo (npc.js)
// ---------- Tọa thiền: ngồi vận khí tăng tầng Sinh Lực ----------
export const MED = {
  max: LEVEL_CAP, rate: 10,                 // chân nguyên mỗi giây khi ngồi yên
  need: t => Math.round(200 + 45 * Math.pow(t, 1.18)), // chân nguyên để lên từ tầng t: tầng đầu ~20 giây, tầng 60 ~10 phút
  hp: 1.5, hpGate: 4, defGate: 3,    // mỗi tầng +1,5% sinh lực; mỗi 10 tầng thêm +4% sinh lực, +3% phòng
  breath: 3.2, perfect: 0.24, good: 0.55, maxCombo: 5, gate: 3, // nhịp thở (giây), sai số cho phép, số nhịp để thông mạch
  altar: 1.5, heal: 0.08, offline: 0.35,
};
export const medHp = t => t * MED.hp + Math.floor(t / 10) * MED.hpGate;
export const medDef = t => Math.floor(t / 10) * MED.defGate;
// ---------- map 1: người giao việc & 12 nhiệm vụ ----------
// q.s: các bước. kill = hạ, drop = nhặt đồ rơi, use = bấm vào vật, wave = giữ chỗ qua nhiều đợt, escort = hộ tống, boss = yêu vương. pct = % tu vi của cấp hiện tại.
export const NPC1 = [
  { id: 'tuong', n: 'A Tường', job: 'Lính gác cổng', x: 4.2, z: -14.6, yaw: 3.0, prop: 'sword', q1: 1, look: { robe: 0x7a4a36, robe2: 0xc8a25a, hs: 3, wide: 0, stern: 1 }, say: ['Ta đứng gác từ sáng, chân tê cứng cả rồi.', 'Ra khỏi cổng thì nhớ ngó trước ngó sau nhé.'] },
  { id: 'tra', n: 'Trà Nương', job: 'Chủ đồi trà', x: 34.6, z: -20.2, yaw: -1.9, prop: 'hat', q1: 1, look: { robe: 0xbfe0a8, robe2: 0x4a8a4a, sex: 1, hs: 4, eye: 0x6ab87a }, say: ['Trà hái lúc còn sương là thơm nhất.', 'Uống một chén rồi hãy đi, đường còn dài.'] },
  { id: 'thu', n: 'Thụ Bà', job: 'Người giữ Cổ Thụ', x: -5.4, z: -69.8, yaw: 0.35, prop: 'elder', q1: 1, look: { robe: 0x8aa06a, robe2: 0x5a4632, hair: 0xdfe6d4, eye: 0x7ab86a, sex: 1, hs: 3 }, say: ['Cái cây này lớn tuổi hơn cả thôn, cả núi.', 'Suỵt. Nghe đi, lá đang kể chuyện đấy.'] },
  { id: 'dao', n: 'Huyền Thanh', job: 'Đạo sĩ canh miếu', x: 50.8, z: -128.6, yaw: -0.9, prop: 'gourd', q1: 1, look: { robe: 0xd8dce4, robe2: 0x4a5a7a, hs: 1, stern: 1 }, say: ['Miếu hoang nhưng thần linh vẫn còn đó.', 'Bần đạo canh ở đây đã mười hai mùa lá rụng.'] },
  { id: 'ngu', n: 'Ngư Ông', job: 'Người đánh cá', x: -4.6, z: -100.6, x0: -4.6, z0: -100.6, yaw: 2.8, prop: 'fish', q1: 1, look: { robe: 0x9a8a6a, robe2: 0x5a7a8a, hair: 0xe8e8e0, hs: 3 }, say: ['Cá trên thượng nguồn béo lắm, chỉ sợ sói thôi.', 'Nước chảy đá mòn, người đợi cá cắn câu.'] },
];
const _mieu = [52, -124];
export const Q1 = [
  { n: 'Dọn cổng thôn', by: 'tuong', to: 'tuong', lv: 1, pct: 50, s: [{ t: 'kill', k: 'tho', n: 6, x: 'Hạ Thỏ Yêu' }], d: 'Lũ Thỏ Yêu gặm nát cả hàng rào. Ngươi đuổi bớt sáu con giúp ta, ta không bỏ cổng đi được.', e: 'Yên ắng hẳn! Tay kiếm của ngươi khá lắm.', r: { silver: 200, potions: 3 } },
  { n: 'Lông thỏ may áo', by: 'tuong', to: 'tuong', lv: 2, pct: 42, s: [{ t: 'drop', k: 'tho', n: 5, it: 'lông thỏ', c: 0xf4e8d2, x: 'Nhặt lông thỏ' }], d: 'Mẹ ta muốn may cho ta cái áo ấm. Đem về năm nhúm lông thỏ nhé, hạ thỏ là có.', e: 'Mềm thật! Mẹ ta gửi ngươi chút quà. À, Trà Nương trên đồi trà đang tìm người giúp.', r: { silver: 300, iron: 8 } },
  { n: 'Cứu đồi trà', by: 'tra', to: 'tra', lv: 3, pct: 34, s: [{ t: 'kill', k: 'moclinh', n: 8, x: 'Hạ Mộc Linh' }], d: 'Mộc Linh nhổ trà của ta để đắp lên đầu cho đẹp! Hạ tám con cho chúng chừa.', e: 'Cảm ơn ngươi! Mấy luống trà non còn cứu được.', r: { silver: 400, iron: 10 } },
  { n: 'Canh trà ban đêm', by: 'tra', to: 'tra', lv: 4, pct: 34, s: [{ t: 'wave', at: [38.5, -21], w: [3, 3, 4], night: 1, x: 'Giữ chòi trà' }], d: 'Đêm nào chúng cũng kéo tới. Ngươi đứng cạnh chòi canh giúp ta một đêm được không?', e: 'Trời sáng rồi! Uống chén trà nóng đi, ngươi xứng đáng mà.', r: { silver: 500, stones: 60 } },
  { n: 'Thư gửi Cổ Thụ', by: 'tra', to: 'thu', lv: 5, pct: 20, s: [], d: 'Mang giúp ta lá thư này cho Thụ Bà ở dưới gốc Cổ Thụ. Bà ấy không thích ồn ào, đi nhẹ thôi.', e: 'Thư của Trà Nương à? Con bé vẫn nhớ tới bà già này.', r: { silver: 300, potions: 3 } },
  { n: 'Nhựa Mộc Linh', by: 'thu', to: 'thu', lv: 5, pct: 30, s: [{ t: 'drop', k: 'moclinh', n: 6, it: 'nhựa Mộc Linh', c: 0xffb84a, x: 'Lấy nhựa Mộc Linh' }], d: 'Cổ Thụ bị nứt vỏ. Phải có sáu cục nhựa Mộc Linh mới hàn lại được.', e: 'Tốt. Cây đang thở lại rồi, ngươi có nghe không?', r: { silver: 500, iron: 14 } },
  { n: 'Dấu chân trong Trúc Hải', by: 'thu', to: 'thu', lv: 6, pct: 32, s: [{ t: 'use', o: 'track', on: 'Dấu chân sói', act: 'Soi dấu chân', n: 4, p: [[-27, -58], [-41, -67], [-52, -80], [-53, -98]], m: [0, 0, 0, ['soi', 'soi', 'soi', 'soi']], elite: 1, x: 'Lần theo dấu chân', w: 'Sói đầu đàn đã ở đây!' }], d: 'Có con sói đầu đàn lảng vảng trong Trúc Hải. Lần theo dấu chân của nó, rồi hạ cả bầy.', e: 'Trúc Hải lại nghe được tiếng gió. Huyền Thanh ở Phế Miếu cũng đang cần người.', r: { silver: 700, weapon: 1 } },
  { n: 'Ba đỉnh hương', by: 'dao', to: 'dao', lv: 7, pct: 32, s: [{ t: 'use', o: 'dinh', on: 'Đỉnh hương', act: 'Thắp hương', n: 3, p: [[44.5, -121], [68, -122.5], [51.5, -142.5]], m: [2, 2, 2], x: 'Thắp ba đỉnh hương', w: 'Mùi hương dẫn yêu thú tới!' }], d: 'Ba đỉnh hương quanh miếu đã tắt, yêu khí mới tràn vào. Thắp lại giúp bần đạo, coi chừng thứ gì kéo tới.', e: 'Hương đã cháy. Thần linh ghi nhận công của đạo hữu.', r: { silver: 800, stones: 80 } },
  { n: 'Bầy sói quanh miếu', by: 'dao', to: 'dao', lv: 8, pct: 30, s: [{ t: 'kill', k: 'soi', n: 10, at: _mieu, x: 'Hạ Lang Yêu' }], d: 'Bầy sói đêm nào cũng hú quanh miếu. Hạ mười con, chúng sẽ dời đi nơi khác.', e: 'Đêm nay bần đạo được ngủ yên. Ngư Ông bên cầu lớn đang tìm người đi cùng đấy.', r: { silver: 900, iron: 20 } },
  { n: 'Đưa ngư ông qua cầu', by: 'ngu', to: 'ngu', lv: 9, pct: 26, s: [{ t: 'escort', to: [-25.5, -165], m: [4, 4], n: 1, x: 'Hộ tống Ngư Ông tới Bến Thác' }], d: 'Ta muốn về Bến Thác thả câu mà đường lắm yêu thú quá. Ngươi đi cùng ta một đoạn nhé?', e: 'Tới nơi rồi! Tay chân ta còn nguyên, đội ơn ngươi.', r: { silver: 1000, beast: 1 } },
  { n: 'Mật ong dụ gấu', by: 'ngu', to: 'ngu', lv: 9, pct: 26, s: [{ t: 'use', o: 'ong', on: 'Tổ ong', act: 'Lấy mật', n: 3, p: [[-18, -158], [-9, -148], [-12, -169]], m: [3, 3, 4], x: 'Lấy mật ba tổ ong', w: 'Có kẻ cũng thèm mật!' }], d: 'Muốn dụ Hắc Hùng Vương ra khỏi hang thì phải có mật. Quanh đây có ba tổ ong rừng.', e: 'Thơm quá! Con gấu đó không cưỡng lại được đâu.', r: { silver: 1100, iron: 25 } },
  { n: 'Hắc Hùng Vương', by: 'ngu', to: 'ngu', lv: 10, pct: 30, s: [{ t: 'boss', n: 1, x: 'Hạ Hắc Hùng Vương ở hang' }], d: 'Đem mật tới trước Hắc Hùng Động, nó sẽ tự mò ra. Đánh xong con này, cả cốc được yên.', e: 'Ngươi hạ được nó thật sao! Thanh Vân Cốc nợ ngươi một ân tình.', r: { silver: 2000, stones: 200, weapon: 3 } },
];
export const NPCS = [
  { id: 'truong', n: 'Lão Mộc', job: 'Trưởng thôn', x: -3.1, z: -8.6, yaw: 0.6, prop: 'elder', quest: 1, look: { robe: 0xe8e2d2, robe2: 0x5a7a52, hair: 0xe6e6e0, eye: 0x7a6a50, hs: 3 },
    say: ['Thôn này nhỏ, nhưng kiếm tu nào cũng khởi đầu từ một nơi như thế.', 'Yêu khí ngoài cổng ngày một nặng. Ta trông cả vào ngươi.'] },
  { id: 'phuong', n: 'Tiểu Phúc', job: 'Thương nhân', x: 4.9, z: -6.9, yaw: -1.2, prop: 'hat', look: { robe: 0xd8a24a, robe2: 0x8a3a2a, hs: 2, stern: 2 }, btn: 'Mở Thương hội', act: ['char', 'shop'],
    say: ['Hàng mới về, đạo hữu xem thử đi!', 'Bạc để trong túi thì có sinh ra bạc đâu.'] },
  { id: 'ren', n: 'Thiết Ngưu', job: 'Thợ rèn', x: 6.6, z: -1.6, yaw: -1.6, prop: 'smith', look: { robe: 0x8a7a68, robe2: 0x4a3022, hair: 0x2a1c14, skin: 0xe8b48c, hs: 3, wide: 0, stern: 1 }, btn: 'Trang bị & cường hóa', act: ['char', 'eq'],
    say: ['Kiếm không mài thì cùn. Đưa đây ta xem.', 'Đồ thừa cứ phân giải lấy Tinh thiết, đừng tiếc.'] },
  { id: 'nguthu', n: 'Vân Nhi', job: 'Ngự thú sư', x: -5.6, z: -3.6, yaw: 1.5, prop: 'pet', look: { robe: 0xf6d8e0, robe2: 0xc86a8a, hair: 0x3a2420, eye: 0xd87a9a, mark: 0xe0607a, sex: 1, hs: 4, stern: 2 }, btn: 'Xem linh thú', act: ['beast'], btn2: 'Triệu hồi', act2: ['gacha', 'beast'],
    say: ['Linh thú cũng biết chọn chủ đấy nhé.', 'Có bốn mươi sáu loài tất cả, ta vẫn chưa gặp đủ.'] },
  { id: 'duoc', n: 'Bạch Chỉ', job: 'Dược sư', x: -3.6, z: 4.6, yaw: 1.4, prop: 'gourd', look: { robe: 0xdcecd8, robe2: 0x4a8a5a, eye: 0x6ab87a, sex: 1, hs: 0 }, btn: 'Xin chữa thương', act: 'heal',
    say: ['Bị thương thì ghé ta, không lấy tiền đâu.', 'Đan dược chỉ cứu người biết né đòn.'] },
  { id: 'kiemsu', n: 'Hàn Tử', job: 'Kiếm sư', x: 4.5, z: 6.8, yaw: -1.6, prop: 'sword', look: { robe: 0x3a4a6a, robe2: 0xc8d4e8, eye: 0x6a9ae0, long: 0, wide: 0, stern: 1 }, btn: 'Luận kiếm', act: ['duel'], btn2: 'Học tâm pháp', act2: ['skill', 'kit'],
    say: ['Ba nhát: trái, phải, rồi đâm. Nhát thứ ba mới là nhát giết người.', 'Hai hệ khác nhau chạm vào nhau ắt sinh phản ứng. Hãy thử.'] },
  { id: 'hocsinh', n: 'Bạn Học', job: 'Học sinh', x: 3.5, z: 2.7, yaw: -2.3, prop: 'student', look: { kit: 'student' }, btn: 'Điểm danh & nhiệm vụ ngày', act: ['quest'],
    say: ['Điểm danh chưa đó? Ngày nào cũng có quà, bỏ là tiếc lắm!', 'Đang ngồi trong lớp mà mở mắt ra đã thấy cổng làng này rồi.', 'Bài tập thì chưa làm, chứ nhiệm vụ ngày thì xong hết rồi nha!'] },
];

// ---------- Chính tuyến ----------
// g: [loại, đích, khu]. kills: hạ yêu thú trong khu (đếm từ lúc nhận); cnt khác: đếm từ lúc nhận;
// lv / boss / tower / slots / team: tính trên tiến trình đang có. go: bảng mở khi bấm vào dòng nhiệm vụ
export const STORY = [
  { n: 'Kiếm khách mới đến', t: 'Nói chuyện với Trưởng thôn Lão Mộc', g: ['talk', 1], d: 'Lại gần ông lão có dấu chấm than cạnh cổng làng rồi bấm nút Nói chuyện.', r: { stones: 100, potions: 3 } },
  { n: 'Dọn đường vào thôn', t: 'Hạ 10 yêu thú tại Thanh Vân Cốc', g: ['kills', 10, 0], d: 'Yêu thú đã mò tới sát cổng thôn. Ngươi ra ngoài dọn bớt giúp ta.', r: { silver: 300, iron: 10 } },
  { n: 'Bạn đường', t: 'Cho 1 linh thú xuất chiến', g: ['team', 1], go: ['beast'], d: 'Đi một mình dễ gặp nạn. Tới chỗ Vân Nhi nhận linh thú nàng tặng rồi cho nó xuất chiến.', r: { beast: 5 } },
  { n: 'Mài kiếm', t: 'Cường hóa trang bị 3 lần', g: ['enh', 3], go: ['char', 'eq'], d: 'Thiết Ngưu rèn đồ khá nhất vùng này. Nhờ hắn cường hóa trang bị của ngươi.', r: { iron: 25, silver: 500 } },
  { n: 'Hai hệ hội tụ', t: 'Gắn 2 chiêu vào bộ chiêu', g: ['slots', 2], go: ['skill', 'kit'], d: 'Một chiêu thì khó thành trận. Cứ lên cấp và nhặt tàn trang, sẽ lĩnh ngộ thêm chiêu mới.', r: { stones: 150 } },
  { n: 'Hắc Hùng Vương', t: 'Hạ yêu vương Thanh Vân Cốc', g: ['boss', 1, 0], d: 'Hạ đủ yêu thú, sát khí sẽ dẫn dụ Hắc Hùng Vương. Trừ được nó, đường sang phía tây sẽ mở.', r: { stones: 300, weapon: 5 } },
  { n: 'Lá đỏ như máu', t: 'Hạ 40 yêu thú tại Huyết Phong Lâm', g: ['kills', 40, 1], go: ['map'], d: 'Rừng phong ấy đỏ không phải vì mùa thu. Yêu thú ở đó kháng Lôi, sợ Hỏa.', r: { silver: 2000, iron: 30 } },
  { n: 'Ngũ hành tương kích', t: 'Kích nổ 15 phản ứng', g: ['react', 15], go: ['skill', 'codex'], d: 'Đánh hai hệ khác nhau lên cùng một mục tiêu. Hàn Tử có thể chỉ thêm cho ngươi.', r: { stones: 200 } },
  { n: 'Trấn Yêu Tháp', t: 'Vượt tầng 3 Trấn Yêu Tháp', g: ['tower', 3], go: ['map'], d: 'Tòa tháp cổ kia vẫn giam giữ yêu ma. Hãy lấy nó thử kiếm.', r: { stones: 200, iron: 30 } },
  { n: 'Huyết Hồ Mẫu', t: 'Hạ yêu vương Huyết Phong Lâm', g: ['boss', 1, 1], go: ['map'], d: 'Coi chừng ảo ảnh của ả. Chém trúng là nó nổ.', r: { stones: 300, beast: 5 } },
  { n: 'Gió bấc', t: 'Hạ 60 yêu thú tại Hàn Băng Nguyên', g: ['kills', 60, 2], go: ['map'], d: 'Mặc ấm vào. Yêu thú xứ lạnh kháng Băng, sợ Hỏa.', r: { silver: 5000, iron: 50 } },
  { n: 'Tuyệt Ảnh', t: 'Lướt né hoàn hảo 10 lần', g: ['perfect', 10], d: 'Lướt đúng khoảnh khắc đòn đánh tới, thời gian sẽ chậm lại. Đó là Tuyệt Ảnh.', r: { stones: 250 } },
  { n: 'Băng Giao Vương', t: 'Hạ yêu vương Hàn Băng Nguyên', g: ['boss', 1, 2], go: ['map'], d: 'Con giao long đó đã ngủ dưới băng ba trăm năm. Giờ nó tỉnh rồi.', r: { stones: 350, weapon: 5 } },
  { n: 'Đất cháy', t: 'Hạ 80 yêu thú tại Hỏa Diệm Sơn', g: ['kills', 80, 3], go: ['map'], d: 'Đi trên đất nóng, đừng đứng yên một chỗ. Dùng Băng mà khắc.', r: { silver: 10000, iron: 80 } },
  { n: 'Luyện tháp', t: 'Vượt tầng 12 Trấn Yêu Tháp', g: ['tower', 12], go: ['map'], d: 'Càng lên cao, yêu ma càng cổ. Mỗi tầng một điểm yếu, hãy đổi bộ chiêu.', r: { stones: 350 } },
  { n: 'Hỏa Kỳ Lân', t: 'Hạ yêu vương Hỏa Diệm Sơn', g: ['boss', 1, 3], go: ['map'], d: 'Đừng đứng lên vệt lửa nó để lại.', r: { stones: 400, beast: 10 } },
  { n: 'Tiếng gọi trong mộ', t: 'Hạ 100 yêu thú tại U Minh Cổ Mộ', g: ['kills', 100, 4], go: ['map'], d: 'Người chết ở đó không chịu nằm yên. Kiếm thường khó trị được chúng, hãy dùng Lôi.', r: { silver: 20000, iron: 120 } },
  { n: 'U Minh Quỷ Vương', t: 'Hạ yêu vương U Minh Cổ Mộ', g: ['boss', 1, 4], go: ['map'], d: 'Kẻ đã khiến yêu khí tràn ra khắp nơi chính là hắn.', r: { stones: 450, weapon: 10 } },
  { n: 'Trên chín tầng mây', t: 'Đạt cấp 55', g: ['lv', 55], d: 'Thiên Không Đảo không đón kẻ yếu. Hãy tu luyện thêm.', r: { stones: 300, silver: 30000 } },
  { n: 'Cửu Thiên Lôi Long', t: 'Hạ yêu vương Thiên Không Đảo', g: ['boss', 1, 5], go: ['map'], d: 'Mọi chuyện bắt đầu từ con rồng ấy. Đi đi, rồi về uống trà với ta.', r: { stones: 1000, beast: 10, weapon: 10 } },
  { n: 'Biển rút trong đêm', t: 'Hạ 120 yêu thú tại Thương Hải Long Cung', g: ['kills', 120, 6], go: ['map'], d: 'Trà còn chưa nguội thì có tin từ biển: nước cứ rút rồi ập về, không theo giờ nào cả. Yêu thú ở đó kháng Băng, sợ Lôi.', r: { silver: 40000, iron: 150 } },
  { n: 'Hải Giao Vương', t: 'Hạ yêu vương Thương Hải Long Cung', g: ['boss', 1, 6], go: ['map'], d: 'Kẻ nào nhấc được cả biển lên thì chắc đang tìm thứ gì quý lắm. Nước dâng thì nhặt Long Châu trước đã.', r: { stones: 1000, beast: 10, weapon: 10 } },
  { n: 'Giếng cạn giữa sa mạc', t: 'Hạ 120 yêu thú tại Vạn Lý Hoàng Sa', g: ['kills', 120, 7], go: ['map'], d: 'Khách buôn nói cả bảy cái giếng đều cạn trong một tháng. Nước không tự đi đâu được, chắc có kẻ uống. Yêu thú ở đó kháng Hỏa, sợ Băng. Thấy cát nổi lên thì tìm chỗ nấp.', r: { silver: 50000, iron: 180 } },
  { n: 'Thôn Thiên Sa Trùng', t: 'Hạ yêu vương Vạn Lý Hoàng Sa', g: ['boss', 1, 7], go: ['map'], d: 'Nó nuốt cả Nhật Châu mà vẫn đói. Nó khoác giáp cát thì đừng chém vội, dụ nó trồi lên cạnh bình dầu.', r: { stones: 1000, beast: 10, weapon: 10 } },
];

// ---------- Thành tựu & nhiệm vụ ngày ----------
export const ACH = [
  { k: 'kills', n: 'Trảm yêu', t: [50, 200, 600, 1500, 4000, 10000, 25000], r: [80, 120, 160, 220, 300, 400, 600] },
  { k: 'lv', n: 'Tu vi đạt cấp', t: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80], r: [60, 150, 100, 200, 120, 250, 150, 300, 180, 350, 200, 500, 250, 600, 300, 700] },
  { k: 'boss', n: 'Hạ yêu vương', t: [1, 3, 6, 10, 20, 40], r: [200, 200, 250, 300, 400, 600] },
  { k: 'medt', n: 'Tọa thiền đạt tầng Sinh Lực', t: [1, 5, 10, 20, 30, 40, 50, 60, 70, 80], r: [60, 80, 150, 200, 250, 300, 400, 600, 700, 800] },
  { k: 'dun', n: 'Thông quan Bí Cảnh', t: [1, 5, 15, 40, 100], r: [150, 150, 200, 300, 500] },
  { k: 'elite', n: 'Hạ tinh anh', t: [5, 20, 60, 150, 400], r: [80, 120, 160, 220, 300] },
  { k: 'pulls', n: 'Triệu hồi', t: [10, 30, 80, 150, 300], r: [100, 150, 200, 300, 400] },
  { k: 'enh', n: 'Cường hóa thành công', t: [5, 20, 60, 150, 400], r: [60, 100, 150, 200, 300] },
  { k: 'duelw', n: 'Thắng luận kiếm', t: [1, 5, 15, 40, 100], r: [100, 150, 200, 300, 500] },
];
export const DAILY = [
  { k: 'kills', n: 'Trảm 150 yêu thú', t: 150, r: 100 },
  { k: 'skills', n: 'Thi triển 30 kỹ năng', t: 30, r: 60 },
  { k: 'enh', n: 'Cường hóa 3 lần', t: 3, r: 60 },
  { k: 'duels', n: 'Luận kiếm 2 trận', t: 2, r: 80 },
  { k: 'pulls', n: 'Triệu hồi 1 lần', t: 1, r: 50 },
  { k: 'med', n: 'Tọa thiền 2 phút', t: 120, r: 60 },
];

// ---------- Luận kiếm (PvP) ----------
export const RANKS = [
  { n: 'Phàm Kiếm', min: 0, c: '#b9bfb6' },
  { n: 'Linh Kiếm', min: 1100, c: '#6fcf7b' },
  { n: 'Huyền Kiếm', min: 1250, c: '#5aa9f0' },
  { n: 'Địa Kiếm', min: 1400, c: '#b57ff0' },
  { n: 'Thiên Kiếm', min: 1600, c: '#f0a23c' },
  { n: 'Kiếm Tiên', min: 1850, c: '#f2545b' },
];
export const rankOf = r => { let k = RANKS[0]; for (const x of RANKS) if (r >= x.min) k = x; return k; };

export const DAO_NAMES = ['Lăng Vân Tử', 'Thanh Dương Chân Nhân', 'Mộ Dung Tuyết', 'Bạch Lạc Y', 'Hàn Lập Phong', 'Tô Mộc Dao', 'Diệp Phàm Trần', 'Lâm Thanh Hà',
  'Vân Trung Hạc', 'Cố Trường Ca', 'Lý Huyền Cơ', 'Tần Vũ Yên', 'Mạc Vấn Thiên', 'Thẩm Băng Tâm', 'Hoa Vô Khuyết', 'Đường Tam Thiếu'];

// ---------- Gacha ----------
export const GACHA = {
  star: 0.3, // mỗi dấu sưu tập trong bộ sưu tập: +% Công và Sinh lực
  beast: { cost: 160, hi: 5, top: 7, pitySSR: 50, pityUR: 160 }, // hi: từ S, top: từ SSR; tỉ lệ từng độ hiếm ở CRAR,
  weapon: { cost: 120, rates: [0.60, 0.30, 0.085, 0.015], pityHi: 30, pityTop: 120 }, // Huyền, Địa, Thiên, Tiên
};
