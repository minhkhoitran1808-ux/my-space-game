// Vân Kiếm Lục — giao diện đột phá: màn chuẩn bị (Căn Cơ), thanh Đạo Tâm lúc độ kiếp, bảng kết quả
import { TRIB, PILLS, REALMS } from './data.js';
import { S, on, foundation, pillFor, maxedRealm, saveLocal, expNeed } from './state.js';
import { startTrib, tribBlock } from './trib.js';

const $ = id => document.getElementById(id);
let G, X, pots = 0;
const NAMES = ['Đợt một · Phong lôi', 'Đợt hai · Tử lôi', 'Đợt ba · Diệt thế lôi'];
const SAY = { perfect: 'Hoàn mỹ!', good: 'Đỡ được', miss: 'Trúng lôi!' };

export function initTribUi(x) {
  X = x; G = x.G;
  $('trb').onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t;
    if (a === 'x') return closeTribPrep();
    if (a === '+' || a === '-') { pots = Math.max(0, Math.min(TRIB.pot, S.potions, pots + (a === '+' ? 5 : -5))); return draw(); }
    if (a === 'auto') { S.set.tribAuto = !S.set.tribAuto; saveLocal(); return draw(); }
    if (a === 'calm') { S.set.calm = !S.set.calm; saveLocal(); return draw(); }
    if (a === 'med') { closeTribPrep(); return G.toggleMed(); }
    if (a === 'skill') { closeTribPrep(); return X.openPanel('skill'); }
    if (a === 'go') { const o = { pots, auto: S.set.tribAuto }; closeTribPrep(); startTrib(G, o); }
  };
  on('trib', T => { $('tbDots').innerHTML = T.list.map(s => `<i class="w${s.w}"></i>`).join(''); $('tbT').textContent = `Thiên kiếp ${REALMS[T.k + 1].n}`; $('tbMsg').className = ''; $('tbMsg').textContent = T.auto ? 'Đang tự hộ thể. Bạn vẫn có thể tự chạm.' : 'Chạm khi hai vòng khít nhau'; tribHud(T); });
  on('tribWave', T => { const m = $('tbW'); m.textContent = NAMES[T.wave]; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); });
  on('tribHit', ({ r, d, T }) => {
    const m = $('tbMsg'); m.className = ''; void m.offsetWidth; m.className = r + ' pop'; m.textContent = SAY[r] + (d ? ` −${Math.round(d)} Đạo Tâm` : '');
    $('tbDots').children[T.i - 1].classList.add(r);
  });
  on('tribEnd', T => { const m = $('tbMsg'); m.className = T.rs.win ? 'perfect pop' : 'miss pop'; m.textContent = T.rs.win ? 'Vượt kiếp thành công' : 'Đạo Tâm tan vỡ'; });
  on('tribDone', result);
}
export function closeTribPrep() { document.body.classList.remove('trb'); $('trb').hidden = true; }
export function openTribPrep() {
  pots = Math.min(pots, S.potions); document.body.classList.add('trb'); $('trb').hidden = false; draw(); $('trb').scrollTop = 0;
}
function draw() {
  const k = pillFor(), a = REALMS[k], b = REALMS[k + 1], F = foundation(pots), have = S.pills[k] > 0, mx = maxedRealm(), hp = Math.round(TRIB.hp0 + TRIB.hp1 * F.sum), why = tribBlock(G);
  const row = (n, v, m, sub, act) => `<div class="r ${v >= m ? 'ok' : ''}"><span class="ic">${v >= m ? '✓' : '•'}</span><div class="t"><b>${n}</b><small>${sub}</small><div class="pg"><i style="width:${v / m * 100}%"></i></div></div><em>${v}/${m}</em>${act || ''}</div>`;
  $('trb').innerHTML = `<div class="in"><header><b style="color:${a.c}">${a.n}</b><i></i><b style="color:${b.c}">${b.n}</b></header>
    <section class="src"><h3>Căn Cơ</h3>
      ${row('Tu vi viên mãn', mx ? F.exp : Math.floor(F.exp * Math.min(1, S.exp / expNeed(S.lv)) * 0.99), F.exp, mx ? 'Đã đầy' : 'Trảm yêu để đầy tu vi')}
      ${row('Tâm pháp', F.art, TRIB.art, `Tổng bậc 4 chiêu đang mang: ${F.artN}/${F.artMax}`, F.art < TRIB.art ? '<button class="btn sm" data-t="skill">Mở</button>' : '')}
      ${row('Sinh Lực', F.med, TRIB.med, `Tọa thiền tầng ${S.med.t}/${S.lv}`, F.med < TRIB.med ? '<button class="btn sm" data-t="med">Ngồi</button>' : '')}
      ${row('Đan hộ thân', F.pot, TRIB.pot, `Hồi Huyết Đan, đang có ${S.potions}`, `<span class="st"><button class="btn sm" data-t="-" aria-label="Bớt 5 viên" ${pots <= 0 ? 'disabled' : ''}>−</button><button class="btn sm" data-t="+" aria-label="Thêm 5 viên" ${pots >= Math.min(TRIB.pot, S.potions) ? 'disabled' : ''}>+</button></span>`)}
      ${F.kiep ? row('Ngộ ra từ kiếp trước', F.kiep, TRIB.kiep * TRIB.kiepMax, 'Mỗi lần thất bại giúp lần sau vững hơn') : ''}
    </section>
    <section class="mid"><svg viewBox="0 0 220 220" role="img" aria-label="Căn Cơ ${F.sum} trên 100">
      <g class="spin">${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 110 110)">${[0, 1, 2].map(j => { const y = 6 + j * 6, on = [7, 3, 5, 1, 0, 4, 2, 6][i] >> j & 1; return on ? `<path d="M97 ${y}h26"/>` : `<path d="M97 ${y}h11M112 ${y}h11"/>`; }).join('')}</g>`).join('')}</g>
      <circle cx="110" cy="110" r="78" class="bg" transform="rotate(-90 110 110)"/><circle cx="110" cy="110" r="78" class="fg" stroke-dasharray="${2 * Math.PI * 78 * F.sum / 100} 999" transform="rotate(-90 110 110)"/>
      <text x="110" y="112" class="n">${F.sum}</text><text x="110" y="136" class="s">Căn Cơ</text></svg>
      <p>Đạo Tâm <b>${hp}</b> · Thiên kiếp <b>${TRIB.n[k]} tia</b></p></section>
    <section class="sd"><h3>Vật phẩm</h3><div class="r ${have ? 'ok' : 'no'}"><span class="ic">${have ? '✓' : '✕'}</span><div class="t"><b>${PILLS[k]}</b><small>${have ? `Đang có ${S.pills[k]}. Chỉ mất khi thành công.` : 'Rơi từ yêu vương của vùng'}</small></div></div>
      <h3>Tùy chọn</h3>
      <button class="tg ${S.set.tribAuto ? 'on' : ''}" data-t="auto" aria-pressed="${!!S.set.tribAuto}"><i></i><span><b>Tự hộ thể</b><small>Tự đỡ phần lớn thiên lôi, không cần canh nhịp</small></span></button>
      <button class="tg ${S.set.calm ? 'on' : ''}" data-t="calm" aria-pressed="${!!S.set.calm}"><i></i><span><b>Giảm chớp sáng</b><small>Sét dịu hơn, không rung màn hình</small></span></button>
      <p class="rk">Thất bại: giữ nguyên đan đột phá, mất ${TRIB.loss * 100}% tu vi${pots ? ` và ${pots} Hồi Huyết Đan` : ''}. Lần sau được thêm Căn Cơ.</p></section>
    <footer><button class="btn ghost" data-t="x">Để sau</button><button class="btn gold" data-t="go" ${why ? 'disabled' : ''}>${why ? why : 'Nghịch Thiên Đột Phá'}</button></footer></div>`;
}
let sig = '';
export function tribHud(T) {
  const s = Math.ceil(T.hp) + '/' + Math.round(T.max); if (s === sig) return; sig = s;
  $('tbHp').style.width = T.hp / T.max * 100 + '%'; $('tbHp').className = T.hp / T.max < 0.35 ? 'low' : ''; $('tbN').textContent = `Đạo Tâm ${s}`;
}
function result(T) {
  const r = T.rs, c = T.cnt, f = X.fmt, L = (n, k) => `<div class="cmp"><span>${n}</span><b>${f(r.a[k])}</b><i>→</i><b class="up">${f(r.b[k])}</b></div>`;
  const rec = `<p class="muted">Hoàn mỹ ${c.perfect} · Đỡ được ${c.good} · Trúng ${c.miss} · Đạo Tâm còn ${Math.round(T.hp)}/${Math.round(T.max)}</p>`;
  const F = foundation(0), weak = [['med', TRIB.med - F.med], ['skill', TRIB.art - F.art]].sort((a, b) => b[1] - a[1])[0];
  X.modal(r.win ? `<h2 style="color:${r.c}">${r.to}</h2><p>Vượt kiếp thành công, bước vào cảnh giới mới.</p>${rec}<div class="card">${L('Lực chiến', 'cp')}${L('Công', 'atk')}${L('Sinh lực', 'hp')}${L('Phòng', 'def')}</div><div class="acts"><button class="btn gold" data-r="ok">Xuất quan</button></div>`
    : `<h2 style="color:#ff9a8a">Độ kiếp thất bại</h2><p>${r.pill} vẫn còn nguyên. Tu vi giảm ${TRIB.loss * 100}%.</p>${rec}<div class="card">Lần sau được thêm <b style="color:var(--gold)">${Math.min(TRIB.kiepMax, S.kiep) * TRIB.kiep}</b> Căn Cơ.${weak[1] > 3 ? ` Chỗ còn thiếu nhiều nhất: <b>${weak[0] === 'med' ? 'Sinh Lực (tọa thiền)' : 'Tâm pháp'}</b>.` : ''}</div><div class="acts">${weak[1] > 3 ? `<button class="btn gold" data-r="${weak[0]}">${weak[0] === 'med' ? 'Ngồi thiền' : 'Mở Tâm pháp'}</button>` : ''}<button class="btn ghost" data-r="ok">Đóng</button></div>`, false);
  $('mb').onclick = e => { const a = e.target.closest('[data-r]')?.dataset.r; if (!a) return; X.closeModal(); if (a === 'med') G.toggleMed(); else if (a === 'skill') X.openPanel('skill'); };
}
