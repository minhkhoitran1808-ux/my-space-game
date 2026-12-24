// Vân Kiếm Lục — lớp "Hệ thống": cửa sổ mở dần, số chạy, gợn sáng khi chạm, bảng trạng thái và lộ trình cảnh giới bấm được
import { S, calcStats, foundation, maxedRealm, pillFor, expNeed, canBreak } from './state.js';
import { REALMS, PILLS, ZONES, MOBS, LEVEL_CAP } from './data.js';
import { sfx, vib } from './audio.js';

const calmed = () => S?.set?.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
const F = (v, d = 0) => (+v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- gợn sáng tại điểm chạm ----------
export function ripple(x, y, c = '') {
  if (calmed()) return;
  const o = document.createElement('i'); o.className = 'rip'; o.style.cssText = `left:${x}px;top:${y}px;${c ? `--sys:${c};` : ''}`;
  for (let k = 0; k < 6; k++) { const s = document.createElement('u'); s.style.setProperty('--a', k * 60 + Math.random() * 40 + 'deg'); s.style.setProperty('--d', 22 + Math.random() * 20 + 'px'); o.append(s); }
  document.getElementById('app').append(o); setTimeout(() => o.remove(), 620);
}
export function initSys() {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('#panel button,#modal button,#trb button,#lk button,#nav button,[data-tap],#panel label.btn'); if (!b || b.disabled) return;
    ripple(e.clientX, e.clientY, getComputedStyle(b).getPropertyValue('--c').trim()); vib(8);
  }, true);
}

// ---------- số chạy ----------
const seen = new Map();
// phần tử <b data-n="123" data-key="atk" data-dp="1" data-suf="%">: chạy từ giá trị lần trước tới giá trị mới
export function count(el, from, ms = 700) {
  const to = +el.dataset.n, dp = +(el.dataset.dp || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '', put = v => { el.textContent = pre + F(v, dp) + suf; };
  if (calmed() || from === to || !isFinite(from)) return put(to);
  const t0 = performance.now(); put(from);
  const f = t => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); put(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
// hoạt ảnh khi một bảng xuất hiện: từng khối trượt vào nối nhau, thanh đầy dần, số chạy
export function enter(root, fresh = true) {
  if (!root) return;
  for (const el of root.querySelectorAll('b[data-n]:not([data-from])')) {
    const k = el.dataset.key, to = +el.dataset.n, old = k ? seen.get(k) : undefined;
    if (k) seen.set(k, to);
    if (fresh) count(el, 0); else if (old !== undefined && old !== to) { count(el, old, 500); el.classList.add(to > old ? 'gain' : 'loss'); }
  }
  if (!fresh || calmed()) return;
  let i = 0;
  const go = el => { el.style.setProperty('--i', Math.min(i++, 12)); el.classList.add('sin'); el.addEventListener('animationend', () => el.classList.remove('sin'), { once: true }); };
  for (const c of root.children) { if (c.matches('.list,.eqg,.bag,.bst,.ch,.sw,.col') && c.children.length < 14) for (const d of c.children) go(d); else go(c); }
  for (const b of root.querySelectorAll('.pg>i,.split')) { b.classList.add('fill'); }
}

// ---------- bảng trạng thái ----------
const STAT = {
  atk: { n: 'Công', d: 'Mỗi nhát chém và mỗi chiêu đều nhân với Công.', go: ['Trang bị', 'bag'] },
  hp: { n: 'Sinh lực', d: 'Lượng máu tối đa. Tọa thiền là cách tăng bền nhất.', go: ['Tọa thiền', 'med'] },
  def: { n: 'Phòng', d: 'Giảm sát thương nhận vào từ mọi đòn đánh.', go: ['Trang bị', 'bag'] },
  crit: { n: 'Bạo kích', p: 1, d: 'Cơ hội gây đòn chí mạng, tối đa 80%.', go: ['Linh thú', 'beast'] },
  aspd: { n: 'Tốc đánh', p: 1, d: 'Chém nhanh hơn, tối đa 60%.', go: ['Trang bị', 'bag'] },
  skill: { n: 'ST kỹ năng', p: 1, d: 'Tăng sát thương của bốn chiêu và Tuyệt kỹ.', go: ['Tâm pháp', 'skill'] },
  cdmg: { n: 'ST bạo kích', p: 1, d: 'Đòn chí mạng mạnh bằng bấy nhiêu phần trăm đòn thường.', go: ['Linh thú', 'beast'] },
  ls: { n: 'Hút máu', p: 1, d: 'Hồi sinh lực theo sát thương gây ra.', go: ['Trang bị', 'bag'] },
  cdr: { n: 'Giảm hồi chiêu', p: 1, d: 'Chiêu thức dùng lại nhanh hơn, tối đa 40%.', go: ['Trang bị', 'bag'] },
  gold: { n: 'Bạc rơi thêm', p: 1, d: 'Yêu thú rơi nhiều Bạc hơn.', go: ['Linh thú', 'beast'] },
};
const AXES = ['atk', 'hp', 'def', 'crit', 'aspd', 'skill'];
const PARTS = [['Cấp và cảnh giới', '#6fe6dc'], ['Tọa thiền', '#7ea8ff'], ['Đan Điền', '#8fe08a'], ['Trang bị cày được', '#e6c068'], ['Linh thú và đồ gacha', '#ef7d9a']];
let selStat = 'atk';
function parts() {
  const none = { eq: {}, noGacha: true }, a = calcStats({ ...none, noMed: true, noDan: true }), b = calcStats({ ...none, noDan: true }), e = calcStats(none), c = calcStats({ noGacha: true }), d = calcStats();
  return { d, of: k => { const f = STAT[k].p ? x => x : Math.floor, A = f(a[k]), B = f(b[k]), E = f(e[k]), C = f(c[k]); return [A, B - A, E - B, C - E, f(d[k]) - C]; }, base: a };
}
const val = (k, v) => STAT[k].p ? `<b data-n="${v}" data-key="st_${k}" data-dp="1" data-suf="%"></b>` : `<b data-n="${Math.floor(v)}" data-key="st_${k}"></b>`;
export function statusCard({ face, name, realm, color, cp, share, photo }) {
  const P = parts(), pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
  const cap = { crit: 80, aspd: 60, skill: 60 }, R = k => cap[k] ? Math.min(1, P.d[k] / cap[k]) : Math.min(1, (P.d[k] / P.base[k] - 1) / 2.5), rad = AXES.map(k => 16 + 54 * Math.sqrt(R(k)));
  const poly = f => AXES.map((_, i) => pt(i, f(i)).map(v => v.toFixed(1)).join()).join(' ');
  return `<section class="stw"><div class="who"><span class="av2 ${photo ? 'ph' : ''}" style="--c:${color}"><img src="${face}" alt=""><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="47" class="r2"/></svg></span>
      <div class="grow"><div class="wn">${name}</div><div style="color:${color};font-weight:600">${realm}</div></div><div class="cp"><small>Lực chiến</small><b data-n="${Math.round(cp)}" data-key="cp"></b></div></div>
    <div class="rdr"><svg viewBox="-30 -8 260 216" role="group" aria-label="Biểu đồ sáu chỉ số">
      ${[70, 47, 24].map(r => `<polygon class="g" points="${poly(() => r)}"/>`).join('')}${AXES.map((_, i) => `<path class="g" d="M100 100L${pt(i, 70).join(' ')}"/>`).join('')}
      <polygon class="v" points="${poly(i => rad[i])}"/>
      ${AXES.map((k, i) => { const [x, y] = pt(i, rad[i]), [tx, ty] = pt(i, 86); return `<g class="ax" data-tap data-st="${k}" role="button" tabindex="0" aria-label="${STAT[k].n}"><circle cx="${tx}" cy="${ty}" r="24" fill="transparent"/><circle class="p" cx="${x}" cy="${y}" r="4"/><text x="${tx}" y="${ty + 4}" text-anchor="${Math.abs(tx - 100) < 2 ? 'middle' : tx > 100 ? 'start' : 'end'}" dx="${Math.abs(tx - 100) < 2 ? 0 : tx > 100 ? -10 : 10}">${STAT[k].n}</text></g>`; }).join('')}</svg>
    <div class="stl">${Object.keys(STAT).map(k => `<button data-st="${k}"><span>${STAT[k].n}</span>${val(k, P.d[k])}</button>`).join('')}</div></div>
    <div class="std" aria-live="polite"></div>
    <p class="muted" style="margin:8px 0 0">Sức mạnh từ cày cuốc ${100 - share}%, từ gacha ${share}%.</p></section>`;
}
export function wireStatus(root, go) {
  const box = root.querySelector('.std'); if (!box) return;
  const show = (k, tap) => {
    selStat = k; for (const e of root.querySelectorAll('[data-st]')) e.classList.toggle('on', e.dataset.st === k);
    const P = parts(), I = STAT[k], l = P.of(k), sum = Math.max(1e-6, P.d[k]), dp = I.p ? 1 : 0, suf = I.p ? '%' : '';
    // giới hạn trần có thể làm phần cuối âm nhẹ: chỉ vẽ phần dương
    box.innerHTML = `<div class="row"><b class="grow">${I.n}</b><button class="btn sm" data-go="${I.go[1]}">${I.go[0]}</button></div><p>${I.d}</p>
      <div class="stk">${l.map((v, i) => v > 0 ? `<i style="--w:${v / sum * 100}%;--c:${PARTS[i][1]}"></i>` : '').join('')}</div>
      <div class="src2">${l.map((v, i) => v > (dp ? 0.04 : 0.5) ? `<span style="--c:${PARTS[i][1]}">${PARTS[i][0]} <b>${F(v, dp)}${suf}</b></span>` : '').join('') || '<span>Chưa có nguồn nào cộng chỉ số này</span>'}</div>`;
    if (tap) { box.classList.remove('sin'); void box.offsetWidth; box.classList.add('sin'); sfx('click'); }
  };
  show(selStat);
  root.querySelector('.stw').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) return show(b.dataset.st, true); const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
  root.querySelector('.stw').addEventListener('keydown', e => { const b = e.target.closest('g[data-st]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(b.dataset.st, true); } });
}

// ---------- lộ trình cảnh giới ----------
export const GUA = Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 110 110)">${[0, 1, 2].map(j => { const y = 6 + j * 6, on = [7, 3, 5, 1, 0, 4, 2, 6][i] >> j & 1; return on ? `<path d="M97 ${y}h26"/>` : `<path d="M97 ${y}h11M112 ${y}h11"/>`; }).join('')}</g>`).join('');
export function emblem(c, k, big, small, cls = '') {
  return `<svg class="emb ${cls}" viewBox="0 0 220 220" style="--c:${c}" role="img" aria-label="${big} ${small}"><g class="spin">${GUA}</g><circle class="bg" cx="110" cy="110" r="78"/><circle class="fg" cx="110" cy="110" r="78" pathLength="100" style="--k:${k}" transform="rotate(-90 110 110)"/><text x="110" y="${small ? 112 : 122}" class="n" style="font-size:${big.length > 9 ? 23 : big.length > 5 ? 28 : 44}px">${big}</text>${small ? `<text x="110" y="136" class="s">${small}</text>` : ''}</svg>`;
}
let selRealm = -1;
export function realmCard() {
  const i = Math.floor((S.lv - 1) / 10), need = expNeed(S.lv), k = Math.min(100, S.exp / need * 100), r = REALMS[i]; selRealm = i;
  return `<section class="rlm">${`<div class="top2"><button class="embb" data-emb aria-label="Xem tu vi">${emblem(r.c, k, r.n, `Tầng ${(S.lv - 1) % 10 + 1}`)}</button><div class="grow"><div class="muted">Tu vi</div><div class="tv"><b data-n="${Math.floor(S.exp)}" data-key="exp"></b><span> / ${F(need)}</span></div><div class="pg" style="height:10px;--gold:${r.c}"><i style="width:${k}%"></i></div><p data-rd></p></div></div>`}
    <div class="path" role="tablist">${REALMS.slice(0, LEVEL_CAP / 10 + 1).map((x, j) => `<button data-rl="${j}" role="tab" class="${j < i ? 'done' : j === i ? 'now' : ''}" style="--c:${x.c}"><i></i><span>${x.n}</span></button>`).join('')}</div></section>`;
}
export function wireRealm(root, go) {
  const el = root.querySelector('.rlm'); if (!el) return; const box = el.querySelector('[data-rd]'), i = Math.floor((S.lv - 1) / 10);
  const show = (j, tap) => {
    selRealm = j; for (const b of el.querySelectorAll('[data-rl]')) b.setAttribute('aria-selected', +b.dataset.rl === j);
    const x = REALMS[j], bonus = `Mọi chỉ số gốc +${j * 10}%.`; let h;
    if (j < i) h = `<b style="color:${x.c}">${x.n}</b> đã vượt qua. ${bonus}`;
    else if (j === i) h = S.lv >= LEVEL_CAP ? `<b style="color:${x.c}">${x.n}</b> là cảnh giới cao nhất của bản này. ${bonus}` : `<b style="color:${x.c}">${x.n}</b>, cấp ${S.lv}. ${bonus} ${maxedRealm() ? 'Tu vi đã viên mãn, có thể đột phá.' : `Còn ${(i + 1) * 10 - S.lv ? `${(i + 1) * 10 - S.lv} cấp` : 'một đoạn tu vi'} nữa tới bình cảnh.`}`;
    else if (j * 10 >= LEVEL_CAP) h = `<b style="color:${x.c}">${x.n}</b> sẽ mở ở bản cập nhật sau.`;
    else h = `<b style="color:${x.c}">${x.n}</b> mở từ cấp ${j * 10}. ${bonus} Cần 1 <b>${PILLS[j - 1]}</b> (đang có ${S.pills[j - 1]}), rơi từ ${MOBS[ZONES[j - 1].boss].n} ở ${ZONES[j - 1].n}.`;
    const nx = S.lv % 10 === 0 && S.lv < LEVEL_CAP && (j === i || j === i + 1);
    box.innerHTML = h + (nx ? `<span class="row" style="margin-top:8px"><button class="btn gold" id="brk">${canBreak() ? 'Chuẩn bị độ kiếp' : 'Xem Căn Cơ'}</button><span class="muted">Căn Cơ ${foundation().sum}/100</span></span>` : '');
    if (tap) { box.classList.remove('sin'); void box.offsetWidth; box.classList.add('sin'); sfx('click'); }
  };
  show(i);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-rl]'); if (b) return show(+b.dataset.rl, true);
    if (e.target.closest('#brk')) return go('brk');
    const m = e.target.closest('[data-emb]'); if (m) { burst(m.firstElementChild); show(i, true); }
  });
  const p = el.querySelector('.path'), n = p.children[i]; p.scrollLeft = n.offsetLeft - p.clientWidth / 2 + 40;
}
// vòng bát quái bừng sáng
export function burst(svg) { svg.classList.remove('bst2'); void svg.getBoundingClientRect(); svg.classList.add('bst2'); sfx('loot'); vib(18); }

// ---------- bảng đột phá thành công: diễn theo lớp, chạm để xem ngay, bấm từng dòng để xem chi tiết ----------
export function breakHtml(T, extra) {
  const r = T.rs, c = T.cnt, n = T.list.length, q = (c.perfect + c.good * 0.6) / n, k = Math.floor((T.k + 1)), nm = q >= 0.85 ? ['Thiên phẩm', '#ffe08a'] : q >= 0.6 ? ['Địa phẩm', '#d39be8'] : ['Nhân phẩm', '#8fe0ff'];
  const L = [['Lực chiến', 'cp', 'Tổng hợp từ mọi chỉ số bên dưới.'], ['Công', 'atk', 'Sát thương của mọi đòn đánh.'], ['Sinh lực', 'hp', 'Trần của tầng Sinh Lực khi tọa thiền cũng cao thêm một bậc.'], ['Phòng', 'def', 'Giảm sát thương nhận vào.']];
  const mx = Math.max(...L.map(([, x]) => r.b[x] / r.a[x]));
  return `<div class="brk" style="--c:${r.c}"><div class="l">${emblem(r.c, 100, r.to, '', 'bst2')}<div class="dots" aria-label="Hoàn mỹ ${c.perfect}, đỡ được ${c.good}, trúng ${c.miss}">${T.list.map((x, i) => `<i class="${x.r}" style="--i:${i}"></i>`).join('')}</div><div class="gr" style="--c:${nm[1]}">${nm[0]}</div><small class="muted">Hoàn mỹ ${c.perfect} · Đỡ được ${c.good} · Trúng ${c.miss}</small></div>
    <div class="rr"><h2><span style="color:${REALMS[T.k].c}">${REALMS[T.k].n}</span> → <span style="color:${r.c}">${r.to}</span></h2><p>Vượt kiếp thành công. Mọi chỉ số gốc nay được cộng ${k * 10}%.</p>
    <div class="list">${L.map(([a, x, d], i) => `<button class="gn" data-gn style="--i:${i};--w:${r.a[x] / r.b[x] * 100}%"><span>${a}</span><b data-n="${Math.floor(r.b[x])}" data-from="${Math.floor(r.a[x])}"></b><em>+${F(Math.floor(r.b[x]) - Math.floor(r.a[x]))}</em><i class="ba"><u></u></i><small hidden>${F(Math.floor(r.a[x]))} → ${F(Math.floor(r.b[x]))}, tăng ${F((r.b[x] / r.a[x] - 1) * 100, 1)}%. ${d}</small></button>`).join('')}</div>${extra || ''}</div></div>`;
}
export function playBreak(mb) {
  const w = mb.querySelector('.brk'), rows = [...mb.querySelectorAll('.gn')], tm = [];
  const run = (b, i) => { b.classList.add('go'); const n = b.querySelector('[data-n]'); count(n, +n.dataset.from, 800); if (i !== undefined) sfx('tick', 1); };
  for (const b of rows) { const n = b.querySelector('[data-n]'); n.textContent = F(+n.dataset.from); }
  if (calmed()) { w.classList.add('skip'); rows.forEach(b => run(b)); }
  else rows.forEach((b, i) => tm.push(setTimeout(() => { tm[i] = 0; run(b, i); }, 900 + i * 280)));
  mb.addEventListener('pointerdown', () => { if (!tm.some(Boolean)) return; tm.forEach((t, i) => { if (t) { clearTimeout(t); tm[i] = 0; run(rows[i]); } }); w.classList.add('skip'); });
  w.addEventListener('click', e => {
    const b = e.target.closest('[data-gn]'); if (b) { const s = b.querySelector('small'); s.hidden = !s.hidden; b.classList.toggle('open', !s.hidden); if (!s.hidden) { const n = b.querySelector('[data-n]'); count(n, +n.dataset.from, 500); } return; }
    const m = e.target.closest('.emb'); if (m) burst(m);
  });
}
