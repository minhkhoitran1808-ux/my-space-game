// Vân Kiếm Lục — tâm pháp: thi triển chiêu, dấu ngũ hành, phản ứng tổ hợp, chiêu nối, tuyệt kỹ
import * as THREE from 'three';
import { ELEM, SKILLS, SKILL_BY, LINKS, LINK_CD, GUARDS, ULTS, REACTIONS, QI_MAX, BREAK, SHIELD, ZONES, TIER_MUL, BURN, skillParams } from './data.js';
import { S, emit, rnd, track, discover } from './state.js';
import { sfx, vib } from './audio.js';
import { chieuMoi } from './chieumoi.js';
import { raChieu } from './luc.js';
import { patch, NOISE, U } from './look.js';
import { crescentGeo, crescentMat, sigilMesh, sigilTex, shieldMat, flyingSword, boltMesh, setOpacity, pooled, glowMat, warnDisc, warnLine, GLOW, rich, kindOf, shockMesh, plasmaMat, fireNeedle, fireDragon, loeMesh, vetMesh, tuongMesh, cotMesh, duoiMesh, vangMesh } from './fxlib.js';

const V3 = THREE.Vector3;
const LINK_T = 2.5;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fwd = y => new V3(Math.sin(y), 0, Math.cos(y));
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const addMat = (c, o = 0.9) => glowMat(c, 1.7, o);

// ======================================================================
// BỘ CHIÊU CỦA MỘT NHÂN VẬT
// ======================================================================
export function kitOf(u) {
  if (u.isPlayer) {
    const k = S.skills, g = GUARDS.find(x => x.id === k.guard && S.lv >= x.lv);
    return { slots: k.slots, guard: g ? g.id : null, tier: id => k.own[id] || 1 };
  }
  if (!u.kit) u.kit = defaultKit(u.lv);
  return u.kit;
}
// bộ chiêu cho đối thủ máy: chọn ngẫu nhiên trong các chiêu hợp cấp
export function defaultKit(lv, random = false) {
  let pool = SKILLS.filter(s => (s.lv ? lv >= s.lv : lv >= 10)).map(s => s.id);
  if (random) pool = pool.sort(() => Math.random() - 0.5);
  const slots = pool.slice(0, 4); while (slots.length < 4) slots.push(null);
  return { slots, guard: lv >= 12 ? 'kimquang' : null, tier: () => 1 };
}
export function ultOf(slots) {
  const cnt = {};
  slots.forEach((id, i) => { const s = SKILL_BY[id]; if (s) cnt[s.el] = (cnt[s.el] || 0) + 4 - i * 0.1; });
  const best = Object.keys(cnt).filter(e => ULTS[e]).sort((a, b) => cnt[b] - cnt[a])[0];
  return best || 'kiem';
}

// ======================================================================
// THI TRIỂN
// ======================================================================
// slot: 0..3 | 'guard' | 'ult'
// bấm sớm một chút (đang ra chiêu khác, đang lướt, sắp hồi xong) thì chiêu được nhớ lại và tự ra ngay khi có thể
const BUF_T = 0.35;
function waitCd(u, slot, cd) { if (u.isPlayer && cd > 0 && cd < BUF_T) u.buf = { slot, t: BUF_T }; return false; }
function tickBuf(g, u, dt) {
  const b = u.buf; if (!b) return;
  if (u.dead || g.auto || u.fly || g.med || (b.t -= dt) <= 0) { u.buf = null; return; }
  if (!g.canAct(u) || u.wind) return;
  const left = b.t; castSlot(g, u, b.slot);
  if (u.buf) u.buf.t = left; // vẫn chưa ra được: giữ nguyên hạn chờ cũ
}
export function castSlot(g, u, slot) {
  if (!u) return false;
  if (!g.canAct(u)) { if (u.isPlayer && !u.dead && !g.auto) u.buf = { slot, t: BUF_T }; return false; }
  u.buf = null;
  const kit = kitOf(u);
  u.cds ||= {}; u.links ||= {};
  const spell = u.st.skill || 0;
  if (slot === 'ult') {
    if ((u.qi || 0) < QI_MAX) { if (u.isPlayer) emit('toast', 'Khí tổ hợp chưa đầy: hãy kích nổ phản ứng ngũ hành'); return false; }
    const el = ultOf(kit.slots), U = ULTS[el];
    if (wind(g, u, slot, 'ult:' + el, 16)) return true;
    u.qi = 0;
    aim(g, u, 16);
    const ctx = mkCtx(g, u, U.mul * (1 + spell / 100), el, 16);
    ULT[el](g, u, ctx); raChieu(g, u, 'ult:' + el);
    if (u.isPlayer) vib('ult');
    g.text(u.root.position, U.n, 'ult', u.h + 1.1, ELEM[el].css);
    if (u.isPlayer) g.netFx('sk', { id: 'ult:' + el, ...pos(ctx) });
    return true;
  }
  if (slot === 'guard') {
    const id = kit.guard, G = GUARDS.find(x => x.id === id);
    if (!G) { if (u.isPlayer) emit('toast', `${GUARDS[0].n} mở ở cấp ${GUARDS[0].lv}`); return false; }
    if ((u.cds[id] || 0) > 0) return waitCd(u, slot, u.cds[id]);
    if (u.mp < G.mp) { if (u.isPlayer) emit('toast', 'Không đủ linh lực'); return false; }
    u.mp -= G.mp; u.cds[id] = G.cd * (1 - (u.st.cdr || 0) / 100); u.atkT = -1;
    if (u.isPlayer) track('skills');
    GUARD[id](g, u, mkCtx(g, u, G.mul * (1 + spell / 100), G.el || null, 4, G.p)); raChieu(g, u, 'guard:' + id);
    if (u.isPlayer) g.netFx('sk', { id: 'guard:' + id });
    return true;
  }
  const id = kit.slots[slot];
  const sk = SKILL_BY[id];
  if (!sk) { if (u.isPlayer) emit('toast', 'Ô chiêu trống: mở Tâm pháp để gắn chiêu'); return false; }
  // chiêu nối đang sáng: không tốn hồi chiêu, không tốn linh lực
  if (u.links[id] > 0 && sk.link) {
    if (wind(g, u, slot, 'link:' + sk.link.to, 14)) { u.links[id] += 0.8; return true; }
    delete u.links[id]; (u.linkCd ||= {})[id] = LINK_CD[sk.link.after]; // nghỉ một lúc mới sáng lại, để chiêu nối không tự nuôi nhau
    const L = LINKS[sk.link.to];
    u.atkT = -1;
    aim(g, u, 14);
    const ctx = mkCtx(g, u, L.mul * (1 + spell / 100) * tierMul(kit, id), L.el, 14, L.p);
    LINK[sk.link.to](g, u, ctx); raChieu(g, u, 'link:' + sk.link.to);
    u.qi = Math.min(QI_MAX, (u.qi || 0) + 5);
    if (ctx.t) addBreak(g, ctx.t, BREAK.link);
    g.text(u.root.position, L.n, 'link', u.h + 0.9, ELEM[L.el].css);
    g.shake = Math.max(g.shake, u.isPlayer ? 0.25 : 0);
    if (u.isPlayer) g.netFx('sk', { id: 'link:' + sk.link.to, ...pos(ctx) });
    emit('linkCast', sk.link.to);
    return true;
  }
  if ((u.cds[id] || 0) > 0) return waitCd(u, slot, u.cds[id]);
  if (u.mp < sk.mp) { if (u.isPlayer) emit('toast', 'Không đủ linh lực'); return false; }
  if (wind(g, u, slot, id, sk.rng + 2)) return true;
  u.mp -= sk.mp; u.cds[id] = sk.cd * (1 - (u.st.cdr || 0) / 100);
  u.atkT = -1;
  if (u.isPlayer) track('skills');
  aim(g, u, sk.rng + 2);
  const ctx = mkCtx(g, u, sk.mul * (g.duel && sk.p.duel || 1) * (1 + spell / 100) * tierMul(kit, id), sk.el, sk.rng, paramsOf(g, kit, sk)); ctx.id = id;
  CAST[id](g, u, ctx); raChieu(g, u, id);
  if (u.isPlayer) g.netFx('sk', { id, ...pos(ctx) });
  return true;
}
// luận kiếm dùng dạng gốc của chiêu, để vùng báo trước luôn đúng với chỗ trúng đòn
const paramsOf = (g, kit, sk) => skillParams(sk, g.duel || !kit.tier ? 1 : kit.tier(sk.id));
const tierMul = (kit, id) => 1 + TIER_MUL * ((kit.tier ? kit.tier(id) : 1) - 1);
const pos = ctx => ({ x: +ctx.c.x.toFixed(2), z: +ctx.c.z.toFixed(2) });
function aim(g, u, range) {
  if (u.wound) { u.yaw = u.wound.yaw; u._tgt = u.wound.tgt; return; } // đã khoá hướng lúc vận công
  const t = g.softTarget(u, range);
  if (t) u.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
  u._tgt = t;
}
function mkCtx(g, u, mul, el, range, p = {}) {
  const t = u._tgt;
  if (u.wound) return { mul: mul * 1.5, el, t, p, c: u.wound.c.clone(), cos: false, locked: true };
  const c = t ? t.pos.clone() : u.pos.clone().addScaledVector(fwd(u.yaw), Math.min(range, 7));
  return { mul, el, t, c, p, cos: false };
}
// đối thủ trực tuyến: chỉ vẽ hiệu ứng, không gây sát thương
// chiêu đã báo trước thì khó trúng hơn, nên trúng được thì mạnh gấp rưỡi (mkCtx)
// ---------- luận kiếm: vận công rồi mới ra chiêu, vùng trúng đòn hiện trước cho đối thủ thấy ----------
// hình vùng: self = quanh người, at = chỗ nhắm, line = dải thẳng [dài, rộng]; thêm giây = đòn còn rơi sau khi ra chiêu
const ZONES_D = {
  kiemkhi: ['line', 14, 3.2], vankiem: ['at', 3.8, 0, 0.7], tuloi: ['line', 11.5, 2], hanbang: ['self', 4.7], toanphong: ['self', 3.7, 0, 0.6], lietdiem: ['at', 3.2, 0, 0.42], loidon: ['line', 10, 4], hoalong: ['fan', 11.5, 2], phongdon: ['line', 9, 4.4], suongtoa: ['at', 4.2],
  'link:tamlien': ['fan', 14, 3.2, 0, 0.38], 'link:loidinh': ['at', 3.2, 0, 0.1], 'link:bangphong': ['self', 6.2], 'link:longviem': ['at', 4.2, 0, 0.25], 'link:phonganh': ['at', 3.4, 0, 0.3], 'link:phongthang': ['self', 4.7],
  thienloi: ['at', 2.4, 0, 1.6], xichviem: ['fan', 7, 2.6, 1.05, 0.3], bangxuyen: ['line', 12.5, 3.6, 0.4], phongnhan: ['fan', 9.6, 2.4, 1.1, 0.35], ngukiem: ['at', 2.4, 0, 2],
  'link:cukiem': ['at', 3.6, 0, 0.42], 'link:hoahoan': ['self', 6.6, 0, 0.5], 'link:loianh': ['at', 3], 'link:bangliet': ['at', 5.4, 0, 0.35],
  'ult:kiem': ['self', 7.4, 0, 0.8], 'ult:loi': ['at', 2.6], 'ult:bang': ['self', 8, 0, 0.6], 'ult:hoa': ['line', 17, 5.4, 0.3], 'ult:phong': ['self', 5.2, 0, 0.6], tia: ['at', 2.6],
};
export const windOf = id => id === 'ult:loi' ? 0.2 : id.startsWith('ult:') ? 0.6 : 0.42;
// thời gian vận công nhân với hệ số này: q = lực chiến của mình chia cho đối thủ
export const quickOf = q => Math.min(1.35, Math.max(0.28, Math.pow(q > 0 ? q : 1, -1.6)));
export function duelMark(g, u, id, c, yaw, T, W) {
  const Z = Object.prototype.hasOwnProperty.call(ZONES_D, id) && ZONES_D[id]; if (!Z) return; const [kind, a, b, ex = 0, off = 0.24] = Z, mine = u.isPlayer, col = mine ? 0x2fb4e0 : 0xf01818, gy = g.gy, all = T + ex, sideOf = o => o.team === u.team;
  const L = kind === 'line' || kind === 'fan', yaws = kind === 'fan' ? [yaw - off, yaw, yaw + off] : [yaw], from = () => kind === 'at' ? c : u.pos;
  yaws.forEach((y, i) => {
    const m = L ? warnLine(col, gy, u.pos.x, u.pos.z, y, a, b, true) : warnDisc(col, gy, from().x, from().z, a, true), U = m.material.uniforms, sn = Math.sin(y), cs = Math.cos(y), o0 = u.pos.clone(); g.scene.add(m); // sàn đấu sáng màu: vẽ đè hẳn lên chứ không cộng sáng
   
    const inside = o => { if (!L) return d2(o.pos, from()) < a + o.r * 0.6; const dx = o.pos.x - o0.x, dz = o.pos.z - o0.z, q = dx * sn + dz * cs; return q > -0.5 && q < a && Math.abs(dx * cs - dz * sn) < b / 2 + o.r * 0.6; };
    g.fx.push({ kind: 'x', mesh: m, t: 0,
      danger(o) { if (sideOf(o) || this.off || this.t < T - 0.24 || this.t > all || !inside(o)) return null; this.gut ??= Math.random() < (o.isPlayer ? 0.35 : 0.25); if (!this.gut) return null; if (L) { const s = (o.pos.x - o0.x) * cs - (o.pos.z - o0.z) * sn >= 0 ? 1 : -1; return new V3(cs * s, 0, -sn * s); } const v = new V3(o.pos.x - from().x, 0, o.pos.z - from().z); return v.lengthSq() < 0.05 ? new V3(1, 0, 0) : v.normalize(); },
      upd: f => { if (W && W.off || u.dead) f.off = true; if (f.off) return true; if (f.t < T && (L || kind === 'self')) { if (Math.hypot(u.pos.x - o0.x, u.pos.z - o0.z) > 0.05) { o0.copy(u.pos); L ? m.place(o0.x, o0.z, y) : m.place(o0.x, o0.z); } } else if (kind === 'self' && ex && id !== 'ult:kiem' && id !== 'ult:bang') m.place(u.pos.x, u.pos.z); U.uK.value = Math.min(1, f.t / T); U.uT.value = f.t; U.uOp.value = Math.min(1, f.t * 12) * (mine ? 0.5 : 1.4) * (f.t > T ? Math.max(0, 1 - (f.t - T) / (ex + 0.12)) : 1); return f.t >= all + 0.1; } });
  });
}
function wind(g, u, slot, id, range) {
  if (!g.duel || u.remote || u.wound) return false; aim(g, u, range); const ctx = mkCtx(g, u, 0, null, range), T = windOf(id) * (u.quick || 1);
  const w = u.wind = { slot, id, t: T, c: ctx.c, yaw: u.yaw, tgt: ctx.t }; u.castT = T + 0.05; u.atkT = -1;
  if (id !== 'ult:loi') duelMark(g, u, id, w.c, w.yaw, T, w); // sét tuyệt kỹ tự báo từng tia
  if (u.isPlayer) { g.netFx('warn', { id, x: +w.c.x.toFixed(2), z: +w.c.z.toFixed(2), y: +w.yaw.toFixed(2), t: +T.toFixed(2) }); sfx('whoosh', 0.7); } else if (d2(u.pos, g.player.pos) < 22) sfx('whoosh', 0.8);
  return true;
}
// lướt giữa lúc vận công thì huỷ chiêu, chiêu đó phải chờ một nhịp mới dùng lại được
export function unwind(g, u) { const w = u.wind; if (!w) return; w.off = true; u.wind = null; u.castT = 0; if (!w.id.includes(':')) u.cds[w.id] = Math.max(u.cds[w.id] || 0, 1.2); if (u.isPlayer) g.netFx('warnoff'); }
export function tickWind(g, u, dt, held) {
  if (u.buf) tickBuf(g, u, dt);
  const w = u.wind; if (!w) return; if (u.dead || held || !g.duel || g.duel.over) { unwind(g, u); return; }
  u.yaw = w.yaw; if ((w.t -= dt) > 0) return; u.wind = null; u.castT = 0; u.wound = w; try { castSlot(g, u, w.slot); } finally { u.wound = null; }
}
export function castFx(g, u, m) {
  const id = String(m.id || '');
  const c = new V3(+m.x || u.pos.x, 0, +m.z || u.pos.z);
  if (Number.isFinite(+m.x)) u.yaw = Math.atan2(c.x - u.pos.x, c.z - u.pos.z) || u.yaw;
  const ctx = { mul: 0, el: null, t: null, c, p: {}, cos: true };
  const [kind, key] = id.includes(':') ? id.split(':') : ['sk', id];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (kind === 'sk' && has(CAST, key)) { ctx.el = SKILL_BY[key].el; ctx.p = skillParams(SKILL_BY[key]); CAST[key](g, u, ctx); }
  else if (kind === 'link' && has(LINK, key)) { ctx.el = LINKS[key].el; ctx.p = LINKS[key].p || {}; LINK[key](g, u, ctx); }
  else if (kind === 'ult' && has(ULT, key)) { ctx.el = key; ULT[key](g, u, ctx); }
  else if (kind === 'guard' && has(GUARD, key)) { const G = GUARDS.find(x => x.id === key); ctx.el = G.el || null; ctx.p = G.p; GUARD[key](g, u, ctx); }
  else return;
  raChieu(g, u, kind === 'sk' ? key : id);
}

// gây sát thương mang hệ (bỏ qua nếu chỉ là hiệu ứng)
function hit(g, u, o, ctx, mul = ctx.mul, opt = {}) {
  if (ctx.cos || !o || o.dead) return 0;
  return g.damage(u, o, mul, { el: ctx.el, ...opt });
}
const foesNear = (g, u, c, r) => g.foes(u).filter(o => d2(o.pos, c) < r + o.r * 0.6);

// ======================================================================
// HIỆU ỨNG DÙNG CHUNG
// ======================================================================
function fx(g, mesh, upd, own = false) {
  if (mesh) g.scene.add(mesh);
  g.fx.push({ kind: 'x', mesh: mesh || new THREE.Object3D(), t: 0, upd, own });
}
const ra = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3); // bung nhanh rồi chậm dần
const nay = k => k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // vọt quá một chút rồi về
// Năm món tạo lực (chỉ bậc Vừa và Cao, mỗi món một lệnh vẽ). LUC_MAX: trần chung trên màn hình, đông chiêu quá thì món mới bị bỏ
const LUC_MAX = 14;
function luc(g, make, upd, own = false) {
  if (!rich()) return null; let n = 0; for (const f of g.fx) if (f.luc) n++; if (n >= LUC_MAX) return null;
  const m = make(); fx(g, m, upd(m, m.material.uniforms), own); g.fx[g.fx.length - 1].luc = true; return m;
}
const chay = (N, dur) => f => { N.uK.value = Math.min(1, f.t / dur); return f.t >= dur; };
const cao = (g, c, h) => new V3(c.x, g.ground(c.x, c.z) + h, c.z);
// lóe nổ tại điểm p
const loe = (g, p, col, r, dur = 0.4, kind = undefined) => luc(g, () => loeMesh(col, kind), (m, N) => { m.position.copy(p); m.scale.setScalar(r); N.uOp.value = S.set.calm ? 0.45 : 1; N.uH.value = Math.max(0.3, p.y - g.ground(p.x, p.z)); return chay(N, dur); });
// lưới ôm theo mặt đất, để vết lớn không bị gò cao che mất
function omDat(g, c, r, len, yaw) { const q = new THREE.PlaneGeometry(2, 2, Math.min(8, Math.ceil(r * 1.5)), Math.min(14, Math.ceil(len * 1.5))).rotateX(-Math.PI / 2), P = q.attributes.position, y0 = g.ground(c.x, c.z), sn = Math.sin(yaw), cs = Math.cos(yaw); for (let i = 0; i < P.count; i++) { const x = P.getX(i) * r, z = P.getZ(i) * len; P.setY(i, g.ground(c.x + x * cs + z * sn, c.z - x * sn + z * cs) - y0 + 0.02); } return q; }
// vết trên đất; len và yaw: kéo dài theo một hướng
const vet = (g, c, col, r, dur = 1.3, kind = undefined, len = r, yaw = rnd(0, 6.28)) => luc(g, () => vetMesh(col, kind), (m, N) => { m.position.copy(cao(g, c, 0.05)); m.scale.set(r, 1, len); m.rotation.y = yaw; if (Math.max(r, len) > 1.6) m.geometry = omDat(g, c, r, len, yaw); return chay(N, dur); }, Math.max(r, len) > 1.6);
// tường sóng quét từ r0 ra r
const tuong = (g, c, col, r, h, dur = 0.45, kind = undefined, r0 = 0.35) => luc(g, () => tuongMesh(col, kind), (m, N) => { m.position.copy(cao(g, c, 0)); m.rotation.y = rnd(0, 6.28); const k = chay(N, dur); return f => { const e = ra(f.t / dur), q = r * (r0 + (1 - r0) * e); m.scale.set(q, h * (0.45 + 0.55 * ra(f.t / dur * 2.5)), q); return k(f); }; });
// mảnh văng: spd là sức ném
const vang = (g, c, col, spd = 6, dur = 1, kind = undefined) => luc(g, () => vangMesh(col, kind), (m, N) => { m.position.copy(cao(g, c, 0)); N.uV.value = spd; N.uL.value = dur; return f => { N.uK.value = f.t; return f.t >= dur; }; });
// đuôi phóng nối từ điểm sau tới điểm trước; at(f) trả [trước, sau] hoặc null khi xong
const duoi = (g, col, w, at, fade = 0.2, kind = undefined) => luc(g, () => duoiMesh(col, kind), (m, N) => { let end = 0; m.visible = false; return (f, dt) => { const q = end ? null : at(f); if (q) { const l = q[0].distanceTo(q[1]); m.visible = l > 0.3; m.position.copy(q[0]); if (l > 0.3) m.lookAt(_p.copy(q[0]).multiplyScalar(2).sub(q[1])); m.scale.set(w, w, l); return false; } end += dt; N.uK.value = Math.min(1, end / fade); return end >= fade; }; });
// cột khí của tuyệt kỹ: bậc nhẹ vẫn dùng cột cũ
function cot(g, c, col, dur, r) { if (!luc(g, () => cotMesh(col), (m, N) => { m.position.copy(cao(g, c, 0)); const k = chay(N, dur); return f => { const q = f.t / dur, w = r * (0.35 + 0.65 * nay(Math.min(1, q * 5))) * (1 - 0.8 * Math.pow(Math.max(0, q - 0.55) / 0.45, 2)); m.scale.set(w, 1, w); return k(f); }; })) g.pillar(c, col, dur, r); }
// tia điện gấp khúc giữa hai điểm
function arc(g, a, b, col, dur = 0.22) {
  const pts = [], n = 7;
  for (let i = 0; i <= n; i++) {
    const k = i / n, j = i === 0 || i === n ? 0 : 0.45;
    pts.push(new V3(a.x + (b.x - a.x) * k + rnd(-j, j), a.y + (b.y - a.y) * k + rnd(-j, j), a.z + (b.z - a.z) * k + rnd(-j, j)));
  }
  const line = boltMesh(pts, col, 0.07);
  fx(g, line, (f, dt) => { const k = f.t / dur; f.mesh.material.opacity = (1 - k * k) * (rich() && !S.set.calm && k > 0.2 ? 0.55 + 0.45 * Math.sign(Math.sin(f.t * 130)) : 1); return f.t >= dur; }, true);
}
// tinh thể băng: gốc xanh thẳm, ngọn trắng. Bậc Vừa và Cao: thân lăng trụ sáu cạnh vát ngọn lệch; bậc nhẹ: chóp năm cạnh bỏ đáy
const spikeGeo = () => once('spike' + rich(), () => {
  const R = rich(), n = R ? 6 : 5, S = R ? [[0, 0.24], [0.95, 0.3], [1.7, 0]] : [[0, 0.3], [1.7, 0]], P = [], C = [], A = new THREE.Color(0x1f86c8), B = new THREE.Color(0xf2fdff), c = new THREE.Color();
  const at = (i, j) => { const a = i / n * Math.PI * 2, [y, r] = S[j], w = R && j === 1 ? 1 + 0.14 * Math.cos(i * 2.4) : 1; return r ? [Math.cos(a) * r * w, y + (R && j === 1 ? 0.13 * Math.sin(i * 1.7) : 0), Math.sin(a) * r * w] : [R ? 0.07 : 0, y, 0]; };
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const q = [at(i, j), at(i, j + 1), at((i + 1) % n, j), at((i + 1) % n, j + 1)]; for (const k of S[j + 1][1] ? [0, 1, 2, 2, 1, 3] : [0, 1, 2]) { P.push(...q[k]); c.copy(A).lerp(B, Math.pow(q[k][1] / 1.7, 1.3)); C.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
});
// chất băng: viền trong sáng, ánh lấp lánh; bậc Thấp bỏ qua
const iceMat = o => { const m = patch(new THREE.MeshToonMaterial({ transparent: true, ...o }), { gloss: 0.9 }), f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if (uDet > 0.0) { float fr = 1.0 - abs(dot(normal, normalize(vViewPosition))); outgoingLight += vec3(0.35, 0.85, 1.25) * pow(fr, 2.5) * 0.9; float sp = vkNoise(vkWP.xz * 9.0 + vkWP.y * 7.0); outgoingLight += vec3(1.6) * smoothstep(0.86, 0.95, sp) * (0.5 + 0.5 * sin(uTime * 7.0 + sp * 90.0)); }
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => k + 'ice'; return m; };
// gai băng: cả cụm là một lưới nhân bản, vẽ bằng một lệnh. at(i) trả về { x, z, d, s }: chỗ mọc (so với c), trễ, cỡ
const SPIKE_N = 40, _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
const spikePool = [];
function spikeMesh() {
  let m = spikePool.pop();
  if (!m) {
    const mat = iceMat({ color: 0xffffff, vertexColors: true, emissive: 0x0d4a70 }); mat.__keep = true;
    m = new THREE.InstancedMesh(spikeGeo(), mat, SPIKE_N); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.userData.free = () => { if (m.__idle) return; m.__idle = true; if (spikePool.length < 12) spikePool.push(m); else { m.dispose(); mat.dispose(); } };
  }
  m.__idle = false; m.visible = true; m.geometry = spikeGeo(); m.material.opacity = 0.92; return m;
}
function spikes(g, c, n, at, hold = 0.65) {
  n = Math.min(n, SPIKE_N);
  const mesh = spikeMesh(), y0 = g.ground(c.x, c.z), list = []; let end = 0;
  mesh.position.set(c.x, y0, c.z); mesh.count = n;
  for (let i = 0; i < n; i++) {
    const a = at(i), o = { x: a.x, z: a.z, y: g.ground(c.x + a.x, c.z + a.z) - y0 - 0.1, d: a.d || 0, s: a.s || 1, h: rnd(0.7, 1.3) * (a.s || 1), q: new THREE.Quaternion().setFromEuler(_e.set(rnd(-0.35, 0.35), rnd(0, 6), rnd(-0.35, 0.35))) };
    list.push(o); end = Math.max(end, o.d);
  }
  const T = hold + 0.3 + end;
  const lay = t0 => {
    for (let i = 0; i < n; i++) {
      const o = list[i], t = t0 - o.d, k = t < 0 ? 0.001 : t < 0.18 ? Math.max(0.001, nay(t / 0.18)) : t < hold ? 1 : Math.max(0.001, 1 - (t - hold) / 0.3);
      mesh.setMatrixAt(i, _m4.compose(_p.set(o.x, o.y, o.z), o.q, _s.set(t < 0 ? 0.001 : o.s * (0.55 + 0.45 * Math.min(1, k)), o.h * k, t < 0 ? 0.001 : o.s * (0.55 + 0.45 * Math.min(1, k)))));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  lay(0);
  fx(g, mesh, f => { lay(f.t); mesh.material.opacity = 0.92 * Math.min(1, Math.max(0, (T + 0.1 - f.t) / 0.3)); return f.t > T; });
}
// một vòng gai băng mọc lên rồi lún xuống
function iceSpikes(g, c, n, r0, r1, big = 1) {
  spikes(g, c, n, i => { const a = i / n * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(r0, r1); return { x: Math.cos(a) * r, z: Math.sin(a) * r, d: rnd(0, 0.04) + 0.1 * r / r1, s: big }; });
  g.parts.emit(c.x, g.ground(c.x, c.z) + 0.4, c.z, { n: 30 * big, col: 0xbfefff, col2: 0xffffff, spd: 6 * big, life: 0.6, size: 0.3, flat: true });
}
// lốc xoáy: hai lớp trụ xoắn quay ngược chiều
function whirlMat(col) {
  return pooled('whirl', () => new THREE.ShaderMaterial({
    ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 }, uOp: { value: 1 }, uDet: U.uDet },
    vertexShader: `uniform float uT, uDet; varying vec2 vUv; varying float vF, vZ; void main(){ vUv = uv; vec3 p = position; vF = 1.0;
      if (uDet > 0.0) { p.xz *= 1.0 + 0.1 * sin(p.y * 9.0 - uT * 7.0); p.x += sin(p.y * 4.0 + uT * 5.0) * 0.1 * p.y; }
      vec4 mv = modelViewMatrix * vec4(p, 1.0); if (uDet > 0.0) vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uT, uOp, uDet; varying vec2 vUv; varying float vF, vZ; ${NOISE}
      void main(){ float m = max(uC.r, max(uC.g, uC.b)); vec3 d = mix(uC, uC * uC / max(m, 0.05), 0.75), c = d * 1.7; float a, y = vUv.y, fade = sin(y * 3.14159) * (0.4 + 0.6 * y);
        if (uDet > 0.0) { // dải gió xoắn: sợi mảnh kéo dài theo chiều quay, mép tua rua, lõi sáng
          float x = vUv.x * 8.0, w = x + y * 5.0 - uT * 9.0, n = vkNoise(vec2(mod(w, 8.0), y * 7.0)), l = vkNoise(vec2(mod(w * 2.0, 16.0), y * 24.0 + uT * 2.0));
          float s = fract(vUv.x * 2.0 + y * 1.5 - uT * 2.6 + n * 0.18), band = smoothstep(0.0, 0.45, s) * smoothstep(0.85, 0.5, s), th = smoothstep(0.55, 0.9, l);
          fade = smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.55, y + n * 0.25); a = (band * (0.2 + 0.5 * l) + th * 0.3) * fade * smoothstep(0.0, 0.5, vF) * (gl_FrontFacing ? 0.6 : 1.0) * smoothstep(1.5, 5.0, vZ); c = mix(d * 1.15, uC * 1.25 + 0.05, smoothstep(0.55, 1.0, band * l + th * 0.3));
        } else { float s = fract(vUv.x * 3.0 + y * 1.6 - uT * 2.8); a = smoothstep(0.0, 0.25, s) * smoothstep(0.75, 0.35, s) * fade * 0.75; }
        a = min(a * uOp, 1.0); gl_FragColor = vec4(c * a, a * 0.6); }`,
  }), m => { const U = m.uniforms; U.uC.value.set(col); U.uT.value = 0; U.uOp.value = 0; });
}
const whirlGeo = () => once('whirl', () => { const c = new THREE.CylinderGeometry(1, 0.45, 1, 28, 4, true); c.translate(0, 0.5, 0); return c; });
function whirl(g, follow, c, col, dur, r, h, upd) {
  const grp = new THREE.Group();
  const m1 = whirlMat(col), m2 = whirlMat(rich() ? new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.35) : 0xffffff);
  const a = new THREE.Mesh(whirlGeo(), m1), b = new THREE.Mesh(whirlGeo(), m2);
  a.scale.set(r, h, r); b.scale.set(r * 0.72, h * 0.85, r * 0.72);
  grp.add(a, b); grp.position.set(c.x, g.ground(c.x, c.z), c.z);
  let tick = 0;
  fx(g, grp, (f, dt) => {
    if (follow && !follow.dead) grp.position.copy(follow.pos);
    a.rotation.y += dt * 9; b.rotation.y -= dt * 12;
    const e = ra(f.t / 0.28), z = Math.max(0, 1 - (dur - f.t) / 0.25), q = r * (0.3 + 0.7 * e) * (1 + 0.3 * z), y = h * (0.25 + 0.75 * e) * (1 + 0.15 * z); // cuộn lên từ hẹp tới rộng, lúc tan thì bung ra
    a.scale.set(q, y, q); b.scale.set(q * 0.72, y * 0.85, q * 0.72);
    m1.uniforms.uT.value = m2.uniforms.uT.value = f.t;
    const op = Math.min(1, f.t * 6) * Math.min(1, (dur - f.t) * 4) * (rich() ? Math.min(1, 3 / r) : 1); // lốc to thì loãng bớt để còn thấy người bên trong
    m1.uniforms.uOp.value = op; m2.uniforms.uOp.value = op * 0.45;
    if (Math.random() < 0.7) g.parts.emit(grp.position.x + rnd(-r, r), grp.position.y + rnd(0.2, h), grp.position.z + rnd(-r, r), { n: 1, col, spd: 2, life: 0.4, size: 0.3, grav: -2, up: 1 });
    tick -= dt;
    if (upd && tick <= 0 && f.t < dur - 0.1) { tick = upd.every; upd.fn(grp.position); }
    return f.t >= dur;
  });
}
// trận pháp dưới đất, giữ trong dur giây
function sigil(g, c, col, size, dur, spin = 1, kind = undefined) {
  const sg = sigilMesh(col, size, kind); sg.position.set(c.x, g.ground(c.x, c.z) + 0.07, c.z);
  g.scene.add(sg); g.fx.push({ kind: 'sigil', mesh: sg, t: 0, dur, spin });
}
// sóng xung kích: bậc Vừa và Cao có hoa văn theo hệ, cùng cỡ, cùng thời gian và cùng một lệnh vẽ với vòng cũ
function ring(g, c, col, r, dur = 0.5, kind = undefined) {
  if (!rich()) { const m = new THREE.Mesh(once('ring', () => { const q = new THREE.RingGeometry(0.6, 0.95, 32); q.rotateX(-Math.PI / 2); return q; }), addMat(col, 0.9)); m.position.copy(cao(g, c, 0.1)); m.scale.setScalar(0.3); fx(g, m, f => { const k = Math.min(1, f.t / dur); m.scale.setScalar(0.3 + ra(k) * r); m.material.opacity = 0.9 * (1 - k); return k >= 1; }); return; }
  const m = shockMesh(col, kind), N = m.material.uniforms, a0 = col === 0xffffff ? 0.5 : 1; m.position.set(c.x, g.ground(c.x, c.z) + 0.1, c.z); m.rotation.y = rnd(0, 6.28); m.scale.setScalar(0.3); N.uOp.value = a0;
  fx(g, m, f => { const k = Math.min(1, f.t / dur); m.scale.setScalar(0.3 + ra(k) * r); N.uK.value = k; N.uOp.value = a0 * (1 - k * k); return k >= 1; });
}
// mặt đất nhuộm hệ trong lúc chiêu còn tác dụng (chỉ bậc Vừa và Cao)
function field(g, c, col, r, dur) {
  if (!rich()) return;
  const m = shockMesh(col, kindOf(col), 1), N = m.material.uniforms; m.position.set(c.x, g.ground(c.x, c.z) + 0.05, c.z); N.uOp.value = 0;
  fx(g, m, f => { const k = Math.min(1, f.t * 5); m.scale.setScalar(r * (0.5 + 0.5 * k) / 0.95); N.uOp.value = 0.75 * k * Math.min(1, Math.max(0, dur - f.t) * 4); return f.t >= dur; });
}

// hỏa phù vẽ bằng canvas
const talismanTex = () => once('tal', () => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const L = x.createLinearGradient(0, 0, 64, 128); L.addColorStop(0, '#ffe79a'); L.addColorStop(1, '#efb84e'); x.fillStyle = L; x.fillRect(0, 0, 64, 128);
  x.strokeStyle = x.fillStyle = '#b3201a'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 3; x.strokeRect(4.5, 4.5, 55, 119); x.lineWidth = 1.2; x.strokeRect(9, 9, 46, 110);
  // nét bùa liền mạch: ba chấm, khung sắc lệnh, thân xoắn
  for (const d of [-10, 0, 10]) { x.beginPath(); x.arc(32 + d, 17, 2.6, 0, 7); x.fill(); }
  x.lineWidth = 3.4; x.beginPath(); x.moveTo(16, 28); x.lineTo(48, 28); x.moveTo(32, 23); x.lineTo(32, 50); x.moveTo(20, 38); x.quadraticCurveTo(18, 48, 13, 51); x.moveTo(44, 38); x.quadraticCurveTo(46, 48, 51, 51); x.stroke();
  x.lineWidth = 2.8; x.beginPath(); x.moveTo(32, 54); for (let i = 1; i <= 40; i++) { const k = i / 40; x.lineTo(32 + Math.sin(k * 15) * 14 * (1 - k * 0.55), 54 + k * 48); } x.lineTo(32, 113); x.stroke();
  return new THREE.CanvasTexture(c);
});

const talisman = () => new THREE.Mesh(once('talG', () => new THREE.PlaneGeometry(0.42, 0.84)), pooled('tal', () => new THREE.MeshBasicMaterial({ map: talismanTex(), side: THREE.DoubleSide, transparent: true }), m => { m.opacity = 1; }));

// kiếm khí: lóe ở mũi kiếm, đuôi khí bám theo tới khi tan
function duoiKiem(g, u, w, size) {
  if (!w || !rich()) return; const c = u.isPlayer ? g.weaponGlow() : u.glowCol || 0xff8a8a, o = w.mesh.position.clone();
  loe(g, o, c, 1.5 * size, 0.24, 0); duoi(g, c, 0.7 * size, f => g.projs.includes(w) && f.t < 1.6 ? [w.mesh.position, _s.copy(w.vel).setLength(-Math.min(3.2, 0.1 + o.distanceTo(w.mesh.position) * 0.6)).add(w.mesh.position)] : null, 0.15, 0);
}
// vệt lướt nối chỗ đứng cũ với người, tan ngay sau khi dừng
function luot(g, u, col, p0, T, w) { const a = p0.clone(), b = new V3(); a.y += 1; loe(g, a, col, 1.5, 0.28); duoi(g, col, w, f => f.t >= T ? null : [b.set(u.pos.x, u.pos.y + 1, u.pos.z), a], 0.25); }
// luồng khí quét mặt đất, bám theo người
function theo(g, u, col, r, T) { luc(g, () => shockMesh(col, kindOf(col), 1), (m, N) => { N.uOp.value = 0; return f => { m.position.copy(cao(g, u.pos, 0.06)); m.scale.setScalar(r * (0.4 + 0.6 * ra(f.t * 3))); N.uOp.value = 0.6 * Math.min(1, f.t * 5) * Math.min(1, Math.max(0, T - f.t) * 4); return f.t >= T; }; }); }

// ======================================================================
// CHIÊU THƯỜNG
// ======================================================================
const CAST = {
  kiemkhi(g, u, ctx) {
    u.castT = 0.32; u.state.mode = 'atk'; u.combo = 2; u.atkT = 0; u.atkDur = 0.32; u.hitDone = true;
    g.wave(u, ctx.mul, ctx.p.size, ctx.cos, 'kiem');
    const w = g.projs[g.projs.length - 1];
    duoiKiem(g, u, w, ctx.p.size);
    if (!ctx.p.back) return; // bay hết tầm thì quay đầu
    later(g, 0.5, () => { if (!g.projs.includes(w)) return; w.vel.negate(); w.mesh.rotation.y += Math.PI; w.hit.clear(); w.mul *= ctx.p.back; w.life = 0.6; });
  },
  vankiem(g, u, ctx) {
    u.castT = 0.6;
    g.swordRain(u, ctx.c, ctx.mul, ctx.cos, { el: 'kiem', n: ctx.p.n, r: ctx.p.r, aim: ctx.p.aim });
    if (rich()) { const c = ctx.c.clone(); later(g, 0.47, () => { vet(g, c, ELEM.kiem.c, ctx.p.r, 1.5); tuong(g, c, ELEM.kiem.c, ctx.p.r + 0.6, 1.5, 0.5); }); }
  },
  tuloi(g, u, ctx) {
    u.castT = 0.35;
    const col = ELEM.loi.c, dir = fwd(u.yaw);
    const orb = new THREE.Group();
    orb.add(new THREE.Mesh(once('orbB', () => new THREE.SphereGeometry(0.42, 14, 10)), rich() ? plasmaMat(col) : addMat(col, 0.75))); if (rich()) orb.children[0].scale.setScalar(1.6);
    orb.add(new THREE.Mesh(once('orbS', () => new THREE.SphereGeometry(0.2, 10, 8)), addMat(0xffffff, 1)));
    orb.position.copy(u.pos).addScaledVector(dir, 1.1); orb.position.y += 1.1;
    const vel = dir.clone().multiplyScalar(19), P = ctx.p, home = ctx.cos || ctx.locked ? null : ctx.t;
    let boom = false; loe(g, orb.position, col, 0.9, 0.22); duoi(g, col, 0.42, () => boom ? null : [orb.position, _s.copy(vel).setLength(-Math.min(2.6, 0.2 + orb.position.distanceTo(u.pos) * 0.8)).add(orb.position)], 0.12);
    const explode = (p, tgt) => {
      boom = true;
      ring(g, p, col, 2.6, 0.4); loe(g, p, col, 2, 0.34); vet(g, p, col, 1.7, 1.2);
      g.parts.emit(p.x, p.y, p.z, { n: 34, col, col2: 0xffffff, spd: 8, life: 0.45, size: 0.32 });
      if (!tgt) return;
      hit(g, u, tgt, ctx);
      // phóng điện sang 2 kẻ gần nhất
      const others = g.foes(u).filter(o => o !== tgt && d2(o.pos, tgt.pos) < P.chainR).sort((a, b) => d2(a.pos, tgt.pos) - d2(b.pos, tgt.pos)).slice(0, P.chain);
      for (const o of others) {
        arc(g, new V3(tgt.pos.x, tgt.pos.y + tgt.h * 0.55, tgt.pos.z), new V3(o.pos.x, o.pos.y + o.h * 0.55, o.pos.z), col);
        hit(g, u, o, ctx, ctx.mul * P.chainMul);
      }
      if (P.echo) { const c = tgt.pos.clone(); later(g, 0.4, () => { ring(g, c, 0xffffff, P.echoR, 0.35); ring(g, c, col, P.echoR * 1.2, 0.45); g.parts.emit(c.x, g.ground(c.x, c.z) + 1, c.z, { n: 26, col, col2: 0xffffff, spd: 9, life: 0.4, size: 0.3, flat: true }); for (const o of foesNear(g, u, c, P.echoR)) hit(g, u, o, ctx, ctx.mul * P.echo); }); }
    };
    fx(g, orb, (f, dt) => {
      if (boom) return true;
      if (home && !home.dead) { const x = home.pos.x - orb.position.x, z = home.pos.z - orb.position.z, l = Math.hypot(x, z) || 1, k = Math.min(1, dt * 7); vel.x += (x / l * 19 - vel.x) * k; vel.z += (z / l * 19 - vel.z) * k; }
      orb.position.addScaledVector(vel, dt);
      orb.rotation.y += dt * 10; orb.scale.setScalar(1 + Math.sin(f.t * 40) * 0.12);
      if (Math.random() < 0.8) g.parts.emit(orb.position.x, orb.position.y, orb.position.z, { n: 2, col, spd: 1.5, life: 0.25, size: 0.28, grav: 0, up: 0 });
      if (!ctx.cos) for (const o of g.foes(u)) {
        if (d2(orb.position, o.pos) < 0.8 + o.r && Math.abs(orb.position.y - (o.pos.y + o.h * 0.5)) < o.h * 0.7 + 0.8) { explode(orb.position, o); return true; }
      }
      if (f.t > 0.6) { explode(orb.position, null); return true; }
      return false;
    });
  },
  hanbang(g, u, ctx) {
    u.castT = 0.4;
    const c = u.pos.clone();
    const P = ctx.p, bloom = k => {
      iceSpikes(g, c, Math.round(3.1 * P.r), 1.2, P.r - 0.3);
      ring(g, c, ELEM.bang.c, P.r + 0.5, 0.5); tuong(g, c, ELEM.bang.c, P.r, 1.3, 0.45); if (k === 1) vet(g, c, ELEM.bang.c, P.r + 0.2, 1.5); vang(g, c, ELEM.bang.c, 7, 0.9);
      for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx, ctx.mul * k, { st: P.st, kb: new V3(o.pos.x - c.x, 0, o.pos.z - c.z).normalize().multiplyScalar(2) });
    };
    sigil(g, c, ELEM.bang.c, 2.6, P.again ? 1.4 : 0.9, 1.5);
    bloom(1); if (P.again) later(g, 0.5, () => bloom(P.again));
    if (u.isPlayer) g.shake = Math.max(g.shake, 0.2);
  },
  toanphong(g, u, ctx) {
    // xoáy theo người, vẫn di chuyển được
    const P = ctx.p, col = ELEM.phong.c;
    tuong(g, u.pos, col, P.r, 1.2, 0.4); theo(g, u, col, P.r * 0.8, P.dur);
    whirl(g, u, u.pos, ELEM.phong.c, P.dur, 2.3, 2.3, {
      every: P.every, fn: c => { for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx, ctx.mul, { kb: new V3(c.x - o.pos.x, 0, c.z - o.pos.z).normalize().multiplyScalar(1.5) }); },
    });
    u.spinT = P.dur;
    if (P.end) later(g, P.dur, () => { if (u.dead) return; tuong(g, u.pos, col, P.r + 1, 1.8, 0.45); vet(g, u.pos, col, P.r, 1); ring(g, u.pos, ELEM.phong.c, P.r + 1.5, 0.45); ring(g, u.pos, 0xffffff, P.r + 0.6, 0.3); g.parts.emit(u.pos.x, u.pos.y + 0.8, u.pos.z, { n: 40, col: ELEM.phong.c, col2: 0xffffff, spd: 10, life: 0.45, size: 0.35, flat: true }); for (const o of foesNear(g, u, u.pos, P.r + 1)) hit(g, u, o, ctx, ctx.mul * P.end, { kb: new V3(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize().multiplyScalar(6) }); });
  },
  lietdiem(g, u, ctx) {
    u.castT = 0.35;
    const P = ctx.p, throwAt = (c, dmg, big, T) => {
    c.y = g.ground(c.x, c.z);
    const p0 = u.pos.clone(); p0.y += 1.3;
    const card = talisman();
    const glow = new THREE.Mesh(once('talGl', () => new THREE.PlaneGeometry(0.9, 1.4)), addMat(ELEM.hoa.c, 0.5)); glow.visible = !rich();
    card.add(glow); glow.position.z = -0.01;
    card.position.copy(p0); card.scale.setScalar(big);
    if (rich()) { const past = []; duoi(g, ELEM.hoa.c, 0.36 * big, f => { if (f.t >= T) return null; past.push(card.position.clone()); if (past.length > 8) past.shift(); return [card.position, past[0]]; }, 0.01); }
    fx(g, card, (f) => {
      const q = Math.min(1, f.t / T), k = q * (0.45 + 0.55 * q); // lao nhanh dần, chạm đất đúng giờ cũ
      card.position.lerpVectors(p0, c, k); card.position.y += Math.sin(k * Math.PI) * 2.4 + (1 - k) * 0.2;
      card.rotation.set(f.t * 8, f.t * 11, 0);
      g.parts.emit(card.position.x, card.position.y, card.position.z, { n: 2, col: ELEM.hoa.c, col2: 0xffe08a, spd: 1, life: 0.3, size: 0.3, grav: -1 });
      if (k < 1) return false;
      // nổ
      if (big === 1) sigil(g, c, 0xff5a2a, 2.4, 0.9, -2);
      ring(g, c, ELEM.hoa.c, P.r * big + 0.6, 0.45); loe(g, cao(g, c, 1.1 * big), ELEM.hoa.c, 2.5 * big, 0.6); if (big === 1) { vet(g, c, ELEM.hoa.c, P.r, 1.8); tuong(g, c, ELEM.hoa.c, P.r, 1.6, 0.45); vang(g, c, ELEM.hoa.c, 7.5, 1.1); }
      g.parts.emit(c.x, c.y + 0.4, c.z, { n: 50 * big, col: ELEM.hoa.c, col2: 0xffe08a, spd: 7, up: 4, life: 0.7, size: 0.45, grav: -1 });
      for (const o of foesNear(g, u, c, P.r * big)) hit(g, u, o, ctx, ctx.mul * dmg);
      if (big === 1 && P.pool) H.firePool(g, u, c, P.r, P.poolT, ctx, ctx.mul * P.pool);
      if (u.isPlayer) g.shake = Math.max(g.shake, 0.18);
      return true;
    });
    };
    throwAt(ctx.c.clone(), 1, 1, 0.42);
    if (P.twin) for (const s of [-1, 1]) { const y = u.yaw + Math.PI / 2 * s; throwAt(ctx.c.clone().add(new V3(Math.sin(y) * 1.6, 0, Math.cos(y) * 1.6)), P.twin, 0.75, 0.42 + 0.12 * (s + 2)); }
  },
  loidon(g, u, ctx) {
    const dir = fwd(u.yaw).clone(), p0 = u.pos.clone();
    const col = ELEM.loi.c, P = ctx.p;
    if (!ctx.cos) { u.dodgeDir.copy(dir); u.dodgeT = ctx.t ? Math.min(0.2, Math.max(0.08, (d2(ctx.t.pos, u.pos) + 1.6) / 45)) : 0.2; u.dashSpd = 45; u.invul = Math.max(u.invul, 0.3); }
    const hitSet = new Set(); luot(g, u, col, p0, 0.22, 0.75);
    fx(g, null, (f) => {
      if (!ctx.cos) for (const o of g.foes(u)) if (!hitSet.has(o) && d2(o.pos, u.pos) < 1.8 + o.r) { hitSet.add(o); hit(g, u, o, ctx); g.parts.emit(o.pos.x, o.pos.y + o.h * 0.5, o.pos.z, { n: 12, col, col2: 0xffffff, spd: 5, life: 0.3, size: 0.3 }); }
      g.parts.emit(u.pos.x, u.pos.y + 1, u.pos.z, { n: 4, col, col2: 0xffffff, spd: 1, life: 0.35, size: 0.4, grav: 0, up: 0 });
      if (f.t < 0.22) return false;
      const p1 = ctx.cos ? p0.clone().addScaledVector(dir, 9) : u.pos.clone();
      for (let i = 0; i < 3; i++) arc(g, new V3(p0.x, p0.y + 1, p0.z), new V3(p1.x, p1.y + 1, p1.z), col, 0.3);
      ring(g, p1, col, 2.2, 0.35); loe(g, cao(g, p1, 0.9).addScaledVector(dir, 1.1), col, 1.6, 0.3);
      { const L = d2(p0, p1); vet(g, new V3((p0.x + p1.x) / 2, 0, (p0.z + p1.z) / 2), col, 0.9, 1.4, 1, L / 2 + 0.6, Math.atan2(p1.x - p0.x, p1.z - p0.z)); }
      if (P.back && hitSet.size) u.cds.loidon = (u.cds.loidon || 0) * (1 - P.back);
      if (P.trail) later(g, 0.3, () => {
        const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz) || 1;
        for (let i = 0; i <= 3; i++) g.lightning(new V3(p0.x + dx * i / 3, g.ground(p0.x + dx * i / 3, p0.z + dz * i / 3), p0.z + dz * i / 3), 0xe0c8ff);
        for (const o of g.foes(u)) if (H.onLine(o, p0, dx / L, dz / L, L, 1.6)) hit(g, u, o, ctx, ctx.mul * P.trail);
      });
      return true;
    });
  },
  hoalong(g, u, ctx) {
    u.castT = 0.3;
    const col = ELEM.hoa.c, p0 = u.pos.clone(); p0.y += 1.1;
    const P = ctx.p; let no = 0; loe(g, p0.clone().addScaledVector(fwd(u.yaw), 1.2), col, 1, 0.22);
    for (let j = 0; j < P.n; j++) {
      const i = j - (P.n - 1) / 2, dir = fwd(u.yaw + i * P.gap);
      const m = fireNeedle(); m.position.copy(p0); m.lookAt(p0.clone().add(dir));
      const hitSet = new Set();
      fx(g, m, (f, dt) => {
        m.position.addScaledVector(dir, dt * 26);
        m.rotateZ(dt * 20);
        g.parts.emit(m.position.x, m.position.y, m.position.z, { n: 2, col, col2: 0xffe08a, spd: 0.8, life: 0.3, size: 0.32, grav: -1 });
        if (!ctx.cos) for (const o of g.foes(u)) if (!hitSet.has(o) && d2(o.pos, m.position) < 0.9 + o.r) {
          hitSet.add(o); hit(g, u, o, ctx); if (no++ < 2) { loe(g, cao(g, o.pos, o.h * 0.55), col, 1.5, 0.4); if (no === 1) vet(g, o.pos, col, 1.5, 1.5); }
          g.parts.emit(o.pos.x, o.pos.y + o.h * 0.5, o.pos.z, { n: 14, col, col2: 0xffe08a, spd: 5, life: 0.4, size: 0.35 });
          if (P.boom) { ring(g, o.pos, col, P.boomR, 0.3); for (const e of foesNear(g, u, o.pos, P.boomR)) hit(g, u, e, ctx, ctx.mul * P.boom); }
          if (hitSet.size >= 2) return true;
        }
        return f.t > 0.45;
      });
    }
  },
  phongdon(g, u, ctx) {
    const dir = fwd(u.yaw).clone(), p0 = u.pos.clone(), col = ELEM.phong.c;
    if (!ctx.cos) { u.dodgeDir.copy(dir); u.dodgeT = ctx.t ? Math.min(0.22, Math.max(0.08, (d2(ctx.t.pos, u.pos) + 1.6) / 36)) : 0.22; u.dashSpd = 36; u.invul = Math.max(u.invul, 0.32); }
    const hitSet = new Set(); luot(g, u, col, p0, 0.24, 1);
    fx(g, null, (f) => {
      if (!ctx.cos) for (const o of g.foes(u)) if (!hitSet.has(o) && d2(o.pos, u.pos) < 2 + o.r) { hitSet.add(o); hit(g, u, o, ctx, ctx.mul, { air: 0.9 }); }
      const a = f.t * 40;
      g.parts.emit(u.pos.x + Math.cos(a) * 0.8, u.pos.y + 0.6 + Math.random(), u.pos.z + Math.sin(a) * 0.8, { n: 3, col, col2: 0xffffff, spd: 1.2, life: 0.45, size: 0.35, grav: 0, up: 0.5 });
      if (f.t < 0.24) return false;
      const p1 = ctx.cos ? p0.clone().addScaledVector(dir, 8) : u.pos.clone();
      const P = ctx.p; tuong(g, p1, col, 2.6, 1.6, 0.4); vet(g, p1, col, 2, 1.1);
      if (P.qi && hitSet.size) { u.dodgeCd = 0; u.qi = Math.min(QI_MAX, (u.qi || 0) + P.qi); }
      if (P.eye) whirl(g, null, p1, col, P.eyeN * 0.3 + 0.05, P.eyeR * 0.7, 3, { every: 0.3, fn: c => { for (const o of foesNear(g, u, c, P.eyeR)) { hit(g, u, o, ctx, ctx.mul * P.eye); o.kb.add(new V3(c.x - o.pos.x, 0, c.z - o.pos.z).multiplyScalar(1.2)); } } });
      else whirl(g, null, p1, col, 0.5, 1.6, 2.6, null);
      return true;
    });
  },
  suongtoa(g, u, ctx) {
    u.castT = 0.45;
    const c = ctx.c.clone(), col = ELEM.bang.c, P = ctx.p;
    sigil(g, c, col, P.r + 0.2, P.dur + 0.1, 0.6); field(g, c, col, P.r, P.dur + 0.1);
    ring(g, c, col, P.r + 1, 0.6); tuong(g, c, col, P.r, 1.1, 0.5);
    if (rich()) spikes(g, c, 26, i => { const a = i / 26 * 6.283; return { x: Math.cos(a) * P.r, z: Math.sin(a) * P.r, d: 0.02 * i, s: 0.42 }; }, Math.max(0.3, P.dur - 0.5)); // vành tinh thể mọc nối nhau quanh trận
    let tick = 0.05;
    fx(g, null, (f, dt) => {
      tick -= dt;
      if (Math.random() < 0.9) { const a = rnd(0, 6.28), r = rnd(0, P.r); g.parts.emit(c.x + Math.cos(a) * r, g.ground(c.x, c.z) + 0.3, c.z + Math.sin(a) * r, { n: 1, col: 0xdff6ff, spd: 0.5, up: 1.2, life: 0.9, size: 0.45, grav: -0.5 }); }
      if (tick <= 0) { tick += P.every; for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx); }
      if (f.t < P.dur) return false;
      if (P.end) { iceSpikes(g, c, 24, 0.4, P.r, 1.2); tuong(g, c, col, P.r + 1, 2, 0.45); vang(g, c, col, 9, 1); loe(g, cao(g, c, 1), col, 2.6, 0.35); ring(g, c, 0xffffff, P.r + 1.5, 0.5); for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx, ctx.mul * P.end, { st: 2 }); if (u.isPlayer) g.shake = Math.max(g.shake, 0.25); }
      return true;
    });
  },
};

// ======================================================================
// CHIÊU NỐI
// ======================================================================
const LINK = {
  tamlien(g, u, ctx) {
    u.castT = 0.3; u.state.mode = 'atk'; u.combo = 3; u.atkT = 0; u.atkDur = 0.3; u.hitDone = true;
    const y0 = u.yaw;
    for (const off of [-0.38, 0, 0.38]) { u.yaw = y0 + off; g.wave(u, ctx.mul, 1.2, ctx.cos, 'kiem'); if (!off) duoiKiem(g, u, g.projs[g.projs.length - 1], 1.2); }
    u.yaw = y0;
  },
  loidinh(g, u, ctx) {
    u.castT = 0.4;
    const list = ctx.cos ? [] : g.foes(u).filter(o => ctx.locked ? d2(o.pos, ctx.c) < 3 + o.r * 0.6 : d2(o.pos, u.pos) < 10).sort((a, b) => d2(a.pos, u.pos) - d2(b.pos, u.pos)).slice(0, 6);
    if (ctx.cos) for (let i = 0; i < 4; i++) g.lightning(new V3(ctx.c.x + rnd(-3, 3), 0, ctx.c.z + rnd(-3, 3)), ELEM.loi.c);
    list.forEach((o, i) => {
      let done = false;
      fx(g, null, (f) => { if (done || f.t < i * 0.08) return done; done = true; g.lightning(o.pos, 0xd8b8ff); ring(g, o.pos, ELEM.loi.c, 1.8, 0.3); if (i < 2) { loe(g, cao(g, o.pos, 0.5), ELEM.loi.c, 2, 0.3); if (!i) vet(g, o.pos, ELEM.loi.c, 1.6, 1.2); } hit(g, u, o, ctx); return true; });
    });
    sigil(g, u.pos, ELEM.loi.c, 2.4, 0.8, 3);
  },
  bangphong(g, u, ctx) {
    u.castT = 0.45;
    const c = u.pos.clone();
    iceSpikes(g, c, 22, 1.5, 6, 1.35); tuong(g, c, ELEM.bang.c, 6.4, 2.2, 0.55); vet(g, c, ELEM.bang.c, 6.4, 1.8); vang(g, c, ELEM.bang.c, 10, 1.1);
    sigil(g, c, ELEM.bang.c, 4, 1.2, -1);
    ring(g, c, 0xffffff, 7, 0.55);
    for (const o of foesNear(g, u, c, 6)) hit(g, u, o, ctx, ctx.mul, { st: 3 });
    g.shake = Math.max(g.shake, u.isPlayer ? 0.4 : 0);
  },
  longviem(g, u, ctx) {
    u.castT = 0.4;
    const c = ctx.c.clone(), col = ELEM.hoa.c;
    sigil(g, c, 0xff5a2a, 3.6, 1.1, 3);
    whirl(g, null, c, col, 0.9, 3.2, 5.5, null);
    later(g, 0.25, () => {
      ring(g, c, col, 5, 0.5); ring(g, c, 0xfff0a0, 3, 0.35); loe(g, cao(g, c, 1.6), col, 3.5, 0.6); vet(g, c, col, 4, 2.4); tuong(g, c, col, 4.4, 2.6, 0.5); vang(g, c, col, 10, 1.2);
      g.parts.emit(c.x, g.ground(c.x, c.z) + 0.5, c.z, { n: 70, col, col2: 0xfff0a0, spd: 11, up: 6, life: 0.8, size: 0.55, grav: -1 });
      for (const o of foesNear(g, u, c, 4)) hit(g, u, o, ctx);
      if (u.isPlayer) g.shake = Math.max(g.shake, 0.4);
    });
  },
  phonganh(g, u, ctx) {
    u.castT = 0.55; u.invul = Math.max(u.invul, 0.6);
    const c = (ctx.t && !ctx.locked ? ctx.t.pos : ctx.c).clone(), col = ELEM.phong.c;
    for (let i = 0; i < 5; i++) later(g, i * 0.1, () => {
      const a = i * 2.513 + 0.4, p = new V3(c.x + Math.cos(a) * 2.2, 0, c.z + Math.sin(a) * 2.2), q = new V3(c.x - Math.cos(a) * 2.2, 0, c.z - Math.sin(a) * 2.2);
      const y = g.ground(c.x, c.z) + 1.1;
      const m = new THREE.Mesh(crescentGeo(), crescentMat(col, 1));
      m.position.set(c.x, y, c.z); m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); m.rotation.z = rnd(-0.8, 0.8); m.scale.setScalar(1);
      const y0 = m.rotation.y; fx(g, m, (f) => { const k = f.t / 0.25, e = ra(k * 1.6); m.material.uniforms.uOp.value = 1 - k * k; m.rotation.y = y0 + (e - 1) * 1.5; m.scale.set(1.15 + 0.55 * e, 1, 0.8 + 0.8 * e); return f.t > 0.25; }); // quét theo cung rồi mỏng dần
      if (i === 0) vet(g, c, ELEM.kiem.c, 2.6, 1.7, 0); if (i === 4) { loe(g, cao(g, c, 1.1), col, 2.6, 0.38, 0); tuong(g, c, col, 3.2, 1.6, 0.4); }
      g.parts.emit(c.x, y, c.z, { n: 10, col, col2: 0xffffff, spd: 6, life: 0.35, size: 0.3 });
      for (const o of foesNear(g, u, c, 3.2)) hit(g, u, o, ctx, ctx.mul, { air: 0.5 });
    });
    if (!ctx.cos && ctx.t) { const back = fwd(u.yaw).multiplyScalar(-1.5); u.pos.set(c.x + back.x, u.pos.y, c.z + back.z); }
  },
  phongthang(g, u, ctx) {
    u.castT = 0.4;
    const c = u.pos.clone();
    whirl(g, null, c, ELEM.phong.c, 1.1, 4, 6, null);
    ring(g, c, ELEM.phong.c, 5.5, 0.5); tuong(g, c, ELEM.phong.c, 5, 2, 0.5); vet(g, c, ELEM.phong.c, 4.6, 1.5);
    for (const o of foesNear(g, u, c, 4.5)) hit(g, u, o, ctx, ctx.mul, { air: 1.4, kb: new V3(c.x - o.pos.x, 0, c.z - o.pos.z).multiplyScalar(1.2) });
  },
};

// ======================================================================
// TUYỆT KỸ
// ======================================================================
const ULT = {
  kiem(g, u, ctx) {
    u.castT = 0.7; u.invul = Math.max(u.invul, 0.7);
    const c = u.pos.clone();
    cot(g, c, ELEM.kiem.c, 1.8, 1.4); tuong(g, c, ELEM.kiem.c, 7, 2.4, 0.6); vet(g, c, ELEM.kiem.c, 6.5, 2.4); vang(g, c, ELEM.kiem.c, 9, 1.1);
    sigil(g, c, ELEM.kiem.c, 7.5, 2.2, 0.8);
    for (let w = 0; w < 3; w++) {
      let done = false;
      fx(g, null, (f) => { if (done || f.t < w * 0.45) return done; done = true; g.swordRain(u, u.pos.clone(), ctx.mul, ctx.cos, { el: 'kiem', n: 10, r: 7, sigil: false }); return true; });
    }
    g.shake = Math.max(g.shake, u.isPlayer ? 0.6 : 0);
    if (u.isPlayer) emit('ultFlash', ELEM.kiem.css);
  },
  loi(g, u, ctx) {
    u.castT = 0.6; u.invul = Math.max(u.invul, 0.6);
    const c = u.pos.clone();
    cot(g, c, ELEM.loi.c, 1.6, 1.2); tuong(g, c, ELEM.loi.c, 6, 2.2, 0.5); vet(g, c, ELEM.loi.c, 6, 2);
    sigil(g, c, ELEM.loi.c, 7, 1.8, 2);
    if (g.duel) { // luận kiếm: ba tia sét, tia nào cũng có vòng báo ngay chỗ đối thủ đang đứng
      const foe = () => u.remote ? g.player : g.foes(u)[0];
      for (let w = 0; w < 3; w++) later(g, 0.02 + w * 0.5, () => { const o = foe(); if (!o) return; const q = o.pos.clone(); duelMark(g, u, 'tia', q, u.yaw, 0.5); later(g, 0.5, () => { g.lightning(q, 0xe0c8ff); ring(g, q, ELEM.loi.c, 2.6, 0.3); if (!ctx.cos) for (const e of foesNear(g, u, q, 2.6)) hit(g, u, e, ctx); g.shake = Math.max(g.shake, 0.3); }); });
      if (u.isPlayer) emit('ultFlash', ELEM.loi.css); return;
    }
    for (let w = 0; w < 3; w++) {
      let done = false;
      fx(g, null, (f) => {
        if (done || f.t < 0.15 + w * 0.5) return done; done = true;
        const list = ctx.cos ? [] : g.foes(u).filter(o => d2(o.pos, u.pos) < 14).sort(() => Math.random() - 0.5).slice(0, 6);
        if (!list.length) for (let i = 0; i < 4; i++) g.lightning(new V3(u.pos.x + rnd(-7, 7), u.pos.y, u.pos.z + rnd(-7, 7)), 0xd8b8ff);
        const q = list[0]; if (q) { loe(g, cao(g, q.pos, 0.6), ELEM.loi.c, 2.6, 0.32); vet(g, q.pos, ELEM.loi.c, 1.8, 0.48); }
        for (const o of list) { g.lightning(o.pos, 0xe0c8ff); ring(g, o.pos, ELEM.loi.c, 2, 0.3); hit(g, u, o, ctx); }
        g.shake = Math.max(g.shake, u.isPlayer ? 0.35 : 0);
        return true;
      });
    }
    if (u.isPlayer) emit('ultFlash', ELEM.loi.css);
  },
};

function later(g, at, fn) { let done = false; fx(g, null, (f) => { if (done || f.t < at) return done; done = true; fn(); return true; }); }
Object.assign(ULT, {
  bang(g, u, ctx) {
    u.castT = 0.6; u.invul = Math.max(u.invul, 0.6);
    const c0 = u.pos.clone();
    sigil(g, c0, ELEM.bang.c, 7, 2, -0.8);
    cot(g, c0, ELEM.bang.c, 1.6, 1.2); tuong(g, c0, ELEM.bang.c, 5, 1.6, 0.5); vet(g, c0, ELEM.bang.c, 7, 2.2);
    for (let i = 0; i < 9; i++) {
      later(g, i * 0.13, () => {
        const a = i * 2.1, r = 1.5 + i * 0.6, c = new V3(c0.x + Math.cos(a) * r, 0, c0.z + Math.sin(a) * r);
        iceSpikes(g, c, 7, 0.2, 2.2, 1.1); ring(g, c, ELEM.bang.c, 3, 0.4);
        for (const o of foesNear(g, u, c, 2.6)) hit(g, u, o, ctx, ctx.mul, { st: 2 });
        if (u.isPlayer) g.shake = Math.max(g.shake, 0.15);
        if (i === 8) { tuong(g, c0, ELEM.bang.c, 8, 3, 0.6); vang(g, c0, ELEM.bang.c, 11, 1.2); }
      });
    }
    if (u.isPlayer) emit('ultFlash', ELEM.bang.css);
  },
  hoa(g, u, ctx) {
    u.castT = 0.5; u.invul = Math.max(u.invul, 0.5);
    const dir = fwd(u.yaw).clone(), p0 = u.pos.clone();
    // đầu rồng: quả cầu lửa lớn bay dọc đường, nổ 8 lần
    const head = new THREE.Group();
    const R = rich(), dr = R && fireDragon();
    if (R) { // hỏa long: đầu và thân rồng ngậm một viên lửa
      const orb = new THREE.Mesh(once('orbB', () => new THREE.SphereGeometry(0.42, 14, 10)), plasmaMat(ELEM.hoa.c)); orb.position.set(0, -0.1, 1.5); orb.scale.setScalar(1.3); head.add(dr, orb); head.rotation.y = u.yaw; head.scale.setScalar(1.5); dr.renderOrder = 6;
    } else {
      head.add(new THREE.Mesh(once('orbB', () => new THREE.SphereGeometry(0.42, 14, 10)), addMat(ELEM.hoa.c, 0.85)));
      head.add(new THREE.Mesh(once('orbS', () => new THREE.SphereGeometry(0.2, 10, 8)), addMat(0xfff0a0, 1)));
      head.scale.setScalar(2.2);
    }
    let k = 0; loe(g, p0.clone().addScaledVector(dir, 2).setY(p0.y + 1.3), ELEM.hoa.c, 1.5, 0.28);
    vet(g, p0.clone().addScaledVector(dir, 8), ELEM.hoa.c, 2.6, 2.2, 3, 9, u.yaw);
    fx(g, head, (f) => {
      const d = Math.min(16, f.t * 26);
      head.position.copy(p0).addScaledVector(dir, d + 1); head.position.y = g.ground(head.position.x, head.position.z) + 1.4 + Math.sin(f.t * 14) * 0.4;
      if (R) { head.rotation.z = Math.sin(f.t * 11) * 0.22; dr.scale.set(1, 1, Math.min(1, 0.12 + d / 9)); setOpacity(dr, Math.min(1, (0.7 - f.t) * 7)); }
      g.parts.emit(head.position.x, head.position.y, head.position.z, { n: R ? 2 : 6, col: ELEM.hoa.c, col2: R ? 0xff5a2a : 0xffe08a, spd: 2.5, life: 0.6, size: R ? 0.4 : 0.6, grav: -2 });
      while (k < 8 && d >= k * 2) {
        const c = p0.clone().addScaledVector(dir, k * 2 + 1.5); k++;
        ring(g, c, ELEM.hoa.c, 2.8, 0.4);
        g.parts.emit(c.x, g.ground(c.x, c.z) + 0.4, c.z, { n: R ? 14 : 24, col: ELEM.hoa.c, col2: 0xffe08a, spd: 6, up: 4, life: 0.6, size: 0.5, grav: -1 });
        for (const o of foesNear(g, u, c, 2.6)) hit(g, u, o, ctx);
        if (k === 8) { loe(g, cao(g, c, 1.5), ELEM.hoa.c, 3.4, 0.65); vang(g, c, ELEM.hoa.c, 9, 1.1); } // rồng lao tới cuối đường thì nổ
      }
      return f.t > 0.7;
    });
    sigil(g, p0, 0xff5a2a, 3.5, 1.2, 2);
    g.shake = Math.max(g.shake, u.isPlayer ? 0.45 : 0);
    if (u.isPlayer) emit('ultFlash', ELEM.hoa.css);
  },
  phong(g, u, ctx) {
    u.castT = 0.3;
    tuong(g, u.pos, ELEM.phong.c, 5.5, 2.4, 0.55); theo(g, u, ELEM.phong.c, 4.4, 3);
    later(g, 2.95, () => { if (!u.dead) { tuong(g, u.pos, ELEM.phong.c, 6.5, 2.6, 0.5); vet(g, u.pos, ELEM.phong.c, 4.6, 1.2); } });
    whirl(g, u, u.pos, ELEM.phong.c, 3, 4.6, 5.5, {
      every: 0.25, fn: c => { for (const o of foesNear(g, u, c, 5)) { hit(g, u, o, ctx, ctx.mul, { air: 0.6 }); o.kb.add(new V3(c.x - o.pos.x, 0, c.z - o.pos.z).multiplyScalar(1.1)); } },
    });
    u.spinT = 3;
    if (u.isPlayer) emit('ultFlash', ELEM.phong.css);
  },
});

// ======================================================================
// HỘ THÂN
// ======================================================================
const GUARD = {
  kimquang(g, u, ctx) {
    u.castT = 0.45;
    if (!ctx.cos) { u.shieldT = ctx.p.T; g.heal(u, u.mhp * ctx.p.heal); }
    g.goldShield(u);
    ring(g, u.pos, 0xffd76a, 4.5, 0.5); tuong(g, u.pos, 0xffc84a, 4.2, 1.5, 0.45, 0); vet(g, u.pos, 0xffc84a, 3.6, 1.3, 0); vang(g, u.pos, 0xffc84a, 7, 1, 0);
    if (!ctx.cos) for (const o of g.foes(u)) {
      const d = d2(o.pos, u.pos);
      if (d < 4 + o.r) g.damage(u, o, ctx.mul, { kb: new V3(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize().multiplyScalar(9) });
    }
    g.shake = Math.max(g.shake, u.isPlayer ? 0.3 : 0);
  },
};

// chiêu cao cấp, chiêu nối và hộ thân thêm sau: chieumoi.js
const H = { fx, later, hit, foesNear, arc, spikes, iceSpikes, whirl, sigil, ring, field, addMat, once, fwd, d2 };
chieuMoi(H, CAST, LINK, GUARD);

// dịch sẵn shader của mọi loại hiệu ứng: đặt mỗi thứ một mẫu tí hon trước ống kính vài khung hình, để lần ra chiêu đầu không khựng
export function warmFx(g) {
  if (g.fxWarm === g.qNow || !g.player) return; g.fxWarm = g.qNow;
  const grp = new THREE.Group(), add = m => { m.frustumCulled = false; grp.add(m); return m; }, box = once('needle0', () => new THREE.BoxGeometry(1, 1, 1));
  add(new THREE.Mesh(crescentGeo(), crescentMat(0xffffff, 0.01))); add(new THREE.Mesh(box, addMat(0xffffff, 0.01))); add(sigilMesh(0xffffff, 1));
  add(new THREE.Mesh(whirlGeo(), whirlMat(0xffffff))); add(flyingSword(0xffffff)); add(talisman()); add(new THREE.Mesh(box, shieldMat(0xffffff)));
  if (rich()) { add(shockMesh(0xffffff)); add(new THREE.Mesh(box, plasmaMat(0xffffff))); add(fireNeedle()); add(fireDragon()); for (const f of [loeMesh, vetMesh, tuongMesh, cotMesh, duoiMesh, vangMesh]) add(f(0xffffff)); for (let i = 1; i < 5; i++) add(sigilMesh(0xffffff, 1)).material.map = sigilTex(i); }
  const sp = add(spikeMesh()); sp.count = 1; sp.setMatrixAt(0, _m4.identity()); sp.instanceMatrix.needsUpdate = true;
  grp.scale.setScalar(0.002); let n = 0; const d = new V3();
  fx(g, grp, () => { grp.position.copy(g.camera.position).add(g.camera.getWorldDirection(d)); if (++n < 4) return false; sp.userData.free(); return true; });
}

// ======================================================================
// DẤU NGŨ HÀNH & PHẢN ỨNG
// ======================================================================
function reactionFor(el, M) {
  if (el !== 'kiem' && M.kiem && M.kiem.n >= 3) return 'vankiempha';
  for (const k in REACTIONS) {
    const R = REACTIONS[k]; if (R.b === '*') continue;
    if ((R.a === el && M[R.b]) || (R.b === el && M[R.a])) return k;
  }
  return null;
}
export const wouldReact = (el, M) => !!(M && reactionFor(el, M));

// gọi sau mỗi đòn mang hệ trúng đích (đích còn sống)
export function hitElem(g, src, tgt, el, opt = {}) {
  if (!tgt || tgt.dead || tgt.isPlayer || tgt.remote) return;
  const M = tgt.marks ||= {};
  // chỉ nhân vật mới kích nổ phản ứng; linh thú chỉ đặt dấu
  if (src.kind === 'hero') {
    const rid = reactionFor(el, M);
    if (rid) return react(g, src, tgt, rid, el);
  }
  applyMark(g, tgt, el, opt.st || 1, { ...opt, src });
}
function applyMark(g, u, el, n, opt) {
  const M = u.marks;
  const hero = u.kind === 'hero';
  if (el === 'kiem') M.kiem = { n: Math.min(3, (M.kiem?.n || 0) + n), t: 4 };
  else if (el === 'loi') M.loi = { t: 4 };
  else if (el === 'hoa') M.hoa = { t: 4, src: opt.src || M.hoa?.src, tick: M.hoa?.tick ?? BURN.every };
  else if (el === 'bang') {
    const k = Math.min(3, (M.bang?.n || 0) + n);
    // đủ 3 tầng thì đóng băng; vừa tan băng thì miễn đóng băng 2 giây (chống khóa vĩnh viễn)
    if (k >= 3 && !(u.frozenT > 0) && !(u.frzImm > 0)) {
      const T = u.boss ? 0.45 : hero ? 0.7 : u.elite ? 1.0 : 1.5;
      freeze(g, u, T);
      M.bang = { n: 3, t: T + 1.5 };
    } else M.bang = { n: k, t: Math.max(4, M.bang?.t || 0) };
  } else if (el === 'phong') {
    M.phong = { t: 1.2 };
    if (!u.boss) {
      const T = opt.air || (hero ? 0.5 : u.elite ? 0.6 : 0.8);
      if (!(u.airT > 0)) { u.air0 = T; u.airT = T; } else u.airT = Math.max(u.airT, T * 0.6);
      u.atkT = -1;
    }
  }
}
function freeze(g, u, T) {
  u.frozenT = T; u.atkT = -1;
  if (!u.iceMesh) {
    const s = Math.max(u.r * 1.25, u.h * 0.55);
    const m = new THREE.Mesh(once('iceB', () => new THREE.IcosahedronGeometry(1, 1)), pooled('iceB', () => iceMat({ color: 0xa8e4ff, emissive: 0x1f6a98, depthWrite: false }), m => { m.opacity = 0.55; }));
    m.scale.set(s, u.h * 0.62, s); m.position.y = u.h * 0.48;
    u.root.add(m); u.iceMesh = m;
  }
  u.iceMesh.visible = true;
  g.parts.emit(u.pos.x, u.pos.y + u.h * 0.5, u.pos.z, { n: 20, col: 0xcff2ff, col2: 0xffffff, spd: 4, life: 0.5, size: 0.3 });
}
function unfreeze(u) { if (u.frozenT > 0 || u.iceMesh?.visible) u.frzImm = 2; u.frozenT = 0; if (u.iceMesh) u.iceMesh.visible = false; }

function react(g, src, tgt, rid, el) {
  const R = REACTIONS[rid], M = tgt.marks;
  const P = tgt.pos.clone(), top = new V3(P.x, P.y + tgt.h * 0.55, P.z);
  const ctx = { mul: 0, el: null, cos: false };
  // cùng một phản ứng nổ dồn dập (đòn diện rộng): chỉ hiện chữ một lần mỗi 0,35 giây
  const now = g.t, last = (g._rxT ||= {});
  const shown = !(now - (last[rid] || -9) < 0.35);
  if (shown) { last[rid] = now; g.text(tgt.root.position, R.n + '!', 'react', tgt.h + 1.0, R.c); }
  g.hitstop = Math.max(g.hitstop, src.isPlayer ? 0.07 : 0);
  if (src.isPlayer) { g.shake = Math.max(g.shake, 0.32); if (shown && (rid === 'vobang' || rid === 'quatai' || rid === 'bochoi')) g.shockAt(P, tgt.h * 0.5); }
  src.qi = Math.min(QI_MAX, (src.qi || 0) + (shown ? 15 : 4));
  addBreak(g, tgt, tgt.boss ? BREAK.boss : BREAK.elite);
  if (tgt.esh) g.shieldHit(tgt, SHIELD.react);
  if (src.isPlayer) {
    if (shown) { sfx('react', el); vib('react'); }
    if (discover(rid)) emit('discover', rid);
    emit('react', rid); track('react');
  }
  if (rid === 'vankiempha') {
    const n = M.kiem?.n || 3; delete M.kiem;
    hit(g, src, tgt, ctx, R.mul * n);
    for (let i = 0; i < n * 3; i++) {
      const sw = flyingSword(ELEM.kiem.c), a = rnd(0, 6.28), r = rnd(0, 0.8);
      const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, gy = g.ground(x, z);
      sw.rotation.set(Math.PI + rnd(-0.25, 0.25), rnd(0, 6.28), rnd(-0.25, 0.25)); sw.position.set(x, gy + 8, z); sw.visible = false;
      g.scene.add(sw);
      g.fx.push({ kind: 'sword', mesh: sw, col: ELEM.kiem.c, t: -i * 0.035, x, z, gy, src, mul: 0, cosmetic: true });
    }
    ring(g, P, 0xffe9a8, 3, 0.45); if (shown) { loe(g, top, 0xffe9a8, 2.6, 0.36, 0); vet(g, P, ELEM.kiem.c, 2.2, 1.4); }
  } else if (rid === 'vobang') {
    const crit = tgt.frozenT > 0;
    delete M.bang; delete M.loi; unfreeze(tgt);
    hit(g, src, tgt, ctx, R.mul, { crit });
    g.parts.emit(top.x, top.y, top.z, { n: 46, col: 0xcff2ff, col2: 0xffffff, spd: 10, life: 0.6, size: 0.36 });
    iceSpikes(g, P, 7, 0.3, 1.2, 0.8);
    ring(g, P, 0xbfefff, 3.2, 0.4); if (shown) { loe(g, top, ELEM.bang.c, 2.6, 0.4); vang(g, P, ELEM.bang.c, 8, 1); vet(g, P, ELEM.bang.c, 1.9, 1.3); }
  } else if (rid === 'bochoi') {
    for (const k in M) delete M[k]; unfreeze(tgt);
    hit(g, src, tgt, ctx, R.mul);
    g.parts.emit(top.x, top.y, top.z, { n: 40, col: 0xffffff, col2: 0xffe0c0, spd: 3, up: 3, life: 1.1, size: 0.7, grav: -1.5 });
    ring(g, P, 0xffffff, 3, 0.5); if (shown) { loe(g, top, 0xe8f2f6, 2.8, 0.9, 5); tuong(g, P, 0xe8f2f6, 2.8, 1.4, 0.5, 4); }
  } else if (rid === 'quatai') {
    delete M.loi; delete M.hoa;
    ring(g, P, 0xffa060, 4.4, 0.45); ring(g, P, ELEM.loi.c, 3.2, 0.35); if (shown) { loe(g, top, ELEM.hoa.c, 3, 0.6); loe(g, top, ELEM.loi.c, 3, 0.3); vet(g, P, ELEM.hoa.c, 2.8, 1.7); vang(g, P, ELEM.hoa.c, 9, 1.1); }
    g.parts.emit(top.x, top.y, top.z, { n: 50, col: 0xff9a4a, col2: ELEM.loi.c, spd: 10, life: 0.55, size: 0.4 });
    for (const o of shown ? foesNear(g, src, P, R.p.r) : [tgt]) hit(g, src, o, ctx, R.mul, { kb: new V3(o.pos.x - P.x, 0, o.pos.z - P.z).normalize().multiplyScalar(7) });
  } else if (rid === 'hoaloc') {
    delete M.hoa; delete M.phong;
    // mỗi người chỉ một lốc lửa ở một chỗ: kích thêm thì đánh ngay lên con đó
    const L = src.locs = (src.locs || []).filter(l => g.t < l.t);
    if (L.some(l => d2(l.p, P) < R.p.gap)) { hit(g, src, tgt, ctx, R.p.again); onEvent(src, 'react'); return; }
    L.push({ p: P, t: g.t + R.p.dur });
    vet(g, P, ELEM.hoa.c, 2.6, R.p.dur + 0.8); tuong(g, P, ELEM.hoa.c, 2.8, 1.6, 0.45);
    whirl(g, null, P, ELEM.hoa.c, R.p.dur, 2.2, 3.4, {
      every: R.p.every, fn: c => { for (const o of foesNear(g, src, c, R.p.r)) { hit(g, src, o, ctx, R.mul); o.kb.add(new V3(c.x - o.pos.x, 0, c.z - o.pos.z).multiplyScalar(1.4)); } },
    });
  } else if (rid === 'loibao') {
    delete M.loi; delete M.phong;
    const air = tgt.airT > 0; if (shown) { loe(g, top, ELEM.loi.c, 2.4, 0.34); vet(g, P, ELEM.loi.c, 1.9, 1.4); tuong(g, P, ELEM.phong.c, 2.4, 1.6, 0.45); }
    for (let i = 0; i < 3; i++) {
      let done = false;
      fx(g, null, (f) => { if (done || f.t < i * 0.12) return done; done = true; if (!tgt.dead) { g.lightning(tgt.pos, 0xe0c8ff); hit(g, src, tgt, ctx, air ? R.p.air : R.mul); } return true; });
    }
  }
  onEvent(src, 'react');
}

// Phá Thế: chỉ yêu vương & tinh anh
export function addBreak(g, u, n) {
  if (!u || u.dead || !(u.boss || u.elite) || u.stunT > 0) return;
  u.stag = Math.min(100, (u.stag || 0) + n); u.stagT = 4;
  if (u.stag < 100) return;
  u.stag = 0; u.stunT = u.boss ? BREAK.stunBoss : BREAK.stunElite; u.atkT = -1;
  g.text(u.root.position, 'Phá Thế!', 'react', u.h + 1.6, '#ffd76a');
  g.ring(u.pos, 0xffd76a, u.r * 3 + 3, 0.6);
  g.parts.emit(u.pos.x, u.pos.y + u.h * 0.6, u.pos.z, { n: 60, col: 0xffd76a, col2: 0xffffff, spd: 9, life: 0.8, size: 0.45 });
  g.shake = Math.max(g.shake, 0.6); g.hitstop = Math.max(g.hitstop, 0.12);
  g.shockAt(u.pos, u.h * 0.5);
  emit('break', u);
}

// cập nhật dấu mỗi khung hình; trả về true nếu đơn vị đang bị khống chế
export function tickStatus(g, u, dt) {
  const M = u.marks;
  let dis = false;
  if (M) {
    for (const k in M) { M[k].t -= dt; if (M[k].t <= 0) delete M[k]; }
    if (M.hoa) {
      M.hoa.tick -= dt;
      if (Math.random() < 0.35) g.parts.emit(u.pos.x + rnd(-0.3, 0.3), u.pos.y + u.h * rnd(0.3, 0.9), u.pos.z + rnd(-0.3, 0.3), { n: 1, col: ELEM.hoa.c, col2: 0xffe08a, spd: 0.6, up: 2, life: 0.45, size: 0.3, grav: -2 });
      if (M.hoa.tick <= 0) { M.hoa.tick = BURN.every; const s = M.hoa.src; if (s && !s.dead) g.damage(s, u, BURN.mul, { dot: true }); }
    }
    if (M.loi && Math.random() < 0.12) g.parts.emit(u.pos.x, u.pos.y + u.h * 0.6, u.pos.z, { n: 2, col: ELEM.loi.c, col2: 0xffffff, spd: 3, life: 0.2, size: 0.18, grav: 0 });
    if (M.bang) u.slowT = Math.max(u.slowT || 0, 0.2);
  }
  if (u.frzImm > 0) u.frzImm -= dt;
  if (u.stag > 0 && !(u.stunT > 0)) { u.stagT -= dt; if (u.stagT <= 0) u.stag = Math.max(0, u.stag - dt * 8); }
  if (u.stunT > 0) {
    u.stunT -= dt; dis = true;
    if (Math.random() < 0.5) { const a = g.t * 6 + Math.random(); g.parts.emit(u.pos.x + Math.cos(a) * u.r, u.pos.y + u.h + 0.3, u.pos.z + Math.sin(a) * u.r, { n: 1, col: 0xffd76a, spd: 0.3, life: 0.4, size: 0.35, grav: 0, up: 0 }); }
  }
  if (u.frozenT > 0) { u.frozenT -= dt; dis = true; if (u.frozenT <= 0) { u.frozenT = 0.001; unfreeze(u); if (M?.bang) M.bang.n = 1; } }
  u.airY = 0;
  if (u.airT > 0) {
    u.airT -= dt; dis = true;
    const k = 1 - Math.max(0, u.airT) / u.air0;
    u.airY = Math.sin(k * Math.PI) * (1.4 + u.air0 * 1.2);
  }
  return dis;
}
// biểu tượng dấu để hiện cạnh thanh máu
export function markHtml(u) {
  const M = u.marks; if (!M) return u.frozenT > 0 ? '<i style="color:#cff2ff">冰</i>' : '';
  let s = '';
  for (const k of ['kiem', 'loi', 'bang', 'hoa', 'phong']) if (M[k]) s += `<i style="color:${ELEM[k].css}">${ELEM[k].ch}${M[k].n > 1 ? `<sub>${M[k].n}</sub>` : ''}</i>`;
  if (u.frozenT > 0 && !M.bang) s += '<i style="color:#cff2ff">冰</i>';
  return s;
}

// sự kiện mở chiêu nối: 'combo3' | 'dodge' | 'react'
export function onEvent(u, ev) {
  if (!u || u.kind !== 'hero') return;
  const kit = kitOf(u); u.links ||= {};
  for (const id of kit.slots) { const s = SKILL_BY[id]; if (s?.link?.after === ev && !(u.linkCd?.[id] > 0)) u.links[id] = LINK_T; }
}
export function tickHero(u, dt) {
  if (u.cds) for (const k in u.cds) u.cds[k] = Math.max(0, u.cds[k] - dt);
  if (u.links) for (const k in u.links) { u.links[k] -= dt; if (u.links[k] <= 0) delete u.links[k]; }
  if (u.linkCd) for (const k in u.linkCd) u.linkCd[k] = Math.max(0, u.linkCd[k] - dt);
  if (u.spinT > 0) u.spinT -= dt;
  if (u.swiftT > 0) { u.swiftT -= dt; u.slowT = Math.min(u.slowT, 0); u.dodgeCd -= dt * (u.swiftP.dodge - 1); }
}

// ======================================================================
// AI CHỌN CHIÊU (tự động & đối thủ máy)
// ======================================================================
export function aiPick(g, u, tgt, d, near) {
  const kit = kitOf(u);
  u.cds ||= {}; u.links ||= {};
  if ((u.qi || 0) >= QI_MAX && d < 10 && (near >= 3 || tgt.boss || tgt.elite || tgt.kind === 'hero')) return 'ult';
  if (kit.guard && !(u.cds[kit.guard] > 0) && u.mp >= (GUARDS.find(x => x.id === kit.guard)?.mp ?? 30) && (u.hp < u.mhp * 0.55 || near >= 3)) return 'guard';
  let best = -1, bs = 0;
  kit.slots.forEach((id, i) => {
    const sk = SKILL_BY[id]; if (!sk) return;
    const link = u.links[id] > 0 && Math.random() < (u.isPlayer ? 0.7 : 0.5);
    if (!link && ((u.cds[id] || 0) > 0 || u.mp < sk.mp)) return;
    if (d > sk.rng + tgt.r) return;
    let s = 1 + (link ? 5 : 0);
    const el = link ? LINKS[sk.link.to].el : sk.el;
    if (wouldReact(el, tgt.marks)) s += 4;
    if ((g.mode === 'zone' || g.mode === 'tower') && tgt.kind === 'mob') { const Z = g.curAff(); if (el === Z.weak) s += tgt.esh ? 3 : 1; else if (el === Z.res) s -= 0.6; }
    if (sk.aoe && near >= 2) s += 2;
    if (sk.kind === 'dash' && d < 2.5) s -= 2;
    if (sk.id === 'kiemkhi' && d < 2) s -= 0.5;
    // đội chiêu đặt dấu khác hệ lên mục tiêu chưa có dấu
    if (!tgt.marks || !Object.keys(tgt.marks).length) s += 0.5;
    if (s > bs) { bs = s; best = i; }
  });
  return best >= 0 && bs >= 1 ? best : null;
}
