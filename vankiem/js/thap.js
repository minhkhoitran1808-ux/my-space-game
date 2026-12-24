// Vân Kiếm Lục — Trấn Yêu Tháp: luật tầng, cửa, sao, thưởng và cân bằng (không vẽ, không đụng giao diện)
// Cảnh: thapcanh.js · mục tiêu và dị biến: thapchieu.js · bảng và khung HUD: thapui.js
import { ZONES, BLESS, BOOK_DROPS, SKILL_BY, DAN, GRADES, PILLS, ELEM } from './data.js';
import { S, emit, on, ri, pick, dayKey, calcStats, gainExp, addPages, rollDrop, rollSet, addItem, addPiece, rollPiece, saveLocal, track, addPetMat } from './state.js';
import { NGUON } from './bacpet.js';
import { OBJ, MUT } from './thapchieu.js';

export const THAP = {
  per: 10, save: 5,                  // mỗi khu 10 tầng, cứ 5 tầng có một trụ dịch chuyển
  heal: 0.3, doorT: 4,               // hồi máu khi qua cửa; Auto tự chọn cửa sau ngần này giây
  // nhân máu, công yêu thú thường (hp, atk) và yêu vương (bhp, batk) tại tầng 1, 10, 20, 30, 40, 50, 60, 70, 80; giữa hai mốc thì nội suy
  hp: [2, 4, 6.5, 10, 11, 12.5, 12.5, 12.5, 13], atk: [1.2, 2, 4.2, 6, 7, 8.5, 9, 9, 9.5],
  bhp: [6, 12, 11.5, 18, 19, 21, 20, 18, 18], batk: [1.4, 1.9, 4.8, 8, 9.5, 12.5, 13.5, 13.5, 14],
  bless: 5,                          // mang tối đa ngần này phúc duyên, thêm nữa thì cái cũ nhất tan đi
  endHp: 0.1, endAtk: 0.06,          // Vô Tận: mỗi tầng vượt đỉnh thêm ngần này
  risk: 2,                           // cửa hiểm nhân số Tháp Ấn
  // tầng thứ mấy trong khu thì chơi kiểu gì
  kinds: ['diet', 'giu', 'diet', 'tinhanh', 'boss', 'ho', 'diet', 'san', 'tinhanh', 'boss'],
  time: { diet: 150, giu: 120, tinhanh: 180, ho: 120, san: 75, boss: 240 },
  par: { diet: 70, giu: 75, tinhanh: 75, ho: 75, san: 50, boss: 110 },  // xong trong ngần này giây thì được sao thứ hai
  hpStar: 0.4,                       // máu chưa từng xuống dưới mức này thì được sao thứ ba
};
export const KIND_NAMES = { diet: 'Trảm yêu', giu: 'Giữ trận nhãn', tinhanh: 'Đấu tinh anh', ho: 'Hộ linh thạch', san: 'Vượt lôi trận', boss: 'Yêu vương' };
export const topFloor = () => ZONES.length * THAP.per; // tầng đỉnh; cao hơn nữa là Vô Tận
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
export function weekKey(t = new Date()) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate()); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayKey(d); } // thứ Hai đầu tuần
const weekN = () => Math.round(Date.parse(weekKey()) / 6048e5);

// trị số tại tầng f trong bảng mốc
const at = (a, f) => { const x = Math.min(a.length - 1, Math.max(0, f < 10 ? (f - 1) / 9 : f / 10)), i = Math.floor(x), b = a[Math.min(i + 1, a.length - 1)]; return a[i] + (b - a[i]) * (x - i); };
// ---------- một tầng ----------
/** door: cửa đã chọn để vào tầng này, có thể mang thêm dị biến */
export function floorOf(f, door = null) {
  const top = topFloor(), over = Math.max(0, f - top), h = hash(f * 131 + (over ? weekN() : 0)), k = (f - 1) % THAP.per;
  const zi = over ? h % ZONES.length : Math.floor((f - 1) / THAP.per), Z = ZONES[zi], kind = OBJ[THAP.kinds[k]] ? THAP.kinds[k] : 'diet';
  const boss = kind === 'boss', big = boss && k === THAP.per - 1, E = ['loi', 'bang', 'hoa', 'phong', 'kiem'], lv = over ? top + 2 : f + 1;
  const ids = Object.keys(MUT).filter(m => !(kind === 'san' && MUT[m].yeu)), muts = []; let n = over ? Math.min(3, 1 + Math.floor(over / 10)) : zi > 0 && k > 4 && !boss ? 1 : 0;
  for (let i = 0; n > 0 && i < ids.length; i++) { const m = ids[(h + i * 7) % ids.length]; if (!muts.includes(m)) { muts.push(m); n--; } }
  if (door?.mut && !muts.includes(door.mut)) muts.push(door.mut);
  const e = 1 + over * THAP.endHp, a = 1 + over * THAP.endAtk;
  return {
    thap: 1, f, zi, k: k + 1, over, lv, kind, muts, risk: !!door?.mut, mobs: Z.mobs, boss: boss ? Z.boss : null, big,
    waves: kind === 'diet' ? 3 : kind === 'boss' ? (big ? 1 : 2) : 1, n: 4 + Math.min(3, Math.floor(k / 3)), elite: 0.08 + zi * 0.02,
    hp: at(THAP.hp, over ? top : f) * e, atk: at(THAP.atk, over ? top : f) * a,
    bhp: at(THAP.bhp, over ? top : f) * e * (big ? 1.4 : 1), batk: at(THAP.batk, over ? top : f) * a,
    res: E[f % 5], weak: E[(f + 2) % 5], time: THAP.time[kind], par: THAP.par[kind],
  };
}
// ---------- tiến trình ----------
/** S.thap: st = sao theo tầng (bit 1, 2, 4), an = Tháp Ấn, wk/wb = tuần và tầng Vô Tận cao nhất tuần, wc = mốc tuần đã nhận, mc = mốc sao đã nhận, day = ngày đã nhận cống phẩm, buy = lượt đổi trong tuần */
export function thapState() {
  const t = S.thap ||= {}, w = weekKey(); t.st ||= {}; t.an ||= 0; t.mc ||= 0; t.day ||= ''; t.buy ||= {};
  if (t.wk !== w) { t.wk = w; t.wb = 0; t.wc = 0; t.buy = {}; }
  return t;
}
export const starsOf = f => { const b = thapState().st[f] || 0; return (b & 1) + (b >> 1 & 1) + (b >> 2 & 1); };
export const allStars = () => Object.keys(thapState().st).reduce((a, f) => a + starsOf(+f), 0);
export const bestFloor = () => S.tower?.best || 0;
export const starts = () => { const o = []; for (let f = 1; f <= Math.min(bestFloor(), topFloor()) + 1; f += THAP.save) o.push(f); return o; }; // các trụ dịch chuyển đã mở

// ---------- một chuyến leo ----------
export const newRun = f => ({ from: f, bless: [], hp: 1, an: 0, floors: 0, door: null });
/** gọi khi vừa dựng đài và người chơi: áp phúc duyên của chuyến, giữ máu từ tầng trước */
export function thapEnter(g) {
  const T = g.tower, p = g.player, R = T.run; T.low = 1; T.used = 0; T.dur = 0; T.bless = R.bless;
  for (const b of R.bless) g.applyBless(p, b);
  p.hp = p.ghp = Math.max(1, p.mhp * R.hp); T.obj = OBJ[T.F.kind]; T.data = {};
  T.obj.start?.(g, T); for (const m of T.F.muts) MUT[m].start?.(g, T);
}
/** mỗi khung hình khi tầng đang diễn ra. Trả true (thắng), false (thua) hoặc undefined (đang chơi) */
export function thapTick(g, dt) {
  const T = g.tower, p = g.player; T.dur += dt; T.low = Math.min(T.low, p.hp / p.mhp);
  for (const m of T.F.muts) MUT[m].update?.(g, T, dt);
  return T.obj.update?.(g, T, dt);
}
/** gọi khi một yêu thú của tầng vừa ra đời */
export function thapMob(g, u) { const F = g.tower.F; g.toughen(u, u.boss ? F.bhp : F.hp, u.boss ? F.batk : F.atk); for (const m of F.muts) MUT[m].mob?.(g, u); }
/** Auto: hướng đi do mục tiêu yêu cầu. undefined thì đánh như thường */
export const thapAuto = (g, u, dt) => g.tower.over ? undefined : g.tower.obj?.auto?.(g, g.tower, u, dt);
export function thapClean(g) { const T = g.tower; if (!T?.obj || T.clean) return; T.clean = 1; T.obj.end?.(g, T); for (const m of T.F.muts) MUT[m].end?.(g, T); }

/** ba cửa: hai cửa lành (chỉ phúc duyên), một cửa hiểm (phúc duyên, thêm dị biến, nhân Tháp Ấn) */
export function rollDoors(R, f) {
  const pool = BLESS.filter(b => !(b.once && R.bless.includes(b))), out = [], F = floorOf(f), free = Object.keys(MUT).filter(m => !F.muts.includes(m) && !(F.kind === 'san' && MUT[m].yeu));
  for (let i = 0; i < 3; i++) out.push({ bless: pool.splice(ri(0, pool.length - 1), 1)[0], mut: i === 2 && free.length ? pick(free) : null });
  return out;
}
/** phần thưởng khi thông tầng; trả danh sách { txt, c } hoặc { it } để hiện */
export function thapReward(g) {
  const T = g.tower, F = T.F, t = thapState(), loot = [], add = (txt, c) => loot.push({ txt, c }), first = F.f > bestFloor(), old = t.st[F.f] || 0;
  const bits = 1 | (T.dur <= F.par ? 2 : 0) | (T.low >= THAP.hpStar && !T.used ? 4 : 0), fresh = [1, 2, 4].filter(b => bits & b && !(old & b)).length;
  if (!F.over) t.st[F.f] = old | bits;
  const exp = Math.round((8 + 3 * F.lv) * (F.boss ? 24 : 12)), sv = Math.round((3 + 1.5 * F.lv) * 12); gainExp(exp); S.silver += sv; add(`${exp} tu vi`, '#bfe6a0'); add(`${sv} Bạc`, '#e8e8e8');
  let an = fresh * (F.boss ? 4 : 2) + (F.over ? 3 : 0); if (F.risk) an *= THAP.risk; if (an) { t.an += an; T.run.an += an; add(`${an} Tháp Ấn`, '#e6c3ff'); }
  if (first) {
    loot.push(...addPetMat(NGUON.thap(F.f, F.boss)));
    S.tower.best = F.f; const ls = F.over ? 0 : 20 + F.f * 4 * (F.boss ? 2.5 : 1), ir = 5 + Math.min(60, F.f); if (ls) { S.stones += ls; add(`${ls} Linh thạch`, '#9fe8ff'); } S.iron += ir; add(`${ir} Tinh thiết`, '#c9d4dc');
    const id = pick(BOOK_DROPS[F.zi] || BOOK_DROPS[0]), n = F.boss ? ri(4, 6) : ri(1, 2); addPages(id, n); add(`Tàn trang ${SKILL_BY[id].n} ×${n}`, '#e6c068');
    if (F.boss) { const it = rollDrop(Math.min(F.lv, S.lv + 2), 'boss'), r = addItem(it); loot.push({ it, salv: r.salvaged, stash: r.stash }); }
  }
  if (F.over) t.wb = Math.max(t.wb, F.over);
  track('tower'); saveLocal(); return { loot, stars: bits, fresh, first, an };
}

// ---------- mốc sao, cống phẩm ngày, đổi Tháp Ấn ----------
export const MILE = Array.from({ length: Math.floor(ZONES.length * THAP.per * 3 / 15) }, (_, i) => ({ n: (i + 1) * 15, stones: 60 + i * 15, pages: 2 + (i >> 2) }));
export function claimMile() { const t = thapState(), m = MILE[t.mc]; if (!m || allStars() < m.n) return null; t.mc++; S.stones += m.stones; addPages(pick(BOOK_DROPS[Math.min(ZONES.length - 1, t.mc >> 1)]), m.pages); emit('equip'); saveLocal(); return m; }
/** cống phẩm mỗi ngày theo tầng cao nhất, cho người ít thời gian */
export const tribute = () => { const b = Math.min(bestFloor(), topFloor()); return { silver: Math.round(b * (20 + b * 2)), iron: Math.ceil(b * 0.6), an: Math.ceil(b / 10), ...NGUON.cong(b) }; };
export function claimTribute() { const t = thapState(), d = dayKey(); if (t.day === d || !bestFloor()) return null; const r = tribute(); t.day = d; S.silver += r.silver; S.iron += r.iron; t.an += r.an; addPetMat(r); emit('equip'); saveLocal(); return r; }
/** thưởng tuần Vô Tận: mỗi 5 tầng vượt đỉnh một mốc */
export const WEEK = { an: 15, iron: 40 }; // mỗi mốc
export function claimWeek() { const t = thapState(), n = Math.floor(t.wb / 5); if (n <= t.wc) return null; const k = n - t.wc; t.wc = n; t.an += k * WEEK.an; S.iron += k * WEEK.iron; emit('equip'); saveLocal(); return { an: k * WEEK.an, iron: k * WEEK.iron }; }
// cửa hàng: toàn đồ cày, không có Linh thạch hay vé triệu hồi để tỉ trọng gacha không tăng
export const SHOP = [
  { k: 'bo', n: 'Trang bị bộ ngẫu nhiên', an: 30, max: 3, give: () => { const it = rollSet(ri(0, 2), S.lv); addItem(it, false); return { it }; } },
  { k: 'an', n: 'Linh Ấn phẩm Huyền trở lên', an: 20, max: 5, need: () => S.lv >= DAN.lv, give: () => { const q = rollPiece([0, 0, 80, 20]); addPiece(q); return { txt: `Linh Ấn ${ELEM[q.e].n} · ${DAN.q[q.q][0]}` }; } },
  { k: 'trang', n: 'Tàn trang bí kíp ×5', an: 12, max: 6, give: () => { const id = pick(Object.keys(S.skills.own)); addPages(id, 5); return { txt: `Tàn trang ${SKILL_BY[id].n} ×5` }; } },
  { k: 'dan', n: 'Đan dược đột phá sắp cần', an: 40, max: 1, give: () => { const i = Math.min(PILLS.length - 1, Math.floor((S.lv - 1) / 10)); S.pills[i]++; return { txt: PILLS[i] }; } },
  { k: 'hoahinh', n: 'Hóa Hình Thạch ×3', an: 25, max: 5, give: () => { addPetMat({ da: 3 }); return { txt: '3 Hóa Hình Thạch' }; } },
  { k: 'hon', n: 'Thú Hồn ×40', an: 10, max: 8, give: () => { addPetMat({ hon: 40 }); return { txt: '40 Thú Hồn' }; } },
  { k: 'thiet', n: 'Tinh thiết ×60', an: 8, max: 10, give: () => { S.iron += 60; return { txt: '60 Tinh thiết' }; } },
  { k: 'thuoc', n: 'Hồi Huyết Đan ×5', an: 5, max: 10, give: () => { S.potions += 5; return { txt: '5 Hồi Huyết Đan' }; } },
];
export const shopLeft = x => x.max - (thapState().buy[x.k] || 0);
export function shopBuy(k) { const x = SHOP.find(x => x.k === k), t = thapState(); if (!x || t.an < x.an || shopLeft(x) <= 0 || x.need && !x.need()) return null; t.an -= x.an; t.buy[k] = (t.buy[k] || 0) + 1; const r = x.give(); emit('equip'); saveLocal(); return r; }
/** số việc có thể nhận ngay, cho chấm đỏ */
export const thapReady = () => { if (!bestFloor()) return 0; const t = thapState(); return (t.day !== dayKey()) + (!!MILE[t.mc] && allStars() >= MILE[t.mc].n) + (Math.floor(t.wb / 5) > t.wc); };
