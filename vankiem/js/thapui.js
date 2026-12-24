// Vân Kiếm Lục — Trấn Yêu Tháp: bản đồ tháp, chọn cửa, dải HUD, kết quả, sao, cống phẩm ngày, đổi Tháp Ấn
// Chỉ vẽ và nhận nút bấm. Luật, thưởng và giá nằm ở thap.js. Mọi lớp CSS bắt đầu bằng tp-.
import { ELEM, MOBS, GRADES, ZONES, DAN } from './data.js';
import { S, on, itemName, dayKey } from './state.js';
import { THAP, KIND_NAMES, MILE, SHOP, floorOf, topFloor, bestFloor, starts, starsOf, allStars, thapState, thapReady, tribute, claimTribute, claimMile, claimWeek, shopLeft, shopBuy, WEEK } from './thap.js';
import { MUT } from './thapchieu.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = n => '#' + n.toString(16).padStart(6, '0');
const clock = t => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const pc = v => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
const mobsLeft = () => G.units.filter(u => u.kind === 'mob' && !u.dead).length;
let G, X;

// ---------- hình vẽ ----------
const svg = (d, c = '') => `<svg class="tp-i ${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const KIND_ICON = {
  diet: '<path d="M5 4l12 12M19 4L7 16M4 17l3 3M20 17l-3 3M5.5 18.5l3-3M18.5 18.5l-3-3"/>',
  giu: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4"/>',
  tinhanh: '<path d="M4 18V8l4.5 4L12 5l3.5 7L20 8v10Z"/><path d="M4 21h16"/>',
  ho: '<path d="M12 2.5l6 6.5-6 12.5L6 9Z"/><path d="M6 9h12M12 2.5V21"/>',
  san: '<path d="M13.5 2.5L6 13.5h5L9.5 21.5 18 10h-5.5Z"/>',
  boss: '<path d="M6 9C3.5 8 3 5.5 3.5 3c2 .5 4 1.5 5 3.5h7c1-2 3-3 5-3.5.5 2.5 0 5-2.5 6v5l-3.5 6h-5L6 14Z"/><path d="M8.5 11.5l2.5 1.5M15.5 11.5L13 13M10 17h4"/>',
};
const STAR = '<path d="M12 2.8l2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.3l-5.8 3.3 1.3-6.5L2.7 9.6l6.5-.8Z"/>';
const starRow = n => `<span class="tp-stars" aria-label="${n} sao">${[0, 1, 2].map(i => svg(STAR, i < n ? 'on' : '')).join('')}</span>`;
const AN = '<svg class="tp-an" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 5v10l-8 5-8-5V7Z"/><path d="M12 7l4 5-4 5-4-5Z"/></svg>'; // Tháp Ấn
/** một khu của tháp: mái cong và mười ô cửa, ô nào sáng là tầng đó đã qua */
function tierArt(col, done, w) {
  const x0 = 100 - w * 78, bw = w * 156, cell = bw / 5; let win = '';
  for (let i = 0; i < 10; i++) win += `<rect class="${i < done ? 'on' : ''}" x="${(x0 + cell * (i % 5) + cell * 0.28).toFixed(1)}" y="${i < 5 ? 42 : 27}" width="${(cell * 0.44).toFixed(1)}" height="9" rx="2"/>`;
  const a = 100 - w * 98, b = 100 + w * 98;
  return `<svg class="tp-tier" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><rect class="tp-wall" x="${x0}" y="17" width="${bw}" height="43"/><g class="tp-win">${win}</g>
    <path d="M${a} 11Q${x0 + 6} 17 ${100 - w * 52} 0H${100 + w * 52}Q${x0 + bw - 6} 17 ${b} 11Q${x0 + bw} 24 ${x0 + bw - 4} 22H${x0 + 4}Q${x0} 24 ${a} 11Z" fill="${col}"/><path d="M${x0 + 4} 22H${x0 + bw - 4}" stroke="#0007" stroke-width="2"/></svg>`;
}
const spireArt = lit => `<svg class="tp-tier" viewBox="0 0 200 60" aria-hidden="true"><ellipse cx="100" cy="30" rx="60" ry="13" fill="none" stroke="${lit ? '#c9a2ff' : '#6a6590'}" stroke-width="2" stroke-dasharray="26 7"/><path d="M100 1l5 17-2 20h16q-4 14-9 22H90q-5-8-9-22h16l-2-20Z" fill="${lit ? '#b48aff' : '#5a5680'}"/><circle cx="100" cy="30" r="5" fill="${lit ? '#fff3c8' : '#8a86a8'}"/></svg>`;
const doorArt = (risk, i) => `<svg class="tp-gate" viewBox="0 0 64 72" aria-hidden="true"><defs><radialGradient id="tpg${i}" cy=".7"><stop stop-color="${risk ? '#ffd0a0' : '#eafff6'}"/><stop offset=".45" stop-color="${risk ? '#e2513f' : '#4fc9ac'}"/><stop offset="1" stop-color="${risk ? '#3a0f14' : '#0e3a38'}"/></radialGradient></defs>
  <path d="M4 70V30Q4 6 32 3 60 6 60 30V70Z" fill="${risk ? '#4a2430' : '#2c4a56'}"/><path d="M13 70V32Q13 15 32 12 51 15 51 32V70Z" fill="url(#tpg${i})"/>
  ${risk ? '<path d="M7 26l6 5-4 8 6 6M57 22l-5 7 4 7-6 8" fill="none" stroke="#ff9a7a" stroke-width="1.8"/><path d="M24 34l5 5M40 34l-5 5M25 48q7-6 14 0" fill="none" stroke="#2a0a10" stroke-width="3" stroke-linecap="round"/>' : '<path d="M32 24v36M22 42h20" fill="none" stroke="#ffffff66" stroke-width="2"/><circle cx="32" cy="42" r="8" fill="none" stroke="#ffffffaa" stroke-width="2"/>'}<path d="M2 71h60" stroke="${risk ? '#8a4a4a' : '#6a9aa0'}" stroke-width="3"/></svg>`;

// ---------- mảnh dùng chung ----------
const affText = F => F.res ? `Kháng <b style="color:${ELEM[F.res].css}">${ELEM[F.res].n}</b> · sợ <b style="color:${ELEM[F.weak].css}">${ELEM[F.weak].n}</b>` : '';
const mutList = ids => ids.map(m => `<div class="tp-mut" style="--c:${MUT[m].c}"><b>${MUT[m].n}</b><span>${MUT[m].d}</span></div>`).join('');
const foeName = F => F.boss ? MOBS[F.boss].n : KIND_NAMES[F.kind];
const starTerms = F => ['Thông tầng', `Xong trong ${F.par} giây`, `Máu luôn từ ${pc(THAP.hpStar)}, không dùng đan`];
const starLines = (F, b) => `<div class="tp-terms">${starTerms(F).map((t, i) => `<span class="${b >> i & 1 ? 'on' : ''}">${svg(STAR, b >> i & 1 ? 'on' : '')}${t}</span>`).join('')}</div>`;
const lootText = l => l.it ? `${l.salv ? 'Phân giải ' : ''}${esc(itemName(l.it))}${l.stash ? ' (vào Kho tạm)' : ''}` : esc(l.txt);
const lootChips = L => `<div class="tp-loot">${L.map(l => `<span style="color:${l.it ? GRADES[l.it.g].c : l.c}">${lootText(l)}</span>`).join('')}</div>`;
function blessChips(list) {
  const n = new Map(); for (const b of list) n.set(b, (n.get(b) || 0) + 1);
  return n.size ? `<div class="tp-loot">${[...n].map(([b, k]) => `<span title="${esc(b.d)}" style="color:#ffe08a">${b.n}${k > 1 ? ` ×${k}` : ''}</span>`).join('')}</div>` : '<p class="muted">Chưa có phúc duyên nào. Qua một tầng sẽ được chọn.</p>';
}
const inThap = () => G.mode === 'tower' && G.tower?.F.thap ? G.tower : null;
/** mở bảng rồi gắn nút data-c vào hàm cùng tên */
function ask(html, acts) {
  X.modal(html, false);
  $('mb').onclick = e => { const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; const [k, v] = b.dataset.c.split(':'); if (acts[k]?.(v) === true) return; };
}
const shut = () => { $('mb').onclick = null; X.closeModal(); };

// ======================================================================
/** x: { G, modal, closeModal, openPanel, closePanel, toast, fmt, render } */
export function initThapUi(x) {
  X = x; G = x.G; css();
  on('thapCua', d => later(d.T, () => d.T.choose && doors(d)));
  on('thapEnd', d => later(d.T, () => result(d)));
  on('towerStart', () => { closeMap(); hudOn(); });
  on('zone', () => closeMap()); on('duelStart', () => closeMap());
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-tp-open]'); if (b) openMap(b.dataset.tpOpen); });
  addEventListener('keydown', keys, true);
}
// chờ chữ "thông quan" hiện xong rồi mới mở bảng
let wait = 0;
function later(T, f) { clearTimeout(wait); wait = setTimeout(() => { if (G.tower === T) { X.closePanel(); if (G.input) G.input.atk = false; f(); } }, 800); }
function keys(e) {
  if (e.target.closest?.('input,textarea,select')) return;
  if (map && e.key === 'Escape' && !$('modal').classList.contains('open')) { e.stopPropagation(); mapBack(); return; }
  if ('123'.includes(e.key) && $('modal').classList.contains('open')) { const b = $('mb').querySelector(`[data-c="door:${e.key - 1}"]`); if (b) { e.stopPropagation(); b.click(); } }
}

/** HTML đặt trong trang Bản đồ; nút có data-tw="tầng" thì ui.js tự vào tháp */
export function thapCard() {
  const f = starts().at(-1), F = floorOf(f), b = bestFloor(), n = thapReady();
  return `<div class="card tower tp-card" style="margin-bottom:10px"><div class="tp-mini" aria-hidden="true">${spireArt(b >= topFloor())}${[2, 1, 0].map(i => tierArt(['#8a6ad0', '#6f58b8', '#57489c'][2 - i], Math.max(0, Math.min(10, Math.round(b / topFloor() * 30) - i * 10)), 1 - i * 0.16)).join('')}</div>
    <div class="grow"><div class="tp-sum"><span>Cao nhất <b>${b ? `tầng ${b}` : 'chưa có'}</b></span><span>${svg(STAR, 'on')}<b>${allStars()}</b>/${topFloor() * 3}</span><span>${AN}<b>${X.fmt(thapState().an)}</b> Tháp Ấn</span></div>
    <div class="muted">Mỗi chuyến leo giữ nguyên máu và phúc duyên. Cứ ${THAP.save} tầng có một trụ dịch chuyển.</div>
    <div class="tp-btns"><button class="btn gold" data-tw="${f}">Leo từ tầng ${f}</button><button class="btn" data-tp-open="${n ? 'qua' : 'thap'}">Bản đồ tháp${n ? `<i class="tp-dot">${n}</i>` : ''}</button></div>
    <div class="muted">Tầng ${F.f}: ${foeName(F)} · cấp ${F.lv}</div></div></div>`;
}

// ---------- HUD ----------
/** dòng chữ khung trên cùng: { t, v, m } */
export function thapHud(T) {
  if (T.choose) return { t: 'Đã thông tầng', v: 1, m: 1 };
  if (T.start > 0) return { t: `${KIND_NAMES[T.F.kind]} · chuẩn bị`, v: 0, m: 1 };
  const h = T.obj?.hud?.(G, T); if (h) return h;
  return { t: `Đợt ${T.wave}/${T.F.waves} · còn ${mobsLeft()} yêu thú`, v: T.wave, m: T.F.waves };
}
// dải dưới khung trên cùng: giờ còn lại, hai sao đang giữ, dị biến. Chạm vào để xem chuyến leo
let strip, hudT = 0, hudKey = '';
function hudOn() {
  const T = inThap(); clearInterval(hudT); hudKey = ''; if (!T) { if (strip) strip.hidden = true; return; }
  if (!strip) { strip = document.createElement('button'); strip.id = 'tp-hud'; strip.className = 'tp-hud'; strip.onclick = () => { const t = inThap(); if (t && !t.over) runInfo(t); }; $('topZone').appendChild(strip); }
  hudT = setInterval(hudTick, 200); hudTick();
}
function hudTick() {
  const T = inThap(); if (!T) { clearInterval(hudT); strip.hidden = true; return; }
  strip.hidden = !!T.over; if (T.over) return;
  const F = T.F, left = F.par - T.dur, s2 = left >= 0, s3 = T.low >= THAP.hpStar && !T.used, k = [clock(T.t), s2 && Math.ceil(left), s3, F.f].join(); if (k === hudKey) return; hudKey = k;
  strip.classList.toggle('low', T.t <= 15);
  strip.innerHTML = `<span class="tp-line"><b class="tp-clock">${clock(T.t)}</b><span class="${s2 ? 'on' : 'off'}">${svg(STAR, s2 ? 'on' : '')}${s2 ? Math.ceil(left) + 's' : 'trễ'}</span><span class="${s3 ? 'on' : 'off'}">${svg(STAR, s3 ? 'on' : '')}máu</span></span>${F.muts.length ? `<span class="tp-line tp-tags">${F.muts.map(m => `<i style="color:${MUT[m].c}">${MUT[m].n}</i>`).join('')}</span>` : ''}`;
  strip.setAttribute('aria-label', `Còn ${Math.ceil(T.t)} giây. Xem chuyến leo`);
}
function runInfo(T) {
  const F = T.F, was = G.paused; G.paused = true; if (G.input) G.input.atk = false; const off = f => () => { shut(); G.paused = was; f?.(); };
  ask(`<h2>Tầng ${F.f} · ${KIND_NAMES[F.kind]}</h2><p class="muted">${[`Cấp ${F.lv}`, affText(F), `còn ${clock(T.t)}`].filter(Boolean).join(' · ')}</p>${mutList(F.muts)}
    <h3>Ba sao của tầng</h3>${starLines(F, (T.dur <= F.par ? 2 : 0) | (T.low >= THAP.hpStar && !T.used ? 4 : 0))}
    <h3>Phúc duyên của chuyến</h3>${blessChips(T.run.bless)}
    <p class="muted tp-run">Chuyến này đã qua ${T.run.floors} tầng, nhận ${T.run.an} Tháp Ấn. Rời tháp thì tầng đang đánh không được tính, phần đã nhận vẫn giữ.</p>
    <div class="acts"><button class="btn ghost" data-c="out">Rời tháp</button><button class="btn gold" data-c="go">Đánh tiếp</button></div>`, { go: off(), out: off(() => G.leaveTower()) });
}

// ---------- chọn cửa ----------
function doors({ T, doors: D, res }) {
  const F = floorOf(T.f + 1), p = G.player, hp = p ? p.hp / p.mhp : 1, full = !F.over && starsOf(F.f) === 3, pillar = res.first && starts().includes(F.f);
  const card = (d, i) => `<button class="tp-door ${d.mut ? 'risk' : ''}" data-c="door:${i}">${doorArt(!!d.mut, i)}<span class="tp-dt"><em>${d.mut ? 'Cửa hiểm' : 'Cửa lành'}</em><b>${d.bless.n}</b><span>${d.bless.d}</span>
    ${d.mut ? `<span class="tp-bad"><b>${MUT[d.mut].n}:</b> ${MUT[d.mut].d}</span><span class="tp-good">${full ? 'Tầng này đã đủ ba sao, không còn Tháp Ấn để nhân' : `${AN}Tháp Ấn tầng sau ×${THAP.risk}`}</span>` : ''}</span></button>`;
  ask(`<div class="tp-win-h"><h2>Thông tầng ${T.f}</h2>${starRow([1, 2, 4].filter(b => res.stars & b).length)}</div>
    ${starLines(T.F, res.stars)}${lootChips(res.loot)}
    <div class="tp-next"><span class="tp-k">${svg(KIND_ICON[F.kind])}</span><div><b>Tầng ${F.f}: ${KIND_NAMES[F.kind]}${F.boss ? ` · ${MOBS[F.boss].n}` : ''}</b><small>${[`Cấp ${F.lv}`, affText(F), F.muts.length ? `Dị biến ${F.muts.map(m => `<b style="color:${MUT[m].c}">${MUT[m].n}</b>`).join(', ')}` : ''].filter(Boolean).join(' · ')}</small><small>Máu ${pc(hp)}, qua cửa còn ${pc(hp + THAP.heal)}${pillar ? `. <b class="tp-ok">Đã mở trụ dịch chuyển tầng ${F.f}</b>` : ''}</small></div></div>
    <div class="tp-doors">${D.map(card).join('')}</div>
    <div class="acts tp-foot"><div class="tp-auto" hidden><span></span><button class="btn ghost" data-c="hold">Để ta tự chọn</button></div><button class="btn ghost" data-c="out">Rời tháp</button></div>`, {
    door: i => { shut(); G.takeDoor(+i); },
    hold: () => { T.choose.t = Infinity; tick(); },
    out: () => { shut(); X.toast(`Chuyến leo qua ${T.run.floors} tầng, nhận ${T.run.an} Tháp Ấn`); G.leaveTower(); },
  });
  const box = $('mb').querySelector('.tp-auto'), first = $('mb').querySelector('.tp-door');
  const tick = () => { // G.auto tự chọn cửa đầu khi T.choose.t về 0 (game.js)
    if (!box.isConnected) return clearInterval(iv); const go = G.auto && T.choose && isFinite(T.choose.t);
    box.hidden = !go; first.classList.toggle('pick', !!go); if (!go) return;
    box.firstChild.textContent = `Tự động vào cửa đầu sau ${Math.max(0, Math.ceil(T.choose.t))} giây`; first.style.setProperty('--p', pc(1 - T.choose.t / THAP.doorT));
  };
  const iv = setInterval(tick, 100); tick();
}

// ---------- dừng bước ----------
function result({ T }) {
  const F = T.F, R = T.run, dead = !G.player || G.player.dead || G.player.hp <= 0, late = !dead && T.t <= 0;
  const tip = late ? 'Chọn phúc duyên tăng công để kịp giờ.' : T.used ? 'Giữ sức ở tầng thường để dành đan cho yêu vương.' : 'Chọn Trường Sinh hoặc Kim Cương Thể sớm sẽ dễ thở hơn.';
  ask(`<h2 class="tp-lose">Dừng bước ở tầng ${T.f}</h2><p class="muted">${dead ? 'Đã gục ngã' : late ? 'Đã hết giờ' : 'Không giữ được mục tiêu'} trước ${F.boss ? MOBS[F.boss].n : 'yêu thú'} cấp ${F.lv}.</p>
    <div class="tp-stat"><div><b>${R.floors}</b>tầng đã qua</div><div><b>${R.an}</b>Tháp Ấn</div><div><b>${bestFloor()}</b>tầng cao nhất</div></div>
    ${R.bless.length ? `<h3>Phúc duyên đã chọn</h3>${blessChips(R.bless)}` : ''}
    <p class="tp-tip">${F.weak ? `Tầng này sợ hệ <b style="color:${ELEM[F.weak].css}">${ELEM[F.weak].n}</b>. ` : ''}${tip} Phần đã nhận không mất.</p>
    <div class="acts"><button class="btn ghost" data-c="out">Về ${esc(ZONES[S.zone].n)}</button><button class="btn" data-c="map">Bản đồ tháp</button><button class="btn gold" data-c="again">Leo lại từ tầng ${R.from}</button></div>`, {
    out: () => { shut(); G.leaveTower(); }, map: () => { shut(); openMap('thap', () => result({ T })); }, again: () => { shut(); G.startTower(R.from); },
  });
}

// ======================================================================
// BẢN ĐỒ THÁP: phủ kín màn hình, ba trang Tháp, Thưởng, Đổi Tháp Ấn
// ======================================================================
let map, page = 'thap', selF = 1, msg = '', goBack = null;
const TABS = [['thap', 'Tháp'], ['qua', 'Thưởng'], ['doi', 'Đổi Tháp Ấn']];
export function openMap(p = 'thap', back = null) {
  X.closePanel(); page = p; goBack = back; msg = ''; selF = Math.min(bestFloor() + 1, topFloor() + 1);
  if (!map) { map = document.createElement('div'); map.id = 'tp-map'; map.className = 'tp-map'; map.setAttribute('role', 'dialog'); map.setAttribute('aria-label', 'Bản đồ Trấn Yêu Tháp'); ($('app') || document.body).appendChild(map); map.onclick = click; }
  G.paused = !G.auto || G.mode === 'tower'; if (G.input) G.input.atk = false; // đang leo thì luôn dừng để không mất giờ
  draw(true); sfx('open'); map.querySelector('.tp-x').focus({ preventScroll: true });
}
function closeMap() { if (!map) return; map.remove(); map = null; goBack = null; G.paused = false; }
function mapBack() { const f = goBack; closeMap(); f?.(); }
function draw(first) {
  const keep = [...map.querySelectorAll('.tp-sc')].map(e => e.scrollTop), n = thapReady();
  map.innerHTML = `<header class="tp-hd"><h2>Trấn Yêu Tháp</h2><div class="tp-sum"><span>${svg(STAR, 'on')}<b>${allStars()}</b>/${topFloor() * 3}</span><span title="Tháp Ấn">${AN}<b>${X.fmt(thapState().an)}</b></span></div><button class="tp-x" data-a="x" aria-label="Đóng">×</button>
    <div class="tp-tabs" role="tablist">${TABS.map(([k, t]) => `<button role="tab" aria-selected="${k === page}" data-a="tab:${k}">${t}${k === 'qua' && n ? `<i class="tp-dot">${n}</i>` : ''}</button>`).join('')}</div></header>
    <div class="tp-bd tp-${page}">${page === 'thap' ? pTower() : page === 'qua' ? pGift() : pShop()}</div>${page === 'thap' ? '' : `<div class="tp-msg" role="status">${msg}</div>`}`;
  if (first && page === 'thap') { const l = map.querySelector('.tp-col'), s = l.querySelector('[aria-pressed=true]'); l.scrollTop = s.offsetTop - l.clientHeight / 2 + s.offsetHeight / 2; }
  else map.querySelectorAll('.tp-sc').forEach((e, i) => { e.scrollTop = keep[i] || 0; });
}
const reach = f => f <= bestFloor() + 1;
function pTower() {
  const top = topFloor(), b = bestFloor(), zi = selF > top ? ZONES.length : Math.floor((selF - 1) / THAP.per), T = inThap();
  const tiers = [`<button class="tp-row ${b >= top ? '' : 'lock'}" data-a="zone:${ZONES.length}" aria-pressed="${zi === ZONES.length}"><span><b>Vô Tận</b><small>Tầng ${top + 1} trở lên</small></span>${spireArt(b >= top)}<span class="r">${b >= top ? `<b>+${thapState().wb}</b><small>tuần này</small>` : '<small>Chưa mở</small>'}</span></button>`];
  for (let i = ZONES.length - 1; i >= 0; i--) {
    const f0 = i * THAP.per + 1, open = reach(f0); let st = 0; for (let k = 0; k < THAP.per; k++) st += starsOf(f0 + k);
    tiers.push(`<button class="tp-row ${open ? '' : 'lock'}" data-a="zone:${i}" aria-pressed="${zi === i}"><span><b>${esc(ZONES[i].n)}</b><small>Tầng ${f0} đến ${f0 + THAP.per - 1}</small></span>${tierArt(open ? hex(ZONES[i].pal.leaf) : '#4a4868', Math.max(0, Math.min(10, b - f0 + 1)), 1 - i / ZONES.length * 0.45)}<span class="r">${open ? `<b>${svg(STAR, st ? 'on' : '')}${st}/${THAP.per * 3}</b>${b >= f0 - 1 && b < f0 + THAP.per - 1 ? '<small class="tp-ok">Đang leo</small>' : ''}` : '<small>Chưa mở</small>'}</span></button>`);
  }
  const s = starts().filter(f => f <= selF).at(-1);
  return `<div class="tp-col tp-sc">${tiers.join('')}</div><div class="tp-det"><div class="tp-in tp-sc">${zi === ZONES.length ? endless() : floors(zi)}</div>
    ${T && !T.over ? `<p class="tp-warn">Bạn đang ở tầng ${T.f}. Vào lại sẽ kết thúc chuyến này.</p>` : zi < ZONES.length && s !== selF ? `<p class="tp-near">Trụ dịch chuyển gần nhất ở tầng ${s}</p>` : ''}<button class="btn gold tp-go" data-a="go:${s}">Leo từ tầng ${s}</button></div>`;
}
function floors(zi) {
  const f0 = zi * THAP.per + 1, F = floorOf(selF), st = thapState().st, b = bestFloor();
  const cell = f => { const q = floorOf(f), on = reach(f); return `<button class="tp-f ${f <= b ? 'done' : on ? 'now' : 'lock'} ${q.boss ? 'boss' : ''}" data-a="floor:${f}" aria-pressed="${f === selF}" aria-label="Tầng ${f}, ${KIND_NAMES[q.kind]}, ${starsOf(f)} sao${on ? '' : ', chưa mở'}"><b>${f}</b>${svg(KIND_ICON[q.kind])}${starRow(starsOf(f))}</button>`; };
  return `<div class="tp-fs">${Array.from({ length: THAP.per }, (_, i) => cell(f0 + i)).join('')}</div>
    <div class="tp-info"><h3>Tầng ${F.f} · ${KIND_NAMES[F.kind]}</h3><p>${[F.boss ? `<b>${MOBS[F.boss].n}</b>` : '', `Cấp ${F.lv}`, affText(F), `${F.time} giây`].filter(Boolean).join(' · ')}</p>${mutList(F.muts)}${starLines(F, st[F.f] || 0)}</div>`;
}
function endless() {
  const top = topFloor(), t = thapState(), open = bestFloor() >= top;
  return `<div class="tp-info"><h3>Vô Tận</h3><p>${open ? 'Mỗi tầng một mạnh hơn, dị biến chồng dần. Tầng và dị biến đổi mới vào thứ Hai.' : `Thông tầng ${top} để mở. Càng lên cao yêu thú càng mạnh, dị biến đổi mỗi tuần.`}</p>
    <div class="tp-stat"><div><b>+${t.wb}</b>cao nhất tuần này</div><div><b>+${Math.max(0, bestFloor() - top)}</b>kỷ lục</div></div></div>
    <div class="tp-list">${[1, 2, 3, 4].map(i => floorOf(top + i)).map(F => `<div><span class="tp-k">${svg(KIND_ICON[F.kind])}</span><span><b>Tầng ${F.f} · ${KIND_NAMES[F.kind]}</b><small>${affText(F)}${F.muts.length ? ` · ${F.muts.map(m => `<b style="color:${MUT[m].c}">${MUT[m].n}</b>`).join(', ')}` : ''}</small></span></div>`).join('')}</div>`;
}
function pGift() {
  const t = thapState(), b = bestFloor(), r = tribute(), got = t.day === dayKey(), st = allStars(), ready = MILE.filter((m, i) => i >= t.mc && st >= m.n).length, wk = Math.floor(t.wb / 5), top = topFloor();
  return `<div class="tp-sc tp-page"><section class="tp-box"><h3>Cống phẩm mỗi ngày</h3><p>Tính theo tầng cao nhất từng qua. Không cần leo lại.</p>
    ${b ? `<div class="tp-loot"><span>${X.fmt(r.silver)} Bạc</span><span>${r.iron} Tinh thiết</span><span style="color:#e6c3ff">${r.an} Tháp Ấn</span><span style="color:#a8f0d8">${r.hon} Thú Hồn</span><span style="color:#ffb3e6">${r.da} Hóa Hình Thạch</span></div>` : ''}
    <button class="btn ${got || !b ? '' : 'gold'}" data-a="day" ${got || !b ? 'disabled' : ''}>${!b ? 'Qua tầng 1 để mở' : got ? 'Đã nhận hôm nay' : 'Nhận cống phẩm'}</button></section>
    <section class="tp-box"><h3>Vô Tận tuần này</h3><p>${b >= top ? `Mỗi 5 tầng vượt đỉnh được ${WEEK.an} Tháp Ấn và ${WEEK.iron} Tinh thiết. Mốc kế ở +${(wk + 1) * 5}.` : `Mở khi thông tầng ${top}.`}</p>
    ${b < top ? '' : `<div class="tp-bar"><i style="width:${pc((t.wb - wk * 5) / 5)}"></i><span>+${t.wb}/+${(wk + 1) * 5}</span></div>`}
    <button class="btn ${wk > t.wc ? 'gold' : ''}" data-a="week" ${wk > t.wc ? '' : 'disabled'}>${wk > t.wc ? `Nhận ${wk - t.wc} mốc` : 'Chưa có mốc mới'}</button></section>
    <section class="tp-box tp-wide"><div class="tp-win-h"><h3>Mốc sao</h3><button class="btn ${ready ? 'gold' : ''}" data-a="mile" ${ready ? '' : 'disabled'}>${ready ? `Nhận ${ready} mốc` : t.mc >= MILE.length ? 'Đã nhận hết' : `Còn ${MILE[t.mc].n - st} sao nữa`}</button></div>
    <div class="tp-miles">${MILE.map((m, i) => `<div class="${i < t.mc ? 'got' : st >= m.n ? 'ok' : ''}"><b>${svg(STAR, st >= m.n ? 'on' : '')}${m.n}</b><small>${m.stones} Linh thạch</small><small>${m.pages} tàn trang</small><em>${i < t.mc ? 'Đã nhận' : st >= m.n ? 'Chờ nhận' : ''}</em></div>`).join('')}</div></section></div>`;
}
function pShop() {
  const an = thapState().an;
  return `<div class="tp-sc tp-page"><p class="tp-note tp-wide">Tháp Ấn đến từ sao mới, cống phẩm ngày và Vô Tận. Lượt đổi làm mới vào thứ Hai.</p>${SHOP.map(x => {
    const left = shopLeft(x), lock = x.need && !x.need(), poor = an < x.an, no = lock || poor || left <= 0;
    return `<section class="tp-box tp-item"><div><h3>${esc(x.n)}</h3><p>${lock ? (x.k === 'an' ? `Mở khi đạt cấp ${DAN.lv}` : 'Chưa đủ điều kiện') : left > 0 ? `Còn ${left}/${x.max} lượt tuần này` : 'Hết lượt tuần này'}</p></div>
      <button class="btn ${no ? '' : 'gold'}" data-a="buy:${x.k}" ${no ? 'disabled' : ''} aria-label="Đổi ${esc(x.n)}, giá ${x.an} Tháp Ấn">${AN}${x.an}${!lock && left > 0 && poor ? `<small>thiếu ${x.an - an}</small>` : '<small>Đổi</small>'}</button></section>`;
  }).join('')}</div>`;
}
function click(e) {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, v] = b.dataset.a.split(':'), top = topFloor();
  const got = t => { msg = t; sfx('level'); };
  if (a === 'x') return mapBack();
  if (a === 'go') { closeMap(); return G.startTower(+v); }
  if (a === 'tab') { page = v; msg = ''; return draw(v === 'thap'); }
  if (a === 'floor') selF = +v;
  if (a === 'zone') { const f0 = v * THAP.per + 1; selF = +v === ZONES.length ? top + 1 : Math.max(f0, Math.min(f0 + THAP.per - 1, bestFloor() + 1)); }
  if (a === 'day') { const r = claimTribute(); if (r) got(`Nhận ${X.fmt(r.silver)} Bạc, ${r.iron} Tinh thiết, ${r.an} Tháp Ấn, ${r.hon} Thú Hồn, ${r.da} Hóa Hình Thạch`); }
  if (a === 'week') { const r = claimWeek(); if (r) got(`Nhận ${r.an} Tháp Ấn, ${r.iron} Tinh thiết`); }
  if (a === 'mile') { let m, ls = 0, pg = 0; while (m = claimMile()) { ls += m.stones; pg += m.pages; } if (ls) got(`Nhận ${X.fmt(ls)} Linh thạch, ${pg} tàn trang`); }
  if (a === 'buy') { const r = shopBuy(v); if (r) got(`Đã đổi: ${lootText(r)}`); }
  draw(); map.querySelector(`[data-a="${b.dataset.a}"]`)?.focus({ preventScroll: true });
}

// ---------- CSS ----------
function css() {
  if ($('tp-css')) return; const s = document.createElement('style'); s.id = 'tp-css'; document.head.appendChild(s);
  s.textContent = `
.tp-i{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
.tp-stars{display:inline-flex;gap:1px}.tp-stars .tp-i,.tp-terms .tp-i,.tp-sum .tp-i,.tp-hud .tp-i,.tp-row .tp-i,.tp-miles .tp-i{color:#7d86a0}.tp-stars .on,.tp-terms .tp-i.on,.tp-sum .tp-i.on,.tp-hud .tp-i.on,.tp-row .tp-i.on,.tp-miles .tp-i.on{color:#ffd76a;fill:#ffd76a}
.tp-an{width:17px;height:17px;flex:none;fill:#5b3a96;stroke:#e6c3ff;stroke-width:1.6;stroke-linejoin:round}
.tp-sum{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px}.tp-sum span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.tp-dot{display:inline-block;min-width:18px;height:18px;margin-left:6px;padding:0 5px;border-radius:9px;background:var(--red);color:#fff;font:700 11px/18px 'Be Vietnam Pro',sans-serif;text-align:center}
.tp-ok{color:#8ff0c0!important}
.tp-card{display:flex;gap:12px;align-items:center}.tp-card .muted{margin-top:4px}.tp-mini{flex:none;width:76px}.tp-mini .tp-tier{display:block;width:100%;height:30px}.tp-mini .tp-tier+.tp-tier{margin-top:-1px}
.tp-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.tp-btns .btn{flex:1 1 auto;white-space:nowrap}
.tp-wall{fill:#2b2850}.tp-win rect{fill:#15132c}.tp-win .on{fill:#ffd98a}
.tp-hud{display:block;margin:5px auto 0;min-height:44px;padding:4px 10px;border:1px solid rgba(180,138,255,.45);border-radius:8px;background:rgba(20,14,44,.74);font-size:12px;font-weight:600;line-height:1.35;max-width:100%}
.tp-line{display:flex;flex-wrap:wrap;gap:0 9px;align-items:center;justify-content:center}.tp-line span{display:inline-flex;align-items:center;gap:3px}.tp-line .off{color:#9aa2b8}.tp-line .tp-i{width:13px;height:13px}
.tp-clock{font-size:16px;font-variant-numeric:tabular-nums;color:#f1e6ff}.tp-hud.low .tp-clock{color:#ff8a7a}.tp-tags i{font-style:normal;white-space:nowrap}
.mb:has(.tp-doors){width:min(880px,100%)}.mb:has(.tp-doors,.tp-stat,.tp-run) h3{margin:12px 0 4px}.mb:has(.tp-doors,.tp-stat,.tp-run) p{margin:4px 0}.mb:has(.tp-doors) h2,.mb:has(.tp-stat) h2{margin-bottom:4px}
.tp-win-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.tp-win-h h2{margin:0!important;color:#f1e6ff}.tp-win-h h3{flex:1}.tp-win-h .tp-stars .tp-i{width:26px;height:26px}
.tp-terms{display:flex;flex-wrap:wrap;gap:2px 14px;margin:6px 0;font-size:13px;color:#a3adbd}.tp-terms span{display:inline-flex;align-items:center;gap:5px}.tp-terms span.on{color:var(--ink)}
.tp-loot{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.tp-loot span{padding:3px 9px;border-radius:6px;background:rgba(0,0,0,.34);font-size:13px;font-weight:600}
.tp-next{display:flex;gap:10px;align-items:center;margin:10px 0;padding-top:10px;border-top:1px solid var(--line)}.tp-next b{font-size:15px}.tp-next small{display:block;font-size:13px;color:#c0cbd6}.tp-next small b{font-size:inherit}
.tp-k{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:8px;background:#3a2a68;color:#ecdcff}.tp-k .tp-i{width:23px;height:23px}
.tp-doors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.tp-door{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;min-height:44px;border:1px solid rgba(95,210,180,.5);border-radius:10px;background:linear-gradient(#173c42,#0c1f2a);text-align:center}
.tp-door.risk{border-color:#e27a62;background:linear-gradient(#4a1f2a,#1e0f1a)}.tp-door:hover,.tp-door:focus-visible{border-color:#ffe08a;outline:0;box-shadow:0 0 0 2px #ffe08a88}
.tp-door.pick:after{content:"";position:absolute;left:0;bottom:0;height:4px;width:var(--p,0%);background:#ffe08a}
.tp-gate{width:62px;height:70px;flex:none}.tp-dt{display:flex;flex-direction:column;gap:3px;font-size:13.5px;line-height:1.35}.tp-dt em{font-style:normal;font-size:12px;font-weight:600;color:#8fe6cc}.risk .tp-dt em{color:#ffb09a}.tp-dt>b{font:700 18px/1.2 'Noto Serif',serif;color:#ffe9b0}
.tp-bad{color:#ffb7a6}.tp-good{color:#e6c3ff;font-weight:600}.tp-good .tp-an{vertical-align:-3px;margin-right:4px}
.mb .tp-foot{align-items:center}.tp-auto{flex:1;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;color:#ffe08a}
.tp-lose{color:#ff9a8a}.tp-stat{display:flex;gap:8px;margin:12px 0}.tp-stat div{flex:1;padding:8px;border-radius:8px;background:rgba(0,0,0,.3);text-align:center;font-size:12.5px;color:#c0cbd6}.tp-stat b{display:block;font:700 23px/1.2 'Noto Serif',serif;color:#ffe9b0}
.tp-tip{margin:12px 0 0;font-size:14px}.tp-mut{display:flex;flex-wrap:wrap;gap:0 8px;margin:5px 0;font-size:13px}.tp-mut b{color:var(--c)}
.tp-map{position:absolute;inset:0;z-index:45;display:flex;flex-direction:column;background:radial-gradient(ellipse at 28% 20%,#322a66,#15132f 58%,#0b0a1c);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);animation:tp-in .22s both}@keyframes tp-in{from{opacity:0}}
.tp-map button{-webkit-tap-highlight-color:transparent}.tp-map button:focus-visible{outline:2px solid #ffe08a;outline-offset:-2px}.tp-map p{margin:0}.tp-map h3{margin:0;font-size:16px}.tp-map .btn{min-height:44px}
.tp-hd{display:flex;align-items:center;gap:0 14px;padding:6px 8px 0 16px;border-bottom:1px solid rgba(180,150,255,.25);flex-wrap:wrap}.tp-hd h2{margin:0;font-size:19px;color:#f1e6ff;white-space:nowrap}.tp-hd .tp-sum{flex:1;flex-wrap:nowrap}
.tp-x{width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;order:1}.tp-tabs{order:2;display:flex;flex:1 0 100%}.tp-tabs button{flex:1;min-height:44px;padding:0 10px;border:0;border-bottom:3px solid transparent;background:none;font-weight:600;font-size:14px;color:#b9b6d6;white-space:nowrap}.tp-tabs [aria-selected=true]{color:#fff;border-color:#c9a2ff}
.tp-bd{flex:1;min-height:0;width:100%;max-width:1120px;margin:0 auto}.tp-sc{overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#5a4e90 transparent}
.tp-thap{display:flex;flex-direction:column}.tp-col{position:relative;display:flex;flex-direction:column;flex:0 1 auto;min-height:150px;padding:8px 10px}
.tp-row{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(76px,.8fr) minmax(0,.9fr);align-items:stretch;flex:0 0 44px;gap:8px;padding:0 6px;border:0;border-radius:8px;background:none;text-align:right;font-size:13px;line-height:1.2}.tp-row>span{align-self:center}.tp-row .r{text-align:left}.tp-row span>b{white-space:nowrap}.tp-row small{display:block;font-size:12px;color:#b9b6d6}.tp-row b .tp-i{width:14px;height:14px;vertical-align:-2px;margin-right:3px}
.tp-row .tp-tier{width:100%;height:100%;display:block}.tp-row.lock b{color:#a9a6c4}.tp-row[aria-pressed=true]{background:linear-gradient(90deg,rgba(180,138,255,.36),rgba(180,138,255,.08) 50%,rgba(180,138,255,.36))}
.tp-det{flex:1 0 auto;display:flex;flex-direction:column;gap:8px;min-height:0;padding:10px 14px 12px;background:rgba(8,7,22,.55);border-top:1px solid rgba(180,150,255,.25)}.tp-in{flex:1;min-height:0}
.tp-fs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:2px}
.tp-f{position:relative;display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center;gap:1px 6px;min-height:48px;padding:3px 2px;border:1px solid #4a4478;border-radius:8px;background:#211d42;font-size:15px}.tp-f>.tp-i{width:18px;height:18px;color:#cdbcff}.tp-f .tp-stars{grid-column:1/-1;justify-content:center}.tp-f .tp-stars .tp-i{width:12px;height:12px}
.tp-f.done{background:#34296a;border-color:#7a62c0}.tp-f.now{border-color:#ffe08a;background:#4a3a5c}.tp-f.boss>.tp-i{color:#ff9a86}.tp-f.lock{background:#17152f}.tp-f.lock>b,.tp-f.lock>.tp-i{color:#8a87a8}.tp-f[aria-pressed=true]{box-shadow:0 0 0 2px #ffe08a}
.tp-info{padding-top:10px;font-size:14px}.tp-info h3{color:#f1e6ff}.tp-info p{color:#d0d4e4}.tp-info .tp-terms{flex-direction:column;margin-bottom:0}.tp-go{width:100%;font-size:16px}.tp-map .tp-warn,.tp-map .tp-near{font-size:13px;color:#ffcf9a;text-align:center}.tp-map .tp-near{color:#c4c6da}
.tp-list{display:grid;gap:6px}.tp-list>div{display:flex;gap:10px;align-items:center}.tp-list small{display:block;font-size:13px;color:#c4c6da}
.tp-page{height:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));align-content:start;gap:10px;padding:12px 14px}.tp-wide{grid-column:1/-1}
.tp-box{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:10px;background:rgba(58,46,112,.5);font-size:14px}.tp-box p,.tp-note{color:#c9cbe0;font-size:13.5px}.tp-box .tp-loot{margin:0}.tp-box>.btn{margin-top:auto}
.tp-map .btn:disabled{opacity:1;background:#2a2748;border-color:#4a4674;color:#a9a7c6}.tp-map .btn:disabled .tp-an{opacity:.6}
.tp-item{flex-direction:row;align-items:center}.tp-item>div{flex:1}.tp-item>.btn{flex:none;margin:0;min-width:92px;display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center;gap:0 5px;padding:5px 10px;font-size:16px}.tp-item small{grid-column:1/-1;font-size:12px;font-weight:600}
.tp-bar{position:relative;height:18px;border-radius:9px;overflow:hidden;background:#100e26}.tp-bar i{display:block;height:100%;background:#8a62d8}.tp-bar span{position:absolute;inset:0;text-align:center;font:600 12px/18px 'Be Vietnam Pro',sans-serif}
.tp-miles{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}.tp-miles div{padding:8px 4px;border-radius:8px;background:#1c1938;text-align:center;line-height:1.3}.tp-miles b{font-size:16px}.tp-miles b .tp-i{vertical-align:-2px;margin-right:3px}.tp-miles small{display:block;font-size:12px;color:#c4c6da}.tp-miles em{display:block;min-height:16px;font:600 12px/16px 'Be Vietnam Pro',sans-serif;color:#ffe08a}.tp-miles .ok{background:#56407e}.tp-miles .got em{color:#8ff0c0}
.tp-msg{flex:none;min-height:36px;padding:7px 14px;text-align:center;font-weight:600;font-size:14px;color:#ffe08a}
@media (max-width:640px){.tp-doors{grid-template-columns:1fr;gap:8px}.tp-door{flex-direction:row;text-align:left;gap:12px;padding:8px 12px}.tp-gate{width:46px;height:54px}.tp-dt{gap:1px}.tp-dt>b{font-size:17px}.mb:has(.tp-doors),.mb:has(.tp-stat){padding:14px}.mb:has(.tp-doors) .sysb{display:none}.mb:has(.tp-doors) .tp-next{margin:6px 0;padding-top:6px}.mb:has(.tp-run){padding:14px}.mb:has(.tp-doors,.tp-stat,.tp-run) .acts{position:sticky;bottom:-14px;margin:8px -14px -14px;padding:8px 14px;background:#08141e;z-index:2}.tp-hud{margin-left:0;padding:4px 8px}.tp-line{justify-content:flex-start;gap:0 7px}.mb:has(.tp-stat) .acts .btn{flex:1 1 40%}}
@media (min-width:641px){.tp-hd{flex-wrap:nowrap}.tp-x{order:3}.tp-tabs{flex:0 0 auto}.tp-tabs button{flex:none}.tp-thap{flex-direction:row}.tp-col{flex:1 1 46%;padding:10px 14px}.tp-row{flex:1 0 44px;max-height:104px;grid-template-columns:minmax(0,1.3fr) minmax(100px,1fr) minmax(0,.8fr)}.tp-thap{max-width:none}.tp-qua .tp-page{grid-template-columns:1fr 1fr}.tp-miles{grid-template-columns:repeat(6,1fr)}.tp-col:before,.tp-col:after{content:"";flex:0 1 auto;margin:auto}.tp-det{flex:1 1 54%;border-top:0;border-left:1px solid rgba(180,150,255,.25)}}
@media (min-width:641px) and (min-height:521px){.tp-hd{padding:10px 16px 0 24px}.tp-hd h2{font-size:24px}.tp-det{padding:20px 24px}.tp-f{min-height:84px;font-size:17px}.tp-fs{gap:10px}.tp-row{font-size:15px}.tp-info{font-size:15px;padding-top:18px}.tp-info h3{font-size:20px}.tp-gate{width:92px;height:104px}.tp-door{padding:18px 14px}.tp-page{padding:20px 24px;gap:14px}}
@media (max-height:520px) and (min-width:641px){.tp-hd h2{font-size:17px}.tp-det{padding:8px 14px}.tp-info{padding-top:6px;font-size:13px}.tp-info h3{font-size:15px}.tp-info .tp-terms{gap:0;margin-top:3px}.mb:has(.tp-doors,.tp-stat,.tp-run){max-height:96vh;padding:10px 14px}.mb:has(.tp-doors,.tp-stat,.tp-run) .sysb{display:none}.mb:has(.tp-stat,.tp-run){width:min(640px,100%)}.mb:has(.tp-stat,.tp-run) h3{margin:7px 0 2px}.mb .tp-stat{margin:6px 0}.mb .tp-stat div{padding:4px}.mb:has(.tp-doors,.tp-stat,.tp-run) .acts{position:sticky;bottom:-10px;margin:8px -14px -10px;padding:8px 14px;background:#08141e;z-index:2}.tp-win-h .tp-stars .tp-i{width:20px;height:20px}.mb:has(.tp-doors) .tp-terms{margin:2px 0}.mb:has(.tp-doors) .tp-loot{margin:4px 0}.tp-loot span{padding:1px 8px}.tp-next{margin:5px 0;padding-top:5px}.tp-door{flex-direction:row;text-align:left;padding:7px 10px}.tp-gate{width:36px;height:42px}.tp-dt{font-size:12.5px;gap:1px}.tp-dt>b{font-size:16px}}
@media (prefers-reduced-motion:reduce){.tp-map{animation:none}}`;
}
