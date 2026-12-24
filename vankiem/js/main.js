// Vân Kiếm Lục — khởi động
import { yeuTick } from './yeuthu.js';
import { loadMap } from './world.js';
import { Game } from './game.js';
import { Net } from './net.js';
import { initUI, hudTick, toast, modal, closeModal, fmt } from './ui.js';
import { S, on, loadLocal, setState, saveLocal, gainExp, ensureDaily, gainMed, addPetMat } from './state.js';
import { NGUON } from './bacpet.js';
import { ZONES, MED } from './data.js';
import { initAudio, tick as audioTick } from './audio.js';
import { initGuide, guideTick } from './guide.js';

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
  accrue(); const a = S.away; if (!a || !S.name) return; const { mins, exp, silver, iron, qi } = a, pet = NGUON.bequan(mins), t = Math.round(mins), h = Math.floor(t / 60), m = t % 60;
  modal(`<h2>Bế quan tu luyện</h2><p>Bạn đã bế quan ${h ? h + ' giờ ' : ''}${m} phút tại ${(ZONES[a.z] || ZONES[0]).n}.</p>
    <div class="card"><div>Tu vi +${fmt(exp)}</div><div>Bạc +${fmt(silver)}</div><div>Tinh thiết +${iron}</div>${pet.hon ? `<div>Thú Hồn +${pet.hon}</div>` : ''}${pet.da ? `<div>Hóa Hình Thạch +${pet.da}</div>` : ''}<div>Chân nguyên +${fmt(qi)} (tọa thiền)</div></div>
    <p class="tip">Bế quan tối đa 8 giờ, hiệu quả bằng 40% so với tự tay trảm yêu.</p>
    <div class="acts"><button class="btn gold" data-a="ok">Xuất quan</button></div>`, false);
  $('mb').onclick = e => { if (e.target.dataset.a) { $('mb').onclick = null; S.away = null; gainExp(exp); S.silver += silver; S.iron += iron; addPetMat(pet); const up = gainMed(qi); saveLocal(); closeModal(); game.refreshPlayer(); if (up) toast(`Sinh Lực tăng ${up} tầng, đạt tầng ${S.med.t}`); } };
}

async function boot(data) {
  const local = loadLocal();
  const hot = data && data.S && typeof data.S.lv === 'number' ? data.S : null;
  if (hot && (!local || (hot.savedAt || 0) >= (local.savedAt || 0))) setState(hot);
  else if (local) setState(local);
  ensureDaily();

  try { await loadMap(Math.max(0, Math.min(S.zone, S.unlocked - 1))); } catch (e) { fail('Chưa tải được vùng đất đang chơi. Hãy kiểm tra mạng rồi mở lại game.'); return; }
  let game;
  try { game = new Game($('cv'), $('ov')); }
  catch (e) { fail('Trình duyệt này chưa bật WebGL nên không vẽ được thế giới 3D. Hãy thử Chrome, Edge, Firefox hoặc Safari bản mới.'); return; }
  const net = new Net(game);
  window.__vk = { game, net, S: () => S };
  initUI(game, net); initAudio(); initGuide(game);
  game.setQuality(S.set.quality); game.post.setStyle(S.set.style || 'vivid');
  game.startZone(Math.max(0, Math.min(S.zone, S.unlocked - 1)));

  let last = performance.now(), next = 0;
  const loop = now => {
    if (S.set.fps === 30) { if (now < next - 2) { requestAnimationFrame(loop); return; } next = Math.max(next + 1000 / 30, now); } // hẹn giờ cộng dồn để màn 60, 90, 120 Hz đều ra đúng 30
    const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now;
    if (real < 1) game.perfTick(real);
    try { game.update(dt); hudTick(dt); guideTick(dt); audioTick(game, dt); } catch (e) { console.error(e); }
    yeuTick(S.set.fps === 30 ? 6 : 3); // nặn dần yêu thú, mỗi khung một ít
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  $('load').style.display = 'none';
  setTimeout(async () => { for (let i = 1; i < S.unlocked; i++) await loadMap(i).catch(() => {}); }, 8000); // các map đã mở: tải mã sẵn lúc rảnh để dịch chuyển không phải chờ

  if (!S.name) {
    $('start').hidden = false;
    const go = () => {
      const v = $('nameIn').value.trim().slice(0, 16);
      if (!v) { $('nameIn').focus(); toast('Hãy đặt một đạo hiệu'); return; }
      S.name = v; saveLocal();
      $('start').hidden = true;
      game.canvas.focus();
      net.pushRank();
    };
    $('startBtn').onclick = go;
    $('nameIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  } else offline(game);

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
