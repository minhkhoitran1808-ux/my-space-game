// Vân Kiếm Lục — giao diện lưới Đan Điền: kéo thả Linh Ấn, chạm để chọn, xoay, hợp ấn; dùng chung cho game và trang riêng
import { S, emit, saveLocal, danOpenAt, danEval, danGift, danAuto, fuseFood, fusePiece, meltPiece } from './state.js';
import { DAN, ELEM, REALMS } from './data.js';
import { ROT, SHAPE_NAMES, maskAt, maskOf, cellsOf, partners, pieceStat } from './dan.js';
import { sfx, vib } from './audio.js';

// Kiếm và Băng trong trận gần trùng màu nên ở đây tách hẳn ra cho dễ phân biệt
const COL = { kiem: ['#efe6c8', '#8f8460'], loi: ['#b98cff', '#5a3a9a'], bang: ['#67b8ff', '#215a9c'], hoa: ['#ff8a4c', '#9a3418'], phong: ['#68dca0', '#1d7550'] };
const GLY = {
  hoa: 'M10 3C11 7 15 8.5 15 12.5A5 5 0 0 1 5 12.5C5 10.5 6 9.5 7 8.5C7.5 10 8.3 10.5 9 10.5C8.6 8 8.8 5 10 3Z',
  bang: 'M9.2 3h1.6v3l1.7-1 .8 1.3-2.5 1.5v1.4l1.3-.8 0-2.9h1.6v2l2.3-1.3.8 1.4-2.4 1.4 1.8 1-.8 1.4-2.6-1.5-1.2.7 1.2.7 2.6-1.5.8 1.4-1.8 1 2.4 1.4-.8 1.4-2.3-1.3v2h-1.6v-2.9l-1.3-.8v1.4l2.5 1.5-.8 1.3-1.7-1v3H9.2v-3l-1.7 1-.8-1.3 2.5-1.5v-1.4l-1.3.8v2.9H6.3v-2L4 16l-.8-1.4 2.4-1.4-1.8-1 .8-1.4 2.6 1.5 1.2-.7-1.2-.7-2.6 1.5-.8-1.4 1.8-1L3.2 7 4 5.6l2.3 1.3v-2h1.6v2.9l1.3.8V7.8L6.7 6.3l.8-1.3 1.7 1Z',
  kiem: 'M10 2.5l1.7 2.4v7h2.3v1.7h-3v3.2H9v-3.2H6v-1.7h2.3v-7Z',
  loi: 'M11.5 2.5L5 11.2h4L7.8 17.5L15 8.5h-4.2Z',
  phong: 'M3.5 8.2h8a1.7 1.7 0 1 0-1.7-1.7M3.5 11h11a2 2 0 1 1-2 2M3.5 13.8h5.5a1.6 1.6 0 1 1-1.6 1.6',
};
const TX = { atkP: 'Công', hpP: 'Sinh lực', defP: 'Phòng', cdmg: 'ST bạo kích', skill: 'ST kỹ năng', aspd: 'Tốc đánh' };
const F = v => (+v).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const CSS = `
.dan{display:grid;gap:10px;--bs:min(100%,340px)}.dan .dhd{display:flex;align-items:center;gap:12px}.dan .pts{flex:none;text-align:center;min-width:84px}.dan .pts b{display:block;font:900 32px/1 'Noto Serif',serif;color:var(--gold);font-variant-numeric:tabular-nums}.dan .pts small{color:var(--dim);font-size:13px}
.dan .adds{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--dim)}.dan .adds b{color:var(--ink);font-variant-numeric:tabular-nums}
.dan .bd{display:block;width:var(--bs);aspect-ratio:1;height:auto;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none}.dan .bd .c{fill:rgba(111,230,220,.07);stroke:rgba(111,230,220,.32);stroke-width:.4}.dan .bd .c.no{fill:rgba(0,0,0,.28);stroke:rgba(160,180,190,.16);stroke-dasharray:1.6 1.6}.dan .bd .pc{cursor:grab}.dan .bd .pc.new{animation:danIn .32s cubic-bezier(.2,1.5,.5,1);transform-box:fill-box;transform-origin:center}
.dan .bd .flow{fill:none;stroke:#fff3c0;stroke-width:1.5;stroke-linecap:round;stroke-dasharray:2 4;animation:danF 1s linear infinite;pointer-events:none}.dan .bd .flow.k{stroke:#bff8f0}.dan .bd .nd{fill:#fff3c0;pointer-events:none}.dan .bd .spin{animation:danS 26s linear infinite;transform-origin:50px 50px}.dan .bd .orb{animation:danO 2.6s ease-in-out infinite;transform-origin:50px 50px}
.dan .bd .pv.ok{fill:rgba(120,255,200,.34);stroke:#8fffd0}.dan .bd .pv.sw{fill:rgba(255,200,90,.34);stroke:#ffd27a}.dan .bd .pv.bad{fill:rgba(255,90,80,.32);stroke:#ff8a7a}.dan .bd .pv{stroke-width:.7;pointer-events:none}.dan .bd .fl{font:900 9px 'Noto Serif',serif;fill:#fff3c0;stroke:#08131c;stroke-width:2.5px;paint-order:stroke;text-anchor:middle;animation:danU 1.1s ease-out forwards;pointer-events:none}.dan .bd text.lk{font:600 5px 'Be Vietnam Pro',sans-serif;fill:#d6e4ea;text-anchor:middle}
.dan .acts{display:flex;flex-wrap:wrap;gap:8px}.dan .acts .btn{flex:1 1 auto;padding:8px 12px}.dan .inf{min-height:66px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);padding:10px 12px;font-size:14px;line-height:1.45}.dan .inf b{color:var(--c,var(--ink))}.dan .inf p{margin:2px 0 0;color:var(--dim)}
.dan .trh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-weight:600}.dan .trh span{color:var(--dim);font-weight:400;font-size:13px}.dan .tr{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;touch-action:pan-x}.dan .tr button{flex:none;width:76px;height:76px;border-radius:12px;border:1px solid var(--line);background:rgba(8,22,32,.6);display:grid;place-items:center;padding:0;touch-action:pan-x;cursor:grab}.dan .tr button.on{border-color:var(--gold);background:rgba(230,192,104,.16)}.dan .tr svg{pointer-events:none;display:block}.dan .tr p{margin:14px 4px;color:var(--dim);font-size:14px}
.dan .drg{opacity:.25}#danG{position:fixed;left:0;top:0;z-index:99;pointer-events:none;filter:drop-shadow(0 8px 10px #000a)}
@media(max-aspect-ratio:1/1){#panel .dan{--bs:min(100%,calc(78vh - 336px));gap:8px}#panel .dan .inf{order:9}#panel .dan .tr{padding-bottom:2px}#panel .dan .tr button{width:68px;height:68px}}
@media(max-height:520px){#panel .dan .inf{order:9}.dan{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:auto auto auto 1fr;align-items:start}.dan .bdw{grid-column:1;grid-row:1/6;position:sticky;top:0}.dan .bd{width:min(100%,calc(100vh - var(--dh,130px)))}.dan .tr{flex-wrap:wrap;touch-action:pan-y}.dan .tr button{touch-action:pan-y;width:64px;height:64px}.dan .pts{min-width:70px}.dan .adds{font-size:13px;gap:2px 10px}}
@keyframes danF{to{stroke-dashoffset:-6}}@keyframes danS{to{transform:rotate(360deg)}}@keyframes danO{50%{transform:scale(1.08)}}@keyframes danIn{0%{transform:scale(.6);opacity:.3}}@keyframes danU{0%{opacity:0;transform:translateY(6px)}20%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@media(prefers-reduced-motion:reduce){.dan .bd *{animation:none!important}.dan .bd .fl{display:none}}.dan.calm .bd *{animation:none!important}`;

let sel = 0, drag = null, X = { toast: () => {} }, root = null, sig = '', fresh = 0, gain = 0;
export const danBusy = () => !!drag;
const P = i => S.dan.ps.find(p => p.i === i), C = c => [c % 5 * 20, (c / 5 | 0) * 20];

// hình một Linh Ấn: các ô dính liền thành khối, viền theo phẩm, dấu hệ ở ô đầu, chấm phẩm
function piece(cs, p, cls = '') {
  const [a, b] = COL[p.e], has = new Set(cs.map(c => c.join())), R = [], qc = DAN.q[p.q][1];
  for (const [x, y] of cs) { R.push([x * 20 + 1.4, y * 20 + 1.4, 17.2, 17.2, 4]); if (has.has([x + 1, y].join())) R.push([x * 20 + 12, y * 20 + 1.4, 16, 17.2, 0]); if (has.has([x, y + 1].join())) R.push([x * 20 + 1.4, y * 20 + 12, 17.2, 16, 0]); }
  if (p.s === 'O4') R.push([cs[0][0] * 20 + 12, cs[0][1] * 20 + 12, 16, 16, 0]);
  const rc = (o, d) => R.map(([x, y, w, h, r]) => `<rect x="${x + d}" y="${y + d}" width="${w - d * 2}" height="${h - d * 2}" rx="${r}" ${o}/>`).join(''), [gx, gy] = cs[0];
  return `<g class="${cls}" data-i="${p.i}">${rc(`fill="${qc}" stroke="${qc}" stroke-width=".9"`, 0)}${rc(`fill="${b}"`, 0.7)}${cs.map(([x, y]) => `<rect x="${x * 20 + 3.2}" y="${y * 20 + 3}" width="13.6" height="13" rx="3.4" fill="${a}" opacity=".38"/>`).join('')}
    <path d="${GLY[p.e]}" transform="translate(${gx * 20 + 1.4} ${gy * 20 + 2.6}) scale(.8)" ${p.e === 'phong' ? `fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"` : 'fill="#fff"'}/>${cs.slice(1).map(([x, y]) => `<circle cx="${x * 20 + 10}" cy="${y * 20 + 9.5}" r="2" fill="#fff" opacity=".55"/>`).join('')}
    ${Array.from({ length: p.q }, (_, i) => `<circle cx="${gx * 20 + 15.6 - i * 3.4}" cy="${gy * 20 + 4.6}" r="1.3" fill="${qc}" stroke="#08131c" stroke-width=".4"/>`).join('')}</g>`;
}
const placed = p => cellsOf(maskOf(p)).map(c => [c % 5, c / 5 | 0]);
function mini(p, px) { const { c, w, h } = ROT[p.s][p.r]; return `<svg width="${w * px}" height="${h * px}" viewBox="0 0 ${w * 20} ${h * 20}">${piece(c, p)}</svg>`; }
// cặp ô kề nhau giữa hai mặt nạ
function touch(a, b) { for (const c of cellsOf(a)) for (const d of cellsOf(b)) if (Math.abs(c % 5 - d % 5) + Math.abs((c / 5 | 0) - (d / 5 | 0)) === 1) return [c, d]; return null; }

function board() {
  const E = danEval(), open = danOpenAt(S.lv), k = Math.floor((S.lv - 1) / 10), sl = P(sel), r = 5.5 + Math.min(2.5, E.pts / 60); let h = '';
  h += `<defs><radialGradient id="dOrb"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="${REALMS[k].c}"/><stop offset="1" stop-color="${REALMS[k].c}" stop-opacity="0"/></radialGradient></defs><g class="spin" opacity=".34" fill="none" stroke="#6fe6dc" stroke-width=".4"><circle cx="50" cy="50" r="53"/><circle cx="50" cy="50" r="56" stroke-dasharray="7 4"/></g>`;
  for (let c = 0; c < 25; c++) if (c !== 12) { const [x, y] = C(c); h += `<rect class="c ${open >> c & 1 ? '' : 'no'}" data-c="${c}" x="${x + 0.8}" y="${y + 0.8}" width="18.4" height="18.4" rx="4"/>`; }
  for (const p of S.dan.ps) if (p.x >= 0 && !(drag && drag.p === p)) h += piece(placed(p), p, 'pc' + (p.i === fresh ? ' new' : ''));
  if (!drag) {
    for (const [a, b] of E.links) { const t = touch(a.m, b.m); if (t) { const [x, y] = C(t[0]), [u, v] = C(t[1]); h += `<path class="flow" d="M${x + 10} ${y + 10}L${u + 10} ${v + 10}"/><circle class="nd" cx="${(x + u) / 2 + 10}" cy="${(y + v) / 2 + 10}" r="1.7"/>`; } }
    for (const o of E.core) { const t = touch(o.m, 1 << 12); if (t) { const [x, y] = C(t[0]); h += `<path class="flow k" d="M${x + 10} ${y + 10}L50 50"/>`; } }
    if (sl && sl.x >= 0) for (const [x, y] of placed(sl)) h += `<rect x="${x * 20 + 0.4}" y="${y * 20 + 0.4}" width="19.2" height="19.2" rx="4.6" fill="none" stroke="#fff" stroke-width=".9" pointer-events="none"/>`;
  }
  h += `<g class="orb"><circle cx="50" cy="50" r="${r + 4.5}" fill="url(#dOrb)"/><circle cx="50" cy="50" r="${r * 0.55}" fill="#fffbe6"/></g><g id="dPv"></g>`;
  if (!open) h += `<text class="lk" x="50" y="33">Mở khi đạt Trúc Cơ</text><text class="lk" x="50" y="74">cấp ${DAN.lv}</text>`;
  if (gain) h += `<text class="fl" x="50" y="${gain > 0 ? 34 : 40}">${gain > 0 ? '+' : ''}${gain}</text>`;
  return `<svg class="bd" viewBox="-7 -7 114 114" role="group" aria-label="Lưới Đan Điền, ${E.cells} trên ${E.total} ô đã lấp">${h}</svg>`;
}
function info() {
  const p = P(sel); if (!p) return `<p>${S.dan.ps.length ? 'Kéo Linh Ấn vào lưới, hoặc chạm ấn rồi chạm ô. Hai ấn hợp hệ nằm cạnh nhau sẽ có linh khí chảy qua.' : 'Chưa có Linh Ấn nào. Yêu thú, nhất là tinh anh và yêu vương, sẽ rơi ra.'}</p>`;
  const [k, v] = pieceStat(p), n = partners(p.e).map(e => ELEM[e].n);
  return `<b style="--c:${DAN.q[p.q][1]}">${DAN.q[p.q][0]} phẩm · ${SHAPE_NAMES[p.s]} ${ELEM[p.e].n}</b> ${TX[k]} +${F(v)}%<p>Hợp với ${n[0]} và ${n[1]}.${p.q < 3 ? ` Hợp Ấn cần ${DAN.fuse} ấn ${ELEM[p.e].n} ${DAN.q[p.q][0]} phẩm khác để ngoài, đang có ${S.dan.ps.filter(o => o !== p && o.x < 0 && o.e === p.e && o.q === p.q).length}.` : ' Đã là phẩm cao nhất.'}</p>`;
}
const sign = () => S.lv + JSON.stringify(S.dan.ps);
function draw() {
  if (!root?.isConnected) return; sig = sign(); root.classList.toggle('calm', !!S.set.calm); const E = danEval(), p = P(sel), out = S.dan.ps.filter(o => o.x < 0).sort((a, b) => b.q - a.q || a.e.localeCompare(b.e) || a.i - b.i), sc = root.querySelector('.tr')?.scrollLeft || 0, adds = Object.entries(E.add).filter(([, v]) => v > 0.049);
  const five = E.five ? ' · đủ năm hệ' : '';
  root.innerHTML = `<div class="dhd"><div class="pts"><b>${E.pts}</b><small>Cộng hưởng</small></div><div class="adds">${adds.length ? adds.map(([k, v]) => `<span>${TX[k]} <b>+${F(v)}%</b></span>`).join('') : '<span>Đặt Linh Ấn vào lưới để cộng chỉ số.</span>'}</div></div>
    <div class="bdw">${board()}</div>
    <div class="acts">${p ? `<button class="btn" data-d="rot">Xoay</button>${p.x >= 0 ? '<button class="btn" data-d="off">Gỡ ra</button>' : '<button class="btn" data-d="melt">Phân giải</button>'}${p.q < 3 ? `<button class="btn gold" data-d="fuse" ${fuseFood(p).length < DAN.fuse ? 'disabled' : ''}>Hợp Ấn</button>` : ''}` : `<button class="btn gold" data-d="auto" ${!danOpenAt(S.lv) || !S.dan.ps.length ? 'disabled' : ''}>Tự xếp</button><button class="btn" data-d="clear" ${E.cells ? '' : 'disabled'}>Gỡ hết</button>`}</div>
    <div class="inf" aria-live="polite">${info()}</div>
    <div><div class="trh">Linh Ấn để ngoài <span>${E.cells}/${E.total} ô${five} · giữ ${S.dan.ps.length}/${DAN.cap}</span></div>
    <div class="tr">${out.map(o => { const { w, h } = ROT[o.s][o.r]; return `<button data-i="${o.i}" class="${o.i === sel ? 'on' : ''}" aria-label="${DAN.q[o.q][0]} phẩm ${SHAPE_NAMES[o.s]} ${ELEM[o.e].n}">${mini(o, Math.min(26, 62 / Math.max(w, h)))}</button>`; }).join('') || '<p>Không còn ấn nào ở ngoài.</p>'}</div></div>`;
  root.querySelector('.tr').scrollLeft = sc; fresh = 0; gain = 0;
}
// mọi thay đổi trên lưới đi qua đây: lưu, tính lại chỉ số nhân vật, báo điểm tăng giảm
function change(f, id = 0) {
  const a = danEval().pts, la = danEval().links.length; f(); const E = danEval(); fresh = id; gain = E.pts - a; saveLocal(); draw(); emit('equip'); emit('danmove', E);
  sfx(E.links.length > la ? 'loot' : 'click'); vib(E.links.length > la ? 18 : 8);
}
const over = (m, p) => S.dan.ps.filter(o => o !== p && o.x >= 0 && maskOf(o) & m);
function put(p, r, x, y) { const m = maskAt(p.s, r, x, y), out = over(m, p); change(() => { for (const o of out) o.x = o.y = -1; Object.assign(p, { r, x, y }); }, p.i); }
function rotate(p) {
  if (p.x < 0) { p.r = (p.r + 1) & 3; sfx('click'); saveLocal(); return draw(); } const open = danOpenAt(S.lv);
  for (let k = 1; k < 4; k++) for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const r = (p.r + k) & 3, m = maskAt(p.s, r, p.x + a, p.y + b); if (m && !(m & ~open) && !over(m, p).length && m !== maskOf(p)) return put(p, r, p.x + a, p.y + b); }
  X.toast('Quanh đây không đủ chỗ để xoay');
}
// chạm một ô khi đang chọn ấn: tìm cách đặt phủ ô đó mà ít đẩy ấn khác ra nhất
function tapCell(c) {
  const p = P(sel), open = danOpenAt(S.lv); if (!(open >> c & 1)) { const k = S.lv < 21 && Math.abs(c % 5 - 2) + Math.abs((c / 5 | 0) - 2) <= 3 ? 2 : 3; return X.toast(!open ? `Đan Điền mở ở cấp ${DAN.lv}` : `Ô này mở khi đạt ${REALMS[k].n}`); } if (!p) return;
  let best = null, bs = 99; for (let k = 0; k < 4; k++) { const r = (p.r + k) & 3; for (const [a, b] of ROT[p.s][r].c) { const x = c % 5 - a, y = (c / 5 | 0) - b, m = maskAt(p.s, r, x, y); if (!m || m & ~open) continue; const v = over(m, p).length * 10 + k; if (v < bs) { bs = v; best = [r, x, y]; } } }
  if (best) put(p, ...best); else X.toast('Ấn này không vừa ở đây, thử xoay hoặc chọn ô khác');
}

// ---------- kéo thả ----------
function aim(e) { // vị trí ấn sẽ rơi vào nếu thả lúc này
  const d = drag, b = root.querySelector('.bd').getBoundingClientRect(), u = b.width / 114, { w, h } = ROT[d.p.s][d.p.r], gx = e.clientX, gy = e.clientY - d.up, x = ((gx - b.left) / u - 7) / 20 - w / 2, y = ((gy - b.top) / u - 7) / 20 - h / 2;
  d.g.style.transform = `translate(${gx - w * u * 10}px,${gy - h * u * 10}px)`; if (x < -0.9 || y < -0.9 || x + w > 5.9 || y + h > 5.9) return null;
  const X0 = Math.max(0, Math.min(5 - w, Math.round(x))), Y0 = Math.max(0, Math.min(5 - h, Math.round(y))), m = maskAt(d.p.s, d.p.r, X0, Y0); return { x: X0, y: Y0, m, bad: (m & ~danOpenAt(S.lv)) !== 0, sw: over(m, d.p).length > 0 };
}
function begin(e) {
  const d = drag, u = root.querySelector('.bd').getBoundingClientRect().width / 114, { w, h } = ROT[d.p.s][d.p.r]; d.on = true; d.was = d.p.x >= 0; d.up = e.pointerType === 'mouse' ? 0 : 58; sel = d.p.i; draw();
  d.g = document.createElement('div'); d.g.id = 'danG'; d.g.innerHTML = mini(d.p, u * 20); document.body.append(d.g); root.querySelector(`.tr [data-i="${d.p.i}"]`)?.classList.add('drg'); sfx('click'); vib(10);
}
function move(e) {
  const d = drag; if (!d || e.pointerId !== d.id) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; begin(e); }
  e.preventDefault(); const a = d.a = aim(e); root.querySelector('#dPv').innerHTML = a ? cellsOf(a.m).map(c => { const [x, y] = C(c); return `<rect class="pv ${a.bad ? 'bad' : a.sw ? 'sw' : 'ok'}" x="${x + 0.8}" y="${y + 0.8}" width="18.4" height="18.4" rx="4"/>`; }).join('') : '';
}
function end(e) {
  const d = drag; if (!d || e.pointerId !== d.id) return; stop(); if (!d.on) { if (e.type === 'pointerup') tap(d); return; }
  d.g.remove(); const a = d.a; if (e.type !== 'pointerup') return draw();
  if (a && !a.bad) put(d.p, d.p.r, a.x, a.y); else if (a) { X.toast('Có ô chưa mở, lên cảnh giới sẽ mở thêm'); draw(); } else if (d.was) change(() => { d.p.x = d.p.y = -1; }); else draw();
}
function stop() { drag = null; for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) removeEventListener(k, f); }
function tap(d) { sel = sel === d.p.i ? 0 : d.p.i; sfx('click'); draw(); }
function down(e) {
  if (e.button > 0 || drag) return; const el = e.target.closest('[data-i]'); if (!el) return; const p = P(+el.dataset.i); if (!p) return;
  drag = { p, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; if (e.pointerType === 'mouse') e.preventDefault();
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
function click(e) {
  const c = e.target.closest('[data-c]'); if (c) return tapCell(+c.dataset.c);
  const t = e.target.closest('.tr [data-i]'); if (t && e.detail === 0) return tap({ p: P(+t.dataset.i) }); // bấm bằng bàn phím
  const a = e.target.closest('[data-d]')?.dataset.d, p = P(sel); if (!a) return;
  if (a === 'rot') rotate(p);
  else if (a === 'off') change(() => { p.x = p.y = -1; });
  else if (a === 'melt') { const n = meltPiece(p); sel = 0; X.toast(`Phân giải Linh Ấn: +${n} Tinh thiết`); change(() => {}); }
  else if (a === 'fuse') { if (!fuseFood(p).length) return; change(() => fusePiece(p), p.i); X.toast(`Hợp Ấn thành ${DAN.q[p.q][0]} phẩm`); sfx('loot'); }
  else if (a === 'auto') { let ok; change(() => { ok = danAuto(); }); X.toast(ok ? 'Đã xếp lại theo cách mạnh hơn' : 'Cách xếp hiện tại đã tốt nhất'); }
  else if (a === 'clear') change(() => { for (const o of S.dan.ps) o.x = o.y = -1; });
}
export function pDan(pb, x) {
  X = x || X; if (!document.getElementById('danCss')) { const s = document.createElement('style'); s.id = 'danCss'; s.textContent = CSS; document.head.append(s); }
  if (danGift()) { saveLocal(); X.toast('Đan Điền đã mở: nhận 5 Linh Ấn'); } if (!P(sel)) sel = 0;
  if (root?.isConnected && pb.contains(root)) { if (sig !== sign()) draw(); return; } // vẽ lại chỉ khi có gì đổi, để hoạt ảnh không bị cắt
  root = document.createElement('div'); root.className = 'dan'; pb.append(root); root.addEventListener('pointerdown', down); root.addEventListener('click', click); draw();
}
