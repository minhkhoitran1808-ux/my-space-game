// Vân Kiếm Lục — giao diện linh thú: đội hình, bộ sưu tập, thăng sao, đột phá bậc. Luật ở bacpet.js và state.js, tệp này không tự tính giá hay tỉ lệ
import { BEASTS, BEAST_BY, CRAR, ROLE_NAMES, GACHA, ELEM } from './data.js';
import { S, teamSlots, toggleTeam, petNext, canStar, canBac, starUp, bacUp, hoanPet, hoanNguyen, petGift, claimPetGift, saveLocal } from './state.js';
import { BAC, SAO, BAC_MAX, TRA, NGUON_CHU, multOf, dauOf, dauKe } from './bacpet.js';

let X; // { G, modal, closeModal, openPanel, toast, fmt, beastImg(b, k), render }
const $ = id => document.getElementById(id);
const vn = (n, d = 1) => n.toFixed(d).replace('.', ',');
const CSS = `.pt-mat{display:flex;gap:8px;margin:0 0 10px}.pt-mat div{flex:1;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;color:var(--dim)}.pt-mat b{display:block;font-size:18px;color:var(--c)}
.pt-bac{font:800 13px 'Be Vietnam Pro';color:var(--c)}.pt-road{display:grid;grid-template-columns:repeat(9,1fr);gap:3px;margin:10px 0}.pt-road i{font:700 12px 'Be Vietnam Pro';text-align:center;padding:5px 0;border-radius:5px;border:1px solid var(--line);color:var(--dim)}.pt-road i.on{color:var(--c);border-color:var(--c)}.pt-road i.now{background:var(--c);color:#0a1a27}
.pt-cost{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0}.pt-cost .thieu{color:#ff9a8a}.pt-p{font-size:22px;font-weight:800;color:var(--gold)}`;
export function initPetUi(x) { X = x; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }

/** nhãn bậc nhỏ, dùng được ở mọi bảng */
export const bacTag = k => `<span class="pt-bac" style="--c:${BAC[k].c}">${BAC[k].n}</span>`;
const sao = s => '★'.repeat(s) + '☆'.repeat(SAO - s);
/** có việc làm được ngay với đội đang xuất chiến, hoặc có quà chưa nhận */
export const petDot = () => S.team.some(id => canStar(id) || canBac(id)) || !!petGift();

/** chỉ số cộng khi xuất chiến ở bậc k, sao s */
export function beastStat(b, k, s) {
  const v = CRAR[b.r].b * 100 * multOf(k, s);
  return { atk: `Công +${vn(v)}%`, hp: `Sinh lực +${vn(v * 1.4)}%`, def: `Phòng +${vn(v * 1.6)}%`, crit: `Bạo kích +${vn(v * 0.35)}%, ST bạo +${vn(v * 0.8)}%`,
    mix: `Công +${vn(v * 0.7)}%, Sinh lực +${vn(v * 0.7)}%`, gold: `Bạc +${vn(v * 3, 0)}%, Phòng +${vn(v * 0.8)}%`, all: `Công, Sinh lực, Phòng +${vn(v * 0.6)}%, Bạo kích +${vn(v * 0.15)}%` }[b.st];
}
const mats = () => `<div class="pt-mat"><div style="--c:#a8f0d8">Thú Hồn<b>${X.fmt(S.hon)}</b></div><div style="--c:#ffb3e6">Hóa Hình Thạch<b>${X.fmt(S.da)}</b></div></div>`;
const card = (b, o) => `<button class="bc ${o ? '' : 'no'} ${S.team.includes(b.id) ? 'team' : ''}" data-id="${b.id}" style="border-color:${o ? BAC[o.k].c : ''}">${o ? `<span class="r" style="color:${BAC[o.k].c}">${BAC[o.k].n}</span>` : ''}${S.team.includes(b.id) ? '<span class="tm">Xuất</span>' : ''}${o && (canStar(b.id) || canBac(b.id)) ? '<span class="dot" style="top:auto;bottom:6px">!</span>' : ''}<img src="${X.beastImg(b)}" alt=""><div class="n">${b.n}</div><div class="st">${o ? '★'.repeat(o.s) : 'Chưa có'}</div></button>`;

export function pBeast(pb) {
  const slots = teamSlots(), own = Object.keys(S.beasts), g = petGift(), dau = own.reduce((a, id) => a + dauOf(S.beasts[id].n), 0);
  pb.innerHTML = `${mats()}${g ? `<div class="card"><b>Vân Nhi tặng bạn ${BEAST_BY[g[0]].n}</b><div class="acts"><button class="btn gold" data-a="gift">Nhận linh thú</button></div></div>` : ''}
    <h3>Xuất chiến (${S.team.length}/${slots})</h3><p class="muted" style="margin-top:0">Linh thú chiến đấu bên cạnh bạn và cộng chỉ số. Mở ô 2 ở cấp 15, ô 3 ở cấp 30.</p>
    <div class="bst">${[0, 1, 2].map(i => i >= slots ? `<div class="bc no"><div style="aspect-ratio:1;display:grid;place-items:center" class="muted">Cấp ${i === 1 ? 15 : 30}</div></div>` : S.team[i] ? card(BEAST_BY[S.team[i]], S.beasts[S.team[i]]) : '<div class="bc"><div style="aspect-ratio:1;display:grid;place-items:center" class="muted">Trống</div></div>').join('')}</div>
    <h3>Bộ sưu tập (${own.length}/${BEASTS.length})</h3><p class="muted" style="margin-top:0">${dau} dấu sưu tập: +${vn(dau * GACHA.star)}% Công và Sinh lực. Mỗi loài có tối đa 6 dấu, tự tăng khi triệu hồi trùng.</p>
    <div class="bst">${BEASTS.slice().sort((a, b) => (S.beasts[b.id]?.k ?? -1) - (S.beasts[a.id]?.k ?? -1) || b.r - a.r).map(b => card(b, S.beasts[b.id])).join('')}</div>
    <h3>Kiếm nguyên liệu ở đâu</h3><div class="card">${NGUON_CHU.map(t => `<div class="muted">${t}</div>`).join('')}</div>`;
  pb.onclick = e => {
    if (e.target.closest('[data-a=gift]')) { const r = claimPetGift(); if (r) X.toast(`Nhận ${BEAST_BY[r.id].n}`); return X.render(); }
    const b = e.target.closest('[data-id]'); if (b) openPet(b.dataset.id);
  };
}
const TEN = { hon: 'Thú Hồn', da: 'Hóa Hình Thạch', bac: 'Bạc' };
/** bảng của một linh thú */
export function openPet(id) {
  const b = BEAST_BY[id], o = S.beasts[id], r = CRAR[b.r], k = o?.k || 0, s = o?.s || 1, n = o && petNext(id), h = o && hoanPet(id), ke = o && dauKe(o.n);
  const next = n && n.t !== 'max' ? (n.t === 'sao' ? [k, s + 1] : [k + 1, 1]) : null, have = { hon: S.hon, da: S.da, bac: S.silver };
  X.modal(`<div class="row"><img src="${X.beastImg(b)}" alt="" width="130" height="130" style="flex:none"><div class="grow"><div style="color:${r.c};font-weight:700">Tư chất ${r.n} · ${ROLE_NAMES[b.ro]}${b.el ? ` · ${ELEM[b.el].n}` : ''}</div><h2>${b.n}</h2>
      <div>${o ? `Bậc ${bacTag(k)} <span style="color:var(--gold)">${sao(s)}</span>` : 'Chưa sở hữu'}</div></div></div>
    <div class="pt-road">${BAC.map((B, i) => `<i class="${o && i < k ? 'on' : o && i === k ? 'now' : ''}" style="--c:${B.c}">${B.n}</i>`).join('')}</div>
    <div class="card"><div>Khi xuất chiến: <b>${beastStat(b, k, s)}</b></div><div>Sát thương mỗi đòn: <b>${Math.round(r.d * 100 * multOf(k, s))}%</b> Công của bạn</div>${next ? `<div class="muted">Kế tiếp: ${beastStat(b, ...next)}</div>` : ''}${o ? `<div class="muted">Sưu tập: ${dauOf(o.n)}/6 dấu${ke ? `, ${o.n}/${ke} bản sao tới dấu sau` : ''}</div>` : ''}</div>
    ${next ? `<div class="card" style="margin-top:8px"><b>${n.t === 'sao' ? `Thăng lên ${s + 1} sao` : `Đột phá lên bậc ${BAC[k + 1].n}`}</b>
      <div class="pt-cost">${['hon', 'da', 'bac'].filter(c => n[c]).map(c => `<span class="${n.thieu.includes(c) ? 'thieu' : ''}">${TEN[c]} ${X.fmt(have[c])}/${X.fmt(n[c])}</span>`).join('')}${n.lv > 1 ? `<span class="${n.thieu.includes('lv') ? 'thieu' : ''}">Cần cấp ${n.lv}</span>` : ''}</div>
      ${n.t === 'bac' ? `<div>Tỉ lệ thành công <span class="pt-p">${n.p}%</span> · lần thử ${n.lan}, chắc chắn ở lần ${n.sure}</div>${n.p < 100 ? '<div class="muted">Hụt thì mất Thạch và Bạc, không tụt bậc, không mất sao, lần sau tỉ lệ cao hơn.</div>' : ''}` : ''}</div>` : o && k === BAC_MAX ? '<div class="card" style="margin-top:8px"><b>Đã đạt đỉnh UR 5 sao</b></div>' : ''}
    <div class="acts">${o ? `${next ? `<button class="btn gold" data-a="up" ${n.thieu.length ? 'disabled' : ''}>${n.t === 'sao' ? 'Thăng sao' : 'Đột phá'}</button>` : ''}<button class="btn" data-a="team">${S.team.includes(id) ? 'Cho nghỉ' : 'Xuất chiến'}</button>${h ? '<button class="btn ghost" data-a="hoan">Hoàn nguyên</button>' : ''}` : '<span class="muted grow">Triệu hồi tại Linh Thú Các.</span>'}<button class="btn ghost" data-a="close">Đóng</button></div>`, true);
  $('mb').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') return X.closeModal();
    if (a === 'up') { const v = n.t === 'sao' ? starUp(id) : bacUp(id); if (!v) return; X.toast(n.t === 'sao' ? `${b.n} lên ${v.s} sao` : v.ok ? `${b.n} đột phá lên bậc ${BAC[v.k].n}!` : `Đột phá hụt. Lần sau tỉ lệ ${v.ke.p}%`); saveLocal(); }
    if (a === 'team' && !toggleTeam(id)) return X.toast('Đã đầy ô xuất chiến. Cho một linh thú nghỉ trước.');
    if (a === 'hoan') return hoiHoan(id, h);
    X.render(); openPet(id);
  };
}
function hoiHoan(id, h) {
  const g = S.beasts[id].g || [0, 1];
  X.modal(`<h2>Hoàn nguyên ${BEAST_BY[id].n}?</h2><p>Linh thú về bậc ${BAC[g[0]].n} ${g[1]} sao. Bạn nhận lại ${Math.round(TRA * 100)}% nguyên liệu đã dùng: ${h.hon} Thú Hồn và ${h.da} Hóa Hình Thạch. Bạc không hoàn lại.</p><div class="acts"><button class="btn ghost" data-a="no">Hủy</button><button class="btn red" data-a="ok">Hoàn nguyên</button></div>`);
  $('mb').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'ok') { hoanNguyen(id); X.render(); } openPet(id); };
}
