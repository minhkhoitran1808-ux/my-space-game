// Vân Kiếm Lục — map 7 "Thương Hải Long Cung": tám nơi trên biển, nước lên xuống theo triều.
// Vòng ngoài nối bằng cầu gỗ luôn khô. Bãi Rạn ở giữa nối ra sáu phía bằng đường cát: triều rút thì lộ ra, triều đầy phải lội.
// Long Cung nằm dưới mặt biển: nước tách làm hai, tường nước bao quanh sân.
import * as THREE from 'three';
import { U, NOISE, CLOUDS, NEAR } from './look.js';
import { rng, Scatter, softRamp } from './foliage.js';
import { buildVillage } from './village.js';
import { V, mix, sm, vn, fbm, tm, grass, noiseTex } from './map1.js';
import { kit } from './map5.js';
import { TIDE, tickTide } from './trieu.js';
import { GATE_Q7, place7, CLEAR7 } from './quest7.js';
import { S } from './state.js';

const TAU = Math.PI * 2, HI = 0, LO = -2.1; // mặt biển lúc triều đầy và lúc rút cạn
export const Group = THREE.Group; // trang dạo riêng cần tạo nhóm cảnh mà không nạp thêm bản three
export const seaY = () => mix(LO, HI, TIDE.k);

// ---------- bố cục ----------
// đảo: [x, z, bán kính, cao]
export const ISL = [[0, 5, 35, 1.6], [-56, -38, 22, 1.5], [56, -36, 22, 1.4], [66, -94, 18, 4], [0, -82, 28, -0.4], [-62, -102, 22, 1.3], [-50, -160, 28, -0.35], [52, -156, 24, 1.4], [0, -162, 13, 1.5]];
const REEF = [0, 0, 0, 0, 1, 0, 1, 0, 0], A0 = [1.2, 2.6, 0.4, 0.9, 3.3, 5.1, 2.1, 0.2, 4];
const GATE = 8, ARENA = [0, -220], SEAT = -9, RA = 31.5, HOLE = [52, -156], TOWER = [71, -100];
const rad = (i, a) => ISL[i][2] * (1 + 0.06 * Math.sin(2 * a + A0[i]) + 0.045 * Math.sin(3 * a + A0[i] * 2) + 0.02 * Math.sin(7 * a + A0[i] * 3));
const islD = (x, z) => { let b = 99, k = 0; ISL.forEach((q, i) => { const X = x - q[0], Z = z - q[1], d = Math.hypot(X, Z), e = d > q[2] * 1.3 + 14 ? d - q[2] : d - rad(i, Math.atan2(Z, X)); if (e < b) { b = e; k = i; } }); return [b, k]; };
const hyp = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
const link = (a, b) => { const A = ISL[a], C = ISL[b], L = Math.hypot(C[0] - A[0], C[1] - A[1]); return { a, b, L, dx: (C[0] - A[0]) / L, dz: (C[1] - A[1]) / L, x: A[0], z: A[1] }; };
const bt = (b, x, z) => [(x - b.x) * b.dx + (z - b.z) * b.dz, (x - b.x) * -b.dz + (z - b.z) * b.dx];
// cầu gỗ: đảo a, đảo b, chặng nhiệm vụ phải mở (0: có sẵn)
export const BR = [[0, 1, 0], [0, 2, 0], [2, 3, 0], [3, 7, 0], [6, GATE, 0], [7, GATE, 0], [1, 5, 1], [5, 6, 1]].map(([a, b, g]) => { const l = link(a, b), e = i => REEF[i] ? 1.5 : i === GATE ? 2.2 : i === 3 ? 3 : 4.5; l.g = g; l.t0 = rad(a, Math.atan2(l.dz, l.dx)) - e(a); l.t1 = l.L - rad(b, Math.atan2(-l.dz, -l.dx)) + e(b); return l; });
const HWB = 2.35, bY = (b, t) => { const k = Math.min(1, Math.max(0, (t - b.t0) / (b.t1 - b.t0))); return b.y0 + (b.y1 - b.y0) * k * k * (3 - 2 * k) + Math.sin(k * Math.PI) * 0.8; };
const brD = (b, x, z) => { const [t, s] = bt(b, x, z); return Math.max(Math.abs(s) - HWB, b.t0 - t, t - b.t1); };
// đường cát từ Bãi Rạn ra sáu phía, mỗi đường uốn một kiểu
export const BARS = [[0, 2.5], [1, -5], [2, 5], [3, -5], [6, 6], [7, -7], [GATE, 4]].map(([b, bend]) => Object.assign(link(4, b), { bend }));
const barD = (b, x, z) => { const [t, s] = bt(b, x, z), k = Math.min(1, Math.max(0, t / b.L)); return Math.hypot(Math.abs(s - Math.sin(k * TAU) * b.bend), Math.max(0, -t, t - b.L)); };
const nearBar = (x, z) => BARS.reduce((k, b) => Math.min(k, barD(b, x, z)), 99), nearB = (x, z) => BR.reduce((k, b) => Math.min(k, brD(b, x, z)), 99);
// Thủy Triều Động: vành đá quanh lòng hang, hai vòm ra vào
const ARCH = [Math.atan2(74, -52), Math.atan2(62, 14)], RI = 10, RO = 14;
const archS = (x, z) => { const X = x - HOLE[0], Z = z - HOLE[1]; return Math.min(...ARCH.map(a => { const t = X * Math.cos(a) + Z * Math.sin(a); return t > 0 ? Math.abs(-X * Math.sin(a) + Z * Math.cos(a)) : 99; })); };
const wallD = (x, z) => { const r = hyp(HOLE, x, z); return r > 20 ? -5 : Math.min(r - RI, RO - r, archS(x, z) - 2.3); }; // > 0: trong đá
// Long Cung: vùng biển tách đôi (âm: khô)
const CZ0 = -168, CZ1 = -194, CW = 4.7;
const dryD = (x, z) => Math.min(hyp(ARENA, x, z) - RA, Math.max(Math.abs(x) - CW, z - CZ0, -200 - z), Math.max(Math.abs(x) - 15, z + 240, -262 - z));
const walkD = (x, z) => Math.min(hyp(ARENA, x, z) - 28.6, Math.max(Math.abs(x) - 3.9, z - CZ0 - 3, -200 - z));

const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
const segD = (x, z, a, b) => { const X = b[0] - a[0], Z = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z))); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t); };
const pathD = (x, z) => { let d = 99; for (const b of [...BR, ...BARS]) { const A = ISL[b.a], C = ISL[b.b]; if (REEF[b.a] && hyp(A, x, z) < 19) continue; d = Math.min(d, segD(x, z, b.a ? A : [0, -8], C) + Math.sin((x + z) * 0.17) * 0.5); } return Math.min(d, Math.abs(hyp(HOLE, x, z) - 17.5)); };
const KEEP = [[TOWER, 6], [[-75, -106], 8], [[-49, -98], 6.5], [HOLE, 15], [ISL[GATE], 9], [[-68, -32], 5], [[-58, -52], 4.5]];

function landH(x, z) {
  const [d, i] = islD(x, z), q = ISL[i], n = fbm(x * 0.045 + 3, z * 0.045 + 9) - 0.42; let y;
  if (REEF[i]) y = d < -8 ? q[3] : mix(q[3], 0.75 + n * 2, sm(-8, -5, d)) - sm(-3.5, 0, d) * (0.85 + n * 2); // rạn vòng: lòng trũng, vành cát
  else y = mix(-0.1, q[3] + n * 3.4 * sm(0, 8, vilD(x, z)) * sm(-5, -11, d) * KEEP.reduce((k, [c, r]) => k * sm(r, r + 4, hyp(c, x, z)), 1), sm(0, i === 3 ? -8 : -6, d));
  if (d > 0) y = -0.1 - 0.32 * Math.min(d, 2.6) - sm(2.4, 9, d) * 5.2;
  const s = nearBar(x, z); y = REEF[i] && d < 0 ? mix(-0.5, y, sm(2, 5, s)) : Math.max(y, -0.55 + (vn(x * 0.3, z * 0.3) - 0.5) * 0.2 - sm(2.8, 9, s) * 5.6);
  return y;
}
function rawH(x, z, land) {
  let y = landH(x, z); const r = hyp(HOLE, x, z);
  if (r < 17) { y = mix(-0.5, y, sm(RO - 1, RO + 2, r)); const a = archS(x, z); if (a < 5) y = mix(-0.5, y, Math.max(sm(2.4, 4, a), sm(RO + 1, RO + 3, r))); y += sm(-0.3, 1.1, wallD(x, z)) * (7.5 + vn(x * 0.35, z * 0.35) * 5); }
  if (dryD(x, z) < 1.4) y = Math.max(SEAT, mix(ISL[GATE][3], SEAT, sm(CZ0, CZ1, z)));
  else if (z < -178) y = Math.min(y, mix(-5.5, SEAT + 0.9, sm(-178, -192, z)) - vn(x * 0.12, z * 0.12) * 1.6);
  if (land) { for (const b of BR) if (brD(b, x, z) < 1.4) y = Math.min(y, bY(b, bt(b, x, z)[0]) - 0.4); return y; } // đất nhường chỗ cho ván cầu
  for (const b of BR) if (brD(b, x, z) < 1.6) return Math.max(y, bY(b, bt(b, x, z)[0]));
  return y;
}

// ---------- lưới nướng sẵn ----------
const X0 = -99, Z0 = -276, CS = 1.5, NX = 133, NZ = 215;
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), T = new Float32Array(n), D = new Float32Array(n), W = new Float32Array(n), I = new Uint8Array(n);
  for (const b of BR) { b.y0 = 0; b.y1 = 0; const p = (t, k) => Math.max(0.35, landH(b.x + b.dx * t, b.z + b.dz * t)) + k; b.y0 = p(b.t0 - 0.5, 0.06); b.y1 = p(b.t1 + 0.5, 0.06); }
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + k * CS, z = Z0 + j * CS, [d, q] = islD(x, z); D[i] = d; I[i] = q; W[i] = Math.min(d - 2.6, nearBar(x, z) - 3.4); H[i] = rawH(x, z); T[i] = rawH(x, z, 1); }
  return B = { H, T, D, W, I };
}
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}
const isle = (x, z) => B.I[Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / CS))) * NX + Math.min(NX - 1, Math.max(0, Math.round((x - X0) / CS)))];
// khoảng cách tới mép vùng đi được (âm: bên trong)
function DW(x, z) {
  const n = openN(); let d = tri(B.W, x, z); const r = hyp(HOLE, x, z);
  if (n < 1 && isle(x, z) === 5) d = Math.max(d, 1); // cầu chưa nối thì Tàu Ma chỉ nhìn được từ xa
  for (const b of BR) if (b.g <= n) d = Math.min(d, brD(b, x, z) + 0.35);
  if (z < CZ0) d = z < -181 ? walkD(x, z) : Math.min(d, walkD(x, z)); if (n < 3) d = Math.max(d, CZ0 - 1.2 - z);
  if (r < 20) { d = Math.max(d, wallD(x, z) + 0.6); if (n < 2) d = Math.max(d, RO + 0.6 - r); }
  return d;
}
const openN = () => { const q = S?.q7; return q ? Math.max(q.g || 0, GATE_Q7.filter(k => q.i > k).length) : 3; }; // số cửa đã mở, để ở đây chứ không ở quest7.js vì state.js nạp quest7.js
const FL = { k: 0, to: 0, v: 0 }; // nước riêng trong sân Long Cung
const flooded = (x, z) => z < -176 && dryD(x, z) < 0;
// ngoài chỗ đi được thì trả về mặt biển, để máy quay không chìm xuống nước
export function field(x, z) {
  const h = tri(B.H, x, z); if (z < -176 && dryD(x, z) > 0.3) return Math.max(h, 2.5);
  return h < HI && !flooded(x, z) && tri(B.W, x, z) > 0 ? Math.max(h, seaY()) : h;
}
const wet = (x, z) => { const h = tri(B.H, x, z); return flooded(x, z) ? h < SEAT + FL.k * 0.62 - 0.2 : h < seaY() - 0.22; };

export const PLACES = [
  { id: 'bencang', n: 'Bến Cảng', x: -56, z: -38, r: 14, d: 'Thuyền buồm neo kín bến, chẳng chiếc nào dám ra khơi' }, { id: 'langchai', n: 'Làng Chài', x: 56, z: -36, r: 14, d: 'Nhà sàn quay mặt ra biển, lưới còn ướt' },
  { id: 'haidang', n: 'Hải Đăng', x: 66, z: -94, r: 12, d: 'Ngọn đèn giữ đường về cho cả vùng biển' }, { id: 'bairan', n: 'Bãi Rạn', x: 0, z: -82, r: 18, d: 'Triều rút thì sáu đường cát hiện ra từ đây' },
  { id: 'tauma', n: 'Tàu Ma', x: -62, z: -102, r: 13, d: 'Con tàu gãy đôi, đêm nào cũng có người thắp đèn' }, { id: 'rungsanho', n: 'Rừng San Hô', x: -50, z: -160, r: 18, d: 'San hô mọc cao hơn đầu người, sáng lên khi nước về' },
  { id: 'thuytrieu', n: 'Thủy Triều Động', x: HOLE[0], z: HOLE[1], r: 9.5, d: 'Hang sập mái, nước ra vào theo nhịp thở của biển' }, { id: 'longcung', n: 'Long Cung', x: ARENA[0], z: ARENA[1], r: 27, d: 'Nơi biển tách đôi, Hải Giao Vương canh trước điện' }];
place7(PLACES);
// tỉ lệ cua, sứa, ngư nhân trên từng đảo
const MOB = [[0.6, 0.1, 0.3], [0.5, 0.1, 0.4], [0.4, 0.1, 0.5], [0.4, 0.3, 0.3], [0.55, 0.35, 0.1], [0.2, 0.2, 0.6], [0.25, 0.6, 0.15], [0.35, 0.4, 0.25], [0.2, 0.2, 0.6]];
export const M7 = {
  openN, qs: 6, q1: true, walls: true, boss: ARENA, sun: [3, 1.25], nav: [-93, -256, 125, 202], chests: [[-72, -168], [77, -88], [70, -160]], places: PLACES, isle, wet, seaY,
  get tide() { return TIDE.k; },
  tideTo(k, s = 3) { FL.to = Math.min(1, Math.max(0, k)); FL.v = 1 / Math.max(0.1, s); },
  inside: (x, z, pad = 0) => DW(x, z) < (pad < 0 ? 0.5 : -0.5 - pad * 0.1),
  clamp(p) { for (let i = 0; i < 6; i++) { const d = DW(p.x, p.z) + 0.6; if (d <= 0) return; const e = 0.8, gx = DW(p.x + e, p.z) - DW(p.x - e, p.z), gz = DW(p.x, p.z + e) - DW(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * d; p.z -= gz / l * d; } },
  ok: (x, z) => z > -178 && tri(B.D, x, z) < -3.5 && (isle(x, z) !== 5 || openN() > 0) && isle(x, z) !== GATE && vilD(x, z) > 9 && nearB(x, z) > 1 && !KEEP.some(([c, r]) => hyp(c, x, z) < r + 1.5),
  mob(x, z) { const w = MOB[isle(x, z)]; let r = Math.random(); for (let i = 0; i < 3; i++) if ((r -= w[i]) < 0) return i; return 0; },
  depth: z => Math.min(1, Math.max(0, (-20 - z) / 170)),
};

const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }
vec3 vkGrass(vec2 p){ vec4 a = texture2D(tN, p * 0.011), b = texture2D(tN, p * 0.05); vec3 c = mix(vec3(0.2, 0.44, 0.14), vec3(0.5, 0.66, 0.2), smoothstep(0.35, 0.65, a.g * 0.6 + b.g * 0.4)); return mix(c, vec3(0.16, 0.46, 0.34), smoothstep(0.5, 0.7, a.r * 0.6 + b.b * 0.4) * 0.6); }`;
// vân sáng lăn tăn dưới nước, dùng chung cho cát và tường nước
const CAUS = 'float caus(vec2 p, float t){ float a = texture2D(tN, p * 0.055 + vec2(t * 0.012, t * 0.008)).a, b = texture2D(tN, p * 0.07 - vec2(t * 0.01, -t * 0.013)).b; return smoothstep(0.1, 0.0, abs(a - b)); }';
const DRY = `float dryD(vec2 p){ return min(distance(p, vec2(0.0, ${ARENA[1].toFixed(1)})) - ${RA.toFixed(1)}, min(max(abs(p.x) - ${CW.toFixed(1)}, max(p.y - ${CZ0.toFixed(1)}, -200.0 - p.y)), max(abs(p.x) - 15.0, max(p.y + 240.0, -262.0 - p.y)))); }`;
const FOGV = '#include <fog_pars_vertex>', un = (shared, o = {}) => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uTime: U.uTime }, shared, o);

export function buildMap7(world, G, pal, H) { // H: hàm phụ { decor }
  bake(); FL.k = FL.to = 0;
  const r = rng(7171), h = (x, z) => tri(B.H, x, z), D = (x, z) => tri(B.D, x, z);
  const spread = (n, ok, A = [X0 + 6, X0 + (NX - 4) * CS, Z0 + 6, Z0 + (NZ - 4) * CS]) => { const o = []; for (let t = 0; o.length < n && t < n * 70; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const clear = (x, z) => !CLEAR7.some(c => hyp(c, x, z) < c[2]), free = (x, z, p) => vilD(x, z) > 3 && pathD(x, z) > p && nearB(x, z) > 2 && nearBar(x, z) > 3.6 && clear(x, z) && !KEEP.some(([c, q]) => hyp(c, x, z) < q + 1.2);

  // ---------- cây: dừa ven bờ, bụi thấp phía trong ----------
  const trunks = [], palms = spread(74, (x, z) => { const i = isle(x, z), d = D(x, z); if (REEF[i] || i === GATE || d > -2 || d < -13 || !free(x, z, 3.2) || vilD(x, z) < 4 || trunks.some(a => Math.hypot(a[0] - x, a[1] - z) < 4)) return 0; trunks.push([x, z]); world.colliders.push({ x, z, r: 0.45 }); return 1; });
  const Sc = new Scatter(world, G), land = (x, z) => !REEF[isle(x, z)] && h(x, z) > 0.8;
  Sc.put('bush', spread(130, (x, z) => D(x, z) < -4 && land(x, z) && free(x, z, 2.6) ? 1 : 0).map(([x, z]) => [x, h(x, z) - 0.1, z, 0.4 + r() * 0.55, r() * 6.28, new THREE.Color([0x7cc45a, 0x58b07a, 0xf2d060, 0xff9a8a][r() * 4 | 0])]));
  Sc.put('pine', spread(9, (x, z) => (isle(x, z) === 3 || isle(x, z) === 7) && D(x, z) < -2.5 && free(x, z, 3) && !trunks.some(a => Math.hypot(a[0] - x, a[1] - z) < 5) && trunks.push([x, z]) ? 1 : 0).map(([x, z]) => { world.colliders.push({ x, z, r: 0.5 }); return [x, h(x, z) - 0.4, z, 0.7 + r() * 0.35, r() * 6.28, new THREE.Color(0x3a8a76)]; }));
  Sc.finish();

  // ---------- dữ liệu cho mặt đất: độ cao, mật độ cỏ; đường mòn, rạn, đá lát, đáy Long Cung ----------
  const bare = (x, z) => CLEAR7.reduce((k, c) => c[2] < 9 ? k : k * sm(c[2] - 0.6, c[2] + 0.6, hyp(c, x, z)), 1); // chỗ làm việc rộng (kênh nước, mò ngọc) không mọc cỏ
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const x = X0 + (i % NX) * CS, z = Z0 + (i / NX | 0) * CS, p = pathD(x, z), q = B.I[i], d = B.D[i], pal7 = sm(1, -0.5, dryD(x, z)) * sm(CZ0 + 2, CZ0 - 1, z);
    const slab = Math.max(pal7, sm(9.6, 8.6, hyp(ISL[GATE], x, z)), sm(6.4, 5.4, hyp(TOWER, x, z)), q === 1 ? sm(0.4, -0.4, Math.max(Math.abs(x + 72) - 5, Math.abs(z + 38) - 10)) : 0);
    hd[i * 4] = half(B.T[i]); hd[i * 4 + 1] = half(1); hd[i * 4 + 2] = half(REEF[q] ? 0 : 0.5 * sm(1.6, 3.4, p) * (1 - slab) * sm(-4.5, -7, d) * sm(0.2, 1.6, nearB(x, z)) * (hyp(HOLE, x, z) < 15 ? 0 : 1) * bare(x, z)); hd[i * 4 + 3] = half(1);
    md[i * 4] = (1 - sm(1.4, 3, p)) * 255; md[i * 4 + 1] = (REEF[q] ? sm(-1, -8, d) : sm(RI + 1, RI - 3, hyp(HOLE, x, z))) * 255; md[i * 4 + 2] = slab * 255; md[i * 4 + 3] = pal7 * 255;
  }
  const lin = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; world.own.push(t); return t; }, tH = lin(new THREE.DataTexture(hd, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType)), tM = lin(new THREE.DataTexture(md, NX, NZ));
  const uL = { value: seaY() }, uFl = { value: 0 }, shared = { tN: { value: noiseTex() }, tM: { value: tM }, tH: { value: tH }, uB: { value: new THREE.Vector4(X0 - CS / 2, Z0 - CS / 2, NX * CS, NZ * CS) }, uSh: world.uSh, uL, uFl };
  world.anim.push({ o: null, f: (o, t, dt) => { tickTide(dt); uL.value = seaY(); if (FL.k !== FL.to) FL.k += Math.max(-dt * FL.v, Math.min(dt * FL.v, FL.to - FL.k)); uFl.value = FL.k; } });
  ground(world, G, shared); sea(world, G, shared); waterWall(world, G, shared); grass(world, G, shared, r, GLSL, 'm7', 'vec3(1.0, 0.62, 0.5)');
  const K = tools(world, G); palmTrees(world, G, K, palms, h, r); bridges(world, G); props(world, G, K, r, h, D, free, spread, shared); corals(world, G, K, r, h, D, spread, clear); life(world, G, r); abyss(world); H.decor();
  world.mini = minimap(trunks);
}

// ---------- mặt đất: cát, cỏ, rạn san hô, đá lát; phần chìm dưới nước có vân sáng ----------
function ground(world, G, shared) {
  const N = NX * NZ, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), gy = (i, j) => B.T[Math.min(NZ - 1, Math.max(0, j)) * NX + Math.min(NX - 1, Math.max(0, i))], v = V();
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { pos[i * 3] = X0 + k * CS; pos[i * 3 + 1] = B.T[i]; pos[i * 3 + 2] = Z0 + j * CS; v.set(gy(k - 1, j) - gy(k + 1, j), 2 * CS, gy(k, j - 1) - gy(k, j + 1)).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
  const mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position; vkN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uL, uFl; uniform vec3 uFocus; varying vec3 vkP, vkN; vec3 vkGl;\n${NOISE}\n${GLSL}\n${CAUS}`).replace('#include <color_fragment>', `{
      vec2 p = vkP.xz, uv = vkUV(p); vec4 M = texture2D(tM, uv), n1 = texture2D(tN, p * 0.045), n2 = texture2D(tN, p * 0.16 + 0.37); vec3 nn = normalize(vkN); float sl = 1.0 - nn.y, e = n1.a * 0.55 + n2.b * 0.45 - 0.5, y = vkP.y; vkGl = vec3(0.0);
      vec3 sand = mix(vec3(0.86, 0.72, 0.48), vec3(0.98, 0.89, 0.68), n2.g * 0.6 + n1.r * 0.4); float rip = texture2D(tN, vec2(p.x * 0.05 + n1.g * 0.12, p.y * 0.3)).a; sand *= 0.93 + 0.13 * rip;
      vec3 c = mix(sand, vkGrass(p) * (0.85 + 0.3 * n2.g), smoothstep(0.55, 1.05, y + e * 1.1) * smoothstep(0.3, 0.05, M.g));
      c = mix(c, mix(vec3(0.78, 0.63, 0.41), vec3(0.93, 0.82, 0.6), n2.g), smoothstep(0.4, 0.6, M.r + e * 0.7) * step(0.0, y) * 0.9);
      // rạn: mảng tảo xanh, tảo tím trên nền cát trắng
      vec3 rf = mix(vec3(0.9, 0.84, 0.7), vec3(0.22, 0.52, 0.45), smoothstep(0.48, 0.6, n1.g * 0.6 + n2.r * 0.4)); rf = mix(rf, vec3(0.72, 0.36, 0.5), smoothstep(0.56, 0.68, n1.b * 0.65 + n2.a * 0.35)); c = mix(c, rf, M.g * 0.75);
      // đá lát, dưới Long Cung ngả ngọc bích
      { vec2 q = p * 0.5; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 b = abs(fract(q) - 0.5); float id = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 437.5), jo = smoothstep(0.455, 0.48, max(b.x, b.y)); vec3 s = mix(vec3(0.7, 0.68, 0.62), vec3(0.9, 0.86, 0.76), n2.b * 0.5 + id * 0.5); s = mix(s, mix(vec3(0.05, 0.27, 0.36), vec3(0.14, 0.46, 0.5), n2.b * 0.5 + id * 0.5), M.a); c = mix(c, mix(s, s * 0.55, jo), smoothstep(0.4, 0.62, M.b + e * 0.45)); }
      { float rk = smoothstep(0.26, 0.42, sl + (n1.g - 0.5) * 0.2) * smoothstep(0.2, 0.9, y), lay = texture2D(tN, vec2((p.x + p.y) * 0.012, y * 0.09)).g; vec3 rock = mix(vec3(0.33, 0.38, 0.42), vec3(0.62, 0.62, 0.58), n2.b); rock = mix(rock, vec3(0.78, 0.74, 0.64), smoothstep(0.52, 0.64, lay) * 0.6); c = mix(c, rock, rk * (1.0 - M.b)); }
      { vec2 q = p - vec2(${ARENA[0].toFixed(1)}, ${ARENA[1].toFixed(1)}); float R = length(q); if (R < 28.0) { float a = atan(q.y, q.x), l = max(smoothstep(0.2, 0.05, abs(R - 26.4)), smoothstep(0.12, 0.03, abs(R - 25.2))); l = max(l, smoothstep(0.14, 0.03, abs(R - 12.0)));
        float sc = abs(sin(a * 12.0)) * 1.9; l = max(l, smoothstep(0.14, 0.04, abs(R - 21.5 - sc))); l = max(l, smoothstep(0.12, 0.04, abs(R - 17.0 - abs(sin(a * 12.0 + 1.57)) * 1.9))); // vảy sóng
        for (float i = 0.0; i < 3.0; i++) { float w = a + i * 2.0944 + log(max(R, 0.5)) * 1.6; l = max(l, smoothstep(0.12, 0.03, abs(sin(w * 0.5)) * R * 0.5) * step(1.5, R) * step(R, 12.0)); }
        vkGl += mix(vec3(0.15, 0.85, 0.95), vec3(1.0, 0.85, 0.4), 0.5 + 0.5 * sin(a * 3.0 - uTime * 0.8)) * l * (0.85 + 0.25 * sin(uTime * 1.8 - R * 0.5)); } }
      vkGl += vec3(0.08, 0.75, 0.7) * smoothstep(11.0, 7.0, distance(p, vec2(${HOLE[0].toFixed(1)}, ${HOLE[1].toFixed(1)}))) * smoothstep(0.54, 0.64, n1.g * 0.6 + n2.r * 0.4) * (0.45 + 0.2 * sin(uTime * 1.3 + p.x * 0.6)); // tảo phát sáng trong động
      // cát ướt, vân sáng và màu nước
      float lv = mix(uL, ${SEAT.toFixed(1)} + uFl * 0.62, M.a), wt = smoothstep(0.35, 0.0, y - max(uL, -0.35) + e * 0.3) * (1.0 - M.a); c *= mix(vec3(1.0), vec3(0.72, 0.7, 0.68), wt);
      float dp = max(0.0, lv - y); c = mix(c, c * vec3(0.5, 0.86, 0.92), smoothstep(0.0, 1.2, dp)); c = mix(c, vec3(0.04, 0.3, 0.42), smoothstep(1.4, 7.0, dp) * 0.7);
      vkGl += vec3(0.5, 0.75, 0.6) * c * caus(p, uTime) * (smoothstep(0.05, 0.5, dp) * smoothstep(5.0, 0.8, dp) * 0.9 + M.a * 0.55);
      c *= vkNear(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * 1.02 * mix(vec3(1.0), vec3(0.78, 0.83, 0.92), smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += vkGl;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'm7ground'; const Q = 6, A = new THREE.BufferAttribute(pos, 3), Bn = new THREE.BufferAttribute(nor, 3);
  for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) {
    const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i, t = Math.max(B.T[a], B.T[a + 1], B.T[a + NX], B.T[a + NX + 1]); if (t < -4.8 && dryD(X0 + i * CS, Z0 + j * CS) > 14) continue; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.T[a]); hi = Math.max(hi, B.T[a]); } // đáy sâu nước đục, khỏi vẽ
    if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS), Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; G.add(m);
  }
}

// ---------- mặt biển ----------
function sea(world, G, shared) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 8, 8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: un(shared, { uSky: { value: new THREE.Color(0xa8dcf4) } }), vertexShader: `varying vec3 vP;\n${FOGV}\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tN, tH; uniform vec4 uB; uniform float uTime; uniform vec3 uSky; varying vec3 vP;\n${DRY}\n${CAUS}
      void main(){ vec2 p = vP.xz; float dr = dryD(p); if (dr < 0.0 && p.y < -171.0) discard; vec2 uv = (p - uB.xy) / uB.zw; float inn = step(0.004, uv.x) * step(uv.x, 0.996) * step(0.004, uv.y) * step(uv.y, 0.996), dep = mix(9.0, vP.y - texture2D(tH, uv).r, inn); if (dep < -0.12) discard; dep += smoothstep(1.2, 3.2, dep) * (3.4 - vP.y); // chỗ sâu giữ nguyên màu dù triều lên hay xuống
       
        float far = smoothstep(60.0, 260.0, distance(p, cameraPosition.xz)); vec4 a = texture2D(tN, p * 0.02 + vec2(uTime * 0.006, uTime * 0.004)), b = texture2D(tN, p * 0.085 - vec2(uTime * 0.012, -uTime * 0.016)), s = texture2D(tN, p * 0.004 - uTime * 0.0008);
        vec3 c = mix(vec3(0.42, 0.9, 0.84), vec3(0.08, 0.62, 0.72), smoothstep(0.1, 1.8, dep)); c = mix(c, vec3(0.015, 0.27, 0.5), smoothstep(1.4, 6.0, dep + (s.g - 0.5) * 3.0)); c = mix(c, c * 1.35 + 0.03, smoothstep(0.52, 0.64, a.g * 0.6 + b.g * 0.4) * 0.5);
        vec3 v = normalize(cameraPosition - vP), n = normalize(vec3((b.r + a.b - 1.0) * 0.5, 1.0, (b.b + a.r - 1.0) * 0.5)), r = reflect(-v, n); float fr = pow(1.0 - clamp(dot(v, n), 0.0, 1.0), 4.0); c = mix(c, uSky, fr * 0.7);
        c += vec3(1.0, 0.93, 0.75) * pow(max(dot(r, normalize(vec3(-0.62, 0.62, 0.48))), 0.0), 120.0) * 1.5;
        c += vec3(0.5, 0.7, 0.65) * caus(p * 0.8, uTime * 1.3) * 0.2 * (1.0 - far) * smoothstep(6.0, 1.0, dep);
        float w = b.b - 0.5, fo = smoothstep(0.3, 0.12, dep + w * 0.35 + 0.08 * sin(uTime * 1.1 + a.r * 9.0)); // bọt sát bờ và ba lớp sóng chạy vào
        float ph = dep * 2.6 + uTime * 0.55 + a.a * 2.0, ln = smoothstep(0.86, 0.97, sin(ph * 2.2)) * smoothstep(2.4, 0.3, dep) * smoothstep(0.42, 0.56, b.a); float cap = smoothstep(0.71, 0.76, b.g * 0.5 + a.b * 0.5) * smoothstep(3.0, 6.0, dep) * (1.0 - far);
        fo = max(fo, max(ln * 0.75, cap * 0.7)); fo = max(fo, smoothstep(0.9, 0.2, dr + w * 0.9) * step(p.y, -171.0)); c = mix(c, vec3(0.96, 1.0, 1.0), clamp(fo, 0.0, 1.0));
        gl_FragColor = vec4(c, max(mix(0.38, 0.97, smoothstep(0.0, 3.2, dep)), fo) * smoothstep(-0.12, 0.05, dep));\n#include <fog_fragment>\n}` }));
  m.renderOrder = 1; m.frustumCulled = false; G.add(m); world.anim.push({ o: m, f: (o, t, dt, c) => { o.position.set(c.x, shared.uL.value + Math.sin(t * 0.8) * 0.035, c.z); } });
}

// ---------- tường nước quanh Long Cung và màn nước ở cửa khóa ----------
const WALLV = `attribute float aY; uniform float uL; varying vec3 vP; varying float vY;\n${FOGV}\nvoid main(){ vec3 p = position; vY = aY; p.y = mix(p.y, max(p.y, uL + 0.05), aY); vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`;
function waterWall(world, G, shared) {
  const P = []; const a0 = Math.asin(CW / RA), a1 = Math.PI - Math.asin(15 / RA); // góc đo từ hướng nam
  for (let z = CZ0 - 3; z > ARENA[1] + Math.cos(a0) * RA; z -= 1.5) P.push([CW, z]); for (let i = 0; i <= 44; i++) { const a = mix(a0, a1, i / 44); P.push([Math.sin(a) * RA, ARENA[1] + Math.cos(a) * RA]); } P.push([15, -262], [0, -262]);
  const L = [...P, ...P.slice(0, -1).reverse().map(([x, z]) => [-x, z])], p = [], y = [], ix = [], M = 5; L.forEach(([x, z], i) => { const bot = Math.min(rawFloor(z), 1) - 0.3; for (let j = 0; j <= M; j++) { p.push(x, bot, z); y.push(j / M); } if (i) for (let j = 0; j < M; j++) { const a = (i - 1) * (M + 1) + j; ix.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aY', new THREE.Float32BufferAttribute(y, 1)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(0, SEAT / 2, -216), 60);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: true, uniforms: un(shared), vertexShader: WALLV,
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tN; uniform float uTime, uL; varying vec3 vP; varying float vY;\n${CAUS}\nvoid main(){ float s = vP.x * 0.8 + vP.z * 0.6, q = atan(vP.x, vP.z + 220.0) * 26.0 + step(-188.0, vP.z) * vP.z; vec4 a = texture2D(tN, vec2(q * 0.04, vP.y * 0.03 + uTime * 0.03)), b = texture2D(tN, vec2(q * 0.14, vP.y * 0.05 + uTime * 0.08)); float d = max(0.0, uL - vP.y);
      vec3 c = mix(vec3(0.24, 0.78, 0.86), vec3(0.015, 0.2, 0.42), smoothstep(0.0, 7.0, d)); c += vec3(0.35, 0.6, 0.55) * caus(vec2(q, vP.y * 1.6 + uTime * 0.4), uTime * 2.0) * 0.5; float st = smoothstep(0.58, 0.68, a.g * 0.5 + b.a * 0.5); c = mix(c, vec3(0.75, 0.97, 1.0), st * 0.45); float top = smoothstep(0.7, 0.05, d + (b.b - 0.5) * 0.7); c = mix(c, vec3(1.0), top * 0.85); float bo = smoothstep(0.14, 0.0, vY + (b.r - 0.5) * 0.1); c = mix(c, vec3(0.85, 1.0, 1.0), bo * 0.6);
      gl_FragColor = vec4(c, clamp(0.5 + st * 0.2 + top * 0.4 + bo * 0.3, 0.0, 0.95));\n#include <fog_fragment>\n}` })); m.renderOrder = 2; G.add(m);
  // lớp nước dâng trong sân khi yêu vương gọi triều
  const f = new THREE.Mesh(new THREE.CircleGeometry(RA - 0.1, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: un(shared), vertexShader: `varying vec3 vP;\n${FOGV}\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tN; uniform float uTime, uFl; varying vec3 vP;\n${CAUS}\nvoid main(){ float k = caus(vP.xz, uTime * 2.0), e = texture2D(tN, vP.xz * 0.19 + uTime * 0.02).a * 0.6 + texture2D(tN, vP.xz * 0.05 - uTime * 0.01).g * 0.4; vec3 c = mix(vec3(0.05, 0.5, 0.68), vec3(0.4, 0.9, 0.92), k * 0.6); c = mix(c, vec3(1.0), smoothstep(0.62, 0.68, e) * 0.6); gl_FragColor = vec4(c, smoothstep(0.0, 0.3, uFl) * 0.72);\n#include <fog_fragment>\n}` })); f.renderOrder = 2; G.add(f);
  world.anim.push({ o: f, f: o => { o.visible = FL.k > 0.01; o.position.set(ARENA[0], SEAT + 0.05 + FL.k * 0.57, ARENA[1]); } });
  // màn nước: tan dần khi nhiệm vụ mở cửa
  const veil = (x, y, z, yaw, w, H, need) => { const k = { value: openN() >= need ? 0 : 1 }, o = new THREE.Mesh(new THREE.PlaneGeometry(w, H).translate(0, H / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { tN: shared.tN, uTime: U.uTime, k }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D tN; uniform float uTime, k; varying vec2 vU; void main(){ float a = texture2D(tN, vec2(vU.x * 0.5, vU.y * 0.25 + uTime * 0.22)).g, b = texture2D(tN, vec2(vU.x * 1.5, vU.y * 0.5 + uTime * 0.4)).b, s = a * 0.5 + b * 0.5; vec2 q = (vU - 0.5) * vec2(1.0, 1.15); float r = length(q), l = max(smoothstep(0.012, 0.004, abs(r - 0.32)), smoothstep(0.01, 0.003, abs(r - 0.26))), an = atan(q.y, q.x) + uTime * 0.3; l = max(l, smoothstep(0.012, 0.004, abs(r - 0.18 - 0.05 * sin(an * 6.0)))); vec3 c = mix(vec3(0.12, 0.6, 0.78), vec3(0.85, 1.0, 1.0), smoothstep(0.48, 0.66, s)); c = mix(c, vec3(1.3, 1.15, 0.6), l); gl_FragColor = vec4(c, clamp(0.62 + s * 0.4, 0.0, 0.95) * smoothstep(1.0 - k, 1.05 - k, vU.y * 0.999 + 0.001) * step(0.001, k)); }' }));
    o.position.set(x, y, z); o.rotation.y = yaw; o.renderOrder = 3; G.add(o); world.anim.push({ o, f: (o, t, dt, c) => { k.value = Math.max(0, Math.min(1, k.value + (openN() >= need ? -dt : dt) * 0.5)); o.visible = k.value > 0 && Math.hypot(c.x - x, c.z - z) < 90; } }); };
  veil(0, 0.4, CZ0 - 1.6, 0, CW * 2 + 0.4, 6, 3); for (const a of ARCH) veil(HOLE[0] + Math.cos(a) * 12.4, -0.7, HOLE[1] + Math.sin(a) * 12.4, Math.PI / 2 - a, 6.6, 6, 2);
}
const rawFloor = z => Math.max(SEAT, mix(ISL[GATE][3], SEAT, sm(CZ0, CZ1, z)));

// ---------- cầu gỗ trên cọc: ván, cọc, dây chung một lệnh vẽ; chặng gãy thì ván ráp lại khi mở ----------
function bridges(world, G) {
  const box = new THREE.BoxGeometry(1, 1, 1), mat = tm(0xffffff), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color();
  for (const b of BR) {
    const yaw = Math.atan2(b.dx, b.dz), n = Math.round((b.t1 - b.t0) / 0.7), st = (b.t1 - b.t0) / n, L = [], at = (t, s) => [b.x + b.dx * t - b.dz * s, bY(b, t), b.z + b.dz * t + b.dx * s], mid = i => b.g ? Math.abs(i / n - 0.5) < 0.36 : false;
    const put = (p, s, rx, col, i, rz = 0) => L.push({ p, s, rx, col, rz, mid: mid(i), k: Math.abs(i / n - 0.5) });
    for (let i = 0; i < n; i++) { const t = b.t0 + (i + 0.5) * st, p = at(t, 0); p[1] -= 0.12; put(p, [4.9 + (i * 7 % 5) * 0.07, 0.2, st * 0.9], -Math.atan2(bY(b, t + 0.3) - bY(b, t - 0.3), 0.6), [0xb98a5e, 0xa87a52, 0xc79a6c][i * 5 % 3], i, (i * 37 % 11 - 5) * 0.004); }
    for (let i = 0; i <= n; i += 4) for (const s of [-1, 1]) { const t = b.t0 + i * st, p = at(t, s * 2.42), y = p[1], bot = Math.max(-5.5, tri(B.T, p[0], p[2]) - 0.4); put([p[0], (y + 1.25 + bot) / 2, p[2]], [0.3, y + 1.25 - bot, 0.3], 0, 0x7a5238, i); put([p[0], y + 1.3, p[2]], [0.42, 0.16, 0.42], 0, 0xe8dcc0, i); if (i + 4 <= n) { const w = at(t + 4 * st, s * 2.42), H = Math.hypot(4 * st, w[1] - y); for (const k of [1.02, 0.55]) put([(p[0] + w[0]) / 2, (y + w[1]) / 2 + k, (p[2] + w[2]) / 2], [0.09, 0.09, H], -Math.atan2(w[1] - y, 4 * st), 0xe6d3a4, i + 2); } }
    const o = new THREE.InstancedMesh(box, mat, L.length); L.forEach((v, i) => o.setColorAt(i, c.set(v.col)));
    const set = w => { L.forEach((v, i) => { const u = v.mid ? 1 - (1 - Math.min(1, Math.max(0, w * 1.7 - v.k * 1.8))) ** 3 : 1, z = 1 - u, sc = v.mid && w <= 0 ? 0.001 : 1; o.setMatrixAt(i, M.compose(V(v.p[0] + Math.sin(i * 5) * z * 6, v.p[1] - z * (5 + i % 5 * 2), v.p[2] + Math.cos(i * 3) * z * 6), q.setFromEuler(e.set(v.rx + z * i, yaw + z * 2, v.rz + z * 3)), V(v.s[0], v.s[1], v.s[2]).multiplyScalar(sc))); }); o.instanceMatrix.needsUpdate = true; };
    let w = openN() >= b.g ? 1 : 0; set(1); o.computeBoundingSphere(); set(w); o.castShadow = o.receiveShadow = true; G.add(o); if (b.g) world.anim.push({ o, f: (o, t, dt) => { const T = openN() >= b.g ? 1 : 0; if (w !== T) { w = Math.max(0, Math.min(1, w + (T ? dt : -dt) / 3.2)); set(w); } } });
    for (let i = 0; i * 1.1 < b.t1 - b.t0; i++) for (const s of [-1, 1]) { const p = at(b.t0 + i * 1.1, s * 3.1); if (tri(B.D, p[0], p[2]) < 0) world.colliders.push({ x: p[0], z: p[2], r: 0.3 }); }
  }
}

// ---------- đồ nghề: gộp cả cụm công trình thành một khối màu theo đỉnh, mỗi cụm một hai lệnh vẽ ----------
function tools(world, G) {
  const K = kit(world, G), cache = new Map(), mk = (k, f) => cache.get(k) || cache.set(k, f()).get(k), col = c => mk(c, () => new THREE.MeshToonMaterial({ color: c })), hot = (c, k = 1.25) => mk('h' + c + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
  const solid = tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const join = l => { const P = [], Nn = [], C = []; for (const o of l) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const p = g.attributes.position.array, n = g.attributes.normal.array, c = o.material.color; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); Nn.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); } g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; };
  const melt = root => { const p = root.parent, pos = root.position.clone(), q = root.quaternion.clone(); p?.remove(root); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true); const a = [], b = []; root.traverse(o => { if (o.isMesh) (o.material.isMeshBasicMaterial ? b : a).push(o); }); const out = []; for (const [l, m] of [[a, solid], [b, glow]]) if (l.length) { const o = new THREE.Mesh(join(l), m); o.castShadow = o.receiveShadow = m === solid; out.push(o); } for (const o of [...a, ...b]) o.geometry.dispose(); root.clear(); out.forEach(o => root.add(o)); root.position.copy(pos); root.quaternion.copy(q); p?.add(root); return root; };
  const done = (g, R = 110) => { melt(g); const { x, z } = g.position; world.anim.push({ o: g, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < R; } }); return g; };
  return Object.assign(K, { col, hot, melt, done, join, solid });
}

// ---------- dừa ----------
function palmTrees(world, G, K, L, h, r) {
  const g = new THREE.Group(), at = t => V(1.5 * t * t, 5.6 * t, 0); for (let i = 0; i < 6; i++) { const a = at(i / 6), b = at((i + 1) / 6), d = b.clone().sub(a), o = K.add(g, K.cyl(0.2 - i * 0.012, 0.26 - i * 0.02, d.length() + 0.05, 7), K.col(i % 2 ? 0x9a7452 : 0x86623f), 0, 0, 0); o.position.copy(a.add(b).multiplyScalar(0.5)); o.rotation.z = -Math.atan2(d.x, d.y); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + (i % 2) * 0.2, up = i % 3 * 0.22, f = new THREE.PlaneGeometry(1.05, 3.4, 2, 5), p = f.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 3.4 + 0.5, s = p.getX(k) * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 1.05; p.setXYZ(k, s, (0.75 + up) * Math.sin(t * 2.2) - t * t * 1.9 - Math.abs(s) * 0.45, t * 3); } f.rotateY(a); f.computeVertexNormals(); K.add(g, f, K.col([0x4fa84a, 0x6cc052, 0x3f9650][i % 3]), 1.5, 5.6, 0); } for (let i = 0; i < 4; i++) K.add(g, K.ball(0.2, 7, 5), K.col(0x8a5a30), 1.5 + Math.cos(i * 1.6) * 0.3, 5.35, Math.sin(i * 1.6) * 0.3);
  g.updateMatrixWorld(true); const geo = K.join(g.children), m = tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide }, { wind: { amp: 0.02 }, occl: true }); K.cells(L.map(([x, z]) => { const s = 0.85 + r() * 0.45; return [x, h(x, z) - 0.1, z, s, s * (0.9 + r() * 0.25), s, 0, r() * TAU, 0, [0xffffff, 0xf4ffe8, 0xe8f4e0][r() * 3 | 0]]; }), geo, m);
}

function props(world, G, K, r, h, D, free, spread, shared) {
  const C = world.colliders, { box, cyl, ball, site, add, done, melt, inst, cells, put, roof, col, hot, fire } = K, cone = (a, b, s = 8) => new THREE.ConeGeometry(a, b, s), any = tm(0xffffff), near = (o, R) => { const { x, z } = o.position; return c => Math.hypot(c.x - x, c.z - z) < R; };
  const wood = col(0x8a5c3c), wood2 = col(0xb98a5e), dark = col(0x4a3428), white = col(0xf4ede0), red = col(0xd0432f), gold = col(0xf0bf4a), tile = col(0x1f7f94), stone = col(0xb9b3a4), deep = col(0x5f6c78), sail = col(0xfbeed0), jade = col(0x4fc0ae), coral = col(0xff7f6a), lamp = hot(0xffcf7a), pearl = hot(0xe8fbff), aqua = hot(0x5af0ff);
  buildVillage(world, G, 'sea', () => h(0, 4), tm);
  // đá mép nước, cọc triều đánh dấu đường cát, ghềnh đá ngoài khơi
  { const l = []; ISL.forEach((q, i) => { const n = Math.round(q[2] * 1.7); for (let k = 0; k < n; k++) { const a = k / n * TAU + r() * 0.1, R = rad(i, a) + 1.6 + r() * 2, x = q[0] + Math.cos(a) * R, z = q[1] + Math.sin(a) * R; if (nearB(x, z) < 1 || nearBar(x, z) < 5 || dryD(x, z) < 1.5 || r() < 0.35) continue; const s = 0.5 + r() * (i === 3 || i === 7 ? 1.9 : 1); l.push([x, h(x, z) + s * 0.2, z, s, s * 0.8, s, r(), r() * 6, r(), [0x7f8a90, 0x9a9c94, 0x6d7a84][k % 3]]); } });
    for (let i = 0, t = 0; i < 34 && t < 900; t++) { const x = mix(-150, 150, r()), z = mix(-290, 60, r()); if (islD(x, z)[0] < 16 || (Math.abs(x) < 62 && z > -190 && z < -10) || nearBar(x, z) < 12 || nearB(x, z) < 8 || dryD(x, z) < 16) continue; i++; const s = 2 + r() * 4.5; for (let j = 0; j < 3; j++) l.push([x + (r() - 0.5) * s * 1.6, -3 + j * 0.4, z + (r() - 0.5) * s * 1.6, s * (1 - j * 0.25), s * (1.1 + r()), s * (1 - j * 0.25), r() * 0.3, r() * 6, r() * 0.3, [0x6d7a84, 0x86908e, 0x5c6a76][j]]); } cells(l, new THREE.DodecahedronGeometry(1, 0), any); }
  { const l = []; for (const b of BARS) for (let t = 24; t < b.L - ISL[b.b][2] + 4; t += 6.5) for (const s of [-1, 1]) { const k = t / b.L, o = Math.sin(k * TAU) * b.bend + s * 3.7, x = b.x + b.dx * t - b.dz * o, z = b.z + b.dz * t + b.dx * o; if (islD(x, z)[0] < 1.5) continue; const y = h(x, z), R = (r() - 0.5) * 0.12; l.push([x, y + 1.1, z, 0.17, 3.4, 0.17, R, 0, R, 0x7a5a40]); l.push([x, 0.05, z, 0.24, 0.22, 0.24, R, 0, R, 0xf4ede0]); l.push([x + b.dx * 0.42, 1.75, z + b.dz * 0.42, 0.06, 0.5, 0.8, 0, Math.atan2(b.dx, b.dz), 0, s < 0 ? 0xe2513f : 0xffc84a]); } cells(l, box(1, 1, 1), any, true, 95); }
  // đèn đầu cầu
  { const l = [], gl = []; for (const b of BR) for (const t of [b.t0 - 1, b.t1 + 1]) for (const s of [-1, 1]) { const x = b.x + b.dx * t - b.dz * s * 3.3, z = b.z + b.dz * t + b.dx * s * 3.3, y = h(x, z); if (D(x, z) > -0.5 || (hyp(HOLE, x, z) < 15)) continue; l.push([x, y + 1.2, z, 0.2, 2.6, 0.2, 0, 0, 0, 0xc23a34], [x, y + 2.95, z, 0.7, 0.14, 0.7, 0, 0.78, 0, 0x1f7f94]); gl.push([x, y + 2.65, z, 0.27, 0.34, 0.27]); C.push({ x, z, r: 0.3 }); } inst(box(1, 1, 1), any, l); inst(ball(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffcf7a }), gl, false); }

  // thuyền: thân uốn, buồm nan; nổi theo mực nước, cạn nước thì nằm trên cát
  const hull = (g, L, W, H, c1, c2) => { const n = 12, P = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = W * Math.pow(1 - Math.pow(Math.abs(t), 2.6), 0.6) * 0.5 + 0.05, up = Math.pow(Math.abs(t), 3) * H * (t > 0 ? 1.1 : 0.75); for (const [a, b] of [[-1, 1], [-0.82, 0.25], [0, -0.05], [0.82, 0.25], [1, 1]]) P.push(t * L / 2, b * H + up * (b > 0.5 ? 1 : 0.55), a * w); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G2.setIndex(I); G2.computeVertexNormals(); add(g, G2, c1, 0, 0, 0); for (let i = 0; i < n; i++) { const a = i * 15, dx = P[a + 15] - P[a], dy = P[a + 16] - P[a + 1]; for (const s of [0, 12]) { const dz = P[a + 17 + s] - P[a + 2 + s]; add(g, box(Math.hypot(dx, dz) + 0.06, 0.16, 0.16), c2, (P[a] + P[a + 15]) / 2, (P[a + 1] + P[a + 16]) / 2, (P[a + 2 + s] + P[a + 17 + s]) / 2, 0, -Math.atan2(dz, dx), Math.atan2(dy, dx)); } } add(g, box(L * 0.74, 0.1, W * 0.78), wood2, 0, H * 0.62, 0); };
  const rig = (g, x, y, H, W, c) => { add(g, cyl(0.09, 0.15, H, 7), wood, x, y + H / 2, 0); for (let i = 0; i < 5; i++) { const w = W * (1 - i * 0.1); add(g, box(0.06, H * 0.135, w), c, x + 0.16, y + H * 0.24 + i * H * 0.145, w * 0.08, 0, 0, 0.05); add(g, box(0.12, 0.08, w + 0.2), wood, x + 0.16, y + H * 0.17 + i * H * 0.145, w * 0.08); } };
  const boat = (x, z, yaw, L, W, H, sc, big) => { const g = site(x, 0, z, yaw); hull(g, L, W, H, big ? wood : [wood2, coral, jade][Math.abs(x | 0) % 3], big ? red : white); if (big) { rig(g, L * 0.08, H * 0.6, L * 0.72, L * 0.42, sc); rig(g, L * 0.33, H * 0.7, L * 0.48, L * 0.28, sc); add(g, box(L * 0.2, 1.5, W * 0.62), red, -L * 0.29, H * 0.62 + 0.75, 0); add(g, box(L * 0.25, 0.18, W * 0.78), tile, -L * 0.29, H * 0.62 + 1.6, 0); add(g, ball(0.28, 8, 6), lamp, -L * 0.46, H * 1.9, 0); add(g, ball(0.28, 8, 6), lamp, L * 0.49, H * 2, 0); } else if (sc) rig(g, 0.2, H * 0.5, L * 0.8, L * 0.45, sc); else for (const s of [-1, 1]) add(g, box(L * 0.1, 0.1, W * 0.8), dark, s * L * 0.2, H * 0.85, 0); melt(g); const v = near(g, 130), q = x * 0.7, bed = tri(B.T, x, z); world.anim.push({ o: g, f: (o, t, dt, c) => { if (!(o.visible = v(c))) return; const f = seaY() - H * 0.38, on = f > bed; o.position.y = Math.max(bed - 0.05, f) + (on ? Math.sin(t * 0.9 + q) * 0.1 : 0); o.rotation.z = on ? Math.sin(t * 0.7 + q) * 0.03 : 0.1; o.rotation.x = on ? Math.sin(t * 0.8 + q) * 0.035 : 0.14; } }); };
  const crates = (g, x, y, z, n) => { for (let i = 0; i < n; i++) { const s = 0.75 + (i * 7 % 3) * 0.14; if (i % 3 === 2) add(g, cyl(0.42, 0.42, 0.95, 9), wood, x + (i % 2) * 1.05, y + 0.48, z - (i >> 1) * 0.95); else { add(g, box(s, s, s), wood2, x + (i % 2) * 1.05, y + s / 2, z - (i >> 1) * 0.95, 0, i * 0.4); add(g, box(s + 0.05, 0.1, s + 0.05), dark, x + (i % 2) * 1.05, y + s * 0.75, z - (i >> 1) * 0.95, 0, i * 0.4); } } };
  const pier = (x, z, yaw, L, W = 2.6) => { const y = 1.35, g = site(x, y, z, yaw); for (let i = 0; i < L / 0.8; i++) add(g, box(W, 0.16, 0.7), i % 2 ? wood2 : col(0xa87a52), 0, 0, 0.4 + i * 0.8); for (let i = 0; i <= L; i += 3.2) for (const s of [-1, 1]) add(g, cyl(0.16, 0.19, 7, 6), wood, s * W * 0.46, -2.7, i + 0.3); return g; };

  // Bến Cảng: kè đá, hai cầu tàu, kho hàng, cần trục, ba thuyền lớn
  { const y = h(-72, -38), g = site(-72, y, -38); add(g, box(0.9, 5, 21), stone, -5.6, -2.2, 0); for (let i = 0; i < 7; i++) { add(g, cyl(0.3, 0.36, 0.9, 8), deep, -5.4, 0.7, -9 + i * 3); C.push({ x: -77.4, z: -47 + i * 3, r: 0.45 }); } crates(g, -2, 0, 7.5, 7); crates(g, -3.5, 0, -6.5, 5); add(g, cyl(0.2, 0.28, 6.4, 8), wood, -3.4, 3.2, 0.5); add(g, box(6.4, 0.24, 0.24), wood, -5.2, 6.1, 0.5, 0, 0, -0.25); add(g, cyl(0.03, 0.03, 3.4, 4), sail, -7.8, 5, 0.5); add(g, box(1.1, 0.9, 1.1), wood2, -7.8, 3, 0.5); add(g, cyl(0.7, 0.7, 0.6, 8), dark, -3.4, 0.9, 0.5); for (const [a, b, R] of [[-2, 6, 2], [-3, -7.4, 1.8], [-3.4, 0.5, 0.8]]) C.push({ x: -72 + a, z: -38 + b, r: R }); done(g);
    done(pier(-77.5, -44, -Math.PI / 2, 11)); done(pier(-77.5, -32, -Math.PI / 2, 11));
    for (const [x, z, yaw, w] of [[-58, -52, 0.15, 7], [-64, -23.5, Math.PI - 0.25, 6.4]]) { const q = site(x, h(x, z), z, yaw); add(q, box(w + 0.8, 0.5, 5.4), stone, 0, 0.1, 0); add(q, box(w, 3.2, 4.6), white, 0, 1.9, 0); for (const a of [-1, -0.33, 0.33, 1]) add(q, box(0.24, 3.3, 0.24), wood, a * w / 2, 1.9, 2.34); add(q, box(2.4, 2.3, 0.14), dark, 0, 1.5, 2.36); add(q, box(w * 0.45, 0.6, 0.12), red, 0, 3.05, 2.42); roof(q, tile, dark, gold, w + 1.8, 5.6, 1.9, 3.3); for (const s of [-1, 1]) add(q, ball(0.25, 8, 6), lamp, s * 1.6, 2.7, 2.75); crates(q, w / 2 + 0.6, 0, 1.2, 3); done(q); for (let a = -w / 2; a <= w / 2; a += 1.4) for (const b of [-1.8, 0, 1.8]) put(yaw, x, z, a, b, 1); C.push({ x, z, r: 1 }); world.camBlocks.push({ x, z, r: 3.4, h: h(x, z) + 4.6 }); }
    boat(-87.5, -50, 1.45, 15, 4.6, 2.2, red, 1); boat(-88, -38, 1.6, 13, 4.2, 2, sail, 1); boat(-86, -24, 1.2, 11, 3.6, 1.8, col(0x2f8fa8), 1); boat(-104, -66, 0.6, 16, 5, 2.4, sail, 1); }
  // Làng Chài: năm nhà sàn quay ra biển, giàn phơi cá, lưới, thuyền thúng
  { for (const [a, R] of [[0.15, 18.5], [0.85, 18], [1.55, 17.5], [-0.65, 18.5], [-1.35, 18]]) { const x = 56 + Math.cos(a) * R, z = -36 + Math.sin(a) * R; if (nearB(x, z) < 4) continue; const y = 2.3, yaw = Math.PI * 1.5 - a, g = site(x, y, z, yaw); add(g, box(5.6, 0.22, 5.8), wood2, 0, 0, 0.4); for (const p of [-2.5, 0, 2.5]) for (const q of [-2.2, 3]) add(g, cyl(0.15, 0.18, 5.4, 6), wood, p, -2.6, q); add(g, box(4.2, 2.3, 3.4), [white, col(0xf2dcb4), col(0xe8f0ea)][Math.abs(x | 0) % 3], 0, 1.25, -0.7); add(g, box(1.1, 1.8, 0.12), dark, 0, 1, 1.04); for (const s of [-1, 1]) { add(g, box(0.85, 0.7, 0.12), lamp, s * 1.35, 1.45, 1.03); add(g, box(0.16, 2.4, 0.16), wood, s * 2.1, 1.25, 1.04); } const T = new THREE.CylinderGeometry(0.2, 3.6, 2, 4, 1).rotateY(Math.PI / 4).scale(1.12, 1, 0.9); add(g, T, col(0xd2a860), 0, 3.3, -0.5); add(g, box(2.8, 0.2, 0.3), dark, 0, 4.25, -0.5); for (let i = 0; i < 5; i++) add(g, box(1.6, 0.12, 0.42), wood2, 0, -0.18 - i * 0.24, 3.5 + i * 0.42); for (const s of [-1, 1]) add(g, box(0.09, 0.8, 5.4), wood, s * 2.7, 0.5, 0.4).scale.y = 0.14; done(g); for (const p of [-2, 0, 2]) for (const q of [-2, 0, 2]) put(yaw, x, z, p, q, 1.15); world.camBlocks.push({ x, z, r: 3.2, h: y + 4 }); }
    const rack = (x, z, yaw, net) => { const y = h(x, z), g = site(x, y, z, yaw); for (const s of [-1, 1]) { add(g, cyl(0.08, 0.1, 2.3, 6), wood, s * 1.8, 1.1, 0); } add(g, cyl(0.06, 0.06, 4, 6), wood, 0, 2.15, 0, 0, 0, Math.PI / 2); if (net) { for (let i = 0; i < 9; i++) add(g, box(0.035, 1.75, 0.035), sail, -1.6 + i * 0.4, 1.25, Math.sin(i) * 0.05); for (let i = 0; i < 5; i++) add(g, box(3.3, 0.035, 0.035), sail, 0, 0.5 + i * 0.38, 0); for (let i = 0; i < 5; i++) add(g, ball(0.12, 6, 5), red, -1.6 + i * 0.8, 0.36, 0); } else for (let i = 0; i < 7; i++) { const f = ball(0.2, 7, 5); f.scale(0.55, 1.7, 0.3); add(g, f, i % 2 ? col(0x9fb8c4) : coral, -1.5 + i * 0.5, 1.72, 0); add(g, cone(0.13, 0.22, 4), col(0x7f98a8), -1.5 + i * 0.5, 1.33, 0); } done(g, 70); for (const s of [-1.2, 0, 1.2]) put(yaw, x, z, s, 0, 0.6); }; rack(46, -25, 0.4, 1); rack(65, -46, 1.9, 1); rack(63, -39, 1.5, 0); rack(66, -27, 1.2, 0);
    fire(51, h(51, -28) + 0.1, -28, 0.8, [0xff6a2a, 0xffa84a, 0xfff0b0]); { const g = site(51, h(51, -28), -28); for (let i = 0; i < 7; i++) add(g, ball(0.24, 6, 4), stone, Math.cos(i * 0.9) * 0.8, 0.1, Math.sin(i * 0.9) * 0.8); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; add(g, cyl(0.24, 0.26, 1.5, 7), wood, Math.cos(a) * 2.2, 0.22, Math.sin(a) * 2.2, 1.57, 0, a); } done(g, 70); C.push({ x: 51, z: -28, r: 0.9 }); }
    boat(43, -13.5, 0.8, 4.6, 1.7, 0.8, 0); boat(82, -30, 1.4, 5.2, 1.8, 0.9, sail); boat(81, -46, 1.9, 4.6, 1.7, 0.8, 0); boat(70, -13, 2.4, 5.4, 1.9, 0.9, coral); boat(38, -52, 0.2, 4.8, 1.7, 0.8, jade); }
  // Hải Đăng: tháp bát giác năm tầng, đèn quay
  { const [x, z] = TOWER, y = h(x, z), g = site(x, y, z); add(g, cyl(5, 5.8, 1.4, 8), stone, 0, 0.2, 0); for (let i = 0; i < 5; i++) { const R = 3.6 - i * 0.42, Y = 0.9 + i * 3.5; add(g, cyl(R - 0.22, R, 3.3, 8), i % 2 ? red : white, 0, Y + 1.65, 0); add(g, cyl(R + 0.1, R + 0.95, 0.5, 8), tile, 0, Y + 3.4, 0); add(g, cyl(R + 1, R + 0.95, 0.1, 8), gold, 0, Y + 3.13, 0); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + (i % 2) * 0.785 + 2.6, o = add(g, box(0.62, 1.05, 0.2), lamp, Math.sin(a) * (R - 0.2), Y + 1.8, Math.cos(a) * (R - 0.2)); o.rotation.y = a; } } add(g, box(1.7, 2.5, 0.5), dark, -2.3, 2.1, 2.6, 0, -0.72); const T = 18.6; add(g, cyl(2.6, 2.4, 0.4, 8), stone, 0, T, 0); for (let i = 0; i < 8; i++) add(g, cyl(0.09, 0.09, 2.6, 5), gold, Math.cos(i * 0.785) * 1.9, T + 1.4, Math.sin(i * 0.785) * 1.9); add(g, cone(3, 2, 8), tile, 0, T + 3.6, 0); add(g, ball(0.34), gold, 0, T + 4.8, 0); add(g, ball(0.95, 14, 10), hot(0xfff0b8, 1.7), 0, T + 1.4, 0); done(g, 400); C.push({ x, z, r: 5.4 }); world.camBlocks.push({ x, z, r: 4, h: y + 18 });
    const bg = cyl(0.5, 5.5, 60, 14).translate(0, -30, 0).rotateX(-Math.PI / 2), beam = new THREE.Group(), bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, vertexShader: 'varying float k; void main(){ k = abs(position.z) / 60.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float k; void main(){ gl_FragColor = vec4(1.0, 0.92, 0.65, 0.2 * pow(1.0 - k, 1.6)); }' }); for (const s of [0, Math.PI]) { const o = new THREE.Mesh(bg, bm); o.rotation.y = s; beam.add(o); } beam.position.set(x, y + T + 1.4, z); G.add(beam); world.anim.push({ o: beam, f: (o, t) => { o.rotation.y = t * 0.5; } }); }
  // Bãi Rạn: trai khổng lồ ngậm ngọc quanh vành, bia đá đo triều ở giữa
  { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.35, x = Math.cos(a) * 21.8, z = -82 + Math.sin(a) * 21.8; if (nearBar(x, z) < 4) continue; const g = site(x, h(x, z), z, -a - Math.PI / 2), sh = (up) => { const s = new THREE.SphereGeometry(1.25, 18, 6, 0, TAU, 0, Math.PI * 0.42), p = s.attributes.position; for (let k = 0; k < p.count; k++) { const w = Math.atan2(p.getZ(k), p.getX(k)), q = 1 + Math.sin(w * 9) * 0.09; p.setX(k, p.getX(k) * q * 1.15); p.setZ(k, p.getZ(k) * q); } s.translate(0, -0.4, 1); if (!up) s.scale(1, -1, 1); s.computeVertexNormals(); return s; }; add(g, sh(0), col(0x8fb8c8), 0, 0.75, -1); add(g, sh(1), col(0xa8ccd8), 0, 0.8, -1, -0.75); add(g, ball(0.34, 12, 8), pearl, 0, 0.75, 0.15); add(g, cyl(0.95, 0.8, 0.16, 12), coral, 0, 0.55, 0); done(g, 80); C.push({ x, z, r: 1.4 }); }
    const l = spread(46, (x, z) => { const d = hyp([0, -82], x, z); return d < 25 && d > 6 && nearBar(x, z) > 1 ? 1 : 0; }).map(([x, z]) => [x, h(x, z) + 0.06, z, 0.5 + r() * 0.3, 0.6, 0.5 + r() * 0.3, 0, r() * 6, 0, [0xff8a4a, 0xe84a5a, 0xffc24a, 0xc86ad0][r() * 4 | 0]]), s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.34 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } inst(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.1, bevelThickness: 0.08, bevelSegments: 1 }).rotateX(-Math.PI / 2), any, l, false); }
  // Tàu Ma: mũi tàu và đuôi tàu gãy rời, buồm rách, đèn ma
  { const part = (x, z, yaw, L, tilt, bow) => { const y = h(x, z), g = site(x, y, z, yaw), q = new THREE.Group(); q.rotation.set(tilt, 0, bow ? 0.16 : -0.1); g.add(q); const m1 = col(0x54483f), m2 = col(0x6b5a4a), gr = col(0x4f7a68), S = 7; for (let i = 0; i <= S; i++) { const t = i / S, w = bow ? 3 * Math.sqrt(1 - t * t * 0.96) : 3 - t * 0.5, X = (t - 0.5) * L; for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) { if ((i * 5 + k * 3 + (s > 0 ? 2 : 0)) % 9 === 0 && k > 1) continue; const b = k / 5, W = w * Math.sin(0.35 + b * 1.22); if (i < S) { const t2 = (i + 1) / S, w2 = (bow ? 3 * Math.sqrt(1 - t2 * t2 * 0.96) : 3 - t2 * 0.5) * Math.sin(0.35 + b * 1.22), dz = (w2 - W) * s, dl = L / S; add(q, box(Math.hypot(dl, dz) + 0.05, 0.72, 0.16), (i + k) % 3 ? m1 : m2, X + dl / 2, 0.2 + k * 0.7 + (bow ? t * t * 1.6 : 0), s * (W + w2) / 2, 0, -Math.atan2(dz, dl)); } } add(q, box(0.24, 4.6, 0.24), k0(i) ? gr : m2, X, 2 + (bow ? t * t * 1.6 : 0), s * w * 0.99, s * 0.12); } if (i < S) add(q, box(L / S, 0.14, w * 1.7), (i % 3) ? m2 : m1, X + L / S / 2, 2.7 + (bow ? t * t * 1.4 : 0), 0); }
        add(q, cyl(0.2, 0.3, bow ? 8 : 11, 8), m2, bow ? -0.5 : 0.5, bow ? 6 : 8, 0, 0, 0, bow ? -0.3 : 0.1); add(q, box(0.2, 0.2, 6), m2, bow ? 0.6 : 0.2, bow ? 8 : 10.8, 0, 0.12); for (let i = 0; i < 6; i++) add(q, box(0.05, 1.6 + (i * 7 % 4) * 0.8, 0.75), col(i % 2 ? 0x9aa89c : 0x84938c), (bow ? 0.65 : 0.25), (bow ? 7 : 9.7) - (i * 7 % 4) * 0.4, -2.3 + i * 0.92, 0.1, 0, 0.06); if (bow) add(q, cyl(0.1, 0.22, 4.5, 6), m2, L * 0.6, 5.2, 0, 0, 0, -1.1); else { add(q, box(3, 2.2, 4.6), m1, -L * 0.33, 3.9, 0); add(q, box(3.4, 0.3, 5.2), gr, -L * 0.33, 5.1, 0); for (const s of [-1, 1]) add(q, box(0.1, 0.8, 0.8), hot(0x6affc0), -L * 0.33 + 1.55, 4, s * 1.2); } for (let i = 0; i < 3; i++) add(q, ball(0.24, 8, 6), hot(0x6affc0, 1.5), -L * 0.4 + i * L * 0.4, 3.9, (i % 2 ? 1 : -1) * 2.5); done(g, 130); for (let a = -L / 2; a <= L / 2; a += 1.5) for (const b of [-2, 0, 2]) put(yaw, x, z, a, b, 1.2); world.camBlocks.push({ x, z, r: 4.2, h: y + 5 }); }, k0 = i => i % 3 === 1; part(-75, -106, 1.4, 11, 0.2, 0); part(-49, -98, 1.9, 9, -0.22, 1);
    const g = site(-62, h(-62, -100), -100); for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 9 + (i % 3) * 2.2, X = Math.cos(a) * R, Z = Math.sin(a) * R; if (KEEP.some(([c, q]) => hyp(c, -62 + X, -100 + Z) < q)) continue; add(g, box(2.2, 0.16, 0.36), wood, X, h(-62 + X, -100 + Z) - g.position.y + 0.1, Z, 0, a * 1.7, 0.08); } done(g, 80);
    // ma trơi bay quanh xác tàu
    const n = 10, o = new THREE.InstancedMesh(ball(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7affc8).multiplyScalar(1.5), transparent: true, opacity: 0.8, depthWrite: false }), n), M = new THREE.Matrix4(); o.frustumCulled = false; G.add(o); world.anim.push({ o, f: (o, t, dt, c) => { if (!(o.visible = Math.hypot(c.x + 62, c.z + 102) < 85)) return; for (let i = 0; i < n; i++) { const a = i * 2.4 + t * 0.12, R = 6 + (i % 4) * 3.4, s = 0.8 + Math.sin(t * 2 + i) * 0.3; o.setMatrixAt(i, M.makeScale(s, s * 1.4, s).setPosition(-62 + Math.cos(a) * R, 3 + (i % 3) * 1.3 + Math.sin(t * 0.9 + i * 2) * 0.6, -102 + Math.sin(a) * R)); } o.instanceMatrix.needsUpdate = true; } }); }
  // Thủy Triều Động: hai vòm đá, tinh thể quanh vách, ba dòng nước rơi
  { const [x, z] = HOLE, rock = [0x6d7a84, 0x7f8a90, 0x5c6a76], l = [], cr = []; for (const a of ARCH) { for (let i = 0; i <= 10; i++) { const w = i / 10 * Math.PI, lat = Math.cos(w) * 3.9, Y = -0.6 + Math.sin(w) * 6.2; for (const d of [10.9, 12.4, 13.9]) { const s = 1.25 + r() * 0.5; l.push([x + Math.cos(a) * d - Math.sin(a) * lat, Y, z + Math.sin(a) * d + Math.cos(a) * lat, s, s, s, r() * 3, r() * 6, r() * 3, rock[i % 3]]); } } }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.1, X = x + Math.cos(a) * 9.7, Z = z + Math.sin(a) * 9.7; if (archS(X, Z) < 3.4) continue; const s = 0.35 + r() * 0.5; for (let k = 0; k < 2; k++) cr.push([X + (r() - 0.5), h(X, Z) + s * 0.8 + k * 0.6, Z + (r() - 0.5), s * 0.5, s * (1.6 + r()), s * 0.5, (r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9, [0x5af0ff, 0x7ab8ff, 0x8affd8][i % 3]]); } for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 11.5 + r() * 2, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (archS(X, Z) < 5) continue; const s = 0.8 + r() * 1.2; l.push([X, h(X, Z) + 0.1, Z, s, s * 1.3, s, r(), r() * 6, r(), rock[i % 3]]); }
    inst(new THREE.DodecahedronGeometry(1, 0), any, l); inst(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), cr, false);
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { tN: shared.tN, uTime: U.uTime }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D tN; uniform float uTime; varying vec2 vU; void main(){ float a = texture2D(tN, vec2(vU.x * 0.6, vU.y * 0.4 + uTime * 0.35)).g, b = texture2D(tN, vec2(vU.x * 1.8, vU.y * 0.8 + uTime * 0.6)).b, k = a * 0.5 + b * 0.5; gl_FragColor = vec4(mix(vec3(0.35, 0.8, 0.95), vec3(1.0), smoothstep(0.42, 0.6, k)), smoothstep(0.0, 0.2, vU.x) * smoothstep(1.0, 0.8, vU.x) * smoothstep(0.3, 0.5, k + 0.12)); }' }), P = []; for (const a of [0.3, -1.3, 3.5]) { const f = new THREE.PlaneGeometry(2.6, 8.5, 1, 1); f.rotateX(-0.09); f.rotateY(-Math.PI / 2 - a); f.translate(Math.cos(a) * 9.8, 3.6, Math.sin(a) * 9.8); P.push(f); } for (const f of P) { const o = new THREE.Mesh(f, fm); o.position.set(x, 0, z); G.add(o); world.anim.push({ o, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < 60; } }); } }
  // Long Môn: cổng ba gian, hai trụ rồng, lan can xuống dốc
  { const y = h(0, -165), g = site(0, y, CZ0 - 1.6); for (const s of [-1, 1]) { add(g, box(1.8, 1.2, 2.2), stone, s * 5.8, 0.4, 0); add(g, cyl(0.55, 0.65, 8.6, 10), jade, s * 5.8, 4.6, 0); add(g, cyl(0.7, 0.7, 0.4, 10), gold, s * 5.8, 7.2, 0); const P = []; for (let k = 0; k <= 26; k++) { const t = k / 26, w = t * 14 * s; P.push(V(s * 5.8 + Math.cos(w) * 0.85, 1.2 + t * 6, Math.sin(w) * 0.85)); } add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 52, 0.2, 6), gold, 0, 0, 0); add(g, ball(0.42, 9, 7), gold, P[26].x, P[26].y + 0.2, P[26].z); C.push({ x: s * 5.8, z: CZ0 - 1.6, r: 1.2 }); } add(g, box(13.4, 1, 1), tile, 0, 8, 0); add(g, box(13.4, 0.2, 1.1), gold, 0, 7.4, 0); add(g, box(4.4, 1.2, 0.3), col(0x14506a), 0, 8, 0.6); add(g, box(3.6, 0.6, 0.34), lamp, 0, 8, 0.62); roof(g, tile, col(0x14506a), gold, 16, 4.4, 2.2, 8.7); add(g, ball(0.7, 14, 10), pearl, 0, 12.2, 0); done(g, 170);
    const st = [], ra = [], pe = []; for (let i = 0; i < 26; i++) { const z = CZ0 - 1 - i; st.push([0, rawFloor(z) - 0.2, z, 8.6, 0.5, 1.02, 0, 0, 0, i % 2 ? 0x9fd8d0 : 0x86c4c0]); if (i % 3 === 0) for (const s of [-1, 1]) { const Y = rawFloor(z); ra.push([s * 4.3, Y + 0.6, z, 0.36, 1.5, 0.36]); pe.push([s * 4.3, Y + 1.55, z, 0.24, 0.24, 0.24]); } } inst(box(1, 1, 1), any, st, false); inst(box(1, 1, 1), tm(0xf4ede0), ra); inst(ball(1, 10, 7), new THREE.MeshBasicMaterial({ color: 0xcffcff }), pe, false); for (const s of [-1, 1]) for (let z = CZ0 - 3; z > -190; z -= 1) C.push({ x: s * 4.7, z, r: 0.4 }); }
  // Long Cung: điện ba tầng áp lưng vào tường nước, trụ san hô, ngọc trai lớn
  { const y = SEAT, g = site(0, y, -254), roofC = col(0x18a0a8), trim = col(0x0f5a78), wall = col(0xf2e2d0); add(g, box(29, 1.6, 13), stone, 0, 0.8, 0); add(g, box(27, 0.7, 11.6), jade, 0, 1.9, 0); for (let i = 0; i < 6; i++) add(g, box(9, 0.28, 0.75), i % 2 ? white : stone, 0, 0.14 + i * 0.3, 9.6 - i * 0.62); for (let i = 0; i < 8; i++) { const x = -12 + i * 24 / 7; add(g, cyl(0.42, 0.48, 5.6, 9), coral, x, 5, 4.4); add(g, cyl(0.62, 0.62, 0.3, 9), gold, x, 7.5, 4.4); add(g, ball(0.3, 8, 6), pearl, x, 6.6, 5.2); } add(g, box(23, 5.4, 6.4), wall, 0, 5, -0.6); add(g, box(4.4, 4.6, 0.4), trim, 0, 4.6, 2.7); add(g, box(3.6, 4, 0.44), aqua, 0, 4.4, 2.72); add(g, box(0.16, 4, 0.5), gold, 0, 4.4, 2.75); for (const s of [-1, 1]) for (const k of [5.6, 9]) add(g, box(1.8, 2, 0.4), aqua, s * k, 5.2, 2.7); roof(g, roofC, trim, gold, 29, 11.5, 2.8, 7.7); add(g, box(16, 3.4, 5), wall, 0, 11.4, -0.8); for (let i = 0; i < 5; i++) add(g, box(1.5, 1.7, 0.3), aqua, -6 + i * 3, 11.5, 1.8); roof(g, roofC, trim, gold, 20.5, 8.6, 2.6, 12.8); add(g, box(8, 2.6, 3.6), wall, 0, 16.4, -0.8); add(g, box(2.2, 1.4, 0.3), aqua, 0, 16.4, 1.1); roof(g, roofC, trim, gold, 12, 6.6, 2.6, 17.4); add(g, ball(1, 16, 12), pearl, 0, 21.6, 0); done(g, 200);
    const q = site(0, y, ARENA[1]); for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, X = Math.sin(a) * 30, Z = Math.cos(a) * 30; if (Math.abs(X) < 14 && Z < 0) continue; const c = [coral, col(0xf0a84a), col(0xd86ab0)][i % 3]; add(q, cyl(1.1, 1.35, 0.8, 8), stone, X, 0.3, Z); add(q, cyl(0.5, 0.75, 5.4, 8), c, X, 3.2, Z); for (let k = 0; k < 5; k++) { const w = k * 2.4 + i, Y = 2.4 + k * 0.75; add(q, cyl(0.1, 0.22, 1.7, 6), c, X + Math.cos(w) * 0.8, Y + 0.5, Z + Math.sin(w) * 0.8, Math.sin(w) * 0.8, 0, -Math.cos(w) * 0.8); } add(q, ball(0.62, 12, 9), pearl, X, 6.5, Z); } done(q, 170); }
}

// ---------- san hô: bốn dáng, đổi màu theo từng cây ----------
function corals(world, G, K, r, h, D, spread, clear) {
  const { add, cyl, col, join, cells, ball } = K, w = col(0xffffff), g2 = col(0xd8d0d8), geo = f => { const g = new THREE.Group(); f(g); g.updateMatrixWorld(true); return join(g.children); };
  const limb = (g, a, b, r0, r1, m = w) => { const d = b.clone().sub(a), o = add(g, cyl(r1, r0, d.length(), 5), m, 0, 0, 0); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const branch = geo(g => { const go = (p, d, L, R, n) => { const e = p.clone().addScaledVector(d, L); limb(g, p, e, R, R * 0.7, n > 2 ? g2 : w); if (!n) { add(g, ball(R * 1.05, 6, 4), w, e.x, e.y, e.z); return; } for (let i = 0; i < (n > 2 ? 3 : 2); i++) { const a = i * (n > 2 ? 2.09 : 3.14) + n * 1.3; go(e, d.clone().add(V(Math.cos(a) * 0.62, 0.28, Math.sin(a) * 0.62)).normalize(), L * 0.72, R * 0.68, n - 1); } }; go(V(0, -0.2, 0), V(0, 1, 0), 1.25, 0.26, 3); });
  const fan = geo(g => { for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.3, L = 1.9 + Math.sin(i * 1.9) * 0.3; limb(g, V(0, 0, 0), V(Math.sin(a) * L, Math.cos(a) * L + 0.3, Math.sin(i) * 0.12), 0.1, 0.05); } for (const R of [0.9, 1.35, 1.75]) { const o = add(g, new THREE.TorusGeometry(R, 0.045, 4, 14, 2.3), g2, 0, 0.3, 0); o.rotation.z = Math.PI / 2 - 1.15; } });
  const brain = geo(g => { const s = new THREE.IcosahedronGeometry(0.9, 3), p = s.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 9 + Math.sin(v.z * 6) * 1.5) * 0.06); p.setXYZ(i, v.x, v.y * 0.75, v.z); } s.computeVertexNormals(); add(g, s, w, 0, 0.3, 0); });
  const tube = geo(g => { for (let i = 0; i < 7; i++) { const a = i * 2.4, R = 0.15 + i * 0.09, H = 1.7 - i * 0.14; add(g, cyl(0.25, 0.17, H, 8), w, Math.cos(a) * R, H / 2, Math.sin(a) * R, Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); add(g, cyl(0.17, 0.17, 0.05, 8), g2, Math.cos(a) * (R + H * 0.07), H, Math.sin(a) * (R + H * 0.07)); } });
  const mat = tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide }, { occl: true, rim: true }), P = [0xff6f61, 0xff9ac0, 0xffb347, 0xb478f0, 0x4fd0c0, 0xf25f8a, 0x6aa8ff], L = [[], [], [], []], taken = [];
  const seed = (n, ok, k0, k1, gap, solid) => spread(n, (x, z) => ok(x, z) && !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + gap) && taken.push([x, z, gap]) ? 1 : 0).forEach(([x, z]) => { const s = mix(k0, k1, r()), t = r() * 10; L[t < 4.6 ? 0 : t < 6.4 ? 1 : t < 8 ? 2 : 3].push([x, h(x, z) - 0.1, z, s, s, s, 0, r() * TAU, 0, P[r() * 7 | 0]]); if (solid) world.colliders.push({ x, z, r: 0.42 * s }); }), way = (x, z) => nearBar(x, z) > 3.8 && nearB(x, z) > 2.6 && dryD(x, z) > 1.5;
  const F = ISL[6], R0 = ISL[4]; seed(34, (x, z) => { const d = hyp(F, x, z); return isle(x, z) === 6 && d > 17.5 && D(x, z) < -0.5 && way(x, z) && clear(x, z); }, 1.9, 3.3, 1.6, 1); seed(26, (x, z) => hyp(F, x, z) > 8 && isle(x, z) === 6 && D(x, z) < -2 && way(x, z) && clear(x, z), 0.8, 1.3, 1, 1);
  seed(34, (x, z) => { const d = hyp(R0, x, z); return d > 20.5 && D(x, z) < 2 && isle(x, z) === 4 && way(x, z) && clear(x, z); }, 0.7, 1.5, 0.8, 1); seed(70, (x, z) => { const d = D(x, z); return d > 2.8 && d < 8 && z > -176 && way(x, z); }, 0.8, 1.6, 0.6); // viền đảo, nhìn xuyên nước
  seed(60, (x, z) => { const d = dryD(x, z); return d > 1.6 && d < 9 && z < -182; }, 1.4, 3, 0.8); // vườn san hô sau tường nước
  [branch, fan, brain, tube].forEach((g, i) => cells(L[i], g, mat, true, 95));
}

// ---------- cá sau tường nước, cá voi, hải âu ----------
function life(world, G, r) {
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color(), one = V(1, 1, 1);
  const fish = () => { const b = new THREE.SphereGeometry(0.5, 8, 6).scale(0.32, 0.6, 1).toNonIndexed(), t = new THREE.ConeGeometry(0.42, 0.6, 4).rotateX(Math.PI / 2).scale(0.2, 1, 1).translate(0, 0, -0.68).toNonIndexed(), P = [...b.attributes.position.array, ...t.attributes.position.array], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  const n = 46, F = Array.from({ length: n }, (_, i) => { const k = i / 6 | 0; return { R: 34.5 + (k % 4) * 1.7 + r() * 1.2, a: k * 0.9 + r() * 0.35, y: SEAT + 2 + (k % 3) * 1.9 + r() * 0.8, s: 0.6 + r() * 0.5 + (k % 4 === 0 ? 0.6 : 0), v: (k % 2 ? 1 : -1) * (0.05 + (k % 3) * 0.02) }; }), o = new THREE.InstancedMesh(fish(), tm(0xffffff), n); F.forEach((f, i) => o.setColorAt(i, c.set([0xffa02a, 0xffe04a, 0x5ac8ff, 0xff6a7a][(i / 6 | 0) % 4]))); o.frustumCulled = false; G.add(o);
  world.anim.push({ o, f: (o, t, dt, p) => { if (!(o.visible = p.z < -160)) return; F.forEach((f, i) => { const a = f.a + t * f.v, x = Math.sin(a) * f.R, z = ARENA[1] + Math.cos(a) * f.R, hide = Math.abs(x) < 17 && z < ARENA[1] || Math.abs(x) < 6 && z > ARENA[1]; e.set(0, a + (f.v > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(t * 7 + i) * 0.16, 0); o.setMatrixAt(i, M.compose(V(x, f.y + Math.sin(t * 0.7 + i) * 0.25, z), q.setFromEuler(e), V(1, 1, 1).multiplyScalar(hide ? 0.001 : f.s))); }); o.instanceMatrix.needsUpdate = true; } });
  // cá voi lượn quanh, lưng nổi lên khỏi mặt nước
  { const b = new THREE.SphereGeometry(1, 18, 12), P = b.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = z < 0 ? 1 + z * 0.62 : 1; P.setXYZ(i, P.getX(i) * 2.5 * k, P.getY(i) * 2.1 * k, z * (z < 0 ? 9 : 6)); } const l = [b.toNonIndexed()]; for (const s of [-1, 1]) { l.push(new THREE.SphereGeometry(1, 8, 5).scale(2.2, 0.16, 0.9).rotateY(s * 0.5).translate(s * 1.8, 0.2, -9).toNonIndexed(), new THREE.SphereGeometry(1, 8, 5).scale(2.2, 0.18, 0.8).rotateZ(-s * 0.5).translate(s * 3, -1, 2).toNonIndexed()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(a => [...a.attributes.position.array]), 3)); g.computeVertexNormals(); const w = new THREE.Mesh(g, tm(0x2f5f80)); G.add(w); world.anim.push({ o: w, f: (o, t) => { const a = t * 0.028; o.position.set(Math.sin(a) * 135, seaY() - 1.9 + Math.sin(t * 0.33) * 1.5, -110 + Math.cos(a) * 185); o.rotation.set(Math.cos(t * 0.33) * -0.09, Math.atan2(Math.cos(a) * 135, -Math.sin(a) * 185), 0); } }); }
  // hải âu: hai cánh gập, vỗ bằng cách co giãn chiều cao
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.3, 0.75, 0.3, 0, 0.75, 0.3, 0, 0, 0, -0.3, 0.7, 0.28, -0.28, 0.75, 0.3, 0, 0.7, 0.28, -0.28, 1.6, 0.12, -0.3, 0, 0, 0.35, -0.75, 0.3, 0, 0, 0, -0.3, -0.75, 0.3, 0, -0.7, 0.28, -0.28, 0, 0, -0.3, -0.75, 0.3, 0, -1.6, 0.12, -0.3, -0.7, 0.28, -0.28, 0, 0.1, 0.6, 0.12, 0, -0.5, -0.12, 0, -0.5], 3)); const n = 14, o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), n), C = [[-70, -40], [60, -30], [70, -98], [0, -82]]; o.frustumCulled = false; G.add(o);
    world.anim.push({ o, f: (o, t) => { for (let i = 0; i < n; i++) { const k = C[i % 4], R = 12 + (i * 5 % 9) * 2, a = i * 1.7 + t * (0.2 + (i % 3) * 0.05), f = Math.sin(t * 5 + i) * (Math.sin(t * 0.5 + i * 2) > 0 ? 1 : 0.1); e.set(0, -a, 0.3); o.setMatrixAt(i, M.compose(V(k[0] + Math.cos(a) * R, 11 + (i % 5) * 2.4 + Math.sin(t * 0.6 + i), k[1] + Math.sin(a) * R), q.setFromEuler(e), V(1, 0.6 + f * 1.6, 1))); } o.instanceMatrix.needsUpdate = true; } }); }
}

// ---------- xuống tới đáy biển thì trời và nắng ngả xanh sâu ----------
function abyss(world) {
  const sk = world.skyMat.uniforms, fg = world.scene.fog, T0 = sk.top.value.clone(), B0 = sk.bot.value.clone(), T1 = new THREE.Color(0x0c4a7c), B1 = new THREE.Color(0x2f9cb4), S0 = world.sun.color.clone(), S1 = new THREE.Color(0xa8e8ff), N0 = fg.near, F0 = fg.far; let k = -1;
  world.anim.push({ o: null, f: (o, t, dt, c) => { const w = sm(-1, SEAT, c.y) * sm(-172, -186, c.z), n = k < 0 ? w : k + (w - k) * Math.min(1, dt * 2); if (Math.abs(n - k) < 1e-4) return; k = n; sk.top.value.copy(T0).lerp(T1, k); sk.bot.value.copy(B0).lerp(B1, k); fg.color.copy(sk.bot.value); fg.near = mix(N0, 26, k); fg.far = mix(F0, 190, k); world.sun.color.copy(S0).lerp(S1, k); } });
}

// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ), col = [[132, 188, 96], [214, 196, 140], [206, 200, 128], [150, 176, 130], [120, 206, 190], [140, 150, 140], [240, 160, 170], [140, 160, 160], [214, 206, 190]];
  for (let i = 0; i < NX * NZ; i++) { const X = X0 + (i % NX) * CS, Z = Z0 + (i / NX | 0) * CS, d = B.D[i], br = nearB(X, Z) < 0.4, dr = Z < CZ0 && dryD(X, Z) < 0, k = dr ? [96, 200, 206] : br && d > -4 ? [168, 118, 76] : wallD(X, Z) > 0 ? [92, 104, 112] : d < -3 ? pathD(X, Z) < 1.6 && !REEF[B.I[i]] ? [236, 214, 168] : col[B.I[i]] : d < 1 ? [240, 220, 168] : nearBar(X, Z) < 3 ? [214, 208, 164] : d < 4 || nearBar(X, Z) < 6 ? [96, 196, 206] : [38, 128, 178]; I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(40,80,60,.5)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.8, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
