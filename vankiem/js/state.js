// Vân Kiếm Lục — trạng thái người chơi: lưu, chỉ số, trang bị, gacha, tiến trình
import { CYCLE, SHAPES, openMask, maskOf, cellsOf, sizeOf, evalDan, autoDan, scoreOf } from './dan.js';
import {
  SLOTS, SLOT_BY, GRADES, SUBS, ITEM_NAMES, GRADE_PREFIX, DIVINE, DIVINE_BY, STORY, Q1, SETS, DUNGEONS, DUN_FREE, MED, medHp, medDef, BEASTS, BEAST_BY, CRAR,
  TRIB, DAN, GACHA, ZONES, LEVEL_CAP, PILLS, expNeed, ACH, DAILY, SKILLS, SKILL_BY, GUARDS, PAGES_LEARN, tierCost, TIER_MAX,
} from './data.js';
import { TANG, TRA, HON_DUP, multOf, dauOf, buoc, newPet, fixPets, NGUON } from './bacpet.js';
import { FITS, fitMet, fixFits } from './fits.js';
import { Q2 } from './quest2.js';
import { Q3 } from './quest3.js';
import { Q4 } from './quest4.js';
import { Q5 } from './quest5.js';
import { Q6 } from './quest6.js';
import { Q7 } from './quest7.js';
import { Q8 } from './quest8.js';

const KEY = 'vankiem_save_v1';
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ri = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- sự kiện ----------
const subs = {};
export const on = (ev, fn) => { (subs[ev] ||= []).push(fn); };
export const emit = (ev, d) => { for (const f of subs[ev] || []) try { f(d); } catch (e) { console.error(e); } };

export function dayKey(t = new Date()) {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export function newSave() {
  return {
    v: 2, name: '', lv: 1, exp: 0, tower: { best: 0 }, thap: { st: {}, an: 0, mc: 0, day: '', buy: {} },
    silver: 300, stones: 1600, iron: 10, potions: 5,
    tickets: { beast: 0, weapon: 10 },
    pills: PILLS.map(() => 0),
    zone: 0, unlocked: 1, bossKilled: [],
    eq: {}, bag: [], nextId: 1,
    beasts: {}, team: [], hon: 0, da: 0, tang: [], // linh thú (xem bacpet.js), Thú Hồn, Hóa Hình Thạch, quà của Vân Nhi đã nhận
    pity: { bSSR: 0, bUR: 0, wHi: 0, wTop: 0 },
    cnt: { kills: 0, boss: 0, elite: 0, pulls: 0, enh: 0, duelw: 0, skills: 0, duels: 0 },
    ach: {},
    daily: { date: '', prog: {}, claimed: {}, login: false },
    pvp: { rating: 1000, w: 0, l: 0, honor: 0 },
    set: { autoSalvage: 0, autoPotion: true, quality: 'auto', qv: 1, fps: 0, camShake: true, autoQ: true, style: 'vivid', sfx: 0.8, mus: 0.5, vib: true },
    tutorial: 0, guide: {}, // hướng dẫn: 1 là xong hết, guide giữ các mẹo đã xem
    dun: { date: '', n: 0, clear: {} }, // Bí Cảnh: lượt nhận thưởng trong ngày & số lần thông quan
    q1: { i: 0, cur: null, n: 0 }, q2: { i: 0, cur: null, n: 0, map: 0, fog: [] }, q3: { i: 0, cur: null, n: 0 }, q4: { i: 0, cur: null, n: 0 }, q5: { i: 0, cur: null, n: 0, g: 0 }, q6: { i: 0, cur: null, n: 0, g: 0 }, q7: { i: 0, cur: null, n: 0, g: 0 }, q8: { i: 0, cur: null, n: 0, g: 0 }, // nhiệm vụ map 1: đã xong tới đâu, việc đang làm, số cáo thị đã xong
    seen: {}, // nơi đã khám phá trên map
    ne: { n: 0, x: 0 }, // Né Đòn: bậc & điểm luyện
    kiep: 0, // số lần vượt kiếp hụt liên tiếp, bồi thêm Căn Cơ
    dan: { ps: [], id: 1, gift: 0 }, // Đan Điền: các Linh Ấn { i, s: hình, e: hệ, q: phẩm, r: xoay, x, y } (x < 0: chưa đặt)
    med: { t: 0, x: 0 }, // tọa thiền: tầng Sinh Lực & chân nguyên
    quest: { i: 0, base: 0 }, // chính tuyến: bước hiện tại & mốc đếm lúc nhận
    // kỹ năng: own = { id: bậc }, pages = tàn trang bí kíp, slots = 4 ô chủ động, codex = phản ứng đã khám phá
    skills: { own: { kiemkhi: 1 }, pages: {}, slots: ['kiemkhi', null, null, null], guard: 'kimquang', codex: {} },
    stash: [], // Kho tạm: đồ quý nhận lúc túi đầy
    fits: [], // trang phục đã mở khóa; bộ đang mặc nằm trong look.fit
    away: null, // thưởng bế quan đã tính mà chưa nhận
    savedAt: 0, lastSeen: Date.now(),
  };
}

export let S = newSave();

function migrate(o) {
  const d = newSave();
  if (!o.ne || !(o.ne.n >= 0)) o.ne = { n: Math.min(8, Math.floor((o.lv || 1) / 3)), x: 0 }; // người chơi cũ đã quen né: cho sẵn vài bậc
  for (const k in d) if (o[k] === undefined) o[k] = d[k];
  for (const k of ['tickets', 'pity', 'cnt', 'pvp', 'set', 'daily']) o[k] = { ...d[k], ...o[k] };
  while (o.pills.length < PILLS.length) o.pills.push(0);
  o.bag = (o.bag || []).filter(it => it && SLOT_BY[it.s]);
  for (const k in o.eq) if (!o.eq[k] || !SLOT_BY[k]) delete o.eq[k];
  for (const id in o.beasts) if (!BEAST_BY[id]) delete o.beasts[id];
  fixPets(o, id => BEAST_BY[id].r);
  o.team = (o.team || []).filter(id => o.beasts[id]);
  o.stash = (Array.isArray(o.stash) ? o.stash : []).filter(it => it && SLOT_BY[it.s]);
  if (o.away && !(o.away.mins > 0)) o.away = null;
  // bản 0.1 → 0.2: chuyển 3 kỹ năng cố định sang hệ thống tâm pháp
  const k = o.skills = { ...d.skills, ...(o.skills || {}) };
  k.own = { ...k.own }; k.pages = { ...k.pages }; k.codex = { ...k.codex };
  const okId = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SKILL_BY, id);
  for (const id in k.own) if (!okId(id) || !(k.own[id] >= 1)) delete k.own[id]; else k.own[id] = Math.min(TIER_MAX, Math.floor(k.own[id]));
  for (const id in k.pages) if (!okId(id) || !(k.pages[id] >= 0)) delete k.pages[id];
  if (!GUARDS.some(g => g.id === k.guard)) k.guard = GUARDS[0].id;
  k.slots = (Array.isArray(k.slots) ? k.slots : []).slice(0, 4).map(id => (okId(id) && k.own[id] ? id : null));
  k.slots = k.slots.map((id, i) => (id && k.slots.indexOf(id) === i ? id : null));
  while (k.slots.length < 4) k.slots.push(null);
  if (o.v < 2 && o.lv >= 5 && !k.slots.includes('vankiem')) { k.own.vankiem = 1; const i = k.slots.indexOf(null); if (i >= 0) k.slots[i] = 'vankiem'; }
  o.v = 2;
  if (!o.q1 || !(o.q1.i >= 0)) o.q1 = d.q1; if (o.q1.cur && !(o.q1.cur.b?.s || Q1[o.q1.cur.k])) o.q1.cur = null;
  if (!o.q2 || !(o.q2.i >= 0)) o.q2 = d.q2; if (!Array.isArray(o.q2.fog)) o.q2.fog = []; if (o.q2.cur && !(o.q2.cur.b?.s || Q2[o.q2.cur.k])) o.q2.cur = null;
  if (!o.q3 || !(o.q3.i >= 0)) o.q3 = d.q3; if (o.q3.cur && !(o.q3.cur.b?.s || Q3[o.q3.cur.k])) o.q3.cur = null;
  if (!o.q4 || !(o.q4.i >= 0)) o.q4 = d.q4; if (o.q4.cur && !(o.q4.cur.b?.s || Q4[o.q4.cur.k])) o.q4.cur = null;
  if (!o.q5 || !(o.q5.i >= 0)) o.q5 = d.q5; if (o.q5.cur && !(o.q5.cur.b?.s || Q5[o.q5.cur.k])) o.q5.cur = null;
  if (!o.q6 || !(o.q6.i >= 0)) o.q6 = d.q6; if (o.q6.cur && !(o.q6.cur.b?.s || Q6[o.q6.cur.k])) o.q6.cur = null;
  if (!o.q7 || !(o.q7.i >= 0)) o.q7 = d.q7; if (o.q7.cur && !(o.q7.cur.b?.s || Q7[o.q7.cur.k])) o.q7.cur = null;
  if (!o.q8 || !(o.q8.i >= 0)) o.q8 = d.q8; if (o.q8.cur && !(o.q8.cur.b?.s || Q8[o.q8.cur.k])) o.q8.cur = null;
  // hạ yêu vương vùng cuối của bản cũ thì vùng mới mở luôn
  if (!Array.isArray(o.bossKilled)) o.bossKilled = [];
  ZONES.forEach((_, i) => { if (o.bossKilled[i] && i + 1 < ZONES.length) o.unlocked = Math.max(o.unlocked, i + 2); });
  // bản 0.4: chất lượng đồ họa tự động cho mọi save cũ
  if (!o.set.qv) { o.set.quality = 'auto'; o.set.qv = 1; }
  o.dan = fixDan(o.dan); fixFits(o);
  learnByLevel(o);
  return o;
}
// tự lĩnh ngộ chiêu khi đủ cấp, gắn vào ô trống
function learnByLevel(o = S) {
  const k = o.skills, got = [];
  for (const s of SKILLS) if (s.lv && o.lv >= s.lv && !k.own[s.id]) { k.own[s.id] = 1; got.push(s); const i = k.slots.indexOf(null); if (i >= 0) k.slots[i] = s.id; }
  return got;
}

export function loadLocal() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) { /* bộ nhớ trình duyệt có thể bị chặn */ }
  return null;
}
export function setState(o) { S = migrate(o); emit('reset'); }
export function saveLocal() {
  S.savedAt = Date.now(); S.lastSeen = S.savedAt;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  emit('saved');
}
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem('vankiem_avatar'); } catch (e) { } S = newSave(); emit('reset'); }

// ---------- trang bị ----------
export function itemMain(it) {
  const sl = SLOT_BY[it.s];
  const dv = it.dv ? 1.1 : 1;
  return (sl.b + sl.g * it.il) * GRADES[it.g].m * (1 + 0.1 * it.e) * dv;
}
export function itemName(it) {
  if (it.dv) return DIVINE_BY[it.dv].n;
  if (SETS[it.set]) return `${SETS[it.set].n} ${it.nm}`;
  return GRADE_PREFIX[it.g] + it.nm;
}
export function makeItem(s, g, il, src = 'farm', q = 0.55) {
  const it = { id: S.nextId++, s, g, il: Math.max(1, Math.round(il)), e: 0, fs: 0, subs: [], src, nm: pick(ITEM_NAMES[s]) };
  const pool = SUBS.slice();
  for (let i = 0; i < GRADES[g].subs; i++) {
    const sb = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const v = sb.min + (sb.max - sb.min) * rnd(q, 1) * (1 + 0.12 * g);
    it.subs.push([sb.k, Math.round(v * 10) / 10]);
  }
  return it;
}
export function makeDivine(id, il) {
  const dv = DIVINE_BY[id];
  const it = makeItem('wpn', dv.g, il, 'gacha', 0.75);
  it.dv = id;
  return it;
}

// ---------- chỉ số ----------
export function beastMult(id) { const b = S.beasts[id]; return b ? multOf(b.k, b.s) : 0; }

export function setCount(eq = S.eq) {
  const c = {};
  for (const k in eq) { const s = eq[k]?.set; if (Object.hasOwn(SETS, s ?? '')) c[s] = (c[s] || 0) + 1; }
  return c;
}
export function calcStats(o = {}) {
  const lv = o.lv ?? S.lv;
  const rm = 1 + 0.1 * Math.floor((lv - 1) / 10);
  const st = {
    lv,
    atk: (18 + 4.2 * lv + 0.04 * lv * lv) * rm,
    hp: (180 + 38 * lv + 0.6 * lv * lv) * rm,
    def: (6 + 2.2 * lv) * rm,
    crit: 5, cdmg: 150, aspd: 0, ls: 0, skill: 0, cdr: 0, atkP: 0, hpP: 0, defP: 0, gold: 0,
    fx: {}, team: 0, mp: 100,
  };
  const eq = o.eq ?? S.eq;
  for (const sl of SLOTS) {
    const it = eq[sl.k];
    if (!it || (o.noGacha && it.src === 'gacha')) continue;
    st[sl.main] += itemMain(it);
    for (const [k, v] of it.subs) st[k] += v;
    if (it.dv) for (const [k, v] of Object.entries(DIVINE_BY[it.dv].fx)) { if (k in st && typeof st[k] === 'number') st[k] += v; else st.fx[k] = v; }
  }
  for (const [k, n] of Object.entries(setCount(eq))) for (const [need, b] of [[2, SETS[k].b2], [4, SETS[k].b4]]) if (n >= need) for (const x in b) st[x] += b[x];
  if (!o.noMed) { const t = Math.min(MED.max, Math.max(0, S.med?.t | 0)); st.hpP += medHp(t); st.defP += medDef(t); }
  if (!o.noDan) { const a = danEval(lv).add; for (const k in a) st[k] += a[k]; }
  if (!o.noGacha) {
    // bộ sưu tập: mỗi dấu cộng GACHA.star % Công và Sinh lực
    let stars = 0;
    for (const id in S.beasts) stars += dauOf(S.beasts[id].n);
    st.atkP += stars * GACHA.star; st.hpP += stars * GACHA.star;
  }
  // không gacha: tính như đội linh thú được tặng, nuôi tới cùng bậc, vì nguyên liệu lên bậc là đồ cày
  if (!o.noPet) {
    for (const [i, id] of S.team.entries()) {
      const b = BEAST_BY[o.noGacha ? TANG[i]?.[0] : id]; if (!b) continue;
      const m = beastMult(id), v = CRAR[b.r].b * 100 * m;
      switch (b.st) {
        case 'atk': st.atkP += v; break;
        case 'hp': st.hpP += v * 1.4; break;
        case 'def': st.defP += v * 1.6; break;
        case 'crit': st.crit += v * 0.35; st.cdmg += v * 0.8; break;
        case 'mix': st.atkP += v * 0.7; st.hpP += v * 0.7; break;
        case 'gold': st.gold += v * 3; st.defP += v * 0.8; break;
        case 'all': st.atkP += v * 0.6; st.hpP += v * 0.6; st.defP += v * 0.6; st.crit += v * 0.15; break;
      }
      st.team += CRAR[b.r].d * m;
    }
  }
  st.atk *= 1 + st.atkP / 100;
  st.hp *= 1 + st.hpP / 100;
  st.def *= 1 + st.defP / 100;
  st.crit = Math.min(st.crit, 80);
  st.cdr = Math.min(st.cdr, 40);
  st.aspd = Math.min(st.aspd, 60);
  return st;
}
export function power(st) {
  const dps = st.atk * (1 + st.crit / 100 * (st.cdmg / 100 - 1)) * (1 + st.aspd / 100) * (1 + st.skill / 200) * (1 + st.ls / 100);
  return Math.round(dps * 3 + st.atk * st.team * 2.2 + st.hp * 0.25 + st.def * 4);
}
// tỉ trọng gacha: so với chính mình nếu không triệu hồi. Ô đang mang đồ gacha thì thay bằng đồ cày được
// (Địa phẩm, tụt sau cấp nhân vật khoảng 12%, cùng bậc cường hóa: khớp với lượt Auto không gacha) chứ không để trống, vì người không gacha vẫn nhặt được đồ mặc.
const farmSwap = it => ({ ...it, g: Math.min(it.g, 3), il: Math.max(1, Math.round(S.lv * 0.88)), dv: undefined, src: 'farm', subs: it.subs.slice(0, GRADES[3].subs) });
export function powerSplit() {
  const eq = {}; for (const k in S.eq) eq[k] = S.eq[k].src === 'gacha' ? farmSwap(S.eq[k]) : S.eq[k];
  const full = power(calcStats()), farm = power(calcStats({ noGacha: true, eq }));
  return { full, farm, gacha: Math.max(0, full - farm), share: full ? Math.max(0, 1 - farm / full) : 0 };
}
export function powerWith(it) {
  const eq = { ...S.eq, [it.s]: it };
  return power(calcStats({ eq }));
}

// ---------- Đan Điền ----------
export const danOpenAt = lv => openMask(Math.floor((lv - 1) / 10));
export { maskOf as danMask };
function fixDan(d) {
  const n = { ps: [], id: 1, gift: d?.gift ? 1 : 0 }, used = new Set();
  for (const p of Array.isArray(d?.ps) ? d.ps : []) {
    if (!p || !SHAPES.includes(p.s) || !CYCLE.includes(p.e) || !(p.q >= 0 && p.q <= 3) || n.ps.length >= DAN.cap) continue;
    const o = { i: n.id++, s: p.s, e: p.e, q: p.q | 0, r: (p.r | 0) & 3, x: Number.isInteger(p.x) ? p.x : -1, y: Number.isInteger(p.y) ? p.y : -1 }, m = maskOf(o);
    if (m && cellsOf(m).every(c => c !== 12 && !used.has(c))) cellsOf(m).forEach(c => used.add(c)); else o.x = o.y = -1;
    n.ps.push(o);
  }
  return n;
}
let danK = '', danE = null;
export function danEval(lv = S.lv) {
  const L = S.dan.ps.filter(p => p.x >= 0), k = lv + '|' + L.map(p => p.i + p.s + p.e + p.q + p.r + p.x + p.y).join();
  if (k !== danK || !danE) { danK = k; danE = evalDan(L, danOpenAt(lv)); } return danE;
}
export const rollPiece = (w = DAN.drop.normal[1], e = pick(CYCLE)) => ({ s: SHAPES[wpick([2, 3, 4, 3, 3, 3])], e, q: wpick(w), r: 0, x: -1, y: -1 });
// lò đầy thì tự phân giải mảnh kém nhất đang để ngoài thành Tinh thiết
export function addPiece(p) {
  const D = S.dan; let gone = null; p.i = D.id++; D.ps.push(p);
  if (D.ps.length > DAN.cap) { gone = D.ps.filter(o => o.x < 0).sort((a, b) => a.q - b.q || sizeOf(a.s) - sizeOf(b.s) || a.i - b.i)[0]; if (gone) meltPiece(gone); }
  emit('dan', p); return gone !== p;
}
export function meltPiece(p) { const n = 1 + p.q * 2; S.dan.ps = S.dan.ps.filter(o => o !== p); S.iron += n; return n; }
// lần đầu mở Đan Điền: tặng mỗi hệ một Linh Ấn
export function danGift() {
  if (S.dan.gift || !danOpenAt(S.lv)) return false; S.dan.gift = 1;
  CYCLE.forEach((e, i) => addPiece({ ...rollPiece([1, 0, 0, 0], e), s: ['L3', 'I2', 'L3', 'I3', 'I2'][i] })); return true;
}
// Hợp Ấn: nuốt hai mảnh cùng hệ, cùng phẩm đang để ngoài để lên một phẩm
export const fuseFood = p => p.q > 2 ? [] : S.dan.ps.filter(o => o !== p && o.x < 0 && o.e === p.e && o.q === p.q).sort((a, b) => sizeOf(a.s) - sizeOf(b.s)).slice(0, DAN.fuse);
export function fusePiece(p) { const f = fuseFood(p); if (f.length < DAN.fuse) return false; S.dan.ps = S.dan.ps.filter(o => !f.includes(o)); p.q++; return true; }
// 1% của từng chỉ số đáng bao nhiêu phần trăm lực chiến lúc này
export function danWeights() {
  const st = calcStats({ noDan: true }), b = power(st), g = o => (power({ ...st, ...o }) / b - 1) * 1000;
  return { atkP: g({ atk: st.atk * (1 + 10 / (100 + st.atkP)) }) / 100, hpP: g({ hp: st.hp * (1 + 10 / (100 + st.hpP)) }) / 100, defP: g({ def: st.def * (1 + 10 / (100 + st.defP)) }) / 100, cdmg: g({ cdmg: st.cdmg + 10 }) / 100, skill: g({ skill: st.skill + 10 }) / 100, aspd: st.aspd >= 60 ? 0 : g({ aspd: st.aspd + 10 }) / 100 };
}
export function danAuto() {
  const o = danOpenAt(S.lv), w = danWeights(), now = scoreOf(danEval(), w), b = autoDan(S.dan.ps, o, w, 14); if (b.score <= now + 1e-6) return false;
  for (const p of S.dan.ps) p.x = p.y = -1; for (const q of b.pl) Object.assign(S.dan.ps.find(p => p.i === q.i), { r: q.r, x: q.x, y: q.y }); return true;
}

// ---------- tu vi ----------
export const maxedRealm = () => S.lv % 10 === 0 && S.lv < LEVEL_CAP && S.exp >= expNeed(S.lv);
export function gainExp(n) {
  if (S.lv >= LEVEL_CAP) { S.exp = Math.min(S.exp + n, expNeed(S.lv)); return; }
  S.exp += n;
  while (S.exp >= expNeed(S.lv)) {
    if (S.lv % 10 === 0 || S.lv >= LEVEL_CAP) { S.exp = expNeed(S.lv); emit('bottleneck'); break; }
    S.exp -= expNeed(S.lv); S.lv++; S.stones += 15;
    emit('levelup', S.lv);
    for (const sk of learnByLevel()) emit('learn', sk);
  }
}
// ---------- tọa thiền ----------
// tầng Sinh Lực không vượt quá cấp nhân vật; cứ 10 tầng có một cửa ải phải thông mạch bằng nhịp thở
export function medState() {
  const t = S.med.t, need = MED.need(t), full = t >= MED.max, capped = !full && t >= S.lv;
  return { t, x: S.med.x, need, full, capped, gate: !full && !capped && t % 10 === 9 && S.med.x >= need };
}
export function gainMed(n, open = false) {
  let up = 0; S.med.x += n;
  for (;;) {
    const s = medState();
    if (s.full) { S.med.x = 0; break; }
    if (s.x < s.need) break;
    if (s.capped || (s.gate && !open)) { S.med.x = s.need; break; }
    S.med.x -= s.need; S.med.t++; up++; open = false;
  }
  return up;
}
// ngồi thiền cũng cho tu vi, chậm hơn nhiều so với trảm yêu
let expAcc = 0;
export function gainMedExp(dt) { expAcc += dt * (8 + 3 * S.lv) * 0.09; if (expAcc >= 1) { const n = Math.floor(expAcc); expAcc -= n; gainExp(n); } }
export function pillFor() { return S.lv / 10 - 1; }
export function canBreak() { return maxedRealm() && S.pills[pillFor()] > 0; }
// Căn Cơ cho lần đột phá sắp tới
export function foundation(pots = 0) {
  const k = Math.max(0, Math.min(TRIB.n.length - 1, pillFor())), art = S.skills.slots.reduce((a, id) => a + (id ? S.skills.own[id] || 0 : 0), 0);
  const F = { exp: TRIB.base, art: Math.round(TRIB.art * Math.min(1, art / TRIB.artAt[k])), med: Math.round(TRIB.med * Math.min(1, S.med.t / S.lv)), pot: Math.min(TRIB.pot, pots), dan: danOpenAt(S.lv) ? Math.round(TRIB.dan * Math.min(1, danEval().pts / DAN.ref[k])) : 0, kiep: Math.min(TRIB.kiepMax, S.kiep || 0) * TRIB.kiep, artN: art, artMax: TRIB.artAt[k] };
  F.sum = Math.min(100, F.exp + F.art + F.med + F.dan + F.pot + F.kiep); return F;
}
export function breakthrough() {
  if (!canBreak()) return false;
  S.pills[pillFor()]--; S.lv++; S.exp = 0; S.stones += 100;
  emit('breakthrough', S.lv); emit('levelup', S.lv);
  for (const sk of learnByLevel()) emit('learn', sk);
  return true;
}

// ---------- túi đồ ----------
export const BAG_CAP = 80;
export function salvageValue(it) {
  return { iron: [1, 2, 4, 8, 16, 30][it.g] + Math.floor(it.e * 1.5), silver: Math.round(4 * it.il * (it.g + 1)) };
}
export const STASH_CAP = 100; // Kho tạm: nơi giữ đồ quý khi túi đã đầy
const guarded = it => it.lock || it.dv || it.set || it.src === 'gacha' || it.g >= 4 || it.e > 0; // không bao giờ tự phân giải
const take = it => { S.bag = S.bag.filter(x => x !== it); S.stash = S.stash.filter(x => x !== it); };
// túi có chỗ trống thì đồ trong Kho tạm tự về túi
export function flow() { while (S.stash.length && S.bag.length < BAG_CAP) S.bag.push(S.stash.shift()); }
export const stashFull = (n = 1) => S.bag.length + S.stash.length + n > BAG_CAP + STASH_CAP;
export function salvage(it) {
  const v = salvageValue(it);
  S.iron += v.iron; S.silver += v.silver;
  take(it); flow();
  return v;
}
/** nhận một món. salvaged: chính món này đã bị phân giải; out: món khác trong túi bị phân giải để nhường chỗ; stash: món này vào Kho tạm */
export function addItem(it, auto = true) {
  const cur = S.eq[it.s];
  if (auto && !guarded(it) && it.g <= S.set.autoSalvage && cur && powerWith(it) <= power(calcStats())) return { salvaged: true, v: salvage(it) };
  if (S.bag.length < BAG_CAP) { S.bag.push(it); return { salvaged: false }; }
  // túi đầy: phân giải món thường yếu nhất, tính cả món vừa nhận; đồ quý thì không đụng tới
  const c = [...S.bag, it].filter(x => !guarded(x)).sort((a, b) => a.g - b.g || a.il - b.il)[0];
  if (c === it) return { salvaged: true, full: true, v: salvage(it) };
  if (c) { S.bag.push(it); return { salvaged: false, out: c, v: salvage(c) }; }
  if (S.stash.length < STASH_CAP) { S.stash.push(it); return { salvaged: false, stash: true }; }
  return { salvaged: true, full: true, v: salvage(it) };
}
export function equip(it) {
  const old = S.eq[it.s];
  take(it);
  if (old) (S.bag.length < BAG_CAP ? S.bag : S.stash).push(old);
  S.eq[it.s] = it; flow();
  emit('equip');
}
export function unequip(k) {
  const it = S.eq[k]; if (!it) return false;
  if (S.bag.length >= BAG_CAP) return false; // túi đầy thì chưa tháo được
  delete S.eq[k]; S.bag.push(it); emit('equip'); return true;
}
export function bestEquip() {
  let changed = 0;
  for (const sl of SLOTS) {
    let best = S.eq[sl.k], bp = power(calcStats());
    for (const it of S.bag.filter(x => x.s === sl.k)) {
      const p = powerWith(it);
      if (p > bp) { bp = p; best = it; }
    }
    if (best && best !== S.eq[sl.k]) { equip(best); changed++; }
  }
  return changed;
}
export const ENH_MAX = 15;
const ENH_RATE = [1, 1, 1, 0.95, 0.9, 0.85, 0.8, 0.7, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25];
export function enhCost(it) {
  return { silver: Math.floor(30 * (it.e + 1) * (1 + it.il / 8)), iron: Math.ceil((it.e + 1) * (1 + it.g * 0.5)),
    rate: Math.min(1, ENH_RATE[it.e] + (it.fs || 0) * 0.05) };
}
export function enhance(it) {
  if (it.e >= ENH_MAX) return { ok: false, why: 'max' };
  const c = enhCost(it);
  if (S.silver < c.silver || S.iron < c.iron) return { ok: false, why: 'cost' };
  S.silver -= c.silver; S.iron -= c.iron;
  track('enhTry');
  if (Math.random() < c.rate) {
    it.e++; it.fs = 0; track('enh');
    // mỗi 3 cấp cường hóa: một chỉ số phụ tăng thêm
    if (it.e % 3 === 0 && it.subs.length) { const s = pick(it.subs); const base = SUBS.find(x => x.k === s[0]); s[1] = Math.round((s[1] + base.max * 0.35) * 10) / 10; }
    emit('equip');
    return { ok: true, success: true };
  }
  it.fs = (it.fs || 0) + 1;
  return { ok: true, success: false };
}

// Tế luyện: nâng cấp độ món đồ lên bằng cấp nhân vật. Đồ gacha phẩm nào cũng được, đồ cày thì từ Địa phẩm
export function refineCost(it) {
  const d = S.lv - it.il;
  if ((it.src !== 'gacha' && it.g < 3) || d <= 0) return null;
  return { silver: Math.round(d * (20 + it.il) * (it.g + 1) * 1.2), iron: Math.ceil(d * Math.max(1, it.g - 1) * 0.6) };
}
export function refine(it) {
  const c = refineCost(it);
  if (!c || S.silver < c.silver || S.iron < c.iron) return false;
  S.silver -= c.silver; S.iron -= c.iron; it.il = S.lv;
  emit('equip'); return true;
}

// ---------- vật phẩm rơi ----------
const DROP_W = {
  normal: [62, 28, 8.5, 1.3, 0.2, 0],
  elite: [0, 48, 36, 12.5, 3, 0.5],
  boss: [0, 0, 48, 36, 13.5, 2.5],
};
function wpick(w) { let t = w.reduce((a, b) => a + b, 0), x = Math.random() * t; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; }
export function rollDrop(lv, kind) {
  return makeItem(pick(SLOTS).k, wpick(DROP_W[kind]), lv, 'farm');
}

// ---------- Bí Cảnh ----------
export function dunLeft() { const t = dayKey(); if (S.dun.date !== t) { S.dun.date = t; S.dun.n = 0; } return Math.max(0, DUN_FREE - S.dun.n); }
export function rollSet(i, lv) {
  const it = rollDrop(lv, 'boss');
  if (it.s === 'wpn') { const s = pick(['head', 'robe', 'wrist', 'boot', 'jade']); return Object.assign(makeItem(s, Math.max(2, it.g), lv, 'farm', 0.65), { set: DUNGEONS[i].set }); }
  if (it.g < 2) return Object.assign(makeItem(it.s, 2, lv, 'farm', 0.65), { set: DUNGEONS[i].set });
  it.set = DUNGEONS[i].set; return it;
}

// ---------- linh thú ----------
/** nhận một linh thú. Trùng thì thêm bản sao: tăng dấu sưu tập, đổi thành Thú Hồn; quá 15 bản sao thì được thêm Linh thạch */
export function addBeast(id) {
  const b = S.beasts[id], r = BEAST_BY[id].r;
  if (!b) { S.beasts[id] = newPet(); return { isNew: true }; }
  const d = dauOf(b.n), hon = HON_DUP[r], conv = b.n >= 15 ? CRAR[r].dup : 0; b.n++; S.hon += hon; S.stones += conv;
  return { dup: true, hon, conv, dau: dauOf(b.n) > d ? dauOf(b.n) : 0 };
}
/** cộng nguyên liệu { hon, da }, trả danh sách để hiện */
export function addPetMat({ hon = 0, da = 0 }) {
  S.hon += hon; S.da += da; const o = [];
  if (hon) o.push({ txt: `${hon} Thú Hồn`, c: '#a8f0d8' }); if (da) o.push({ txt: `${da} Hóa Hình Thạch`, c: '#ffb3e6' });
  return o;
}
/** việc kế tiếp của linh thú, kèm thiếu: danh sách thứ còn thiếu ('hon', 'da', 'bac', 'lv') */
export function petNext(id) {
  const b = S.beasts[id]; if (!b) return null; const x = buoc(b); if (x.t === 'max') return { ...x, thieu: ['max'] };
  return { ...x, thieu: [S.hon < x.hon && 'hon', S.da < x.da && 'da', S.silver < x.bac && 'bac', S.lv < x.lv && 'lv'].filter(Boolean) };
}
export const canStar = id => { const x = petNext(id); return x?.t === 'sao' && !x.thieu.length; };
export const canBac = id => { const x = petNext(id); return x?.t === 'bac' && !x.thieu.length; };
export function starUp(id) {
  if (!canStar(id)) return false;
  const b = S.beasts[id], x = buoc(b); S.hon -= x.hon; b.h += x.hon; b.s++;
  emit('equip'); emit('pet', { id, t: 'sao', ok: true, k: b.k, s: b.s }); return { k: b.k, s: b.s };
}
/** đột phá bậc. Hụt thì mất Thạch và Bạc nhưng không tụt bậc, không mất sao, lần sau tỉ lệ cao hơn */
export function bacUp(id) {
  if (!canBac(id)) return false;
  const b = S.beasts[id], x = buoc(b), ok = Math.random() * 100 < x.p; S.da -= x.da; S.silver -= x.bac; b.d += x.da;
  if (ok) { b.k++; b.s = 1; b.f = 0; } else b.f++;
  track('petbac'); emit('equip'); emit('pet', { id, t: 'bac', ok, k: b.k, s: b.s }); saveLocal(); return { ok, k: b.k, s: b.s, ke: buoc(b) };
}
/** hoàn nguyên trả lại bao nhiêu nguyên liệu; null là chưa nuôi gì */
export const hoanPet = id => { const b = S.beasts[id]; return b && (b.h || b.d) ? { hon: Math.floor(b.h * TRA), da: Math.floor(b.d * TRA) } : null; };
export function hoanNguyen(id) {
  const r = hoanPet(id); if (!r) return false; const b = S.beasts[id], [k, s] = b.g || [0, 1];
  S.hon += r.hon; S.da += r.da; Object.assign(b, { k, s, f: 0, h: 0, d: 0 }); emit('equip'); emit('pet', { id, t: 'hoan', ok: true, k, s }); saveLocal(); return r;
}
/** đội hình cho cảnh 3D: [[id, { k, s }]] */
export const teamList = () => S.team.map(id => [id, { k: S.beasts[id].k, s: S.beasts[id].s }]);
// ---------- quà của Vân Nhi: đủ đội mà không cần triệu hồi ----------
export const petGift = () => TANG.find(([id, lv]) => S.lv >= lv && !S.tang.includes(id)) || null;
export function claimPetGift() {
  const g = petGift(); if (!g) return null; S.tang.push(g[0]); const r = addBeast(g[0]);
  if (S.team.length < teamSlots() && !S.team.includes(g[0])) { S.team.push(g[0]); emit('team'); }
  emit('equip'); saveLocal(); return { id: g[0], ...r };
}
export const teamSlots = () => (S.lv >= 30 ? 3 : S.lv >= 15 ? 2 : 1);
export function toggleTeam(id) {
  if (S.team.includes(id)) S.team = S.team.filter(x => x !== id);
  else if (S.team.length < teamSlots()) S.team.push(id);
  else return false;
  emit('team'); emit('equip'); return true;
}

// ---------- gacha ----------
function rollBeast() {
  const P = S.pity, g = GACHA.beast;
  P.bSSR++; P.bUR++;
  let r;
  if (P.bUR >= g.pityUR) r = 3;
  else if (P.bSSR >= g.pitySSR) r = Math.random() < 0.12 ? 3 : 2;
  else r = wpick(g.rates);
  if (r >= 2) P.bSSR = 0;
  if (r === 3) P.bUR = 0;
  return r;
}
export function pullBeast(n) {
  const g = GACHA.beast, useT = Math.min(S.tickets.beast, n), cost = (n - useT) * g.cost;
  if (S.stones < cost) return null;
  S.stones -= cost; S.tickets.beast -= useT;
  let rs = [];
  for (let i = 0; i < n; i++) rs.push(rollBeast());
  if (n >= 10 && !rs.some(r => r >= 1)) rs[n - 1] = 1;
  const out = rs.map(r => {
    const b = pick(BEASTS.filter(x => x.r === r));
    return { b, ...addBeast(b.id) };
  });
  track('pulls', n);
  if (!S.team.length) { const best = out.slice().sort((a, b) => b.b.r - a.b.r)[0]; S.team.push(best.b.id); }
  emit('equip'); emit('team');
  return out;
}
function rollWeaponGrade() {
  const P = S.pity, g = GACHA.weapon;
  P.wHi++; P.wTop++;
  let gi;
  if (P.wTop >= g.pityTop) gi = 3;
  else if (P.wHi >= g.pityHi) gi = Math.random() < 0.15 ? 3 : 2;
  else gi = wpick(g.rates);
  if (gi >= 2) P.wHi = 0;
  if (gi === 3) P.wTop = 0;
  return gi + 2; // phẩm 2..5
}
export function pullWeapon(n) {
  const g = GACHA.weapon, useT = Math.min(S.tickets.weapon, n), cost = (n - useT) * g.cost;
  if (S.stones < cost) return null;
  if (stashFull(n)) return 'full';
  S.stones -= cost; S.tickets.weapon -= useT;
  const il = Math.max(5, S.lv);
  const out = [];
  for (let i = 0; i < n; i++) {
    const gr = rollWeaponGrade();
    let it;
    if (gr === 4 && Math.random() < 0.45) it = makeDivine(pick(DIVINE.filter(d => d.g === 4)).id, il);
    else if (gr === 5 && Math.random() < 0.6) it = makeDivine(pick(DIVINE.filter(d => d.g === 5)).id, il);
    else it = makeItem(pick(SLOTS).k, gr, il, 'gacha', 0.75);
    addItem(it, false);
    out.push(it);
  }
  track('pulls', n);
  return out;
}

// ---------- thành tựu & nhiệm vụ ----------
export function ensureDaily() {
  const t = dayKey();
  if (S.daily.date !== t) S.daily = { date: t, prog: {}, claimed: {}, login: false };
}
export function track(k, n = 1) {
  S.cnt[k] = (S.cnt[k] || 0) + n;
  ensureDaily();
  S.daily.prog[k] = (S.daily.prog[k] || 0) + n;
  emit('track', k);
}
export function achState(a) {
  const i = S.ach[a.k] || 0;
  const v = a.k === 'lv' ? S.lv : a.k === 'medt' ? S.med.t : (S.cnt[a.k] || 0);
  return { i, v, done: i >= a.t.length, goal: a.t[i], reward: a.r[i], ready: i < a.t.length && v >= a.t[i] };
}
// ---------- chính tuyến ----------
const storyCnt = g => S.cnt[g[0] === 'kills' ? 'kz' + g[2] : g[0]] || 0;
export function storyState() {
  const q = STORY[S.quest.i]; if (!q) return null;
  const [k, goal, z] = q.g;
  const v = k === 'talk' ? (S.quest.talk ? 1 : 0) : k === 'lv' ? S.lv : k === 'boss' ? (S.bossKilled[z] ? 1 : 0) : k === 'tower' ? S.tower.best
    : k === 'slots' ? S.skills.slots.filter(Boolean).length : k === 'team' ? S.team.length : k === 'kills' && S.bossKilled[z] ? goal : storyCnt(q.g) - S.quest.base;
  return { q, v: Math.min(goal, Math.max(0, v)), goal, ready: v >= goal };
}
export function claimStory() {
  const s = storyState(); if (!s?.ready) return null;
  const r = s.q.r;
  S.stones += r.stones || 0; S.silver += r.silver || 0; S.iron += r.iron || 0; S.potions += r.potions || 0;
  S.tickets.beast += r.beast || 0; S.tickets.weapon += r.weapon || 0;
  const i = S.quest.i + 1, nx = STORY[i];
  S.quest = { i, base: nx ? storyCnt(nx.g) : 0 };
  emit('equip'); emit('story'); saveLocal();
  return s.q;
}
export const rewardText = r => [[r.stones, 'Linh thạch'], [r.silver, 'Bạc'], [r.iron, 'Tinh thiết'], [r.potions, 'Hồi Huyết Đan'], [r.beast, 'vé Linh Thú'], [r.weapon, 'vé Thần Binh']]
  .filter(x => x[0]).map(([n, t]) => `${n.toLocaleString('vi-VN')} ${t}`).join(' · ');
export function claimAch(a) {
  const s = achState(a); if (!s.ready) return 0;
  S.ach[a.k] = s.i + 1; S.stones += s.reward; emit('equip'); return s.reward;
}
export function claimDaily(d) {
  ensureDaily();
  if (S.daily.claimed[d.k] || (S.daily.prog[d.k] || 0) < d.t) return 0;
  S.daily.claimed[d.k] = true; S.stones += d.r; emit('equip'); return d.r;
}
export function claimLogin() {
  ensureDaily(); if (S.daily.login) return 0;
  S.daily.login = true; addPetMat(NGUON.dangnhap()); S.stones += 200; S.potions += 3; emit('equip'); return 200;
}
export function readyCount() {
  ensureDaily();
  let n = 0;
  for (const a of ACH) if (achState(a).ready) n++;
  for (const d of DAILY) if (!S.daily.claimed[d.k] && (S.daily.prog[d.k] || 0) >= d.t) n++;
  if (!S.daily.login) n++;
  if (storyState()?.ready) n++;
  return n;
}
export { expNeed, LEVEL_CAP };

// ---------- trang phục ----------
/** mở khóa các bộ vừa đủ điều kiện, trả về danh sách bộ mới */
export function checkFits() {
  const got = FITS.filter(f => !S.fits.includes(f.id) && fitMet(f, S)); if (!got.length) return got;
  S.fits.push(...got.map(f => f.id)); emit('fit', got); return got; // không tự lưu: lúc mở game mà đổi savedAt thì tiến trình mới hơn trên đám mây sẽ bị bỏ qua
}

// ---------- tâm pháp ----------
export const skillTier = id => S.skills.own[id] || 0;
export const guardReady = () => GUARDS.find(g => g.id === S.skills.guard && S.lv >= g.lv) || null;
export function addPages(id, n) {
  const k = S.skills; k.pages[id] = (k.pages[id] || 0) + n;
  if (!k.own[id] && k.pages[id] >= PAGES_LEARN) {
    k.pages[id] -= PAGES_LEARN; k.own[id] = 1;
    const i = k.slots.indexOf(null); if (i >= 0) k.slots[i] = id;
    emit('learn', SKILL_BY[id]);
  }
  emit('skills');
}
export const canUpgrade = id => { const t = skillTier(id); return t > 0 && t < TIER_MAX && (S.skills.pages[id] || 0) >= tierCost(t); };
export function upgradeSkill(id) {
  if (!canUpgrade(id)) return false;
  const t = skillTier(id); S.skills.pages[id] -= tierCost(t); S.skills.own[id] = t + 1;
  emit('skills'); return true;
}
export function setSlot(i, id) {
  const k = S.skills; if (i < 0 || i > 3) return;
  if (id && !k.own[id]) return;
  const j = k.slots.indexOf(id); if (id && j >= 0) k.slots[j] = k.slots[i];
  k.slots[i] = id; emit('skills');
}
export function setGuard(id) { const g = GUARDS.find(x => x.id === id); if (!g || S.lv < g.lv) return; S.skills.guard = id; emit('skills'); }
export function discover(rid) {
  if (S.skills.codex[rid]) return false;
  S.skills.codex[rid] = 1; S.stones += 50; emit('skills'); return true;
}
