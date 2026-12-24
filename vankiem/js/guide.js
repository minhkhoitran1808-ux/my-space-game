// Vân Kiếm Lục — hướng dẫn nhập môn: mỗi lúc một mẹo ngắn, hiện đúng khi cần, làm xong thì tự tắt
import { S, saveLocal, calcStats, power, powerWith } from './state.js';

const $ = id => document.getElementById(id), touch = () => matchMedia('(pointer: coarse)').matches;
const near = (g, r) => g.units.some(u => u.kind === 'mob' && !u.dead && Math.hypot(u.pos.x - g.player.pos.x, u.pos.z - g.player.pos.z) < r);
const better = () => { if (Object.keys(S.eq).length > 5) return false; const p = power(calcStats()); return S.bag.some(it => powerWith(it) > p); };
// when: lúc nào thì hiện, done: đã biết làm rồi, el: nút cần làm sáng, t: [cảm ứng, bàn phím], max: giây tối đa trên màn hình
const STEPS = [
  { k: 'di', when: () => true, done: (g, m) => m.walk > 4, t: ['Chạm và kéo ở nửa trái màn hình để đi', 'Bấm W A S D để đi, kéo chuột để xoay góc nhìn'], max: 40 },
  { k: 'viec', when: g => g.q1.on && !g.q1.cur, done: g => !!g.q1.cur || S.q1.i > 0, el: 'q1', t: ['Chạm khung nhiệm vụ để tự đi tới người giao việc', 'Bấm khung nhiệm vụ để tự đi tới người giao việc'], max: 30 },
  { k: 'chem', when: g => near(g, 9), done: () => S.cnt.kills > 0, el: '.atk', t: ['Yêu thú ở gần. Chạm nút đỏ để chém', 'Yêu thú ở gần. Bấm chuột trái để chém'], max: 20 },
  { k: 'ne', when: g => g.teles.some(t => Math.hypot(t.x - g.player.pos.x, t.z - g.player.pos.z) < t.r + 1), done: (g, m) => m.dodge, el: '.dg', t: ['Vòng đỏ là nơi sắp trúng đòn. Chạm nút gió để lướt né', 'Vòng đỏ là nơi sắp trúng đòn. Bấm Space để lướt né'], max: 9 },
  { k: 'chieu', when: g => S.cnt.kills > 1 && near(g, 9), done: () => S.cnt.skills > 0, el: '.s1', t: ['Chạm nút chiêu để đánh mạnh hơn, tốn linh lực xanh', 'Bấm phím 1 để ra chiêu, tốn linh lực xanh'], max: 15 },
  { k: 'do', when: g => !near(g, 8) && better(), done: (g, m) => m.eq, el: '[data-p=char]', t: ['Có đồ tốt hơn trong túi. Mở Nhân vật để mặc', 'Có đồ tốt hơn trong túi. Mở Nhân vật (C) để mặc'], max: 15 },
  { k: 'goi', when: g => S.cnt.kills > 5 && !near(g, 8), done: () => S.cnt.pulls > 0, el: '[data-p=gacha]', t: ['Bạn có sẵn 10 vé Thần Binh. Mở Triệu hồi để dùng', 'Bạn có sẵn 10 vé Thần Binh. Mở Triệu hồi (G) để dùng'], max: 15 },
  { k: 'he', when: g => S.skills.slots.filter(Boolean).length > 1 && near(g, 9), done: () => S.cnt.react > 0, el: '.s2', t: ['Đánh hai chiêu khác hệ lên cùng một con để nổ phản ứng', 'Bấm 1 rồi 2: hai chiêu khác hệ lên cùng một con sẽ nổ phản ứng'], max: 15 },
  { k: 'auto', when: g => S.cnt.kills > 11 && !near(g, 8), done: g => g.auto, el: 'autoBtn', t: ['Muốn nghỉ tay thì chạm Tự động', 'Muốn nghỉ tay thì bấm T để tự động'], max: 12 },
  { k: 'thap', when: g => S.lv >= 5 && g.mode !== 'tower' && !near(g, 8), done: g => S.tower.best > 0 || g.mode === 'tower', el: '[data-p=map]', t: ['Trấn Yêu Tháp đã mở. Vào Bản đồ để leo tháp lấy đồ và Linh thạch', 'Trấn Yêu Tháp đã mở. Mở Bản đồ (M) để leo tháp lấy đồ và Linh thạch'], max: 12 },
];

let G, cur = null, T = 0, wait = 0, last = null, lit = null; const M = { walk: 0, dodge: false, eq: false };
const seen = () => (S.guide ||= {});
const find = q => q && (q[0] === '.' ? $('act').querySelector(q) : q[0] === '[' ? $('nav').querySelector(q) : $(q));
function hide() { cur = null; $('tip').hidden = true; lit?.classList.remove('lit'); lit = null; }
function finish(s) { seen()[s.k] = 1; if (cur === s) { hide(); wait = 1.2; } if (STEPS.every(x => S.guide[x.k])) S.tutorial = 1; saveLocal(); }
function show(s) { cur = s; T = 0; $('tip').firstElementChild.textContent = s.t[touch() ? 0 : 1]; $('tip').hidden = false; lit = find(s.el); lit?.classList.add('lit'); }
export function initGuide(game) { G = game; $('tipX').onclick = () => cur && finish(cur); }
export function guideTick(dt) {
  if (S.tutorial || !S.name || !G?.player) { if (cur) hide(); return; }
  const p = G.player, busy = G.mode !== 'zone' || G.duel || G.med || G.boss || p.dead || $('panel').classList.contains('open') || $('modal').classList.contains('open') || !$('start').hidden;
  if (last && !p.dead) M.walk += Math.min(1, Math.hypot(p.pos.x - last.x, p.pos.z - last.z)); last = { x: p.pos.x, z: p.pos.z };
  if (p.dodgeT > 0) M.dodge = true; if (Object.keys(S.eq).length) M.eq = true;
  for (const s of STEPS) if (!seen()[s.k] && s.done(G, M)) finish(s);
  if (busy) { if (cur) hide(); return; }
  if (cur) { if ((T += dt) > cur.max) finish(cur); return; }
  if ((wait -= dt) > 0) return; wait = 0.25;
  const s = STEPS.find(s => !S.guide[s.k] && s.when(G)); if (s && (s.k === 'di' || S.guide.di)) show(s);
}
