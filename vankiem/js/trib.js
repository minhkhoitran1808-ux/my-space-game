// Vân Kiếm Lục — thiên kiếp: đột phá cảnh giới bằng Căn Cơ và tay nghề, không có may rủi
import { TRIB, PILLS, REALMS } from './data.js';
import { S, emit, breakthrough, canBreak, pillFor, foundation, calcStats, power, saveLocal } from './state.js';
import { sfx, vib } from './audio.js';
import { startMed, stopMed } from './med.js';
import { Storm } from './storm.js';

export const TVIEW = { yaw: 0.06, pitch: -0.05, dist: 5.5, ty: 0.98 };

export function tribBlock(g) {
  const p = g.player;
  if (!p || p.dead) return 'Chưa thể đột phá lúc này';
  if (g.mode !== 'zone') return 'Hãy rời trận rồi mới đột phá';
  if (!canBreak()) return 'Tu vi chưa viên mãn hoặc thiếu đan đột phá';
  return null;
}
/** o: {pots: số Hồi Huyết Đan hộ thân, auto: tự hộ thể} */
export function startTrib(g, o = {}) {
  const why = tribBlock(g); if (why) { emit('toast', why); return false; }
  if (g.med) stopMed(g);
  const k = pillFor(), pots = Math.max(0, Math.min(TRIB.pot, S.potions, o.pots | 0)), F = foundation(pots), n = TRIB.n[k], per = n / 3, list = [];
  let at = TRIB.gather;
  for (let i = 0; i < n; i++) {
    const w = Math.floor(i / per), first = i % per === 0;
    at += first ? TRIB.rest + TRIB.lead[w] : TRIB.gap[w] + (Math.random() - 0.5) * 0.24;
    list.push({ at, w, lead: TRIB.lead[w], dmg: TRIB.dmg[w] * TRIB.mul[k] * 9 / n, r: null, tap: null });
  }
  const hp = TRIB.hp0 + TRIB.hp1 * F.sum;
  const T = { ph: 'gather', t: 0, i: 0, list, n, hp, max: hp, auto: !!o.auto, pots, F, k, cnt: { perfect: 0, good: 0, miss: 0 }, wave: -1, end: 0 };
  if (!startMed(g, T)) return false;
  const V = g.void; V.setQi(3); V.storm ||= new Storm(V); V.storm.start(S.set.calm);
  sfx('boss'); emit('trib', T);
  return true;
}
// chạm: tính lệch so với lúc vòng khít. Chạm quá sớm (trước khi vòng tới gần) thì bỏ qua cho đỡ oan
export function guardTap(g) {
  const T = g.med?.trib; if (!T || T.ph !== 'storm') return null;
  const s = T.list[T.i]; if (!s || s.tap) return null;
  const off = T.t - s.at; if (off < -Math.min(0.75, s.lead * 0.6)) return null;
  s.tap = off >= -TRIB.perfect && off <= TRIB.perfect ? 'perfect' : off >= -TRIB.good && off <= TRIB.late ? 'good' : 'miss';
  emit('tribTap', s.tap);
  if (off > 0) resolve(g, T, s); // chạm hơi trễ: sét giáng ngay
  return s.tap;
}
function resolve(g, T, s) {
  const V = g.void, p = g.player;
  s.r = s.tap || (T.auto && Math.random() < TRIB.auto ? 'good' : 'miss'); T.cnt[s.r]++; T.i++;
  const d = s.dmg * (s.r === 'perfect' ? 0 : s.r === 'good' ? TRIB.cut : 1);
  T.hp = Math.max(0, T.hp - d);
  V.storm.strike(s.r, s.w); V.flash = Math.max(V.flash, s.r === 'perfect' ? 0.8 : 0.4);
  g.shake = Math.max(g.shake, S.set.calm ? 0 : s.r === 'miss' ? 0.5 : 0.18);
  sfx('react', 'loi'); if (s.r === 'perfect') sfx('perfect'); else if (s.r === 'miss') sfx('hurt');
  vib(s.r === 'miss' ? 'react' : s.r === 'perfect' ? 'perfect' : 'crit');
  emit('tribHit', { r: s.r, d, T });
  if (T.hp <= 0) finish(g, T, false); else if (T.i >= T.n) finish(g, T, true);
}
function finish(g, T, win) {
  T.ph = win ? 'win' : 'fail'; T.end = 0; g.void.storm.ring(null);
  S.potions = Math.max(0, S.potions - T.pots);
  const a = calcStats(), from = S.lv; T.rs = { win, from: REALMS[T.k].n, to: REALMS[T.k + 1].n, c: REALMS[T.k + 1].c, pill: PILLS[T.k], a: { atk: a.atk, hp: a.hp, def: a.def, cp: power(a) } };
  if (win) {
    S.kiep = 0; breakthrough(); g.refreshPlayer(); const b = calcStats(); T.rs.b = { atk: b.atk, hp: b.hp, def: b.def, cp: power(b) };
    g.player.hp = g.player.mhp; g.void.setQi(2); g.void.pulse(3); g.void.storm.warmTo = 1; g.void.storm.uD.uC.value.set(0xffe08a); g.void.storm.dome = 1.6; sfx('level'); vib('level');
  } else {
    S.exp = Math.floor(S.exp * (1 - TRIB.loss)); S.kiep = Math.min(TRIB.kiepMax, (S.kiep || 0) + 1); sfx('lose'); vib('bossKill');
  }
  T.rs.lv = [from, S.lv]; saveLocal(); emit('tribEnd', T);
}
export function tickTrib(g, dt) {
  const T = g.med.trib, V = g.void; T.t += dt;
  if (T.ph === 'gather' || T.ph === 'storm') {
    const s = T.list[T.i], left = s.at - T.t, on = left <= s.lead;
    if (T.ph === 'gather' && T.t >= TRIB.gather) T.ph = 'storm';
    if (T.ph === 'storm' && s.w !== T.wave) { T.wave = s.w; emit('tribWave', T); sfx('thunder'); }
    V.storm.ring(T.ph === 'storm' && on && !s.tap ? Math.max(-0.06, left / s.lead) : null, Math.abs(left) <= TRIB.perfect);
    if (T.ph === 'storm' && T.t >= s.at + (s.tap ? 0 : TRIB.late)) resolve(g, T, s);
  } else if ((T.end += dt) > (T.ph === 'win' ? 2.8 : 1.9)) { const rs = T; stopMed(g); emit('tribDone', rs); }
}
