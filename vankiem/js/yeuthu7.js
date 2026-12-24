// Vân Kiếm Lục — yêu thú Thương Hải Long Cung nặn liền khối: Cua Đá, Sứa Điện, Ngư Nhân, Hải Giao Vương.
import * as THREE from 'three';
import { noise3, mix3, sst } from './nan.js';
import { slab } from './yeuthu5.js';

const N = noise3, rgb = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, SD = [1, -1], sin = Math.sin, cos = Math.cos, TAU = 6.2832;
const legBones = (id, par, a, b, c) => SD.flatMap((s, i) => [[`${id}u${i}`, par, [a[0] * s, a[1], a[2]]], [`${id}l${i}`, `${id}u${i}`, [b[0] * s, b[1], b[2]]], [`${id}f${i}`, `${id}l${i}`, [c[0] * s, c[1], c[2]]]]);
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp3 = mix3;
const fr = x => ((x % 1) + 1) % 1;
// dây mềm chạy qua nhiều xương: râu, xúc tu. Trọng số chuyển dần từ gốc tới ngọn nên uốn không gãy khúc
const cord = (H, bones, pts, r0, r1, c0, c1, o = {}) => {
  const O = H.O, b0 = O.p.length / 3, sg = o.seg || 5, st = o.steps || (H.near ? 14 : 7); H.tube(bones[0], pts, r0, r1, c0, c1, { ...o, seg: sg, steps: st });
  for (let i = b0, n = O.p.length / 3; i < n; i++) { const t = Math.min(1, Math.floor((i - b0) / sg) / st) * bones.length - 0.5, k = Math.min(bones.length - 1, Math.max(0, Math.floor(t))), k2 = Math.min(bones.length - 1, k + 1), w = Math.min(1, Math.max(0, t - k)); O.si.splice(i * 4, 4, H.S.ix[bones[k]], H.S.ix[bones[k2]], 0, 0); O.sw.splice(i * 4, 4, 1 - w, w, 0, 0); }
};
// vây: màng căng giữa các tia, mép lượn hình vỏ sò. rays: [xương, gốc, ngọn]
const web = (H, rays, c0, c1, o = {}) => {
  const O = H.O, a = rgb(c0), b = rgb(c1), sc = o.scallop ?? 0.22, V = (bn, p, n, t, d) => O.v(p, n, mix3(a, b, t), [H.S.ix[bn], 1, 0, 0, 0, 0, 0, 0], [(o.glow || 0) * sst(0.45, 1, t), 0.5, 0.35], d);
  for (let i = 0; i < rays.length - 1; i++) { const [ba, r0, t0] = rays[i], [bb, r1, t1] = rays[i + 1], d = nrm(sub(t0, r0)), n = nrm(crs(sub(t0, r0), sub(r1, r0).map((v, k) => v + 1e-4 * (k + 1)))), tm = lerp3(t0, t1, 0.5), rm = lerp3(r0, r1, 0.5), m = lerp3(tm, rm, sc), q0 = lerp3(r0, t0, 0.55), q1 = lerp3(r1, t1, 0.55), qm = lerp3(rm, m, 0.55);
    const A = V(ba, r0, n, 0, d), B = V(bb, r1, n, 0, d), C = V(ba, q0, n, 0.5, d), D = V(bb, q1, n, 0.5, d), M = V(ba, qm, n, 0.62, d), E = V(ba, t0, n, 1, d), F = V(bb, t1, n, 1, d), G = V(ba, m, n, 0.95, d); O.t.push(A, C, M, A, M, B, B, M, D, C, E, G, C, G, M, M, G, F, M, F, D); }
  if (o.ray !== 0) for (const [bn, r, t] of rays) H.tube(bn, [r, lerp3(r, t, 0.5), t], o.ray || 0.02, 0.004, o.rc ?? c0, o.rc2 ?? c1, { steps: 2, seg: 4, gloss: 0.8, glow: o.glow || 0, g0: 0.4 });
};
// nhánh san hô: thân và chồi rẽ ngẫu nhiên
const coral = (H, b, p, d, L, r, c0, c1, R, n = 3) => { d = nrm(d); const e = p.map((v, k) => v + d[k] * L), m = p.map((v, k) => v + d[k] * L * 0.5 + (R() - 0.5) * L * 0.16); H.tube(b, [p, m, e], r, r * 0.55, c0, c1, { steps: 3, seg: 5, gloss: 0.3 }); if (n > 0) for (const s of n > 1 && H.near ? [1, -1, 0.2] : [1, -1]) coral(H, b, s === 0.2 ? m : lerp3(m, e, 0.5 + R() * 0.5), [d[0] + s * (0.5 + R() * 0.4), d[1] + R() * 0.25, d[2] + (R() - 0.5) * 0.9], L * 0.62, r * 0.6, c1, c1, R, n - 1); };
// con hà bám đá
const barn = (H, b, p, d, r) => { d = nrm(d); H.tube(b, [p, p.map((v, k) => v + d[k] * r * 0.7), p.map((v, k) => v + d[k] * r * 1.4)], r, r * 0.52, 0x7f7a72, 0xb4aa98, { steps: 2, seg: H.near ? 6 : 5, gloss: 0, ring: 1 }); for (const q of H.near ? [-1, 0, 1] : []) H.tube(b, [p.map((v, k) => v + d[k] * r * 1.4), p.map((v, k) => v + d[k] * r * 1.75 + (k === 0 ? q * r * 0.3 : 0))], r * 0.2, r * 0.05, 0xb4aa98, 0xd8a08a, { steps: 1, seg: 4, gloss: 0 }); };

// ======================= CUA ĐÁ =======================
// mai là một tảng đá ngầm mọc san hô, càng phải to gấp đôi càng trái; sáu chân bò ngang
const CD = { rock: rgb(0x5d6f78), dk: rgb(0x27343c), lt: rgb(0x9db0b4), rust: rgb(0xc4502c), cream: rgb(0xf0d9b8), moss: rgb(0x4f8a5a) }, RU = 0xc4502c, RD = 0x7a2a1c, CR = 0xf0d9b8;
const CL = [1, 2, 3].flatMap(k => SD.map(s => { const a = [0, 1.12, 1.66, 2.25][k], R = [0, 1.22, 1.28, 1.2][k], X = sin(a) * s, Z = cos(a); return { k, s, r: [X * 0.52, 0.52, Z * 0.36], g: [X * R * 0.8, 0.84, Z * R * 0.74], f: [X * R * 1.08, 0.02, Z * R * 1.05] }; }));
const cua = {
  be: ['giap', 20, 1], seed: 151, h: 0.04, glow: 0x6affe0, height: 1.55, tau: 0.03, streak: [12, 6, 0.25], spider: CL, deadRoll: 2.7, ao: 1.3,
  bones: [['hips', null, [0, 0.6, 0]], ['chest', 'hips', [0, 0.66, 0]], ['jaw', 'chest', [0, 0.52, 0.42]], ['mat0', 'chest', [0.15, 0.74, 0.42]], ['mat1', 'chest', [-0.15, 0.74, 0.42]],
    ['r0', 'chest', [0.56, 0.6, 0.32]], ['r1', 'r0', [0.98, 0.7, 0.56]], ['kr', 'r1', [0.86, 0.88, 1.06]], ['q0', 'chest', [-0.54, 0.6, 0.32]], ['q1', 'q0', [-0.88, 0.62, 0.58]], ['kq', 'q1', [-0.76, 0.68, 0.92]], ...CL.flatMap((l, i) => [[`s${i}u`, 'hips', l.r], [`s${i}l`, `s${i}u`, l.g]])],
  sculpt(S) {
    const r = 0x5d6f78, o = RU, c = CR;
    S.E('hips', [0, 0.55, 0.02], [0.66, 0.2, 0.46], c, 0.07).E('chest', [0, 0.72, -0.02], [0.8, 0.24, 0.52], o, 0.06).E('chest', [0, 0.9, -0.08], [0.68, 0.3, 0.45], r, 0.07).E('chest', [0.27, 1.12, -0.14], [0.3, 0.24, 0.28], r, 0.06, 0.2, 0.3).E('chest', [-0.26, 1.16, -0.1], [0.28, 0.32, 0.27], r, 0.05, -0.1, -0.2).E('chest', [0.02, 1.08, -0.36], [0.27, 0.22, 0.2], r, 0.05);
    for (const s of SD) S.R('chest', [0.5 * s, 0.75, 0.3], [0.86 * s, 0.8, 0.2], 0.1, 0.02, o, 0.05).R('chest', [0.62 * s, 0.76, 0.1], [0.95 * s, 0.84, -0.08], 0.09, 0.02, o, 0.05).R(`mat${s > 0 ? 0 : 1}`, [0.15 * s, 0.76, 0.42], [0.19 * s, 1.0, 0.54], 0.045, 0.036, o, 0.03);
    // càng phải khổng lồ, càng trái nhỏ
    S.R('r0', [0.56, 0.6, 0.32], [0.98, 0.7, 0.56], 0.13, 0.15, o, 0.05).E('r1', [0.98, 0.72, 0.58], [0.17, 0.17, 0.17], r, 0.05).E('r1', [0.88, 0.76, 0.92], [0.24, 0.31, 0.36], o, 0.08).E('r1', [0.98, 0.86, 0.88], [0.17, 0.24, 0.27], r, 0.05).R('r1', [0.82, 0.6, 1.14], [0.6, 0.66, 1.62], 0.155, 0.035, o, 0.07);
    S.R('q0', [-0.54, 0.6, 0.32], [-0.88, 0.62, 0.58], 0.1, 0.1, o, 0.05).E('q1', [-0.82, 0.62, 0.78], [0.145, 0.17, 0.22], o, 0.06).R('q1', [-0.76, 0.54, 0.92], [-0.58, 0.58, 1.24], 0.085, 0.022, o, 0.05);
    CL.forEach((l, i) => { const m = lerp3(l.g, l.f, 0.5).map((v, q) => q === 1 ? v + 0.04 : v * 1.04), h = lerp3(l.r, l.g, 0.5); S.R(`s${i}u`, l.r, h, 0.09, 0.105, o, 0.03).R(`s${i}u`, h, l.g, 0.105, 0.075, o, 0.03).E(`s${i}l`, l.g, [0.085, 0.085, 0.085], r, 0.03).R(`s${i}l`, l.g, m, 0.07, 0.06, o, 0.03).R(`s${i}l`, m, l.f, 0.055, 0.016, r, 0.02); });
    // ngón càng cử động được, tách rời để há thật
    S.split().R('kr', [0.88, 0.92, 1.08], [0.74, 1.05, 1.4], 0.13, 0.11, o, 0.05).R('kr', [0.74, 1.05, 1.4], [0.6, 0.86, 1.68], 0.11, 0.03, o, 0.05).R('kq', [-0.77, 0.7, 0.92], [-0.7, 0.78, 1.1], 0.07, 0.06, o, 0.03).R('kq', [-0.7, 0.78, 1.1], [-0.58, 0.66, 1.28], 0.06, 0.018, o, 0.03);
  },
  bump: (x, y, z) => y > 0.86 && z < 0.42 && Math.abs(x) < 0.75 ? (N(x * 6, y * 6, z * 6) - 0.5) * 0.09 + (Math.abs(N(x * 11, y * 11, z * 11) - 0.5) - 0.2) * 0.04 : (N(x * 22, y * 22, z * 22) - 0.5) * 0.014,
  paint(p, n, c, b, ao) {
    const v = N(p[0] * 5, p[1] * 5, p[2] * 5), w = N(p[0] * 19, p[1] * 19, p[2] * 19), red = c[0] > c[2] * 1.7 && c[1] < 0.45, cream = c[0] > 0.6 && c[1] > 0.45; let k = c, g = 0;
    if (cream) k = mix3(k, CD.rust, sst(0.55, 0.8, w) * 0.4);
    else if (red) { k = mix3(k, CD.cream, sst(0.62, 0.86, w) * 0.55 + sst(-0.2, -0.9, n[1]) * 0.55); k = mix3(k, rgb(RD), sst(0.3, 0.9, n[1]) * sst(0.35, 0.65, v) * 0.6); const tip = b === 'kr' || b === 'r1' || b === 'jaw' ? sst(1.36, 1.56, p[2]) : 0; k = mix3(k, CD.dk, tip * 0.9); }
    else { k = mix3(CD.rock, CD.dk, sst(0.5, 0.2, v) * 0.7); k = mix3(k, CD.lt, sst(0.35, 1, n[1]) * sst(0.4, 0.75, w) * 0.6); if (b === 'chest') { const cr = 1 - sst(0, 0.035, Math.abs(N(p[0] * 2.6 + 4, p[1] * 2.6, p[2] * 2.6 + 9) - 0.5)); g = cr * sst(0.84, 0.96, p[1]) * 0.8; k = mix3(k, CD.moss, sst(0.35, 0.75, n[1]) * sst(0.5, 0.68, N(p[0] * 3 + 5, p[1] * 3, p[2] * 3)) * 0.8 * (1 - g)); } }
    return { c: k.map(q => q * (0.82 + w * 0.34)), fx: [g, 0.3, red ? 0.75 : 0.1] }; },
  flow() { return [0, 0.2, -1]; },
  hard(H, R, near) {
    for (const s of SD) { const i = s > 0 ? 0 : 1; H.ball(`mat${i}`, [0.195 * s, 1.045, 0.56], [0.075, 0.075, 0.075], 0x101820, { gloss: 1 }); H.ball(`mat${i}`, [0.2 * s, 1.052, 0.602], [0.046, 0.05, 0.04], 0xffffff, { glow: 1 }); H.ball(`mat${i}`, [0.202 * s, 1.052, 0.639], [0.011, 0.034, 0.008], 0x04120e, { gloss: 0 }); slab(H, `mat${i}`, [0.2 * s, 1.115, 0.585], [[-0.09, -0.02, 1], [0.09, -0.02, 1], [0.07, 0.035, 0], [-0.07, 0.035, 0]], 0.09, RU, RD, [0.2, 0, -0.35 * s], [0, 0, 0.8]);
      // hàm phụ, râu
      for (const [x, L] of [[0.05, 0.16], [0.11, 0.13]]) H.tube('jaw', [[x * s, 0.6, 0.47], [x * 1.15 * s, 0.52, 0.53], [x * 0.7 * s, 0.6 - L, 0.52]], 0.036, 0.014, RU, CR, { steps: 3, seg: 5 }); H.tube('chest', [[0.07 * s, 0.72, 0.48], [0.16 * s, 0.86, 0.72], [0.34 * s, 0.94, 0.86], [0.5 * s, 0.86, 0.94]], 0.013, 0.003, RU, CR, { steps: near ? 7 : 4, seg: 4 });
      // gai hai mép mai
      for (let q = 0; q < 4; q++) { const a = 0.75 + q * 0.42; H.tube('chest', [[sin(a) * 0.72 * s, 0.74, cos(a) * 0.46], [sin(a) * 0.86 * s, 0.77, cos(a) * 0.56], [sin(a) * 0.96 * s, 0.86, cos(a) * 0.62]], 0.055, 0.006, RU, CR, { steps: 3, seg: 5, gloss: 1 }); } }
    // răng càng
    for (let q = 0; q < 5; q++) { const t = q / 4; H.ball('r1', [0.79 - t * 0.17, 0.745 - t * 0.035, 1.2 + t * 0.34], [0.045 - t * 0.02, 0.05 - t * 0.022, 0.045 - t * 0.015], CR, { gloss: 1 }); H.ball('kr', [0.8 - t * 0.17, 0.93 + sin(t * 3.14) * 0.015 - t * 0.07, 1.22 + t * 0.36], [0.042 - t * 0.018, 0.048 - t * 0.02, 0.042 - t * 0.014], CR, { gloss: 1 }); }
    for (const [x, y, z] of [[1.08, 0.98, 0.78], [1.1, 0.92, 1.0], [0.98, 1.08, 0.94]]) H.tube('r1', [[x - 0.03, y - 0.05, z], [x + 0.03, y + 0.05, z], [x + 0.06, y + 0.14, z - 0.03]], 0.06, 0.006, 0x5d6f78, 0xcfdcdc, { steps: 2, seg: 5 });
    // vườn san hô, hà và rong trên mai
    coral(H, 'chest', [-0.3, 1.38, -0.12], [-0.25, 1, -0.1], 0.3, 0.06, 0xd8486a, 0xff9aa8, R, near ? 3 : 2); coral(H, 'chest', [0.34, 1.26, -0.2], [0.45, 1, -0.2], 0.24, 0.05, 0xe88a2a, 0xffd070, R, near ? 3 : 1); coral(H, 'chest', [0.02, 1.2, -0.44], [0, 0.9, -0.6], 0.2, 0.045, 0xd8486a, 0xff9aa8, R, 1);
    for (const [x, y, z, r] of [[0.08, 1.16, 0.12, 0.062], [0.17, 1.13, 0.19, 0.045], [0.02, 1.08, 0.24, 0.04], [0.55, 1.02, 0.05, 0.055], [0.5, 1.0, 0.17, 0.04], [-0.56, 1.02, 0.02, 0.05], [-0.5, 1.02, 0.16, 0.062]]) barn(H, 'chest', [x, y, z], [x * 0.8, 1, z + 0.25], r); barn(H, 'r1', [1.02, 1.04, 1.02], [0.6, 1, 0.3], 0.05); barn(H, 'r1', [1.1, 0.9, 0.9], [1, 0.4, 0.1], 0.04);
    for (let q = 0; q < (near ? 22 : 9); q++) { const a = R() * TAU, r = 0.35 + R() * 0.32, x = sin(a) * r * 1.05, z = cos(a) * r * 0.62 - 0.08; if (z > 0.22) continue; H.leaf('chest', [x, 1.02 - r * 0.12, z], [x * 0.8, 0.5 + R() * 0.5, z * 1.4], [0, 1, 0.2], 0.24 + R() * 0.16, 0.05, 0x2f6a44, R() < 0.5 ? 0x7fc46a : 0x5fae7a, { droop: 0.55 }); }
    // sao biển đậu bên trái mai
    const st = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, r = i % 2 ? 0.055 : 0.15; return [sin(a) * r, cos(a) * r, i % 2 ? 0 : 1]; }); slab(H, 'chest', [-0.29, 1.27, 0.17], st, 0.045, 0xffa040, 0xffd890, [-0.75, -0.2, 0.3], [0, 0, 0.3]);
  },
  legs: [], gait: { walk: 1.6, run: 9, T: [0.7, 0.42, 0.32], lift: 0.16 }, r: 0.8,
  extra(B, c, t, st, sp) { const k = st.dead ? 0 : 1, id = st.mode === 'atk' ? 0 : k; B.kr.rotation.x = -c.jaw * 0.85 - id * Math.max(0, sin(t * 1.7)) * 0.18; B.kq.rotation.x = -c.jaw * 0.7 - id * Math.max(0, sin(t * 2.3 + 1)) * 0.3; B.jaw.rotation.x = sin(t * 7) * 0.08 * k; for (const i of [0, 1]) B[`mat${i}`].rotation.set(c.ears * 1.1 + sin(t * 1.4 + i * 1.9) * 0.12 * k, 0, sin(t * 1.1 + i) * 0.14 * k); },
  act: {
    // Thạch Kìm: há càng to, thọc tới kẹp một cái
    kep: { t: [0, 0.24, 0.42, 0.48, 0.62, 1], yaw: [0, -0.35, -0.45, 0.3, 0.3, 0], z: [0, -0.15, -0.22, 0.42, 0.35, 0], y: [0, 0.02, 0.05, -0.05, -0.03, 0], r0z: [0, 0.2, 0.3, -0.1, -0.1, 0], r0x: [0, -0.3, -0.4, 0.05, 0.05, 0], jaw: [0, 0.7, 1.0, -0.12, -0.1, 0], q0x: [0, -0.3, -0.3, 0.1, 0, 0] },
    // Hoành Hành: hạ thấp người, giơ càng, bò ngang ào tới
    ngang: { t: [0, 0.2, 0.34, 0.42, 0.7, 0.8, 1], y: [0, -0.12, -0.18, -0.06, -0.06, -0.1, 0], roll: [0, 0.06, 0.1, -0.16, -0.16, 0.1, 0], r0x: [0, -0.7, -0.9, -0.9, -0.9, -0.2, 0], q0x: [0, -0.7, -0.9, -0.9, -0.9, -0.2, 0], jaw: [0, 0.6, 0.9, 0.6, 0.6, 0.1, 0], shiver: [0, 0.3, 1, 0, 0, 0, 0], core: [0, 0.6, 1, 1, 1, 0, 0] },
    // Chấn Hải Kìm: giơ càng quá đầu rồi nện
    nen: { t: [0, 0.24, 0.42, 0.5, 0.66, 1], pitch: [0, 0.3, 0.42, -0.22, -0.15, 0], y: [0, 0.1, 0.16, -0.16, -0.12, 0], r0x: [0, -1.2, -1.7, 0.35, 0.3, 0], r1x: [0, -0.3, -0.4, 0.1, 0.1, 0], jaw: [0, 0.5, 0.8, 0, 0, 0], z: [0, -0.1, -0.16, 0.25, 0.2, 0], core: [0, 0.6, 1.4, 1, 0.3, 0] },
    // Thạch Mai: rút hết càng và mắt vào dưới tảng đá, phun bọt
    mai: { t: [0, 0.12, 0.22, 0.7, 0.8, 1], y: [0, -0.14, -0.24, -0.24, 0.08, 0], r0x: [0, 0.2, 0.35, 0.35, -0.6, 0], r0z: [0, -0.5, -0.8, -0.8, 0.2, 0], q0x: [0, 0.2, 0.3, 0.3, -0.6, 0], q0z: [0, 0.5, 0.8, 0.8, -0.2, 0], ears: [0, 0.8, 1.3, 1.3, 0, 0], shiver: [0, 0.2, 0.35, 0.35, 0, 0], core: [0, 0.8, 1.6, 1.6, 0.2, 0] },
  },
};

// ======================= SỨA ĐIỆN =======================
// chuông sứa tím hồng úp như nón, dưới nón là một khối tối có đôi mắt sáng; tám xúc tu dài và bốn dải viền
const SU = { top: rgb(0x5a2f9e), mid: rgb(0xa65ad8), rim: rgb(0xff9ad0), pale: rgb(0xe8d0ff) }, SY = 0x8af4ff;
const NT = 8, tent = i => { const a = (i + 0.5) / NT * TAU; return [sin(a), cos(a)]; };
const sua = {
  be: ['mem', 6, 1], seed: 157, h: 0.038, glow: SY, height: 2.35, tau: 0.03, streak: [14, 4, 0.18],
  bones: [['hips', null, [0, 1.5, 0]], ['chest', 'hips', [0, 1.55, 0]], ['chuong', 'chest', [0, 1.62, 0]], ['head', 'chest', [0, 1.5, 0]], ['m0', 'hips', [0, 1.3, 0]], ['m1', 'm0', [0, 0.95, 0]], ['m2', 'm1', [0, 0.6, 0]],
    ...Array.from({ length: NT }, (_, i) => { const [x, z] = tent(i); return [[`t${i}a`, 'chest', [x * 0.46, 1.5, z * 0.46]], [`t${i}b`, `t${i}a`, [x * 0.54, 1.1, z * 0.54]], [`t${i}c`, `t${i}b`, [x * 0.52, 0.66, z * 0.52]]]; }).flat()],
  sculpt(S) { S.E('chuong', [0, 1.72, 0], [0.64, 0.58, 0.64], 0xa65ad8, 0.05).R('chuong', [0, 2.16, 0], [0, 2.3, 0], 0.16, 0.05, 0x5a2f9e, 0.12); for (let i = 0; i < NT; i++) { const [x, z] = tent(i); S.E('chuong', [x * 0.585, 1.53, z * 0.585], [0.13, 0.1, 0.13], 0xff9ad0, 0.07); } S.X([0, 1.36, 0], [0.56, 0.46, 0.56], 0x3a1a66, 0.05); },
  paint(p, n, c, b, ao) {
    const a = Math.atan2(p[0], p[2]), r = Math.hypot(p[0], p[2]), v = N(p[0] * 4, p[1] * 4, p[2] * 4), inn = n[1] < -0.1 && r < 0.56 && p[1] > 1.45, h = (p[1] - 1.45) / 0.85; if (inn) return { c: mix3(rgb(0x3a1a66), SU.rim, sst(0.5, 0, h) * 0.5), fx: [0.12, 0, 0.3] };
    let k = mix3(SU.rim, SU.mid, sst(0.02, 0.3, h)); k = mix3(k, SU.top, sst(0.35, 0.95, h + (v - 0.5) * 0.3)); const q = fr(a / TAU * NT * 2) - 0.5, rib = sst(0.13, 0.05, Math.abs(q)) * sst(0.05, 0.25, h) * sst(0.98, 0.7, h), g4 = Math.min(...[0, 1, 2, 3].map(i => { const w = i / 4 * TAU + 0.785, X = sin(w) * 0.27, Z = cos(w) * 0.27, d = Math.hypot(p[0] - X, p[2] - Z); return Math.abs(d - 0.13); })), ring = p[1] > 1.95 ? sst(0.045, 0.02, g4) : 0, dots = sst(0.72, 0.8, N(p[0] * 11, p[1] * 11, p[2] * 11)) * 0.6 * sst(0.5, 0.2, h), e = Math.max(rib * 0.55, ring * 0.9, dots); // vân sao bốn cánh trên đỉnh chuông
    k = mix3(k, SU.pale, e * 0.7); return { c: k.map(w => w * (0.9 + v * 0.2)), fx: [e * 0.8, 0.15, 0.95] }; },
  flow(p) { return [p[0], -1, p[2]]; },
  hard(H, R, near) {
    // mặt: khối tối núp dưới nón, đôi mắt xếch
    H.ball('head', [0, 1.33, 0.03], [0.32, 0.27, 0.32], 0x1c0f38, { gloss: 0.5 }); for (const s of SD) { slab(H, 'head', [0.115 * s, 1.27, 0.325], [[-0.062, 0.0, 0], [-0.02, 0.036, 0], [0.062, 0.05, 0], [0.05, -0.012, 0], [0, -0.034, 0]].map(q => [q[0] * s * 1.35, q[1] * 1.45, 0]), 0.03, 0xffffff, 0xffffff, [0.2, 0.34 * s, 0], [1, 0, 0]); }
    // riềm chuông
    const n = near ? 32 : 16; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = sin(a), z = cos(a); H.leaf('chuong', [x * 0.6, 1.5, z * 0.6], [x * 0.35, -1, z * 0.35], [x, 0.3, z], i % 2 ? 0.2 : 0.14, near ? 0.062 : 0.12, 0xff9ad0, 0xffe0f2, { droop: -0.12, glow: i % 2 ? 0.3 : 0 }); }
    // xúc tu dài, nút phát điện
    for (let i = 0; i < NT; i++) { const [x, z] = tent(i), L = i % 2 ? 0.16 : 0.34; cord(H, [`t${i}a`, `t${i}b`, `t${i}c`], [[x * 0.5, 1.52, z * 0.5], [x * 0.58, 1.2, z * 0.58], [x * 0.5, 0.82, z * 0.5], [x * 0.56, 0.46, z * 0.56], [x * 0.5, L, z * 0.5]], 0.042, 0.01, 0xc87ae0, 0x9af0ff, { glow: 0.9, g0: 0.35, g1: 1 }); for (const [y, q] of near ? [[1.12, 'b'], [0.74, 'b'], [L + 0.05, 'c']] : [[L + 0.05, 'c']]) H.ball(`t${i}${q}`, [x * (y > 1 ? 0.565 : y > 0.6 ? 0.5 : 0.5), y, z * (y > 1 ? 0.565 : y > 0.6 ? 0.5 : 0.5)], [0.042, 0.05, 0.042], 0xffffff, { glow: 1 }); }
    // bốn dải miệng xếp nếp ở giữa
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = sin(a), z = cos(a), X = z, Z = -x; const P = Array.from({ length: 7 }, (_, q) => { const w = (q % 2 ? 1 : -1) * 0.055 * (1 - q * 0.08); return [x * (0.13 + q * 0.008) + X * w, 1.34 - q * 0.17, z * (0.13 + q * 0.008) + Z * w]; }); cord(H, ['m0', 'm1', 'm2'], P, 0.095, 0.02, 0xffb0dc, 0xb88af0, { flat: 0.3, seg: 6, steps: near ? 16 : 8, gloss: 0.8 }); }
  },
  legs: [], gait: { walk: 9, run: 99, T: [1, 1, 1], lift: 0 }, r: 0.6, deadRoll: 0.5,
  // chuông co bóp: bóp thì vọt lên, xúc tu trễ nhịp; fan: xoè xúc tu, beat: chụm về trước
  extra(B, c, t, st, sp, dt) {
    const k = st.dead ? 0 : 1; B.f_ = (B.f_ || 0) + dt * (2.6 + Math.min(3, sp) + c.core * 1.5) * k; const f = B.f_, pu = Math.pow(Math.max(0, sin(f)), 2) * (1 - c.fan * 0.3), go = sin(f - 0.7); B.hips.position.y += k * (go * 0.09 + sin(t * 0.9) * 0.06);
    B.chuong.scale.set(1 - pu * 0.13 + c.fan * 0.12, 1 + pu * 0.12 - c.fan * 0.1, 1 - pu * 0.13 + c.fan * 0.12); B.hips.rotation.x += Math.min(0.35, sp * 0.09);
    for (let i = 0; i < NT; i++) { const [x, z] = tent(i), w = f - 0.9, o = (c.fan * 1.15 + 0.12 - pu * 0.25 + sin(w) * 0.12 * k), fw = c.beat * (0.9 + z * 0.35), wv = sin(t * 1.5 + i * 1.3) * 0.12 * k; B[`t${i}a`].rotation.set(-z * o - fw + wv * 0.5, 0, x * o - x * c.beat * 0.3); B[`t${i}b`].rotation.set(-z * (o * 0.35 + sin(w - 0.9) * 0.16) - fw * 0.35 + wv, 0, x * (o * 0.35 + sin(w - 0.9) * 0.16) + wv); B[`t${i}c`].rotation.set(-z * sin(w - 1.8) * 0.22 + c.beat * 0.3 + wv * 1.6, 0, x * sin(w - 1.8) * 0.22 - wv); }
    B.m0.rotation.set(Math.min(0.5, sp * 0.1) + sin(f - 1) * 0.07, t * 0 + c.fan * 0.5, sin(t * 1.2) * 0.06); B.m1.rotation.set(sin(f - 1.8) * 0.12, 0, sin(t * 1.2 - 0.8) * 0.1); B.m2.rotation.set(sin(f - 2.6) * 0.18, 0, sin(t * 1.2 - 1.6) * 0.14); },
  act: {
    // Điện Tiên: gom xúc tu rồi quất cả chùm về trước
    chich: { t: [0, 0.26, 0.42, 0.5, 0.64, 1], pitch: [0, -0.2, -0.3, 0.5, 0.4, 0], z: [0, -0.25, -0.35, 0.3, 0.2, 0], y: [0, 0.12, 0.2, 0, 0, 0], beat: [0, -0.4, -0.6, 1.5, 1.2, 0], core: [0, 0.8, 1.6, 2, 0.6, 0] },
    // Lôi Châu: phồng chuông, nhả từng viên điện
    cau: { t: [0, 0.3, 0.4, 0.46, 0.54, 0.6, 0.68, 0.76, 1], fan: [0, 0.7, 0.9, 0.1, 0.8, 0.1, 0.8, 0.1, 0], y: [0, 0.1, 0.12, 0.3, 0.14, 0.32, 0.14, 0.3, 0], core: [0, 1, 1.8, 0.8, 1.8, 0.8, 1.8, 0.6, 0] },
    // Điện Võng: xoè xúc tu ngang như tán ô, giăng lưới
    luoi: { t: [0, 0.22, 0.36, 0.66, 0.78, 1], y: [0, 0.3, 0.5, 0.5, 0.1, 0], fan: [0, 0.9, 1.35, 1.35, 0.2, 0], yaw: [0, 0, 0, 6.283, 6.283, 6.283], core: [0, 1, 2, 2.2, 0.4, 0] },
    // Triều Lôi: co hết cỡ rồi bung
    phong: { t: [0, 0.2, 0.46, 0.52, 0.72, 1], y: [0, -0.25, -0.4, 0.35, 0.2, 0], fan: [0, -0.3, -0.4, 1.4, 1, 0], shiver: [0, 0.5, 1.6, 0.4, 0, 0], core: [0, 1.4, 3, 2.4, 0.2, 0] },
  },
};

// ======================= NGƯ NHÂN =======================
// lính Long Cung: đầu cá miệng rộng, mang xoè, vây lưng dựng, tay phải cầm đinh ba, tay trái quấn lưới
const NG = { back: rgb(0x16505e), mid: rgb(0x2f9288), hi: rgb(0x9ae8c0), belly: rgb(0xe9e2c0), stripe: rgb(0x0c2a3a) }, FN = 0xe8743a, FL = 0xffd08a, GO = 0xd8a53a, GD = 0x7a5420;
const ngu = {
  be: ['vay', 20, 1], seed: 163, h: 0.036, glow: 0xffe27a, height: 2.1, tau: 0.035, streak: [16, 7, 0.2],
  bones: [['hips', null, [0, 0.96, 0]], ['chest', 'hips', [0, 1.18, 0.0]], ['neck', 'chest', [0, 1.58, 0.1]], ['head', 'neck', [0, 1.72, 0.18]], ['jaw', 'head', [0, 1.64, 0.24]], ['mang0', 'head', [0.17, 1.74, 0.1]], ['mang1', 'head', [-0.17, 1.74, 0.1]], ['tail', 'hips', [0, 0.92, -0.18]], ['tail2', 'tail', [0, 0.72, -0.5]], ['tail3', 'tail2', [0, 0.56, -0.82]],
    ['r0', 'chest', [0.35, 1.5, 0.02]], ['r1', 'r0', [0.53, 1.18, 0.02]], ['r2', 'r1', [0.55, 1.04, 0.33]], ['q0', 'chest', [-0.35, 1.5, 0.02]], ['q1', 'q0', [-0.53, 1.18, 0.02]], ['q2', 'q1', [-0.52, 1.04, 0.33]], ...legBones('b', 'hips', [0.17, 0.92, 0], [0.23, 0.54, 0.08], [0.23, 0.16, -0.04])],
  sculpt(S) {
    const m = 0x2f9288, b = 0xe9e2c0, d = 0x16505e;
    S.R('hips', [0, 0.95, -0.02], [0, 1.14, 0], 0.215, 0.215, m, 0.09).R('chest', [0, 1.2, 0], [0, 1.42, 0.0], 0.225, 0.29, m, 0.1).E('chest', [0, 1.46, -0.06], [0.36, 0.2, 0.24], d, 0.1).E('chest', [0, 1.26, 0.12], [0.2, 0.26, 0.17], b, 0.08).R('neck', [0, 1.5, 0.05], [0, 1.68, 0.14], 0.2, 0.18, m, 0.08)
      .E('head', [0, 1.8, 0.16], [0.2, 0.2, 0.24], m, 0.06).R('head', [0, 1.78, 0.26], [0, 1.735, 0.44], 0.165, 0.115, m, 0.07).E('head', [0, 1.7, 0.36], [0.17, 0.06, 0.13], b, 0.05);
    for (const s of SD) { const r = s > 0 ? 'r' : 'q', i = s > 0 ? 0 : 1; S.E('head', [0.15 * s, 1.86, 0.24], [0.085, 0.085, 0.085], d, 0.04).X([0.21 * s, 1.865, 0.27], [0.04, 0.05, 0.05], 0x08161c, 0.015);
      S.E(`${r}0`, [0.37 * s, 1.49, 0.01], [0.14, 0.135, 0.14], m, 0.07).R(`${r}0`, [0.39 * s, 1.44, 0.01], [0.53 * s, 1.18, 0.02], 0.11, 0.08, m, 0.06).R(`${r}1`, [0.53 * s, 1.17, 0.03], [(s > 0 ? 0.55 : 0.52) * s, 1.05, 0.3], 0.085, 0.07, m, 0.05).E(`${r}2`, [(s > 0 ? 0.55 : 0.52) * s, 1.03, 0.36], [0.08, 0.08, 0.085], d, 0.04);
      S.R(`bu${i}`, [0.16 * s, 0.9, 0], [0.23 * s, 0.56, 0.07], 0.155, 0.1, m, 0.08).R(`bl${i}`, [0.23 * s, 0.53, 0.07], [0.23 * s, 0.2, -0.03], 0.095, 0.062, m, 0.05).E(`bf${i}`, [0.23 * s, 0.07, 0.05], [0.1, 0.06, 0.15], d, 0.05); }
    S.X([0, 1.675, 0.46], [0.15, 0.035, 0.2], 0x5a1a24, 0.02);
    S.R('tail', [0, 0.92, -0.14], [0, 0.72, -0.48], 0.15, 0.1, m, 0.07).R('tail2', [0, 0.72, -0.48], [0, 0.56, -0.82], 0.1, 0.055, m, 0.05);
    S.split().R('jaw', [0, 1.625, 0.22], [0, 1.6, 0.43], 0.14, 0.095, b, 0.03).X([0, 1.7, 0.42], [0.12, 0.07, 0.17], 0x5a1a24, 0.015);
  },
  bump(x, y, z) { return z > 0.14 && y > 1.6 ? 0 : -Math.abs(sin(y * 30 + Math.abs(x) * 6) * cos(Math.atan2(x, z) * 9)) * 0.009; },
  paint(p, n, c, b, ao) {
    const v = N(p[0] * 6, p[1] * 6, p[2] * 6), be = c[0] > 0.6 ? 1 : 0; let k = c; if (!be) { k = mix3(k, NG.back, sst(0.25, -0.65, n[2]) * 0.8 + sst(0.3, 1, n[1]) * 0.35); const sc = Math.abs(sin(p[1] * 30 + Math.abs(p[0]) * 6) * cos(Math.atan2(p[0], p[2]) * 9)); k = mix3(k, NG.hi, sst(0.6, 1, sc) * 0.35); k = mix3(k, NG.stripe, sst(0.62, 0.72, N(p[0] * 3, p[1] * 7, p[2] * 3 + 5)) * 0.7); } else k = mix3(k, rgb(0xc8b080), Math.abs(sin(p[1] * 42)) > 0.86 ? 0.5 : 0);
    return { c: k.map(q => q * (0.86 + v * 0.3)), fx: [0, 0.2, 0.85] }; },
  flow() { return [0, -1, -0.3]; },
  hard(H, R, near) {
    const th = 0xfff6e0;
    for (const s of SD) { const r = s > 0 ? 'r' : 'q', i = s > 0 ? 0 : 1; H.ball('head', [0.19 * s, 1.868, 0.262], [0.05, 0.056, 0.056], 0xffffff, { glow: 0.95 }); H.ball('head', [0.232 * s, 1.868, 0.275], [0.012, 0.034, 0.02], 0x100804, { gloss: 1 });
      // mang xoè thành vây
      web(H, [-0.9, -0.35, 0.2, 0.75, 1.2].map((a, q) => [`mang${i}`, [0.17 * s, 1.74 + sin(a) * 0.11, 0.1 - cos(a) * 0.02], [(0.36 + (q === 2 ? 0.08 : q % 2 ? 0.04 : 0)) * s, 1.76 + sin(a) * 0.4, -0.06 - cos(a) * 0.17]]), FN, FL, { ray: 0.018, glow: 0.2 });
      // vây cẳng tay, vây bắp chân
      web(H, [0, 1, 2, 3].map(q => [`${r}1`, [(0.55 + q * 0.004) * s, 1.18 - q * 0.04, 0.05 + q * 0.07], [(0.68 + (q === 1 ? 0.05 : 0)) * s, 1.3 - q * 0.075, -0.12 + q * 0.07]]), FN, FL, { ray: 0.013 }); web(H, [0, 1, 2].map(q => [`bl${i}`, [0.24 * s, 0.48 - q * 0.1, 0.0 - q * 0.02], [0.32 * s, 0.52 - q * 0.13, -0.2]]), FN, FL, { ray: 0.012 });
      // chân màng
      web(H, [-0.55, 0, 0.55].map(a => [`bf${i}`, [0.23 * s + sin(a) * 0.05, 0.075, 0.1], [0.23 * s + sin(a) * 0.24, 0.018, 0.12 + cos(a) * 0.24]]), 0x2f9288, FN, { ray: 0.026, rc: 0x16505e, rc2: 0x0c1a20 });
      // giáp vai ba lớp vảy
      for (let q = 0; q < 3; q++) for (const z of near ? [-0.09, 0, 0.09] : [0]) H.leaf(`${r}0`, [(0.3 + q * 0.065) * s, 1.655 - q * 0.05, 0.01 + z * (1 + q * 0.2)], [0.85 * s, -0.45 - q * 0.28, z * 1.6], [0.3 * s, 1, 0], 0.22, near ? 0.07 : 0.13, q % 2 ? 0xf0d8c0 : GO, q % 2 ? 0xc87a6a : GD, { droop: 0.2 });
      H.tube(`${r}1`, [[(0.53 - 0.09) * s, 1.1, 0.16], [0.54 * s, 1.2, 0.19], [(0.53 + 0.1) * s, 1.1, 0.18], [0.54 * s, 1.01, 0.14], [(0.53 - 0.09) * s, 1.1, 0.16]], 0.024, 0.024, GO, GD, { steps: near ? 10 : 5, gloss: 1 });
      for (const [z, x, L] of [[0.52, 0.05, 0.085], [0.49, 0.1, 0.07], [0.42, 0.135, 0.06]]) H.tube('head', [[x * s, 1.7, z], [x * 1.06 * s, 1.7 - L * 0.6, z + 0.01], [x * s, 1.7 - L, z]], 0.018, 0.002, th, th, { steps: 2, seg: 4 }); for (const [z, x] of [[0.49, 0.03], [0.46, 0.085]]) H.tube('jaw', [[x * s, 1.64, z], [x * 1.1 * s, 1.69, z + 0.015], [x * s, 1.75, z + 0.005]], 0.017, 0.002, th, th, { steps: 2, seg: 4 }); H.ball('head', [0.045 * s, 1.81, 0.535], [0.012, 0.01, 0.012], 0x08161c); cord(H, ['jaw'], [[0.06 * s, 1.58, 0.48], [0.09 * s, 1.48, 0.52], [0.07 * s, 1.36, 0.47]], 0.017, 0.004, FN, FL, { steps: 4 }); }
    // vây lưng dựng suốt từ trán xuống đuôi, vây chót đuôi
    web(H, [['head', [0, 1.95, 0.28], [0, 2.07, 0.24]], ['head', [0, 1.99, 0.16], [0, 2.32, 0.02]], ['head', [0, 1.94, 0.0], [0, 2.26, -0.2]], ['neck', [0, 1.76, -0.08], [0, 2.02, -0.34]]], FN, FL, { ray: 0.022, glow: 0.2 }); web(H, [['chest', [0, 1.62, -0.22], [0, 1.86, -0.44]], ['chest', [0, 1.48, -0.28], [0, 1.64, -0.6]], ['chest', [0, 1.3, -0.24], [0, 1.4, -0.54]], ['hips', [0, 1.1, -0.2], [0, 1.16, -0.42]]], FN, FL, { ray: 0.022, glow: 0.2 });
    web(H, [-1.1, -0.6, 0, 0.6, 1.1].map(a => ['tail3', [0, 0.56 + sin(a) * 0.04, -0.8], [0, 0.52 + sin(a) * 0.36, -0.86 - cos(a) * (Math.abs(a) < 0.1 ? 0.26 : 0.4)]]), FN, FL, { ray: 0.022, glow: 0.2 });
    // đai vàng, khố rong
    H.tube('hips', [[0.21, 1.0, 0], [0.14, 0.98, 0.19], [0, 0.97, 0.225], [-0.14, 0.98, 0.19], [-0.21, 1.0, 0], [-0.14, 1.02, -0.18], [0, 1.02, -0.21], [0.14, 1.02, -0.18], [0.21, 1.0, 0]], 0.034, 0.034, GO, GD, { steps: near ? 16 : 8, gloss: 1 }); H.ball('hips', [0, 0.975, 0.235], [0.065, 0.065, 0.035], 0xfff4e8, { gloss: 1 }); for (let q = 0; q < 9; q++) { const a = -1.25 + q / 8 * 2.5, x = sin(a), z = cos(a); H.leaf('hips', [x * 0.2, 0.97, z * 0.2], [x * 0.35, -1, z * 0.25], [x, 0.2, z], 0.3 + (q % 3) * 0.06, 0.05, 0x1f5a3c, 0x6fb45a, { droop: 0.05 }); }
    // đinh ba: cán dài, ba mũi có ngạnh. Xoay theo cổ tay (kênh fan)
    const X = 0.55, Z = 0.38; H.tube('r2', [[X, 0.1, Z], [X, 1.1, Z], [X, 1.98, Z]], 0.026, 0.026, 0x6a4a30, 0x8a6a44, { steps: 3 }); for (const y of [0.14, 0.86, 1.94]) H.ball('r2', [X, y, Z], [0.042, 0.05, 0.042], GO, { gloss: 1 }); H.tube('r2', [[X - 0.16, 2.12, Z], [X - 0.12, 2.0, Z], [X, 1.96, Z], [X + 0.12, 2.0, Z], [X + 0.16, 2.12, Z]], 0.03, 0.03, GO, GO, { steps: 6, gloss: 1 });
    for (const q of [-1, 0, 1]) { const x = X + q * 0.16, y0 = q ? 2.08 : 1.96, y1 = q ? 2.4 : 2.52; H.tube('r2', [[x, y0, Z], [x, (y0 + y1) / 2, Z], [x, y1, Z]], 0.026, 0.012, GO, 0xf4fbff, { steps: 2, gloss: 1 }); slab(H, 'r2', [x, y1 - 0.04, Z], [[-0.045, -0.05, 0], [0, -0.015, 0], [0.045, -0.05, 0], [0, 0.13, 1]], 0.03, 0xe8f6fa, 0xffffff, [0, 0, 0], [0, 0, 1]); }
    // lưới quấn trên tay trái, phao tròn
    for (let q = 0; q < (near ? 6 : 3); q++) { const a = q * 1.05, y = 1.0 - (q % 3) * 0.05; H.tube('q2', [[-0.52 + sin(a) * 0.1, y + 0.05, 0.34 + cos(a) * 0.1], [-0.52 + sin(a + 1) * 0.15, y - 0.18, 0.35 + cos(a + 1) * 0.13], [-0.52 + sin(a + 2.1) * 0.12, y - 0.3, 0.35 + cos(a + 2.1) * 0.1], [-0.52 + sin(a + 3.2) * 0.1, y + 0.05, 0.34 + cos(a + 3.2) * 0.1]], 0.016, 0.016, 0xc8b48a, 0xa08a60, { steps: near ? 8 : 5, seg: 4, gloss: 0 }); } for (const [x, y, z] of [[-0.42, 0.74, 0.4], [-0.6, 0.72, 0.32], [-0.53, 0.68, 0.45]]) H.ball('q2', [x, y, z], 0.042, 0xd8482a, { gloss: 0.8 });
  },
  legs: [['b', 'hips', 1]], gait: { biped: 1, walk: 9, run: 99, T: [1.0, 0.8, 0.68], lift: 0.16 }, r: 0.55,
  extra(B, c, t, st) { const k = st.dead ? 0 : 1; B.r2.rotation.set(c.fan * 1.5, 0, 0); for (const i of [0, 1]) B[`mang${i}`].rotation.set(0, (i ? -1 : 1) * (sin(t * 2.6) * 0.12 * k - c.ears * 0.35), 0); },
  act: {
    // Tam Thích: hạ đinh ba ngang hông đâm ba nhịp
    dam: { t: [0, 0.16, 0.28, 0.33, 0.42, 0.48, 0.53, 0.62, 0.7, 0.76, 1], fan: [0, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 0], r0x: [0, 0.5, 0.75, -0.95, 0.4, 0.7, -0.95, 0.5, 0.85, -1.15, 0], r1x: [0, -0.4, -0.7, 0.75, -0.4, -0.6, 0.75, -0.5, -0.8, 0.95, 0], chestY: [0, -0.4, -0.55, 0.4, -0.3, -0.5, 0.4, -0.4, -0.65, 0.5, 0], z: [0, -0.1, -0.16, 0.2, 0, -0.05, 0.22, 0, -0.12, 0.4, 0], spine: [0, -0.08, -0.1, -0.2, -0.1, -0.1, -0.2, -0.1, -0.05, -0.3, 0], jaw: [0, 0.2, 0.4, 0.8, 0.3, 0.3, 0.8, 0.3, 0.5, 1.1, 0], q0x: [0, -0.4, -0.5, 0.2, -0.3, -0.4, 0.2, -0.3, -0.5, 0.4, 0] },
    // Hồi Kích: vung đinh ba xoay một vòng
    quet: { t: [0, 0.24, 0.4, 0.58, 0.68, 1], yaw: [0, -0.7, -0.9, 6.283, 6.283, 6.283], fan: [0, 0.8, 1, 1, 0.8, 0], r0z: [0, 0.7, 1.1, 1.1, 0.6, 0], r0x: [0, -0.2, -0.3, -0.3, -0.2, 0], y: [0, -0.06, -0.12, -0.08, -0.05, 0], q0z: [0, -0.6, -0.8, -0.9, -0.4, 0], jaw: [0, 0.2, 0.5, 0.9, 0.3, 0] },
    // Quăng Lưới: vung tay trái qua đầu
    nem: { t: [0, 0.24, 0.4, 0.48, 0.62, 1], chestY: [0, 0.6, 0.8, -0.6, -0.5, 0], spine: [0, 0.15, 0.22, -0.3, -0.25, 0], q0x: [0, -1.4, -2.5, -1.2, -0.9, 0], q0z: [0, -0.4, -0.5, 0, 0, 0], q1x: [0, -0.4, -0.7, 0.2, 0.1, 0], jaw: [0, 0.2, 0.4, 0.8, 0.3, 0], ears: [0, 1, 1, 1, 0.5, 0] },
    // Tiềm Thủy: chúi đầu lặn, rồi phóng lên giơ đinh ba
    lan: { t: [0, 0.08, 0.2, 0.6, 0.66, 0.74, 0.82, 1], pitch: [0, 0.2, -1.2, -1.2, 0.5, 0.2, -0.1, 0], fan: [0, 1, 2, 2, 2.1, 2.2, 1.2, 0], y: [0, 0.15, 0, 0, 0, 0, -0.15, 0], r0x: [0, -1.4, -2.6, -2.6, -2.6, -2.2, -0.4, 0], q0x: [0, -1.4, -2.6, -2.6, -1.2, -1, 0, 0], air: [0, 0.4, 1, 1, 1, 0.8, 0, 0], jaw: [0, 0.3, 0.2, 0.2, 1, 0.8, 0.2, 0], core: [0, 0, 0.5, 0.5, 1, 0.5, 0, 0] },
  },
};

// ======================= HẢI GIAO VƯƠNG =======================
// giao long biển sâu: nửa thân trước dựng đứng như rắn hổ mang, nửa sau cuộn thành khoanh; vương miện san hô, vây cổ xoè đỏ cam,
// ngực ngậm Long Châu. Trục thân: [x, y, z, bán kính, hướng lưng]
const BD = [[0, 3.62, 1.02, 0.33, [0, 0.95, -0.5]], [0, 3.22, 0.38, 0.4, [0, 0.55, -1]], [0, 2.4, -0.12, 0.5, [0, 0.15, -1]], [0, 1.5, -0.18, 0.6, [0, 0, -1]], [0.12, 0.74, 0.32, 0.62, [0, 0.5, -1]], [0.95, 0.5, 0.72, 0.56, [0, 1, 0]], [1.62, 0.47, -0.1, 0.52, [0, 1, 0]], [1.4, 0.45, -1.2, 0.48, [0, 1, 0]], [0.3, 0.42, -1.82, 0.44, [0, 1, 0]], [-0.85, 0.38, -1.62, 0.39, [0, 1, 0]], [-1.72, 0.34, -2.2, 0.33, [0, 1, 0]], [-1.8, 0.36, -3.15, 0.26, [0, 1, 0]], [-1.2, 0.58, -3.9, 0.18, [0, 1, 0.25]], [-0.55, 1.15, -4.3, 0.1, [0, 1, 0.8]]];
const BB = ['neck2', 'neck', 'chest', 'hips', 'd0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'], BC = new THREE.CatmullRomCurve3(BD.map(p => new THREE.Vector3(p[0], p[1], p[2])));
// chia nhỏ trục thân thành đoạn mượt, mỗi đoạn nhớ mình thuộc xương nào
const SEG = []; { const m = 3; for (let i = 0; i < BD.length - 1; i++) for (let q = 0; q < m; q++) { const at = t => { const v = BC.getPoint((i + t) / (BD.length - 1)); return [v.x, v.y, v.z]; }, a = at(q / m), b = at((q + 1) / m), rr = t => BD[i][3] + (BD[i + 1][3] - BD[i][3]) * t, T = nrm(sub(b, a)), U0 = lerp3(BD[i][4], BD[i + 1][4], (q + 0.5) / m), k = dot(U0, T), U = nrm(U0.map((v, j) => v - T[j] * k)); SEG.push({ a, b, ra: rr(q / m), rb: rr((q + 1) / m), T, U, bone: BB[i], L: Math.hypot(...sub(b, a)) }); } let s = 0; for (const e of SEG) { e.s = s; s += e.L; } SEG.len = s; }
// điểm này ở đâu trên thân: [độ hướng lưng -1..1, quãng dọc thân, độ hướng ngang]
const on = p => { let bd = 1e9, o; for (const e of SEG) { const d = sub(p, e.a), h = Math.min(1, Math.max(0, dot(d, e.T) / e.L)), w = d.map((v, k) => v - e.T[k] * e.L * h), l = Math.hypot(...w); if (l < bd) { bd = l; const r = l || 1; o = [dot(w, e.U) / r, e.s + e.L * h, dot(w, crs(e.U, e.T)) / r]; } } return o; };
const spot = (s, k = 0.94) => { const e = SEG.find(e => s <= e.s + e.L) || SEG[SEG.length - 1], h = Math.min(1, (s - e.s) / e.L), r = e.ra + (e.rb - e.ra) * h; return { b: e.bone, p: e.a.map((v, j) => v + e.T[j] * e.L * h + e.U[j] * r * k), U: e.U, T: e.T, r }; };
const HG = { back: rgb(0x0a3a4e), mid: rgb(0x178a8e), hi: rgb(0x8af0d0), belly: rgb(0xf8dcc0), line: rgb(0x6afff0) }, FR = 0xe0453a, FO = 0xffc27a, CO = 0xff8a7a;
const giao = {
  be: ['vay', 7.5, 1], chua: 1, seed: 167, h: 0.066, glow: 0x7afff0, height: 4.3, tau: 0.055, streak: [14, 4, 0.22], ao: 1.7,
  bones: [['hips', null, [0, 1.5, -0.18]], ['chest', 'hips', [0, 2.4, -0.12]], ['neck', 'chest', [0, 3.0, 0.12]], ['neck2', 'neck', [0, 3.42, 0.66]], ['head', 'neck2', [0, 3.66, 1.08]], ['jaw', 'head', [0, 3.5, 1.24]], ['d0', 'hips', [0.02, 1.15, 0.02]], ...[5, 6, 7, 8, 9, 10, 11, 12].map((k, i) => [`d${i + 1}`, `d${i}`, BD[k].slice(0, 3)]),
    ...SD.flatMap((s, i) => [[`g${i}`, 'chest', [0.42 * s, 2.2, 0.05]], [`mang${i}`, 'head', [0.24 * s, 3.66, 1.02]], [`rau${i}`, 'head', [0.17 * s, 3.5, 1.86]], [`rau${i}b`, `rau${i}`, [0.62 * s, 3.3, 1.9]]])],
  sculpt(S) {
    const m = 0x178a8e, b = 0x0a3a4e, w = 0xf8dcc0; for (const e of SEG) S.R(e.bone, e.a, e.b, e.ra, e.rb, m, 0.12);
    // đầu: sọ rộng, mõm dài bẹt, gờ mày
    S.E('head', [0, 3.76, 1.16], [0.33, 0.27, 0.36], m, 0.1).R('head', [0, 3.72, 1.36], [0, 3.6, 1.92], 0.24, 0.165, m, 0.09).E('head', [0, 3.63, 1.98], [0.2, 0.12, 0.12], b, 0.06).R('head', [0, 3.9, 1.26], [0, 3.72, 1.86], 0.085, 0.05, b, 0.06);
    for (const s of SD) S.R('head', [0.12 * s, 3.88, 1.48], [0.32 * s, 3.92, 1.14], 0.075, 0.1, b, 0.05).E('head', [0.25 * s, 3.6, 1.2], [0.15, 0.16, 0.24], b, 0.08).X([0.225 * s, 3.79, 1.45], [0.08, 0.055, 0.1], 0x04141c, 0.03, 0, -0.35 * s).X([0.085 * s, 3.7, 2.07], [0.03, 0.022, 0.04], 0x04141c, 0.015);
    S.X([0, 3.47, 1.78], [0.225, 0.062, 0.42], 0x5a1428, 0.04); S.X([0, 2.18, 0.42], [0.2, 0.2, 0.16], 0x0a3a4e, 0.05);
    S.split().R('jaw', [0, 3.42, 1.22], [0, 3.34, 1.86], 0.18, 0.115, w, 0.03).X([0, 3.52, 1.72], [0.14, 0.11, 0.36], 0x5a1428, 0.03);
  },
  bump: (x, y, z) => { if (y > 3.3 && z > 0.95) return 0; const [u, s] = on([x, y, z]); return u < -0.5 ? -Math.abs(sin(s * 13)) * 0.016 : -Math.abs(sin(s * 9 + u * 1.5) * cos(Math.acos(Math.min(1, Math.max(-1, u))) * 5)) * 0.02; },
  paint(p, n, c, b, ao) {
    const v = N(p[0] * 3, p[1] * 3, p[2] * 3); if (b === 'head' || b === 'jaw') { let k = mix3(c, HG.back, sst(0.3, 1, n[1]) * 0.5); k = mix3(k, HG.hi, sst(0.72, 0.95, Math.abs(sin(p[2] * 17) * sin(p[1] * 17 + p[0] * 9))) * 0.4); return { c: k.map(w => w * (0.88 + v * 0.26)), fx: [0, 0, 0.85] }; }
    const [u, s, sd] = on(p), a = Math.acos(Math.min(1, Math.max(-1, u))), be = sst(-0.42, -0.58, u), sc = Math.abs(sin(s * 9 + u * 1.5) * cos(a * 5)); let k = mix3(HG.mid, HG.back, sst(0.0, 0.8, u) * 0.85); k = mix3(k, HG.hi, sst(0.6, 1, sc) * 0.42); k = mix3(k, HG.back, sst(0.26, 0, sc) * 0.4); k = mix3(k, HG.back, sst(0.3, 0.45, sin(s * 3.1)) * sst(-0.4, 0.1, u) * 0.55); // khoanh sẫm như lươn biển
    const q = fr(s * 1.7) - 0.5, e = Math.max(sst(0.15, 0.08, Math.hypot(q * 0.55, u + 0.2)), sst(0.035, 0.015, Math.abs(u + 0.38)) * 0.6) * (1 - be); k = mix3(k, mix3(HG.belly, rgb(0xd88a6a), Math.abs(fr(s * 4.1) - 0.5) > 0.41 ? 0.8 : 0), be); k = mix3(k, HG.line, e); return { c: k.map(w => w * (0.86 + v * 0.28)), fx: [e * 0.8, 0, 0.85] }; }, // hàng đốm lân tinh dọc sườn
  flow() { return [0, 0, -1]; },
  hard(H, R, near) {
    const th = 0xfffaf0;
    for (const s of SD) { const i = s > 0 ? 0 : 1; H.ball('head', [0.232 * s, 3.79, 1.44], [0.052, 0.037, 0.055], 0xffffff, { glow: 1 }); H.ball('head', [0.27 * s, 3.79, 1.468], [0.009, 0.03, 0.016], 0x041014, { gloss: 0 });
      // vây cổ xoè: bảy tia dài
      const n = 7; web(H, Array.from({ length: n }, (_, q) => { const a = -1.05 + q / (n - 1) * 2.5, L = [0.8, 1.05, 1.25, 1.4, 1.35, 1.1, 0.8][q]; return [`mang${i}`, [0.27 * s, 3.66 + sin(a) * 0.2, 1.0 - cos(a) * 0.06], [(0.27 + cos(a - 0.25) * L * 0.86) * s, 3.66 + sin(a) * L, 0.86 - L * 0.34]]; }), FR, FO, { ray: 0.042, glow: 0.28, scallop: 0.2 });
      // vây ức lớn như cánh
      web(H, [0, 1, 2, 3, 4, 5].map(q => { const a = 0.5 - q * 0.36, L = [1.35, 1.55, 1.45, 1.2, 0.95, 0.7][q]; return [`g${i}`, [(0.42 + q * 0.012) * s, 2.32 - q * 0.075, 0.12 - q * 0.05], [(0.42 + cos(a) * L) * s, 2.3 + sin(a) * L, 0.05 - q * 0.17 - 0.2]]; }), FR, FO, { ray: 0.045, glow: 0.24 });
      // râu dài, nanh
      cord(H, [`rau${i}`, `rau${i}b`], [[0.17 * s, 3.52, 1.92], [0.42 * s, 3.5, 2.1], [0.7 * s, 3.2, 1.9], [0.86 * s, 2.7, 1.6], [0.98 * s, 2.34, 1.62]], 0.034, 0.005, FR, FO, { glow: 0.5, g0: 0.5 }); for (const [z, x, L] of [[2.0, 0.11, 0.2], [1.88, 0.17, 0.28], [1.72, 0.19, 0.13], [1.6, 0.2, 0.12], [1.48, 0.21, 0.1]]) H.tube('head', [[x * s, 3.53, z], [x * 1.06 * s, 3.53 - L * 0.6, z + 0.015], [x * s, 3.53 - L, z - 0.02]], 0.032, 0.003, th, th, { steps: 2, seg: 5 }); for (const [z, x, L] of [[1.92, 0.07, 0.2], [1.78, 0.11, 0.12], [1.64, 0.13, 0.11], [1.5, 0.14, 0.1]]) H.tube('jaw', [[x * s, 3.4, z], [x * 1.1 * s, 3.4 + L * 0.6, z + 0.015], [x * 1.05 * s, 3.4 + L, z]], 0.027, 0.003, th, th, { steps: 2, seg: 5 });
      // vương miện san hô: hai cành chính và chồi
      coral(H, 'head', [0.17 * s, 3.94, 1.06], [0.32 * s, 1, -0.55], 0.62, 0.085, 0xb8303a, CO, R, near ? 3 : 2); coral(H, 'head', [0.24 * s, 3.88, 0.98], [0.75 * s, 0.6, -0.8], 0.42, 0.06, 0xb8303a, CO, R, near ? 2 : 1); barn(H, 'head', [0.1 * s, 3.98, 1.24], [0.2 * s, 1, 0.1], 0.045); }
    H.tube('jaw', [[0, 3.42, 1.3], [0, 3.46, 1.62], [0, 3.44, 1.94]], 0.085, 0.04, 0xb8405a, 0xe08a9a, { flat: 0.35, gloss: 1 }); web(H, [0, 1, 2, 3].map(q => ['jaw', [0, 3.27 - 0.0 * q, 1.78 - q * 0.17], [0, 3.27 - [0.2, 0.36, 0.3, 0.18][q], 1.7 - q * 0.2]]), FR, FO, { ray: 0.028 });
    // vòng vàng và mũi miện giữa trán
    slab(H, 'head', [0, 3.95, 1.46], [[-0.17, -0.02, 1], [0.17, -0.02, 1], [0.13, 0.1, 0.4], [0.065, 0.07, 0.6], [0, 0.32, 0], [-0.065, 0.07, 0.6], [-0.13, 0.1, 0.4]], 0.045, 0xffd86a, 0xa8742a, [-0.55, 0, 0], [0, 0, 1]); H.ball('head', [0, 3.99, 1.49], [0.042, 0.05, 0.03], 0xffffff, { glow: 1 });
    // Long Châu trước ngực, năm móng vàng giữ
    H.ball('chest', [0, 2.18, 0.42], [0.18, 0.18, 0.17], 0xffffff, { glow: 1 }); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU, x = sin(a), y = cos(a); H.tube('chest', [[x * 0.31, 2.18 + y * 0.31, 0.32], [x * 0.25, 2.18 + y * 0.25, 0.52], [x * 0.12, 2.18 + y * 0.12, 0.6]], 0.05, 0.012, 0xffd86a, 0xc8923a, { steps: 3, seg: 5, gloss: 1 }); }
    // vây lưng liền từ gáy tới chót đuôi, cao thấp nhịp nhàng
    const n = near ? 46 : 22, s0 = 0.35, s1 = SEG.len - 0.25, rays = []; for (let i = 0; i <= n; i++) { const t = i / n, q = spot(s0 + (s1 - s0) * t), L = (0.2 + q.r * 0.72) * (0.72 + 0.28 * (i % 2 ? 0.4 : 1)) * sst(0, 0.06, t + 0.02); rays.push([q.b, q.p, q.p.map((v, k) => v + q.U[k] * L + q.T[k] * L * 0.62)]); } web(H, rays, FR, FO, { ray: near ? 0.024 : 0.03, scallop: 0.16, glow: 0.2 });
    // vây đuôi hình quạt
    const E = BD[13], T = nrm(sub(BD[13], BD[12])), U = nrm([0.35, 0.75, 0.9]), W = 9; web(H, Array.from({ length: W }, (_, q) => { const a = -1.15 + q / (W - 1) * 2.3, L = 0.95 + Math.abs(a) * 0.42; return ['d8', [E[0], E[1], E[2]], [0, 1, 2].map(k => E[k] + (T[k] * cos(a) + U[k] * sin(a)) * L)]; }), FR, FO, { ray: 0.036, glow: 0.35, scallop: 0.16 });
    // hà và san hô bám trên khoanh thân, mỏ neo gãy vướng ở đuôi
    for (const [s, r] of [[4.6, 0.07], [4.78, 0.05], [6.6, 0.065], [7.9, 0.05]]) { const q = spot(s, 0.9), S = crs(q.U, q.T), d = q.U.map((v, k) => v * 0.7 + S[k] * 0.7), c = q.p.map((v, k) => v - q.U[k] * q.r * 0.9 + d[k] * q.r * 0.97); barn(H, q.b, c, d, r); }
    { const q = spot(8.7, 0), A = q.p; for (let k = 0; k <= 5; k++) { const a = k / 5 * TAU; if (k < 5) H.tube(q.b, [0, 0.5, 1].map(h => { const w = a + h * TAU / 5, S = crs(q.U, q.T); return A.map((v, j) => v + (S[j] * sin(w) + q.U[j] * cos(w)) * q.r * 1.12); }), 0.045, 0.045, 0x6a5a50, 0xa8704a, { steps: 2, gloss: 0.5 }); } const P = [A[0] - 0.5, 0.42, A[2] - 0.1]; H.tube(q.b, [[A[0] - 0.36, 0.5, A[2]], P, [P[0] - 0.55, 0.16, P[2] - 0.2]], 0.05, 0.05, 0x6a5a50, 0x8a6048, { steps: 3 }); H.tube(q.b, [[P[0] - 0.42, 0.3, P[2] - 0.56], [P[0] - 0.62, 0.1, P[2] - 0.3], [P[0] - 0.58, 0.12, P[2] - 0.12], [P[0] - 0.36, 0.34, P[2] + 0.2]], 0.055, 0.03, 0x8a6048, 0x6a5a50, { steps: 6 }); }
  },
  // bậc Vừa, Cao: chuỗi ngọc trai quanh cổ, giáp vảy vàng sau gáy, vây nhỏ hai bên sườn, bọc vàng gốc sừng
  them(H) {
    const at = (s, a, k = 1) => { const q = spot(s, 0), S = crs(q.U, q.T); return { b: q.b, r: q.r, U: q.U, T: q.T, S, p: q.p.map((v, j) => v + (q.U[j] * cos(a) + S[j] * sin(a)) * (q.r * k + 0.07)), n: [0, 1, 2].map(j => q.U[j] * cos(a) + S[j] * sin(a)) }; };
    for (const [s0, n] of [[0.95, 27], [1.16, 29]]) for (let i = 0; i < n; i++) { const a = 0.75 + i / (n - 1) * (TAU - 1.5), q = at(s0, a, 1.02), big = i === n >> 1; H.ball(q.b, q.p, big ? 0.085 : i % 4 === 2 ? 0.05 : 0.036, big ? 0xffffff : i % 4 === 2 ? 0xffd86a : 0xfff4ea, { gloss: 1, glow: big ? 0.9 : 0 }); }
    for (let r = 0; r < 6; r++) for (let i = -2; i <= 2; i++) { if (!i) continue; const q = at(1.25 + r * 0.2, i * 0.36, 0.99); H.leaf(q.b, q.p, q.T.map((v, j) => v + q.n[j] * 0.25), q.n, 0.27, 0.085, 0xa8742a, 0xffd86a, { droop: 0.2 }); }
    for (const d of SD) { let rays = []; for (let i = 0; i <= 14; i++) { const q = at(4.7 + i * 0.26, d * 1.75, 0.8), L = (0.16 + q.r * 0.42 * (i % 2 ? 0.7 : 1)) * sst(-1, 4, i) * sst(15, 10, i); rays.push([q.b, q.p, q.p.map((v, j) => v + q.n[j] * L + q.T[j] * L * 0.8)]); } web(H, rays, FR, FO, { ray: 0.016, scallop: 0.2, glow: 0.2 });
      H.tube('head', Array.from({ length: 9 }, (_, q) => { const a = q / 8 * TAU; return [0.185 * d + sin(a) * 0.105, 3.99 + sin(a) * -0.03 * d, 1.03 + cos(a) * 0.105]; }), 0.026, 0.026, 0xffd86a, 0xc8923a, { steps: 8, seg: 5, gloss: 1 }); }
  },
  legs: [], gait: { walk: 9, run: 99, T: [1, 1, 1], lift: 0 }, r: 1.35, heavy: 1, deadRoll: 0.75,
  // nửa trên đung đưa như rắn, khoanh thân trườn; fan: xoè vây, beat: duỗi khoanh cho đuôi văng xa, ff: vỗ vây ức
  extra(B, c, t, st, sp) {
    const al = st.dead ? 0 : 1, w = t * 1.15 + sp * 0.2, S = sin; B.hips.position.y += al * S(t * 1.1) * 0.05; B.chest.rotation.y += S(w) * 0.06 * al; B.chest.rotation.z += S(w * 0.8) * 0.05 * al; B.neck.rotation.set(-c.neck * 0.55 + S(t * 1.1 + 1) * 0.03, c.neckY * 0.4 - S(w - 0.5) * 0.09 * al, 0); B.neck2.rotation.set(-c.neck * 0.45 + S(t * 1.1) * 0.04, c.neckY * 0.35 - S(w - 0.9) * 0.08 * al, 0);
    // khoanh thân: hips nghiêng thì d0 gỡ lại để bụng luôn nằm sát đất
    B.d0.rotation.set(c.pitch * 0.85 + (c.tail > 0 ? c.tail * 0.1 : 0), 0, -c.roll * 0.8 * al); for (let i = 1; i < 9; i++) B[`d${i}`].rotation.set(0, S(w * 1.4 - i * 0.75) * (0.03 + sp * 0.014) * al + c.beat * [0, -0.12, -0.3, -0.36, -0.34, 0.1, -0.1, -0.2, -0.2][i] + c.tailY * (i > 4 ? 0.12 : 0.03), 0); B.d7.rotation.x = -c.tail * 0.3 - S(t * 1.6) * 0.08 * al; B.d8.rotation.x = -c.tail * 0.3 - S(t * 1.6 - 0.8) * 0.14 * al;
    for (const i of [0, 1]) { const s = i ? -1 : 1; B[`mang${i}`].rotation.set(0, s * (0.55 - Math.min(1.2, c.fan + (st.alert ? 0.25 : 0)) * 0.75 + S(t * 2.2 + i * 0.4) * 0.05 * al), 0); B[`g${i}`].rotation.set(0, s * (0.45 - c.ff * 0.45), s * (-0.35 + S(t * 1.5) * 0.12 * al + c.ff * 0.75)); B[`rau${i}`].rotation.set(S(t * 1.7 + i) * 0.12, s * S(t * 1.3) * 0.14, 0); B[`rau${i}b`].rotation.set(S(t * 1.7 + i - 0.9) * 0.2, s * S(t * 1.3 - 0.9) * 0.2, 0); } },
  act: {
    // Giao Nha: ngả ra sau rồi mổ xuống như rắn hổ
    can: { t: [0, 0.3, 0.42, 0.48, 0.6, 1], spine: [0, 0.3, 0.42, -0.95, -0.8, 0], z: [0, -0.35, -0.45, 0.7, 0.55, 0], neck: [0, -0.3, -0.45, 0.05, 0.1, 0], head: [0, 0.05, 0, 0.75, 0.65, 0], jaw: [0, 0.9, 1.5, 0.05, 0, 0], fan: [0, 1, 1.2, 0.5, 0.2, 0], ff: [0, 0.8, 1.1, 0.1, 0, 0], core: [0, 0.4, 1, 0.5, 0, 0] },
    // Cuồng Vĩ: duỗi khoanh, quật nửa vòng phải rồi nửa vòng trái
    quet: { t: [0, 0.2, 0.3, 0.38, 0.52, 0.62, 0.7, 1], yaw: [0, -0.7, -0.9, 2.6, 2.9, 2.7, -0.7, 0], beat: [0, 0.4, 0.7, 1.1, 0.7, 1.1, 1, 0], neckY: [0, 0.6, 0.8, -1.6, -1.6, -1.4, 0.4, 0], y: [0, -0.1, -0.2, -0.25, -0.2, -0.25, -0.2, 0], spine: [0, 0.1, 0.1, 0.25, 0.15, 0.2, 0.2, 0], jaw: [0, 0.3, 0.6, 0.6, 0.4, 0.7, 0.5, 0], fan: [0, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0] },
    // Thủy Tiễn: hớp nước rồi phun ba tia thẳng
    phun: { t: [0, 0.2, 0.3, 0.35, 0.44, 0.5, 0.55, 0.64, 0.7, 0.75, 0.84, 1], neck: [0, 0.6, 0.8, -0.35, 0.3, 0.55, -0.35, 0.3, 0.55, -0.35, -0.2, 0], spine: [0, 0.15, 0.22, -0.2, 0.08, 0.15, -0.2, 0.08, 0.15, -0.2, -0.1, 0], head: [0, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0, 0], jaw: [0, 0.2, 0.3, 1.4, 0.2, 0.3, 1.4, 0.2, 0.3, 1.4, 0.2, 0], fan: [0, 0.6, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.3, 0], core: [0, 1, 2, 1, 1.4, 2, 1, 1.4, 2, 1, 0, 0] },
    // Thương Hải Triều: dang vây ức, dựng người gọi sóng
    song: { t: [0, 0.18, 0.34, 0.44, 0.66, 1], y: [0, -0.2, 0.3, 0.1, 0.05, 0], spine: [0, -0.25, 0.3, -0.25, -0.15, 0], neck: [0, -0.2, 0.35, 0.1, 0, 0], jaw: [0, 0.1, 1.2, 1.2, 0.3, 0], fan: [0, 0.3, 1.2, 1.2, 0.6, 0], ff: [0, -0.4, 1.4, -0.3, 0.2, 0], core: [0, 1, 2.4, 1.6, 0.3, 0], tail: [0, 0.4, 1, -0.3, 0, 0] },
    // Hải Nhãn: xoay người khuấy nước thành xoáy
    xoay: { t: [0, 0.18, 0.3, 0.62, 0.74, 1], yaw: [0, 0, 0, 6.283, 6.283, 6.283], spine: [0, 0.2, 0.3, 0.3, 0.05, 0], neck: [0, -0.3, -0.45, -0.45, 0, 0], beat: [0, 0.3, 0.5, 0.5, 0, 0], jaw: [0, 0.2, 0.7, 0.7, 0.1, 0], fan: [0, 0.8, 1.2, 1.2, 0.3, 0], ff: [0, 0.6, 1, 1, 0.2, 0], core: [0, 1, 2, 2, 0.3, 0] },
    // ngửa cổ rống
    goi: { t: [0, 0.2, 0.36, 0.78, 1], y: [0, -0.1, 0.25, 0.25, 0], spine: [0, -0.15, 0.25, 0.25, 0], neck: [0, 0.2, 0.55, 0.55, 0], head: [0, 0.1, 0.4, 0.4, 0], jaw: [0, 0.2, 1.3, 1.2, 0], fan: [0, 0.4, 1.3, 1.3, 0], ff: [0, 0.3, 1.3, 1.3, 0], core: [0, 1, 2.6, 2.6, 0], shiver: [0, 0, 0.7, 0.7, 0], tail: [0, 0.4, 1, 1, 0] },
  },
};

export const YEU7 = { cua, sua, ngu, giao7: giao }; // "giao" đã là Băng Giao Vương của map 3
