// Vân Kiếm Lục — luật lưới Đan Điền (thuần tính toán, không đụng giao diện hay bản lưu)
// Lưới 5×5, ô là số 0..24 (hàng*5 + cột), tập ô là mặt nạ 25 bit.
import { DAN } from './data.js';

export const CORE = 1 << 12;
const ALL = (1 << 25) - 1;
let CL = 0, CR = 0; for (let y = 0; y < 5; y++) { CL |= 1 << (y * 5); CR |= 1 << (y * 5 + 4); }
const DIA = (() => { let m = 0; for (let i = 0; i < 25; i++) if (Math.abs(i % 5 - 2) + Math.abs((i / 5 | 0) - 2) <= 2) m |= 1 << i; return m; })();
const CORN = 1 | 1 << 4 | 1 << 20 | 1 << 24;
// ô mở theo cảnh giới: Trúc Cơ 12, Kim Đan 20, Nguyên Anh trở lên 24 (chưa tính ô lõi)
export const openMask = k => (k < 1 ? 0 : k === 1 ? DIA : k === 2 ? ALL & ~CORN : ALL) & ~CORE;
export const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
export const cellsOf = m => { const o = []; for (let i = 0; i < 25; i++) if (m >> i & 1) o.push(i); return o; };
export const near = m => ((m & ~CR) << 1 | (m & ~CL) >>> 1 | m << 5 | m >>> 5) & ALL;

const RAW = { I2: [[0, 0], [1, 0]], I3: [[0, 0], [1, 0], [2, 0]], L3: [[0, 0], [0, 1], [1, 1]], O4: [[0, 0], [1, 0], [0, 1], [1, 1]], L4: [[0, 0], [0, 1], [0, 2], [1, 2]], T4: [[0, 0], [1, 0], [2, 0], [1, 1]] };
export const SHAPES = Object.keys(RAW);
export const SHAPE_NAMES = { I2: 'Thanh ngắn', I3: 'Thanh dài', L3: 'Góc nhỏ', O4: 'Khối vuông', L4: 'Móc câu', T4: 'Chữ đinh' };
// ROT[hình][góc xoay] = { c: [[x, y]…], w, h }
export const ROT = {};
for (const k of SHAPES) {
  let s = RAW[k]; ROT[k] = [];
  for (let r = 0; r < 4; r++) {
    const a = Math.min(...s.map(p => p[0])), b = Math.min(...s.map(p => p[1])); s = s.map(([x, y]) => [x - a, y - b]);
    ROT[k].push({ c: s, w: Math.max(...s.map(p => p[0])) + 1, h: Math.max(...s.map(p => p[1])) + 1 }); s = s.map(([x, y]) => [-y, x]);
  }
}
export const sizeOf = sh => RAW[sh].length;
export function maskAt(sh, r, x, y) {
  let m = 0; for (const [a, b] of ROT[sh][r].c) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X > 4 || Y > 4) return 0; m |= 1 << (Y * 5 + X); } return m;
}
export const maskOf = p => (p.x >= 0 && p.y >= 0 ? maskAt(p.s, p.r, p.x, p.y) : 0);

// ---------- tương sinh: Phong → Hỏa → Kiếm → Lôi → Băng → Phong ----------
export const CYCLE = ['phong', 'hoa', 'kiem', 'loi', 'bang'];
const at = Object.fromEntries(CYCLE.map((e, i) => [e, i]));
export const sinh = (a, b) => { const d = (at[a] - at[b] + 5) % 5; return d === 1 || d === 4; };
export const partners = e => [CYCLE[(at[e] + 4) % 5], CYCLE[(at[e] + 1) % 5]];

export const pieceStat = p => { const [k, v] = DAN.stat[p.e]; return [k, v * sizeOf(p.s) * DAN.mult[p.q]]; };
// tính điểm cộng hưởng & chỉ số từ các mảnh đang nằm trên lưới
export function evalDan(list, open) {
  const L = list.map(p => ({ p, m: maskOf(p) })).filter(o => o.m && (o.m & ~open) === 0), links = [], core = [], add = { atkP: 0, hpP: 0, defP: 0, cdmg: 0, skill: 0, aspd: 0 }, els = new Set(); let cells = 0;
  L.forEach((o, i) => {
    const nb = near(o.m); cells += bits(o.m); els.add(o.p.e); if (nb & CORE) core.push(o);
    const [k, v] = pieceStat(o.p); add[k] += v;
    for (let j = i + 1; j < L.length; j++) if (nb & L[j].m && sinh(o.p.e, L[j].p.e)) links.push([o, L[j]]);
  });
  const five = els.size === 5, pts = cells * DAN.cell + links.length * DAN.link + core.length * DAN.core + (five ? DAN.five : 0);
  for (const k of ['atkP', 'hpP', 'defP']) add[k] += pts * DAN.pt;
  return { L, links, core, five, cells, total: bits(open), pts, add, els };
}

// ---------- Tự xếp: tham lam có nhìn ô lẻ, thử vài lượt có nhiễu rồi lấy lượt mạnh nhất ----------
// w: mỗi 1% của từng chỉ số đáng bao nhiêu phần trăm lực chiến
const PL = {};
const placesOf = sh => PL[sh] ||= (() => { const seen = new Set(), o = []; for (let r = 0; r < 4; r++) for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const m = maskAt(sh, r, x, y); if (m && !seen.has(m)) { seen.add(m); o.push({ m, r, x, y, n: near(m) }); } } return o; })();
export const scoreOf = (E, w) => Object.keys(E.add).reduce((a, k) => a + E.add[k] * (w[k] || 0), 0);
export function autoDan(pieces, open, w, tries = 10, rnd = Math.random) {
  const wp = DAN.pt * (w.atkP + w.hpP + w.defP), val = new Map(pieces.map(p => { const [k, v] = pieceStat(p); return [p, v * (w[k] || 0) + sizeOf(p.s) * DAN.cell * wp]; }));
  let best = null, bs = -1;
  for (let t = 0; t < tries; t++) {
    let free = open; const left = new Set(pieces), pl = [], els = new Set(), nz = t ? 0.35 : 0;
    for (;;) {
      let b = null, bv = 0;
      const tried = new Set();
      for (const p of left) {
        const key = p.s + p.e + p.q; if (tried.has(key)) continue; tried.add(key); // mảnh giống hệt nhau chỉ xét một lần
        const base = val.get(p) + (els.has(p.e) ? 0 : DAN.five / 5 * wp);
        for (const q of placesOf(p.s)) {
          if (q.m & ~free) continue;
          let v = base + (q.n & CORE ? DAN.core * wp : 0); for (const o of pl) if (q.n & o.m && sinh(p.e, o.p.e)) v += DAN.link * wp;
          const f = free & ~q.m, nf = near(f); v -= bits(f & ~nf) * 3 * wp; // ô bị cô lập là ô chết
          v = v / Math.sqrt(bits(q.m)) * (1 + (rnd() - 0.5) * nz);
          if (!b || v > bv) { b = { p, m: q.m, q }; bv = v; }
        }
      }
      if (!b) break;
      pl.push(b); els.add(b.p.e); left.delete(b.p); free &= ~b.m;
    }
    const s = scoreOf(evalDan(pl.map(o => ({ ...o.p, r: o.q.r, x: o.q.x, y: o.q.y })), open), w);
    if (s > bs) { bs = s; best = pl; }
  }
  return { score: bs, pl: (best || []).map(o => ({ i: o.p.i, r: o.q.r, x: o.q.x, y: o.q.y })) };
}
