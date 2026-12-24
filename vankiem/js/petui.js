// Vân Kiếm Lục — giao diện linh thú: đội hình, bộ sưu tập, bốn chặng sao, thăng sao, màn tiến hóa, nguồn nguyên liệu
// Chỉ vẽ và nhận nút bấm. Giá, tỉ lệ, điều kiện lấy từ petNext (state.js) và buoc (bacpet.js). Mọi lớp CSS bắt đầu bằng pt-.
import { BEASTS, BEAST_BY, CRAR, ROLE_NAMES, GACHA, ELEM, ZONES, MOBS, DUNGEONS, DUN_FREE, TOWER_UNLOCK } from './data.js';
import { S, teamSlots, toggleTeam, petNext, canStar, canHoa, starUp, hoaUp, hoanPet, hoanNguyen, petGift, claimPetGift, saveLocal, dunLeft, dayKey } from './state.js';
import { CHANG, SAO, T_MAX, C_MAX, TRA, TANG, NGUON, HON_DUP, suc, changOf, saoOf, tenSao, dauOf, dauKe, buoc } from './bacpet.js';
import { hinhOf, caoPet } from './hinhpet.js';
import { SHOP, shopLeft, tribute, thapState, bestFloor, topFloor, floorOf } from './thap.js';
import { openMap } from './thapui.js';
import { sfx, vib } from './audio.js';

let X; // { G, modal, closeModal, openPanel, toast, fmt, beastImg(b, chặng), render }
const $ = id => document.getElementById(id);
const vn = (n, d = 1) => n.toFixed(d).replace('.', ',');
const calm = () => S.set?.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
const TEN = { hon: 'Thú Hồn', da: 'Hóa Hình Thạch', bac: 'Bạc' }, MAU = { hon: '#a8f0d8', da: '#ffb3e6', bac: '#dfe6ea' };
const co = c => c === 'bac' ? S.silver : S[c];

// ---------- hình vẽ ----------
const svg = (d, c = '') => `<svg class="pt-i ${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  hon: svg('<path d="M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.5-4 2.5-5.5.5 1.5 1 2 2 2.5-.5-3.5 0-6 1.5-8.5Z"/><path d="M12 13c1.5 1.5 2 2.5 2 3.5a2 2 0 0 1-4 0c0-1 .5-2 2-3.5Z"/>'),
  da: svg('<path d="M8 3h8l5 7-9 11L3 10Z"/><path d="M3 10h18M8 3l4 18 4-18"/>'),
  bac: svg('<ellipse cx="12" cy="12" rx="9" ry="8"/><path d="M9 9h6v6H9Z"/>'),
};
const UP = svg('<path d="M12 4l7 8h-4.5v8h-5v-8H5Z"/>');
/** nhãn độ hiếm của loài */
export const hiemTag = b => `<span class="pt-bac" style="--c:${CRAR[b.r].c}">${CRAR[b.r].n}</span>`;
/** hàng 5 sao của cấp sao t: sao màu mới thay dần sao màu cũ. moi: số sao vừa thăng, để sáng lên */
const sao = (t, moi = 0) => { const c = changOf(t), s = saoOf(t); return `<span class="pt-sao" role="img" aria-label="${tenSao(t)}">${Array.from({ length: SAO }, (_, i) => `<i class="${i < s && i >= s - moi ? 'moi' : ''}" style="--i:${i - s + moi};color:${i < s ? CHANG[c].c : c ? CHANG[c - 1].c : '#ffffff2e'}">★</i>`).join('')}</span>`; };

const CSS = `.pt-i{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
.pt-mat{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}.pt-mat button{display:flex;align-items:center;gap:8px;min-height:52px;text-align:left;border:1px solid var(--line);border-radius:8px;background:var(--panel2);padding:6px 10px;font-size:12.5px;line-height:1.25;color:var(--dim)}.pt-mat .pt-i{width:24px;height:24px;color:var(--c)}.pt-mat b{display:block;font-size:17px;color:var(--c)}.pt-mat.ba{grid-template-columns:repeat(3,1fr)}.pt-mat.ba b{font-size:13.5px}.pt-mat.ba button{flex-direction:column;justify-content:center;gap:2px;text-align:center;padding:6px 4px}.pt-mat .on{border-color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.pt-bac{font:800 13px 'Be Vietnam Pro',system-ui,sans-serif;color:var(--c)}.pt-sao{display:inline-flex;gap:1px;font-size:15px;line-height:1;vertical-align:-1px}.pt-sao i{font-style:normal}.pt-sao .moi{animation:pt-moi .5s calc(var(--i)*.12s) cubic-bezier(.2,1.6,.4,1) both}@keyframes pt-moi{from{transform:scale(2.6);opacity:0;color:#fff}}
.pt-gift{display:flex;align-items:center;gap:10px;margin-bottom:10px;border-color:var(--gold)}.pt-gift img{width:56px;height:56px;flex:none}
.pt-bst .bc{min-height:44px}.pt-bst .st{font-size:10.5px;letter-spacing:0;white-space:nowrap}.pt-bst .st .pt-sao{font-size:11px;gap:0}.pt-bst .pt-up{position:absolute;right:4px;top:22px;width:20px;height:20px;padding:3px;border-radius:50%;background:#1d7a55;color:#fff;fill:#fff;stroke:none}.pt-bst .r{z-index:1;text-shadow:0 1px 3px #000}.pt-trong{aspect-ratio:1;display:grid;place-items:center;font-size:12.5px;color:var(--dim)}
.pt-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.pt-chips button{min-height:44px;padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:transparent;font-size:13px;font-weight:600}.pt-chips .on{border-color:var(--sys);background:rgba(111,230,220,.16);color:#eafffd}.pt-chips.deu{display:grid;grid-template-columns:repeat(4,1fr)}.pt-chips.deu button{padding:4px 2px;line-height:1.15}.pt-loc{margin-bottom:10px}.pt-loc>small{display:block;margin:4px 0;color:var(--dim);font-size:12.5px}.pt-loc>:last-child{margin-bottom:0}
.pt-bar{display:flex;align-items:center;gap:8px;margin-bottom:8px}.pt-bar .btn{min-height:44px;padding:6px 14px}
.mb:has(.pt-acts){padding-bottom:0}.mb:has(.pt-det){width:min(800px,100%)}.pt-det{display:flex;flex-direction:column}.pt-det>div{display:contents}.pt-det .pt-xem,.pt-phu{order:1}.pt-hd h2{font-size:22px;margin:2px 0 4px}.pt-hd .tl{font-size:13px;font-weight:600}
.pt-san{display:flex;align-items:flex-end;justify-content:center;gap:10px;height:134px;margin:8px 0;border-radius:10px;border:1px solid var(--line);background:radial-gradient(ellipse 70% 34% at 50% 88%,color-mix(in srgb,var(--c) 40%,transparent),transparent),linear-gradient(#0b2230,#081620);overflow:hidden}.pt-san figure{margin:0;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;padding-bottom:6px}.pt-san img{height:calc(var(--h)*1px);width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 0 calc(var(--g)*1px) var(--c))}.pt-san figcaption{font-size:12.5px;line-height:1.3;color:var(--dim);white-space:nowrap}.pt-san>.pt-i{align-self:center;color:var(--dim)}
.pt-road{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.pt-road button{position:relative;padding:4px 2px 5px;border-radius:8px;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);background:rgba(0,0,0,.22);color:var(--dim);font-size:11px;line-height:1.25}.pt-road img{display:block;width:100%;height:58px;object-fit:contain;filter:brightness(.45) saturate(.6)}.pt-road .on img{filter:none}.pt-road b{display:block;color:var(--c);font-size:11px;letter-spacing:-.5px}.pt-road .on{background:color-mix(in srgb,var(--c) 12%,transparent)}.pt-road .now{border-color:var(--c);box-shadow:0 0 0 1px var(--c) inset}.pt-road .sel{outline:2px solid #fff;outline-offset:1px}
.pt-xem{margin-top:8px;padding:8px 10px;border-left:3px solid var(--c);background:rgba(0,0,0,.24);border-radius:0 8px 8px 0;font-size:13px;line-height:1.5}.pt-xem b{color:var(--c)}
.pt-buoc{padding:10px;border-color:var(--gold);margin-bottom:8px!important}.pt-buoc h3{margin:0 0 4px;font:700 16px/1.3 'Be Vietnam Pro',system-ui,sans-serif}.pt-doi{font-size:13.5px;line-height:1.5}.pt-doi s{color:var(--dim);text-decoration:none}
.pt-cost{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.pt-cost span{display:inline-flex;align-items:center;gap:4px;padding:4px 6px;border-radius:6px;background:rgba(0,0,0,.3);font-size:12.5px}.pt-cost .pt-i{width:16px;height:16px;color:var(--c)}.pt-cost .thieu{color:#ff9a8a;box-shadow:0 0 0 1px #ff9a8a66 inset}
.pt-ti{display:flex;align-items:center;gap:10px;margin-top:8px;line-height:1.35}.pt-p{font-size:30px;line-height:1;font-weight:800;color:var(--gold)}.pt-lan{display:flex;gap:3px;margin-top:8px}.pt-lan i{flex:1;min-width:0;padding:4px 0;text-align:center;font:600 11px/1.2 'Be Vietnam Pro';border-radius:4px;background:rgba(0,0,0,.32);color:var(--dim)}.pt-lan .hut{text-decoration:line-through;opacity:.6}.pt-lan .nay{background:var(--gold);color:#1a1a1a}.pt-lan .chac:not(.nay){color:#8ff0b8;box-shadow:0 0 0 1px #8ff0b866 inset}
.pt-mat-hut{margin-top:8px;font-size:13px;line-height:1.45;color:#ffcdb8}.pt-mat-hut em{font-style:normal;color:#a8f0c0}
.mb .pt-acts{position:sticky;bottom:0;z-index:2;margin:10px -18px 0;padding:10px 18px 12px;background:#08151f;border-top:1px solid var(--line)}.pt-acts .btn{flex:1 1 auto;padding:8px 12px;line-height:1.2}.pt-acts .btn small{display:block;font-weight:500;font-size:12px;opacity:.9}.pt-acts .nho{flex:0 1 auto}
.pt-ng{display:flex;align-items:center;gap:10px;margin-bottom:8px!important;padding:10px 12px}.pt-ng b{font-size:14.5px}.pt-ng .n{font-size:13px;color:var(--c);font-weight:600}.pt-ng .btn{flex:none;min-width:84px;padding:8px 10px}
.pt-den{animation:pt-den 1.8s ease-out}@keyframes pt-den{0%,60%{box-shadow:0 0 0 2px var(--gold),0 0 22px #e6c06888}}
.pt-le{position:absolute;inset:0;z-index:70;display:grid;place-items:center;overflow:hidden auto;padding:12px;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--c) 26%,#07131d),#050b12 72%);--t:1.9s}.pt-le .in{display:flex;flex-direction:column;align-items:center;text-align:center;width:min(440px,100%)}
.pt-tr{position:relative;width:min(230px,40vh);aspect-ratio:1;display:grid;place-items:center}.pt-tr img{position:relative;width:calc(var(--w)*1%);transition:width .45s cubic-bezier(.2,1.5,.4,1)}.pt-tr .v{position:absolute;inset:0;border-radius:50%;border:2px solid var(--c);border-left-color:transparent;border-right-color:transparent;opacity:.85}.pt-tr .v+.v{inset:9%;border-style:dashed;opacity:.5}
.pt-le.tu .v{animation:pt-q var(--t) cubic-bezier(.5,0,.9,.6) both}.pt-le.tu .v+.v{animation-direction:reverse}@keyframes pt-q{to{transform:rotate(620deg) scale(.62)}}.pt-le.tu img{animation:pt-r .11s linear infinite alternate,pt-s var(--t) ease-in both}@keyframes pt-r{from{translate:-1.5px 0}to{translate:1.5px .5px}}@keyframes pt-s{to{filter:brightness(2.6) drop-shadow(0 0 22px var(--c))}}
.pt-hat{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--c);opacity:0}.pt-le.tu .pt-hat{animation:pt-h calc(var(--t)*.5) calc(var(--d)*var(--t)*.5) ease-in 2 both}@keyframes pt-h{0%{transform:rotate(var(--a)) translateX(190px);opacity:0}30%{opacity:1}to{transform:rotate(var(--a)) translateX(18px);opacity:.2}}
.pt-le.ok .pt-hat{animation:pt-n .8s ease-out both}@keyframes pt-n{0%{transform:rotate(var(--a)) translateX(20px);opacity:1}to{transform:rotate(var(--a)) translateX(210px) scale(.3);opacity:0}}.pt-le.ok .v{animation:pt-no .6s ease-out both}@keyframes pt-no{0%{transform:scale(.6);opacity:1}to{transform:scale(1.06);opacity:.7}}.pt-le.ok img{filter:drop-shadow(0 0 18px var(--c))}.pt-le.ok:before{content:"";position:absolute;inset:0;background:#fff;pointer-events:none;animation:pt-l .4s ease-out both}@keyframes pt-l{from{opacity:.55}to{opacity:0}}
.pt-le.hut{--c:#8a99a4!important}.pt-le.hut img{filter:grayscale(.7) brightness(.8);animation:pt-r .06s linear 5 alternate}.pt-le.hut .v{opacity:.25}.pt-le h2{margin:10px 0 2px;font:800 26px/1.2 'Be Vietnam Pro',system-ui,sans-serif;color:var(--c)}.pt-le.hut h2{color:#e8d8d0}.pt-le p{margin:4px 0;font-size:14px;line-height:1.5}.pt-kq{min-height:176px;width:100%}.pt-kq .acts{display:flex;gap:8px;margin-top:12px}.pt-kq .btn{flex:1;line-height:1.2}.pt-kq .btn small{display:block;font-weight:500;font-size:12px}.pt-lon{margin-top:10px;font-size:44px;font-weight:800;line-height:1.1;color:var(--c);text-shadow:0 0 22px var(--c);animation:pt-moi .5s cubic-bezier(.2,1.6,.4,1) both}
@media (max-height:520px){.pt-san{height:116px;margin:6px 0}.mb:has(.pt-det){padding-top:10px}.mb:has(.pt-det) .sysb{margin-top:-10px;margin-bottom:8px;padding:5px 18px}.pt-hd h2{font-size:19px;margin:0 0 2px}.mb .pt-acts{margin-top:4px;padding:7px 18px}.pt-le .in{flex-direction:row;gap:22px;width:min(700px,100%);text-align:left}.pt-lon{margin-top:0}.pt-kq .pt-cost{justify-content:flex-start!important}.pt-buoc{padding:8px 12px;margin-top:0!important}.pt-buoc h3{margin-bottom:0}.pt-doi{line-height:1.35}.pt-cost{margin-top:5px}.pt-ti{margin-top:5px}.pt-p{font-size:26px}.pt-ti,.pt-mat-hut{line-height:1.3}.pt-lan,.pt-mat-hut{margin-top:5px}.pt-tr{flex:none;width:min(230px,56vh)}.pt-kq{min-height:0;flex:1}}
@media (min-width:700px){.pt-det>div{display:block}.pt-det{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;align-items:start}.mb:has(.pt-nguon){width:min(680px,100%)}}
@media (min-width:700px) and (min-height:521px){.pt-san{height:190px}}`;
export function initPetUi(x) { X = x; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }

/** có việc làm được ngay với đội đang xuất chiến, hoặc có quà chưa nhận */
export const petDot = () => S.team.some(nangDuoc) || !!petGift();
const nangDuoc = id => canStar(id) || canHoa(id);

/** chỉ số cộng khi xuất chiến ở cấp sao t */
export function beastStat(b, t) {
  const v = suc(CRAR[b.r], t).b * 100;
  return { atk: `Công +${vn(v)}%`, hp: `Sinh lực +${vn(v * 1.4)}%`, def: `Phòng +${vn(v * 1.6)}%`, crit: `Bạo kích +${vn(v * 0.35)}%, ST bạo +${vn(v * 0.8)}%`,
    mix: `Công +${vn(v * 0.7)}%, Sinh lực +${vn(v * 0.7)}%`, gold: `Bạc +${vn(v * 3, 0)}%, Phòng +${vn(v * 0.8)}%`, all: `Công, Sinh lực, Phòng +${vn(v * 0.6)}%, Bạo kích +${vn(v * 0.15)}%` }[b.st];
}
const don = (b, t) => Math.round(suc(CRAR[b.r], t).d * 100) + '%';
const chOf = id => changOf(S.beasts[id]?.t || 0);
// ảnh trong bộ sưu tập: vẽ dần ở nhịp rảnh để mở bảng không khựng
const DA_VE = new Map(), TRONG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
let veT = 0;
const anh = (b, k = chOf(b.id)) => { const c = b.id + '_' + k; if (!DA_VE.has(c)) DA_VE.set(c, X.beastImg(b, k)); return DA_VE.get(c); };
const imgTag = b => { const c = b.id + '_' + chOf(b.id), co = DA_VE.has(c); if (!co) veT ||= setTimeout(veDan, 0); return `<img ${co ? '' : `data-cho="${b.id}"`} src="${co ? DA_VE.get(c) : TRONG}" alt="">`; };
function veDan() {
  veT = 0; const t0 = performance.now();
  for (const i of document.querySelectorAll('img[data-cho]')) { if (performance.now() - t0 > 10) { veT = setTimeout(veDan, 16); return; } i.src = anh(BEAST_BY[i.dataset.cho]); i.removeAttribute('data-cho'); }
}

// ======================================================================
// Bảng Linh thú
// ======================================================================
const loc = { co: 'all', r: null, el: null, ro: null, xep: 'sao', mo: false };
const CO = [['all', 'Tất cả', () => true], ['own', 'Đang có', b => S.beasts[b.id]], ['up', 'Nâng được', b => nangDuoc(b.id)], ['no', 'Chưa có', b => !S.beasts[b.id]]];
const hang = b => { const o = S.beasts[b.id]; return o ? o.t : -1; };
const XEP = [['sao', 'Cấp sao', (a, b) => hang(b) - hang(a) || b.r - a.r], ['tu', 'Độ hiếm', (a, b) => b.r - a.r || hang(b) - hang(a)], ['don', 'Sát thương', (a, b) => dmg(b) - dmg(a) || b.r - a.r]];
const dmg = b => { const o = S.beasts[b.id]; return o ? suc(CRAR[b.r], o.t).d : -1; };
const NHOM = [
  ['r', 'Độ hiếm', CRAR.map((r, i) => [i, r.n])],
  ['el', 'Hệ', [...Object.keys(ELEM).filter(e => BEASTS.some(b => b.el === e)).map(e => [e, ELEM[e].n]), ['0', 'Không hệ']]],
  ['ro', 'Vai trò', Object.entries({ ...ROLE_NAMES, burst: 'Bộc phá', slow: 'Làm chậm' })],
];
const hop = b => CO.find(c => c[0] === loc.co)[2](b) && (loc.r === null || b.r === +loc.r) && (loc.el === null || (b.el || '0') === loc.el) && (loc.ro === null || b.ro === loc.ro);
const mats = (chon, ds = ['hon', 'da']) => `<div class="pt-mat ${ds.length > 2 ? 'ba' : ''}">${ds.map(c => `<button data-nguon="${c}" class="${chon === c ? 'on' : ''}" ${chon ? `aria-pressed="${chon === c}"` : ''} style="--c:${MAU[c]}">${ICON[c]}<span>${TEN[c]}<b>${X.fmt(co(c))}</b></span></button>`).join('')}</div>`;
function card(b) {
  const o = S.beasts[b.id], t = S.team.includes(b.id);
  return `<button class="bc ${o ? '' : 'no'} ${t ? 'team' : ''}" data-id="${b.id}" style="border-color:${o ? CRAR[b.r].c : ''}"><span class="r" style="color:${CRAR[b.r].c}">${CRAR[b.r].n}</span>${t ? '<span class="tm">Xuất</span>' : ''}${o && nangDuoc(b.id) ? `<span aria-label="Nâng được">${UP.replace('pt-i', 'pt-up')}</span>` : ''}${imgTag(b)}<div class="n">${b.n}</div><div class="st">${!o ? 'Chưa có' : o.t ? sao(o.t) : '0 sao'}</div></button>`;
}
export function pBeast(pb) {
  const slots = teamSlots(), own = Object.keys(S.beasts), g = petGift(), dau = own.reduce((a, id) => a + dauOf(S.beasts[id].n), 0);
  const ds = BEASTS.filter(hop).sort(XEP.find(x => x[0] === loc.xep)[2]), nLoc = NHOM.filter(([k]) => loc[k] !== null).length, sap = !g && TANG.find(([id, lv]) => S.lv < lv && !S.tang.includes(id));
  pb.innerHTML = `${mats()}${g ? `<div class="card pt-gift">${imgTag(BEAST_BY[g[0]])}<div class="grow"><b>Vân Nhi tặng bạn ${BEAST_BY[g[0]].n}</b><div class="muted">${ROLE_NAMES[BEAST_BY[g[0]].ro]}</div></div><button class="btn gold" data-a="gift">Nhận</button></div>` : ''}
    <h3>Xuất chiến (${S.team.length}/${slots})</h3><p class="muted" style="margin-top:0">Linh thú chiến đấu bên cạnh bạn và cộng chỉ số.${sap ? ` Đến cấp ${sap[1]}, Vân Nhi tặng ${BEAST_BY[sap[0]].n}.` : ''}</p>
    <div class="bst pt-bst" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:330px">${[0, 1, 2].map(i => i >= slots ? `<div class="bc no"><div class="pt-trong">Mở ở<br>cấp ${i === 1 ? 15 : 30}</div></div>` : S.team[i] ? card(BEAST_BY[S.team[i]]) : `<button class="bc" data-a="chon" ${own.length > S.team.length ? '' : 'disabled'}><div class="pt-trong">${own.length > S.team.length ? 'Chọn<br>linh thú' : 'Trống'}</div></button>`).join('')}</div>
    <h3 id="pt-st">Bộ sưu tập (${own.length}/${BEASTS.length})</h3><p class="muted" style="margin-top:0">${dau} dấu sưu tập: +${vn(dau * GACHA.star)}% Công và Sinh lực. Mỗi loài có tối đa 6 dấu, tự tăng khi triệu hồi trùng.</p>
    <div class="pt-chips deu">${CO.map(([k, n, f]) => `<button data-loc="co:${k}" class="${loc.co === k ? 'on' : ''}" aria-pressed="${loc.co === k}">${n}<br><small>${BEASTS.filter(f).length}</small></button>`).join('')}</div>
    <div class="pt-bar"><button class="btn" data-a="loc" aria-expanded="${loc.mo}">Lọc và xếp${nLoc ? ` (${nLoc})` : ''} ${loc.mo ? '▴' : '▾'}</button><span class="muted grow">${ds.length} linh thú</span>${nLoc || loc.co !== 'all' ? '<button class="btn ghost" data-a="boloc">Bỏ lọc</button>' : ''}</div>
    ${loc.mo ? `<div class="card pt-loc">${NHOM.map(([k, n, v]) => `<small>${n}</small><div class="pt-chips">${v.map(([i, t]) => `<button data-loc="${k}:${i}" class="${loc[k] === String(i) ? 'on' : ''}" aria-pressed="${loc[k] === String(i)}">${t}</button>`).join('')}</div>`).join('')}<small>Xếp theo</small><div class="pt-chips">${XEP.map(([k, n]) => `<button data-loc="xep:${k}" class="${loc.xep === k ? 'on' : ''}" aria-pressed="${loc.xep === k}">${n}</button>`).join('')}</div></div>` : ''}
    ${ds.length ? `<div class="bst pt-bst">${ds.map(card).join('')}</div>` : `<div class="card"><b>${loc.co === 'up' ? 'Chưa có linh thú nào nâng được' : loc.co === 'own' && !own.length ? 'Bạn chưa có linh thú nào' : 'Không có linh thú nào khớp'}</b><div class="muted">${loc.co === 'up' ? 'Kiếm thêm Thú Hồn và Hóa Hình Thạch rồi quay lại.' : loc.co === 'own' && !own.length ? 'Nhận quà của Vân Nhi hoặc triệu hồi tại Linh Thú Các.' : 'Bỏ bớt điều kiện lọc để xem thêm.'}</div>${loc.co === 'up' ? '<button class="btn" style="margin-top:8px" data-nguon="hon">Xem nơi kiếm</button>' : ''}</div>`}`;
  const lai = sel => { const y = pb.scrollTop; pBeast(pb); pb.scrollTop = y; if (sel) pb.querySelector(sel)?.focus({ preventScroll: true }); };
  pb.onclick = e => {
    const el = e.target.closest('button'); if (!el) return; const { a, id, nguon, loc: l } = el.dataset;
    if (id) return openPet(id);
    if (nguon) return openNguon(nguon);
    if (l) { const [k, v] = l.split(':'); loc[k] = k === 'co' || k === 'xep' ? v : loc[k] === v ? null : v; return lai(`[data-loc="${l}"]`); }
    if (a === 'loc') { loc.mo = !loc.mo; return lai('[data-a=loc]'); }
    if (a === 'boloc') { boLoc(); return lai('[data-a=loc]'); }
    if (a === 'chon') { boLoc(); loc.co = 'own'; lai(); return pb.querySelector('#pt-st').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }
    if (a === 'gift') { const r = claimPetGift(); if (r) X.toast(`Nhận ${BEAST_BY[r.id].n}`); X.render(); }
  };
}
const boLoc = () => Object.assign(loc, { co: 'all', r: null, el: null, ro: null });

// ======================================================================
// Bảng của một linh thú
// ======================================================================
/** thăng liền tới hết 5 sao của màu này hoặc hết nguyên liệu: { n: số sao, hon, da: tổng giá } */
function nhieuSao(id) {
  const o = S.beasts[id], r = { n: 0, hon: 0, da: 0 };
  for (let t = o.t; ; t++) { const x = buoc({ ...o, t }); if (x.v !== 'sao' || r.hon + x.hon > S.hon || r.da + x.da > S.da) break; r.n++; r.hon += x.hon; r.da += x.da; }
  return r;
}
/** đủ thì chỉ ghi giá; thiếu, hoặc ro, thì ghi đang có trên cần có */
const gia = (n, ro) => `<div class="pt-cost">${['hon', 'da', 'bac'].filter(c => n[c]).map(c => `<span class="${n.thieu.includes(c) ? 'thieu' : ''}" style="--c:${MAU[c]}">${ICON[c]}${ro || n.thieu.includes(c) ? `${TEN[c]} ${X.fmt(co(c))}/${X.fmt(n[c])}` : `${X.fmt(n[c])} ${TEN[c]}`}</span>`).join('')}${n.thieu.includes('lv') ? `<span class="thieu">Cấp nhân vật ${S.lv}/${n.lv}</span>` : ''}</div>`;
/** tỉ lệ lần này, lần thứ mấy, dải tỉ lệ từng lần tới lần chắc chắn */
function tiLe(o, n) {
  const ls = Array.from({ length: n.sure }, (_, i) => buoc({ ...o, f: i }).p);
  return `<div class="pt-ti"><span class="pt-p">${n.p}%</span><div>Tỉ lệ thành công lần này<div class="muted">${n.sure > 1 ? n.lan >= n.sure ? `Lần thử ${n.lan}, chắc chắn thành` : `Lần thử ${n.lan}, lần ${n.sure} chắc chắn` : 'Chắc chắn thành ngay lần đầu'}</div></div></div>
    ${n.sure > 1 ? `<div class="pt-lan" role="img" aria-label="Tỉ lệ từng lần: ${ls.map((p, i) => `lần ${i + 1} ${p}%`).join(', ')}">${ls.map((p, i) => `<i class="${i + 1 < n.lan ? 'hut' : i + 1 === n.lan ? 'nay' : ''} ${p === 100 ? 'chac' : ''}">${p}</i>`).join('')}</div>` : ''}
    ${n.p < 100 ? `<div class="pt-mat-hut">Nếu hụt: mất ${X.fmt(n.da)} Hóa Hình Thạch và ${X.fmt(n.bac)} Bạc. <em>Không mất sao, lần sau tỉ lệ ${buoc({ ...o, f: (o.f || 0) + 1 }).p}%.</em></div>` : ''}`;
}
/** xem: chặng màu đang xem; moi: số sao vừa thăng, để sáng lên */
export function openPet(id, xem, moi = 0) {
  const b = BEAST_BY[id], o = S.beasts[id], r = CRAR[b.r], t = o?.t || 0, c = changOf(t), n = o && petNext(id), h = o && hoanPet(id), ke = o && dauKe(o.n), len = n && n.v !== 'max';
  const v = xem ?? (n?.v === 'hoa' ? c + 1 : c), B = CHANG[v], tv = v === c ? t : v < c ? v * SAO + SAO : v * SAO + 1, nh = n?.v === 'sao' ? nhieuSao(id) : null, vat = len && n.thieu.find(x => x !== 'lv');
  const cH = Math.max(caoPet(b, t), caoPet(b, tv)), khung = innerHeight <= 520 ? 74 : innerWidth >= 700 ? 145 : 92, hinh = (q, ten) => { const k = changOf(q); return `<figure style="--c:${CHANG[k].c};--h:${Math.round(khung * caoPet(b, q) / cH)};--g:${k * 3}"><img src="${anh(b, k)}" alt=""><figcaption>${ten} · cao ${vn(caoPet(b, q), 2)} m</figcaption></figure>`; };
  const dt = v > c ? buoc({ t: v * SAO, f: 0 }) : null, y = $('mb').querySelector(`.pt-det[data-pet="${id}"]`) ? $('mb').scrollTop : 0;
  X.modal(`<div class="pt-det" data-pet="${id}"><div>
      <div class="pt-hd"><div class="tl">Độ hiếm ${hiemTag(b)} · ${ROLE_NAMES[b.ro]}${b.el ? ` · Hệ ${ELEM[b.el].n}` : ''}</div><h2>${hinhOf(b, c).n}</h2><div>${o ? `${sao(t, moi)} <span class="muted">${tenSao(t)}${c && hinhOf(b, c).n !== b.n ? ` · gốc ${b.n}` : ''}</span>` : '<span class="muted">Chưa sở hữu</span>'}</div></div>
      <div class="pt-san" style="--c:${B.c}">${v === c ? hinh(t, o ? 'Nay' : 'Lúc đầu') : hinh(t, o ? 'Nay' : 'Lúc đầu') + svg('<path d="M5 12h13M13 6l6 6-6 6"/>') + hinh(tv, `Sao ${B.n}`)}</div>
      <div class="pt-road" role="group" aria-label="Bốn hình theo màu sao">${CHANG.map((C, i) => `<button data-xem="${i}" class="${o && i <= c ? 'on' : ''} ${o && i === c ? 'now' : ''} ${i === v ? 'sel' : ''}" aria-pressed="${i === v}" aria-label="Hình sao ${C.n}" style="--c:${C.c}"><img src="${anh(b, i)}" alt=""><b>★★★★★</b>${i ? `Sao ${C.n}` : 'Sao thường'}</button>`).join('')}</div>
      <div class="pt-xem" style="--c:${B.c}"><b>${hinhOf(b, v).n}</b>${tv && caoPet(b, tv) > caoPet(b, 0) * 1.05 ? ` · to gấp ${vn(caoPet(b, tv) / caoPet(b, 0), 2)} lần lúc đầu` : ''}<br>Lúc ${tenSao(tv)}: ${beastStat(b, tv)}, mỗi đòn ${don(b, tv)} Công${dt ? `<div class="muted">Tiến hóa tới đây: đủ ${v > 1 ? tenSao(v * SAO) : '5 sao thường'}, cấp ${dt.lv}, ${dt.da} Hóa Hình Thạch, ${X.fmt(dt.bac)} Bạc, tỉ lệ lần đầu ${dt.p}%, chắc chắn ở lần ${dt.sure}</div>` : ''}</div>
    </div><div>
      ${len ? `<div class="card pt-buoc" style="margin-top:8px"><h3>${n.v === 'sao' ? `Thăng lên ${tenSao(t + 1)}` : `Tiến hóa sang sao ${CHANG[c + 1].n}`}</h3><div class="pt-doi">${n.v === 'hoa' ? `Biến thành <b style="color:${CHANG[c + 1].c}">${hinhOf(b, c + 1).n}</b><br>` : ''}<s>${beastStat(b, t)}, mỗi đòn ${don(b, t)}</s><br><b>${beastStat(b, t + 1)}, mỗi đòn ${don(b, t + 1)}</b></div>
        ${gia(n)}${n.v === 'hoa' ? tiLe(o, n) : `<div class="muted" style="margin-top:6px">Thăng sao luôn thành công. ${c < C_MAX ? `Đủ ${SAO} sao thì tiến hóa sang sao ${CHANG[c + 1].n}, đổi hẳn ngoại hình.` : `Đủ ${SAO} sao vàng là đạt đỉnh.`}</div>`}</div>` : o ? '<div class="card pt-buoc" style="margin-top:8px"><h3>Đã đạt đỉnh 5 sao vàng</h3><div class="muted">Linh thú này không còn sao để nâng.</div></div>'
        : '<div class="card pt-buoc" style="margin-top:8px"><h3>Chưa sở hữu</h3><div class="muted">Triệu hồi tại Linh Thú Các, rồi nâng sao để tiến hóa.</div></div>'}
      ${o ? `<div class="card pt-phu" style="margin:8px 0 0"><div class="muted">Sưu tập ${dauOf(o.n)}/6 dấu${ke ? `, ${o.n}/${ke} bản sao tới dấu sau` : ''}.</div>${h ? `<div class="row" style="margin-top:6px"><span class="muted grow">Hoàn nguyên để lấy lại ${Math.round(TRA * 100)}% nguyên liệu.</span><button class="btn ghost" data-a="hoan">Hoàn nguyên</button></div>` : ''}</div>` : ''}
    </div></div>
    <div class="acts pt-acts">${!o ? '<button class="btn gold" data-a="gacha">Đi triệu hồi</button>' : `${!len ? '' : vat ? `<button class="btn gold" data-a="tim" data-c="${vat}">Tìm ${TEN[vat]}<small>còn thiếu ${X.fmt(n[vat] - co(vat))}</small></button>` : n.thieu.length ? `<button class="btn gold" disabled>Cần cấp ${n.lv}</button>`
      : n.v === 'hoa' ? `<button class="btn gold" data-a="hoa">Tiến hóa<small>tỉ lệ ${n.p}%</small></button>` : `<button class="btn ${nh.n > 1 ? '' : 'gold'}" data-a="sao" data-n="1">Thăng 1 sao<small>${X.fmt(n.hon)} Thú Hồn</small></button>${nh.n > 1 ? `<button class="btn gold" data-a="sao" data-n="${nh.n}">Thăng ${nh.n} sao<small>${X.fmt(nh.hon)} Thú Hồn</small></button>` : ''}`}<button class="btn nho" data-a="team">${S.team.includes(id) ? 'Cho nghỉ' : 'Xuất chiến'}</button>`}<button class="btn ghost nho" data-a="close">Đóng</button></div>`, true);
  $('mb').scrollTop = y;
  $('mb').onclick = e => {
    const el = e.target.closest('button'); if (!el || el.disabled) return; const { a, xem: x } = el.dataset;
    if (x) { openPet(id, +x); return $('mb').querySelector(`[data-xem="${x}"]`).focus({ preventScroll: true }); }
    if (a === 'close') return X.closeModal();
    if (a === 'gacha') { X.closeModal(); return X.openPanel('gacha', 'beast'); }
    if (a === 'tim') return openNguon(el.dataset.c, id);
    if (a === 'hoan') return hoiHoan(id, h);
    if (a === 'hoa') return tienHoa(id);
    if (a === 'sao') { let d = 0; while (d < +el.dataset.n && starUp(id)) d++; if (!d) return; saveLocal(); X.toast(`${b.n} lên ${tenSao(S.beasts[id].t)}`); X.render(); return openPet(id, undefined, d); }
    if (a === 'team') { if (!toggleTeam(id)) return X.toast('Đã đầy ô xuất chiến. Cho một linh thú nghỉ trước.'); saveLocal(); X.render(); openPet(id, xem); }
  };
}
function hoiHoan(id, h) {
  const g = S.beasts[id].g || 0;
  X.modal(`<h2>Hoàn nguyên ${BEAST_BY[id].n}?</h2><p>Linh thú về ${g ? tenSao(g) : '0 sao'}. Bạn nhận lại ${Math.round(TRA * 100)}% nguyên liệu đã dùng: ${X.fmt(h.hon)} Thú Hồn và ${X.fmt(h.da)} Hóa Hình Thạch. Bạc không hoàn lại.</p><div class="acts"><button class="btn ghost" data-a="no">Hủy</button><button class="btn red" data-a="ok">Hoàn nguyên</button></div>`);
  $('mb').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'ok') { hoanNguyen(id); X.render(); } openPet(id); };
}

// ======================================================================
// Màn tiến hóa: kết quả đã có và đã lưu trước khi diễn, nên bỏ qua hay tắt máy giữa chừng không đổi gì
// ======================================================================
const DIEN = 1900, KEU = 450; // ms: độ dài màn diễn (chạm để bỏ qua), tiếng tiến hóa có đoạn dâng dài chừng này trước khi vỡ kết quả
let le = null, leT = 0, keuT = 0;
function dongLe(id) { clearTimeout(leT); clearTimeout(keuT); removeEventListener('keydown', chanPhim, true); le?.remove(); le = null; X.render(); openPet(id); }
// phím không được lọt xuống game khi màn tiến hóa đang mở
function chanPhim(e) { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); (le.querySelector('[data-a=xong]') || le).click(); } }
function tienHoa(id) {
  const b = BEAST_BY[id], t = S.beasts[id].t, c = changOf(t), p = petNext(id)?.p, v = hoaUp(id); if (!v) return;
  const C = CHANG[c + 1], w = q => Math.round(Math.max(48, 92 * caoPet(b, q) / caoPet(b, t + 1))), cu = hinhOf(b, c).n, moiTen = hinhOf(b, c + 1).n;
  if (!le) { le = document.createElement('div'); le.setAttribute('role', 'dialog'); le.setAttribute('aria-label', 'Tiến hóa linh thú'); le.tabIndex = -1; $('app').append(le); addEventListener('keydown', chanPhim, true); }
  le.className = 'pt-le tu'; le.style.setProperty('--c', C.c); le.style.setProperty('--t', DIEN + 'ms'); le.scrollTop = 0;
  le.innerHTML = `<div class="in"><div class="pt-tr"><i class="v"></i><i class="v"></i>${Array.from({ length: 14 }, (_, i) => `<i class="pt-hat" style="--a:${i * 360 / 14 + (i % 3) * 7}deg;--d:${(i * 5 % 14) / 14}"></i>`).join('')}<img src="${anh(b, c)}" alt="" style="--w:${w(t)}"></div>
    <div class="pt-kq" aria-live="polite"><h2>${cu} đang tiến hóa</h2><p>Sang sao ${C.n} · tỉ lệ ${p}%</p><p class="muted">Chạm để bỏ qua</p></div></div>`;
  le.focus({ preventScroll: true }); const moi = anh(b, c + 1); let hien = 0, daKeu = 0;
  const keu = () => { clearTimeout(keuT); if (!daKeu) { daKeu = 1; sfx(v.ok ? 'petBac' : 'petHut', 2 + c * 3); if (v.ok) vib('level'); } };
  const lo = () => {
    if (hien) return; hien = performance.now(); clearTimeout(leT); const n = petNext(id), du = !n.thieu.length;
    le.classList.replace('tu', v.ok ? 'ok' : 'hut'); if (v.ok) { const i = le.querySelector('img'); i.src = moi; i.style.setProperty('--w', w(t + 1)); }
    le.querySelector('.pt-kq').innerHTML = v.ok ? `<div class="pt-lon" style="font-size:32px">${moiTen}</div><h2 style="font-size:20px">Tiến hóa thành công</h2><p>${sao(t + 1, 1)}</p><p>Cao ${vn(caoPet(b, t), 2)} m lên <b>${vn(caoPet(b, t + 1), 2)} m</b></p><p>${beastStat(b, t)}<br><b>${beastStat(b, t + 1)}</b></p><div class="acts"><button class="btn gold" data-a="xong">Xong</button></div>`
      : `<h2>Tiến hóa hụt</h2><p>${cu} vẫn giữ ${tenSao(t)}.</p><p>Lần thử ${n.lan} có tỉ lệ <b style="color:var(--gold)">${n.p}%</b>${n.lan >= n.sure ? ', chắc chắn thành' : `, lần ${n.sure} chắc chắn thành`}.</p>${gia(n, 1).replace('pt-cost"', 'pt-cost" style="justify-content:center"')}<div class="acts"><button class="btn ghost" data-a="xong">Để sau</button>${du ? `<button class="btn gold" data-a="lai">Thử lại<small>tỉ lệ ${n.p}%</small></button>` : `<button class="btn gold" data-a="tim" data-c="${n.thieu.find(c => c !== 'lv')}">Tìm ${TEN[n.thieu.find(c => c !== 'lv')]}</button>`}</div>`;
    keu();
  };
  le.onclick = e => {
    if (!hien) return lo(); if (performance.now() - hien < 350) return; // chạm đúp để bỏ qua không được bấm nhầm nút vừa hiện
    const el = e.target.closest('button'), a = el?.dataset.a; if (a === 'xong') dongLe(id); else if (a === 'lai') tienHoa(id); else if (a === 'tim') { const c = el.dataset.c; dongLe(id); openNguon(c, id); }
  };
  clearTimeout(leT); if (calm()) lo(); else { leT = setTimeout(lo, DIEN); keuT = setTimeout(keu, DIEN - KEU); }
}

// ======================================================================
// Nguồn nguyên liệu: số lấy từ NGUON (bacpet.js), nút dẫn thẳng tới nơi kiếm
// ======================================================================
/** khoảng nhận được của một nguồn ngẫu nhiên, đo bằng chính luật rơi */
function khoang(f, c) { let a = Infinity, z = 0; for (let i = 0; i < 80; i++) { const v = f()[c]; a = Math.min(a, v); z = Math.max(z, v); } return a === z ? `${a}` : `${a} đến ${z}`; }
function nguonCua(c) {
  const zi = Math.min(ZONES.length, S.unlocked) - 1, di = DUNGEONS.findLastIndex(D => S.lv >= D.lv), mo = S.unlocked >= TOWER_UNLOCK, f = Math.min(topFloor(), bestFloor() + 1), t = tribute(), dn = NGUON.dangnhap()[c], sh = SHOP.find(x => x.k === (c === 'hon' ? 'hon' : 'hoahinh')), T = TEN[c];
  const thap = mo ? '' : `Hạ ${MOBS[ZONES[0].boss].n} để mở tháp`;
  if (c === 'bac') return [
    ['Yêu thú và yêu vương', `Vùng càng cao càng nhiều Bạc. Cao nhất đang mở: ${ZONES[zi].n}`, '', 'zone:' + zi, 'Bản đồ'],
    ['Cống phẩm tháp mỗi ngày', thap || (bestFloor() ? thapState().day === dayKey() ? 'Hôm nay đã nhận' : 'Hôm nay chưa nhận' : 'Qua tầng 1 để có cống phẩm'), bestFloor() ? `${X.fmt(t.silver)} Bạc mỗi ngày` : '', mo && 'thap:qua', 'Tháp'],
    ['Phân giải trang bị thừa', 'Mở Túi đồ, chọn món không dùng', '', 'tui', 'Túi đồ'],
  ];
  return [
    [`Yêu vương ${MOBS[ZONES[zi].boss].n}`, `${ZONES[zi].n}. ${S.bossKilled[zi] || c === 'hon' ? 'Đánh lại được nhiều lần' : 'Lần đầu hạ được nhiều hơn'}`, `${khoang(() => NGUON.boss(zi, !S.bossKilled[zi]), c)} ${T} mỗi lần hạ`, 'zone:' + zi, 'Bản đồ'],
    ['Tinh anh', 'Xuất hiện lẫn trong yêu thú mọi vùng', c === 'hon' ? `${khoang(NGUON.tinhanh, c)} Thú Hồn mỗi con` : '8% rơi 1 Hóa Hình Thạch', 'danh', 'Đi đánh'],
    ...(c === 'hon' ? [['Yêu thú thường', 'Mọi vùng, cứ đánh là có', '10% rơi 1 Thú Hồn', 'danh', 'Đi đánh']] : []),
    [di < 0 ? 'Bí Cảnh' : `Bí Cảnh ${DUNGEONS[di].n}`, di < 0 ? `Mở ở cấp ${DUNGEONS[0].lv}` : `Còn ${dunLeft()}/${DUN_FREE} lượt có thưởng hôm nay`, `${NGUON.bicanh(Math.max(0, di))[c]} ${T} mỗi lượt`, di >= 0 && 'dun:' + di, 'Bản đồ'],
    [`Trấn Yêu Tháp, tầng ${f}`, thap || (bestFloor() >= topFloor() ? 'Đã qua hết các tầng có thưởng lần đầu' : c === 'da' && !floorOf(f).boss ? 'Hóa Hình Thạch chỉ có ở tầng yêu vương' : 'Thưởng lần đầu qua tầng'), bestFloor() >= topFloor() ? '' : `${NGUON.thap(f, floorOf(f).boss)[c] || 'Không có'} ${T}`, mo && 'thap:thap', 'Tháp'],
    ['Cống phẩm tháp mỗi ngày', thap || (bestFloor() ? thapState().day === dayKey() ? 'Hôm nay đã nhận' : 'Hôm nay chưa nhận' : 'Qua tầng 1 để có cống phẩm'), bestFloor() ? `${t[c]} ${T} mỗi ngày` : '', mo && 'thap:qua', 'Tháp'],
    ...(sh ? [['Đổi Tháp Ấn', thap || `Đang có ${X.fmt(thapState().an)} Tháp Ấn, còn đổi được ${shopLeft(sh)} lần`, `${sh.n} giá ${sh.an} Tháp Ấn`, mo && 'thap:doi', 'Tháp']] : []),
    ['Điểm danh và bế quan', 'Tự nhận mỗi ngày và khi vắng mặt', `${dn} ${T} mỗi ngày, bế quan 8 giờ được ${NGUON.bequan(480)[c]}`],
    ...(c === 'hon' ? [['Triệu hồi trùng', 'Bản sao tự đổi thành Thú Hồn', `${HON_DUP.map((h, i) => `${CRAR[i].n} ${h}`).join(', ')}`, 'gacha', 'Triệu hồi']] : []),
  ];
}
export function openNguon(c = 'hon', ve = null) {
  const n = ve && petNext(ve), thieu = n && n[c] > co(c) ? n[c] - co(c) : 0;
  X.modal(`<div class="pt-nguon" style="--c:${MAU[c]}"><h2>Nơi kiếm ${TEN[c]}</h2>${thieu ? `<p style="margin:0 0 8px">${BEAST_BY[ve].n} còn thiếu <b style="color:${MAU[c]}">${X.fmt(thieu)}</b>.</p>` : ''}${mats(c, ['hon', 'da', 'bac'])}
    ${nguonCua(c).map(([t, d, so, di, nut]) => `<div class="card pt-ng"><div class="grow"><b>${t}</b>${so ? `<div class="n">${so}</div>` : ''}<div class="muted">${d}</div></div>${di ? `<button class="btn" data-di="${di}">${nut}</button>` : ''}</div>`).join('')}</div>
    <div class="acts pt-acts"><button class="btn ghost" data-a="ve">${ve ? 'Quay lại' : 'Đóng'}</button></div>`);
  $('mb').scrollTop = 0;
  $('mb').onclick = e => {
    const el = e.target.closest('button'); if (!el) return; const { a, di, nguon } = el.dataset;
    if (nguon) return openNguon(nguon, ve);
    if (a === 've') return ve ? openPet(ve) : X.closeModal();
    if (di) toi(...di.split(':'));
  };
}
function toi(noi, i) {
  X.closeModal();
  if (noi === 'thap') return openMap(i);
  if (noi === 'gacha') return X.openPanel('gacha', 'beast');
  if (noi === 'tui') return X.openPanel('char', 'bag');
  if (noi === 'danh') return X.closePanel ? X.closePanel() : $('px')?.click();
  X.openPanel('map'); const pb = $('pb'), el = noi === 'dun' ? pb.querySelector(`[data-dun="${i}"]`)?.closest('.card') : [...pb.querySelectorAll('.zone')].slice(-ZONES.length)[i];
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('pt-den'); }
}
