// Vân Kiếm Lục — Trấn Yêu Tháp: thẻ ở Bản đồ, bảng chọn cửa, kết quả, khung HUD (khung tạm, đủ để chơi thử)
import { ELEM, MOBS, GRADES, ZONES } from './data.js';
import { S, on, itemName } from './state.js';
import { KIND_NAMES, floorOf, bestFloor, starts, starsOf, allStars, thapState } from './thap.js';
import { MUT } from './thapchieu.js';

const $ = id => document.getElementById(id);
let G, X;
/** x: { G, modal, closeModal, openPanel, closePanel, toast, fmt, render } */
export function initThapUi(x) { X = x; G = x.G; on('thapCua', doors); on('thapEnd', result); }
/** HTML đặt trong trang Bản đồ; nút có data-tw="tầng" thì ui.js tự vào tháp */
export function thapCard() {
  const s = starts(), f = s.at(-1);
  return `<div class="card tower" style="margin-bottom:10px"><div class="row"><b class="grow serif" style="font-size:17px">Trấn Yêu Tháp</b><span class="muted">Tầng ${bestFloor()} · ${allStars()} sao · ${thapState().an} Tháp Ấn</span></div>
    <div class="muted">Mỗi chuyến leo giữ nguyên máu và phúc duyên. Cứ 5 tầng có một trụ dịch chuyển.</div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap">${s.slice(-3).map(n => `<button class="btn sm ${n === f ? 'gold' : ''}" data-tw="${n}">Từ tầng ${n}</button>`).join('')}</div></div>`;
}
/** dòng chữ khung trên cùng: { t, v, m } */
export function thapHud(T) { const h = T.obj?.hud?.(G, T), n = G.units.filter(u => u.kind === 'mob' && !u.dead).length; return h ? { ...h, t: `${h.t} · ${Math.max(0, Math.ceil(T.t))}s` } : { t: `Đợt ${T.wave}/${T.F.waves} · còn ${n} · ${Math.max(0, Math.ceil(T.t))}s`, v: T.wave, m: T.F.waves }; }
const loots = L => L.map(l => `<div style="color:${l.it ? GRADES[l.it.g].c : l.c}">${l.it ? itemName(l.it) : l.txt}</div>`).join('');
const stars = b => [1, 2, 4].map(x => b & x ? '★' : '☆').join('');
function doors({ T, doors, res }) {
  const F = floorOf(T.f + 1);
  X.modal(`<h2>Thông tầng ${T.f} ${stars(res.stars)}</h2><div class="card">${loots(res.loot)}</div><p class="muted">Tầng ${F.f}: ${KIND_NAMES[F.kind]}. Chọn một cửa.</p>
    <div class="col">${doors.map((d, i) => `<button class="btn bless" data-c="${i}"><b>${d.bless.n}</b><small>${d.bless.d}${d.mut ? `<br>Cửa hiểm: ${MUT[d.mut].d}. Tháp Ấn gấp đôi` : ''}</small></button>`).join('')}</div>
    <div class="acts"><button class="btn ghost" data-c="x">Rời tháp</button></div>`, false);
  $('mb').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; $('mb').onclick = null; X.closeModal(); b.dataset.c === 'x' ? G.leaveTower() : G.takeDoor(+b.dataset.c); };
}
function result({ T }) {
  X.modal(`<h2 style="color:#ff8a7a">Dừng bước ở tầng ${T.f}</h2><p class="muted">Chuyến này qua ${T.run.floors} tầng, nhận ${T.run.an} Tháp Ấn. Phần đã nhận không mất.</p>
    <div class="acts"><button class="btn" data-c="r">Leo lại từ tầng ${T.run.from}</button><button class="btn ghost" data-c="x">Về ${ZONES[S.zone].n}</button></div>`, false);
  $('mb').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; $('mb').onclick = null; X.closeModal(); b.dataset.c === 'x' ? G.leaveTower() : G.startTower(T.run.from); };
}
