// Vân Kiếm Lục — Dung mạo: tạo hình nhân vật, xem trực tiếp trên người thật trong game
import { S, saveLocal } from './state.js';
import { HAIRS } from './hero.js';

const $ = id => document.getElementById(id);
let G, X, cur, old;
const SKIN = [0xffe9da, 0xffe2cc, 0xf3cba6, 0xdca57c, 0xb37a52, 0x865539];
const HAIR = [0x2a2630, 0x4a2e22, 0x7a4a2a, 0xb8864a, 0xe4e2ea, 0x8a2f3a, 0x35507e, 0x5a3a7a];
const EYE = [0x6fe0d0, 0x7a4a2a, 0x5a8ae0, 0x9a6ae0, 0xe0a040, 0xd05a6a, 0x6ab05a, 0x4a4a58];
const MARK = [[0xe0524a, 'Chu sa'], [0, 'Không'], [0x6fd0ff, 'Băng văn'], [0xe8c060, 'Kim ấn']];
export const ROBE = [['Bạch Y', null], ['Huyền Hắc', [0x24252e, 0xb8323c]], ['Thanh Lam', [0xdfeafa, 0x3a62b0]], ['Tử Yên', [0x4a3a6e, 0xc9a0f0]], ['Phấn Đào', [0xfbe4ea, 0xd0607e]], ['Trúc Lục', [0x2f4f3c, 0xe0c878]], ['Xích Diễm', [0x8a2420, 0xf0c060]], ['Kim Sa', [0xf4e4b8, 0x9a5a20]]];
/** nhuộm áo: r = [áo, viền], null là màu gốc; giữ nguyên mắt, tóc, da đang hiện */
export function dye(l, r) { if (r) { l.robe = r[0]; l.robe2 = r[1]; for (const q of ['eye', 'hair', 'skin', 'mark']) l[q] ??= D[q]; } else { delete l.robe; delete l.robe2; } }
const css = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const D = { sex: 0, hs: 0, stern: 0, skin: 0xffe2cc, hair: 0x2a2630, eye: 0x6fe0d0, mark: 0xe0524a, wide: 1 };
const val = k => cur[k] ?? D[k];

export function initLook(x) {
  X = x; G = x.G;
  $('lk').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
    if (k === 'x') { G.setLook(old); return close(); }
    if (k === 'ok') { S.look = Object.keys(cur).length ? cur : undefined; saveLocal(); close(); X.toast('Đã đổi dung mạo'); return; }
    if (k === 'near') { G.mir.near = G.mir.near ? 0 : 1; b.textContent = G.mir.near ? 'Toàn thân' : 'Cận mặt'; return; }
    if (k === 'rand') { const p = a => a[Math.floor(Math.random() * a.length)], r = p(ROBE)[1]; cur = { sex: p([0, 1]), hs: p([0, 1, 2, 3, 4]), stern: p([0, 1, 2]), skin: p(SKIN.slice(0, 5)), hair: p(HAIR), eye: p(EYE), mark: p(MARK)[0], wide: p([0, 1]), ...(r ? { robe: r[0], robe2: r[1] } : {}), ...(cur.fit ? { fit: cur.fit } : {}) }; return apply(); }
    if (k === 'robe') dye(cur, ROBE[+v][1]); else cur[k] = +v;
    if (['skin', 'hair', 'eye', 'mark', 'stern', 'hs'].includes(k) && !G.mir.near) { G.mir.near = 1; } else if (['robe', 'wide', 'sex'].includes(k)) G.mir.near = 0;
    if (k === 'hs') G.mir.near = +v === 0 || +v === 1 || +v === 4 ? 0 : 1;
    apply();
  };
}
function apply() { G.setLook(cur); draw(); }
function close() { G.mirror(false); $('lk').hidden = true; document.body.classList.remove('lk'); }
export function openLook() {
  X.closePanel(); if (!G.mirror(true)) return X.toast('Hãy đứng yên ngoài vùng đất rồi mới soi gương');
  old = S.look; cur = { ...(S.look || {}) }; $('lk').hidden = false; $('lk').setAttribute('aria-label', 'Dung mạo'); document.body.classList.add('lk'); draw(); X.enter($('lk').querySelector('.bd'));
}
function draw() {
  const top = $('lk').querySelector('.bd')?.scrollTop || 0;
  const chip = (k, l) => `<div class="ch">${l.map((n, i) => `<button data-k="${k}" data-v="${i}" aria-pressed="${val(k) === i}">${n}</button>`).join('')}</div>`;
  const sw = (k, l) => `<div class="sw">${l.map(c => { const [v, n] = Array.isArray(c) ? c : [c]; return `<button data-k="${k}" data-v="${v}" aria-pressed="${val(k) === v}" aria-label="${n || css(v)}" style="--c:${v ? css(v) : 'transparent'}">${v ? '' : '∅'}</button>`; }).join('')}</div>`;
  const ri = cur.robe === undefined ? 0 : ROBE.findIndex(r => r[1] && r[1][0] === cur.robe && r[1][1] === cur.robe2);
  $('lk').innerHTML = `<div class="win sys"><header><span class="tagx">Hệ thống</span><h2>Dung mạo</h2><button class="btn sm" data-k="near">${G.mir?.near ? 'Toàn thân' : 'Cận mặt'}</button></header><div class="bd">
    <h3>Vóc dáng</h3>${chip('sex', ['Nam', 'Nữ'])}
    <h3>Kiểu tóc</h3>${chip('hs', HAIRS)}<h3>Màu tóc</h3>${sw('hair', HAIR)}
    <h3>Thần thái</h3>${chip('stern', ['Điềm tĩnh', 'Lạnh lùng', 'Tươi cười'])}
    <h3>Màu da</h3>${sw('skin', SKIN)}<h3>Màu mắt</h3>${sw('eye', EYE)}<h3>Ấn đường</h3>${sw('mark', MARK)}
    <h3>Y phục</h3><div class="ch rb">${ROBE.map(([n, c], i) => `<button data-k="robe" data-v="${i}" aria-pressed="${ri === i}"><i style="background:linear-gradient(135deg,${c ? css(c[0]) : '#eef6f6'} 55%,${c ? css(c[1]) : '#2f9a8c'} 55%)"></i>${n}</button>`).join('')}</div>
    ${cur.fit ? '<p class="muted">Tay áo theo trang phục đang mặc. Đổi bộ ở Phòng Thử Đồ.</p>' : `<h3>Tay áo</h3>${chip('wide', ['Gọn, có hộ uyển', 'Rộng, phiêu dật'])}`}</div>
    <footer><button class="btn ghost" data-k="x">Hủy</button><button class="btn" data-k="rand">Ngẫu nhiên</button><button class="btn gold" data-k="ok">Dùng dung mạo này</button></footer></div><p class="hint">Vuốt để xoay nhân vật</p>`;
  $('lk').querySelector('.bd').scrollTop = top;
}
