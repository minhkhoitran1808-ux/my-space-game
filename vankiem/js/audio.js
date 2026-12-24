// Vân Kiếm Lục — âm thanh & rung. Mọi âm đều tổng hợp bằng Web Audio (không cần tệp âm thanh).
// sfx(tên, tham số) phát hiệu ứng; vib(kiểu) rung máy; tick(game, dt) điều khiển nhạc nền ngũ cung theo khu & giao chiến.
import { S, on } from './state.js';
import { SKILL_BY, skillParams } from './data.js';
import { heCua } from './luc.js';

let ctx = null, master, sfxBus, musBus, sfxWet, musWet, duck, verb, noiseBuf;
let bus0 = null, wet0 = 1; // đường ra tạm của chiêu đang dựng (xem voi)
const last = {};
let voices = 0;
// số ngẫu nhiên riêng cho tiếng, không đụng Math.random của trận đấu
let hat = 20261;
const rd = (a = 0, b = 1) => { hat = hat + 0x6D2B79F5 | 0; let t = Math.imul(hat ^ hat >>> 15, 1 | hat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + (b - a) * (((t ^ t >>> 14) >>> 0) / 4294967296); };

const vol = () => ({ s: S?.set?.sfx ?? 0.8, m: S?.set?.mus ?? 0.5 });

const cong = (x, K) => Float32Array.from({ length: 4097 }, (_, i) => K((i / 2048 - 1) * x));
// chặn đỉnh cuối cùng: thẳng tới 0,6 rồi cong dần, không bao giờ vượt 0,94
const CHAN = cong(4, x => { const a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.34 * Math.tanh((a - 0.6) / 0.34)); });
// làm dày tiếng trầm: thêm bồi âm để loa điện thoại vẫn nghe được cú nện
const DAY = cong(1, x => Math.tanh(5 * x) * 0.46);
// tiếng chiêu + nhạc -> nén -> hãm -> chặn đỉnh -> loa
function dungMach(ac, dest) {
  const mk = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const nen = (th, ratio, knee, at, rel) => { const c = ac.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.knee.value = knee; c.attack.value = at; c.release.value = rel; return c; };
  const comp = nen(-14, 5, 30, 0.003, 0.2), lim = nen(-5, 20, 0, 0.001, 0.09), pre = mk(0.25 * 0.8), clip = ac.createWaveShaper(); clip.curve = CHAN;
  master = mk(0.9); master.connect(comp); comp.connect(lim); lim.connect(pre); pre.connect(clip); clip.connect(dest);
  sfxBus = mk(1); sfxBus.connect(master);
  duck = mk(1); duck.connect(master); musBus = mk(1); musBus.connect(duck);
  // vang: xung đáp ứng tạo từ nhiễu tắt dần 2,2 giây
  verb = ac.createConvolver();
  const L = Math.floor(ac.sampleRate * 2.2), ir = ac.createBuffer(2, L, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = rd(-1, 1) * Math.pow(1 - i / L, 3.2); }
  verb.buffer = ir; const vg = mk(0.32); verb.connect(vg); vg.connect(master);
  sfxWet = mk(1); sfxWet.connect(verb); musWet = mk(1); musWet.connect(verb);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rd(-1, 1);
}
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' });
  dungMach(ctx, ctx.destination);
  applyVol();
}
export function applyVol() {
  if (!ctx) return;
  const v = vol();
  sfxBus.gain.setTargetAtTime(v.s * v.s, ctx.currentTime, 0.05);
  musBus.gain.setTargetAtTime(v.m * v.m * 0.8, ctx.currentTime, 0.2);
  // tiếng vang theo cùng thanh âm lượng, mức mặc định (0,8 và 0,5) giữ nguyên như cũ
  sfxWet.gain.setTargetAtTime(v.s * v.s / 0.64, ctx.currentTime, 0.05); musWet.gain.setTargetAtTime(v.m * v.m * 4, ctx.currentTime, 0.2);
}
// nhạc nhường tiếng: hạ xuống còn k trong giu giây rồi lên lại
function nhuong(t, k, giu) { const g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, 0.02); g.setTargetAtTime(1, t + giu, 0.28); }

// ---------- khối dựng âm ----------
function out(node, bus, wet) { node.connect(bus); if (wet) { const g = ctx.createGain(); g.gain.value = bus === bus0 ? wet * wet0 : wet; node.connect(g); g.connect(bus === musBus ? musWet : sfxWet); } }
// mọi tiếng dựng trong f đi qua một núm âm lượng chung
function voi(k, f) { const g = ctx.createGain(), b = bus0, w = wet0; g.gain.value = k; g.connect(sfxBus); bus0 = g; wet0 = k; try { f(); } finally { bus0 = b; wet0 = w; } }
// lướt trái phải (nghe bằng tai nghe): pan = [từ, tới]
function lia(n, t, o) { if (!o.pan || !ctx.createStereoPanner) return n; const p = ctx.createStereoPanner(); p.pan.setValueAtTime(o.pan[0], t); p.pan.linearRampToValueAtTime(o.pan[1], t + o.dur); n.connect(p); return p; }
// đường bao: a giây lên đỉnh, giữ h giây, rồi tắt dần tới hết dur.
// Phải để gain = 0 trước: mặc định là 1, mẫu đầu tiên có khi lọt qua trước mốc t và thành tiếng tách rất to
function bao(g, t, o, a) { const pk = o.g ?? 0.3; g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); if (o.h) g.gain.setValueAtTime(pk, t + a + o.h); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(o.dur, a + (o.h || 0) + 0.02)); }
// phập phồng: am = [nhịp mỗi giây, độ sâu 0..1]
function phap(n, t, o) { if (!o.am) return n; const g = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); g.gain.value = 1 - o.am[1] / 2; d.gain.value = o.am[1] / 2; l.frequency.value = o.am[0]; l.connect(d); d.connect(g.gain); l.start(t); l.stop(t + o.dur + 0.05); n.connect(g); return g; }
function tone(t, o) {
  const os = ctx.createOscillator(), g = ctx.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
  if (o.fEnd) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.fEnd), t + (o.slide || o.dur));
  if (o.det) os.detune.value = o.det;
  bao(g, t, o, o.a ?? 0.004);
  let n = g;
  if (o.day) { const w = ctx.createWaveShaper(); w.curve = DAY; g.connect(w); n = w; }
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
  os.connect(g); out(lia(phap(n, t, o), t, o), o.bus || bus0 || sfxBus, o.wet);
  os.start(t); os.stop(t + o.dur + 0.05);
}
function noise(t, o) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q ?? 1.2;
  f.frequency.setValueAtTime(o.f, t); if (o.fEnd) f.frequency.exponentialRampToValueAtTime(o.fEnd, t + o.dur);
  if (o.mid) { f.frequency.cancelScheduledValues(t); f.frequency.setValueAtTime(o.f, t); f.frequency.exponentialRampToValueAtTime(o.mid, t + o.dur * 0.4); f.frequency.exponentialRampToValueAtTime(o.fEnd || o.f, t + o.dur); }
  const g = ctx.createGain(); bao(g, t, o, o.a ?? 0.01);
  s.connect(f); f.connect(g); out(lia(phap(g, t, o), t, o), o.bus || bus0 || sfxBus, o.wet);
  s.start(t, rd(0, 0.5)); s.stop(t + o.dur + 0.05);
}
const gong = (t, f, dur, g = 0.25, bus) => { for (const [m, k] of [[1, 1], [1.48, 0.6], [2.09, 0.45], [2.76, 0.3], [3.9, 0.15]]) tone(t, { f: f * m, fEnd: f * m * 0.985, dur: dur * (1.1 - m * 0.12), g: g * k, a: 0.006, wet: 0.6, bus }); };
const chime = (t, fs, g = 0.12, gap = 0.04, dur = 0.7) => fs.forEach((f, i) => tone(t + i * gap, { f, dur, g, wet: 0.5 }));
const boom = (t, g = 0.7, dur = 0.5) => { tone(t, { f: 140, fEnd: 34, dur, g }); noise(t, { ft: 'lowpass', f: 1200, fEnd: 200, dur: dur * 0.7, g: g * 0.6, q: 0.7 }); };

// ---------- chất tiếng của chiêu và cú trúng ----------
// cú nện: thân trầm trượt xuống + lớp đất đá
const nen = (t, g, dur = 0.4, f = 150) => { tone(t, { f, fEnd: 38, slide: dur * 0.7, dur, g, a: 0.002, day: 1 }); noise(t, { ft: 'lowpass', f: 2800, fEnd: 200, dur: dur * 0.8, g: g * 0.8, q: 0.7, a: 0.002 }); noise(t, { f: 1100, fEnd: 420, dur: dur * 0.45, g: g * 0.8, q: 0.8, a: 0.001 }); };
// lưỡi kiếm xé gió; p là độ cao, to là nhát lớn
const chem = (t, g, p = 1, dur = 0.2, pan) => { noise(t, { f: 700 * p, mid: 4200 * p, fEnd: 1500 * p, dur, g, q: 1.1, a: dur * 0.22, pan }); noise(t, { ft: 'highpass', f: 5200, dur: dur * 0.6, g: g * 0.22, a: dur * 0.2 }); };
// thép ngân: bồi âm lệch của thanh kim loại
const thep = (t, f, g, dur = 0.5, wet = 0.4) => { for (const [m, k, d] of [[1, 1, 1], [2.32, 0.55, 0.7], [4.25, 0.3, 0.45]]) tone(t, { f: f * m, dur: dur * d, g: g * k, a: 0.002, wet }); };
// tia điện lách tách trong s giây
const tach = (t, n, s, g) => { for (let i = 0; i < n; i++) noise(t + s * (i + rd()) / n, { ft: 'highpass', f: rd(2400, 6000), dur: rd(0.018, 0.05), g: g * rd(0.6, 1), a: 0.001, pan: [rd(-0.6, 0.6), 0] }); };
// một tia sét giáng: tiếng nổ khô, rền ngắn, điện sót
const set = (t, g) => { noise(t, { ft: 'highpass', f: 1800, dur: 0.07, g: g * 0.6, a: 0.0008 }); noise(t + 0.008, { ft: 'lowpass', f: 5200, fEnd: 220, dur: 0.4, g: g * 1.1, q: 0.6, a: 0.003, wet: 0.35 }); tone(t, { f: 125, fEnd: 42, dur: 0.26, g: g * 0.6, a: 0.002, day: 1 }); tach(t + 0.06, 3, 0.2, g * 0.3); };
// mảnh băng: những tiếng thủy tinh cao, tắt nhanh
const manh = (t, n, s, g, lo = 2000, hi = 5200) => { for (let i = 0; i < n; i++) tone(t + s * i / n + rd(0, 0.012), { f: rd(lo, hi), dur: rd(0.1, 0.32), g: g * rd(0.5, 1), a: 0.001, wet: 0.5, pan: [rd(-0.7, 0.7), 0] }); };
// băng nứt: khô, gắt, trầm hơn mảnh
const nut = (t, g, p = 1) => { noise(t, { f: 1500 * p, fEnd: 700 * p, dur: 0.09, g, q: 2.2, a: 0.001 }); noise(t + 0.014, { ft: 'highpass', f: 4200, dur: 0.07, g: g * 0.5, a: 0.001 }); };
// lửa phụt: gầm trầm mở ra rồi khép, thêm tàn lửa nổ lép bép
const lua = (t, g, dur = 0.5, a = 0.03) => { noise(t, { ft: 'lowpass', f: 300, mid: 2100, fEnd: 260, dur, g, q: 0.9, a }); noise(t, { f: 900, fEnd: 420, dur: dur * 0.8, g: g * 0.4, q: 0.8, a }); for (let i = 0; i < 4; i++) noise(t + rd(0.08, dur), { f: rd(1800, 3600), dur: 0.02, g: g * 0.3, q: 3, a: 0.001 }); };
// gió cuộn
const gio = (t, g, dur, lo, hi, pan, am) => { noise(t, { f: lo, mid: hi, fEnd: lo * 1.2, dur, g, q: 1.7, a: dur * 0.18, pan, am }); noise(t, { ft: 'lowpass', f: 420, dur, g: g * 0.4, q: 0.7, a: dur * 0.2, am }); };
// tiếng rồng: ba giọng răng cưa lệch nhau
const rong = (t, g, dur) => { for (const [f, d] of [[86, 0], [90, 11], [131, -8]]) tone(t, { type: 'sawtooth', f, fEnd: f * 1.5, slide: dur * 0.35, dur, g: g * 0.5, a: 0.06, lp: 1100, det: d, wet: 0.4 }); noise(t, { f: 520, mid: 1100, fEnd: 300, dur, g, q: 0.9, a: 0.07 }); };

const ELS = {
  kiem: t => { noise(t, { f: 1800, fEnd: 4200, dur: 0.18, g: 0.25, q: 2 }); chime(t + 0.03, [880, 1323, 2210], 0.09, 0.015, 0.6); },
  loi: t => { for (let i = 0; i < 7; i++) noise(t + rd() * 0.25, { ft: 'highpass', f: 2500 + rd() * 3000, dur: 0.03 + rd() * 0.04, g: 0.35, a: 0.001 }); tone(t, { type: 'square', f: 95, fEnd: 50, dur: 0.25, g: 0.12, lp: 900 }); },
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
  // tiếng riêng của từng chiêu, theo mã chiêu (bảng CHIEU ở dưới); chưa có thì dùng tiếng theo hệ
  chieu: (t, id) => {
    const el = heCua(id), k = id.split(':')[0], f = CHIEU[id];
    if (k === 'ult') nhuong(t, 0.35, 1.2); else if (k === 'link') nhuong(t, 0.6, 0.35);
    if (!f) return k === 'ult' ? SFX.ult(t, el) : k === 'guard' ? SFX.guard(t) : k === 'link' ? SFX.link(t, el) : SFX.cast(t, el);
    const sk = SKILL_BY[id]; voi(MUC[id] ?? 1, () => f(t, sk ? skillParams(sk, S?.skills?.own?.[id] || 1) : null));
  },
  // trúng đòn: el hệ (có thể trống), w hệ số đòn (đánh thường khoảng 1, chiêu nặng 3 trở lên), n số kẻ trúng cùng lúc.
  // Ba lớp: va (khô, rất ngắn), thân trầm (theo độ nặng), đuôi (theo hệ)
  trung: (t, { el, crit, w = 1, n = 1 } = {}) => {
    const k = doNang(w, crit), p = rd(0.94, 1.07); // lệch cao độ từng cú cho khỏi đều như máy
    // trúng dồn dập thì mỗi cú nhỏ lại
    don.v = don.v * Math.exp(-Math.max(0, t - don.t) * 2.6) + 1; don.t = t;
    const dong = don.v > 5; if (k > 0.55) nhuong(t, 1 - 0.6 * k, 0.06 + 0.16 * k);
    voi((0.4 + 0.6 * k) / (1 + 0.13 * (don.v - 1)), () => {
      noise(t, { ft: 'lowpass', f: 2400 + 3200 * k, fEnd: 500, dur: 0.05 + 0.05 * k, g: 0.5, a: 0.0008 });
      tone(t, { f: (215 - 60 * k) * p, fEnd: 62 - 20 * k, slide: 0.07 + 0.13 * k, dur: 0.11 + 0.23 * k, g: 0.34 + 0.34 * k, a: 0.002, day: k > 0.2 });
      if (k > 0.55) noise(t + 0.01, { ft: 'lowpass', f: 700, fEnd: 120, dur: 0.18 + 0.2 * k, g: 0.4 * k, q: 0.8, a: 0.006 });
      voi((0.4 + 0.6 * k) / (1 + 0.13 * (don.v - 1)) * DUOI_K[el || 'tay'], () => (DUOI[el] || DUOI.kiem)(t + 0.006, k, p, dong, !el));
      if (n > 2) noise(t + 0.026, { f: 1300 * p, dur: 0.06, g: 0.2, q: 1.2, a: 0.001 }); // trúng cả đám: thêm một nhịp lệch
      if (crit) { noise(t, { ft: 'highpass', f: 3600, dur: 0.05, g: 0.3, a: 0.0008 }); thep(t + 0.012, 1760 * p, 0.09, 0.42, 0.5); tone(t + 0.03, { f: 92, fEnd: 40, dur: 0.24, g: 0.3, day: 1 }); }
    });
  },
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
  petSao: (t, s = 1) => { chime(t, [1047, 1319, 1568].map(f => f * 2 ** ((s - 1) / 12)), 0.08, 0.06, 0.8); },
  petBac: (t, k = 1) => { tone(t, { f: 220, fEnd: 880, dur: 0.5, g: 0.12, a: 0.2, wet: 0.5 }); chime(t + 0.45, [784, 988, 1175, 1568, 1976, 2349].slice(0, 2 + Math.ceil(k / 2)), 0.09, 0.07, 1.2); if (k > 4) gong(t + 0.45, 147 - k * 5, 2.6, 0.16); if (k > 6) boom(t + 0.45, 0.45, 0.8); },
  petHut: t => { tone(t, { f: 220, fEnd: 620, dur: 0.45, g: 0.1, a: 0.2, wet: 0.4 }); tone(t + 0.45, { type: 'triangle', f: 330, fEnd: 165, dur: 0.6, g: 0.12, wet: 0.5 }); },
  tick: (t, n) => n > 0 ? tone(t, { type: 'triangle', f: 880, dur: 0.08, g: 0.12 }) : gong(t, 196, 1.6, 0.22),
  an: (t, k = 0) => { const f = 392 * 2 ** (k / 12); tone(t, { f, dur: 0.9, g: 0.2, wet: 0.6 }); tone(t, { type: 'triangle', f: f * 2, dur: 0.4, g: 0.07, wet: 0.5 }); },
  win: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.12, { type: 'triangle', f, dur: 0.7, g: 0.12, wet: 0.5 })),
  lose: t => [392, 349, 294, 262].forEach((f, i) => tone(t + i * 0.16, { type: 'triangle', f, dur: 0.7, g: 0.1, wet: 0.5 })),
  // tiếng yêu thú
  whoosh: t => noise(t, { f: 700, fEnd: 2600, dur: 0.2, g: 0.5, q: 0.9, a: 0.02 }),
  hop: t => { noise(t, { ft: 'lowpass', f: 700, dur: 0.12, g: 0.3 }); tone(t, { f: 210, fEnd: 420, dur: 0.12, g: 0.09 }); },
  root: t => { noise(t, { ft: 'lowpass', f: 420, fEnd: 160, dur: 0.45, g: 0.6, q: 0.8 }); for (let i = 0; i < 5; i++) noise(t + rd() * 0.25, { f: 1500 + rd() * 1500, dur: 0.03, g: 0.22, a: 0.001, q: 3 }); },
  slam: (t, k = 1) => boom(t, 0.55 * k, 0.6 * k),
  growl: (t, k = 1) => { for (let i = 0; i < 9; i++) tone(t + i * 0.045, { type: 'sawtooth', f: (92 + (i % 2) * 14) * k, fEnd: 70 * k, dur: 0.07, g: 0.1, lp: 520 }); noise(t, { ft: 'lowpass', f: 380, dur: 0.42, g: 0.22, a: 0.08 }); },
  roar: (t, k = 1) => { for (const [f, d] of [[105, 0], [109, 14], [157, -9]]) tone(t, { type: 'sawtooth', f: f * k, fEnd: 48 * k, dur: 1.25, g: 0.13, a: 0.12, lp: 900, det: d, wet: 0.5 }); noise(t, { f: 620, fEnd: 220, dur: 1.2, g: 0.6, a: 0.1, q: 0.7, wet: 0.5 }); },
  howl: t => { for (const [d, g] of [[0, 0.13], [0.28, 0.07]]) { tone(t + d, { type: 'triangle', f: 270, fEnd: 560, slide: 0.35, dur: 0.5, g, a: 0.12, wet: 0.7 }); tone(t + d + 0.38, { type: 'triangle', f: 560, fEnd: 390, dur: 1.1, g, a: 0.08, wet: 0.7 }); } },
  learn: t => chime(t, [784, 1047, 1319, 1568], 0.08, 0.09, 1),
};
// ---------- đuôi tiếng trúng theo hệ: k độ nặng 0..1, p lệch cao độ, dong là đang trúng dồn (bớt lớp), tay là đòn không mang hệ ----------
const DUOI = {
  kiem: (t, k, p, dong, tay) => { noise(t, { f: 3400 * p, fEnd: 1300, dur: 0.07 + 0.05 * k, g: 0.3, q: 1.3, a: 0.001 }); if (!dong || !tay) thep(t, 1240 * p, tay ? 0.035 : 0.06, 0.16 + 0.24 * k, 0.25); },
  loi: (t, k, p, dong) => { tach(t, dong ? 2 : 3 + Math.round(3 * k), 0.08 + 0.12 * k, 0.42); tone(t, { type: 'sawtooth', f: 118 * p, fEnd: 62, dur: 0.1 + 0.12 * k, g: 0.16, lp: 1800, am: [57, 0.8] }); },
  bang: (t, k, p, dong) => { nut(t, 0.34, p); manh(t + 0.012, dong ? 2 : 3 + Math.round(3 * k), 0.1 + 0.08 * k, 0.085); },
  hoa: (t, k, p, dong) => { noise(t, { ft: 'lowpass', f: 1900 * p, fEnd: 240, dur: 0.2 + 0.28 * k, g: 0.42, q: 0.9, a: 0.008 }); if (!dong) for (let i = 0; i < 3; i++) noise(t + rd(0.05, 0.25), { f: rd(1800, 3600), dur: 0.018, g: 0.16, q: 3, a: 0.001 }); },
  phong: (t, k, p) => { noise(t, { f: 900 * p, mid: 3000 * p, fEnd: 700, dur: 0.14 + 0.16 * k, g: 0.4, q: 1.5, a: 0.012, pan: [-0.4, 0.4] }); },
};
const DUOI_K = { tay: 2.2, kiem: 2.4, loi: 1.9, bang: 2.3, hoa: 2.2, phong: 4 };
const don = { v: 0, t: 0 };
const doNang = (w, crit) => Math.max(0.1, Math.min(1, w / 3.4 + (crit ? 0.15 : 0))); // cùng cách tính với luc.js

// ---------- tiếng từng chiêu ----------
// t là lúc ra chiêu, P là số của chiêu theo bậc đang có. Các mốc giây khớp với skills.js và chieumoi.js.
const lap = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const CHIEU = {
  kiemkhi: (t, P) => { chem(t, 0.75, 0.8, 0.26, [-0.3, 0.3]); thep(t + 0.03, 830, 0.11, 0.7); tone(t, { f: 170, fEnd: 60, dur: 0.16, g: 0.3, day: 1 }); noise(t + 0.12, { f: 2600, fEnd: 480, dur: 0.5, g: 0.26, q: 1.6, a: 0.06 }); if (P?.back) noise(t + 0.5, { f: 500, fEnd: 2400, dur: 0.4, g: 0.24, q: 1.6, a: 0.2 }); },
  vankiem: (t, P) => { tone(t, { f: 392, fEnd: 784, dur: 0.5, g: 0.1, a: 0.25, wet: 0.5 }); chime(t, [784, 988, 1175], 0.05, 0.07, 0.5); lap(P?.n || 10, i => { const u = t + 0.25 + i * 0.07, q = rd(0.8, 1.2); noise(u, { f: 3800 * q, fEnd: 1100, dur: 0.22, g: 0.17, q: 2.2, a: 0.12, pan: [rd(-0.7, 0.7), 0] }); tone(u + 0.22, { f: 150, fEnd: 60, dur: 0.09, g: 0.2, day: 1 }); if (i % 2 === 0) tone(u + 0.22, { f: 1500 * q, dur: 0.2, g: 0.06, a: 0.001, wet: 0.3 }); }); },
  tuloi: t => { tone(t, { type: 'sawtooth', f: 70, fEnd: 240, slide: 0.07, dur: 0.12, g: 0.24, lp: 1600 }); nen(t + 0.05, 0.55, 0.22, 170); tone(t + 0.06, { type: 'sawtooth', f: 132, fEnd: 88, dur: 0.42, g: 0.18, lp: 2600, am: [46, 0.9] }); tach(t + 0.05, 8, 0.4, 0.3); },
  hanbang: (t, P) => { const no = (u, k) => { nen(u, 0.5 * k, 0.32, 130); nut(u, 0.45 * k, 0.8); lap(6, i => tone(u + 0.02 + i * 0.022, { f: 1175 * 1.189 ** i, dur: 0.5, g: 0.065 * k, a: 0.002, wet: 0.6 })); manh(u + 0.1, 5, 0.25, 0.06 * k); noise(u, { ft: 'highpass', f: 5200, dur: 0.42, g: 0.12 * k, a: 0.02 }); }; no(t, 1); if (P?.again) no(t + 0.5, 0.45); },
  toanphong: (t, P) => { const T = P?.dur || 1.2; noise(t, { f: 620, mid: 1500, fEnd: 700, dur: T + 0.15, h: T - 0.35, g: 0.5, q: 1.5, a: 0.12, am: [5, 0.7] }); noise(t, { ft: 'lowpass', f: 380, dur: T + 0.1, h: T - 0.35, g: 0.28, q: 0.7, a: 0.12 }); lap(Math.round(T / 0.2), i => chem(t + i * 0.2, 0.32, 0.8 + 0.05 * i, 0.17, i % 2 ? [-0.6, 0.6] : [0.6, -0.6])); if (P?.end) { gio(t + T, 0.6, 0.4, 500, 2600); nen(t + T, 0.4, 0.3); } },
  lietdiem: (t, P) => { noise(t, { ft: 'highpass', f: 3000, dur: 0.05, g: 0.3, a: 0.003 }); noise(t + 0.02, { f: 900, fEnd: 3000, dur: 0.42, g: 0.22, q: 1.8, a: 0.34, am: [23, 0.7] }); nen(t + 0.42, 0.75, 0.45); lua(t + 0.42, 0.75, 0.65, 0.012); if (P?.twin) for (const d of [0.54, 0.78]) { nen(t + d, 0.3, 0.22, 170); lua(t + d, 0.3, 0.35, 0.012); } },
  loidon: (t, P) => { noise(t, { ft: 'highpass', f: 2200, dur: 0.05, g: 0.5, a: 0.001 }); tone(t, { type: 'sawtooth', f: 1400, fEnd: 90, dur: 0.2, g: 0.2, lp: 4200 }); noise(t, { f: 5200, fEnd: 600, dur: 0.24, g: 0.55, q: 1.1, a: 0.01, pan: [-0.7, 0.7] }); tach(t + 0.04, 6, 0.2, 0.35); set(t + 0.22, 0.45); if (P?.trail) lap(3, i => set(t + 0.52 + i * 0.03, 0.2)); },
  hoalong: (t, P) => { lap(P?.n || 3, i => { const u = t + i * 0.032; noise(u, { f: 2300 + 350 * i, fEnd: 700, dur: 0.2, g: 0.5, q: 1.5, a: 0.006, pan: [(i - 1) * 0.3, (i - 1) * 0.8] }); tone(u, { type: 'triangle', f: 620 + 90 * i, fEnd: 170, dur: 0.12, g: 0.16 }); }); lua(t + 0.02, 0.38, 0.45); tone(t, { f: 140, fEnd: 55, dur: 0.16, g: 0.3, day: 1 }); },
  phongdon: t => { noise(t, { f: 500, mid: 3400, fEnd: 800, dur: 0.32, g: 0.85, q: 1.2, a: 0.03, pan: [-0.8, 0.8] }); noise(t, { ft: 'lowpass', f: 520, dur: 0.24, g: 0.4, q: 0.7, a: 0.02 }); gio(t + 0.24, 0.42, 0.6, 420, 1500, [0.4, -0.4], [9, 0.5]); },
  suongtoa: (t, P) => { const T = P?.dur || 3; nen(t, 0.42, 0.35, 115); noise(t, { ft: 'highpass', f: 3800, dur: 0.6, g: 0.2, a: 0.04, wet: 0.4 }); [659, 880, 1319].forEach((f, i) => tone(t, { f, dur: T + 0.3, h: T - 0.8, g: 0.032, a: 0.4, det: i * 5 - 5, wet: 0.6, am: [1.4 + i * 0.6, 0.7] })); noise(t, { f: 2600, dur: T + 0.2, h: T - 0.7, g: 0.05, q: 0.8, a: 0.3, am: [2, 0.6] }); lap(Math.floor(T / 0.5), i => { nut(t + 0.05 + i * 0.5, 0.17, 1.2); manh(t + 0.07 + i * 0.5, 2, 0.08, 0.05); }); if (P?.end) { nut(t + T, 0.45); nen(t + T, 0.4, 0.3); manh(t + T, 7, 0.22, 0.08); } },
  thienloi: (t, P) => { const n = P?.n || 5; tone(t, { type: 'triangle', f: 440, fEnd: 880, dur: 0.18, g: 0.12, wet: 0.5 }); tone(t, { type: 'sawtooth', f: 58, dur: n * 0.35, h: n * 0.35 - 0.4, g: 0.09, a: 0.1, lp: 700, am: [31, 0.7] }); lap(n, i => set(t + 0.1 + i * 0.35, i === n - 1 ? 0.75 : 0.42 + 0.03 * i)); nen(t + 0.1 + (n - 1) * 0.35, 0.45, 0.6, 105); },
  xichviem: (t, P) => { const T = (P?.n || 6) * 0.2; noise(t, { f: 2600, fEnd: 700, dur: 0.12, g: 0.24, q: 1, a: 0.05 }); noise(t + 0.03, { ft: 'lowpass', f: 700, mid: 1900, fEnd: 500, dur: T + 0.25, h: T - 0.3, g: 0.62, q: 0.8, a: 0.09, am: [11, 0.4] }); noise(t + 0.03, { f: 1500, dur: T + 0.1, h: T - 0.3, g: 0.2, q: 0.7, a: 0.09, am: [17, 0.6] }); tone(t + 0.03, { type: 'sawtooth', f: 74, fEnd: 58, dur: T + 0.1, h: T - 0.3, g: 0.17, a: 0.1, lp: 420, am: [23, 0.6] }); if (P?.burst) { nen(t + T - 0.1, 0.65, 0.45); lua(t + T - 0.1, 0.6, 0.55, 0.012); } },
  bangxuyen: (t, P) => { nen(t, 0.75, 0.38, 120); lap(8, i => { nut(t + 0.015 + i * 0.044, 0.5 - 0.03 * i, 0.65 + 0.1 * i); tone(t + 0.015 + i * 0.044, { f: 1050 * 1.13 ** i, dur: 0.22, g: 0.05, a: 0.001, wet: 0.5 }); }); manh(t + 0.32, P?.side ? 8 : 5, 0.3, 0.07); noise(t, { ft: 'lowpass', f: 500, dur: 0.5, g: 0.35, q: 0.8, a: 0.02 }); },
  phongnhan: (t, P) => { const n = P?.n || 3, T = P?.T || 1.1; lap(n, i => chem(t + i * 0.035, 0.42, 1 + 0.12 * i, 0.2, [0, (i - 1) * 0.7])); noise(t + 0.05, { f: 2400, mid: 1000, fEnd: 2800, dur: T, h: T * 0.55, g: 0.34, q: 2.4, a: 0.08, am: [15, 0.9], pan: [-0.5, 0.5] }); tone(t + 0.05, { type: 'triangle', f: 520, fEnd: 400, dur: T, h: T * 0.5, g: 0.05, a: 0.1, am: [15, 0.9] }); noise(t + T - 0.12, { f: 1800, fEnd: 4200, dur: 0.16, g: 0.3, q: 1.4, a: 0.09 }); },
  ngukiem: (t, P) => { const n = P?.n || 6; lap(n, i => thep(t + i * 0.045, 660 * 1.122 ** i, 0.07, 0.6)); noise(t, { f: 1400, fEnd: 3800, dur: 0.35, g: 0.3, q: 1.6, a: 0.12 }); lap(n, i => { chem(t + 0.45 + i * 0.3, 0.42, 1.15, 0.19, [i % 2 ? 0.6 : -0.6, 0]); tone(t + 0.45 + i * 0.3, { f: 1320 * 1.06 ** i, fEnd: 1900, dur: 0.18, g: 0.05, wet: 0.3 }); }); },

  'link:tamlien': t => { lap(3, i => { chem(t + i * 0.05, 0.62, 0.75 + 0.2 * i, 0.22, [i - 1, (i - 1) * 0.4]); thep(t + 0.02 + i * 0.05, 784 * 1.335 ** i, 0.075, 0.6); }); nen(t, 0.4, 0.22, 180); noise(t + 0.16, { f: 2800, fEnd: 420, dur: 0.55, g: 0.24, q: 1.5, a: 0.06 }); },
  'link:loidinh': t => { tone(t, { type: 'sawtooth', f: 90, fEnd: 45, dur: 0.6, g: 0.16, lp: 900, am: [38, 0.8] }); lap(6, i => set(t + i * 0.08, 0.62 - 0.05 * i)); noise(t + 0.4, { ft: 'lowpass', f: 420, fEnd: 90, dur: 1.1, g: 0.4, q: 0.7, a: 0.05, wet: 0.5 }); },
  'link:bangphong': t => { nen(t, 0.8, 0.55, 110); lap(4, i => nut(t + i * 0.028, 0.5 - 0.08 * i, 0.6 + 0.2 * i)); manh(t + 0.04, 9, 0.4, 0.08, 1500, 4800); [523, 784, 1047, 1568].forEach(f => tone(t + 0.05, { f, dur: 1.3, g: 0.045, a: 0.02, wet: 0.7 })); noise(t, { ft: 'highpass', f: 4200, dur: 0.8, g: 0.18, a: 0.01, wet: 0.4 }); },
  'link:longviem': t => { rong(t, 0.42, 0.75); nen(t + 0.25, 0.85, 0.6, 130); lua(t + 0.25, 0.8, 0.85, 0.012); },
  'link:phonganh': t => { noise(t, { f: 600, fEnd: 3000, dur: 0.12, g: 0.4, q: 1.3, a: 0.03 }); lap(5, i => { chem(t + i * 0.1, 0.58, 0.95 + 0.13 * i, 0.15, i % 2 ? [0.8, -0.8] : [-0.8, 0.8]); tone(t + 0.02 + i * 0.1, { f: 1175 * 1.122 ** i, dur: 0.2, g: 0.05, a: 0.001, wet: 0.4 }); }); gio(t + 0.45, 0.35, 0.45, 500, 1800); },
  'link:phongthang': t => { nen(t, 0.45, 0.3, 140); noise(t, { f: 300, fEnd: 2600, dur: 1.15, h: 0.45, g: 0.68, q: 1.8, a: 0.1, am: [8, 0.55], pan: [-0.5, 0.5] }); noise(t, { ft: 'lowpass', f: 300, fEnd: 800, dur: 1, h: 0.35, g: 0.35, q: 0.8, a: 0.1 }); tone(t, { type: 'triangle', f: 196, fEnd: 784, dur: 0.95, g: 0.09, a: 0.25, wet: 0.5 }); },
  'link:cukiem': t => { tone(t, { f: 1700, fEnd: 300, dur: 0.41, g: 0.1, a: 0.3 }); noise(t, { f: 3200, fEnd: 500, dur: 0.42, g: 0.42, q: 1.3, a: 0.36 }); nen(t + 0.4, 0.95, 0.8, 120); noise(t + 0.4, { ft: 'highpass', f: 2600, dur: 0.07, g: 0.4, a: 0.0008 }); gong(t + 0.4, 220, 1.7, 0.13); thep(t + 0.4, 523, 0.13, 1.2, 0.6); lap(5, i => noise(t + 0.5 + rd(0, 0.35), { f: rd(500, 1600), dur: 0.04, g: 0.18, q: 2, a: 0.001 })); },
  'link:hoahoan': t => { nen(t, 0.6, 0.35); noise(t, { ft: 'lowpass', f: 420, fEnd: 3000, dur: 0.6, h: 0.3, g: 0.75, q: 0.9, a: 0.03, am: [14, 0.35] }); noise(t + 0.05, { f: 700, fEnd: 2200, dur: 0.6, g: 0.3, q: 1, a: 0.3 }); lap(8, i => noise(t + 0.1 + i * 0.07, { f: rd(1800, 3600), dur: 0.02, g: 0.22, q: 3, a: 0.001 })); },
  'link:loianh': t => { lap(5, i => { const u = t + i * 0.11, p = 1.122 ** i; noise(u, { ft: 'highpass', f: 2200, dur: 0.045, g: 0.5, a: 0.0008, pan: [i % 2 ? 0.7 : -0.7, 0] }); tone(u, { type: 'sawtooth', f: 900 * p, fEnd: 160 * p, dur: 0.1, g: 0.2, lp: 3600 }); tone(u, { f: 170, fEnd: 60, dur: 0.1, g: 0.3, day: 1 }); }); tach(t + 0.1, 8, 0.6, 0.28); },
  'link:bangliet': t => { nen(t, 0.8, 0.45, 115); lap(6, i => { nut(t + i * 0.05, 0.52 - 0.04 * i, 0.55 + 0.13 * i); nut(t + 0.02 + i * 0.05, 0.25, 0.9 + 0.13 * i); }); manh(t + 0.1, 7, 0.45, 0.075); tone(t, { f: 262, fEnd: 196, dur: 0.8, g: 0.12, a: 0.004, wet: 0.6 }); },

  'guard:kimquang': t => { gong(t, 294, 2, 0.13); nen(t, 0.5, 0.32, 160); chime(t + 0.06, [880, 1175, 1480, 1760], 0.055, 0.05, 1); noise(t, { f: 900, fEnd: 3200, dur: 0.4, g: 0.26, q: 1.2, a: 0.03 }); },
  'guard:huyenbang': t => { lap(5, i => nut(t + i * 0.055, 0.38, 1.3 - 0.13 * i)); nen(t + 0.24, 0.42, 0.3, 140); [392, 587, 880].forEach(f => tone(t + 0.2, { f, dur: 1.4, g: 0.06, a: 0.03, wet: 0.7 })); manh(t + 0.1, 5, 0.3, 0.055); },
  'guard:phongthan': t => { gio(t, 0.62, 0.7, 450, 2500, [-0.7, 0.7], [7, 0.5]); chime(t + 0.05, [988, 1319, 1760], 0.06, 0.07, 0.7); tone(t, { f: 330, fEnd: 660, dur: 0.4, g: 0.1, a: 0.12, wet: 0.5 }); },

  // tuyệt kỹ: ba nhịp nén, bung, dư chấn dài
  'ult:kiem': t => { nen(t, 0.6, 0.5, 120); gong(t, 147, 2.8, 0.13); lap(7, i => thep(t + 0.05 + i * 0.045, 587 * 1.122 ** i, 0.05, 0.6)); lap(3, w => { lap(5, i => { const u = t + 0.28 + w * 0.45 + i * 0.12; noise(u, { f: rd(3000, 4600), fEnd: 1000, dur: 0.21, g: 0.26, q: 2, a: 0.13, pan: [rd(-0.9, 0.9), 0] }); }); nen(t + 0.5 + w * 0.45, 0.34 + 0.06 * w, 0.4, 140); thep(t + 0.5 + w * 0.45, 740 * (1 + 0.19 * w), 0.07, 0.8, 0.5); }); nen(t + 2, 0.4, 0.6, 100); },
  'ult:loi': t => { tone(t, { type: 'sawtooth', f: 60, fEnd: 190, dur: 0.18, g: 0.25, lp: 1500, am: [40, 0.8] }); tach(t, 5, 0.14, 0.3); lap(3, w => { const u = t + 0.15 + w * 0.5; set(u, 0.72 + 0.08 * w); set(u + 0.035, 0.35); nen(u, 0.5 + 0.08 * w, 0.55, 110); }); noise(t + 0.2, { ft: 'lowpass', f: 380, fEnd: 90, dur: 2.6, h: 1.1, g: 0.45, q: 0.7, a: 0.1, wet: 0.5 }); },
  'ult:bang': t => { nen(t, 0.55, 0.5, 105); [392, 587, 784].forEach(f => tone(t, { f, dur: 2.4, h: 0.8, g: 0.045, a: 0.1, wet: 0.7 })); lap(9, i => { const u = t + i * 0.13; nut(u, 0.4 + 0.02 * i, 0.7 + 0.06 * i); tone(u, { f: 130, fEnd: 48, dur: 0.15, g: 0.32, day: 1 }); tone(u, { f: [784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349][i], dur: 0.6, g: 0.07, a: 0.002, wet: 0.6 }); }); manh(t + 1.1, 9, 0.6, 0.075); nen(t + 1.04, 0.5, 0.55, 110); },
  'ult:hoa': t => { rong(t, 0.55, 1.1); nen(t, 0.55, 0.4, 130); lap(8, i => { const u = t + 0.02 + i * 0.077; tone(u, { f: 150 - 5 * i, fEnd: 45, dur: 0.17, g: 0.36, a: 0.002, day: 1 }); noise(u, { ft: 'lowpass', f: 2200, fEnd: 300, dur: 0.24, g: 0.36, q: 0.8, a: 0.004 }); }); lua(t + 0.6, 0.6, 1.1, 0.02); noise(t, { ft: 'lowpass', f: 500, fEnd: 130, dur: 1.9, h: 0.6, g: 0.4, q: 0.7, a: 0.05, wet: 0.35 }); },
  'ult:phong': t => { nen(t, 0.55, 0.45, 120); noise(t, { f: 420, mid: 1300, fEnd: 480, dur: 3.3, h: 2.3, g: 0.6, q: 1.6, a: 0.25, am: [4, 0.6], pan: [-0.7, 0.7] }); noise(t, { f: 1500, mid: 2800, fEnd: 1400, dur: 3.2, h: 2.2, g: 0.26, q: 2.4, a: 0.3, am: [8, 0.8], pan: [0.7, -0.7] }); noise(t, { ft: 'lowpass', f: 260, dur: 3.2, h: 2.4, g: 0.42, q: 0.8, a: 0.2 }); lap(11, i => chem(t + 0.12 + i * 0.25, 0.22, 0.75 + 0.05 * i, 0.2, i % 2 ? [-0.8, 0.8] : [0.8, -0.8])); gio(t + 2.9, 0.5, 0.7, 380, 1700); },
};
// núm chỉnh từng chiêu cho đỉnh và độ to đều nhau, đo bằng _offline
const MUC = { kiemkhi: 1.59, tuloi: 1.65, vankiem: 2.63, hanbang: 1.62, toanphong: 1.7, lietdiem: 1.42, loidon: 1.52, suongtoa: 1.7, hoalong: 2.01, phongdon: 4.13, thienloi: 0.84, xichviem: 0.87, bangxuyen: 1.4, phongnhan: 2.63, ngukiem: 1.58, 'link:tamlien': 1.71, 'link:loidinh': 1.24, 'link:bangphong': 1.19, 'link:longviem': 1.22, 'link:phonganh': 2.47, 'link:phongthang': 1.73, 'link:cukiem': 0.94, 'link:hoahoan': 1.35, 'link:loianh': 1.39, 'link:bangliet': 1.28, 'guard:kimquang': 1.1, 'guard:huyenbang': 1.64, 'guard:phongthan': 1.93, 'ult:kiem': 1.4, 'ult:loi': 0.68, 'ult:bang': 1.02, 'ult:hoa': 1.48, 'ult:phong': 1.45 };

const GAP = { hit: 0.045, trung: 0.045, swing: 0.03, kill: 0.04, loot: 0.12, react: 0.09, click: 0.03, cast: 0.05, hurt: 0.08, shieldBreak: 0.3, boss: 1, growl: 0.5, roar: 0.8, howl: 1.2, root: 0.12, slam: 0.15, whoosh: 0.06, hop: 0.1 };

export function sfx(k, a) {
  if (k === 'trung') return gomTrung(a);
  if (k === 'chieu') { chieuCuoi = a; const r = RUNG[a]; if (r && !a.startsWith('ult:')) rung(r, a.includes(':') ? 2 : 1); }
  phat(k, a);
}
function phat(k, a, now = ctx?.currentTime) {
  if (!ctx || ctx.state !== 'running' || !SFX[k] || vol().s <= 0) return;
  if (now - (last[k] ?? -9) < (GAP[k] ?? 0.02) && !(k === 'trung' && a.w > last.w * 1.6)) return; // cú nặng hơn hẳn được chen vào
  if (voices > 28 && !['react', 'ult', 'chieu', 'bossKill', 'level', 'gacha', 'shieldBreak'].includes(k)) return;
  last[k] = now; if (k === 'trung') last.w = a.w; voices++; setTimeout(() => voices--, 400);
  try { SFX[k](now + (k === 'trung' || k === 'chieu' || k === 'swing' ? 0.008 : 0.03), a); } catch (e) { } // chiêu và cú trúng phải khớp hình nên phát gần như ngay
}
// Mọi cú trúng trong cùng một khung gộp thành một tiếng và một nhịp rung, theo cú nặng nhất
let gom = null, chieuCuoi = '';
function gomTrung(a) {
  if (!gom) { gom = { el: a.el, crit: false, w: 0, n: 0, moi: 0, tay: 0 }; queueMicrotask(xaTrung); }
  gom.n++; gom.moi = doNang(a.w, a.crit); gom.crit ||= !!a.crit; if (a.w > gom.w) { gom.w = a.w; gom.el = a.el; }
}
function xaTrung() {
  const G = gom; gom = null; phat('trung', G);
  // rung theo độ nặng; vết bỏng, vũng lửa (rất nhẹ) thì không rung
  const k = G.tay; if (k >= 0.13) rung(k < 0.35 ? 9 : k < 0.6 ? 17 : k < 0.85 ? 30 : [36, 24, 14], k < 0.35 ? 1 : k < 0.6 ? 2 : 3);
}

// ---------- rung ----------
const VIB = { hit: 10, crit: 22, hurt: 35, react: 45, perfect: [18, 40, 18], ult: [30, 40, 90], shieldBreak: 70, bossKill: [60, 50, 160], level: [25, 60, 25], gacha: [40, 60, 40, 60, 140], dodge: 8 };
const BAC = { hurt: 3, react: 3, perfect: 4, ult: 4, shieldBreak: 4, bossKill: 5, level: 5, gacha: 5 }; // bậc ưu tiên, còn lại là 1
const nhip = (n, a, b, cuoi) => Array.from({ length: n * 2 - 1 }, (_, i) => i % 2 ? b : cuoi && i === n * 2 - 2 ? cuoi : a);
// nhịp rung lúc ra chiêu: [rung, nghỉ, rung, ...] tính bằng mili giây, khớp mốc với tiếng
const RUNG = {
  kiemkhi: 18, vankiem: [10, 450, ...nhip(5, 9, 110)], tuloi: [9, 34, 24], hanbang: 34, toanphong: nhip(6, 13, 187), lietdiem: [9, 405, 34], loidon: [12, 20, 12, 20, 12, 140, 26], hoalong: nhip(3, 10, 24), phongdon: 26, suongtoa: [30, 60, 10],
  thienloi: [9, 90, ...nhip(5, 20, 330, 40)], xichviem: nhip(12, 14, 86), bangxuyen: [32, 24, ...nhip(6, 9, 38)], phongnhan: nhip(3, 11, 26), ngukiem: nhip(6, 8, 38),
  'link:tamlien': nhip(3, 16, 34), 'link:loidinh': nhip(5, 24, 56), 'link:bangphong': [48, 30, 16], 'link:longviem': [12, 236, 60], 'link:phonganh': nhip(5, 13, 87), 'link:phongthang': [26, 40, 14, 40, 9], 'link:cukiem': [9, 388, 75, 40, 18], 'link:hoahoan': [36, 30, 22, 30, 12], 'link:loianh': nhip(5, 15, 95), 'link:bangliet': [44, 24, ...nhip(4, 10, 40)],
  'guard:kimquang': [34, 50, 16], 'guard:huyenbang': [...nhip(4, 9, 46), 40, 32], 'guard:phongthan': [12, 36, 20],
  'ult:kiem': [40, 440, ...nhip(3, 55, 395), 420, 60], 'ult:loi': [20, 125, ...nhip(3, 75, 425)], 'ult:bang': nhip(9, 24, 106, 90), 'ult:hoa': [70, 25, ...nhip(7, 30, 47), 40, 90], 'ult:phong': [50, 70, ...nhip(11, 18, 232, 40)],
};
const cham = { het: 0, bac: 0, hen: [] };
// phát một nhịp rung; nhịp đang chạy chỉ bị cắt bởi nhịp có bậc cao hơn
function rung(p, bac = 1) {
  if (S?.set?.vib === false || !p) return;
  const now = performance.now(), L = typeof p === 'number' ? [p] : p; if (now < cham.het && bac <= cham.bac) return;
  // nghỉ ít nhất 60 ms sau mỗi nhịp để tay còn phân biệt được từng cú
  cham.het = now + L.reduce((a, b) => a + b, 0) + 60; cham.bac = bac; cham.hen.forEach(clearTimeout); cham.hen = [];
  const H = window.Capacitor?.Plugins?.Haptics;
  try {
    if (!H) { navigator.vibrate?.(p); return; }
    const cu = d => { try { (d <= 40 ? H.impact({ style: d <= 12 ? 'LIGHT' : d <= 25 ? 'MEDIUM' : 'HEAVY' }) : H.vibrate({ duration: d }))?.catch?.(() => { }); } catch (e) { } };
    let t = 0; L.forEach((d, i) => { if (i % 2 === 0) { if (t) cham.hen.push(setTimeout(cu, t, d)); else cu(d); } t += d; });
  } catch (e) { }
}
export function vib(k) {
  if ((k === 'hit' || k === 'crit') && gom) { gom.tay = Math.max(gom.tay, gom.moi); return; } // game gọi ngay sau tiếng trúng: chờ gộp cả khung
  rung(k === 'ult' && RUNG[chieuCuoi] || (VIB[k] ?? k), BAC[k] || 1);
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
  gn.gain.value = 0; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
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
  on('pet', e => { if (e.t === 'sao') sfx('petSao', e.s); else if (e.t === 'bac') { sfx(e.ok ? 'petBac' : 'petHut', e.k); if (e.ok) vib('level'); } });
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
// kiểm thử: dựng ngoại tuyến một tiếng (tên, tham số) hoặc cả chuỗi [[giây, tên, tham số], ...] qua đúng mạch thật.
// pk, rms: tiếng gốc ở âm lượng 100% trước khi nén. ra, raRms: ở loa. cong: phần nghìn mẫu bị chặn đỉnh bẻ cong. ms: độ dài nghe được
const CHO = 0.5; // bộ nén cần chừng này giây mới về trạng thái nghỉ, như lúc đang chơi
export async function _offline(k, a, secs = 1.5, giu = false) {
  const sv = { ctx, master, sfxBus, musBus, sfxWet, musWet, duck, verb, noiseBuf }, d0 = { ...don };
  const oc = new OfflineAudioContext(4, Math.floor(44100 * (secs + CHO)), 44100), M = oc.createChannelMerger(4), noi = (n, c) => { const g = oc.createGain(); g.channelCount = 2; g.channelCountMode = 'explicit'; n?.connect(g); const s = oc.createChannelSplitter(2); g.connect(s); s.connect(M, 0, c); s.connect(M, 1, c + 1); return g; };
  M.connect(oc.destination); ctx = oc; don.v = don.t = 0;
  try { dungMach(oc, noi(null, 2)); noi(sfxBus, 0); for (const [t, n, x] of Array.isArray(k) ? k : [[0, k, a]]) SFX[n](t + CHO, x); } finally { ({ ctx, master, sfxBus, musBus, sfxWet, musWet, duck, verb, noiseBuf } = sv); Object.assign(don, d0); }
  const b = await oc.startRendering(), do2 = c => { let pk = 0, s = 0, n = 0, q = 0; for (const i of [c, c + 1]) { const d = b.getChannelData(i); for (let j = 0; j < d.length; j++) { const v = Math.abs(d[j]); if (v > pk) pk = v; if (v > 0.6) q++; if (v > 0.01) n = Math.max(n, j); s += v * v; } } return { pk: +pk.toFixed(3), rms: +Math.sqrt(s / b.length / 2).toFixed(4), ms: Math.max(0, Math.round(n / 44.1 - CHO * 1000)), q: +(q / b.length / 2 * 1000).toFixed(2) }; };
  const g = do2(0), r = do2(2), kq = { pk: g.pk, rms: g.rms, ms: g.ms, ra: r.pk, raRms: r.rms, cong: r.q };
  if (giu) kq.song = [b.getChannelData(2), b.getChannelData(3)];
  return kq;
}
export const _ma = () => Object.keys(CHIEU);
