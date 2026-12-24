// Vân Kiếm Lục — giao diện: HUD, bảng chức năng, gacha, luận kiếm
import { QI, VIEWS } from './void.js';
import { breathe, breathR, medRate } from './med.js';
import { initTribUi, openTribPrep, closeTribPrep, tribHud } from './tribui.js';
import { DAN,
  ZONES, MOBS, SKILLS, SKILL_BY, ELEM, LINKS, LINK_WHEN, GUARDS, ULTS, REACTIONS, QI_MAX, BOOK_DROPS, PAGES_LEARN, TIER_MAX, TIER_MUL, tierCost, STORY, SLOTS, SLOT_BY, GRADES, STAT_NAMES, PCT_STATS, DIVINE, DIVINE_BY, BEASTS, BEAST_BY, CRAR,
  ITEM_NAMES, ROLE_NAMES, BSTAT_NAMES, SHIELD, TOWER_UNLOCK, towerFloor, DUNGEONS, DUN_FREE, SETS, MED, medHp, medDef, GACHA, PILLS, REALMS, realmOf, ACH, DAILY, RANKS, rankOf, DAO_NAMES, LEVEL_CAP, VERSION,
} from './data.js';
import {
  S, on, emit, calcStats, power, powerSplit, powerWith, itemMain, itemName, equip, unequip, bestEquip, enhance, enhCost,
  ENH_MAX, refine, refineCost, salvage, salvageValue, pullBeast, pullWeapon, canStar, starUp, toggleTeam, teamSlots, achState, claimAch,
  claimDaily, claimLogin, readyCount, ensureDaily, canBreak, foundation, maxedRealm, pillFor, expNeed, saveLocal, wipe,
  setState, rnd, ri, pick, track, beastMult, BAG_CAP, STASH_CAP, skillTier, canUpgrade, upgradeSkill, setSlot, setGuard, storyState, claimStory, setCount, dunLeft, medState, rewardText,
} from './state.js';
import { itemShot } from './models.js';
import { lookKey } from './weapon.js';
import { neState, nePower, tierOf, EYES, NE_MAX, fastAt } from './nedon.js';
import { defaultKit, ultOf, quickOf } from './skills.js';
import { portrait } from './models.js';
import { sfx, vib, applyVol } from './audio.js';
import { DUEL_HP } from './game.js';
import { pDan, danBusy } from './danui.js';
import { initSys, enter, statusCard, wireStatus, realmCard, wireRealm } from './sysui.js';
import { initLook, openLook } from './lookui.js';
import { initFit, openFit, fitCount } from './trangphuc.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => {
  n = Math.floor(n || 0);
  if (n < 10000) return n.toLocaleString('vi-VN');
  const u = ['K', 'M', 'B']; let i = -1;
  while (n >= 1000 && i < 2) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n)) + u[i];
};
const sv = (k, v) => PCT_STATS.has(k) ? `+${(Math.round(v * 10) / 10).toLocaleString('vi-VN')}%` : `+${fmt(v)}`;
const ICON = {
  char: '<path d="M20 4 9.5 14.5M20 4h-4.5M20 4v4.5M7 12l5 5M5 19l3-3M4.5 15.5l4 4"/>',
  beast: '<circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="17" cy="9" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-2 2.5-4 2.5S8 19 8 17Z"/>',
  gacha: '<path d="M12 2v3M9 5h6M7 9c0-2 2.2-4 5-4s5 2 5 4v6c0 2-2.2 4-5 4s-5-2-5-4Z M12 19v3M7 12h10"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z M9 4v14 M15 6v14"/>',
  duel: '<path d="M4 4l11 11M4 4h3.5M4 4v3.5M20 4 9 15M20 4h-3.5M20 4v3.5M6 16l2 2M18 16l-2 2M7.5 19.5l-2 1M16.5 19.5l2 1"/>',
  quest: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M9 9h7M9 13h7M9 17h4"/>',
  skill: '<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/><circle cx="12" cy="7.5" r="1"/><circle cx="12" cy="16.5" r="1"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
};
// biểu tượng chiêu thức
export const SK_ICON = {
  kiemkhi: '<path d="M17 3a9 9 0 1 0 4 12A7 7 0 0 1 17 3Z"/>',
  vankiem: '<path d="M6 3v11M12 3v13M18 3v11M4 14l2 3 2-3M10 16l2 3 2-3M16 14l2 3 2-3"/>',
  tuloi: '<circle cx="12" cy="12" r="7.5"/><path d="M13 6.5l-3 5.5h4l-3 5.5"/>',
  hanbang: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2"/>',
  toanphong: '<path d="M3 8c4-3.5 14-3.5 18 0M5 12c3-2.5 11-2.5 14 0M7 16c3-1.8 7-1.8 10 0M10 20c1-.7 3-.7 4 0"/>',
  lietdiem: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6Z"/>',
  loidon: '<path d="M13 2 4 14h7l-2 8 11-13h-7l2-7Z"/>',
  suongtoa: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M7 9l10 6M7 15l10-6"/>',
  hoalong: '<path d="M4 20 14 6M8 21 19 9M3 15 11 3"/><path d="M14 6l1-3 1 3M19 9l2-1-1 2M11 3l1-1"/>',
  phongdon: '<path d="M3 12h11M5 8h7M5 16h7"/><path d="M14 6c4 0 7 3 7 6s-3 6-7 6"/>',
  thienloi: '<path d="M12 2 8 9h4l-3 6"/><path d="M18 5l-3 5h3l-2 5M4 8l2 1-2 3"/><ellipse cx="12" cy="19" rx="8" ry="2.6"/>',
  xichviem: '<path d="M3 12c4-1 6-5 11-7-1 3 1 4 7 3-2 2-2 5 0 8-6-1-8 0-7 3-5-2-7-6-11-7Z"/><path d="M9 12h7"/>',
  bangxuyen: '<path d="M2 21h20M4 21l2-6 2 6M9 21l2.5-10L14 21M15 21l3-17 3 17"/>',
  phongnhan: '<path d="M4 14C5 7 11 3 19 4c-6 1-9 4-10 9Z"/><path d="M20 12c0 5-4 8-9 8M11 20l3-2.5M11 20l3 2"/>',
  ngukiem: '<path d="M12 2v13M9.5 15h5M12 15v4M5 6l3 10M19 6l-3 10M2.5 12 6 18M21.5 12 18 18"/>',
  huyenbang: '<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6Z"/><path d="M12 7.5v9M8 9.700l8 4.600M8 14.300l8-4.600"/>',
  phongthan: '<path d="M7 20h7c3 0 5-1 6-3l-6-3V4H8v9c0 3-1 4-1 7Z"/><path d="M2 8h4M1 12h5M3 16h3"/>',
  kimquang: '<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6Z"/><path d="M9 12l2 2 4-4"/>',
  ult: '<path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.5-.5Z"/>',
};
const skSvg = id => `<svg viewBox="0 0 24 24">${SK_ICON[id] || ''}</svg>`;
const NAV = [['char', 'Nhân vật'], ['skill', 'Tâm pháp'], ['beast', 'Linh thú'], ['gacha', 'Triệu hồi'], ['map', 'Bản đồ'], ['duel', 'Luận kiếm'], ['quest', 'Nhiệm vụ'], ['set', 'Cài đặt']];

let G, N;
const PORT = {};
function port(key, arch, look, size = 160, ang) {
  if (!PORT[key]) { try { PORT[key] = portrait(arch, look, size, ang); } catch (e) { PORT[key] = ''; } }
  return PORT[key];
}
const beastImg = b => port('b_' + b.id, b.arch, b.look, 160, b.arch === 'serpent' ? 0.9 : 0.6);
// ảnh đại diện tự chọn: chỉ nằm trong bộ nhớ máy này, không vào bản lưu nên không gửi lên mạng
const AVA = 'vankiem_avatar';
let ava = null; try { ava = localStorage.getItem(AVA); } catch (e) { }
if (ava && !ava.startsWith('data:image/jpeg;base64,')) ava = null;
function setAva(v) {
  ava = v; let ok = true;
  try { v ? localStorage.setItem(AVA, v) : localStorage.removeItem(AVA); } catch (e) { ok = false; }
  toast(!v ? 'Đã bỏ ảnh đại diện' : ok ? 'Đã đổi ảnh đại diện' : 'Đã đổi ảnh, nhưng máy không cho lưu lại');
}
const faceImg = () => ava || heroImg();
async function pickAva(file) {
  if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  try { img.src = url; await img.decode(); } catch (e) { URL.revokeObjectURL(url); toast('Không đọc được ảnh này'); return; }
  modal(`<h2>Căn ảnh đại diện</h2><p class="muted">Kéo để dời, dùng thanh trượt để phóng to.</p><canvas id="avaC" width="320" height="320"></canvas>
    <input type="range" id="avaZ" min="1" max="6" step="0.01" value="1" aria-label="Phóng to"><div class="row"><button class="btn gold grow" data-v="ok">Dùng ảnh này</button><button class="btn" data-v="x">Hủy</button></div>
    <p class="tip">Ảnh chỉ lưu trên máy này, không gửi lên mạng.</p>`, false);
  const c = $('avaC'), x = c.getContext('2d'), N = 320, w = img.naturalWidth, h = img.naturalHeight, base = N / Math.min(w, h);
  let z = 1, cx = w / 2, cy = h / 2, last = null;
  const draw = () => {
    const s = base * z, half = N / 2 / s;
    cx = Math.min(w - half, Math.max(half, cx)); cy = Math.min(h - half, Math.max(half, cy));
    x.clearRect(0, 0, N, N); x.drawImage(img, N / 2 - cx * s, N / 2 - cy * s, w * s, h * s);
  };
  draw();
  c.onpointerdown = e => { e.preventDefault(); last = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch (_) { } };
  c.onpointermove = e => { if (!last) return; const k = N / c.getBoundingClientRect().width / (base * z); cx -= (e.clientX - last[0]) * k; cy -= (e.clientY - last[1]) * k; last = [e.clientX, e.clientY]; draw(); };
  c.onpointerup = c.onpointercancel = () => { last = null; };
  $('avaZ').oninput = e => { z = +e.target.value; draw(); };
  $('mb').onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    if (b.dataset.v === 'ok') setAva(c.toDataURL('image/jpeg', 0.88));
    $('mb').onclick = null; URL.revokeObjectURL(url); closeModal(); if (panel) render();
  };
}
const heroImg = () => port('hero_' + JSON.stringify(S.look || {}), 'hero', S.look || {}, 200, 0.4);

// ======================================================================
export function initUI(game, net) {
  G = game; N = net;
  // menu
  $('nav').innerHTML = NAV.map(([k, n]) => `<button data-p="${k}" aria-label="${n}"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${n}<span class="dot" hidden></span></button>`).join('');
  $('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) togglePanel(b.dataset.p); });
  $('px').onclick = closePanel;
  $('autoBtn').onclick = () => G.toggleAuto();
  // nút hành động
  for (const b of $('act').querySelectorAll('button')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.press(k, true); });
    const upf = e => { e.preventDefault(); G.press(k, false); };
    b.addEventListener('pointerup', upf); b.addEventListener('pointerleave', upf); b.addEventListener('pointercancel', upf);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  $('bossBtn').onclick = () => { if (!G.summonBoss()) toast('Chưa thể khiêu chiến lúc này'); };
  $('modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && modalDismiss) closeModal(); });
  initTribUi({ G: game, openPanel, closePanel, modal, closeModal, fmt });
  initSys(); initLook({ G: game, closePanel, toast, enter }); initFit({ G: game, closePanel, toast, feed, enter });
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (G.med?.trib || document.body.classList.contains('trb')) { if (e.key === 'Escape') closeTribPrep(); return; }
    const k = e.key.toLowerCase();
    if (k === 'escape') { if ($('modal').classList.contains('open')) { if (modalDismiss) closeModal(); } else closePanel(); }
    const map = { c: 'char', v: 'skill', b: 'beast', g: 'gacha', m: 'map', p: 'duel', n: 'quest' };
    if (map[k] && !G.duel) togglePanel(map[k]);
  });

  on('loot', list => { for (const l of list) feed(l.it ? `${l.salv ? 'Phân giải ' : ''}${itemName(l.it)}${l.stash ? ' (vào Kho tạm)' : ''}` : l.txt, l.it ? GRADES[l.it.g].c : l.c); });
  on('toast', toast);
  on('banner', b => banner(b.t, b.s, b.boss));
  on('levelup', lv => { feed(`Tu vi tăng: cấp ${lv}`, '#e6c068'); if (lv === 15 || lv === 30) toast('Mở thêm một ô xuất chiến linh thú'); });
  on('bottleneck', () => { if (!bottleT || performance.now() - bottleT > 30000) { bottleT = performance.now(); toast(S.lv >= LEVEL_CAP ? 'Đã đạt giới hạn cấp của bản này' : `Bình cảnh! Cần ${PILLS[pillFor()]} để đột phá (Nhân vật → Tu luyện)`); } });
  on('auto', v => { $('autoBtn').classList.toggle('on', v); $('autoBtn').setAttribute('aria-pressed', v); });
  on('zone', () => { closePanel(); renderZoneHud(); });
  on('npc', D => { const b = $('npcBtn'); b.hidden = !D; if (D) b.lastElementChild.innerHTML = `${D.board || D.use ? D.btn : 'Nói chuyện'}<small>${esc(D.n)}</small>`; });
  on('q1', q1Event); $('q1').onclick = () => { if (G.q1.hud().brk) return openPanel('char'); if (!G.q1.st.cur && !G.q1.next()) talkQ1({ board: 1 }); else if (!G.q1.walk()) openPanel('quest'); else toast('Đang tự tìm đường. Chạm cần di chuyển để dừng'); };
  on('talk', talk);
  on('story', () => { const s = storyState(); if (s) feed(`Nhiệm vụ mới: ${s.q.n}`, '#e6c068'); });
  $('npcBtn').onclick = () => { const n = G.npcNear; if (!n) return; if (n.D.use) { sfx('open'); n.D.chest >= 0 ? G.ruong.open(n) : G.q1.use(n); } else talk(n.D); };
  $('story').onclick = () => { const s = storyState(); if (!s) return; if (s.ready || !s.q.go) openPanel('quest'); else openPanel(...s.q.go); };
  on('towerStart', () => { closePanel(); renderZoneHud(); });
  on('towerEnd', d => setTimeout(() => towerResult(d), d.win ? 1300 : 900));
  $('medBtn').onclick = () => { closePanel(); G.toggleMed(); };
  $('medRing').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); breathe(G); });
  $('medOut').onclick = () => G.toggleMed();
  // hư không: hệ màu linh khí, góc máy, ẩn giao diện để ngắm
  $('vdQi').innerHTML = QI.map((q, i) => `<button data-q="${i}" role="radio" aria-label="${q.n}" title="${q.n}" style="background:linear-gradient(135deg,${q.s},${q.p} 55%,${q.a})"></button>`).join('');
  $('vdQi').onclick = e => { const i = e.target.dataset.q; if (i === undefined) return; S.set.qi = +i; G.void?.setQi(+i); voidUi(); saveLocal(); };
  $('vdCam').onclick = () => { const m = G.med; if (!m) return; m.view = m.glide ? (m.view + 1) % VIEWS.length : m.view; m.glide = true; voidUi(); };
  $('vdHide').onclick = () => { const z = $('hud').classList.toggle('zen'); $('vdHide').setAttribute('aria-label', z ? 'Hiện giao diện' : 'Ẩn giao diện'); };
  on('med', m => { $('hud').classList.toggle('sit', !!m); $('hud').classList.toggle('kiep', !!m?.trib); $('hud').classList.remove('zen'); document.body.classList.toggle('void', !!m); if (m) voidUi(); $('med').hidden = !m || !!m.trib; $('medBtn').classList.toggle('on', !!m); if (m) { medSig = ''; $('medMsg').className = ''; $('medMsg').textContent = 'Chạm màn hình khi vòng khí thu nhỏ nhất'; medHud(); } });
  on('breath', ({ r }) => { const s = medState(), n = G.med?.combo || 0, el = $('medMsg'); el.className = r; el.textContent = r === 'perfect' ? (s.gate ? `Thông mạch ${G.med?.open || 0}/${MED.gate}` : `Hoàn mỹ! Khí tụ nhanh hơn ${n * 20}%`) : r === 'good' ? 'Khá, canh kỹ thêm chút nữa' : 'Lệch nhịp, làm lại nào'; });
  on('neup', n => { feed(`Né Đòn bậc ${n}`, '#7fe6ff'); if (n % 4 === 0) banner(`Né Đòn bậc ${n}`, 'Nhìn chiêu của yêu thú sớm hơn'); });
  on('medup', ({ t, big, mer }) => { feed(`Sinh Lực tầng ${t}`, '#8ff0d8'); if (big) banner(`Thông ${mer}`, `Sinh lực +${pct(medHp(t))}% · Phòng +${medDef(t)}%`); });
  on('bless', opts => {
    const T = G.tower;
    modal(`<h2>Chọn phúc duyên</h2><p class="muted">Qua ải ${T.wave}/${T.F.waves}. Có tác dụng tới hết lượt này.${G.auto ? ' Đang tự động: sau 3 giây sẽ tự chọn.' : ''}</p>
      <div class="col">${opts.map((b, i) => `<button class="btn bless" data-b="${i}"><b>${b.n}</b><small>${b.d}</small></button>`).join('')}</div>
      ${T.bless.length ? `<p class="tip">Đang có: ${T.bless.map(b => b.n).join(', ')}</p>` : ''}`, false);
    $('mb').onclick = e => { const b = e.target.closest('[data-b]'); if (b) G.takeBless(+b.dataset.b); };
    closePanel(); G.input.atk = false;
  });
  on('blessed', b => { closeModal(); feed(`Phúc duyên: ${b.n}`, '#ffe08a'); });
  on('skills', () => { actIcons(); schedule(); });
  on('levelup', l => { if (l === DAN.lv) setTimeout(() => { banner('Đan Điền', 'Đã mở lưới Linh Ấn: Nhân vật → Đan Điền'); feed('Đan Điền đã mở, 5 Linh Ấn đang chờ', '#8fe08a'); }, 2600); });
  on('learn', sk => { banner(sk.n, 'Lĩnh ngộ chiêu thức mới'); feed(`Lĩnh ngộ: ${sk.n}`, ELEM[sk.el].css); actIcons(); });
  on('discover', rid => { const R = REACTIONS[rid]; toast(`Khám phá tổ hợp: ${R.n} (+50 Linh thạch)`); });
  on('ultFlash', c => { const f = $('flash'); f.style.setProperty('--fc', c); f.classList.add('ult'); setTimeout(() => f.classList.remove('ult'), 140); });
  on('hurt', () => { const f = $('flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 80); });
  on('equip', () => schedule());
  on('team', () => schedule());
  on('track', () => dots());
  on('countdown', n => { const c = $('count'); c.style.display = 'block'; c.textContent = n > 0 ? n : 'Chiến!'; if (n <= 0) setTimeout(() => (c.style.display = 'none'), 700); });
  on('duelStart', d => duelHud(true));
  on('duelEnd', d => setTimeout(() => duelResult(d), 900));
  on('challenge', ch => incoming(ch));
  on('peers', () => { if (panel === 'duel') schedule(); });
  on('net', () => { if (panel === 'duel') schedule(); });
  on('reset', () => { renderZoneHud(); schedule(); actIcons(); });
  on('acct', () => { if (panel === 'set') schedule(); const sl = $('startLogin'); if (sl) { sl.hidden = !(N.acct?.acct.on && N.acct.acct.state === 'online' && N.acct.acct.kind === 'guest'); sl.onclick = () => acctForm(false); const nt = sl.parentNode.querySelector('.note'); if (nt && N.acct?.acct.state === 'online') nt.textContent = `Tiến trình tự lưu online. Bản thử nghiệm ${VERSION}.`; } });
  on('acctConflict', c => modal(`<h2>Chọn tiến trình</h2>
    <p>Tài khoản này đã có tiến trình trên mạng: <b>${esc(c.name || 'Đạo hữu')}</b>, cấp <b>${c.lv}</b>.</p>
    <p>Máy này đang có: <b>${esc(c.mine.name || 'Đạo hữu')}</b>, cấp <b>${c.mine.lv}</b>.</p>
    <p class="muted">Bên không được chọn sẽ bị thay thế.</p>
    <div class="acts"><button class="btn ghost" data-a="mine">Giữ tiến trình máy này</button><button class="btn gold" data-a="remote">Dùng tiến trình tài khoản</button></div>`, false));
  $('mb').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if ((a === 'mine' || a === 'remote') && N.conflict) { N.resolveConflict(a === 'remote'); closeModal(); if (a === 'remote') G.startZone(Math.max(0, Math.min(S.zone, S.unlocked - 1))); } });
  dots(); actIcons();
}
let bottleT = 0;

// ---------- thông báo ----------
export function toast(s) {
  const d = document.createElement('div'); d.textContent = s;
  $('toast').appendChild(d);
  while ($('toast').children.length > 3) $('toast').firstChild.remove();
  setTimeout(() => d.remove(), 2600);
}
function feed(s, c) {
  const d = document.createElement('div'); d.textContent = s; d.style.borderLeftColor = c || '#e6c068'; d.style.color = c || '';
  $('feed').appendChild(d);
  while ($('feed').children.length > 6) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 4200);
}
let bannerT;
function banner(t, s, boss) {
  const b = $('banner'); b.querySelector('h2').textContent = t; b.querySelector('p').textContent = s || '';
  b.className = 'show' + (boss ? ' boss' : '');
  clearTimeout(bannerT); bannerT = setTimeout(() => (b.className = boss ? 'boss' : ''), 2800);
}

// ---------- HUD ----------
let hudT = 0, miniT = 0, hudSlots = '';
export function hudTick(dt) { medHud();
  const p = G.player; if (!p) return;
  setBar($('hpBar'), p.hp, p.mhp, p.ghp, `${fmt(p.hp)} / ${fmt(p.mhp)}`);
  $('mpBar').firstChild.style.width = (p.mp / p.mmp * 100) + '%';
  const qb = $('qiBar'), qv = Math.min(1, (p.qi || 0) / QI_MAX);
  qb.firstChild.style.width = (qv * 100) + '%'; if (qb._f !== (qv >= 1)) { qb._f = qv >= 1; qb.classList.toggle('full', qv >= 1); }
  // nút kỹ năng
  const sk = S.skills.slots.join() + S.skills.guard;
  if (sk !== hudSlots) { hudSlots = sk; actIcons(); }
  const btns = $('act').children;
  for (const b of btns) {
    const k = b.dataset.k;
    let cd = 0, max = 1, lock = false, nomp = false;
    if (k[0] === 's' && k.length === 2 && k[1] <= '4') {
      const id = S.skills.slots[+k[1] - 1], sk = SKILL_BY[id];
      if (sk) { cd = p.cds[id] || 0; max = sk.cd * (1 - (p.st.cdr || 0) / 100); nomp = p.mp < sk.mp; }
      const lk = !!(sk && p.links?.[id] > 0);
      if (b._lk !== lk) { b._lk = lk; b.classList.toggle('link', lk); }
      const t = b.querySelector('.cdt'); const txt = cd > 0 && !lk ? Math.ceil(cd) : '';
      if (t.textContent !== String(txt)) t.textContent = txt;
      if (lk) nomp = false;
    } else if (k === 'sg') {
      const g = GUARDS.find(x => x.id === S.skills.guard);
      lock = !g || S.lv < g.lv;
      if (g) { cd = p.cds[g.id] || 0; max = g.cd * (1 - (p.st.cdr || 0) / 100); nomp = p.mp < g.mp; }
      const t = b.querySelector('.cdt'); const txt = lock ? `Lv${g ? g.lv : ''}` : cd > 0 ? Math.ceil(cd) : '';
      if (t.textContent !== String(txt)) t.textContent = txt;
    } else if (k === 'su') {
      const q = Math.min(1, (p.qi || 0) / QI_MAX);
      b.style.setProperty('--q', (q * 100).toFixed(1) + '%');
      if (b._r !== (q >= 1)) { b._r = q >= 1; b.classList.toggle('ready', q >= 1); }
    } else if (k === 'dodge') { cd = Math.max(0, p.dodgeCd); max = 0.85; }
    else if (k === 'pot') { cd = Math.max(0, p.potCd); max = 8; }
    const c = b.querySelector('.cd');
    if (c) c.style.setProperty('--p', (cd > 0 ? cd / max * 100 : 0) + '%');
    b.classList.toggle('lock', lock); b.classList.toggle('nomp', nomp && !lock);
  }
  if (G.duel) {
    const D = G.duel, e = G.enemyHero;
    $('dClock').textContent = Math.max(0, Math.ceil(D.t));
    setBar($('dH1'), p.hp, p.mhp, p.ghp, `${Math.ceil(p.hp / p.mhp * 100)}%`);
    if (e) setBar($('dH2'), e.hp, e.mhp, e.ghp, `${Math.ceil(e.hp / e.mhp * 100)}%`);
  }
  hudT -= dt;
  if (hudT <= 0) { hudT = 0.12; slowHud(); }
  miniT -= dt;
  if (miniT <= 0) { miniT = 0.1; minimap(); storyHud(); q1Hud(); }
}
function setBar(el, v, m, g, txt) {
  el.children[1].style.width = Math.max(0, v / m * 100) + '%';
  el.children[0].style.width = Math.max(0, (g ?? v) / m * 100) + '%';
  if (el.children[2] && el.children[2].textContent !== txt) el.children[2].textContent = txt;
}
function slowHud() {
  const p = G.player;
  const r = realmOf(S.lv);
  $('nm').textContent = S.name || 'Đạo hữu';
  $('rl').textContent = r.name; $('rl').style.color = r.c;
  $('lvTag').textContent = 'Cấp ' + S.lv;
  $('expBar').firstChild.style.width = Math.min(100, S.exp / expNeed(S.lv) * 100) + '%';
  $('expBar').firstChild.style.background = maxedRealm() ? '#c9a8ff' : '';
  $('cLS').textContent = fmt(S.stones); $('cSV').textContent = fmt(S.silver); $('cIR').textContent = fmt(S.iron);
  $('potN').textContent = S.potions;
  const av = $('av'); const img = faceImg(); if (img && av._img !== img) { av.style.backgroundImage = `url(${img})`; av._img = img; av.classList.toggle('photo', !!ava); }
  if (G.mode === 'zone' || G.mode === 'tower') {
    const b = G.boss, tw = G.mode === 'tower';
    $('bossG').hidden = !!b;
    $('bossBtn').hidden = tw || !!b || G.zoneKills < 40;
    $('bossBar').hidden = !b;
    if (b) { $('bossBar').firstChild.textContent = `${b.name} · Cấp ${b.lv}${b.stunT > 0 ? ' · PHÁ THẾ' : ''}`; setBar($('bossBar').lastChild, b.hp, b.mhp, b.ghp); const sg = $('bossStg'); sg.firstChild.style.width = (b.stunT > 0 ? 100 : (b.stag || 0)) + '%'; sg.classList.toggle('on', b.stunT > 0);
      const es = $('bossEsh'); es.hidden = !b.esh;
      if (b.esh) { const Z = G.curAff(), E = ELEM[b.esh.el]; es.firstChild.style.width = (100 * b.esh.pts / SHIELD.pts) + '%'; es.firstChild.style.background = E.css; es.lastChild.textContent = `Giáp ${E.n} · ${Z.weak ? 'đánh hệ ' + ELEM[Z.weak].n + ' hoặc' : 'đánh khác hệ hoặc'} kích phản ứng để phá · ${Math.ceil(b.esh.t)}s`; } }
    else if (tw) { const T = G.tower, n = G.units.filter(u => u.kind === 'mob' && !u.dead).length;
      setBar($('bossG').firstChild, T.wave, T.F.waves, T.wave, T.choose ? 'Chọn phúc duyên' : T.start > 0 ? 'Chuẩn bị…' : `${T.F.dun !== undefined ? 'Ải' : 'Đợt'} ${T.wave}/${T.F.waves} · còn ${n} yêu thú · ${Math.max(0, Math.ceil(T.t))}s`); }
    else { const k = G.zoneKills; setBar($('bossG').firstChild, k, 40, k, k >= 40 ? 'Yêu vương đã cảm nhận sát khí' : `Sát khí ${k}/40`); }
  }
}
// ---------- nhiệm vụ map 1 ----------
let q1Key = '';
function q1Hud() {
  const el = $('q1'), show = G.q1.on && !G.duel; if (el.hidden === show) { el.hidden = !show; document.body.classList.toggle('hasq1', show); if (!show) { q1Key = ''; $('story').style.marginTop = ''; } } if (!show) return;
  const h = G.q1.hud(), k = h.b + h.t + h.d + !!G.q1.nav + $('story').hidden; if (k === q1Key) return; q1Key = k;
  el.classList.toggle('ok', !!h.ok); el.classList.toggle('go', !!G.q1.nav); el.title = `${h.b}: ${h.t}`; el.innerHTML = `<b>${esc(h.b)}</b><span>${esc(h.t)}</span>${h.d ? `<i>${h.d}</i>` : ''}`;
  $('story').style.marginTop = el.offsetHeight + 4 + 'px';
}
const q1Reward = q => [`${fmt(G.q1.exp(q))} Tu vi`, rewardText(q.r || {})].filter(Boolean).join(' · ');
function q1Event(e) {
  if (e.t === 'new') { feed(`Nhận việc: ${e.q.n}`, '#e6c068'); sfx('open'); }
  else if (e.t === 'ready') { toast(`${e.q.n}: xong việc, về báo tin nhé`); sfx('level'); }
  else { toast(`${e.q.n}: +${fmt(e.x)} Tu vi · ${rewardText(e.q.r || {})}`); sfx('level'); if (!G.q1.next() && e.q === G.q1.set.Q.at(-1)) banner(`${G.q1.set.name} bình yên`, `Bảng cáo thị ở ${G.q1.set.brd} luôn có việc mới`); }
  dots();
}
function talkQ1(D) {
  const Q = G.q1, I = D.board ? null : Q.info(D); let say, card = '', main = '', offer = null; const cd = (q, x) => `<div class="card"><b>${q.n}</b><div class="muted">${x}</div><div class="muted">Thưởng: ${q1Reward(q)}</div></div>`, goal = q => q.s.map(s => s.x + (s.n > 1 && s.t !== 'use' ? ` ×${s.n}` : '')).join(', ') || `Tới gặp ${G.q1.set.N.find(n => n.id === q.to).n}`;
  if (D.board) {
    D = { n: 'Bảng cáo thị', job: `Đã làm ${G.q1.st.n || 0} việc` };
    if (Q.cur) { const q = Q.def(); say = 'Đang có việc dở tay. Làm xong rồi hãy nhận việc mới.'; card = cd(q, goal(q)); if (Q.cur.b) main = '<button class="btn" data-n="quit">Bỏ việc này</button>'; }
    else { offer = Q.offerBoard(); say = offer.d; card = cd(offer, goal(offer)); main = '<button class="btn gold" data-n="take">Nhận việc</button><button class="btn" data-n="more">Xem tờ khác</button>'; }
  } else if (I.st === 'offer') { say = I.q.d; card = cd(I.q, goal(I.q) + (S.lv < I.q.lv ? ` · nên đạt cấp ${I.q.lv}` : '')); main = '<button class="btn gold" data-n="yes">Để ta lo</button>'; }
  else if (I.st === 'done') { say = I.q.e; card = cd(I.q, 'Đã hoàn thành'); main = '<button class="btn gold" data-n="claim">Nhận thưởng</button>'; }
  else if (I.st === 'busy') { say = I.q.d; card = cd(I.q, goal(I.q)); main = '<button class="btn gold" data-n="go">Dẫn đường</button>'; }
  else { say = pick(D.say); if (I.st === 'wait') card = '<div class="card muted">Làm xong tờ cáo thị đang giữ rồi hãy quay lại đây.</div>'; }
  modal(`<h2>${D.n}</h2><p class="muted">${D.job}</p><p class="say">${say}</p>${card}<div class="row q1b">${main}<button class="btn" data-n="x">Cáo từ</button></div>`, true);
  $('mb').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.n; $('mb').onclick = null; closeModal();
    if (a === 'yes') { Q.accept(); } else if (a === 'claim') { Q.claim(); if (Q.info(D).st === 'offer') talkQ1(D); } else if (a === 'go') Q.walk(); else if (a === 'take') Q.takeBoard(offer); else if (a === 'more') talkQ1({ board: 1 }); else if (a === 'quit') { Q.drop(); talkQ1({ board: 1 }); }
  };
}
// ---------- cư dân & chính tuyến ----------
let storyKey = '';
function storyHud() {
  const s = storyState(), el = $('story'), show = !!s && !G.duel && G.mode === 'zone';
  if (el.hidden === show) el.hidden = !show;
  if (!show) return;
  const k = S.quest.i + '|' + s.v + s.ready; if (k === storyKey) return; storyKey = k;
  el.classList.toggle('ok', s.ready);
  el.title = `${s.q.n}: ${s.q.t}`; el.innerHTML = `<span>${s.ready ? 'Xong! Nhận thưởng' : s.q.t}</span>${!s.ready && s.goal > 1 ? `<i>${fmt(s.v)}/${fmt(s.goal)}</i>` : ''}`;
}
function talk(D) {
  if (!D || G.duel || $('modal').classList.contains('open')) return;
  if (D.chest >= 0) return G.ruong.open(G.npcNear);
  if (D.use) return G.q1.use(G.npcNear);
  sfx('open'); G.input.atk = false; if (D.q1 || D.board) return talkQ1(D);
  let body = `<p class="say">${pick(D.say)}</p>`, main = D.btn ? `<button class="btn gold" data-n="act">${D.btn}</button>` : '';
  if (D.btn2) main += `<button class="btn" data-n="act2">${D.btn2}</button>`;
  if (D.quest) {
    const first = storyState()?.q.g[0] === 'talk';
    if (first) S.quest.talk = true;
    const s = storyState();
    if (s) {
      body = `<p class="say">${first ? 'Ngươi tới rồi. Ta là Lão Mộc, trông coi thôn này. Yêu khí đang lan ra bảy vùng đất, kiếm tu trẻ như ngươi nên bắt đầu từ việc nhỏ.' : s.ready ? 'Làm tốt lắm! Đây là chút lòng thành của thôn.' : s.q.d}</p>
        <div class="card"><b>${s.q.n}</b><div class="muted">${s.q.t} · ${fmt(s.v)}/${fmt(s.goal)}</div><div class="muted">Thưởng: ${rewardText(s.q.r)}</div></div>`;
      main = s.ready ? '<button class="btn gold" data-n="claim">Nhận thưởng</button>' : s.q.go ? '<button class="btn gold" data-n="go">Đi ngay</button>' : '';
    }
  }
  modal(`<h2>${D.n}</h2><p class="muted">${D.job}</p>${body}<div class="col">${main}<button class="btn" data-n="x">Cáo từ</button></div>`, true);
  $('mb').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.n; $('mb').onclick = null; closeModal();
    if (a === 'claim') { takeStory(); if (storyState()) talk(D); }
    else if (a === 'go') openPanel(...storyState().q.go);
    else if (a === 'act' && D.act === 'heal') { const n = G.npcHeal(); toast(n ? `Đã hồi phục. Bạch Chỉ tặng ${n} Hồi Huyết Đan` : 'Đã hồi phục hoàn toàn'); }
    else if (a === 'act') openPanel(...D.act);
    else if (a === 'act2') openPanel(...D.act2);
  };
}
function takeStory() {
  const q = claimStory(); if (!q) return false;
  toast(`${q.n}: +${rewardText(q.r)}`); sfx('level');
  if (!storyState()) banner('Chính tuyến viên mãn', 'Lão Mộc pha sẵn ấm trà chờ ngươi');
  dots(); return true;
}
function renderZoneHud() {
  if (G.mode === 'tower' && G.tower) {
    const F = G.tower.F;
    if (F.dun !== undefined) { $('zn').innerHTML = `${DUNGEONS[F.dun].n}<small>Kháng <b style="color:${ELEM[F.res].css}">${ELEM[F.res].n}</b> · sợ <b style="color:${ELEM[F.weak].css}">${ELEM[F.weak].n}</b> · Cấp ${F.lv}</small>`; return; }
    $('zn').innerHTML = `Trấn Yêu Tháp · Tầng ${F.f}<small>Kháng <b style="color:${ELEM[F.res].css}">${ELEM[F.res].n}</b> · sợ <b style="color:${ELEM[F.weak].css}">${ELEM[F.weak].n}</b> · Cấp ${F.lv}</small>`;
    return;
  }
  const Z = ZONES[S.zone];
  $('zn').innerHTML = `${esc(Z.n)}<small>Cấp ${Z.lv[0]}–${Z.lv[1]}</small>`;
}
function duelHud(on) {
  $('duelHud').style.display = on ? 'grid' : 'none';
  $('topZone').hidden = on; $('nav').hidden = on; $('mini').hidden = on;
  if (on) { $('dN1').textContent = S.name || 'Bạn'; $('dN2').textContent = G.enemyHero?.name || ''; closePanel(); }
}
function minimap() {
  const c = $('mini'); if (c.hidden) return;
  const x = c.getContext('2d'), W = c.width, R = W / 2, sc = R / 34, p = G.player;
  x.clearRect(0, 0, W, W);
  x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.clip();
  x.fillStyle = 'rgba(10,22,20,.55)'; x.fillRect(0, 0, W, W);
  const mm = G.mode === 'zone' && G.world.mini;
  const yaw = G.cam.yaw;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const tr = (wx, wz) => { const dx = wx - p.pos.x, dz = wz - p.pos.z; return [R - (dx * cy - dz * sy) * sc, R - (dx * sy + dz * cy) * sc]; };
  // ranh giới
  x.strokeStyle = 'rgba(230,192,104,.35)'; x.lineWidth = 2;
  if (mm) { // ảnh địa hình xoay theo hướng nhìn
    const [ox, oy] = tr(mm.x, mm.z); x.save(); x.transform(-cy * sc * mm.s, -sy * sc * mm.s, sy * sc * mm.s, -cy * sc * mm.s, ox, oy); x.globalAlpha = 0.92; x.drawImage(mm.c, 0, 0); { const f = G.q1.fog(); if (f) { x.globalAlpha = 1; x.drawImage(f, 0, 0); } } x.restore(); if (G.ruong.L.length) for (const c of G.ruong.L) if (G.ruong.hint?.includes(c.i) && !G.ruong.used(c.i)) { const [a, b] = tr(c.pos.x, c.pos.z); x.fillStyle = '#ffd23a'; x.strokeStyle = '#3a2408'; x.lineWidth = 2; x.fillRect(a - 5, b - 4, 10, 8); x.strokeRect(a - 5, b - 4, 10, 8); }
    for (const L of G.world.map.places) { const [lx, ly] = tr(L.x, L.z); x.strokeStyle = S.seen[L.id] ? 'rgba(255,236,170,.9)' : 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); x.arc(lx, ly, 5, 0, 7); x.stroke(); }
  } else { const [bx, by] = tr(0, 0); x.beginPath(); x.arc(bx, by, 60 * sc, 0, 7); x.stroke(); }
  // đình & truyền tống
  const [px, py] = tr(0, 10); x.fillStyle = '#e6c068'; x.fillRect(px - 4, py - 4, 8, 8);
  if (G.mode === 'zone') for (const n of G.world.npcs) { const [nx, ny] = tr(n.pos.x, n.pos.z); x.fillStyle = n.D.quest ? '#ffd23a' : '#7fe0b8'; x.beginPath(); x.arc(nx, ny, n.D.quest ? 5 : 3.5, 0, 7); x.fill(); }
  for (const u of G.units) {
    if (u.dead || u.isPlayer) continue;
    const [ux, uy] = tr(u.pos.x, u.pos.z);
    x.fillStyle = u.boss || u.bong ? '#ff4a4a' : u.elite ? '#ffd23a' : u.kind === 'hero' ? '#ff8a7a' : '#e2513f';
    x.beginPath(); x.arc(ux, uy, u.boss || u.bong ? 7 : u.elite ? 4.5 : 3, 0, 7); x.fill();
  }
  x.restore();
  if (G.q1.on && G.q1.goal && !G.q1.goal.none) { // đường đi và mục tiêu; ngoài khung thì ghim ở mép
    const g = G.q1.goal, P = G.q1.path; if (P) { x.strokeStyle = '#ffe08a'; x.lineWidth = 2.5; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(R, R); for (let i = P.i; i < P.P.length; i++) { const [a, b] = tr(P.P[i].x, P.P[i].z); x.lineTo(a, b); if (Math.hypot(a - R, b - R) > R) break; } x.stroke(); x.setLineDash([]); }
    if (!g.mob || g.late) { let [a, b] = tr(g.x, g.z); const d = Math.hypot(a - R, b - R), m = R - 9; if (d > m) { a = R + (a - R) / d * m; b = R + (b - R) / d * m; } x.fillStyle = '#ffd23a'; x.strokeStyle = '#3a2408'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b - 8); x.lineTo(a + 6, b); x.lineTo(a, b + 8); x.lineTo(a - 6, b); x.closePath(); x.fill(); x.stroke(); }
  }
  // người chơi
  x.save(); x.translate(R, R); x.rotate(-(p.yaw - yaw));
  x.fillStyle = '#f3efe4'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 6); x.lineTo(0, 3); x.lineTo(-6, 6); x.closePath(); x.fill();
  x.restore();
}
function dots() {
  const n = readyCount();
  const d = document.querySelector('#nav [data-p=quest] .dot'); if (d) { d.hidden = !n; d.textContent = n; }
  const c = document.querySelector('#nav [data-p=char] .dot'); if (c) { const b = canBreak() || (S.lv >= DAN.lv && !S.dan.gift); c.hidden = !b; c.textContent = '!'; }
  const sd = document.querySelector('#nav [data-p=skill] .dot'); if (sd) { const k = S.skills; const n = SKILLS.some(x => canUpgrade(x.id)) || (k.slots.includes(null) && Object.keys(k.own).some(id => !k.slots.includes(id))); sd.hidden = !n; sd.textContent = '!'; }
  const bb = document.querySelector('#nav [data-p=beast] .dot'); if (bb) { const s = Object.keys(S.beasts).some(canStar); bb.hidden = !s; bb.textContent = '!'; }
}

// ---------- nút chiêu ----------
function actIcons() {
  const act = $('act'); if (!act) return;
  S.skills.slots.forEach((id, i) => {
    const b = act.querySelector(`[data-k=s${i + 1}]`); if (!b) return;
    const sk = SKILL_BY[id];
    if (b._id === (id || '')) return;
    b._id = id || '';
    b.querySelector('svg').innerHTML = sk ? SK_ICON[id] : '<path d="M12 7v10M7 12h10"/>';
    b.style.setProperty('--c', sk ? ELEM[sk.el].css : '');
    b.classList.toggle('empty', !sk);
    b.setAttribute('aria-label', sk ? sk.n : 'Ô chiêu trống');
  });
  const gb = act.querySelector('[data-k=sg]'), gd = GUARDS.find(x => x.id === S.skills.guard);
  if (gb && gd && gb._id !== gd.id) { gb._id = gd.id; gb.querySelector('svg').innerHTML = SK_ICON[gd.id]; gb.style.setProperty('--c', gd.c); gb.setAttribute('aria-label', 'Hộ thân: ' + gd.n); }
  const u = $('act').querySelector('[data-k=su]');
  if (u) { const el = ultOf(S.skills.slots); u.style.setProperty('--c', ELEM[el].css); u.setAttribute('aria-label', 'Tuyệt kỹ: ' + ULTS[el].n); }
}

// ======================================================================
// BẢNG CHỨC NĂNG
// ======================================================================
let panel = null, tab = {}, schedT = null;
function schedule() { dots(); if (!panel || schedT) return; schedT = setTimeout(() => { schedT = null; if (panel) render(); }, 60); }
export function togglePanel(k) { if (panel === k) closePanel(); else openPanel(k); }
export function openPanel(k, t) {
  if (G.duel) return;
  panel = k; if (t) tab[k] = t;
  for (const b of $('nav').children) b.classList.toggle('on', b.dataset.p === k);
  $('panel').classList.add('open'); sfx('open');
  G.paused = !G.auto && !G.duel;
  render(true);
}
export function closePanel() {
  panel = null; $('panel').classList.remove('open'); G.paused = false;
  for (const b of $('nav').children) b.classList.remove('on');
}
const PANELS = {
  char: { t: 'Nhân vật', tabs: [['eq', 'Trang bị'], ['bag', 'Túi đồ'], ['cult', 'Tu luyện'], ['dan', 'Đan Điền'], ['shop', 'Thương hội']] },
  skill: { t: 'Tâm pháp', tabs: [['kit', 'Bộ chiêu'], ['codex', 'Tổ hợp']] },
  beast: { t: 'Linh thú' },
  gacha: { t: 'Triệu hồi', tabs: [['beast', 'Linh Thú Các'], ['weapon', 'Thần Binh Các']] },
  map: { t: 'Bản đồ' },
  duel: { t: 'Luận kiếm', tabs: [['live', 'Trực tiếp'], ['ai', 'Luyện với bóng'], ['rank', 'Xếp hạng'], ['shop', 'Đổi Kiếm Ý']] },
  quest: { t: 'Nhiệm vụ' },
  set: { t: 'Cài đặt' },
};
function render(reset) {
  const P = PANELS[panel]; if (!P) return; if (danBusy()) return schedule(); // đang kéo Linh Ấn thì khoan vẽ lại
  $('pt').textContent = P.t;
  const pb = $('pb'), scroll = reset ? 0 : pb.scrollTop; if (!reset && panel === 'char' && tab.char === 'dan') return pDan(pb, { toast });
  if (P.tabs) {
    tab[panel] ||= P.tabs[0][0];
    $('ptabs').hidden = false;
    $('ptabs').innerHTML = P.tabs.map(([k, n]) => `<button data-t="${k}" class="${tab[panel] === k ? 'on' : ''}">${n}</button>`).join('');
    $('ptabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab[panel] = b.dataset.t; render(true); } };
  } else $('ptabs').hidden = true;
  const f = { char: pChar, skill: pSkill, beast: pBeast, gacha: pGacha, map: pMap, duel: pDuel, quest: pQuest, set: pSet }[panel];
  pb.innerHTML = '';
  f(pb, tab[panel]);
  pb.scrollTop = scroll; enter(pb, !!reset);
}

// ---------- Nhân vật ----------
function splitCard() {
  const ps = powerSplit(), r = realmOf(S.lv);
  return statusCard({ face: faceImg(), photo: !!ava, name: esc(S.name || 'Đạo hữu'), realm: `${esc(r.name)} · Cấp ${S.lv}`, color: r.c, cp: ps.full, share: Math.round(ps.share * 100) });
}
// đi tới nơi nâng chỉ số
function go(k) {
  if (k === 'brk') { closePanel(); openTribPrep(); } else if (k === 'med') { closePanel(); G.toggleMed(); }
  else if (k === 'bag' || k === 'dan') { tab.char = k; render(true); } else openPanel(k);
}
function slotBtn(it, k, label) {
  if (!it) return `<button class="slot" data-k="${k}"><span class="sn">${label}</span><span class="it muted">Trống</span><span></span></button>`;
  const g = GRADES[it.g];
  return `<button class="slot" data-id="${it.id}" style="border-color:${g.c}"><span class="sn">${label}</span>${itemImg(it)}<span class="it" style="color:${g.c}">${esc(itemName(it))}</span><span class="lv">Cấp ${it.il}</span>${it.e ? `<span class="e">+${it.e}</span>` : ''}${it.lock ? '<span class="lock-i">Khóa</span>' : ''}</button>`;
}
// hình trang bị: vẽ dần từng món ở nhịp rảnh, món nào vẽ rồi thì giữ lại dùng
const ICO = {}, icoQ = []; let icoT = 0;
function icoPump() { const t0 = performance.now(); icoT = 0; while (icoQ.length && performance.now() - t0 < 10) { const k = icoQ.shift(); try { ICO[k] = itemShot(k, 144); } catch (e) { ICO[k] = ''; } for (const i of document.querySelectorAll('img.ic')) if (i.dataset.k === k) i.src = ICO[k]; } if (icoQ.length) icoT = setTimeout(icoPump, 16); }
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function itemImg(it, cls = '') { const k = typeof it === 'string' ? it : lookKey(it); if (ICO[k] === undefined && !icoQ.includes(k)) { icoQ.push(k); icoT ||= setTimeout(icoPump, 0); } return `<img class="ic ${cls}" data-k="${esc(k)}" src="${ICO[k] || BLANK}" alt="">`; }
let bagFilter = 'all';
function pChar(pb, t) {
  if (t === 'eq') {
    pb.innerHTML = splitCard() + `<div class="row" style="margin-top:10px"><button class="btn grow" id="lookBtn">Chỉnh dung mạo</button><button class="btn grow" id="fitBtn">Phòng Thử Đồ (${fitCount().join('/')})</button></div><h3>Trang bị</h3><div class="eqg">${SLOTS.map(s => slotBtn(S.eq[s.k], s.k, s.n)).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" id="bestBtn">Mặc đồ tốt nhất</button><span class="muted grow">Túi: ${S.bag.length}/${BAG_CAP}${S.stash.length ? ` · Kho tạm: ${S.stash.length}` : ''}</span></div>
      ${setSummary()}<h3>Ảnh đại diện</h3><div class="row"><label class="btn sm" for="avaF">Chọn ảnh từ máy</label><input type="file" id="avaF" accept="image/*" hidden>${ava ? '<button class="btn sm" id="avaX">Bỏ ảnh</button>' : ''}</div>
      <p class="tip">Linh thú xuất chiến và bộ sưu tập linh thú cộng % chỉ số; thần binh từ Thần Binh Các có hiệu ứng riêng.</p>`;
    wireStatus(pb, go); pb.querySelector('#lookBtn').onclick = openLook; pb.querySelector('#fitBtn').onclick = openFit;
    pb.querySelector('#bestBtn').onclick = () => { const n = bestEquip(); toast(n ? `Đã thay ${n} món` : 'Đang mặc đồ tốt nhất rồi'); };
    pb.querySelector('#avaF').onchange = e => pickAva(e.target.files[0]);
    if (ava) pb.querySelector('#avaX').onclick = () => { setAva(null); render(); };
    pb.querySelector('.eqg').onclick = e => { const b = e.target.closest('.slot'); if (b?.dataset.id) itemModal(S.eq[Object.keys(S.eq).find(k => S.eq[k].id === +b.dataset.id)]); else if (b) { bagFilter = b.dataset.k; tab.char = 'bag'; render(true); } };
  } else if (t === 'bag') {
    const cur = power(calcStats());
    let items = S.bag.filter(it => bagFilter === 'all' || it.s === bagFilter);
    items = items.map(it => ({ it, d: powerWith(it) - cur })).sort((a, b) => b.it.g - a.it.g || b.d - a.d);
    pb.innerHTML = `<div class="chips">${[['all', 'Tất cả'], ...SLOTS.map(s => [s.k, s.n])].map(([k, n]) => `<button data-f="${k}" class="${bagFilter === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="bag">${items.map(({ it, d }) => { const g = GRADES[it.g]; return `<button class="slot" data-id="${it.id}" style="border-color:${g.c}"><span class="sn">${SLOT_BY[it.s].n} · ${it.il}</span>${itemImg(it)}<span class="it" style="color:${g.c}">${esc(itemName(it))}</span><span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲ ' + fmt(d) : d < 0 ? '▼ ' + fmt(-d) : '='}</span>${it.e ? `<span class="e">+${it.e}</span>` : ''}${it.lock ? '<span class="lock-i">Khóa</span>' : ''}</button>`; }).join('') || '<p class="muted">Túi trống. Đánh yêu thú để nhặt trang bị.</p>'}</div>
      ${S.stash.length ? `<h3>Kho tạm ${S.stash.length}/${STASH_CAP}</h3><p class="muted" style="margin:0 0 8px">Túi đã đầy nên đồ quý được giữ ở đây. Phân giải bớt đồ trong túi thì chúng tự chuyển về.</p><div class="bag stash">${S.stash.map(it => slotBtn(it, it.s, SLOT_BY[it.s].n)).join('')}</div>` : ''}
      <h3>Phân giải hàng loạt</h3><div class="card"><div class="row" style="flex-wrap:wrap"><span style="flex:1 1 100%">Phân giải mọi món không khóa, không phải thần binh hay đồ bộ, từ phẩm</span>
      <select id="salvG" class="grow" style="min-width:0">${GRADES.slice(0, 4).map((g, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${g.n} trở xuống</option>`).join('')}</select>
      <button class="btn sm red" id="salvBtn">Phân giải</button></div><p class="tip">Nhận Tinh thiết và Bạc để cường hóa.</p></div>`;
    pb.querySelector('.chips').onclick = e => { const b = e.target.closest('button'); if (b) { bagFilter = b.dataset.f; render(); } };
    pb.querySelector('.bag').onclick = e => { const b = e.target.closest('.slot'); if (b) itemModal(S.bag.find(x => x.id === +b.dataset.id)); };
    const sth = pb.querySelector('.stash'); if (sth) sth.onclick = e => { const b = e.target.closest('.slot'); if (b) itemModal(S.stash.find(x => x.id === +b.dataset.id)); };
    pb.querySelector('#salvBtn').onclick = () => {
      const mx = +pb.querySelector('#salvG').value; let iron = 0, silver = 0, n = 0;
      for (const it of S.bag.slice()) if (!it.lock && !it.dv && !it.set && it.g <= mx) { const v = salvage(it); iron += v.iron; silver += v.silver; n++; }
      toast(n ? `Phân giải ${n} món: +${iron} Tinh thiết, +${fmt(silver)} Bạc` : 'Không có món nào phù hợp'); render();
    };
  } else if (t === 'dan') {
    pDan(pb, { toast });
  } else if (t === 'cult') {
    pb.innerHTML = `${realmCard()}${neCard()}${medCard()}
      <h3>Đan dược</h3><div class="list">${PILLS.slice(0, ZONES.length).map((n, i) => `<div class="li"><div class="t"><b>${n}</b><span class="muted">Yêu vương ${esc(MOBS[ZONES[i].boss].n)}, tinh anh ${esc(ZONES[i].n)}</span></div><b>${S.pills[i]}</b></div>`).join('')}</div>
      <h3>Kiếm pháp</h3><div class="card"><p class="muted" style="margin:0 0 8px">Chiêu thức, chiêu nối và tổ hợp ngũ hành nằm trong bảng Tâm pháp.</p><button class="btn sm" id="toSk">Mở Tâm pháp</button></div>`;
    pb.querySelector('#medGo').onclick = () => { closePanel(); G.toggleMed(); };
    pb.querySelector('#toSk').onclick = () => openPanel('skill');
    wireRealm(pb, go);
  } else {
    const potC = 50 + S.lv * 8, ironC = 120 + S.lv * 10;
    pb.innerHTML = `<p class="muted">Thương hội nhận Bạc. Linh thạch không mua được ở đây: hãy cày quái, làm nhiệm vụ hoặc luận kiếm.</p><div class="list">
      <div class="li"><div class="t"><b>Hồi Huyết Đan</b><span class="muted">Hồi 40% sinh lực. Đang có ${S.potions}.</span></div><button class="btn sm" data-b="pot" ${S.silver < potC ? 'disabled' : ''}>${fmt(potC)} Bạc</button></div>
      <div class="li"><div class="t"><b>Hồi Huyết Đan ×10</b></div><button class="btn sm" data-b="pot10" ${S.silver < potC * 9 ? 'disabled' : ''}>${fmt(potC * 9)} Bạc</button></div>
      <div class="li"><div class="t"><b>Tinh thiết ×5</b><span class="muted">Nguyên liệu cường hóa. Đang có ${S.iron}.</span></div><button class="btn sm" data-b="iron" ${S.silver < ironC ? 'disabled' : ''}>${fmt(ironC)} Bạc</button></div></div>`;
    pb.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      if (b.dataset.b === 'pot' && S.silver >= potC) { S.silver -= potC; S.potions++; }
      if (b.dataset.b === 'pot10' && S.silver >= potC * 9) { S.silver -= potC * 9; S.potions += 10; }
      if (b.dataset.b === 'iron' && S.silver >= ironC) { S.silver -= ironC; S.iron += 5; }
      render();
    };
    return;
  }
  pb.onclick = null;
}
function itemModal(it) {
  if (!it) return;
  const g = GRADES[it.g], sl = SLOT_BY[it.s], equipped = S.eq[it.s] === it;
  const dv = it.dv ? DIVINE_BY[it.dv] : null;
  const cur = power(calcStats()), d = equipped ? 0 : powerWith(it) - cur;
  const c = enhCost(it);
  const draw = msg => {
    const c = enhCost(it);
    modal(`<div class="ibig" style="--g:${g.c}">${itemImg(it)}</div><h2 style="color:${g.c}">${esc(itemName(it))}${it.e ? ` +${it.e}` : ''}</h2>
      <div class="muted">${g.n} · ${sl.n} · Cấp ${it.il}${it.src === 'gacha' ? ' · Từ Thần Binh Các' : ''}${equipped ? ' · Đang mặc' : ''}</div>
      <div class="card" style="margin-top:10px"><div class="stats" style="grid-template-columns:1fr">
        <div><span>${STAT_NAMES[sl.main]}</span><b>${sv(sl.main, itemMain(it))}</b></div>
        ${it.subs.map(([k, v]) => `<div><span>${STAT_NAMES[k]}</span><b>${sv(k, v)}</b></div>`).join('')}
      </div>${dv ? `<p style="margin:8px 0 0;color:var(--gold)">Thần thông: ${esc(dv.d)}</p>` : ''}${SETS[it.set] ? `<p style="margin:8px 0 0;color:${SETS[it.set].c}">Bộ ${SETS[it.set].n}: ${setText(it.set)}</p>` : ''}</div>
      ${!equipped ? `<p class="${d > 0 ? 'up' : 'down'}" style="font-size:14px">${d > 0 ? `Lực chiến +${fmt(d)} nếu mặc` : d < 0 ? `Lực chiến −${fmt(-d)} nếu mặc` : 'Lực chiến không đổi'}</p>` : ''}
      <div class="card" style="margin-top:8px"><b>Cường hóa ${it.e}/${ENH_MAX}</b>
        ${it.e < ENH_MAX ? `<div class="muted">Tỉ lệ ${Math.round(c.rate * 100)}%${it.fs ? ` (đã cộng phúc duyên +${it.fs * 5}%)` : ''} · ${fmt(c.silver)} Bạc · ${c.iron} Tinh thiết (có ${fmt(S.silver)} / ${S.iron})</div><div class="muted">Mỗi cấp +10% chỉ số chính; mỗi 3 cấp một chỉ số phụ tăng. Thất bại không mất cấp, tích phúc duyên.</div>` : '<div class="muted">Đã cường hóa tối đa.</div>'}
        ${msg ? `<p style="margin:6px 0 0;font-weight:700;color:${msg.ok ? '#7aff9a' : '#ff8a7a'}">${msg.t}</p>` : ''}</div>
      ${it.src === 'gacha' || it.g > 2 ? (() => { const rc = refineCost(it); return `<div class="card" style="margin-top:8px"><b>Tế luyện</b><div class="muted">Đồ từ Thần Binh Các và đồ cày từ Địa phẩm trở lên có thể tế luyện để cấp đồ bằng cấp của bạn, giữ nguyên phẩm, cường hóa và thần thông.</div>${rc ? `<div class="row" style="margin-top:6px"><span class="grow muted">Cấp ${it.il} → ${S.lv} · ${fmt(rc.silver)} Bạc · ${rc.iron} Tinh thiết</span><button class="btn sm gold" data-a="ref" ${S.silver < rc.silver || S.iron < rc.iron ? 'disabled' : ''}>Tế luyện</button></div>` : '<div class="muted" style="margin-top:4px">Đã bằng cấp của bạn.</div>'}</div>`; })() : ''}
      <div class="acts">
        <button class="btn ghost" data-a="lock">${it.lock ? 'Mở khóa' : 'Khóa'}</button>
        ${!equipped && !it.lock && !it.dv ? `<button class="btn red" data-a="salv">Phân giải (+${salvageValue(it).iron} Tinh thiết)</button>` : ''}
        ${it.e < ENH_MAX ? `<button class="btn gold" data-a="enh" ${S.silver < c.silver || S.iron < c.iron ? 'disabled' : ''}>Cường hóa</button>` : ''}
        ${equipped ? '<button class="btn" data-a="uneq">Tháo</button>' : '<button class="btn" data-a="eq">Mặc</button>'}
        <button class="btn ghost" data-a="close">Đóng</button>
      </div>`, true);
    $('mb').onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'close') closeModal();
      else if (a === 'eq') { equip(it); closeModal(); toast('Đã mặc ' + itemName(it)); }
      else if (a === 'uneq') { if (unequip(it.s)) closeModal(); else draw({ ok: false, t: 'Túi đồ đã đầy, hãy phân giải bớt rồi tháo.' }); }
      else if (a === 'lock') { it.lock = !it.lock; draw(); schedule(); }
      else if (a === 'ref') { if (refine(it)) { G.refreshPlayer(); draw({ ok: true, t: `Tế luyện thành công: cấp ${it.il}` }); } schedule(); }
      else if (a === 'salv') { const v = salvage(it); closeModal(); toast(`+${v.iron} Tinh thiết, +${fmt(v.silver)} Bạc`); schedule(); }
      else if (a === 'enh') {
        const r = enhance(it);
        if (!r.ok) draw({ ok: false, t: r.why === 'cost' ? 'Không đủ nguyên liệu' : 'Đã tối đa' });
        else draw(r.success ? { ok: true, t: `Thành công! Lên +${it.e}` } : { ok: false, t: 'Thất bại, phúc duyên tăng' });
        if (r.success) G.refreshPlayer();
        schedule();
      }
    };
  };
  draw();
}

// ---------- Linh thú ----------
function beastStat(b, star) {
  const v = CRAR[b.r].b * 100 * (1 + 0.25 * (star - 1));
  return { atk: `Công +${v.toFixed(1)}%`, hp: `Sinh lực +${(v * 1.4).toFixed(1)}%`, def: `Phòng +${(v * 1.6).toFixed(1)}%`, crit: `Bạo kích +${(v * 0.35).toFixed(1)}%, ST bạo +${(v * 0.8).toFixed(1)}%`,
    mix: `Công +${(v * 0.7).toFixed(1)}%, Sinh lực +${(v * 0.7).toFixed(1)}%`, gold: `Bạc +${(v * 3).toFixed(0)}%, Phòng +${(v * 0.8).toFixed(1)}%`, all: `Công/Sinh lực/Phòng +${(v * 0.6).toFixed(1)}%, Bạo kích +${(v * 0.15).toFixed(1)}%` }[b.st];
}
// ---------- tâm pháp ----------
const zonesOf = id => BOOK_DROPS.map((l, i) => l.includes(id) ? ZONES[i].n : null).filter(Boolean);
function pSkill(pb, t) {
  const k = S.skills;
  if (t === 'codex') {
    const found = Object.keys(REACTIONS).filter(r => k.codex[r]).length;
    pb.innerHTML = `<div class="card"><p style="margin:0">Mỗi chiêu mang một <b>hệ</b>. Trúng đích sẽ để lại <b>dấu</b> trong 4 giây. Chiêu hệ khác đánh vào dấu đó sẽ <b>kích nổ phản ứng</b>: sát thương lớn, tích 15 <b>Khí tổ hợp</b>. Đầy 100 Khí thì dùng được <b>Tuyệt kỹ</b> (R).</p>
      <p class="tip"><b style="color:#ffd76a">Phá Thế:</b> yêu vương và tinh anh không bị đóng băng hay hất tung, nhưng mỗi phản ứng làm đầy thanh vàng dưới thanh máu. Đầy thì địch bị choáng 3 giây và nhận thêm 35% sát thương.</p>
      <p class="tip"><b style="color:#dff6ff">Tuyệt Ảnh:</b> lướt né đúng lúc sắp trúng đòn sẽ làm chậm thời gian, hồi ngay lượt né và tích 10 Khí.</p>
      <p class="tip"><b style="color:#ffb0a0">Khắc hệ:</b> từ Huyết Phong Lâm trở đi, yêu thú mỗi vùng kháng một hệ (−35% sát thương) và sợ một hệ (+40%), xem ở Bản đồ. Khi còn nửa máu, yêu vương dựng <b>giáp nguyên tố</b> giảm 60% sát thương (tự tan sau 12 giây): đánh đúng hệ khắc hoặc kích nổ phản ứng để <b>Phá Giáp</b>, khiến nó choáng 3,5 giây.</p>
      <p class="tip">Linh thú hệ Băng, Hỏa, Lôi, Phong cũng đặt dấu, nhưng chỉ chiêu của bạn mới kích nổ. Nhát chém thứ 3 mang hệ của thần binh đang cầm.</p></div>
      <h3>Phản ứng ngũ hành · ${found}/${Object.keys(REACTIONS).length}</h3><div class="list">${Object.entries(REACTIONS).map(([id, R]) => {
        const on = k.codex[id], a = ELEM[R.a], b = R.b === '*' ? null : ELEM[R.b];
        const ch = `<span style="color:${a.css}">${a.ch}</span>${b ? `<span style="color:${b.css}">${b.ch}</span>` : '<span class="muted">✦</span>'}`;
        return `<div class="li rx"><div class="ch">${ch}</div><div class="t">${on ? `<b style="color:${R.c}">${R.n}</b><span class="muted">${R.d}</span>` : `<b>???</b><span class="muted">Thử kết hợp hệ ${a.n} với ${b ? 'một hệ khác' : 'hệ khác khi đủ 3 tầng'}. Khám phá lần đầu: +50 Linh thạch.</span>`}</div></div>`;
      }).join('')}</div>
      <h3>Dấu ngũ hành</h3><div class="list">${Object.values(ELEM).map(e => `<div class="li rx"><div class="ch" style="color:${e.css}">${e.ch}</div><div class="t"><b style="color:${e.css}">${e.n} · ${e.mark}</b><span class="muted">${e.md}</span></div></div>`).join('')}</div>
      <h3>Chiêu nối</h3><div class="list">${SKILLS.filter(s => s.link).map(s => { const L = LINKS[s.link.to]; return `<div class="li rx"><div class="ch" style="color:${ELEM[L.el].css}">${ELEM[L.el].ch}</div><div class="t"><b style="color:#ffe08a">${L.n}</b><span class="muted">Nút ${esc(s.n)} sáng ${LINK_WHEN[s.link.after]}. ${L.d}</span></div></div>`; }).join('')}</div>`;
    return;
  }
  const ue = ultOf(k.slots), U = ULTS[ue];
  const g = GUARDS.find(x => x.id === k.guard);
  const hints = [];
  for (const id of k.slots) { const s = SKILL_BY[id]; if (s?.link) hints.push(`${LINK_WHEN[s.link.after][0].toUpperCase() + LINK_WHEN[s.link.after].slice(1)} → bấm <b>${esc(s.n)}</b> ra <b style="color:#ffe08a">${LINKS[s.link.to].n}</b>`); }
  const els = new Set(k.slots.filter(Boolean).map(id => SKILL_BY[id].el));
  const reacts = Object.entries(REACTIONS).filter(([, R]) => R.b !== '*' && els.has(R.a) && els.has(R.b)).map(([, R]) => R.n);
  if (els.has('kiem') && els.size > 1) reacts.unshift(REACTIONS.vankiempha.n);
  pb.innerHTML = `<div class="card"><div class="muted">Bộ chiêu đang mang · chạm một ô để đổi</div>
    <div class="kslots">${k.slots.map((id, i) => { const s = SKILL_BY[id]; return `<button class="ks" data-slot="${i}" style="--c:${s ? ELEM[s.el].css : 'var(--line)'}">${s ? skSvg(id) : '<svg viewBox="0 0 24 24"><path d="M12 7v10M7 12h10"/></svg>'}<b>${s ? esc(s.n) : 'Trống'}</b><small>Phím ${i + 1}${s ? ' · ' + ELEM[s.el].n : ''}</small></button>`; }).join('')}</div>
    <div class="list" style="margin-top:10px">
      <div class="li sk" style="--c:${g?.c || '#ffd76a'}"><div class="ic">${skSvg(g?.id || 'kimquang')}</div><div class="t"><b>${g ? esc(g.n) : '—'} <span class="el">Hộ thân · Q</span></b><span class="muted">${g ? esc(g.d) + (S.lv < g.lv ? ` Mở ở cấp ${g.lv}.` : '') : ''}</span></div><div class="bt"><button class="btn sm ghost" data-gd="1">Đổi</button></div></div>
      <div class="li sk" style="--c:${ELEM[ue].css}"><div class="ic">${skSvg('ult')}</div><div class="t"><b>${esc(U.n)} <span class="el">Tuyệt kỹ · R</span></b><span class="muted">${esc(U.d)} Cần đầy ${QI_MAX} Khí tổ hợp. Đổi theo hệ chiếm đa số trong bộ chiêu.</span></div></div>
    </div>
    ${reacts.length ? `<p class="tip">Bộ chiêu này kích được: <b style="color:var(--ink)">${reacts.join(', ')}</b>.</p>` : '<p class="tip">Bộ chiêu chưa có hai hệ khác nhau, chưa kích được phản ứng nào. Hãy mang thêm chiêu khác hệ.</p>'}
    ${hints.length ? `<p class="tip">${hints.join('<br>')}</p>` : ''}</div>
    <h3>Chiêu thức</h3><div class="list">${SKILLS.map(s => skCard(s)).join('')}</div>`;
  pb.querySelector('[data-gd]').onclick = guardPick;
  pb.querySelectorAll('.ks').forEach(b => b.onclick = () => slotPick(+b.dataset.slot));
  pb.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => equipPick(b.dataset.eq));
  pb.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { setSlot(k.slots.indexOf(b.dataset.un), null); saveLocal(); });
  pb.querySelectorAll('[data-upg]').forEach(b => b.onclick = () => { const s = SKILL_BY[b.dataset.upg]; if (upgradeSkill(s.id)) { toast(`${s.n} lên bậc ${skillTier(s.id)}`); saveLocal(); } });
}
function skCard(s) {
  const k = S.skills, tier = skillTier(s.id), E = ELEM[s.el], pg = k.pages[s.id] || 0, at = k.slots.indexOf(s.id);
  const L = s.link ? LINKS[s.link.to] : null;
  let st, bt = '';
  if (tier) {
    const cost = tierCost(tier);
    st = `<span class="muted">Bậc <b style="color:var(--gold)">${tier}/${TIER_MAX}</b> (+${Math.round((tier - 1) * TIER_MUL * 100)}% sát thương)${tier < TIER_MAX ? ` · Tàn trang ${pg}/${cost} để lên bậc` : ''}</span>`;
    bt = (at >= 0 ? `<button class="btn sm ghost" data-un="${s.id}">Gỡ · ô ${at + 1}</button>` : `<button class="btn sm" data-eq="${s.id}">Mang theo</button>`)
      + (tier < TIER_MAX ? `<button class="btn sm gold" data-upg="${s.id}" ${canUpgrade(s.id) ? '' : 'disabled'}>Nâng bậc</button>` : '');
  } else if (s.lv) st = `<span class="muted">Tự lĩnh ngộ khi đạt cấp ${s.lv}.</span>`;
  else st = `<span class="muted">Bí kíp: gom ${PAGES_LEARN} tàn trang (${pg}/${PAGES_LEARN}). Rơi từ tinh anh và yêu vương ở ${zonesOf(s.id).join(', ')}.</span><div class="pg"><i style="width:${Math.min(100, pg / PAGES_LEARN * 100)}%"></i></div>`;
  return `<div class="li sk" style="--c:${E.css};${tier ? '' : 'opacity:.72'}"><div class="ic">${skSvg(s.id)}</div>
    <div class="t"><b>${esc(s.n)} <span class="el">${E.ch} ${E.n}</span></b><span class="muted">${esc(s.d)} Hồi ${s.cd}s · ${s.mp} linh lực.</span>
    ${L ? `<span class="lk">Chiêu nối <b>${L.n}</b>: nút sáng ${LINK_WHEN[s.link.after]}. ${L.d}</span>` : ''}${[3, 5].map(t => `<span class="up${tier >= t ? ' on' : ''}">Bậc ${t}: ${s.up[t].d}</span>`).join('')}${st}</div>
    ${bt ? `<div class="bt">${bt}</div>` : ''}</div>`;
}
function guardPick() {
  modal(`<h2>Chiêu hộ thân</h2><div class="list">${GUARDS.map(g => `<button class="li sk" data-id="${g.id}" ${S.lv < g.lv ? 'disabled' : ''} style="--c:${g.c};text-align:left;width:100%;${S.lv < g.lv ? 'opacity:.6' : ''}"><div class="ic">${skSvg(g.id)}</div><div class="t"><b>${esc(g.n)}</b><span class="muted">${esc(g.d)} Hồi ${g.cd}s · ${g.mp} linh lực.</span><span class="lk">${S.lv < g.lv ? `Mở ở cấp ${g.lv}` : S.skills.guard === g.id ? 'Đang mang' : 'Chạm để mang'}</span></div></button>`).join('')}</div><div class="acts"><button class="btn" data-a="c">Đóng</button></div>`, true);
  $('mb').onclick = e => { const b = e.target.closest('[data-id],[data-a]'); if (!b || b.disabled) return; if (b.dataset.id) { setGuard(b.dataset.id); saveLocal(); } closeModal(); };
}
function slotPick(i) {
  const k = S.skills, own = SKILLS.filter(s => k.own[s.id]);
  modal(`<h2>Ô chiêu ${i + 1}</h2><div class="list">${own.map(s => `<button class="li sk" data-id="${s.id}" style="--c:${ELEM[s.el].css};text-align:left;width:100%"><div class="ic">${skSvg(s.id)}</div><div class="t"><b>${esc(s.n)} <span class="el">${ELEM[s.el].n}</span></b><span class="muted">${k.slots[i] === s.id ? 'Đang ở ô này' : k.slots.includes(s.id) ? `Đang ở ô ${k.slots.indexOf(s.id) + 1} (sẽ đổi chỗ)` : 'Chưa mang'}</span></div></button>`).join('')}</div>
    <div class="acts">${k.slots[i] ? '<button class="btn ghost" data-a="clr">Để trống</button>' : ''}<button class="btn" data-a="c">Đóng</button></div>`, true);
  $('mb').onclick = e => {
    const b = e.target.closest('[data-id],[data-a]'); if (!b) return;
    if (b.dataset.id) { setSlot(i, b.dataset.id); saveLocal(); }
    else if (b.dataset.a === 'clr') { setSlot(i, null); saveLocal(); }
    closeModal();
  };
}
function equipPick(id) {
  const k = S.skills, e = k.slots.indexOf(null);
  if (e >= 0) { setSlot(e, id); saveLocal(); return; }
  const s = SKILL_BY[id];
  modal(`<h2>Mang ${esc(s.n)}</h2><p class="muted">Chọn ô để thay.</p><div class="list">${k.slots.map((x, i) => `<button class="li sk" data-i="${i}" style="--c:${ELEM[SKILL_BY[x].el].css};text-align:left;width:100%"><div class="ic">${skSvg(x)}</div><div class="t"><b>Ô ${i + 1}: ${esc(SKILL_BY[x].n)}</b></div></button>`).join('')}</div><div class="acts"><button class="btn" data-a="c">Đóng</button></div>`, true);
  $('mb').onclick = e => { const b = e.target.closest('[data-i],[data-a]'); if (!b) return; if (b.dataset.i) { setSlot(+b.dataset.i, id); saveLocal(); } closeModal(); };
}

function pBeast(pb) {
  const slots = teamSlots();
  const owned = Object.keys(S.beasts).length;
  pb.innerHTML = `<h3>Xuất chiến (${S.team.length}/${slots})</h3>
    <p class="muted" style="margin-top:0">Linh thú xuất chiến chiến đấu bên cạnh bạn và cộng chỉ số. Mở ô 2 ở cấp 15, ô 3 ở cấp 30.</p>
    <div class="bst">${[0, 1, 2].map(i => { const id = S.team[i], b = id && BEAST_BY[id]; return i >= slots ? `<div class="bc no"><div style="aspect-ratio:1;display:grid;place-items:center" class="muted">Cấp ${i === 1 ? 15 : 30}</div></div>` : b ? `<button class="bc team" data-id="${b.id}" style="border-color:${CRAR[b.r].c}"><span class="r" style="color:${CRAR[b.r].c}">${CRAR[b.r].n}</span><img src="${beastImg(b)}" alt=""><div class="n">${b.n}</div><div class="st">${'★'.repeat(S.beasts[id].s)}</div></button>` : `<div class="bc"><div style="aspect-ratio:1;display:grid;place-items:center" class="muted">Trống</div></div>`; }).join('')}</div>
    <h3>Bộ sưu tập (${owned}/${BEASTS.length})</h3>
    <p class="muted" style="margin-top:0">Mỗi sao của mọi linh thú sở hữu: +${String(GACHA.star).replace('.', ',')}% Công và Sinh lực.</p>
    <div class="bst">${BEASTS.slice().sort((a, b) => b.r - a.r).map(b => { const o = S.beasts[b.id]; return `<button class="bc ${o ? '' : 'no'} ${S.team.includes(b.id) ? 'team' : ''}" data-id="${b.id}" style="border-color:${o ? CRAR[b.r].c : ''}"><span class="r" style="color:${CRAR[b.r].c}">${CRAR[b.r].n}</span>${S.team.includes(b.id) ? '<span class="tm">Xuất</span>' : ''}${canStar(b.id) ? '<span class="dot" style="top:auto;bottom:6px">!</span>' : ''}<img src="${beastImg(b)}" alt=""><div class="n">${b.n}</div><div class="st">${o ? '★'.repeat(o.s) : 'Chưa có'}</div></button>`; }).join('')}</div>`;
  pb.onclick = e => { const b = e.target.closest('[data-id]'); if (b) beastModal(BEAST_BY[b.dataset.id]); };
}
function beastModal(b) {
  const o = S.beasts[b.id], r = CRAR[b.r];
  modal(`<div class="row"><img src="${beastImg(b)}" alt="" width="130" height="130" style="flex:none"><div class="grow">
      <div style="color:${r.c};font-weight:800">${r.n} · ${ROLE_NAMES[b.ro]}</div><h2>${b.n}</h2>
      <div style="color:var(--gold)">${o ? '★'.repeat(o.s) + '☆'.repeat(6 - o.s) : 'Chưa sở hữu'}</div></div></div>
    <div class="card" style="margin-top:10px"><div><b>Chỉ số khi xuất chiến:</b> ${beastStat(b, o?.s || 1)}</div>
      <div><b>Sát thương:</b> ${Math.round(r.d * 100 * (o ? beastMult(b.id) : 1))}% Công của bạn mỗi đòn</div>
      ${o && o.s < 6 ? `<div class="muted">Sao kế tiếp: ${beastStat(b, o.s + 1)}</div><div class="muted">Bản sao: ${o.c}/${o.s} để thăng sao</div>` : ''}
      ${o && o.s >= 6 ? `<div class="muted">Đã tối đa sao. Bản sao trùng đổi thành ${r.dup} Linh thạch.</div>` : ''}</div>
    <div class="acts">${o ? `<button class="btn gold" data-a="star" ${canStar(b.id) ? '' : 'disabled'}>Thăng sao</button><button class="btn" data-a="team">${S.team.includes(b.id) ? 'Cho nghỉ' : 'Xuất chiến'}</button>` : '<span class="muted grow">Triệu hồi tại Linh Thú Các.</span>'}<button class="btn ghost" data-a="close">Đóng</button></div>`, true);
  $('mb').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') closeModal();
    const up = a === 'star' && starUp(b.id); if (up) { toast(`${b.n} lên ${S.beasts[b.id].s} sao!${up.conv ? ` Bản sao dư đổi thành ${up.conv} Linh thạch.` : ''}`); beastModal(b); }
    if (a === 'team') { if (!toggleTeam(b.id)) toast('Đã đầy ô xuất chiến. Cho một linh thú nghỉ trước.'); else beastModal(b); }
  };
}

// ---------- Triệu hồi ----------
function pGacha(pb, t) {
  if (t === 'beast') {
    const g = GACHA.beast, P = S.pity, ur = BEASTS.filter(b => b.r === 3);
    pb.innerHTML = `<div class="banner" style="background:radial-gradient(circle at 75% 60%,#2fa37a55,transparent 60%),linear-gradient(135deg,#13302b,#2a1a2a)">
        <img src="${port('bn_tl', 'serpent', BEAST_BY.thanhlong.look, 320, 0.9)}" alt="">
        <h3 class="serif">Linh Thú Các</h3><p>Thánh thú ${ur.map(b => b.n).join(' và ')} đang chờ người hữu duyên.</p></div>
      <div class="rates">${CRAR.map((r, i) => `<div><b style="color:${r.c}">${r.n}</b>${(g.rates[i] * 100).toFixed(i === 3 ? 1 : 0)}%</div>`).join('')}</div>
      <div class="card"><div>Bảo hiểm SSR trở lên: <b>${g.pitySSR - P.bSSR}</b> lượt nữa</div><div>Bảo hiểm UR: <b>${g.pityUR - P.bUR}</b> lượt nữa</div><div class="muted">Mười lượt chắc chắn có SR trở lên. Bản sao dùng để thăng sao.</div></div>
      <p class="muted">Có ${fmt(S.stones)} Linh thạch${S.tickets.beast ? ` · ${S.tickets.beast} vé Linh Thú` : ''}</p>
      <div class="pull"><button class="btn" data-n="1">Triệu hồi 1<small>${g.cost} Linh thạch</small></button><button class="btn gold" data-n="10">Triệu hồi 10<small>${g.cost * 10} Linh thạch</small></button></div>`;
    pb.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const r = pullBeast(+b.dataset.n); if (!r) return toast('Không đủ Linh thạch'); showPull(r.map(x => ({ img: beastImg(x.b), n: x.b.n, c: CRAR[x.b.r].c, r: x.b.r, hi: x.b.r >= 2, tag: x.isNew ? 'Mới' : x.conv ? `+${x.conv} LT` : 'Bản sao' }))); render(); };
  } else {
    const g = GACHA.weapon, P = S.pity;
    pb.innerHTML = `<div class="banner" style="background:radial-gradient(circle at 75% 50%,#7ad7ff44,transparent 60%),linear-gradient(135deg,#1a2a3a,#2a1a14)">
        <svg viewBox="0 0 100 100" style="position:absolute;right:10px;bottom:6px;width:46%;max-width:220px"><g transform="rotate(35 50 50)"><rect x="47.5" y="4" width="5" height="64" fill="#eaf6ff"/><polygon points="47.5,4 52.5,4 50,-4" fill="#eaf6ff"/><rect x="38" y="66" width="24" height="4" fill="#e6c068"/><rect x="48" y="70" width="4" height="16" fill="#2a3a3a"/><circle cx="50" cy="89" r="3.5" fill="#e6c068"/><rect x="49" y="6" width="2" height="58" fill="#7ad7ff" opacity=".8"/></g></svg>
        <h3 class="serif">Thần Binh Các</h3><p>Trang bị Huyền phẩm trở lên. Thiên phẩm và Tiên phẩm có thể là thần binh mang thần thông.</p></div>
      <div class="rates">${['Huyền', 'Địa', 'Thiên', 'Tiên'].map((n, i) => `<div><b style="color:${GRADES[i + 2].c}">${n}</b>${(g.rates[i] * 100).toFixed(1)}%</div>`).join('')}</div>
      <div class="card"><div>Bảo hiểm Thiên phẩm trở lên: <b>${g.pityHi - P.wHi}</b> lượt nữa</div><div>Bảo hiểm Tiên phẩm: <b>${g.pityTop - P.wTop}</b> lượt nữa</div><div class="muted">Cấp trang bị theo cấp của bạn (tối thiểu 5).</div></div>
      <h3>Thần binh</h3><div class="list">${DIVINE.map(d => `<div class="li">${itemImg('wpn:' + d.id, 'li-ic')}<div class="t"><b style="color:${GRADES[d.g].c}">${d.n}</b><span class="muted">${d.d}</span></div></div>`).join('')}</div>
      <p class="muted">Có ${fmt(S.stones)} Linh thạch${S.tickets.weapon ? ` · ${S.tickets.weapon} vé Thần Binh` : ''}</p>
      <div class="pull"><button class="btn" data-n="1">Triệu hồi 1<small>${S.tickets.weapon ? '1 vé' : g.cost + ' Linh thạch'}</small></button><button class="btn gold" data-n="10">Triệu hồi 10<small>${S.tickets.weapon >= 10 ? '10 vé' : g.cost * Math.max(0, 10 - S.tickets.weapon) + ' Linh thạch'}</small></button></div>`;
    pb.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const r = pullWeapon(+b.dataset.n); if (r === 'full') return toast('Túi đồ và Kho tạm đã đầy, hãy phân giải bớt rồi triệu hồi.'); if (!r) return toast('Không đủ Linh thạch'); showPull(r.map(it => ({ item: itemImg(it), n: itemName(it), c: GRADES[it.g].c, r: it.g - 2, hi: it.g >= 4, tag: it.dv ? 'Thần binh' : SLOT_BY[it.s].n }))); render(); };
  }
}
function showPull(cards) {
  saveLocal();
  modal(`<h2>Kết quả triệu hồi</h2><div class="res">${cards.map((c, i) => `<div class="rc ${c.hi ? 'hi' : ''}" style="--glow:${c.c}" data-i="${i}"><div class="in"><div class="f"></div><div class="b" style="border-color:${c.c}">${c.img ? `<img src="${c.img}" alt="">` : c.item || ''}<span style="color:${c.c}">${esc(c.n)}</span><em>${esc(c.tag)}</em></div></div></div>`).join('')}</div>
    <div class="acts"><button class="btn ghost" data-a="all">Lật hết</button><button class="btn" data-a="close">Xong</button></div>`, false);
  const els = [...$('mb').querySelectorAll('.rc')];
  let i = 0;
  const step = () => { if (i < els.length && $('modal').classList.contains('open')) { els[i++].classList.add('flip'); setTimeout(step, cards[i - 1].hi ? 420 : 160); } };
  setTimeout(step, 350);
  const top = Math.max(...cards.map(c => c.r)); setTimeout(() => { sfx('gacha', top); if (top >= 2) vib('gacha'); }, 300);
  $('mb').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'all') { els.forEach(x => x.classList.add('flip')); i = els.length; }
    if (a === 'close') closeModal();
    const c = e.target.closest('.rc'); if (c) c.classList.add('flip');
  };
}

// ---------- Trấn Yêu Tháp ----------
function towerCard() {
  const best = S.tower?.best || 0, open = S.unlocked >= TOWER_UNLOCK;
  if (!open) return `<div class="card zone lock" style="margin-bottom:10px"><div><b class="serif" style="font-size:17px">Trấn Yêu Tháp</b><div class="muted">Hạ ${esc(MOBS[ZONES[0].boss].n)} để mở tháp.</div></div></div>`;
  const F = towerFloor(best + 1);
  return `<div class="card tower" style="margin-bottom:10px"><div class="row"><b class="grow serif" style="font-size:17px">Trấn Yêu Tháp</b><span class="muted">Đã thông tầng ${best}</span></div>
    <div class="muted">Mỗi tầng ${F.waves} đợt yêu thú trong ${F.time} giây, khắc hệ đổi theo tầng, cứ 5 tầng có một yêu vương. Lần đầu thông tầng nhận Linh thạch, tàn trang bí kíp và Tinh thiết.</div>
    <div style="font-size:13px;margin-top:4px">Tầng ${F.f}: cấp ${F.lv} · kháng <b style="color:${ELEM[F.res].css}">${ELEM[F.res].n}</b> · sợ <b style="color:${ELEM[F.weak].css}">${ELEM[F.weak].n}</b>${F.boss ? ` · Yêu vương <b>${MOBS[F.boss].n}</b>` : ''}</div>
    <div class="row" style="margin-top:8px"><span class="grow"></span>${best > 0 ? `<button class="btn sm ghost" data-tw="${best}">Đánh lại tầng ${best}</button>` : ''}<button class="btn sm" data-tw="${best + 1}">Leo tầng ${best + 1}</button></div></div>`;
}
function dunCards() {
  const left = dunLeft();
  return `<h3>Bí Cảnh <span class="muted" style="font-size:13px">Còn ${left}/${DUN_FREE} lượt nhận thưởng hôm nay</span></h3>` + DUNGEONS.map((D, i) => {
    const open = S.lv >= D.lv, B = MOBS[D.boss], st = SETS[D.set], n = S.dun.clear[D.id] || 0;
    return `<div class="card zone ${open ? '' : 'lock'}" style="margin-bottom:10px"><img src="${port('dun_' + D.boss, B.arch, B.look, 200, 0.6)}" alt="" width="84" height="84" style="object-fit:contain">
      <div><div class="row"><b class="grow serif" style="font-size:17px">${D.n}</b><span class="muted">${n ? `Đã qua ${n} lần` : `Cấp ${D.lv}+`}</span></div>
      <div class="muted">${D.d}</div>
      <div style="font-size:13px;margin-top:4px">Kháng <b style="color:${ELEM[D.res].css}">${ELEM[D.res].n}</b> · sợ <b style="color:${ELEM[D.weak].css}">${ELEM[D.weak].n}</b> · Cổ yêu: <b>${B.n}</b></div>
      <div style="font-size:13px;margin-top:4px">Rơi bộ <b style="color:${st.c}">${st.n}</b>: ${setText(D.set)}</div>
      <div class="row" style="margin-top:8px"><span class="grow muted">${open ? '' : `Đạt cấp ${D.lv} để mở`}</span>${open ? `<button class="btn sm ${left ? 'gold' : ''}" data-dun="${i}">Vào Bí Cảnh</button>` : ''}</div></div></div>`;
  }).join('');
}
const bonusText = b => Object.entries(b).map(([k, v]) => `${STAT_NAMES[k].replace(' %', '')} +${v}%`).join(', ');
const setText = k => `(2 món) ${bonusText(SETS[k].b2)} · (4 món) ${bonusText(SETS[k].b4)}`;
function setSummary() {
  const c = Object.entries(setCount()); if (!c.length) return '';
  return `<div class="card" style="margin-top:10px">${c.map(([k, n]) => `<div><b style="color:${SETS[k].c}">Bộ ${SETS[k].n} ${n}/5</b><div class="${n >= 2 ? 'up' : 'muted'}" style="font-size:13px">2 món: ${bonusText(SETS[k].b2)}</div><div class="${n >= 4 ? 'up' : 'muted'}" style="font-size:13px">4 món: ${bonusText(SETS[k].b4)}</div></div>`).join('')}</div>`;
}
function dunResult({ win, dun, wave, loot, rewarded, left }) {
  const D = DUNGEONS[dun];
  modal(`<h2 style="color:${win ? '#ffe08a' : '#ff8a7a'}">${win ? `${D.n} thông quan` : `Dừng bước ở ải ${Math.max(1, wave)}/5`}</h2>
    ${win ? `<div class="card">${loot.map(l => `<div style="color:${l.it ? SETS[l.it.set].c : l.c}">${l.it ? `${esc(itemName(l.it))} <span class="muted">(${GRADES[l.it.g].n}${l.stash ? ', vào Kho tạm' : ''})</span>` : esc(l.txt)}</div>`).join('')}</div>${rewarded ? '' : '<p class="muted">Hôm nay đã hết lượt nhận trang bị bộ. Lượt mới có vào 0 giờ.</p>'}`
      : `<p class="muted">Thua không mất lượt nhận thưởng. Thử mang chiêu hệ ${ELEM[D.weak].n} và chọn phúc duyên phòng thủ sớm hơn.</p>`}
    <div class="acts"><button class="btn" data-a="again">${win ? `Đi lại (còn ${left} lượt thưởng)` : 'Thử lại'}</button><button class="btn ghost" data-a="back">Về ${esc(ZONES[S.zone].n)}</button></div>`, false);
  $('mb').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeModal(); if (a === 'again') G.startDungeon(dun); else G.leaveTower(); };
}
// Né Đòn: bậc hiện tại, cách luyện, và đang nhìn thấu yêu thú vùng này tới đâu
function neCard() {
  const s = neState(), Z = ZONES[S.zone], P = nePower(), row = (n, d) => { const t = EYES[tierOf(P - d)], f = fastAt(P - d); return `<div class="row" style="padding:5px 0;border-top:1px solid var(--line)"><div class="grow">${n}</div><span class="muted">${f > 1 ? `Đòn nhanh ${f.toFixed(2).replace('.', ',')}×` : ''}</span><b style="color:${t.c}">${t.n}</b></div>`; };
  const top = Math.min(Z.lv[1], Math.max(Z.lv[0], S.lv));
  return `<h3>Né Đòn</h3><div class="card"><div class="row"><div class="grow"><b style="color:#7fe6ff;font-size:17px">Né Đòn bậc ${s.n}</b><span class="muted"> / ${NE_MAX}</span></div><span>Thân pháp <b>${P}</b></span></div>
    <div class="pg" style="height:10px;margin-top:8px"><i style="width:${s.full ? 100 : Math.min(100, s.x / s.need * 100)}%;background:linear-gradient(90deg,#2f8fae,#7fe6ff)"></i></div>
    <div class="muted">${s.full ? 'Đã đạt bậc cao nhất' : `${Math.floor(s.x)} / ${s.need} điểm. Né trúng lúc một đòn sắp đánh vào người thì được điểm, quái càng mạnh điểm càng nhiều.`}</div>
    ${s.capped ? `<p style="margin:8px 0 0;color:var(--gold)">Bậc Né Đòn đã chạm mức tu vi cho phép. Lên cấp ${S.lv + 1} để luyện tiếp.</p>` : ''}
    <div style="margin-top:10px">${row(`Yêu thú cấp ${top}`, top)}${row(`Tinh anh cấp ${top}`, top + 3)}${row(`Yêu vương cấp ${Z.lv[1]}`, Z.lv[1] + 6)}</div>
    <p class="tip">Thân pháp bằng cấp nhân vật cộng bậc Né Đòn. Mỗi con quái mạnh yếu khác nhau. Kém nó thì dấu đỏ không hiện, và nó càng mạnh thì ra đòn càng nhanh. Hơn nó càng nhiều, dấu hiện càng sớm. Hơn từ 12 điểm thì thấy trước cả tên chiêu lẫn hướng đánh.</p></div>`;
}
function medCard() {
  const s = medState(), t = s.t, n = t + 1;
  return `<h3>Tọa thiền</h3><div class="card"><div class="row"><div class="grow"><b style="color:#8ff0d8;font-size:17px">Sinh Lực tầng ${t}</b><span class="muted"> / ${MED.max}</span></div><button class="btn gold sm" id="medGo">Ngồi thiền</button></div>
    <div>Sinh lực +${pct(medHp(t))}%${medDef(t) ? ` · Phòng +${medDef(t)}%` : ''}</div>
    <div class="pg" style="height:10px;margin-top:8px"><i style="width:${s.full ? 100 : Math.min(100, s.x / s.need * 100)}%;background:linear-gradient(90deg,#2fae94,#8ff0d8)"></i></div>
    <div class="muted">${s.full ? 'Đã đạt tầng cao nhất' : `${fmt(Math.floor(s.x))} / ${fmt(s.need)} chân nguyên. Tầng ${n}: Sinh lực +${pct(medHp(n))}%${medDef(n) ? `, Phòng +${medDef(n)}%` : ''}`}</div>
    ${s.capped ? `<p style="margin:8px 0 0;color:var(--gold)">Tầng Sinh Lực không vượt quá cấp nhân vật. Lên cấp ${S.lv + 1} để luyện tiếp.</p>` : s.gate ? `<p style="margin:8px 0 0;color:var(--gold)">Đã tới cửa ải: ngồi thiền và canh trúng ${MED.gate} nhịp hoàn mỹ liên tiếp để thông mạch.</p>` : ''}
    <p class="tip">Ngồi ở nơi không có yêu thú, chạm khi vòng khí thu nhỏ nhất để tụ khí nhanh hơn. Tụ Linh Đài trong thôn nhanh gấp ${String(MED.altar).replace('.', ',')} lần. Vắng mặt vẫn tích chân nguyên, tối đa 8 giờ.</p></div>`;
}
// bảng nhịp thở khi đang ngồi: gọi mỗi khung hình
let medSig = '';
const pct = v => String(v).replace('.', ',');
function voidUi() {
  const q = QI[S.set.qi | 0] || QI[0]; $('vdN').textContent = q.n;
  for (const b of $('vdQi').children) b.setAttribute('aria-checked', b.dataset.q == (S.set.qi | 0));
  $('vdCam').querySelector('span').textContent = VIEWS[G.med?.view || 0].n;
}
function medHud() {
  const m = G.med; if (!m) return;
  if (m.trib) return tribHud(m.trib);
  const s = medState(), k = breathR(m);
  $('medAir').style.transform = `scale(${(0.42 + 0.58 * k).toFixed(3)})`;
  $('medAir').classList.toggle('hot', !m.tapped && Math.abs(m.phase - 0.5) * MED.breath <= MED.perfect);
  $('medBar').style.width = (s.full ? 100 : Math.min(100, s.x / s.need * 100)) + '%';
  const sig = [s.t, m.combo, s.gate, s.capped, m.altar, Math.ceil((s.need - s.x) / medRate(G))].join();
  if (sig === medSig) return; medSig = sig;
  $('medT').textContent = `Sinh Lực tầng ${s.t}${m.altar ? ' · Tụ Linh Đài' : ''}`;
  $('medS').textContent = s.full ? 'Đã đạt tầng cao nhất' : s.capped ? `Lên cấp ${S.lv + 1} để luyện tiếp` : s.gate ? `Cửa ải: cần ${MED.gate} nhịp hoàn mỹ liên tiếp` : `Sinh lực +${pct(medHp(s.t))}% · còn khoảng ${mmss(Math.ceil((s.need - s.x) / medRate(G)))}`;
}
const mmss = s => s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60} giây` : `${s} giây`;
function towerResult(d) {
  if (d.dun !== undefined) return dunResult(d);
  const { win, f, loot } = d;
  const L = loot.map(l => `<div style="color:${l.it ? GRADES[l.it.g].c : l.c}">${l.it ? `${l.salv ? 'Phân giải ' : ''}${esc(itemName(l.it))}` : esc(l.txt)}</div>`).join('');
  modal(`<h2 style="color:${win ? '#e6c3ff' : '#ff8a7a'}">${win ? `Thông quan tầng ${f}` : `Thất bại ở tầng ${f}`}</h2>
    ${win ? `<div class="card">${L}</div>` : `<p class="muted">Hết giờ hoặc trọng thương. Thử đổi bộ chiêu cho hợp khắc hệ của tầng (xem ở Bản đồ) rồi leo lại.</p>`}
    <div class="acts">${win ? `<button class="btn" data-a="next">Leo tầng ${f + 1}</button>` : `<button class="btn" data-a="retry">Thử lại</button>`}<button class="btn ghost" data-a="back">Về ${esc(ZONES[S.zone].n)}</button></div>`, false);
  $('mb').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    closeModal();
    if (a === 'next') G.startTower(f + 1); else if (a === 'retry') G.startTower(f); else G.leaveTower();
  };
}

// ---------- Bản đồ ----------
function pMap(pb) {
  pb.innerHTML = dunCards() + '<h3>Trấn Yêu Tháp</h3>' + towerCard() + '<h3>Vùng đất</h3>' + ZONES.map((Z, i) => {
    const open = i < S.unlocked, cleared = S.bossKilled[i];
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    return `<div class="card zone ${open ? '' : 'lock'}" style="margin-bottom:10px">
      <div class="sw" style="background:linear-gradient(${hex(Z.pal.sky)},${hex(Z.pal.fog)} 50%,${hex(Z.pal.ground)} 51%,${hex(Z.pal.ground2)})"></div>
      <div><div class="row"><b class="grow serif" style="font-size:17px">${Z.n}</b><span class="muted">Cấp ${Z.lv[0]}–${Z.lv[1]}</span></div>
      <div class="muted">${Z.d}</div>
      <div style="font-size:13px;margin-top:4px">${Z.weak ? `Yêu thú <b style="color:${ELEM[Z.res].css}">kháng ${ELEM[Z.res].n}</b>, <b style="color:${ELEM[Z.weak].css}">sợ ${ELEM[Z.weak].n}</b> · Yêu vương dựng <b>giáp ${ELEM[Z.res].n}</b> khi còn nửa máu` : 'Vùng nhập môn: không khắc hệ · Yêu vương dựng <b>giáp Kiếm</b> khi còn nửa máu, đánh hệ khác để phá'}</div>
      <div style="font-size:13px;margin-top:4px">Yêu thú: ${Z.mobs.map(k => MOBS[k].n).join(', ')} · Yêu vương: <b>${MOBS[Z.boss].n}</b>${cleared ? ' <span class="up">Đã hạ</span>' : ''}</div>
      <div class="row" style="margin-top:8px">${S.zone === i && G.mode === 'zone' ? '<span class="muted grow">Bạn đang ở đây</span>' : open ? `<span class="grow"></span><button class="btn sm" data-z="${i}">Truyền tống</button>` : `<span class="muted grow">Hạ yêu vương ${esc(MOBS[ZONES[i - 1].boss].n)} để mở</span>`}</div></div></div>`;
  }).join('') + '<p class="tip">Cứ hạ đủ 40 yêu thú (tinh anh tính 3) thì có thể khiêu chiến yêu vương. Yêu thú thấp hơn bạn trên 5 cấp chỉ cho 30% tu vi.</p>';
  pb.onclick = e => { const dn = e.target.closest('[data-dun]'); if (dn) { closePanel(); G.startDungeon(+dn.dataset.dun); return; } const t = e.target.closest('[data-tw]'); if (t) { closePanel(); G.startTower(+t.dataset.tw); return; } const b = e.target.closest('[data-z]'); if (b) { G.startZone(+b.dataset.z); saveLocal(); } };
}

// ---------- Luận kiếm ----------
function rankCard() {
  const rk = rankOf(S.pvp.rating);
  return `<div class="card rank"><div class="em serif" style="color:${rk.c}">${rk.n}</div><div class="grow"><div class="big">${Math.round(S.pvp.rating)}</div><div class="muted">Điểm luận kiếm · ${S.pvp.w} thắng · ${S.pvp.l} thua</div><div>Kiếm Ý: <b style="color:var(--gold)">${S.pvp.honor}</b></div></div></div>`;
}
function makeBot(f) {
  const st = calcStats();
  const o = { ...st, atk: st.atk * f, hp: st.hp * f, def: st.def * f, fx: {} };
  const pool = BEASTS.filter(b => b.r <= (f > 1.1 ? 3 : 2));
  const beasts = []; for (let i = 0; i < teamSlots(); i++) { const b = pick(pool); if (!beasts.some(x => x[0] === b.id)) beasts.push([b.id, ri(1, f > 1.1 ? 4 : 3)]); }
  const robes = [[0x2a2a34, 0x8a1f2a, 0x6a2a2a], [0xf2e9d8, 0x3a5a9a, 0x9fc0ff], [0x3a2a4a, 0xc98fe0, 0xe0c0ff], [0x1f3a2a, 0xe6c068, 0xfff0b0], [0xe8e8ee, 0xd9463b, 0xffb0a0]];
  const rb = pick(robes);
  const lvl = S.lv;
  return { name: pick(DAO_NAMES), lv: lvl, st: o, cp: power(o), r: Math.max(800, Math.round(S.pvp.rating + (f - 1) * 400 + ri(-30, 30))), beasts, look: { lite: 1, sex: ri(0, 1), hs: ri(0, 4), robe: rb[0], robe2: rb[1], eye: rb[2], wide: ri(0, 1), stern: ri(0, 2), hair: pick([0x1b1820, 0xd8d8e0, 0x5a3a2a]) }, glow: pick([0xff6a5a, 0xb07cff, 0x6ff0c0, 0xffd76a]), w: lookKey(f > 1.1 ? { s: 'wpn', dv: pick(DIVINE).id } : { s: 'wpn', nm: pick(ITEM_NAMES.wpn), g: f < 1 ? ri(1, 2) : ri(2, 4) }), kit: defaultKit(lvl, true), wel: pick(['kiem', 'loi', 'bang', 'hoa', 'phong']) };
}
let bots = null;
const duelTip = '<p class="tip">Trong luận kiếm, mỗi chiêu thức có một nhịp vận công. Vùng đỏ dưới đất là nơi chiêu của đối thủ sắp đánh vào, luôn hiện dù bậc Né Đòn cao hay thấp. Ai có lực chiến cao hơn thì vận công nhanh hơn, nên gặp đối thủ mạnh hơn nhiều, vùng đỏ chỉ loé lên là trúng. Vùng xanh là chiêu của bạn. Lướt giữa lúc vận công thì huỷ chiêu.</p>';
function pDuel(pb, t) {
  ensureDaily();
  if (t === 'live') {
    const st = N.status;
    const lob = N.lobby();
    pb.innerHTML = rankCard() + `<h3>Đạo hữu đang trực tuyến</h3>
      ${st === 'offline' ? `<div class="card"><b>Chưa kết nối được sảnh luận kiếm.</b><p class="muted" style="margin:6px 0 0">Luận kiếm trực tiếp chỉ hoạt động khi game được mở dưới dạng artifact trên claude.ai và người cùng chơi được chia sẻ quyền Contributor (Người đóng góp) trở lên. Trong lúc chờ, hãy luyện với bóng ở thẻ bên cạnh.</p></div>` :
      st === 'connecting' ? '<div class="card muted">Đang kết nối sảnh…</div>' :
      lob.length ? `<div class="list">${lob.map(p => `<div class="li"><div class="t"><b>${esc(p.n)}</b><span class="muted">Cấp ${p.lv} · Lực chiến ${fmt(p.cp)} · ${Math.round(p.r)} điểm ${p.s === 'duel' ? '· đang luận kiếm' : ''}</span></div><button class="btn sm red" data-ch="${esc(p.peer)}" ${p.s === 'duel' || N.pending ? 'disabled' : ''}>${N.pending?.peer === p.peer ? 'Đang chờ…' : 'Thách đấu'}</button></div>`).join('')}</div>` :
      '<div class="card muted">Chưa có ai khác trong sảnh. Mời bạn bè mở cùng trang này để luận kiếm.</div>'}
      <p class="tip">Trận 1v1 trực tiếp: mỗi bên ${DUEL_HP}× sinh lực, 90 giây; hết giờ ai còn nhiều % sinh lực hơn thì thắng. Không dùng đan dược. Linh thú cùng chiến đấu.</p>${duelTip}`;
    pb.onclick = e => { const b = e.target.closest('[data-ch]'); if (b) { N.challenge(b.dataset.ch); toast('Đã gửi lời thách đấu'); } };
  } else if (t === 'ai') {
    const used = S.daily.prog.aiWin || 0;
    bots ||= [0.85, 1, 1.18].map(makeBot);
    pb.innerHTML = rankCard() + `<h3>Luyện kiếm với bóng</h3><p class="muted" style="margin-top:0">Đối thủ là bóng kiếm do máy điều khiển, mạnh xấp xỉ bạn. Phần thưởng cho 5 trận thắng mỗi ngày (${Math.min(5, used)}/5).</p>
      <div class="list">${bots.map((b, i) => `<div class="li"><img src="${port('bot' + i + b.name + b.look.robe, 'hero', b.look, 120, 0.4)}" width="56" height="56" alt=""><div class="t"><b>${esc(b.name)}</b><span class="muted">Cấp ${b.lv} · Lực chiến ${fmt(b.cp)} · ${b.r} điểm${(q => q < 0.9 ? ` · <span class="down">Ra chiêu nhanh gấp ${(1 / q).toFixed(1).replace('.', ',')}</span>` : q > 1.1 ? ' · <span class="up">Ra chiêu chậm hơn thường</span>' : '')(quickOf(power({ ...b.st, team: 0 }) / power({ ...calcStats(), team: 0 })))}</span></div><button class="btn sm red" data-b="${i}">Luận kiếm</button></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="reroll">Đổi đối thủ</button></div>${duelTip}`;
    pb.onclick = e => {
      const b = e.target.closest('[data-b]');
      if (b) { const o = bots[+b.dataset.b]; bots = null; G.net = null; G.startDuel({ online: false, opp: o }); }
      if (e.target.id === 'reroll') { bots = null; render(); }
    };
  } else if (t === 'rank') {
    pb.innerHTML = rankCard() + '<h3>Bảng xếp hạng</h3><div id="rk" class="card muted">Đang tải…</div>';
    N.ranking().then(list => {
      const el = $('rk'); if (!el) return;
      if (!list) { el.textContent = 'Bảng xếp hạng chung chỉ có khi mở game trên claude.ai.'; return; }
      if (!list.length) { el.textContent = 'Chưa có ai trên bảng. Hãy là người đầu tiên.'; return; }
      el.className = 'list';
      el.innerHTML = list.map((x, i) => `<div class="li" style="${x.me ? 'border-color:var(--gold)' : ''}"><b style="width:28px;color:${i < 3 ? 'var(--gold)' : ''}">${i + 1}</b><div class="t"><b>${esc(x.n)}${x.me ? ' (bạn)' : ''}</b><span class="muted">Cấp ${x.lv} · Lực chiến ${fmt(x.cp)} · ${x.w} thắng</span></div><b style="color:${rankOf(x.r).c}">${Math.round(x.r)}</b></div>`).join('');
    });
    pb.onclick = null;
  } else {
    const items = [['ls', 'Linh thạch ×160', 60, () => (S.stones += 160)], ['wt', 'Vé Thần Binh ×1', 40, () => S.tickets.weapon++], ['bt', 'Vé Linh Thú ×1', 55, () => S.tickets.beast++], ['ir', 'Tinh thiết ×20', 25, () => (S.iron += 20)], ['pt', 'Hồi Huyết Đan ×3', 15, () => (S.potions += 3)]];
    pb.innerHTML = rankCard() + `<h3>Đổi Kiếm Ý</h3><p class="muted" style="margin-top:0">Kiếm Ý nhận từ mỗi trận luận kiếm: thắng 12, hòa 6, thua 4.</p><div class="list">${items.map(([k, n, c]) => `<div class="li"><div class="t"><b>${n}</b></div><button class="btn sm" data-s="${k}" ${S.pvp.honor < c ? 'disabled' : ''}>${c} Kiếm Ý</button></div>`).join('')}</div>`;
    pb.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const it = items.find(x => x[0] === b.dataset.s); if (S.pvp.honor >= it[2]) { S.pvp.honor -= it[2]; it[3](); toast('Đã đổi ' + it[1]); render(); } };
  }
}
function incoming(ch) {
  modal(`<h2>Lời thách đấu</h2><p><b>${esc(ch.p.n)}</b> (cấp ${ch.p.lv}, lực chiến ${fmt(ch.p.cp)}, ${Math.round(ch.p.r)} điểm) muốn luận kiếm với bạn.</p>
    <div class="acts"><button class="btn ghost" data-a="no">Từ chối</button><button class="btn red" data-a="ok">Nhận lời</button></div>`, false);
  const t = setTimeout(() => { if ($('mb').dataset.ch === ch.code) { closeModal(); N.decline(ch); } }, 18000);
  $('mb').dataset.ch = ch.code;
  $('mb').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    clearTimeout(t); $('mb').dataset.ch = ''; closeModal();
    if (a === 'ok') { closePanel(); N.accept(ch); } else N.decline(ch);
  };
}
function duelResult({ res, duel }) {
  const opp = duel.opp;
  const before = S.pvp.rating;
  const ex = 1 / (1 + Math.pow(10, ((opp.r || 1000) - before) / 400));
  const sc = res === 'win' ? 1 : res === 'draw' ? 0.5 : 0;
  const delta = Math.round(32 * (sc - ex));
  S.pvp.rating = Math.max(0, before + delta);
  if (res === 'win') S.pvp.w++; else if (res === 'lose') S.pvp.l++;
  const honor = res === 'win' ? 12 : res === 'draw' ? 6 : 4;
  S.pvp.honor += honor;
  track('duels');
  let stones = 0;
  if (res === 'win') {
    track('duelw');
    const k = duel.online ? 'onWin' : 'aiWin';
    const lim = duel.online ? 10 : 5;
    if ((S.daily.prog[k] || 0) < lim) { stones = duel.online ? 40 : 30; S.stones += stones; }
    S.daily.prog[k] = (S.daily.prog[k] || 0) + 1;
  }
  saveLocal(); N.cloudSave(true);
  const title = { win: 'Thắng', lose: 'Bại', draw: 'Hòa' }[res];
  modal(`<h2 style="color:${res === 'win' ? 'var(--gold)' : res === 'lose' ? '#ff8a7a' : ''}">${title}</h2>
    <p>Đối thủ: <b>${esc(opp.name || opp.n)}</b></p>
    <div class="card"><div>Điểm luận kiếm: ${Math.round(before)} → <b>${Math.round(S.pvp.rating)}</b> (${delta >= 0 ? '+' : ''}${delta})</div><div>Kiếm Ý +${honor}${stones ? ` · Linh thạch +${stones}` : ''}</div></div>
    <div class="acts"><button class="btn" data-a="back">Trở về ${esc(ZONES[S.zone].n)}</button></div>`, false);
  $('mb').onclick = e => {
    if (e.target.closest('[data-a]')) {
      closeModal(); duelHud(false);
      if (duel.online) N.leaveDuel();
      G.net = null; G.leaveDuel();
    }
  };
}

// ---------- Nhiệm vụ ----------
function pQuest(pb) {
  ensureDaily();
  const D = S.daily;
  const s = storyState();
  const qh = G.q1.on ? G.q1.hud() : null, qd = G.q1.def();
  pb.innerHTML = `${qh ? `<h3>${G.q1.set.name} ${G.q1.st.i}/${G.q1.set.Q.length}</h3><div class="card"><b class="big">${esc(qh.b)}</b>${qd ? `<p class="muted">${qd.d}</p>` : ''}<div>${esc(qh.t)}</div>${qd ? `<p class="muted">Thưởng: ${q1Reward(qd)}</p>` : ''}<div class="row"><button class="btn gold" data-q1="1">Dẫn đường</button></div></div>` : ''}<h3>Chính tuyến ${Math.min(S.quest.i + 1, STORY.length)}/${STORY.length}</h3>${s ? `<div class="card"><b class="big">${s.q.n}</b><p class="muted">${s.q.d}</p><div>${s.q.t} · ${fmt(s.v)}/${fmt(s.goal)}</div><div class="pg"><i style="width:${s.v / s.goal * 100}%"></i></div><p class="muted">Thưởng: ${rewardText(s.q.r)}</p><div class="row">${s.ready ? '<button class="btn gold" data-st="1">Nhận thưởng</button>' : s.q.go ? '<button class="btn" data-go="1">Đi ngay</button>' : ''}</div></div>` : '<p class="muted">Bạn đã đi hết chính tuyến của bản này.</p>'}
    <h3>Điểm danh hôm nay</h3><div class="li"><div class="t"><b>Quà điểm danh</b><span class="muted">200 Linh thạch, 3 Hồi Huyết Đan</span></div><button class="btn sm gold" data-l="1" ${D.login ? 'disabled' : ''}>${D.login ? 'Đã nhận' : 'Nhận'}</button></div>
    <h3>Nhiệm vụ ngày</h3><div class="list">${DAILY.map(d => { const v = Math.min(d.t, D.prog[d.k] || 0), done = v >= d.t, got = D.claimed[d.k]; return `<div class="li"><div class="t"><b>${d.n}</b><span class="muted">${v}/${d.t} · ${d.r} Linh thạch</span><div class="pg"><i style="width:${v / d.t * 100}%"></i></div></div><button class="btn sm" data-d="${d.k}" ${!done || got ? 'disabled' : ''}>${got ? 'Đã nhận' : 'Nhận'}</button></div>`; }).join('')}</div>
    <h3>Thành tựu</h3><div class="list">${ACH.map(a => { const s = achState(a); return `<div class="li"><div class="t"><b>${a.n}${s.done ? '' : ` ${fmt(s.goal)}`}</b><span class="muted">${s.done ? 'Đã hoàn thành mọi mốc' : `${fmt(Math.min(s.v, s.goal))}/${fmt(s.goal)} · ${s.reward} Linh thạch`}</span>${s.done ? '' : `<div class="pg"><i style="width:${Math.min(100, s.v / s.goal * 100)}%"></i></div>`}</div><button class="btn sm" data-a="${a.k}" ${s.ready ? '' : 'disabled'}>Nhận</button></div>`; }).join('')}</div>
    <p class="tip">Nhiệm vụ ngày làm mới vào 0 giờ theo giờ máy của bạn.</p>`;
  pb.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q1) { closePanel(); G.q1.walk(); return; }
    if (b.dataset.st) { if (takeStory()) render(true); return; }
    if (b.dataset.go) { openPanel(...storyState().q.go); return; }
    let r = 0;
    if (b.dataset.l) r = claimLogin();
    if (b.dataset.d) r = claimDaily(DAILY.find(d => d.k === b.dataset.d));
    if (b.dataset.a) r = claimAch(ACH.find(a => a.k === b.dataset.a));
    if (r) { toast(`+${r} Linh thạch`); saveLocal(); render(); dots(); }
  };
}

// ---------- Cài đặt ----------
// ---------- tài khoản (APK / web độc lập, qua Firebase) ----------
function acctCard() {
  const A = N.acct?.acct;
  if (!A?.on) return '';
  const st = A.state === 'error' ? '<span style="color:var(--red)">Lỗi kết nối</span>' : A.state === 'connecting' ? 'Đang kết nối…' : '';
  const who = A.kind === 'guest' ? 'Khách (tiến trình gắn với máy này)' : A.kind === 'google' ? `Google · ${esc(A.email)}` : `Email · ${esc(A.email)}`;
  return `<h3>Tài khoản</h3><div class="card">
    <div class="row"><b class="grow">${who}</b>${st}</div>
    <p class="muted" style="margin:6px 0">${A.kind === 'guest' ? 'Tiến trình đã tự lưu online. Gắn email để đăng nhập lại khi đổi máy hoặc cài lại game, không mất gì.' : 'Tiến trình tự lưu online mỗi phút và khi thoát game. Đăng nhập email này trên máy khác để chơi tiếp.'}</p>
    <div class="row" style="flex-wrap:wrap">${A.kind === 'guest'
      ? `<button class="btn sm gold" id="acReg">Gắn email</button><button class="btn sm ghost" id="acLog">Đăng nhập tài khoản có sẵn</button>${N.acct.googleReady() ? '<button class="btn sm" id="acGg">Đăng nhập Google</button>' : ''}`
      : `<button class="btn sm" id="acSave">Lưu ngay</button><button class="btn sm ghost" id="acOut">Đăng xuất</button>`}</div></div>`;
}
export function acctForm(reg) {
  modal(`<h2>${reg ? 'Gắn email cho tài khoản' : 'Đăng nhập'}</h2>
    <p class="muted">${reg ? 'Tiến trình hiện tại được giữ nguyên và gắn vào email này.' : 'Đăng nhập tài khoản đã gắn email trước đó.'}</p>
    <div class="set"><label for="acE">Email</label><input type="email" id="acE" autocomplete="email" style="width:210px"></div>
    <div class="set"><label for="acP">Mật khẩu${reg ? ' (ít nhất 6 ký tự)' : ''}</label><input type="password" id="acP" autocomplete="${reg ? 'new-password' : 'current-password'}" style="width:210px"></div>
    <p id="acM" class="muted" style="min-height:1.2em"></p>
    <div class="acts">${reg ? '' : '<button class="btn ghost" data-a="fg">Quên mật khẩu</button>'}<button class="btn ghost" data-a="c">Hủy</button><button class="btn gold" data-a="go">${reg ? 'Gắn email' : 'Đăng nhập'}</button></div>`, true);
  const msg = t => { $('acM').textContent = t; };
  $('mb').onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'c') return closeModal();
    const em = $('acE').value, pw = $('acP').value;
    try {
      if (a === 'fg') { await N.acct.resetPw(em); msg('Đã gửi thư đặt lại mật khẩu'); return; }
      msg('Đang xử lý…');
      if (reg) await N.acct.register(em, pw); else await N.acct.login(em, pw);
      if (!N.conflict) closeModal();
      toast(reg ? 'Đã gắn email: tiến trình được lưu vào tài khoản' : 'Đã đăng nhập');
    } catch (er) { msg(N.acct.errText(er)); }
  };
}
function bindAcct(pb) {
  const on = (id, f) => { const b = pb.querySelector(id); if (b) b.onclick = f; };
  on('#acReg', () => acctForm(true));
  on('#acLog', () => acctForm(false));
  on('#acGg', async () => { try { await N.acct.google(); toast('Đã đăng nhập Google'); } catch (er) { toast(N.acct.errText(er)); } });
  on('#acSave', async () => { await N.acct.saveNow(); toast('Đã lưu online'); });
  on('#acOut', () => {
    modal(`<h2>Đăng xuất</h2><p>Tiến trình đã được lưu vào tài khoản. Sau khi đăng xuất, máy này sẽ bắt đầu lại từ đầu với tư cách khách. Đăng nhập lại bất cứ lúc nào để chơi tiếp.</p>
      <div class="acts"><button class="btn ghost" data-a="c">Hủy</button><button class="btn red" data-a="ok">Đăng xuất</button></div>`, true);
    $('mb').onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'c') closeModal();
      if (a === 'ok') { try { await N.acct.logout(); wipe(); closeModal(); closePanel(); location.reload(); } catch (er) { toast(N.acct.errText(er)); } }
    };
  });
}
function pSet(pb) {
  const s = S.set;
  pb.innerHTML = `<div class="set"><label for="sName">Đạo hiệu</label><input type="text" id="sName" maxlength="16" value="${esc(S.name)}" style="width:180px"></div>
    <div class="set"><label for="sQ">Đồ họa</label><select id="sQ"><option value="auto">Tự động (khuyên dùng)</option><option value="high">Cao</option><option value="med">Vừa</option><option value="low">Thấp (không bóng đổ, không hậu kỳ)</option><option value="ultra">Siêu nhẹ (cho máy yếu)</option></select></div>
    <div class="set"><label for="sFps">Khung hình</label><select id="sFps"><option value="0">Tối đa máy chạy được</option><option value="30">30 khung hình/giây (mát máy, đỡ pin)</option></select></div>
    <div class="set"><label for="sSty">Phong cách hình ảnh</label><select id="sSty"><option value="vivid">Tiên cảnh rực rỡ</option><option value="ink">Thủy mặc</option></select></div>
    <div class="set"><label for="sPot">Tự dùng Hồi Huyết Đan khi dưới 35% sinh lực</label><input type="checkbox" id="sPot" ${s.autoPotion ? 'checked' : ''}></div>
    <div class="set"><label for="sAQ">Tự động làm cả nhiệm vụ Thanh Vân Cốc</label><input type="checkbox" id="sAQ" ${s.autoQ !== false ? 'checked' : ''}></div>
    <div class="set"><label for="sSalv">Tự phân giải đồ rơi yếu hơn đồ đang mặc</label><select id="sSalv"><option value="-1">Tắt</option>${GRADES.slice(0, 3).map((g, i) => `<option value="${i}">${g.n} trở xuống</option>`).join('')}</select></div>
    <div class="set"><label for="sShake">Rung màn hình</label><input type="checkbox" id="sShake" ${s.camShake ? 'checked' : ''}></div>
    <div class="set"><label for="sSfx">Âm thanh hiệu ứng</label><input type="range" id="sSfx" min="0" max="100" step="5" value="${Math.round((s.sfx ?? 0.8) * 100)}" style="width:150px"></div>
    <div class="set"><label for="sMus">Nhạc nền</label><input type="range" id="sMus" min="0" max="100" step="5" value="${Math.round((s.mus ?? 0.5) * 100)}" style="width:150px"></div>
    <div class="set"><label for="sVib">Rung máy khi đánh trúng, bị thương, kích nổ (điện thoại)</label><input type="checkbox" id="sVib" ${s.vib !== false ? 'checked' : ''}></div>
    <h3>Điều khiển</h3><div class="card" style="font-size:14px">
      <div><b>Máy tính:</b> WASD di chuyển · Chuột trái chém (mỗi lần bấm một nhát: trái, phải, đâm) · Kéo chuột xoay camera, lăn chuột thu phóng · Space/Shift lướt né · 1 2 3 kỹ năng · H uống đan · T tự động · F nói chuyện · Q/E xoay camera · C B G M P N mở các bảng.</div>
      <div style="margin-top:6px"><b>Điện thoại:</b> chạm nửa trái màn hình để hiện cần điều khiển, vuốt nửa phải để xoay camera, các nút bên phải để chém, né và dùng kỹ năng.</div></div>
    ${acctCard()}
    <h3>Dữ liệu</h3><div class="card"><p class="muted" style="margin-top:0">Tiến trình lưu trong trình duyệt này${N.acct?.acct.on ? ' và online theo tài khoản' : N.uid ? ' và trên đám mây của artifact' : ''}. Sao chép mã lưu để chuyển sang máy khác.</p>
      <div class="row" style="flex-wrap:wrap"><button class="btn sm" id="exp">Sao chép mã lưu</button><button class="btn sm ghost" id="imp">Nhập mã lưu</button><button class="btn sm red" id="rst">Chơi lại từ đầu</button></div></div>
    <p class="tip">Vân Kiếm Lục bản ${VERSION}</p>`;
  pb.querySelector('#sQ').value = s.quality; pb.querySelector('#sFps').value = s.fps === 30 ? '30' : '0'; pb.querySelector('#sSalv').value = s.autoSalvage; pb.querySelector('#sSty').value = s.style || 'vivid';
  pb.querySelector('#sSty').onchange = e => { s.style = e.target.value; G.post.setStyle(s.style); saveLocal(); };
  pb.querySelector('#sName').onchange = e => { const v = e.target.value.trim().slice(0, 16); if (v) { S.name = v; saveLocal(); toast('Đã đổi đạo hiệu'); } };
  pb.querySelector('#sQ').onchange = e => { s.quality = e.target.value; G.qNow = null; try { localStorage.removeItem('vankiem_q'); } catch (_) { } G.setQuality(s.quality); saveLocal(); };
  pb.querySelector('#sFps').onchange = e => { s.fps = +e.target.value; G.fpsAcc = G.fpsN = 0; G.fpsWait = 3; saveLocal(); };
  pb.querySelector('#sAQ').onchange = e => { s.autoQ = e.target.checked; saveLocal(); };
  pb.querySelector('#sPot').onchange = e => { s.autoPotion = e.target.checked; saveLocal(); };
  pb.querySelector('#sSalv').onchange = e => { s.autoSalvage = +e.target.value; saveLocal(); };
  pb.querySelector('#sShake').onchange = e => { s.camShake = e.target.checked; saveLocal(); };
  pb.querySelector('#sSfx').oninput = e => { s.sfx = +e.target.value / 100; applyVol(); };
  pb.querySelector('#sSfx').onchange = () => { saveLocal(); sfx('hit', true); };
  pb.querySelector('#sMus').oninput = e => { s.mus = +e.target.value / 100; applyVol(); };
  pb.querySelector('#sMus').onchange = () => saveLocal();
  pb.querySelector('#sVib').onchange = e => { s.vib = e.target.checked; saveLocal(); if (s.vib) vib('react'); };
  bindAcct(pb);
  pb.querySelector('#exp').onclick = async () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    try { await navigator.clipboard.writeText(code); toast('Đã sao chép mã lưu'); }
    catch (e) { modal(`<h2>Mã lưu</h2><p class="muted">Chọn và sao chép đoạn mã dưới đây.</p><textarea style="width:100%;height:160px;font-size:12px;background:#0a1614;color:var(--ink);border:1px solid var(--line);border-radius:8px">${esc(code)}</textarea><div class="acts"><button class="btn" data-a="c">Đóng</button></div>`, true); $('mb').onclick = e => { if (e.target.dataset.a) closeModal(); }; }
  };
  pb.querySelector('#imp').onclick = () => {
    modal(`<h2>Nhập mã lưu</h2><p class="muted">Dán mã lưu vào đây. Tiến trình hiện tại sẽ bị thay thế.</p><textarea id="impT" style="width:100%;height:140px;font-size:12px;background:#0a1614;color:var(--ink);border:1px solid var(--line);border-radius:8px"></textarea><div class="acts"><button class="btn ghost" data-a="c">Hủy</button><button class="btn red" data-a="ok">Nhập</button></div>`, true);
    $('mb').onclick = e => {
      const a = e.target.dataset.a; if (a === 'c') closeModal();
      if (a === 'ok') { try { const o = JSON.parse(decodeURIComponent(escape(atob($('impT').value.trim())))); if (!o || typeof o.lv !== 'number') throw 0; setState(o); if (N.uid) S.acctUid = N.uid; saveLocal(); closeModal(); closePanel(); G.startZone(Math.min(S.zone, S.unlocked - 1)); toast('Đã nhập tiến trình'); } catch (er) { toast('Mã lưu không hợp lệ'); } }
    };
  };
  pb.querySelector('#rst').onclick = () => {
    modal('<h2>Chơi lại từ đầu?</h2><p>Mọi cấp độ, trang bị và linh thú trên trình duyệt này sẽ bị xóa.</p><div class="acts"><button class="btn ghost" data-a="c">Hủy</button><button class="btn red" data-a="ok">Xóa và chơi lại</button></div>', true);
    $('mb').onclick = e => { const a = e.target.dataset.a; if (a === 'c') closeModal(); if (a === 'ok') { wipe(); location.reload(); } };
  };
  pb.onclick = null;
}

// ---------- modal ----------
let modalDismiss = true;
export function modal(html, dismiss = true) {
  modalDismiss = dismiss;
  const m = $('modal'), first = !m.classList.contains('open');
  $('mb').innerHTML = '<div class="sysb">Hệ thống</div>' + html; $('mb').onclick = null;
  m.classList.add('open'); m.classList.toggle('pop', first); if (first) { sfx('open'); enter($('mb')); }
}
export function closeModal() { $('modal').classList.remove('open', 'pop'); $('mb').innerHTML = ''; }
