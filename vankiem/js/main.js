// Vân Kiếm Lục — khởi động
import { yeuGeo } from './yeuthu.js';
import { Game } from './game.js';
import { Net } from './net.js';
import { initUI, hudTick, toast, modal, closeModal, fmt } from './ui.js';
import { S, on, loadLocal, setState, saveLocal, gainExp, ensureDaily, gainMed } from './state.js';
import { ZONES, MED } from './data.js';
import { initAudio, tick as audioTick } from './audio.js';

const $ = id => document.getElementById(id);

function fail(msg) {
  const l = $('load');
  l.style.display = 'grid';
  l.innerHTML = `<div style="max-width:480px;text-align:center;padding:20px;font:500 16px 'Be Vietnam Pro',sans-serif;color:#f3efe4"><h2 style="font-family:'Noto Serif';color:#e6c068">Không khởi động được</h2><p></p></div>`;
  l.querySelector('p').textContent = msg;
}

// tính thưởng vắng mặt rồi cất ngay vào bản lưu; thoát game lúc chưa bấm nhận thì lần sau vẫn còn, dồn tối đa 8 giờ
function accrue() {
  const old = S.away, mins = Math.min(480 - (old?.mins || 0), (Date.now() - (S.lastSeen || Date.now())) / 60000);
  if (!S.name || mins < 5) return;
  const Z = ZONES[S.zone], L = Math.max(Z.lv[0], Math.min(Z.lv[1], S.lv));
  const kills = mins * 8;
  const exp = Math.round(kills * (8 + 3 * L) * 0.4), silver = Math.round(kills * (3 + 1.5 * L) * 0.4), iron = Math.floor(mins / 10);
  const qi = Math.round(mins * 60 * MED.rate * MED.offline);
  S.away = { mins: mins + (old?.mins || 0), z: S.zone, exp: exp + (old?.exp || 0), silver: silver + (old?.silver || 0), iron: iron + (old?.iron || 0), qi: qi + (old?.qi || 0) }; saveLocal();
}
function offline(game) {
  accrue(); const a = S.away; if (!a || !S.name) return; const { mins, exp, silver, iron, qi } = a, t = Math.round(mins), h = Math.floor(t / 60), m = t % 60;
  modal(`<h2>Bế quan tu luyện</h2><p>Bạn đã bế quan ${h ? h + ' giờ ' : ''}${m} phút tại ${(ZONES[a.z] || ZONES[0]).n}.</p>
    <div class="card"><div>Tu vi +${fmt(exp)}</div><div>Bạc +${fmt(silver)}</div><div>Tinh thiết +${iron}</div><div>Chân nguyên +${fmt(qi)} (tọa thiền)</div></div>
    <p class="tip">Bế quan tối đa 8 giờ, hiệu quả bằng 40% so với tự tay trảm yêu.</p>
    <div class="acts"><button class="btn gold" data-a="ok">Xuất quan</button></div>`, false);
  $('mb').onclick = e => { if (e.target.dataset.a) { $('mb').onclick = null; S.away = null; gainExp(exp); S.silver += silver; S.iron += iron; const up = gainMed(qi); saveLocal(); closeModal(); game.refreshPlayer(); if (up) toast(`Sinh Lực tăng ${up} tầng, đạt tầng ${S.med.t}`); } };
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function tutorial() {
  if (S.tutorial) return;
  S.tutorial = 1; saveLocal();
  modal(`<h2>Nhập môn</h2>
    <p>Chào ${S.name ? esc(S.name) : 'đạo hữu'}. Thanh Vân Cốc đầy yêu thú, hãy luyện kiếm tại đây.</p>
    <div class="card" style="font-size:14px">
      <div><b>Di chuyển:</b> WASD, hoặc chạm nửa trái màn hình trên điện thoại.</div>
      <div><b>Chém:</b> chuột trái hoặc nút đỏ lớn, mỗi lần bấm một nhát: quét trái sang phải, quét phải sang trái, rồi đâm tới lao người đánh bật địch.</div>
      <div><b>Xoay camera:</b> kéo chuột hoặc vuốt nửa phải màn hình.</div>
      <div><b>Lướt né:</b> Space. Lúc lướt bạn không bị trúng đòn: né trúng thì tăng bậc <b>Né Đòn</b>. Bậc càng cao, vòng đỏ báo chiêu hiện càng sớm. Yếu hơn con quái thì không hiện gì, phải nhìn tư thế của nó.</div>
      <div><b>Chiêu thức:</b> 1–4, tốn linh lực (thanh xanh). Mỗi chiêu mang một hệ và để lại dấu trên quái. Chiêu khác hệ đánh vào dấu sẽ <b>kích nổ phản ứng</b>, tích Khí tổ hợp (thanh vàng) cho <b>Tuyệt kỹ</b> (R).</div>
      <div><b>Chiêu nối:</b> khi một nút chiêu sáng viền vàng, bấm ngay để ra chiêu nối, không tốn hồi chiêu. Xem bảng <b>Tâm pháp</b>.</div>
      <div><b>Tự động:</b> phím T hoặc nút Tự động để treo máy cày cấp.</div>
    </div>
    <p>Bạn có sẵn 1.600 Linh thạch và 10 vé Thần Binh: mở <b>Triệu hồi</b> để rước linh thú và thần binh đầu tiên.</p>
    <div class="acts"><button class="btn gold" data-a="ok">Bắt đầu</button></div>`, false);
  $('mb').onclick = e => { if (e.target.dataset.a) closeModal(); };
}

function boot(data) {
  const local = loadLocal();
  const hot = data && data.S && typeof data.S.lv === 'number' ? data.S : null;
  if (hot && (!local || (hot.savedAt || 0) >= (local.savedAt || 0))) setState(hot);
  else if (local) setState(local);
  ensureDaily();

  let game;
  try { game = new Game($('cv'), $('ov')); }
  catch (e) { fail('Trình duyệt này chưa bật WebGL nên không vẽ được thế giới 3D. Hãy thử Chrome, Edge, Firefox hoặc Safari bản mới.'); return; }
  const net = new Net(game);
  window.__vk = { game, net, S: () => S };
  initUI(game, net); initAudio();
  game.setQuality(S.set.quality); game.post.setStyle(S.set.style || 'vivid');
  game.startZone(Math.max(0, Math.min(S.zone, S.unlocked - 1)));

  let last = performance.now();
  const loop = now => {
    const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now;
    if (real < 1) game.perfTick(real);
    try { game.update(dt); hudTick(dt); audioTick(game, dt); } catch (e) { console.error(e); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  $('load').style.display = 'none';
  { const L = S.zone === 1 ? ['homau', 'hung'] : S.unlocked > 1 ? ['hung', 'ho', 'chu', 'gia', 'homau'] : ['hung'], next = () => (window.requestIdleCallback || setTimeout)(() => { yeuGeo(L.shift()); if (L.length) setTimeout(next, 900); }); setTimeout(next, 2500); } // nặn sẵn yêu vương và yêu thú khu sau, từng con một lúc máy rảnh, để khi gặp không khựng

  const begin = () => { offline(game); if (!$('modal').classList.contains('open')) tutorial(); };
  if (!S.name) {
    $('start').hidden = false;
    const go = () => {
      const v = $('nameIn').value.trim().slice(0, 16);
      if (!v) { $('nameIn').focus(); toast('Hãy đặt một đạo hiệu'); return; }
      S.name = v; saveLocal();
      $('start').hidden = true;
      game.canvas.focus();
      tutorial();
      net.pushRank();
    };
    $('startBtn').onclick = go;
    $('nameIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  } else begin();

  // tải tiến trình từ tài khoản: dựng lại nhân vật & khu, bỏ màn đặt tên nếu tài khoản đã có tên
  on('cloudLoaded', () => { if (S.name && !$('start').hidden) { $('start').hidden = true; } game.startZone(Math.max(0, Math.min(S.zone, S.unlocked - 1))); });
  net.init();
  setInterval(() => { saveLocal(); net.cloudSave(); }, 20000);
  addEventListener('visibilitychange', () => { if (document.hidden) { saveLocal(); net.cloudSave(true); } });
  addEventListener('pagehide', () => saveLocal());
  window.claude?.hot?.snapshot?.(() => ({ S }));
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
