// Vân Kiếm Lục — Phòng Thử Đồ: xem, thử và mặc trang phục ngay trên nhân vật trong game
import { S, on, saveLocal, checkFits } from './state.js';
import { FITS, FIT_BY, fitProg, fitOwned, cleanLook } from './fits.js';
import { ROBE, dye } from './lookui.js';
import { portrait } from './models.js';

const $ = id => document.getElementById(id), css = n => '#' + n.toString(16).padStart(6, '0');
let G, X, cur, old, isOpen = false;
export const fitCount = () => [S.fits.length, FITS.length];

// ảnh nhỏ vẽ dần từng bộ lúc rảnh, theo đúng dung mạo đang có
const IC = new Map(), q = []; let busy = 0;
const keyOf = (id, l) => JSON.stringify({ ...l, fit: id || undefined });
function pump() {
  busy = 0; const k = q.shift(); if (!k || !isOpen) { q.length = 0; return; }
  if (!IC.has(k)) { try { IC.set(k, portrait('hero', JSON.parse(k), 200, 0.4)); } catch (e) { IC.set(k, ''); } if (IC.size > 40) IC.delete(IC.keys().next().value); }
  for (const i of $('lk').querySelectorAll('img[data-i]')) if (i.dataset.i === k) i.src = IC.get(k);
  if (q.length) busy = setTimeout(pump, 30);
}
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function img(id) {
  const k = keyOf(id, cur); if (!IC.has(k)) { q.push(k); busy ||= setTimeout(pump, 60); }
  return `<img data-i="${esc(k)}" src="${IC.get(k) || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}" alt="">`;
}

export function initFit(x) {
  X = x; G = x.G;
  $('lk').addEventListener('click', e => {
    const b = isOpen && e.target.closest('[data-f]'); if (!b) return; const k = b.dataset.f, v = b.dataset.v;
    if (k === 'x') { G.setLook(old); return close(); }
    if (k === 'near') { G.mir.near = G.mir.near ? 0 : 1; b.textContent = G.mir.near ? 'Toàn thân' : 'Cận mặt'; return; }
    if (k === 'ok') {
      if (cur.fit && !fitOwned(cur.fit, S)) return;
      S.look = cleanLook(cur); saveLocal(); close(); X.toast(cur.fit ? `Đã mặc ${FIT_BY[cur.fit].n}` : 'Đã mặc y phục thường'); return;
    }
    if (k === 'fit') { if (v) cur.fit = v; else delete cur.fit; G.mir.near = 0; }
    if (k === 'dye') { dye(cur, ROBE[+v][1]); G.mir.near = 0; }
    G.setLook(cur); draw();
  });
  on('fit', l => { for (const f of l) X.feed(`Mở khóa trang phục: ${f.n}`, '#e6c068'); X.toast(l.length > 1 ? `Mở khóa ${l.length} trang phục mới. Xem ở Phòng Thử Đồ` : `Mở khóa trang phục ${l[0].n}. Xem ở Phòng Thử Đồ`); });
  // chỉ xét khi có việc vừa xong; hạ yêu vương được ghi trước khi phát 'kill'
  for (const ev of ['kill', 'q1', 'reset']) on(ev, checkFits); on('track', k => { if (FITS.some(f => f.u.k === k)) checkFits(); });
  checkFits();
}
function close() { isOpen = false; q.length = 0; G.mirror(false); $('lk').hidden = true; document.body.classList.remove('lk'); }
export function openFit() {
  X.closePanel(); if (!G.mirror(true)) return X.toast('Hãy đứng yên ngoài vùng đất rồi mới vào Phòng Thử Đồ');
  old = S.look; cur = { ...(S.look || {}) }; isOpen = true; const el = $('lk'); el.hidden = false; el.setAttribute('aria-label', 'Phòng Thử Đồ'); document.body.classList.add('lk'); draw(); X.enter(el.querySelector('.bd'));
}
function draw() {
  const el = $('lk'), top = el.querySelector('.bd')?.scrollTop || 0, sel = cur.fit || '', f = FIT_BY[sel], has = !f || fitOwned(sel, S), [v, g] = f ? fitProg(f, S) : [1, 1];
  const card = (id, n, k, ok) => `<button data-f="fit" data-v="${id}" aria-pressed="${sel === id}" class="${ok ? '' : 'no'}">${img(id)}<b>${n}</b><span>${ok ? k : 'Chưa mở'}</span></button>`;
  const ri = cur.robe === undefined ? 0 : ROBE.findIndex(r => r[1] && r[1][0] === cur.robe && r[1][1] === cur.robe2), base = f ? f.c : [0xeef6f6, 0x2f9a8c];
  el.innerHTML = `<div class="win sys"><header><h2>Phòng Thử Đồ</h2><button class="btn sm" data-f="near">${G.mir?.near ? 'Toàn thân' : 'Cận mặt'}</button></header><div class="bd">
    <div class="ftd"><b>${f ? f.n : 'Y phục thường'}</b><p>${f ? f.d : 'Áo lụa nhiều lớp, đổi kiểu tay áo trong Dung mạo.'}</p>${has ? '' : `<p class="lkd">${f.x} (${v}/${g})</p>`}</div>
    <div class="fts">${card('', 'Y phục thường', 'Áo lụa', true)}${FITS.map(o => card(o.id, o.n, o.k, fitOwned(o.id, S))).join('')}</div>
    <h3>Màu nhuộm</h3><div class="ch rb">${ROBE.map(([n, c], i) => { const z = c || base; return `<button data-f="dye" data-v="${i}" aria-pressed="${ri === i}"><i style="background:linear-gradient(135deg,${css(z[0])} 55%,${css(z[1])} 55%)"></i>${i ? n : 'Màu gốc'}</button>`; }).join('')}</div>
    <p class="muted">Trang phục chỉ để đẹp, không cộng chỉ số.</p></div>
    <footer><button class="btn ghost" data-f="x">Hủy</button><button class="btn gold" data-f="ok" ${has ? '' : 'disabled'}>${has ? 'Mặc bộ này' : 'Chưa mở khóa'}</button></footer></div><p class="hint">Vuốt để xoay nhân vật</p>`;
  el.querySelector('.bd').scrollTop = top;
}
