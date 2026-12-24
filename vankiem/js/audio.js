// Vân Kiếm Lục — âm thanh & rung. Mọi âm đều tổng hợp bằng Web Audio (không cần tệp âm thanh).
// sfx(tên, tham số) phát hiệu ứng; vib(kiểu) rung máy; tick(game, dt) điều khiển nhạc nền ngũ cung theo khu & giao chiến.
import { S, on } from './state.js';
import { heCua } from './luc.js';

let ctx = null, master, sfxBus, musBus, verb, noiseBuf;
const last = {};
let voices = 0;

const vol = () => ({ s: S?.set?.sfx ?? 0.8, m: S?.set?.mus ?? 0.5 });

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.connect(master);
  // vang: xung đáp ứng tạo từ nhiễu tắt dần 2,2 giây
  verb = ctx.createConvolver();
  const L = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
  verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.32; verb.connect(vg); vg.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  applyVol();
}
export function applyVol() {
  if (!ctx) return;
  const v = vol();
  sfxBus.gain.setTargetAtTime(v.s * v.s, ctx.currentTime, 0.05);
  musBus.gain.setTargetAtTime(v.m * v.m * 0.8, ctx.currentTime, 0.2);
}

// ---------- khối dựng âm ----------
function out(node, bus, wet) { node.connect(bus); if (wet) { const g = ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(verb); } }
function tone(t, o) {
  const os = ctx.createOscillator(), g = ctx.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
  if (o.fEnd) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.fEnd), t + (o.slide || o.dur));
  if (o.det) os.detune.value = o.det;
  const a = o.a ?? 0.004, pk = o.g ?? 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  let n = g;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); n = f; }
  os.connect(g); out(n, o.bus || sfxBus, o.wet);
  os.start(t); os.stop(t + o.dur + 0.05);
}
function noise(t, o) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q ?? 1.2;
  f.frequency.setValueAtTime(o.f, t); if (o.fEnd) f.frequency.exponentialRampToValueAtTime(o.fEnd, t + o.dur);
  const g = ctx.createGain(), a = o.a ?? 0.01, pk = o.g ?? 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  s.connect(f); f.connect(g); out(g, o.bus || sfxBus, o.wet);
  s.start(t, Math.random() * 0.5); s.stop(t + o.dur + 0.05);
}
const gong = (t, f, dur, g = 0.25, bus) => { for (const [m, k] of [[1, 1], [1.48, 0.6], [2.09, 0.45], [2.76, 0.3], [3.9, 0.15]]) tone(t, { f: f * m, fEnd: f * m * 0.985, dur: dur * (1.1 - m * 0.12), g: g * k, a: 0.006, wet: 0.6, bus }); };
const chime = (t, fs, g = 0.12, gap = 0.04, dur = 0.7) => fs.forEach((f, i) => tone(t + i * gap, { f, dur, g, wet: 0.5 }));
const boom = (t, g = 0.7, dur = 0.5) => { tone(t, { f: 140, fEnd: 34, dur, g }); noise(t, { ft: 'lowpass', f: 1200, fEnd: 200, dur: dur * 0.7, g: g * 0.6, q: 0.7 }); };

const ELS = {
  kiem: t => { noise(t, { f: 1800, fEnd: 4200, dur: 0.18, g: 0.25, q: 2 }); chime(t + 0.03, [880, 1323, 2210], 0.09, 0.015, 0.6); },
  loi: t => { for (let i = 0; i < 7; i++) noise(t + Math.random() * 0.25, { ft: 'highpass', f: 2500 + Math.random() * 3000, dur: 0.03 + Math.random() * 0.04, g: 0.35, a: 0.001 }); tone(t, { type: 'square', f: 95, fEnd: 50, dur: 0.25, g: 0.12, lp: 900 }); },
  bang: t => { chime(t, [1568, 2093, 2637, 3136], 0.08, 0.045, 0.8); noise(t, { ft: 'highpass', f: 6000, dur: 0.3, g: 0.08 }); },
  hoa: t => { noise(t, { ft: 'lowpass', f: 350, fEnd: 1600, dur: 0.5, g: 0.5, q: 0.8, a: 0.05 }); tone(t, { f: 75, fEnd: 40, dur: 0.45, g: 0.3 }); },
  phong: t => { noise(t, { f: 380, fEnd: 2400, dur: 0.34, g: 0.75, q: 1.4, a: 0.05 }); noise(t + 0.2, { f: 2400, fEnd: 500, dur: 0.38, g: 0.45, q: 1.4 }); },
};

const SFX = {
  swing: (t, c) => c === 3
    ? (noise(t, { f: 1400, fEnd: 5200, dur: 0.16, g: 0.95, q: 0.9, a: 0.004 }), noise(t, { ft: 'lowpass', f: 600, dur: 0.12, g: 0.4, q: 0.7 }), tone(t + 0.02, { type: 'triangle', f: 1500, fEnd: 700, dur: 0.14, g: 0.12 }))
    : (noise(t, { f: c === 2 ? 3000 : 800, fEnd: c === 2 ? 800 : 3000, dur: 0.19, g: 0.8, q: 0.9, a: 0.012 }), noise(t, { ft: 'lowpass', f: 500, dur: 0.14, g: 0.25, q: 0.7, a: 0.02 })),
  hit: (t, crit) => {
    tone(t, { f: 190, fEnd: 60, dur: 0.12, g: 0.45 }); noise(t, { ft: 'lowpass', f: 2600, dur: 0.06, g: 0.3, a: 0.001 });
    if (crit) { tone(t, { type: 'square', f: 1500, fEnd: 950, dur: 0.09, g: 0.07, lp: 4000 }); chime(t + 0.01, [2349, 3136], 0.06, 0.02, 0.35); }
  },
  hurt: t => { tone(t, { type: 'sawtooth', f: 230, fEnd: 110, dur: 0.16, g: 0.16, lp: 1200 }); noise(t, { ft: 'lowpass', f: 900, dur: 0.1, g: 0.25 }); },
  dodge: t => noise(t, { f: 450, fEnd: 2400, dur: 0.24, g: 0.6, q: 1, a: 0.03 }),
  perfect: t => { noise(t, { f: 3000, fEnd: 600, dur: 0.3, g: 0.2, q: 2 }); chime(t + 0.05, [1319, 1760, 2637, 3520], 0.1, 0.06, 0.9); },
  cast: (t, el) => (ELS[el] || ELS.kiem)(t),
  // tiếng riêng của từng chiêu, theo mã chiêu; chưa có thì dùng tiếng theo hệ
  chieu: (t, id) => { const el = heCua(id), k = id.split(':')[0]; k === 'ult' ? SFX.ult(t, el) : k === 'guard' ? SFX.guard(t) : k === 'link' ? SFX.link(t, el) : SFX.cast(t, el); },
  // trúng đòn: el hệ (có thể trống), w hệ số đòn (đánh thường khoảng 1, chiêu nặng 3 trở lên)
  trung: (t, { el, crit, w } = {}) => SFX.hit(t, crit),
  link: (t, el) => { (ELS[el] || ELS.kiem)(t); chime(t + 0.05, [1047, 1568], 0.08, 0.05, 0.5); },
  react: (t, el) => { boom(t, 0.6, 0.55); (ELS[el] || ELS.kiem)(t + 0.02); },
  ult: (t, el) => { tone(t, { type: 'sawtooth', f: 180, fEnd: 900, dur: 0.6, g: 0.12, lp: 2200, a: 0.3 }); boom(t + 0.55, 0.65, 0.8); gong(t + 0.55, 98, 2.6, 0.16); (ELS[el] || ELS.kiem)(t + 0.6); },
  guard: t => { tone(t, { f: 330, fEnd: 660, dur: 0.45, g: 0.15, a: 0.05, wet: 0.5 }); chime(t + 0.1, [988, 1319], 0.08, 0.08, 0.7); },
  shield: t => { tone(t, { type: 'triangle', f: 220, fEnd: 440, dur: 0.6, g: 0.18, a: 0.1, wet: 0.5 }); },
  shieldBreak: t => { noise(t, { ft: 'highpass', f: 2800, dur: 0.45, g: 0.45, a: 0.001 }); chime(t, [2093, 2794, 3520, 2349, 3951], 0.06, 0.025, 0.6); boom(t, 0.45, 0.6); },
  kill: t => tone(t, { f: 520, fEnd: 980, dur: 0.07, g: 0.07 }),
  bossKill: t => { boom(t, 0.7, 1.1); gong(t, 73, 3.2, 0.2); },
  boss: t => { gong(t, 65, 3, 0.28); tone(t, { type: 'sawtooth', f: 55, fEnd: 48, dur: 1.4, g: 0.12, lp: 300, a: 0.3 }); },
  loot: t => chime(t, [1319, 1760], 0.07, 0.07, 0.3),
  potion: t => { for (let i = 0; i < 3; i++) tone(t + i * 0.06, { f: 400 + i * 120, fEnd: 800 + i * 200, dur: 0.07, g: 0.08 }); },
  level: t => { [523, 587, 659, 784, 880, 1047].forEach((f, i) => tone(t + i * 0.07, { type: 'triangle', f, dur: 0.5, g: 0.1, wet: 0.5 })); chime(t + 0.45, [1047, 1319, 1568], 0.08, 0, 1.2); },
  thunder: t => { noise(t, { ft: 'lowpass', f: 600, fEnd: 120, dur: 1.8, g: 0.7, q: 0.6, a: 0.02 }); for (let i = 0; i < 5; i++) noise(t + i * 0.09, { ft: 'highpass', f: 3000, dur: 0.05, g: 0.3, a: 0.001 }); gong(t + 0.3, 82, 3, 0.2); },
  click: t => tone(t, { f: 680, fEnd: 520, dur: 0.045, g: 0.06 }),
  open: t => noise(t, { f: 1200, fEnd: 2400, dur: 0.12, g: 0.07, q: 2 }),
  gacha: (t, r) => { const top = [[784, 988], [988, 1319, 1568], [1047, 1319, 1568, 2093], [1047, 1319, 1568, 2093, 2637]][Math.max(0, Math.min(3, r))]; chime(t, top, 0.09, 0.07, 1.1); if (r >= 2) gong(t + 0.2, r >= 3 ? 110 : 147, 2.4, 0.15); if (r >= 3) boom(t + 0.2, 0.4, 0.7); },
  tick: (t, n) => n > 0 ? tone(t, { type: 'triangle', f: 880, dur: 0.08, g: 0.12 }) : gong(t, 196, 1.6, 0.22),
  an: (t, k = 0) => { const f = 392 * 2 ** (k / 12); tone(t, { f, dur: 0.9, g: 0.2, wet: 0.6 }); tone(t, { type: 'triangle', f: f * 2, dur: 0.4, g: 0.07, wet: 0.5 }); },
  win: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.12, { type: 'triangle', f, dur: 0.7, g: 0.12, wet: 0.5 })),
  lose: t => [392, 349, 294, 262].forEach((f, i) => tone(t + i * 0.16, { type: 'triangle', f, dur: 0.7, g: 0.1, wet: 0.5 })),
  // tiếng yêu thú
  whoosh: t => noise(t, { f: 700, fEnd: 2600, dur: 0.2, g: 0.5, q: 0.9, a: 0.02 }),
  hop: t => { noise(t, { ft: 'lowpass', f: 700, dur: 0.12, g: 0.3 }); tone(t, { f: 210, fEnd: 420, dur: 0.12, g: 0.09 }); },
  root: t => { noise(t, { ft: 'lowpass', f: 420, fEnd: 160, dur: 0.45, g: 0.6, q: 0.8 }); for (let i = 0; i < 5; i++) noise(t + Math.random() * 0.25, { f: 1500 + Math.random() * 1500, dur: 0.03, g: 0.22, a: 0.001, q: 3 }); },
  slam: (t, k = 1) => boom(t, 0.55 * k, 0.6 * k),
  growl: (t, k = 1) => { for (let i = 0; i < 9; i++) tone(t + i * 0.045, { type: 'sawtooth', f: (92 + (i % 2) * 14) * k, fEnd: 70 * k, dur: 0.07, g: 0.1, lp: 520 }); noise(t, { ft: 'lowpass', f: 380, dur: 0.42, g: 0.22, a: 0.08 }); },
  roar: (t, k = 1) => { for (const [f, d] of [[105, 0], [109, 14], [157, -9]]) tone(t, { type: 'sawtooth', f: f * k, fEnd: 48 * k, dur: 1.25, g: 0.13, a: 0.12, lp: 900, det: d, wet: 0.5 }); noise(t, { f: 620, fEnd: 220, dur: 1.2, g: 0.6, a: 0.1, q: 0.7, wet: 0.5 }); },
  howl: t => { for (const [d, g] of [[0, 0.13], [0.28, 0.07]]) { tone(t + d, { type: 'triangle', f: 270, fEnd: 560, slide: 0.35, dur: 0.5, g, a: 0.12, wet: 0.7 }); tone(t + d + 0.38, { type: 'triangle', f: 560, fEnd: 390, dur: 1.1, g, a: 0.08, wet: 0.7 }); } },
  learn: t => chime(t, [784, 1047, 1319, 1568], 0.08, 0.09, 1),
};
const GAP = { hit: 0.045, trung: 0.045, swing: 0.03, kill: 0.04, loot: 0.12, react: 0.09, click: 0.03, cast: 0.05, hurt: 0.08, shieldBreak: 0.3, boss: 1, growl: 0.5, roar: 0.8, howl: 1.2, root: 0.12, slam: 0.15, whoosh: 0.06, hop: 0.1 };

export function sfx(k, a) {
  if (!ctx || ctx.state !== 'running' || !SFX[k] || vol().s <= 0) return;
  const now = ctx.currentTime;
  if (now - (last[k] ?? -9) < (GAP[k] ?? 0.02)) return;
  if (voices > 28 && !['react', 'ult', 'chieu', 'bossKill', 'level', 'gacha', 'shieldBreak'].includes(k)) return;
  last[k] = now; voices++; setTimeout(() => voices--, 400);
  try { SFX[k](now + 0.03, a); } catch (e) { }
}

// ---------- rung ----------
let vibT = 0;
const VIB = { hit: 10, crit: 22, hurt: 35, react: 45, perfect: [18, 40, 18], ult: [30, 40, 90], shieldBreak: 70, bossKill: [60, 50, 160], level: [25, 60, 25], gacha: [40, 60, 40, 60, 140], dodge: 8 };
export function vib(k) {
  if (S?.set?.vib === false) return;
  const p = VIB[k] ?? k; if (!p) return;
  const now = performance.now(); if (now - vibT < 70) return; vibT = now;
  const H = window.Capacitor?.Plugins?.Haptics;
  try {
    if (H && typeof p === 'number') {
      if (p <= 12) H.impact({ style: 'LIGHT' }); else if (p <= 25) H.impact({ style: 'MEDIUM' }); else if (p <= 40) H.impact({ style: 'HEAVY' }); else H.vibrate({ duration: p });
    } else if (H && Array.isArray(p)) { let t = 0; p.forEach((d, i) => { if (i % 2 === 0) setTimeout(() => H.vibrate({ duration: d }), t); t += d; }); }
    else navigator.vibrate?.(p);
  } catch (e) { }
}

// ---------- nhạc nền: đàn tranh ngũ cung + nền trầm + trống trận ----------
const SCALES = [
  { root: 146.8, sc: [0, 2, 4, 7, 9], bpm: 76 },   // Thanh Vân Cốc: cung chủy sáng
  { root: 130.8, sc: [0, 3, 5, 7, 10], bpm: 80 },  // Huyết Phong Lâm: vũ điệu buồn
  { root: 164.8, sc: [0, 2, 4, 7, 9], bpm: 66 },   // Hàn Băng Nguyên: cao, thưa
  { root: 110.0, sc: [0, 3, 5, 7, 10], bpm: 88 },  // Hỏa Diệm Sơn: trầm, gấp
  { root: 123.5, sc: [0, 1, 5, 7, 8], bpm: 70 },   // U Minh Cổ Mộ: âm giai u tối
  { root: 174.6, sc: [0, 2, 4, 7, 9], bpm: 72 },   // Thiên Không Đảo: thoáng đãng
  { root: 155.6, sc: [0, 2, 5, 7, 9], bpm: 68 },   // Thương Hải Long Cung: chậm, dập dềnh
  { root: 146.8, sc: [0, 1, 4, 5, 7, 8], bpm: 78 }, // Vạn Lý Hoàng Sa: âm giai sa mạc, nhịp chân lạc đà
];
const TOWER = { root: 116.5, sc: [0, 3, 5, 6, 10], bpm: 92 };
const M = { next: 0, step: 0, deg: 2, pad: null, key: null, mood: 'calm', moodT: 0, scanT: 0 };
const freq = (Z, deg) => { const o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5; return Z.root * Math.pow(2, o + Z.sc[i] / 12); };

function pluck(t, f, g = 0.1) {
  // đàn tranh: tam giác tắt nhanh + lọc thấp khép dần + luyến xuống nhẹ
  const os = ctx.createOscillator(), os2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), gn = ctx.createGain();
  os.type = 'triangle'; os2.type = 'sawtooth'; os.frequency.setValueAtTime(f * 1.012, t); os.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  os2.frequency.value = f; os2.detune.value = 4;
  const g2 = ctx.createGain(); g2.gain.value = 0.25; os2.connect(g2); g2.connect(lp);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.9);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  os.connect(lp); lp.connect(gn); out(gn, musBus, 0.55);
  os.start(t); os2.start(t); os.stop(t + 1.7); os2.stop(t + 1.7);
}
function drum(t, g = 0.35, f = 78) { tone(t, { f, fEnd: 42, dur: 0.45, g, bus: musBus }); noise(t, { ft: 'lowpass', f: 500, dur: 0.12, g: g * 0.5, bus: musBus }); }
function setPad(Z, mood) {
  const key = Z.root + mood;
  if (M.key === key) return; M.key = key;
  const t = ctx.currentTime;
  if (M.pad) { const old = M.pad; old.g.gain.setTargetAtTime(0.0001, t, 0.8); setTimeout(() => old.os.forEach(o => o.stop()), 4000); }
  const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(mood === 'boss' ? 0.07 : 0.045, t, 1.2);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = mood === 'boss' ? 420 : 650; lp.connect(g); out(g, musBus, 0.4);
  const fs = mood === 'boss' ? [Z.root / 2, Z.root / 2 * Math.pow(2, 6 / 12), Z.root] : [Z.root / 2, Z.root * 0.75, Z.root];
  const os = fs.map((f, i) => { const o = ctx.createOscillator(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 1) * 6; o.connect(lp); o.start(); return o; });
  M.pad = { g, os };
}
function schedule(Z) {
  const beat = 60 / Z.bpm / 2; // nhịp móc đơn
  while (M.next < ctx.currentTime + 0.35) {
    const t = M.next, s = M.step++, fight = M.mood !== 'calm', boss = M.mood === 'boss';
    // giai điệu: bước ngẫu nhiên trên ngũ cung, có lặng
    const rest = Math.random() < (fight ? 0.35 : 0.5);
    if (!rest && (s % 2 === 0 || Math.random() < 0.3)) {
      M.deg = Math.max(0, Math.min(11, M.deg + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
      pluck(t, freq(Z, M.deg + 5), 0.09);
      if (s % 8 === 0) pluck(t, freq(Z, M.deg), 0.06);
    }
    if (fight) {
      if (s % 4 === 0) drum(t, boss ? 0.42 : 0.3);
      if (boss && s % 4 === 3) drum(t, 0.2, 110);
      if (boss && s % 16 === 14) drum(t, 0.25, 95);
    } else if (s % 16 === 0) drum(t, 0.12, 70);
    M.next += beat;
  }
}
export function tick(g, dt) {
  if (!ctx || ctx.state !== 'running' || !g) return;
  if (vol().m <= 0) { if (M.pad) { M.pad.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); M.key = null; } return; }
  M.scanT -= dt;
  if (M.scanT <= 0) {
    M.scanT = 0.5;
    const p = g.player; let mood = 'calm';
    if (p && !p.dead) {
      if ((g.boss && !g.boss.dead && Math.hypot(g.boss.pos.x - p.pos.x, g.boss.pos.z - p.pos.z) < 30) || g.duel) mood = 'boss';
      else if (g.units.some(u => u.kind === 'mob' && !u.dead && u.aggro && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 14)) mood = 'fight';
    }
    // giữ không khí chiến đấu thêm 4 giây sau trận cho khỏi chập chờn
    if (mood !== 'calm') { M.mood = mood; M.moodT = 4; } else if ((M.moodT -= 0.5) <= 0) M.mood = 'calm';
  }
  const Z = g.mode === 'tower' ? TOWER : SCALES[Math.max(0, Math.min(SCALES.length - 1, S.zone || 0))] || SCALES[0];
  setPad(Z, M.mood === 'boss' ? 'boss' : 'calm');
  if (M.next < ctx.currentTime) M.next = ctx.currentTime + 0.05;
  schedule(Z);
}

// ---------- nối vào sự kiện game ----------
export function initAudio() {
  const go = () => unlock();
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, go, { capture: true, passive: true });
  addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  document.addEventListener('click', e => { if (e.target.closest?.('#panel button, #modal button, #nav button, #start button, #trb button, #lk button')) sfx('click'); }, true);
  on('hurt', () => { sfx('hurt'); vib('hurt'); });
  on('perfect', () => { sfx('perfect'); vib('perfect'); });
  on('levelup', () => { sfx('level'); vib('level'); });
  on('breakthrough', () => sfx('thunder'));
  on('learn', () => sfx('learn'));
  on('loot', () => sfx('loot'));
  on('kill', u => { if (u?.boss) { sfx('bossKill'); vib('bossKill'); } else sfx('kill'); });
  on('shield', () => sfx('shield'));
  on('shieldBreak', () => { sfx('shieldBreak'); vib('shieldBreak'); });
  on('banner', b => { if (b?.boss || /yêu vương/i.test(b?.s || '')) sfx('boss'); });
  on('countdown', n => sfx('tick', n));
  on('duelEnd', e => sfx(e?.res === 'win' ? 'win' : 'lose'));
  on('towerEnd', e => sfx(e?.win ? 'win' : 'lose'));
}
// kiểm thử: dựng một hiệu ứng ngoại tuyến, trả về đỉnh và RMS
export async function _offline(k, a, secs = 1.5) {
  const sv = { ctx, master, sfxBus, musBus, verb, noiseBuf };
  const oc = new OfflineAudioContext(1, Math.floor(44100 * secs), 44100);
  ctx = oc; master = oc.createGain(); master.connect(oc.destination); sfxBus = oc.createGain(); sfxBus.connect(master); musBus = sfxBus;
  verb = oc.createGain(); verb.connect(master);
  noiseBuf = oc.createBuffer(1, oc.sampleRate, oc.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  try { SFX[k](0.01, a); } finally { ({ ctx, master, sfxBus, musBus, verb, noiseBuf } = sv); }
  const b = await oc.startRendering(), d = b.getChannelData(0);
  let pk = 0, s = 0, n = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; s += v * v; if (v > 0.01) n++; }
  return { pk: +pk.toFixed(3), rms: +Math.sqrt(s / d.length).toFixed(4), ms: Math.round(n / 44.1) };
}
