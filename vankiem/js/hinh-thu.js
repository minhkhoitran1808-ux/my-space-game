// Vân Kiếm Lục — hình tiến hóa của linh thú, nhóm A: hồ, thỏ, chó, mèo, sói, điêu, báo, hổ. Mỗi loài ba hình: cam, đỏ, vàng (xem PET.md)
// Phần đầu là đồ nghề chung (đầu, thân đứng, thân bốn chân, đuôi, cánh, binh khí, nhịp cử động); phần sau là từng loài, mỗi hình một khung và một nét chính riêng.
import { TO } from './linhthu.js';
const { THREE, V3, TAU, DA, TRON, KIM, LONG, VU, cl, sm, C, mix, dark, BALL, BEAD, OCT, loft, headP, headG, feather, eye, cong, chuan, huong, sac } = TO;
const VAI = 1, HAI = [-1, 1], sin = Math.sin, cos = Math.cos;
const g2 = (s, p) => [p[0] * s, p[1], p[2]], them = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], pha = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);
const doi = (a, b, x = 0, y = 1) => t => mix(a, b, sm(x, y, t)); // màu chuyển dọc dải

// ---------- khối ----------
/** ống uốn, tự chọn hướng ngang cho khỏi xoắn */
function ong(K, b, P, R, c, o = {}) { const d = chuan(them(P.at(-1), P[0].map(v => -v))); K.add(b, () => loft(P, R, { n: o.n ?? 8, m: o.m ?? 8, face: o.face || (Math.abs(d[0]) > 0.72 ? [0, 0, 1] : [1, 0, 0]), fur: o.fur, seed: o.seed }), c, o); }
/** gai, chùm lông, ngọn lửa: gốc o, hướng d, cong về hướng e */
function gai(K, b, o, d, l, w, c, x = {}) { d = chuan(d); const e = x.e || [0, 0, 0]; ong(K, b, [cong(o, d, -w * 0.4), cong(o, d, l * 0.4), them(cong(o, d, l), e.map(v => v * l))], x.R || [w * 0.75, w, 0.002], c, { n: 5, m: 5, ...x }); }
const luaMau = t => mix(0xffe07a, 0xee4a1a, sm(0.05, 0.9, t)), lua = (K, b, o, d, l, w, x = {}) => gai(K, b, o, d, l, w, x.c || luaMau, { k: TRON, gl: 0.7, m: 6, ...x });
const gay = (K, b, A, B, r, c, k = KIM, x = {}) => ong(K, b, [A, pha(A, B, 0.5), B], [r, r, r], c, { n: 6, m: 2, k, ...x });
/** lưỡi dẹt: đường sống P, bề rộng W theo hướng f */
const luoi = (K, b, P, W, f, c, x = {}) => K.add(b, () => loft(P, W.map(w => [w, Math.min(w, x.day ?? 0.012)]), { n: 6, m: x.m ?? 8, face: f }), c, { k: KIM, ...x });
const bi = (K, b, p, s, c, x = {}) => K.add(b, BALL, c, { p, s, ...x }), cham2 = (K, b, p, s, c, x = {}) => K.add(b, BEAD, c, { p, s, ...x });
const chan = (K, b, p, s, c) => K.add(b, () => new THREE.SphereGeometry(1, 10, 7), c, { p, s }), ngon = (K, b, p, s, c) => K.add(b, () => new THREE.SphereGeometry(1, 6, 4), c, { p, s }); // bàn chân, ngón
const tinhThe = (K, b, p, d, l, w, S, gl = 0.25) => { d = chuan(d); K.add(b, OCT, (t, a, n, q) => mix(dark(S.E, 0.85), S.sang, sm(0, l, (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2])), { k: KIM, gl, p: cong(p, d, l * 0.36), s: [w, l * 0.64, w], r: huong([0, 1, 0], d) }); };
const vongT = (K, b, p, R, r, c, x = {}) => K.add(b, () => new THREE.TorusGeometry(R, r, x.n ?? 5, x.m ?? 36), c, { k: KIM, p, ...x });
const may = (K, b, ps, c) => ps.forEach(([x, y, z, r]) => K.add(b, BEAD, (t, a, n) => mix(c, 0xffffff, sm(-0.6, 0.6, n[1])), { k: TRON, gl: 0.12, p: [x, y, z], s: [r, r * 0.6, r * 0.85] }));
/** giáp vai: chỏm cầu úp theo hướng d */
const giapVai = (K, b, p, d, r, S, x = {}) => K.add(b, () => new THREE.SphereGeometry(1, 12, 5, 0, TAU, 0, 1.45), (t, a) => t < 0.24 || (t > 0.5 && t < 0.58) ? S.kl : mix(S.men, S.E, 0.2 + 0.3 * t), { k: KIM, p, r: huong([0, 1, 0], d), s: [r, r * (x.cao ?? 0.8), r] });

// ---------- màu ----------
function mau(L, kl = 4) {
  const col = C(L.body), acc = C(L.acc), S = sac(L, kl), trang = col.getHSL({}).l > 0.78, toi = acc.getHSL({}).l < 0.4;
  const soft = L.soft != null ? C(L.soft) : trang ? mix(col, toi ? 0xffffff : acc, 0.14) : acc.getHSL({}).l > 0.75 ? acc : mix(col, 0xfff0dc, 0.5), back = trang ? mix(col, toi ? 0xc8c4bc : acc, 0.28) : dark(col, 0.74), soc = L.van != null ? C(L.van) : null;
  const da = (n, p) => { const c = mix(mix(col, back, sm(0.35, 1, n[1]) * 0.8), soft, sm(0.15, -0.75, n[1])); if (soc) c.lerp(soc, sm(0.45, 0.8, sin(p[1] * 22 + p[2] * 20 + Math.abs(p[0]) * 9 + sin(p[1] * 13))) * sm(-0.6, 0, n[1])); return c; };
  return { L, col, acc, S, trang, soft, back, soc, da, gl: L.glow ? 0.3 : 0, long: (t, a, n, p) => da(n, p) };
}

// ---------- đầu ----------
const DAU = { // h: khối sọ [rộng, cao, sâu, mõm dài, mõm rộng, mõm cao, mõm thấp, má], e: mắt, t: tai [x, y, z, dài, rộng, ngả ngoài]
  tho: { h: [0.19, 0.195, 0.18, 0.055, 0.08, 0.08, -0.06, 0.16], e: [0.62, 0.12, 0.7, 0.06], t: [0.08, 0.15, -0.03, 0.42, 0.058, 0.2] },
  ho: { h: [0.19, 0.165, 0.16, 0.18, 0.036, 0.036, -0.058, 0.24], e: [0.5, 0.16, 0.8, 0.046], t: [0.12, 0.11, -0.02, 0.28, 0.082, 0.3] },
  lang: { h: [0.2, 0.185, 0.185, 0.21, 0.058, 0.055, -0.057, 0.16], e: [0.48, 0.2, 0.82, 0.04], t: [0.12, 0.13, -0.03, 0.2, 0.062, 0.25] },
  cho: { h: [0.21, 0.195, 0.185, 0.125, 0.07, 0.062, -0.057, 0.14], e: [0.5, 0.16, 0.8, 0.048], t: [0.13, 0.14, -0.02, 0.21, 0.07, 0.9], cup: 1 },
  meo: { h: [0.21, 0.185, 0.175, 0.06, 0.062, 0.05, -0.06, 0.12], e: [0.54, 0.12, 0.78, 0.058], t: [0.13, 0.115, -0.01, 0.19, 0.072, 0.3] },
  dieu: { h: [0.17, 0.14, 0.18, 0.12, 0.045, 0.04, -0.04, 0.14], e: [0.56, 0.2, 0.74, 0.044], t: [0.12, 0.08, -0.03, 0.09, 0.055, 0.5] },
  bao: { h: [0.225, 0.2, 0.19, 0.075, 0.09, 0.07, -0.062, 0.2], e: [0.5, 0.2, 0.8, 0.04], t: [0.16, 0.13, -0.03, 0.11, 0.07, 0.4] },
};
/** đầu con vật tâm P. o: { s cỡ, nanh, tl: tai dài thêm, tai: đường tai riêng, xb: xương tai riêng, mat: màu mắt, may: chân mày } */
function dau(K, b, P, kind, M, o = {}) {
  const D = DAU[kind], s = o.s ?? 1, [w, h, d, sn, sw, sh, sy, ck] = D.h, H = { w: w * s, h: h * s, d: d * s, sn: sn * s * (o.mom ?? 1), sw: sw * s, sh: sh * s, sy: sy * s, ck }, { col, soft, back, soc, acc, trang } = M;
  const hp = (x, y, z) => { const r = 1 / Math.hypot(x, y, z), q = headP(H, x * r, y * r, z * r); return [P[0] + q[0], P[1] + q[1], P[2] + q[2]]; };
  K.add(b, () => headG(H, o.nhe ? 14 : 18, o.nhe ? 10 : 13), (t, a, n, p) => { const y = (p[1] - P[1]) / H.h, x = Math.abs(p[0] - P[0]) / H.w, c = mix(col, back, sm(0.4, 1, n[1]) * 0.5); c.lerp(soft, Math.max(sm(0.25, 0.7, t), sm(-0.12, -0.45, y) * sm(-0.1 * s, 0.08 * s, p[2] - P[2]))); if (soc) c.lerp(soc, Math.max(sm(0.4, 0.8, sin((p[2] - P[2]) / s * 42 + x * 3)) * sm(0.35, 0.6, y), sm(0.5, 0.8, sin(y * 9 + 1)) * sm(0.6, 0.85, x) * sm(0.5, 0.2, t))); return c; }, { p: P });
  const [ex, ey, ez, er] = D.e, iris = o.mat ?? M.L.mat ?? (M.gl ? M.S.E : 0xf0b030), du = o.may ?? !['tho', 'meo', 'dieu'].includes(kind);
  for (const q of HAI) {
    const E = hp(ex * q, ey, ez), r = er * s; eye(K, b, E, r, q * Math.atan2(ex, ez) * 0.86, iris, { gl: M.gl ? 0.5 : 0.12, slit: ['ho', 'meo', 'bao'].includes(kind) });
    if (du) ong(K, b, [[E[0] - q * r * 0.95, E[1] + r * 0.6, E[2] + r * 0.62], [E[0] + q * r * 0.2, E[1] + r * 1.3, E[2] + r * 0.4], [E[0] + q * r * 1.5, E[1] + r * 2.1, E[2] - r * 0.6]], [0.007 * s, 0.015 * s, 0.004], soc || (trang ? mix(col, acc, 0.6) : dark(col, 0.45)), { n: 5, m: 4, face: [0, 1, 0] });
    ong(K, b, [hp(0.02 * q, sy / h * 0.9 - 0.3, 1), hp(0.22 * q, -0.42, 0.9), hp(0.42 * q, -0.34, 0.78)].map(p => [p[0], p[1] + 0.012 * s, p[2] + 0.004]), [0.004 * s, 0.005 * s, 0.002], 0x3a2226, { k: TRON, ao: 0, n: 4, m: 4, face: [0, 1, 0] });
    if (o.nanh) gai(K, b, [P[0] + q * H.sw * 0.7, P[1] + H.sy - H.sh * 0.35, P[2] + H.d + H.sn * 0.62], [q * 0.12, -1, 0.12], o.nanh * s, 0.02 * s, 0xfff6e2, { k: TRON, R: [0.02 * s, 0.017 * s, 0.001], e: [0, 0, -0.18] });
    if (kind !== 'tho' && !o.tron) for (let i = 0; i < 3; i++) gai(K, b, hp(0.88 * q, -0.1 - i * 0.24, 0.08), [q * 0.7, -0.4 - i * 0.16, -0.5], (kind === 'ho' || kind === 'lang' ? 0.14 : 0.095) * s, 0.036 * s, i ? soft : col, { m: 3 });
  }
  const N = hp(0, sy / h * 0.2, 1), nw = (kind === 'tho' ? 0.022 : sw * 0.6) * s; cham2(K, b, [N[0], N[1] + H.sh * 0.42, N[2] - 0.004], [nw, nw * 0.72, nw * 0.7], kind === 'tho' || kind === 'meo' ? 0xe06a7c : 0x1c1618, { k: KIM, ao: 0 });
  const [tx, ty, tz, tl, tw, out] = D.t, l = tl * s * (o.tl ?? 1), W = tw * s * (o.tw ?? 1), inner = trang ? mix(0xf4a0b0, acc, 0.15) : mix(col, 0x2a1418, 0.45), tip = o.chop ?? (soc || (kind === 'ho' ? (trang || M.gl ? acc : C(0x3a2420)) : back));
  const tai = HAI.map(q => {
    const at = [P[0] + q * tx * s, P[1] + ty * s, P[2] + tz * s], e = o.xb ? K.bone(b, at) : b;
    const F = o.tai ? [at, ...o.tai.map(v => [at[0] + q * v[0] * s, at[1] + v[1] * s, at[2] + v[2] * s])] : D.cup ? [at, them(at, [q * l * 0.42, 0.03 * s, 0.02]), them(at, [q * l * 0.66, -l * 0.42, 0.05]), them(at, [q * l * 0.55, -l * 0.9, 0.07])] : [at, them(at, [q * l * out * 0.4, l * 0.4, 0]), them(at, [q * l * out * 0.8, l * 0.76, -l * 0.04]), them(at, [q * l * out, l, -l * 0.1])];
    const T = kind === 'tho', fr = D.cup && !o.tai ? [0, 0, 1] : o.fr || [1, 0, 0.25 * q], R = T ? [0.62, 1, 0.95, 0.05] : [0.95, 0.92, 0.5, 0.04];
    K.add(e, () => loft(F, R.map((r, i) => [W * r, W * r * (i ? 0.4 : 0.5)]), { n: o.nhe ? 6 : 7, m: o.nhe ? 5 : 8, face: fr }), t => mix(col, tip, sm(0.55, 0.85, t)));
    if (!D.cup || o.tai) K.add(e, () => loft(F.map(([x, y, z], i) => [x, y + (i ? -0.01 : 0.012) * s, z + W * 0.3]), R.map(r => [W * r * 0.6, W * r * 0.24]), { n: 5, m: o.nhe ? 4 : 6, face: fr }), inner, { k: DA });
    return e;
  });
  return { P, H, hp, tai: o.xb ? tai : [], s };
}

// ---------- đuôi, dải dài: chuỗi xương nối nhau ----------
function duoi(K, b, P, R, c, o = {}) {
  const nb = o.nb ?? 3, cur = new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), B = []; let pr = b; for (let j = 0; j < nb; j++) B.push(pr = K.bone(pr, cur.getPoint(j / nb).toArray()));
  const w = (p, t) => { const q = Math.min(t * nb, nb - 0.001), i = Math.floor(q); return [i ? B[i - 1] : b, B[i], sm(-0.05, 0.6, q - i)]; };
  ong(K, b, P, R, c, { n: 7, m: 12, face: [1, 0, 0], ...o, w }); return { b: B, u: o.u || 0, m: o.lac ?? 1, tip: P.at(-1) };
}
/** quạt n đuôi quanh trục y. T: đường mẫu [[lùi, cao]...] */
function quat(K, b, n, o, T, R, c, x = {}) { return Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = u * (x.xoe ?? 1.1), k = 1 - Math.abs(u) * (x.ngan ?? 0.12); return duoi(K, b, T.map(([d, y]) => [o[0] + sin(a) * (y * 0.95 + d * 0.3) * k + u * 0.03, o[1] + y * Math.max(0.1, cos(a)) * k, o[2] - d * k]), R, c, { nb: 2, n: 6, m: 10, fur: 0.12, ...x, u, seed: i }); }); }

// ---------- cánh: một xương mỗi bên, xoè sẵn ----------
/** o: { o gốc, l dài, n số lông, len: chếch lên, lui: ngả sau, w, c màu, kieu: 'vu' | 'bang' } */
function canh(K, b, o) {
  return HAI.map(q => {
    const O = g2(q, o.o), e = K.bone(b, O), l = o.l, up = o.len ?? 0.6, z = o.lui ?? -0.3, X = k => [O[0] + q * l * (0.62 * k), O[1] + l * up * sin(Math.min(1, k * 1.15) * 1.5), O[2] + l * z * k], n = o.n ?? 9;
    ong(K, e, [O, X(0.35), X(0.7), X(1)], [l * 0.05, l * 0.055, l * 0.04, l * 0.015], o.c(0), { n: 6, m: 8, k: o.k ?? VU, face: [0, 0, 1], gl: o.gl });
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), a = o.goc0 ?? 0.95, g = a - (1 - k) * 2.35, d = [q * cos(g), sin(g), z * 0.8], p = X(0.12 + 0.88 * k), f = l * (0.42 + 0.5 * k) * (o.dai ?? 1);
      if (o.kieu === 'bang') K.add(e, OCT, (t, _, nn, v) => mix(o.c(0), o.c(1), sm(0, f, Math.hypot(v[0] - p[0], v[1] - p[1]))), { k: KIM, gl: 0.28, p: cong(p, chuan(d), f * 0.42), s: [l * 0.065, f * 0.56, l * 0.025], r: huong([0, 1, 0], d) });
      else { K.add(e, () => feather(p, d, f, l * (o.w ?? 0.17), [0, 0.25, 1], 0.02 * l), t => o.c(t), { k: VU, gl: o.gl ?? 0 }); if (!o.don && i % 2 === 0) K.add(e, () => feather(them(p, [0, 0, l * 0.03]), d, f * 0.45, l * (o.w ?? 0.17) * 1.1, [0, 0.25, 1], 0.01), t => mix(o.c(0), 0xffffff, 0.15 + 0.2 * t), { k: VU, gl: o.gl ?? 0 }); }
    }
    return { b: e, s: q, a: o.a ?? 0.3, ph: o.ph ?? 0 };
  });
}

// ---------- thân đứng ----------
/** o: HY hông, TH thân, ho eo ng: nửa bề [ngang, sâu] của hông, eo, ngực, vai: nửa bề vai, cui: gù ra trước, vaiM: màu thân */
function dung2(K, M, o = {}) {
  const { HY = 0.62, TH = 0.46, ho = [0.15, 0.13], eo = [0.13, 0.11], ng = [0.18, 0.14], vai = 0.19, cui = 0.03, s = 1.05, kind = 'ho', cr = 0.075, x = 0.1, chan = 1, co = 0, ao: ac } = o;
  const root = K.bone(null, [0, HY, 0]), chest = K.bone(root, [0, HY + TH * 0.3, cui * 0.2]), NY = HY + TH, HP = [0, NY + (0.15 + co) * s, cui + 0.05 * s], head = K.bone(chest, [0, NY, cui]);
  ong(K, root, [[0, HY - 0.11, 0], [0, HY - 0.03, 0], [0, HY + TH * 0.32, cui * 0.25], [0, HY + TH * 0.7, cui * 0.6], [0, NY - 0.03, cui * 0.95], [0, NY + 0.08, cui + 0.02]], [0.03, ho, eo, ng, [vai * 0.72, ng[1] * 0.72], 0.06], ac || M.long, { n: 14, m: 14, k: ac ? VAI : LONG, w: (p, t) => [root, chest, sm(0.18, 0.45, t)] });
  const H = dau(K, head, HP, kind, M, { s, ...o.dau });
  const legs = chan ? HAI.map(q => chanSau(K, root, M, q * x, HY, cr, o)) : [];
  return { root, chest, head, H, HP, NY, HY, legs, dau: [{ b: head, H }], tai: H.tai, tay: [], duoi: [], canh: [], xoay: [], dung: 1, S: M.S, M };
}
/** chân sau kiểu thú đứng bằng mũi bàn: đùi to, gối trước, khoeo sau */
function chanSau(K, root, M, x, HY, r, o = {}) {
  const u = K.bone(root, [x, HY - 0.02, 0]), X = x * (o.dang ?? 1.25), lo = K.bone(u, [X, HY * 0.55, 0.08]), to = o.dui ?? 1.5, c = o.quan ? (t, a, n, p) => p[1] > HY * 0.36 ? C(o.quan) : M.da(n, p) : M.long;
  ong(K, u, [[x * 0.9, HY + 0.04, 0], [X * 0.97, HY * 0.78, 0.04], [X, HY * 0.53, 0.07], [X, HY * 0.27, -0.07], [X, 0.06, 0.0], [X, 0.03, 0.01]], [r * 1.1, [r * to, r * to * 1.15], r * 1.05, r * 0.72, r * 0.75, r * 0.4], c, { n: 9, m: 12, w: p => [u, lo, sm(HY * 0.6, HY * 0.46, p[1])] });
  chan(K, lo, [X, 0.045, 0.04], [r * 0.95, 0.046, r * 1.35], M.soft); for (const i of [-1, 0, 1]) ngon(K, lo, [X + i * r * 0.5, 0.034, 0.04 + r * 1.2], [r * 0.34, 0.032, r * 0.4], M.soft);
  return { u, lo, x, f: 0, HY };
}
/** tay hai khúc theo ba điểm vai, khuỷu, bàn tay. o: { ao: màu tay áo, loe, vuot, ban, vk: 1 cầm cán dài (cán giữ thẳng khi giơ tay), 2 cầm thương (chúi mũi khi đâm) } */
function tay(K, R, P, r, o = {}) {
  const u = K.bone(o.g || R.chest, P[0]), lo = K.bone(u, P[1]), s = Math.sign(P[0][0]) || 1, M = R.M, w = (p, t) => [u, lo, sm(0.42, 0.6, t)], v = chuan(them(P[2], P[1].map(q => -q)));
  ong(K, u, [cong(P[0], [-s, 0, 0], r * 0.6), P[0], pha(P[0], P[1], 0.55), P[1], pha(P[1], P[2], 0.5), P[2]], [r * 0.7, r * 1.25, r * 1.05, r * 0.85, r * (o.cang ?? 1), r * 0.7], o.ao && !o.loe ? (t => t < 0.72 ? C(o.ao) : M.col) : M.long, { n: 8, m: 12, w, k: o.ao && !o.loe ? VAI : LONG });
  if (o.loe) { ong(K, u, [cong(P[0], [-s, 0, 0], r * 0.7), P[0], pha(P[0], P[1], 0.6), P[1]], [r * 0.9, r * 1.5, r * 1.35, r * 1.35], o.ao, { n: 8, m: 7, k: VAI, w: (p, t) => [u, lo, sm(0.75, 1, t) * 0.6] }); ong(K, lo, [cong(P[1], v, -r * 0.6), pha(P[1], P[2], 0.4), them(pha(P[1], P[2], 0.92), [0, -o.loe * 0.3, 0])], [r * 1.3, [r * 1.5, r * 1.7], [r * 1.7, o.loe]], t => t > 0.84 ? C(o.vien ?? R.S.kl) : C(o.ao), { n: 9, m: 7, k: VAI }); }
  const h = r * (o.ban ?? 1.25), T = cong(P[2], v, h * 0.4); chan(K, lo, T, [h, h * 0.92, h], M.soft); for (let i = -1; i <= 1; i++) ngon(K, lo, them(cong(T, v, h * 0.75), Math.abs(v[0]) > 0.7 ? [0, 0, i * h * 0.52] : [i * h * 0.52, 0, 0]), [h * 0.36, h * 0.4, h * 0.36], M.soft);
  if (o.vuot) for (let i = -1; i <= 1; i++) { const p = them(cong(T, v, h * 0.7), Math.abs(v[0]) > 0.7 ? [0, 0, i * h * 0.6] : [i * h * 0.6, 0, 0]); gai(K, lo, p, v, o.vuot, h * 0.27, o.vc || doi(0xf4ead0, 0xffffff), { k: KIM, e: [0, -0.25, 0.1], gl: o.vg }); }
  const A = { u, lo, s, T, v, vk: o.vk ? K.bone(lo, T) : lo }; if (o.vk) A.giu = o.vk; R.tay.push(A); return A;
}
/** tà áo hình chuông từ eo xuống gấu; o: { r0, r1, y0, y1, c, vien, z } */
function vay(K, R, o) {
  const y0 = o.y0 ?? R.HY + 0.12, y1 = o.y1 ?? 0.06, r0 = o.r0 ?? 0.15, r1 = o.r1 ?? 0.34, v = K.bone(R.root, [0, y0 + (y1 - y0) * 0.45, 0]), c = C(o.c), vi = C(o.vien ?? R.S.kl), z = o.z ?? 0;
  K.add(R.root, () => loft([[0, y0, 0], [0, y0 + (y1 - y0) * 0.35, z * 0.2], [0, y0 + (y1 - y0) * 0.75, z * 0.6], [0, y1, z]], [[r0, r0 * 0.85], [r0 + (r1 - r0) * (o.phong ?? 0.35), (r0 + (r1 - r0) * 0.35) * 0.9], [r0 + (r1 - r0) * 0.75, (r0 + (r1 - r0) * 0.75) * 0.95], r1], { n: 20, m: 12, fur: o.nep ?? 0.03 }), (t, a, n, p) => { const x = Math.abs(p[0]); return t > 0.9 || (p[2] > 0 && x > 0.035 && x < 0.062) ? vi : p[2] > 0 && x < 0.035 ? mix(c, 0xffffff, 0.45) : mix(c, dark(c, 0.72), sm(0.2, 1, t)); }, { k: VAI, w: (p, t) => [R.root, v, sm(0.2, 0.95, t)] });
  K.add(R.root, () => loft([[0, y0 + 0.035, 0], [0, y0 - 0.035, 0]], [[r0 * 1.12, r0 * 0.98], [r0 * 1.16, r0 * 1.02]], { n: 14, m: 2 }), vi, { k: VAI }); R.vat = v; return v;
}
/** cổ áo chéo và thân áo ôm ngực */
const coAo = (K, R, c, w = 0.19) => { for (const q of HAI) ong(K, R.chest, [[q * w * 0.62, R.NY + 0.03, R.HP[2] - 0.06], [q * w * 0.4, R.NY - 0.05, R.HP[2] + 0.055], [-q * 0.02, R.NY - 0.22, R.HP[2] + 0.075]], [0.02, 0.026, 0.018], c, { n: 5, m: 6, k: VAI }); };
/** chân xếp bằng */
function xepBang(K, R, c, r = 0.085) { const Y = R.HY; for (const q of HAI) { ong(K, R.root, [[q * 0.08, Y, 0], [q * 0.3, Y - 0.04, 0.14], [q * 0.32, Y - 0.07, 0.24], [q * 0.08, Y - 0.08, 0.34], [-q * 0.1, Y - 0.08, 0.33]], [r * 1.1, r * 1.25, r * 1.05, r * 0.8, r * 0.6], c, { n: 8, m: 14, k: VAI, face: [0, 1, 0] }); bi(K, R.root, [-q * 0.14, Y - 0.07, 0.35], [0.085, 0.045, 0.055], R.M.soft); } }

// ---------- thân bốn chân ----------
/** o: Y tâm thân, L nửa dài, ch wa hi: ngực, eo, hông, gu: vai gù, uon: lưng cong lên, lw: chân to, cap: các cặp chân [z theo L, trước?], dau: [{ P, s, kind, ...}], bay: chân co khi lơ lửng */
function bon(K, M, o) {
  const { Y = 0.62, L = 0.46, ch = 0.2, wa = 0.16, hi = 0.18, gu = 0, uon = 0, lw = 1, cap = [[0.62, 1], [-0.62, 0]], cr = 0.62, n = 14 } = o, root = K.bone(null, [0, Y, 0]);
  const TP = [[0, Y + 0.04 + (o.mong ?? 0), -L - 0.06], [0, Y + 0.04 + (o.mong ?? 0), -L + 0.04], [0, Y + 0.02 + uon * 0.5 + (o.mong ?? 0), -L * 0.55], [0, Y + uon, 0], [0, Y + gu * 0.7, L * 0.5], [0, Y + gu * 0.6 + 0.03, L * 0.9], [0, Y + 0.03 + gu * 0.3, L + 0.12]];
  ong(K, root, TP, [0.02, hi * 0.72, [hi, hi * 1.05], wa, [ch, ch * 1.1 + gu * 0.3], [ch * 0.85, ch * 0.9], 0.003], o.c || M.long, { n, m: 20 });
  const D = (o.dau || [{}]).map(d => {
    const P = d.P || [0, Y + 0.3, L + 0.22], s = d.s ?? 1, g = [P[0] * 0.25, Y + 0.02 + gu * 0.4, L * 0.6], h = K.bone(root, [P[0] * 0.75, P[1] - (P[1] - g[1]) * 0.35, P[2] - (P[2] - g[2]) * 0.35]), nr = d.nr ?? 0.12;
    ong(K, root, [g, pha(g, P, 0.45).map((v, i) => i === 1 ? v + (d.vong ?? 0.02) : v), pha(g, P, 0.9), P], [ch * 0.75, nr * 1.15, nr * 0.95, nr * 0.4], M.long, { n: 11, m: 10, face: [1, 0, 0], w: (p, t) => [root, h, sm(0.3, 0.85, t)] });
    return { b: h, H: dau(K, h, P, d.kind || o.kind || 'ho', M, d), P };
  });
  const legs = []; for (const [zk, f, sp = 1] of cap) for (const q of HAI) {
    const x = q * ch * cr * sp * (f ? 1 : o.rs ?? 1), z = zk * L, top = Y + (f ? gu * 0.35 - 0.02 : 0.02 + (o.mong ?? 0)), kn = top * (f ? 0.5 : 0.56), u = K.bone(root, [x, top, z]), lo = K.bone(u, [x, kn, z + (f ? -0.02 : 0.05)]), r = v => v * lw * (f ? o.lt ?? 1 : 1), wx = x * (o.dang ?? 1.08);
    if (o.bay) { // chân co duỗi giữa không
      const A = f ? [[x * 0.85, top + 0.06, z], [wx, top - 0.12, z + 0.06], [wx, top - 0.2, z + 0.2], [wx, top - 0.33, z + 0.24], [wx, top - 0.4, z + 0.2]] : [[x * 0.85, top + 0.08, z], [wx, top - 0.1, z - 0.02], [wx, top - 0.2, z - 0.16], [wx, top - 0.22, z - 0.34], [wx, top - 0.32, z - 0.44]];
      lo.position.set(A[2][0] - x, A[2][1] - top, A[2][2] - z); lo.at = A[2]; ong(K, u, A, f ? [r(0.06), r(0.09), r(0.058), r(0.045), r(0.045)] : [r(0.06), r(0.11), r(0.068), r(0.042), r(0.042)], M.long, { n: 8, m: 12, face: [1, 0, 0], w: (p, t) => [u, lo, sm(0.42, 0.58, t)] }); const e = A[4]; bi(K, lo, [e[0], e[1] - 0.02, e[2] + 0.02], [r(0.06), r(0.045), r(0.075)], M.soft); legs.push({ u, lo, x, f, z }); continue;
    }
    ong(K, u, f ? [[x * 0.85, top + 0.1, z], [wx, top - 0.05, z + 0.01], [wx, kn, z - 0.02], [wx, top * 0.18, z], [wx, 0.055, z + 0.02], [wx, 0.03, z + 0.02]] : [[x * 0.8, top + 0.1, z + 0.02], [wx, top - 0.06, z + 0.02], [wx, kn, z + 0.07], [wx, top * 0.26, z - 0.055], [wx, 0.06, z - 0.02], [wx, 0.03, z - 0.01]], f ? [[r(0.05), r(0.07)], [r(0.095), r(0.125)], r(0.066), r(0.054), r(0.056), r(0.03)] : [[r(0.05), r(0.09)], [r(0.1), r(0.15)], [r(0.072), r(0.088)], r(0.046), r(0.05), r(0.03)], M.long, { n: 9, m: 12, face: [1, 0, 0], w: p => [u, lo, sm(kn + 0.05, kn - 0.05, p[1])] });
    const pz = z + (f ? 0.045 : 0.02); chan(K, lo, [wx, 0.045, pz], [r(0.07), 0.047, r(0.09)], M.soft); for (const i of [-1, 0, 1]) { ngon(K, lo, [wx + i * r(0.038), 0.036, pz + r(0.075 - Math.abs(i) * 0.012)], [r(0.026), 0.033, r(0.036)], M.soft); if (o.vuot) gai(K, lo, [wx + i * r(0.04), 0.035, pz + r(0.1)], [i * 0.15, -0.25, 1], o.vuot, r(0.013), 0xf0e6cc, { k: KIM, m: 2 }); }
    legs.push({ u, lo, x, f, z });
  }
  return { root, chest: root, head: D[0].b, dau: D, H: D[0].H, HP: D[0].P, legs, tai: D.flatMap(d => d.H.tai), tay: [], duoi: [], canh: [], xoay: [], Y, L, HY: Y, S: M.S, M, lung: z => Y + (z > 0 ? gu * 0.7 * Math.min(1, z / L * 2) : (o.mong ?? 0) * Math.min(1, -z / L * 1.6)) + uon * (1 - Math.min(1, Math.abs(z) / L)) + (z > 0 ? ch * 1.08 : hi * 1.02) - 0.01 };
}

// ---------- cử động chung ----------
/** o: { danh: 'chem' | 'dam' | 'hai' | 'can' | 'lao', bay: độ nhấp nhô khi lơ lửng, lac: đuôi vẫy, nhay: chạy nhảy cóc } */
function dong(R, o = {}) {
  const { root, chest, dau: D, legs, tay: A, duoi: Q, canh: W, tai, xoay, vat, dung } = R, y0 = root.position.y, x0 = root.position.x, h0 = D.map(d => d.b.position.clone()), LZ = Math.max(0, ...legs.map(l => -(l.z || 0))), bay = o.bay || 0, kd = o.danh || (dung ? 'chem' : 'can'); let nc = 0;
  const chinh = A.find(a => a.s === (o.tayChinh ?? 1)) || A[0];
  return (st, t, dt, sp) => {
    const a = Math.min(1, sp / 2.6), c = t * (4 + sp * (dung ? 1.3 : 1.6)), dg = st.mode === 'atk', p = dg ? cl(st.p) : 0, L = dg ? sm(0, 0.24, p) * (1 - sm(0.26, 0.42, p)) : 0, T = dg ? sm(0.26, 0.42, p) * (1 - sm(0.55, 1, p)) : 0, br = sin(t * 2), hop = o.nhay ? a : 0;
    nc += ((st.mode === 'cast' ? 1 : 0) - nc) * Math.min(1, (dt || 0.016) * 9);
    // thân
    root.position.set(x0, y0 + (bay ? sin(t * 1.7) * bay + a * 0.02 : Math.abs(sin(c)) * (dung ? 0.035 : 0.05) * a + hop * Math.abs(sin(c)) * 0.1) + br * 0.005 + nc * (bay ? 0.1 : 0), T * (kd === 'can' || kd === 'lao' ? 0.34 : 0.2) - L * 0.08);
    root.rotation.set((o.ngua || 0) + (bay && dung ? 0.16 : dung ? 0.12 : 0) * a + (dung ? T * 0.12 : -0.34 * L + 0.2 * T - nc * 0.12 + sin(c * 2) * 0.03 * a), 0, bay ? sin(t * 0.9) * 0.03 : 0);
    if (!dung && !bay) root.position.y += sin(Math.max(0, -root.rotation.x)) * LZ;
    if (dung) { const s = chinh?.s || 1, tw = kd === 'hai' ? 0 : s * (0.42 * L - 0.5 * T); chest.rotation.set(0.03 * br - 0.16 * L + 0.3 * T - nc * 0.14, tw + sin(c) * 0.09 * a, 0); }
    D.forEach((d, i) => { d.b.position.copy(h0[i]); d.b.rotation.set(-(o.ngua || 0) * 0.85 + sin(t * 0.9 + i) * 0.05 * (1 - a) - T * (dung ? 0.15 : 0.3) + L * 0.12 - nc * 0.12 + sin(c * 2) * 0.04 * a, sin(t * 0.6 + i * 1.7) * (D.length > 1 ? 0.14 : 0.24) * (1 - a) * (1 - L - T), sin(t * 0.37 + 1 + i) * 0.06 * (1 - a)); });
    // chân
    for (const l of legs) {
      if (bay) { l.u.rotation.x = sin(t * 1.7 + (l.x > 0 ? 0.8 : 0) + (l.f ? 0 : 1.5)) * 0.09 + a * (l.f ? -0.35 + sin(c * 0.6) * 0.4 : 0.35 - sin(c * 0.6) * 0.4) - (l.f ? L * 0.6 - T * 0.5 : 0); l.lo.rotation.x = (l.f ? 0.25 : -0.1) * (0.5 + 0.5 * sin(t * 1.3 + l.x * 9)); continue; }
      const f = c + (dung ? (l.x > 0 ? Math.PI : 0) : hop ? (l.f ? 0 : 2.2) : ((l.x > 0) === !!l.f ? 0 : Math.PI) + (l.g || 0));
      l.u.rotation.x = sin(f) * 0.6 * a + (dung ? (l.x * (chinh?.s || 1) > 0 ? 0.2 : -0.28) * T : l.f ? -0.95 * L - 0.25 * T : 0.34 * L - 0.12 * T); l.lo.rotation.x = Math.max(0, cos(f)) * (dung ? 0.8 : l.f ? 0.95 : -0.75) * a + (dung ? 0.12 * T : l.f ? 0.9 * L : 0);
    }
    // tay
    for (const b of A) {
      const m = b === chinh, s = b.s, yen = b.yen ?? 1; let x = -sin(c + (s > 0 ? Math.PI : 0)) * 0.34 * a * yen + sin(t * 1.8 + s) * 0.035, y = 0, z = s * 0.03 * br, e = -0.12 * a * yen;
      if (kd === 'hai' || (kd === 'chem' && m)) { x += -1.55 * L + 0.55 * T; e += -0.35 * L + 0.15 * T; } else if (kd === 'dam' && m) { x += 0.55 * L - 0.55 * T; e += -0.7 * L + 0.45 * T; } else if (kd === 'quat') { y = s * (-0.7 * L + 0.9 * T); x += -0.5 * L; } else if (dg) x += 0.35 * L - 0.25 * T;
      const nh = nc * (b.nang ?? 1); b.u.rotation.set(x * (1 - nh * 0.7) - nh * (0.75 + sin(t * 5 + s) * 0.06), y, z + s * nh * 0.35); const lx = e - nh * 0.3; b.lo.rotation.set(lx, 0, 0); if (b.giu) b.vk.rotation.x = -(b.u.rotation.x + lx) * (dg ? (b.giu > 1 ? 1 : 0.3 * (1 - T)) : 0.92) + (b.giu > 1 ? 1.35 * T - 0.2 * L : 0);
    }
    tai.forEach((e, i) => { const v = o.vay ? sin(t * (4.5 + a * 3)) * 0.42 * (i ? 1 : -1) : Math.pow(Math.max(0, sin(t * 1.3 + i * 2.1)), 24) * 0.3 * (i ? -1 : 1); e.rotation.set(o.vay ? 0 : -0.25 * a - T * 0.3, 0, v); });
    Q.forEach(({ b, u, m }, i) => b.forEach((q, k) => { const f = t * (o.lac ?? 2.4) - k * (b.length > 4 ? 0.65 : 0.9) + i * 0.8; q.rotation.set((sin(f * 0.7 + 1) * 0.07 - (k ? 0 : a * 0.12) + (k ? 0 : nc * 0.16) - (o.quatDuoi && !k ? T * 0.55 - L * 0.3 : 0)) * m, sin(f) * (b.length > 4 ? 0.13 : 0.17) * m, u ? sin(f * 0.8) * 0.05 * m : 0); }));
    const nhip = t * (bay ? 4.2 + a * 2.5 : 2.2 + a * 3); for (const w of W) { const f = sin(nhip + w.ph) * w.a; w.b.rotation.set(0, w.s * (0.12 * f + 0.35 * L - 0.45 * T), w.s * (f * (bay ? 1 : 0.45) - 0.25 * a * (bay ? 0 : 1) + nc * 0.2)); }
    for (const x of xoay) x.b.rotation[x.t || 'z'] = t * (x.v || 0.5); if (vat) vat.rotation.set(-0.3 * a + sin(t * 1.9) * 0.04 - T * 0.12, 0, sin(t * 1.4 + 1) * 0.045);
  };
}
/** đóng gói: chiều cao tính tới đỉnh sọ */
const xong = (K, R, o = {}) => K.end({ height: o.cao ?? R.HP[1] + R.H.H.h * 0.95, radius: o.rong ?? 0.45, flyer: o.flyer, anim: dong(R, o) });

// ======================================================================
// TỪNG LOÀI
// ======================================================================
const TRANG = 0xf6f3ec;

// ---------- Ngọc Thỏ: bay bằng tai · võ sĩ búa ngọc · ngồi vầng trăng ----------
const thoL = { body: 0xf4f1ea, acc: 0xffb3c6, glow: 0xffc4d6, mat: 0xd8485a };
function thoPhiNhi(L, K) { // thân tròn như cục bông, hai tai khổng lồ làm cánh
  const M = mau(L), Y = 1.05, root = K.bone(null, [0, Y, 0]), P = [0, Y + 0.24, 0.16], head = K.bone(root, [0, Y + 0.14, 0.08]), R = { root, chest: root, head, HP: P, HY: Y, NY: Y + 0.2, legs: [], dau: [], tai: [], tay: [], duoi: [], canh: [], xoay: [], S: M.S, M };
  ong(K, root, [[0, Y - 0.05, -0.32], [0, Y - 0.05, -0.24], [0, Y - 0.03, -0.05], [0, Y + 0.05, 0.12], [0, Y + 0.12, 0.2]], [0.03, 0.19, 0.25, 0.19, 0.06], M.long, { n: 16, m: 12, fur: 0.05 });
  const H = dau(K, head, P, 'tho', M, { s: 1.12, xb: 1, tw: 0, tl: 0 }); R.dau.push({ b: head, H }); R.H = H;
  for (const q of HAI) { // tai cánh: phiến lớn, viền lông
    const O = [q * 0.12, P[1] + 0.13, P[2] - 0.04], e = K.bone(head, O), c = (t, a) => mix(M.col, L.acc, sm(0.35, 0.95, t) * 0.75); R.canh.push({ b: e, s: q, a: 0.42, ph: 0 });
    const F = [O, them(O, [q * 0.22, 0.2, -0.04]), them(O, [q * 0.58, 0.3, -0.1]), them(O, [q * 0.98, 0.12, -0.16]), them(O, [q * 1.14, -0.1, -0.18])], cF = new THREE.CatmullRomCurve3(F.map(p => new V3(...p)));
    K.add(e, () => loft(F, [[0.05, 0.03], [0.13, 0.035], [0.22, 0.035], [0.17, 0.028], 0.004], { n: 10, m: 14, face: [0, 0.8, 0.6] }), c); K.add(e, () => loft(F.map(p => them(p, [0, -0.014, 0.03])), [[0.02, 0.01], [0.075, 0.016], [0.14, 0.016], [0.1, 0.014], 0.003], { n: 8, m: 12, face: [0, 0.8, 0.6] }), mix(0xf4a0b0, 0xffffff, 0.25), { k: DA });
    for (let i = 0; i < 6; i++) { const k = 0.35 + i * 0.12, p = them(cF.getPoint(k).toArray(), [0, -0.09, -0.07]); K.add(e, () => feather(p, [q * (0.35 + i * 0.09), -0.9 + i * 0.09, -0.15], 0.3 - i * 0.018, 0.12, [0, 0.2, 1], 0.03), doi(M.col, L.acc, 0.2, 1), { k: VU }); }
    for (const f of [0, 1]) { const x = q * (f ? 0.11 : 0.14), z = f ? 0.2 : -0.14, u = K.bone(root, [x, Y - 0.12, z]); ong(K, u, f ? [[x, Y - 0.06, z - 0.04], [x, Y - 0.17, z + 0.03], [x, Y - 0.21, z + 0.12]] : [[x, Y - 0.04, z], [x, Y - 0.2, z - 0.05], [x, Y - 0.3, z - 0.2]], f ? [0.05, 0.055, 0.04] : [0.09, 0.09, 0.045], M.long, { face: [1, 0, 0] }); bi(K, u, f ? [x, Y - 0.215, z + 0.13] : [x, Y - 0.32, z - 0.23], f ? [0.045, 0.04, 0.05] : [0.055, 0.05, 0.1], M.soft); R.legs.push({ u, lo: K.bone(u, [x, Y - 0.2, z]), x, f, z }); }
  }
  for (let i = 0; i < 9; i++) { const a = i * 2.4; gai(K, root, [sin(a) * 0.06, Y + 0.02 + cos(a) * 0.06, -0.3], [sin(a), cos(a) * 0.9 + 0.2, -0.8], 0.16, 0.055, 0xffffff, { m: 3 }); }
  for (const q of HAI) R.duoi.push(duoi(K, root, [[q * 0.05, Y + 0.06, 0.2], [q * 0.12, Y - 0.12, 0.1], [q * 0.2, Y - 0.3, -0.2], [q * 0.16, Y - 0.34, -0.55], [q * 0.24, Y - 0.5, -0.85]], [[0.02, 0.012], [0.045, 0.01], [0.05, 0.01], [0.05, 0.01], [0.03, 0.004]], doi(L.acc, 0xfff0f4), { k: VAI, face: [1, 0, 0], u: q, n: 6 }));
  bi(K, root, [0, Y + 0.02, 0.29], [0.045, 0.045, 0.03], M.S.kl, { k: KIM }); R.dau[0].H = H;
  return xong(K, R, { bay: 0.09, danh: 'lao', flyer: true, cao: 1.5, rong: 0.6 });
}
function thoBua(L, K) { // vai rộng, tay lớn, vác búa ngọc quá đầu
  const M = mau(L), S = M.S, giapC = 0x4a6a8a, R = dung2(K, M, { kind: 'tho', HY: 0.5, TH: 0.56, ho: [0.2, 0.17], eo: [0.2, 0.17], ng: [0.31, 0.23], vai: 0.34, cui: 0.12, s: 1, cr: 0.105, x: 0.16, dui: 1.45, quan: 0x3a4a6a, dau: { xb: 1, may: 1, tai: [[0.1, 0.2, -0.08], [0.2, 0.36, -0.24], [0.26, 0.4, -0.46]], tw: 1.05 } });
  const A = tay(K, R, [[0.36, 0.98, 0.08], [0.56, 0.8, 0.12], [0.5, 0.84, 0.42]], 0.1, { ban: 1.3, vk: 1 }), B = tay(K, R, [[-0.36, 0.98, 0.08], [-0.58, 0.72, 0.06], [-0.56, 0.5, 0.26]], 0.1, { ban: 1.45 }); B.nang = 0.6;
  const g = A.T, d = chuan([0.12, 1, -0.22]), E = cong(g, d, 0.78); gay(K, A.vk, cong(g, d, -0.42), E, 0.032, 0x6a3a2a); cham2(K, A.vk, cong(g, d, -0.44), 0.055, S.kl, { k: KIM });
  K.add(A.vk, () => new THREE.CylinderGeometry(0.2, 0.2, 0.52, 10, 3), (t, a, n) => Math.abs(n[2]) > 0.8 ? mix(S.E, 0xffffff, 0.45) : mix(0xf2f6ee, 0xbfe6d0, sm(-0.8, 0.8, n[1])), { k: KIM, p: E, r: [Math.PI / 2, 0, 0] }); for (const z of [-0.2, 0.2]) vongT(K, A.vk, them(E, [0, 0, z]), 0.2, 0.026, S.kl, { m: 16 });
  for (const q of HAI) { giapVai(K, R.chest, [q * 0.36, 1.0, 0.05], [q * 0.8, 0.7, 0], 0.17, S); gai(K, R.chest, [q * 0.42, 1.1, 0.04], [q * 0.8, 0.8, 0], 0.16, 0.035, 0xfff0d0, { k: KIM }); }
  K.add(R.chest, () => loft([[0, 0.62, 0.04], [0, 0.78, 0.06], [0, 0.95, 0.1]], [[0.23, 0.2], [0.3, 0.235], [0.32, 0.235]], { n: 16, m: 6 }), (t, a, n) => t < 0.1 || t > 0.9 || Math.abs(n[0]) < 0.12 && n[2] > 0 ? S.kl : C(giapC), { k: KIM }); bi(K, R.chest, [0, 0.84, 0.32], [0.075, 0.075, 0.03], S.E, { k: KIM, gl: 0.4 });
  for (let i = -2; i <= 2; i++) K.add(R.root, () => feather([i * 0.09, 0.56, 0.17 - Math.abs(i) * 0.03], [i * 0.14, -1, 0.12], 0.26, 0.13, [0, 0.1, 1], 0), t => t > 0.78 ? S.kl : C(giapC), { k: KIM });
  R.duoi.push(duoi(K, R.root, [[0, 0.52, -0.16], [0, 0.56, -0.26], [0, 0.6, -0.32]], [0.07, 0.1, 0.01], TRANG, { nb: 1, fur: 0.2 }));
  return xong(K, R, { danh: 'chem', rong: 0.6, nhay: 1 });
}
function thoTrang(L, K) { // áo lụa, ngồi trong lưỡi liềm trăng
  const M = mau(L), S = M.S, R = dung2(K, M, { kind: 'tho', HY: 0.72, TH: 0.4, ho: [0.13, 0.12], ng: [0.145, 0.12], vai: 0.15, s: 1.02, chan: 0, ao: (t, a, n) => mix(0xffe3ec, 0xffffff, sm(0, 0.8, n[1])), dau: { xb: 1, tai: [[0.1, 0.2, -0.05], [0.24, 0.3, -0.12], [0.42, 0.1, -0.16]], tw: 1.1 } });
  const P = [], W = []; for (let i = 0; i <= 14; i++) { const a = -2.62 + i / 14 * 4.5, k = sin(i / 14 * Math.PI); P.push([sin(a + 0.35) * (0.74 - k * 0.06), 0.98 - cos(a + 0.35) * 0.8, -0.1]); W.push([0.004 + 0.13 * k, 0.004 + 0.07 * k]); }
  K.add(R.root, () => loft(P, W, { n: 9, m: 40, face: [0, 0, 1] }), (t, a, n) => mix(0xffdf8a, 0xfffbe6, sm(-0.6, 0.7, n[1])), { k: TRON, gl: 0.42 });
  for (const q of HAI) { ong(K, R.root, [[q * 0.07, 0.72, 0], [q * 0.12, 0.7, 0.2], [q * 0.1, 0.5, 0.27], [q * 0.08, 0.36, 0.26]], [[0.09, 0.09], [0.11, 0.095], [0.1, 0.07], [0.15, 0.1]], t => t > 0.88 ? S.kl : mix(0xffd6e2, 0xffffff, 0.3), { k: VAI, face: [1, 0, 0] }); bi(K, R.root, [q * 0.08, 0.33, 0.3], [0.05, 0.045, 0.085], M.soft); }
  coAo(K, R, S.kl, 0.15); K.add(R.root, () => loft([[0, 0.83, 0], [0, 0.75, 0]], [[0.145, 0.13], [0.15, 0.135]], { n: 12, m: 2 }), 0xe87a9a, { k: VAI });
  tay(K, R, [[0.16, 1.05, 0.02], [0.27, 0.88, 0.08], [0.17, 0.84, 0.29]], 0.045, { ao: 0xffeef3, loe: 0.13 }); tay(K, R, [[-0.16, 1.05, 0.02], [-0.32, 1.0, 0.08], [-0.42, 1.18, 0.2]], 0.045, { ao: 0xffeef3, loe: 0.13 });
  const g = R.tay[0].T; bi(K, R.tay[0].lo, them(g, [0, 0.09, 0.02]), [0.075, 0.075, 0.075], 0xbff0da, { k: KIM, gl: 0.4 }); // ngọc thuốc
  for (const q of HAI) R.duoi.push(duoi(K, R.chest, [[q * 0.1, 1.08, -0.1], [q * 0.42, 1.42, -0.2], [q * 0.78, 1.2, -0.24], [q * 0.8, 0.76, -0.2], [q * 1.02, 0.36, -0.26]], [[0.02, 0.008], [0.05, 0.008], [0.055, 0.008], [0.055, 0.008], [0.03, 0.004]], doi(0xffc0d2, 0xffffff), { k: VAI, face: [0, 0, 1], u: q, gl: 0.1, m: 18 }));
  for (let i = 0; i < 5; i++) tinhThe(K, R.head, [(i - 2) * 0.055, R.HP[1] + 0.17 - Math.abs(i - 2) * 0.012, R.HP[2] + 0.06], [(i - 2) * 0.3, 1, 0.1], 0.12 - Math.abs(i - 2) * 0.025, 0.018, S, 0.4);
  may(K, R.root, [[-0.3, 0.12, 0, 0.18], [0, 0.08, 0.05, 0.22], [0.3, 0.12, -0.02, 0.17], [0.12, 0.15, -0.15, 0.16]], C(0xffe6ee));
  return xong(K, R, { danh: 'quat', bay: 0.05, rong: 0.7 });
}

// ---------- Tiểu Hồ: hành giả nón lá · hỏa hồ bờm lửa · hồ long vân lửa ----------
const hoL = { body: 0xe8893a, acc: 0xfff2e0, mat: 0xf0b030 };
function hoHanhGia(L, K) {
  const M = mau(L), R = dung2(K, M, { HY: 0.62, TH: 0.42, ng: [0.155, 0.125], s: 1.05, ao: (t, a, n) => t > 0.3 && t < 0.42 ? C(0x7a2e22) : mix(0x3f6a5e, 0x5d8f7c, sm(-0.3, 0.9, n[1])), quan: 0xe8dcc0, dau: { xb: 1 } }), S = M.S;
  for (const q of HAI) K.add(R.root, () => feather([q * 0.07, 0.72, 0.11], [q * 0.12, -1, 0.1], 0.36, 0.17, [0, 0.1, 1], -0.02), t => t > 0.85 ? C(0xe8c068) : C(0x3f6a5e), { k: VAI }); K.add(R.root, () => feather([0, 0.72, -0.1], [0, -1, -0.15], 0.4, 0.26, [0, 0.1, -1], 0), t => t > 0.85 ? C(0xe8c068) : C(0x3f6a5e), { k: VAI });
  coAo(K, R, 0xf2e6c8, 0.16); const y = R.HP[1] + 0.12;
  K.add(R.head, () => new THREE.ConeGeometry(0.42, 0.22, 20, 4, true), (t, a, n, p) => mix(0xc89a4a, 0xf0d28a, sm(-1, 1, sin(p[1] * 130)) * 0.6 + 0.2), { k: LONG, p: [0, y + 0.13, R.HP[2] - 0.02], r: [-0.12, 0, 0] }); cham2(K, R.head, [0, y + 0.24, R.HP[2] - 0.03], 0.03, 0xb8402a, { k: VAI });
  const A = tay(K, R, [[0.17, 0.98, 0.02], [0.32, 0.8, 0.06], [0.36, 0.82, 0.3]], 0.05, { vk: 1, ao: 0x3f6a5e, loe: 0.1, vien: 0xe8c068 }); tay(K, R, [[-0.17, 0.98, 0.02], [-0.28, 0.78, -0.02], [-0.24, 0.62, 0.14]], 0.05, { ao: 0x3f6a5e, loe: 0.1, vien: 0xe8c068 });
  const g = A.T; gay(K, A.vk, [g[0], 0.05, g[2] - 0.02], [g[0], 1.55, g[2] + 0.02], 0.022, 0x7a4a2a); vongT(K, A.vk, [g[0], 1.66, g[2] + 0.02], 0.11, 0.018, S.kl, { m: 18 }); for (const q of HAI) vongT(K, A.vk, [g[0] + q * 0.09, 1.56, g[2] + 0.02], 0.045, 0.01, S.kl, { m: 10 });
  bi(K, R.chest, [0, 0.86, -0.17], [0.15, 0.17, 0.09], 0x9a6a3a, { k: LONG }); gay(K, R.chest, [-0.2, 1.0, -0.18], [0.2, 1.0, -0.18], 0.05, 0xd8c8a0, VAI); // tay nải
  R.duoi.push(duoi(K, R.root, [[0, 0.62, -0.1], [0.06, 0.56, -0.3], [0.12, 0.7, -0.52], [0.1, 0.98, -0.6], [0.02, 1.2, -0.52]], [0.035, 0.1, 0.15, 0.12, 0.004], t => mix(M.col, M.acc, sm(0.6, 0.74, t)), { fur: 0.14, n: 9 }));
  R.duoi.push(duoi(K, R.chest, [[0.1, 1.04, -0.02], [0.2, 1.04, -0.2], [0.26, 0.96, -0.45], [0.36, 1.0, -0.7]], [[0.05, 0.02], [0.06, 0.012], [0.06, 0.01], [0.05, 0.005]], 0xc8402a, { nb: 2, k: VAI, face: [0, 1, 0] }));
  return xong(K, R, { danh: 'chem', rong: 0.45 });
}
function hoBomLua(L, K) { // thân thấp dữ, bờm và ba đuôi là lửa
  const M = mau(L), R = bon(K, M, { Y: 0.64, L: 0.52, ch: 0.25, wa: 0.17, hi: 0.2, gu: 0.12, lw: 1.35, vuot: 0.09, dang: 1.2, dau: [{ P: [0, 0.8, 0.86], s: 1.3, nr: 0.17, nanh: 0.11, xb: 1, tl: 1.05 }] }), P = R.HP;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = (i + r * 0.5) / 9 * 4.4 - 2.2, d = 0.17 + r * 0.03; lua(K, r ? R.root : R.head, [sin(a) * d, P[1] + 0.02 + cos(a) * d, P[2] - 0.14 - r * 0.13], [sin(a) * 0.9, cos(a) * 0.9 + 0.35, -0.6], 0.34 + 0.08 * r + 0.06 * sin(i * 2.3), 0.07, { e: [0, 0.2, -0.1], m: 5 }); }
  for (const [i, q] of [[0, -1], [1, 0], [2, 1]]) { R.duoi.push(duoi(K, R.root, [[q * 0.05, 0.72, -0.5], [q * 0.18, 0.72, -0.78], [q * 0.4, 1.0, -0.98], [q * 0.52, 1.36, -0.96], [q * 0.66, 1.72, -0.72]], [0.05, 0.1, 0.17, 0.14, 0.004], t => mix(M.col, luaMau(1 - t * 0.7), sm(0.3, 0.6, t)), { fur: 0.2, u: q, n: 8, seed: i, gl: 0.15 })); const b = R.duoi[i].b[2]; for (let j = 0; j < 4; j++) lua(K, b, [q * (0.42 + j * 0.04), 1.08 + j * 0.14, -0.98 + j * 0.03], [q * 0.4 + (j % 2 ? 0.7 : -0.7), 0.8, -0.3], 0.26, 0.06); }
  for (const l of R.legs) for (const q of HAI) lua(K, l.lo, [l.x * 1.2 + q * 0.05, 0.12, l.z - 0.04], [q * 0.3, 0.8, -0.7], 0.2, 0.04);
  for (let i = 0; i < 4; i++) lua(K, R.root, [0, R.lung(0.1 - i * 0.14), 0.1 - i * 0.14], [0, 0.9, -0.6], 0.26, 0.06);
  return xong(K, R, { danh: 'can', rong: 0.62, quatDuoi: 1 });
}
function hoLong(L, K) { // mình dài uốn như rồng, chân mây lửa
  const M = mau(L), S = M.S, root = K.bone(null, [0, 1.05, 0]), P = [0, 1.42, 0.62], head = K.bone(root, [0, 1.36, 0.44]), R = { root, chest: root, HP: P, HY: 1, legs: [], dau: [], tai: [], tay: [], duoi: [], canh: [], xoay: [], S, M };
  const H = dau(K, head, P, 'ho', M, { s: 1.2, xb: 1, tl: 1.1, may: 1 }); R.H = H; R.dau.push({ b: head, H }); R.tai = H.tai;
  ong(K, root, [[0, 1.12, 0.16], [0, 1.2, 0.34], [0, 1.38, 0.52]], [0.16, 0.16, 0.1], M.long, { w: (p, t) => [root, head, sm(0.3, 0.9, t)], n: 12, face: [1, 0, 0] });
  const B = duoi(K, root, [[0, 1.16, 0.26], [0.05, 1.0, 0.0], [0.34, 0.8, -0.2], [0.3, 0.62, -0.62], [-0.2, 0.7, -0.78], [-0.42, 1.0, -0.62], [-0.3, 1.36, -0.72], [0.08, 1.6, -0.96], [0.36, 1.86, -0.9]], [0.14, 0.18, 0.17, 0.155, 0.14, 0.12, 0.15, 0.14, 0.004], (t, a, n) => mix(M.da(n, [0, 0, 0]), M.acc, sm(0.78, 0.9, t)), { nb: 8, n: 12, m: 44, fur: 0.05, lac: 0.5 }); R.duoi.push(B);
  const cv = new THREE.CatmullRomCurve3([[0, 1.16, 0.26], [0.05, 1.0, 0.0], [0.34, 0.8, -0.2], [0.3, 0.62, -0.62], [-0.2, 0.7, -0.78], [-0.42, 1.0, -0.62], [-0.3, 1.36, -0.72], [0.08, 1.6, -0.96], [0.36, 1.86, -0.9]].map(p => new V3(...p)));
  for (let i = 0; i < 17; i++) { const k = 0.02 + i * 0.053, p = cv.getPoint(k).toArray(), b = B.b[Math.min(7, Math.floor(k * 8))]; lua(K, b, them(p, [0, 0.12, 0]), [sin(i * 2) * 0.35, 0.9, -0.45], 0.24 + 0.05 * sin(i * 1.7), 0.055, { m: 4 }); }
  for (const [k, i] of [[0.13, 1], [0.44, 3]]) for (const q of HAI) { const p = cv.getPoint(k).toArray(), u = K.bone(B.b[i], p), t = cv.getTangent(k).toArray(), n = chuan([t[2] * q, 0, -t[0] * q]), a = them(p, [n[0] * 0.16, -0.14, n[2] * 0.16]), e = them(a, [n[0] * 0.08 - t[0] * 0.14, -0.13, n[2] * 0.08 - t[2] * 0.14]); ong(K, u, [p, a, e], [0.08, 0.075, 0.04], M.long, { n: 7, m: 6 }); bi(K, u, e, [0.055, 0.045, 0.065], M.soft); for (const s of HAI) lua(K, u, e, [n[0] + s * 0.4, 0.5, n[2] - 0.4], 0.2, 0.04); }
  for (const q of HAI) { ong(K, head, [[q * 0.09, P[1] + 0.17, P[2] - 0.02], [q * 0.16, P[1] + 0.34, P[2] - 0.12], [q * 0.2, P[1] + 0.44, P[2] - 0.32], [q * 0.14, P[1] + 0.58, P[2] - 0.42]], [0.032, 0.028, 0.02, 0.002], doi(S.kl, 0xfff6d8), { k: KIM, gl: 0.15, n: 6 }); ong(K, head, [[q * 0.17, P[1] + 0.37, P[2] - 0.15], [q * 0.27, P[1] + 0.48, P[2] - 0.1]], [0.018, 0.002], 0xffe9a8, { k: KIM, m: 3 }); ong(K, head, [[q * 0.05, P[1] - 0.05, P[2] + 0.3], [q * 0.22, P[1] - 0.06, P[2] + 0.34], [q * 0.36, P[1] + 0.02, P[2] + 0.16], [q * 0.5, P[1] - 0.06, P[2] - 0.04]], [0.012, 0.011, 0.009, 0.002], M.acc, { k: TRON, n: 5, m: 12, face: [0, 1, 0] }); for (let i = 0; i < 5; i++) lua(K, head, [q * 0.15, P[1] + 0.06 - i * 0.06, P[2] - 0.08], [q * 0.8, 0.45 - i * 0.2, -0.8], 0.28, 0.055); }
  return xong(K, R, { danh: 'lao', bay: 0.1, flyer: true, rong: 0.75, lac: 1.8 });
}

// ---------- Hoàng Khuyển: hộ viện cầm khiên · ngao ba đầu · kim cang tọa sen ----------
const khL = { body: 0xd9a35a, acc: 0xfff0d6, mat: 0x6a4224 };
function khHoVe(L, K) {
  const M = mau(L), S = sac(L, 2), V = 0x8a3a2a, R = dung2(K, M, { kind: 'cho', HY: 0.54, TH: 0.46, ho: [0.18, 0.15], eo: [0.17, 0.145], ng: [0.21, 0.165], vai: 0.22, s: 1.08, cr: 0.085, quan: 0x4a3a34, ao: (t, a, n) => mix(V, 0xc05a3a, sm(0, 1, n[2])), dau: { xb: 1 } });
  K.add(R.chest, () => loft([[0, 0.66, 0], [0, 0.82, 0.02], [0, 0.96, 0.02]], [[0.185, 0.16], [0.225, 0.18], [0.215, 0.165]], { n: 14, m: 9 }), (t, a, n, p) => sin(p[1] * 95) > 0.55 ? S.kl : C(0x6a5140), { k: KIM });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; K.add(R.root, () => feather([sin(a) * 0.16, 0.62, cos(a) * 0.14], [sin(a) * 0.35, -1, cos(a) * 0.35], 0.24, 0.17, [sin(a), 0.2, cos(a)], 0), t => t > 0.8 ? S.kl : C(V), { k: VAI }); }
  const A = tay(K, R, [[0.23, 0.95, 0.02], [0.38, 0.78, 0], [0.4, 0.78, 0.24]], 0.062, { vk: 2, ao: V }), B = tay(K, R, [[-0.23, 0.95, 0.02], [-0.34, 0.78, 0.12], [-0.2, 0.72, 0.32]], 0.062, { ao: V }); B.yen = 0.2; B.nang = 0.3;
  const g = A.T; gay(K, A.vk, [g[0], 0.04, g[2]], [g[0], 1.42, g[2]], 0.022, 0x5a3422); luoi(K, A.vk, [[g[0], 1.4, g[2]], [g[0], 1.5, g[2]], [g[0], 1.74, g[2]]], [0.03, 0.065, 0.002], [0, 0, 1], S.sang, { day: 0.02 }); for (let i = 0; i < 6; i++) gai(K, A.vk, [g[0], 1.4, g[2]], [sin(i) * 0.7, -1, cos(i) * 0.7], 0.17, 0.025, 0xd83a2a, { m: 3 });
  const k = them(B.T, [-0.06, -0.02, 0.1]); K.add(B.lo, BALL, (t, a, n, p) => { const d = Math.hypot(p[0] - k[0], p[1] - k[1]); return d > 0.26 ? S.kl : d < 0.09 ? C(0xe8b23c) : sin(Math.atan2(p[1] - k[1], p[0] - k[0]) * 8) > 0 ? C(0x9a3226) : C(0x7a5a3a); }, { k: KIM, p: k, s: [0.3, 0.3, 0.07], r: [0, -0.2, 0] }); cham2(K, B.lo, them(k, [-0.012, 0, 0.065]), [0.06, 0.06, 0.05], 0xe8b23c, { k: KIM });
  K.add(R.head, () => new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, 1.25), t => t < 0.45 ? S.kl : C(0x6a5140), { k: KIM, p: [0, R.HP[1] + 0.09, R.HP[2] - 0.02], s: [0.2, 0.18, 0.19] }); gai(K, R.head, [0, R.HP[1] + 0.26, R.HP[2] - 0.02], [0, 1, -0.4], 0.24, 0.05, 0xd83a2a, { e: [0, -0.1, -0.5] });
  R.duoi.push(duoi(K, R.root, [[0, 0.58, -0.13], [0, 0.66, -0.26], [0, 0.84, -0.27], [0, 0.92, -0.16], [0, 0.85, -0.09]], [0.045, 0.075, 0.09, 0.07, 0.004], t => mix(M.col, M.acc, sm(0.5, 0.8, t)), { fur: 0.14, nb: 2 }));
  return xong(K, R, { danh: 'dam', rong: 0.5, lac: 7 });
}
function khTamThu(L, K) {
  const M = mau({ ...L, body: 0xb8803e }), S = M.S, R = bon(K, M, { Y: 0.7, L: 0.5, ch: 0.32, wa: 0.24, hi: 0.23, gu: 0.08, lw: 1.55, vuot: 0.07, n: 12, kind: 'cho', dau: [{ P: [0, 1.56, 0.56], s: 1.16, nr: 0.16, nanh: 0.09, vong: 0.04, nhe: 1 }, { P: [-0.6, 1.1, 0.68], s: 1, nr: 0.15, nanh: 0.08, vong: 0.03, nhe: 1, tron: 1 }, { P: [0.6, 1.1, 0.68], s: 1, nr: 0.15, nanh: 0.08, vong: 0.03, nhe: 1, tron: 1 }] });
  for (const [x, y, z, r] of [[0, 1.16, 0.47, 0.18], [-0.36, 0.93, 0.52, 0.165], [0.36, 0.93, 0.52, 0.165]]) { vongT(K, R.root, [x, y, z], r, 0.035, 0x4a2a22, { r: [0.9, x * 1.6, 0], m: 14, n: 4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; gai(K, R.root, [x + sin(a) * r, y + cos(a) * r * 0.65, z + cos(a) * -r * 0.7], [sin(a), cos(a) * 0.7, -cos(a) * 0.6], 0.1, 0.026, S.kl, { k: KIM, m: 2 }); } }
  for (const q of HAI) { giapVai(K, R.root, [q * 0.27, 0.84, 0.18], [q, 0.7, -0.2], 0.2, S); giapVai(K, R.root, [q * 0.18, 0.78, -0.32], [q, 0.6, -0.1], 0.18, S); }
  for (let i = 0; i < 5; i++) gai(K, R.root, [0, R.lung(0.22 - i * 0.16) - 0.02, 0.22 - i * 0.16], [0, 1, -0.7], 0.32, 0.055, 0xf0e2c0, { k: KIM, m: 2 });
  R.duoi.push(duoi(K, R.root, [[0, 0.78, -0.52], [0, 0.72, -0.8], [0, 0.96, -1.08], [0, 1.36, -1.14], [0, 1.58, -0.98]], [0.06, 0.055, 0.045, 0.04, 0.03], M.col, { m: 10 })); // chót đuôi là chùy gai
  const cd = R.duoi[0].b[2], c = [0, 1.62, -0.95]; chan(K, cd, c, [0.13, 0.13, 0.13], 0x4a3a3a); for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0.2, 1], [0, 0.2, -1], [0.7, 0.7, 0.4], [-0.7, 0.7, 0.4]]) tinhThe(K, cd, cong(c, chuan(d), 0.1), d, 0.17, 0.04, { E: S.kl, sang: C(0xfff0c0) }, 0);
  return xong(K, R, { danh: 'can', rong: 0.7, lac: 5 });
}
function khToaSen(L, K) {
  const M = mau(L), S = M.S, AO = 0xc8402a, R = dung2(K, M, { kind: 'cho', HY: 0.6, TH: 0.5, ho: [0.18, 0.15], eo: [0.17, 0.15], ng: [0.235, 0.17], vai: 0.25, s: 1.06, chan: 0, dau: { xb: 1 } });
  xepBang(K, R, (t, a, n) => mix(dark(AO, 0.8), AO, sm(-0.4, 0.8, n[1])), 0.095); K.add(R.root, () => loft([[0, 0.7, 0], [0, 0.6, 0], [0, 0.5, 0.05]], [[0.185, 0.165], [0.22, 0.19], [0.27, 0.22]], { n: 14, m: 5 }), AO, { k: VAI });
  for (let v = 0; v < 2; v++) for (let i = 0; i < 12; i++) { const a = (i + v * 0.5) / 12 * TAU; K.add(R.root, () => feather([sin(a) * 0.2, 0.32 + v * 0.03, cos(a) * 0.2 + 0.08], [sin(a), v ? 0.75 : 0.25, cos(a)], 0.33, 0.2, [0, 1, 0], -0.07), doi(0xf07a9a, 0xfff0f2, 0, 1), { k: VU, gl: 0.12 }); } bi(K, R.root, [0, 0.34, 0.08], [0.3, 0.1, 0.3], 0xe8c050, { k: KIM });
  ong(K, R.chest, [[0.2, 1.06, 0.04], [0.06, 0.96, 0.18], [-0.12, 0.78, 0.17], [-0.2, 0.68, 0.02]], [[0.05, 0.02], [0.07, 0.02], [0.07, 0.02], [0.04, 0.02]], AO, { k: VAI, face: [0.6, 0.8, 0], n: 6 }); for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 3.6; cham2(K, R.chest, [sin(a) * 0.17, 1.02 - cos(a) * 0.17 + 0.02, 0.1 + cos(a) * 0.1], 0.03, i === 6 ? S.kl : 0x7a3a22, { k: KIM }); }
  const [A, B] = [tay(K, R, [[0.26, 1.03, 0.02], [0.46, 0.94, 0.08], [0.46, 1.2, 0.2]], 0.068, {}), tay(K, R, [[-0.26, 1.03, 0.02], [-0.38, 0.8, 0.08], [-0.16, 0.74, 0.3]], 0.068, {})]; B.nang = 0.5;
  tay(K, R, [[0.24, 0.95, -0.06], [0.54, 0.78, -0.08], [0.72, 0.62, 0.12]], 0.058, {}); tay(K, R, [[-0.24, 0.95, -0.06], [-0.52, 0.96, -0.1], [-0.66, 1.24, 0]], 0.058, {}); R.tay[2].yen = R.tay[3].yen = 0.4;
  const g = A.T, vj = (b, p) => { gay(K, b, them(p, [0, -0.17, 0]), them(p, [0, 0.17, 0]), 0.022, S.kl); for (const s of HAI) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; ong(K, b, [them(p, [0, s * 0.08, 0]), them(p, [sin(a) * 0.07, s * 0.16, cos(a) * 0.07]), them(p, [0, s * 0.27, 0])], [0.014, 0.018, 0.002], S.kl, { k: KIM, n: 5, m: 6, face: [cos(a), 0, -sin(a)] }); } }; vj(A.lo, g);
  bi(K, R.tay[3].lo, them(R.tay[3].T, [0, 0.12, 0]), [0.085, 0.085, 0.085], 0xffd86a, { k: KIM, gl: 0.45 }); for (let i = 0; i < 3; i++) lua(K, R.tay[3].lo, them(R.tay[3].T, [(i - 1) * 0.05, 0.16, 0]), [(i - 1) * 0.4, 1, 0], 0.18, 0.035);
  const hq = K.bone(R.chest, [0, 1.2, -0.2]); R.xoay.push({ b: hq, v: 0.35 }); vongT(K, hq, [0, 1.2, -0.2], 0.44, 0.024, S.kl); vongT(K, hq, [0, 1.2, -0.2], 0.33, 0.012, 0xffe9a0, { k: TRON, gl: 0.6 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; gai(K, hq, [sin(a) * 0.45, 1.2 + cos(a) * 0.45, -0.2], [sin(a), cos(a), 0], i % 2 ? 0.1 : 0.17, 0.03, 0xffdf80, { k: KIM, gl: 0.35, m: 2 }); }
  R.duoi.push(duoi(K, R.root, [[0, 0.62, -0.14], [0.05, 0.66, -0.34], [0.12, 0.9, -0.42], [0.16, 1.06, -0.3]], [0.05, 0.09, 0.09, 0.004], doi(M.col, M.acc, 0.5, 0.8), { fur: 0.14, nb: 2 }));
  return xong(K, R, { danh: 'chem', bay: 0.05, rong: 0.65 });
}

// ---------- Linh Miêu: dạ hành song đao · liêm vĩ cong lưng · miêu tiên ngồi nguyệt châu ----------
const mieuL = { body: 0x8a8f99, acc: 0xf2f2f2, van: 0x3a3e4a, mat: 0x7ae07a };
function mieuDaHanh(L, K) { // khom thấp, hai đao ngược, khăn dài
  const M = mau(L), S = sac(L, 2), D = 0x262a3a, R = dung2(K, M, { kind: 'meo', HY: 0.44, TH: 0.4, ho: [0.13, 0.12], eo: [0.115, 0.105], ng: [0.15, 0.125], vai: 0.16, cui: 0.26, s: 1.06, cr: 0.06, x: 0.12, dang: 1.9, dui: 1.6, quan: D, ao: (t, a, n) => t > 0.3 && t < 0.4 ? C(0xb83248) : mix(D, 0x4a5068, sm(0, 1, n[1])), dau: { xb: 1 } });
  const P = R.HP; K.add(R.head, () => loft([[0, P[1] - 0.17, P[2] - 0.03], [0, P[1] - 0.1, P[2] + 0.01], [0, P[1] - 0.035, P[2] + 0.02]], [[0.13, 0.13], [0.215, 0.235], [0.222, 0.222]], { n: 16, m: 4 }), 0xb83248, { k: VAI });
  for (const q of HAI) { const A = tay(K, R, [[q * 0.17, 0.82, 0.22], [q * 0.42, 0.74, 0.16], [q * 0.5, 0.6, 0.4]], 0.046, { ao: D }), g = A.T; gay(K, A.lo, them(g, [0, 0.0, -0.08]), them(g, [0, 0.0, 0.08]), 0.02, 0x6a2a34); luoi(K, A.lo, [them(g, [0, 0, -0.07]), them(g, [q * 0.06, 0.02, -0.26]), them(g, [q * 0.16, 0.1, -0.5])], [0.03, 0.045, 0.002], [0, 1, 0], S.sang); vongT(K, A.lo, them(g, [0, 0, 0.11]), 0.035, 0.01, S.kl, { m: 10 });
    R.duoi.push(duoi(K, R.head, [[q * 0.04, P[1] - 0.1, P[2] - 0.2], [q * 0.12, P[1] - 0.04, P[2] - 0.45], [q * 0.22, P[1] + 0.06, P[2] - 0.75], [q * 0.26, P[1] - 0.04, P[2] - 1.05]], [[0.03, 0.012], [0.055, 0.01], [0.06, 0.01], [0.045, 0.004]], doi(0xb83248, 0xe8627a), { k: VAI, face: [0, 1, 0], u: q })); }
  R.duoi.push(duoi(K, R.root, [[0, 0.48, -0.1], [0.05, 0.36, -0.36], [0.12, 0.42, -0.62], [0.1, 0.7, -0.72], [0.02, 0.84, -0.6]], [0.035, 0.036, 0.038, 0.036, 0.012], (t, a, n) => mix(M.col, M.soc, sm(0.2, 0.6, sin(t * 34)))));
  for (const q of HAI) giapVai(K, R.chest, [q * 0.17, 0.85, 0.2], [q, 0.7, 0], 0.075, S);
  return xong(K, R, { danh: 'hai', rong: 0.5, cao: 0.98 });
}
function mieuLiem(L, K) { // lưng cong vồng, chân cao, hai đuôi lưỡi liềm
  const M = mau(L), S = sac(L, 2), R = bon(K, M, { Y: 0.92, L: 0.42, ch: 0.19, wa: 0.135, hi: 0.18, uon: 0.24, lw: 0.95, vuot: 0.11, dang: 1.25, kind: 'meo', dau: [{ P: [0, 0.98, 0.7], s: 1.15, nr: 0.12, nanh: 0.08, xb: 1, tl: 1.75, tw: 1.05, may: 1 }] });
  for (const q of HAI) { const T = [[q * 0.05, 1.0, -0.42], [q * 0.18, 1.1, -0.68], [q * 0.4, 1.5, -0.8], [q * 0.5, 1.86, -0.5], [q * 0.46, 1.95, -0.2]], d = duoi(K, R.root, T, [0.045, 0.05, 0.045, 0.04, 0.03], (t, a, n) => mix(M.col, M.soc, sm(0.2, 0.6, sin(t * 40))), { u: q, nb: 3 }); R.duoi.push(d); const e = T[4]; luoi(K, d.b[2], [them(e, [0, 0, -0.06]), them(e, [0, 0.12, 0.18]), them(e, [q * 0.02, 0.06, 0.48]), them(e, [q * 0.02, -0.2, 0.7])], [0.05, 0.11, 0.085, 0.002], [0, 1, 0.3], doi(S.kl, S.sang), { m: 12, day: 0.016 }); cham2(K, d.b[2], e, 0.05, S.kl, { k: KIM });
    for (let i = 0; i < 2; i++) gai(K, R.head, cong(R.HP, [q * 0.25, 0.36, 0], 1 + i * 0.02), [q * 0.5, 1, -0.2 - i * 0.3], 0.12, 0.02, M.soc, { m: 3 });
    luoi(K, R.root, [[q * 0.16, 0.95, 0.24], [q * 0.3, 1.1, 0.14], [q * 0.4, 1.36, -0.1]], [0.07, 0.075, 0.002], [0, 0, 1], doi(S.men, S.sang), { day: 0.02 }); }
  for (let i = 0; i < 9; i++) { const z = 0.36 - i * 0.09; gai(K, R.root, [0, R.lung(z) - 0.03, z], [0, 1, -0.5], 0.17 + 0.05 * sin(i / 8 * 3.1), 0.035, M.soc, { m: 3 }); }
  vongT(K, R.root, [0, 0.96, 0.46], 0.15, 0.022, 0xb83248, { r: [0.5, 0, 0], k: VAI, m: 16 }); cham2(K, R.root, [0, 0.83, 0.58], 0.05, S.kl, { k: KIM });
  return xong(K, R, { danh: 'can', rong: 0.6, cao: 1.18 });
}
function mieuTien(L, K) { // mèo ngồi cổ cao trên hạt châu, hai đuôi cuộn, vòng nguyệt
  const M = mau({ ...L, body: 0x9aa0b4, glow: 0xa8c0ff, van: 0x4a5070 }), S = M.S, Y = 0.95, root = K.bone(null, [0, Y, 0]), P = [0, 1.68, 0.14], head = K.bone(root, [0, 1.5, 0.08]), R = { root, chest: root, HP: P, HY: Y, legs: [], dau: [], tai: [], tay: [], duoi: [], canh: [], xoay: [], S, M };
  ong(K, root, [[0, 0.62, -0.16], [0, 0.72, -0.13], [0, 0.95, -0.06], [0, 1.2, 0.03], [0, 1.4, 0.06], [0, 1.6, 0.1]], [0.08, [0.21, 0.2], [0.18, 0.17], [0.145, 0.14], 0.1, 0.075], M.long, { n: 14, m: 18, w: (p, t) => [root, head, sm(0.7, 0.95, t)] });
  const H = dau(K, head, P, 'meo', M, { s: 1.06, xb: 1, tl: 1.35, mat: 0xffd860 }); R.H = H; R.dau.push({ b: head, H }); R.tai = H.tai;
  for (const q of HAI) { const u = K.bone(root, [q * 0.09, 1.16, 0.08]), lo = K.bone(u, [q * 0.08, 0.86, 0.14]); ong(K, u, [[q * 0.08, 1.2, 0.05], [q * 0.095, 1.05, 0.11], [q * 0.08, 0.85, 0.14], [q * 0.07, 0.66, 0.15]], [0.06, 0.07, 0.048, 0.045], M.long, { w: (p, t) => [u, lo, sm(0.5, 0.75, t)] }); bi(K, lo, [q * 0.07, 0.64, 0.18], [0.055, 0.045, 0.075], M.soft); R.tay.push({ u, lo, s: q, yen: 0.1, nang: 0.5 }); bi(K, root, [q * 0.17, 0.74, -0.03], [0.1, 0.17, 0.19], M.long); bi(K, root, [q * 0.17, 0.62, 0.13], [0.06, 0.045, 0.1], M.soft);
    R.duoi.push(duoi(K, root, [[q * 0.06, 0.68, -0.28], [q * 0.34, 0.6, -0.42], [q * 0.66, 0.86, -0.36], [q * 0.62, 1.24, -0.3], [q * 0.4, 1.24, -0.3], [q * 0.44, 1.06, -0.3]], [0.045, 0.05, 0.05, 0.045, 0.038, 0.01], (t, a, n) => mix(M.col, S.E, sm(0.45, 0.95, t)), { u: q, nb: 4, m: 22, gl: 0.12, face: [0, 0, 1] }));
    ong(K, root, [[q * 0.02, 1.36, 0.17], [q * 0.13, 1.42, 0.12], [q * 0.12, 1.46, -0.03]], [[0.05, 0.02], [0.035, 0.018], [0.03, 0.015]], S.kl, { k: KIM, n: 6, m: 6, face: [0, 1, 0] }); vongT(K, head, [q * 0.32, P[1] + 0.2, P[2] - 0.02], 0.045, 0.009, S.kl, { m: 12 }); }
  bi(K, root, [0, 1.28, 0.19], [0.05, 0.06, 0.03], S.E, { k: KIM, gl: 0.5 }); for (let i = -1; i <= 1; i++) tinhThe(K, head, [i * 0.07, P[1] + 0.17, P[2] + 0.07], [i * 0.4, 1, 0], 0.16 - Math.abs(i) * 0.05, 0.022, S, 0.4);
  K.add(root, () => new THREE.SphereGeometry(0.32, 20, 14), (t, a, n) => mix(0x4a62b8, 0xe8f0ff, sm(-0.7, 0.9, n[1] + sin(n[0] * 6 + n[1] * 4) * 0.18)), { k: KIM, gl: 0.25, p: [0, 0.3, 0] }); const v = K.bone(root, [0, 0.32, 0]); R.xoay.push({ b: v, t: 'y', v: 0.6 }); vongT(K, v, [0, 0.32, 0], 0.52, 0.018, S.kl, { r: [1.25, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; cham2(K, v, [sin(a) * 0.52, 0.32 + cos(a) * 0.52 * cos(1.25), cos(a) * 0.52 * sin(1.25)], 0.045, 0xfff2b8, { k: TRON, gl: 0.6 }); }
  return xong(K, R, { danh: 'hai', bay: 0.05, rong: 0.6 });
}

// ---------- Tuyết Điêm: mình dài lượn sóng · tướng găng băng · phi điêu màng cánh ----------
const dieuL = { body: 0xffffff, acc: 0x9fc8e8, glow: 0xa8dcff, mat: 0x3a7ac8 };
function dieuTruong(L, K) { // thân rất dài, bốn chân ngắn cách xa, lưng gợn
  const M = mau(L), R = bon(K, M, { Y: 0.34, L: 0.78, ch: 0.155, wa: 0.13, hi: 0.15, uon: 0.24, lw: 0.92, cap: [[0.72, 1], [-0.74, 0]], cr: 0.8, kind: 'dieu', dau: [{ P: [0, 0.74, 1.0], s: 1.35, nr: 0.12, vong: 0.0, xb: 1 }] }), S = M.S;
  R.duoi.push(duoi(K, R.root, [[0, 0.38, -0.8], [0, 0.42, -1.0], [0.05, 0.62, -1.22], [0.03, 0.98, -1.26], [-0.02, 1.2, -1.05]], [0.06, 0.12, 0.17, 0.15, 0.004], t => mix(M.col, 0x4a78a8, sm(0.68, 0.82, t)), { fur: 0.16, n: 10 }));
  for (let i = 0; i < 11; i++) { const z = 0.6 - i * 0.12; tinhThe(K, R.root, [0, R.lung(z) - 0.02, z], [sin(i * 2) * 0.25, 1, -0.45], 0.13 + 0.05 * sin(i * 1.3), 0.028, S); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; gai(K, R.head, [sin(a) * 0.12, 0.66 + cos(a) * 0.12, 0.86], [sin(a) * 0.8, cos(a) * 0.7 - 0.2, -0.35], 0.18, 0.06, t => mix(0xffffff, M.acc, t * 0.7), { m: 3 }); }
  return xong(K, R, { danh: 'can', rong: 0.62, cao: 0.95, nhay: 1 });
}
function dieuTuong(L, K) { // chân ngắn thân đẫy, hai găng băng khổng lồ, lưng gai băng
  const M = mau(L), S = M.S, R = dung2(K, M, { kind: 'dieu', HY: 0.36, TH: 0.66, ho: [0.24, 0.2], eo: [0.25, 0.21], ng: [0.25, 0.2], vai: 0.24, cui: 0.12, s: 1.35, cr: 0.09, x: 0.15, dui: 1.3, dau: { xb: 1, nanh: 0.05, may: 1 } });
  for (const q of HAI) { const A = tay(K, R, [[q * 0.27, 0.9, 0.08], [q * 0.52, 0.72, 0.12], [q * 0.54, 0.5, 0.38]], 0.085, {}), g = A.T; K.add(A.lo, () => new THREE.IcosahedronGeometry(1, 0), (t, a, n) => mix(0x5aa0d8, 0xeafaff, sm(-0.7, 0.9, n[1])), { k: KIM, gl: 0.15, p: g, s: [0.19, 0.19, 0.23], r: [0.3, q * 0.4, 0] }); for (let i = -1; i <= 1; i++) tinhThe(K, A.lo, them(g, [i * 0.1, -0.05, 0.14]), [i * 0.25, -0.35, 1], 0.36, 0.045, S); for (let i = 0; i < 3; i++) tinhThe(K, A.lo, them(g, [q * 0.1, 0.1 + i * 0.05, -0.02 - i * 0.12]), [q * 0.9, 0.7, -0.5], 0.24 - i * 0.03, 0.045, S);
    for (let i = 0; i < 2; i++) tinhThe(K, R.chest, [q * (0.24 + i * 0.06), 1.0 - i * 0.05, 0.04], [q * (0.5 + i * 0.4), 1, -0.3], 0.32 - i * 0.08, 0.06, S); }
  for (let i = 0; i < 9; i++) { const x = [0, -0.12, 0.12][i % 3], y = 0.98 - Math.floor(i / 3) * 0.2; tinhThe(K, y > 0.65 ? R.chest : R.root, [x, y, -0.12], [x * 3, 0.55, -1], 0.36 - Math.abs(x) * 0.8, 0.055, S); }
  K.add(R.chest, () => loft([[0, 0.55, 0.05], [0, 0.72, 0.07], [0, 0.9, 0.1]], [[0.262, 0.215], [0.268, 0.22], [0.25, 0.205]], { n: 12, m: 4 }), (t, a, n) => n[2] < 0.1 ? M.col : t > 0.86 || t < 0.12 ? S.kl : C(0x7ab8e0), { k: KIM });
  R.duoi.push(duoi(K, R.root, [[0, 0.4, -0.18], [0, 0.24, -0.42], [0.04, 0.2, -0.68], [0.02, 0.42, -0.86]], [0.08, 0.13, 0.13, 0.004], doi(M.col, 0x4a78a8, 0.6, 0.85), { fur: 0.16 }));
  return xong(K, R, { danh: 'hai', rong: 0.66 });
}
function dieuPhi(L, K) { // dang bốn chân, màng băng căng thành cánh diều
  const M = mau(L), S = M.S, Y = 1.1, root = K.bone(null, [0, Y, 0]), P = [0, Y + 0.16, 0.56], head = K.bone(root, [0, Y + 0.08, 0.4]), R = { root, chest: root, HP: P, HY: Y, legs: [], dau: [], tai: [], tay: [], duoi: [], canh: [], xoay: [], S, M };
  ong(K, root, [[0, Y, -0.52], [0, Y, -0.44], [0, Y, -0.2], [0, Y + 0.01, 0.12], [0, Y + 0.05, 0.34], [0, Y + 0.14, 0.52]], [0.02, 0.12, [0.17, 0.12], [0.18, 0.13], [0.14, 0.12], 0.08], M.long, { n: 14, m: 16, w: (p, t) => [root, head, sm(0.75, 1, t)] });
  const H = dau(K, head, P, 'dieu', M, { s: 1.3, xb: 1 }); R.H = H; R.dau.push({ b: head, H }); R.tai = H.tai;
  for (const q of HAI) { const w = K.bone(root, [q * 0.12, Y + 0.02, 0]); R.canh.push({ b: w, s: q, a: 0.3, ph: 0 }); const F = [q * 0.86, Y + 0.22, 0.5], B = [q * 0.66, Y + 0.08, -0.66];
    K.add(w, () => { const pos = [], uv = [], id = [], n = 8, m = 7; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const z = i / n, k = j / m, e = pha(F, B, z), l = 1 - 0.3 * sin(z * Math.PI), a = [q * 0.1, Y, 0.3 - z * 0.72]; pos.push(a[0] + (e[0] * l - a[0]) * k, a[1] + (e[1] - a[1]) * k + 0.09 * sin(k * Math.PI), a[2] + (e[2] - a[2]) * k); uv.push(z, k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; id.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g; }, (t, a) => t > 0.88 ? S.kl : mix(mix(0xffffff, 0x8accf4, t), 0xffffff, sm(0.6, 0.95, cos(a * TAU * 4)) * 0.7), { k: TRON, gl: 0.14 });
    for (const [E, z, f] of [[F, 0.26, 1], [B, -0.36, 0]]) { const m = pha([q * 0.1, Y, z], E, 0.5); ong(K, w, [[q * 0.08, Y, z], them(m, [0, 0.08, 0]), E], [0.08, 0.055, 0.035], M.long, { n: 8, m: 9, face: [0, 0, 1] }); bi(K, w, E, [0.065, 0.045, 0.07], M.soft); for (let i = -1; i <= 1; i++) tinhThe(K, w, E, [q * 0.8 + (f ? 0 : i * 0.3), 0.05, (f ? 0.7 : -0.8) + i * 0.45], 0.2, 0.022, S, 0.35); }
    for (let i = 0; i < 4; i++) { const k = (i + 0.7) / 4.4, e = pha(F, B, k), l = 1 - 0.3 * sin(k * Math.PI); tinhThe(K, w, [e[0] * l, e[1], e[2]], [q, 0.1, -0.35], 0.26, 0.032, S, 0.35); }
    K.add(root, () => feather([q * 0.05, Y + 0.03, -0.5], [q * 0.45, 0.1, -1], 0.85, 0.2, [0, 1, 0], -0.12), doi(M.col, 0x6ab4e8, 0.2, 1), { k: VU, gl: 0.12 }); }
  R.duoi.push(duoi(K, root, [[0, Y, -0.48], [0, Y + 0.02, -0.72], [0, Y + 0.12, -1.02], [0, Y + 0.3, -1.3], [0, Y + 0.42, -1.6]], [[0.05, 0.04], [0.15, 0.06], [0.2, 0.06], [0.16, 0.05], 0.004], doi(M.col, 0x5aa8e0, 0.4, 1), { fur: 0.12, n: 10 }));
  for (let i = 0; i < 5; i++) tinhThe(K, head, [(i - 2) * 0.05, P[1] + 0.15, P[2] - 0.02], [(i - 2) * 0.32, 1, -0.4], 0.22 - Math.abs(i - 2) * 0.04, 0.024, S, 0.4);
  return xong(K, R, { danh: 'lao', bay: 0.1, flyer: true, rong: 0.8, cao: 1.5, ngua: -0.62 });
}

// ---------- Bạch Lang: lang nhân đại đao · cự lang lưng kiếm · lang thần bốn cánh ----------
const langL = { body: 0xe9edf2, acc: 0x8fb4d6, mat: 0x4a9ad8 };
function langDao(L, K) {
  const M = mau(L), S = sac(L, 2), V = 0x2f4a72, R = dung2(K, M, { kind: 'lang', HY: 0.78, TH: 0.56, ho: [0.16, 0.13], eo: [0.13, 0.115], ng: [0.225, 0.165], vai: 0.24, cui: 0.07, s: 1.06, cr: 0.08, x: 0.12, quan: V, dau: { xb: 1 } });
  for (let i = 0; i < 11; i++) { const a = i / 10 * 4.6 - 2.3; gai(K, R.chest, [sin(a) * 0.17, 1.33 - cos(a) * 0.05, 0.05 + cos(a) * 0.12], [sin(a), -0.55, cos(a) * 0.8], 0.24, 0.075, doi(M.col, M.acc, 0.3, 1), { m: 4 }); }
  for (const q of HAI) K.add(R.root, () => feather([q * 0.08, 0.86, 0.1], [q * 0.2, -1, 0.08], 0.42, 0.2, [0, 0.1, 1], 0), t => t > 0.85 ? S.kl : C(V), { k: VAI }); K.add(R.root, () => loft([[0, 0.92, 0], [0, 0.82, 0]], [[0.15, 0.135], [0.17, 0.145]], { n: 14, m: 2 }), 0x7a2a2a, { k: VAI });
  const A = tay(K, R, [[0.26, 1.24, 0.04], [0.42, 1.0, 0.0], [0.44, 0.9, 0.3]], 0.068, { vuot: 0.05, vk: 1 }), B = tay(K, R, [[-0.26, 1.24, 0.04], [-0.42, 0.98, 0.02], [-0.36, 0.78, 0.2]], 0.068, { vuot: 0.07 });
  const g = A.T, d = chuan([0.05, 0.75, 0.65]), e = k => cong(g, d, k); gay(K, A.vk, e(-0.22), e(0.18), 0.026, 0x3a2a30); vongT(K, A.vk, e(0.18), 0.06, 0.018, S.kl, { r: [-0.86, 0, 0], m: 12 }); luoi(K, A.vk, [e(0.18), them(e(0.55), [0, 0.02, -0.03]), them(e(0.95), [0, 0.06, -0.07]), them(e(1.22), [0, 0.2, -0.12])], [0.05, 0.1, 0.13, 0.003], [0, 0.65, -0.75], (t, a, n, p) => mix(S.sang, 0xffffff, 0.4), { day: 0.018, m: 12 }); for (let i = 0; i < 3; i++) vongT(K, A.vk, them(e(0.45 + i * 0.2), [0, 0.09 + i * 0.01, -0.12 - i * 0.012]), 0.028, 0.007, 0xe8b23c, { m: 10, n: 4, r: [0, Math.PI / 2, 0] });
  giapVai(K, R.chest, [0.27, 1.28, 0.03], [0.8, 0.8, 0], 0.13, S); gai(K, R.chest, [0.32, 1.36, 0.03], [0.7, 1, 0], 0.16, 0.035, S.kl, { k: KIM });
  R.duoi.push(duoi(K, R.root, [[0, 0.8, -0.12], [0, 0.7, -0.34], [0.04, 0.5, -0.52], [0.06, 0.42, -0.74], [0.02, 0.5, -0.96]], [0.05, 0.09, 0.13, 0.1, 0.004], doi(M.col, M.acc, 0.5, 0.9), { fur: 0.14 }));
  return xong(K, R, { danh: 'chem', rong: 0.5 });
}
function langKiem(L, K) { // vai cao đầu thấp, quạt kiếm cắm trên gù
  const M = mau(L), S = sac(L, 2), R = bon(K, M, { Y: 0.82, L: 0.56, ch: 0.27, wa: 0.17, hi: 0.18, gu: 0.2, lw: 1.35, lt: 1.12, vuot: 0.1, kind: 'lang', dang: 1.15, dau: [{ P: [0, 0.86, 0.96], s: 1.25, nr: 0.18, nanh: 0.1, xb: 1, vong: 0.08 }] });
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, d = chuan([u * 0.95, 1 - Math.abs(u) * 0.3, -0.45]), o = [u * 0.17, 1.2 - Math.abs(u) * 0.08, 0.16 - Math.abs(u) * 0.05], l = 0.86 - Math.abs(u) * 0.2, e = k => cong(o, d, k), f = chuan([d[1], -d[0], 0]); luoi(K, R.root, [e(-0.1), e(l * 0.55), e(l * 0.62)], [0.032, 0.04, 0.03], f, doi(0x8aa8c8, 0xf4faff), { day: 0.016, m: 4 }); gay(K, R.root, them(e(l * 0.62), f.map(v => v * 0.08)), them(e(l * 0.62), f.map(v => -v * 0.08)), 0.017, 0xe8b23c, KIM, { face: d }); gay(K, R.root, e(l * 0.62), e(l * 0.84), 0.018, 0x2f4a72, VAI); cham2(K, R.root, e(l * 0.86), 0.03, 0xe8b23c, { k: KIM }); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = i / 8 * 4.6 - 2.3; gai(K, r ? R.root : R.head, [sin(a) * 0.17, 0.9 + r * 0.06 + cos(a) * 0.15, 0.78 - r * 0.17], [sin(a) * 0.9, cos(a) * 0.7 - 0.1, -0.7], 0.27 + r * 0.05, 0.08, doi(M.col, M.acc, 0.2, 1), { m: 4 }); }
  for (const q of HAI) { giapVai(K, R.root, [q * 0.24, 0.94, 0.32], [q, 0.5, 0.1], 0.2, S); luoi(K, R.head, [[q * 0.08, 0.98, 1.2], [q * 0.2, 1.06, 1.0], [q * 0.26, 1.12, 0.78]], [0.03, 0.05, 0.01], [0, 1, 0], S.kl, { day: 0.02 }); }
  R.duoi.push(duoi(K, R.root, [[0, 0.88, -0.56], [0, 0.8, -0.8], [0, 0.6, -1.0], [0, 0.52, -1.2], [0, 0.6, -1.4]], [0.06, 0.1, 0.13, 0.1, 0.004], doi(M.col, M.acc, 0.5, 0.9), { fur: 0.16 }));
  return xong(K, R, { danh: 'can', rong: 0.66, cao: 1.25 });
}
function langThan(L, K) { // phi giữa trời, bốn cánh lông lớn
  const M = mau({ ...L, glow: 0xa8d4ff }), S = M.S, R = bon(K, M, { Y: 0.92, L: 0.48, ch: 0.2, wa: 0.14, hi: 0.16, lw: 1, bay: 1, kind: 'lang', dau: [{ P: [0, 1.36, 0.66], s: 1.12, nr: 0.13, xb: 1, tl: 1.2 }] }), c = t => mix(mix(M.col, 0xffffff, 0.4), 0x6aa8e8, sm(0.35, 1, t));
  R.canh.push(...canh(K, R.root, { o: [0.12, 1.08, 0.22], l: 1.02, n: 10, len: 0.62, lui: -0.45, c, a: 0.3, gl: 0.06 }), ...canh(K, R.root, { o: [0.12, 0.98, -0.12], l: 0.72, n: 7, len: 0.2, lui: -0.75, goc0: 0.45, c, a: 0.26, ph: -0.9, gl: 0.06, don: 1 }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; gai(K, R.root, [sin(a) * 0.13, 1.17 + cos(a) * 0.09, 0.44 - cos(a) * 0.09], [sin(a) * 0.8, cos(a) * 0.6 - 0.25, -0.25], 0.24, 0.07, doi(M.col, M.acc, 0.2, 1), { m: 4 }); }
  const v = K.bone(R.head, [0, 1.74, 0.6]); vongT(K, v, [0, 1.74, 0.6], 0.19, 0.018, 0xffe6a0, { r: [1.35, 0, 0], k: KIM, gl: 0.5, m: 24 }); R.xoay.push({ b: v, t: 'y', v: 0.8 }); tinhThe(K, R.head, [0, 1.52, 0.78], [0, 1, 0.25], 0.18, 0.026, S, 0.45);
  for (const q of [-1, 0, 1]) R.duoi.push(duoi(K, R.root, [[q * 0.03, 0.96, -0.48], [q * 0.1, 0.94, -0.76], [q * 0.22, 0.82, -1.04], [q * 0.3, 0.9, -1.34], [q * 0.42, 1.04, -1.56]], [0.04, 0.08, 0.1, 0.08, 0.004], doi(M.col, 0x8ac4f4, 0.3, 1), { fur: 0.14, u: q, nb: 2 }));
  for (const l of R.legs) for (const q of HAI) K.add(l.lo, () => feather([l.x * 1.08 + q * 0.03, l.lo.at[1] - 0.05, l.lo.at[2]], [q * 0.5, 0.4, -0.9], 0.2, 0.08, [0, 1, 0], 0), c, { k: VU });
  return xong(K, R, { danh: 'lao', bay: 0.09, flyer: true, rong: 0.8 });
}

// ---------- Xích Lang: song đầu chân cao · viêm ngục tướng · nhật luân lang tôn ----------
const xichL = { body: 0xb8402a, acc: 0xffb36a, mat: 0xffd040 };
function xichSongDau(L, K) {
  const M = mau(L), R = bon(K, M, { Y: 1.0, L: 0.42, ch: 0.21, wa: 0.13, hi: 0.15, lw: 0.92, kind: 'lang', dau: [-1, 1].map(q => ({ P: [q * 0.38, 1.5 + (q > 0 ? 0.08 : 0), 0.62 - (q > 0 ? 0.04 : 0)], s: 0.98, nr: 0.105, nanh: 0.05, vong: 0.02, nhe: 1 })) });
  for (const [i, d] of R.dau.entries()) { const q = i ? 1 : -1, P = d.P; for (let j = 0; j < 6; j++) { const k = j / 5, p = pha([P[0], P[1] + 0.14, P[2] - 0.1], [q * 0.08, 1.16, 0.18], k); lua(K, k < 0.4 ? d.b : R.root, p, [q * 0.35, 0.85, -0.75], 0.32 - 0.05 * k, 0.065, { m: 5 }); } }
  for (let i = 0; i < 4; i++) lua(K, R.root, [0, R.lung(0.02 - i * 0.11), 0.02 - i * 0.11], [0, 0.9, -0.7], 0.2, 0.05); for (const l of R.legs) for (const q of HAI) lua(K, l.lo, [l.x * 1.08 + q * 0.03, 0.14, l.z - 0.05], [q * 0.3, 0.85, -0.7], 0.24, 0.04);
  for (const q of HAI) R.duoi.push(duoi(K, R.root, [[q * 0.03, 1.06, -0.42], [q * 0.1, 1.02, -0.62], [q * 0.18, 0.78, -0.82], [q * 0.22, 0.56, -1.0], [q * 0.26, 0.6, -1.24]], [0.045, 0.075, 0.1, 0.08, 0.004], t => mix(M.col, luaMau(1 - t * 0.6), sm(0.45, 0.8, t)), { fur: 0.16, u: q, nb: 2, gl: 0.1 }));
  return xong(K, R, { danh: 'can', rong: 0.6 });
}
function xichNgucTuong(L, K) { // gù, tay dài chạm gối, vuốt nham thạch, sừng trâu
  const M = mau({ ...L, body: 0xa03222 }), S = M.S, DEN = 0x2e1e20, R = dung2(K, M, { kind: 'lang', HY: 0.6, TH: 0.66, ho: [0.17, 0.15], eo: [0.17, 0.15], ng: [0.36, 0.26], vai: 0.4, cui: 0.3, s: 1.12, cr: 0.105, x: 0.17, co: -0.05, dau: { xb: 1, nanh: 0.09, mat: 0xffe060 } });
  for (const q of HAI) { const A = tay(K, R, [[q * 0.42, 1.1, 0.16], [q * 0.68, 0.78, 0.08], [q * 0.66, 0.42, 0.34]], 0.115, { cang: 1.45, ban: 1.35, vuot: 0.26, vc: luaMau, vg: 0.5 }); for (let i = 0; i < 4; i++) lua(K, A.lo, [q * 0.74, 0.76 - i * 0.09, 0.06 + i * 0.06], [q * 0.8, 0.6, -0.5], 0.24, 0.06);
    giapVai(K, R.chest, [q * 0.42, 1.14, 0.14], [q * 0.7, 0.8, 0], 0.2, { ...S, men: C(DEN), E: C(0x6a2a20) }); for (let i = 0; i < 2; i++) gai(K, R.chest, [q * (0.44 + i * 0.09), 1.27 - i * 0.05, 0.14], [q * (0.4 + i * 0.4), 1, -0.1], 0.22, 0.045, doi(DEN, 0xff8a3a), { k: KIM });
    ong(K, R.head, [[q * 0.12, R.HP[1] + 0.13, R.HP[2] - 0.05], [q * 0.32, R.HP[1] + 0.2, R.HP[2] - 0.06], [q * 0.42, R.HP[1] + 0.38, R.HP[2] + 0.04], [q * 0.34, R.HP[1] + 0.52, R.HP[2] + 0.14]], [0.055, 0.05, 0.034, 0.002], doi(DEN, 0xffa040, 0.4, 1), { k: KIM, n: 7, m: 10 }); }
  for (let i = 0; i < 8; i++) { const k = i / 7; lua(K, k < 0.4 ? R.head : R.chest, [0, 1.42 - k * 0.55, 0.2 - k * 0.36 + (k < 0.3 ? 0 : -0.04)], [sin(i * 2) * 0.3, 0.8, -0.8], 0.4 - k * 0.1, 0.085); }
  for (const q of HAI) for (let i = 0; i < 3; i++) ong(K, R.chest, [[0.02 * q, 1.02 - i * 0.12, 0.43 - i * 0.055], [q * 0.12, 1.06 - i * 0.12, 0.42 - i * 0.06], [q * 0.24, 1.0 - i * 0.12, 0.33 - i * 0.06]], [0.008, 0.017, 0.002], 0xffa040, { k: TRON, gl: 0.7, n: 5, m: 5, face: [0, 1, 0] });
  for (let i = -2; i <= 2; i++) K.add(R.root, () => feather([i * 0.075, 0.66, 0.15 - Math.abs(i) * 0.03], [i * 0.16, -1, 0.1], 0.32, 0.13, [0, 0.1, 1], 0), t => t > 0.8 ? S.kl : C(DEN), { k: KIM });
  R.duoi.push(duoi(K, R.root, [[0, 0.62, -0.13], [0, 0.46, -0.36], [0.04, 0.3, -0.6], [0.02, 0.42, -0.86]], [0.06, 0.11, 0.12, 0.004], t => mix(M.col, luaMau(1 - t * 0.6), sm(0.5, 0.85, t)), { fur: 0.16 }));
  return xong(K, R, { danh: 'hai', rong: 0.7 });
}
function xichNhatLuan(L, K) { // bốn tay, thân dưới là đuôi lửa, vành mặt trời sau lưng
  const M = mau(L), S = M.S, R = dung2(K, M, { kind: 'lang', HY: 0.88, TH: 0.5, ho: [0.15, 0.13], ng: [0.22, 0.16], vai: 0.23, s: 1.04, chan: 0, dau: { xb: 1 } });
  R.duoi.push(duoi(K, R.root, [[0, 0.96, 0], [0, 0.76, 0.02], [0.04, 0.5, 0.0], [-0.08, 0.26, -0.14], [0.08, 0.1, -0.4], [0.02, 0.16, -0.66]], [[0.15, 0.13], [0.2, 0.18], 0.16, 0.12, 0.08, 0.004], t => mix(M.col, luaMau(1 - sm(0.3, 1, t) * 0.75), sm(0.12, 0.4, t)), { nb: 4, n: 12, m: 20, fur: 0.12, gl: 0.3 })); const Q = R.duoi[0].b; for (let i = 0; i < 12; i++) { const a = i * 2.4, k = i / 12; lua(K, Q[Math.min(3, Math.floor(k * 3))], [sin(a) * (0.17 - k * 0.09), 0.72 - k * 0.5, cos(a) * (0.16 - k * 0.09) - k * 0.2], [sin(a) * 0.8, -0.5, cos(a) * 0.8 - 0.3], 0.26, 0.055, { e: [0, 0.45, -0.1] }); }
  K.add(R.root, () => loft([[0, 0.99, 0], [0, 0.89, 0]], [[0.15, 0.135], [0.18, 0.155]], { n: 14, m: 2 }), S.kl, { k: KIM }); bi(K, R.root, [0, 0.93, 0.15], [0.055, 0.055, 0.025], 0xffe060, { k: KIM, gl: 0.5 });
  tay(K, R, [[0.24, 1.3, 0.03], [0.42, 1.14, 0.08], [0.4, 1.12, 0.36]], 0.062, {}); tay(K, R, [[-0.24, 1.3, 0.03], [-0.42, 1.14, 0.08], [-0.4, 1.12, 0.36]], 0.062, {}); tay(K, R, [[0.23, 1.2, -0.05], [0.54, 1.24, -0.08], [0.7, 1.5, 0.02]], 0.055, {}); tay(K, R, [[-0.23, 1.2, -0.05], [-0.54, 1.24, -0.08], [-0.7, 1.5, 0.02]], 0.055, {});
  for (const A of R.tay) { cham2(K, A.lo, them(A.T, [0, 0.1, 0.02]), [0.06, 0.06, 0.06], 0xffe680, { k: TRON, gl: 0.8 }); for (let i = 0; i < 3; i++) lua(K, A.lo, them(A.T, [(i - 1) * 0.045, 0.12, 0]), [(i - 1) * 0.5, 1, -0.1], 0.2, 0.042); }
  const O = [0, 1.36, -0.22], h = K.bone(R.chest, O); R.xoay.push({ b: h, v: -0.4 }); vongT(K, h, O, 0.5, 0.034, S.kl, { m: 36 }); vongT(K, h, O, 0.4, 0.014, 0xffe680, { k: TRON, gl: 0.7 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = [sin(a), cos(a), 0]; lua(K, h, cong(O, d, 0.52), d, i % 2 ? 0.18 : 0.32, 0.07, { e: [cos(a) * 0.35, -sin(a) * 0.35, 0] }); }
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; lua(K, R.head, [sin(a) * 0.14, R.HP[1] + cos(a) * 0.15, R.HP[2] - 0.06], [sin(a), cos(a), -0.5], 0.3, 0.06); } for (const q of HAI) giapVai(K, R.chest, [q * 0.24, 1.34, 0.02], [q * 0.7, 0.9, 0], 0.11, S);
  return xong(K, R, { danh: 'hai', bay: 0.07, rong: 0.7, flyer: false });
}

// ---------- Hàn Băng Hồ: song phiến vũ · câu vĩ · băng hậu ----------
const bangL = { body: 0xcfeeff, acc: 0x6ab8e8, glow: 0xa8e4ff, mat: 0x3a9ae0 };
const phien = (K, b, p, S, l, dx, c0, c1) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3 + dx; K.add(b, () => feather(p, [sin(a), cos(a), 0.1], l, l * 0.42, [0, -0.1, 1], 0), t => t > 0.86 ? S.kl : mix(c0, c1, t), { k: VAI, gl: 0.08 }); } cham2(K, b, p, 0.03, S.kl, { k: KIM }); }; // quạt xếp xòe
function bangVu(L, K) {
  const M = mau(L), S = sac(L, 2), R = dung2(K, M, { HY: 0.66, TH: 0.42, ho: [0.125, 0.11], eo: [0.105, 0.095], ng: [0.14, 0.115], vai: 0.15, s: 1, chan: 0, ao: (t, a, n) => mix(0x3f7ab8, 0x8ac8f0, sm(-0.2, 1, n[1] + n[2] * 0.5)), dau: { xb: 1 } });
  vay(K, R, { r0: 0.115, r1: 0.4, c: 0x4a8ac8, vien: S.kl, z: -0.06, nep: 0.05 }); coAo(K, R, 0xf4fbff, 0.15);
  for (const q of HAI) { const A = q > 0 ? tay(K, R, [[0.155, 1.02, 0.02], [0.36, 0.98, 0.06], [0.5, 1.2, 0.18]], 0.042, { ao: 0x6ab0e0, loe: 0.15 }) : tay(K, R, [[-0.155, 1.02, 0.02], [-0.34, 0.86, 0.1], [-0.42, 0.82, 0.34]], 0.042, { ao: 0x6ab0e0, loe: 0.15 }); phien(K, A.lo, them(A.T, [q * 0.02, 0.02, 0.02]), S, 0.44, q * 0.55, 0x9adcff, 0xffffff); }
  R.duoi.push(...quat(K, R.root, 3, [0, 0.66, -0.1], [[0, 0], [0.24, -0.06], [0.44, 0.12], [0.52, 0.4], [0.46, 0.62]], [0.03, 0.075, 0.105, 0.085, 0.004], doi(M.col, M.acc, 0.5, 0.95), { xoe: 0.85, gl: 0.08 }));
  for (const q of HAI) R.duoi.push(duoi(K, R.root, [[q * 0.1, 0.78, -0.06], [q * 0.3, 0.66, -0.2], [q * 0.46, 0.4, -0.3], [q * 0.62, 0.3, -0.56]], [[0.02, 0.008], [0.045, 0.008], [0.05, 0.008], [0.035, 0.004]], doi(0xf4fbff, 0x9ad4f4), { k: VAI, u: q, nb: 2 })); tinhThe(K, R.head, [0, R.HP[1] + 0.13, R.HP[2] + 0.09], [0, 1, 0.15], 0.14, 0.022, S, 0.4);
  return xong(K, R, { danh: 'quat', rong: 0.55 });
}
function bangCauVi(L, K) { // ba đuôi giáp băng vòng qua đầu như bọ cạp
  const M = mau(L), S = sac(L, 2), R = bon(K, M, { Y: 0.5, L: 0.52, ch: 0.23, wa: 0.17, hi: 0.23, mong: 0.08, lw: 1.15, dang: 1.5, vuot: 0.1, dau: [{ P: [0, 0.68, 0.86], s: 1.22, nr: 0.14, nanh: 0.09, xb: 1, tl: 0.95, may: 1 }] });
  for (const [q, H] of [[-1, 1.42], [0, 1.78], [1, 1.42]]) { const T = [[q * 0.07, 0.66, -0.5], [q * 0.26, 0.92, -0.86], [q * 0.46, H, -0.62], [q * 0.5, H + 0.12, -0.06], [q * 0.44, H - 0.12, 0.36]], cv = new THREE.CatmullRomCurve3(T.map(p => new V3(...p))), d = duoi(K, R.root, T, [0.07, 0.1, 0.095, 0.08, 0.06], doi(M.col, M.acc, 0.2, 1), { nb: 4, m: 16, n: 8, u: q, lac: 0.6 }); R.duoi.push(d);
    for (let i = 1; i < 6; i++) { const k = i / 6, p = cv.getPoint(k).toArray(), t = cv.getTangent(k).toArray(), n = chuan([q * 0.3, t[2] < 0 ? 0.5 : Math.max(0.2, t[2]), -t[1]]); tinhThe(K, d.b[Math.min(3, Math.floor(k * 4))], cong(p, n, 0.05), n, 0.24, 0.05, S); }
    const e = T[4]; tinhThe(K, d.b[3], them(e, [0, 0.05, -0.05]), [0, -0.62, 0.8], 0.46, 0.075, S, 0.3); for (const s of HAI) tinhThe(K, d.b[3], e, [s * 0.75, -0.3, 0.6], 0.2, 0.04, S, 0.3); }
  for (const l of R.legs) if (l.f) for (let i = 0; i < 3; i++) tinhThe(K, l.u, [l.x * 1.35, 0.5 - i * 0.1, l.z - 0.02], [Math.sign(l.x), 0.55, -0.4], 0.24 - i * 0.04, 0.045, S); for (let i = 0; i < 5; i++) tinhThe(K, R.head, [(i - 2) * 0.07, R.HP[1] + 0.17, R.HP[2] - 0.05], [(i - 2) * 0.35, 0.7, -0.8], 0.26, 0.036, S);
  return xong(K, R, { danh: 'can', rong: 0.62, cao: 1.0, quatDuoi: 1 });
}
function bangHau(L, K) { // váy băng loe rộng, trượng và bông tuyết khổng lồ sau lưng
  const M = mau({ ...L, body: 0xe4f6ff }), S = M.S, R = dung2(K, M, { HY: 0.94, TH: 0.44, ho: [0.12, 0.11], eo: [0.1, 0.09], ng: [0.145, 0.115], vai: 0.155, s: 1, chan: 0, ao: (t, a, n) => mix(0x7ac0ec, 0xf2fcff, sm(-0.2, 1, n[1] + n[2] * 0.5)), dau: { xb: 1, tl: 1.15 } });
  vay(K, R, { r0: 0.11, r1: 0.42, y1: 0.24, c: 0x9ad8f8, z: -0.05 }); for (let v = 0; v < 2; v++) for (let i = 0; i < 11; i++) { const a = (i + v * 0.5) / 11 * TAU; tinhThe(K, R.vat, [sin(a) * (0.36 - v * 0.12), 0.34 + v * 0.24, cos(a) * (0.36 - v * 0.12) - 0.04], [sin(a) * 0.75, -0.9, cos(a) * 0.75], 0.32, 0.06, S, 0.22); }
  coAo(K, R, S.kl, 0.15); const A = tay(K, R, [[0.16, 1.32, 0.02], [0.32, 1.14, 0.08], [0.42, 1.2, 0.32]], 0.043, { vk: 1, ao: 0xe4f6ff, loe: 0.17 }); tay(K, R, [[-0.16, 1.32, 0.02], [-0.36, 1.2, 0.06], [-0.52, 1.34, 0.22]], 0.043, { ao: 0xe4f6ff, loe: 0.17 });
  const g = A.T; gay(K, A.vk, [g[0], 0.4, g[2]], [g[0], 1.78, g[2]], 0.018, S.kl); vongT(K, A.vk, [g[0], 1.9, g[2]], 0.1, 0.014, S.kl, { m: 18 }); tinhThe(K, A.vk, [g[0], 1.82, g[2]], [0, 1, 0], 0.26, 0.05, S, 0.5); for (const q of HAI) tinhThe(K, A.vk, [g[0], 1.78, g[2]], [q, 0.6, 0], 0.18, 0.028, S, 0.4);
  const O = [0, 1.42, -0.2], h = K.bone(R.chest, O); R.xoay.push({ b: h, v: 0.25 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = [sin(a), cos(a), 0]; gay(K, h, cong(O, d, 0.12), cong(O, d, 0.62), 0.018, 0xe8f8ff, KIM, { gl: 0.35 }); tinhThe(K, h, cong(O, d, 0.58), d, 0.24, 0.045, S, 0.4); for (const [r, l] of [[0.34, 0.18], [0.48, 0.13]]) for (const q of HAI) { const b = a + q * 0.85; tinhThe(K, h, cong(O, d, r), [sin(b), cos(b), 0], l, 0.022, S, 0.4); } } vongT(K, h, O, 0.28, 0.012, 0xffffff, { k: TRON, gl: 0.4 });
  R.duoi.push(...quat(K, R.root, 3, [0, 0.9, -0.12], [[0, 0], [0.3, -0.12], [0.56, -0.14], [0.8, 0.1], [0.86, 0.42]], [0.035, 0.085, 0.12, 0.1, 0.004], doi(M.col, 0x8ad0f8, 0.4, 1), { xoe: 1.25, gl: 0.08 }));
  for (let i = -2; i <= 2; i++) tinhThe(K, R.head, [i * 0.055, R.HP[1] + 0.13, R.HP[2] + 0.06], [i * 0.28, 1, 0], 0.27 - Math.abs(i) * 0.06, 0.024, S, 0.45);
  return xong(K, R, { danh: 'quat', bay: 0.05, rong: 0.7 });
}

// ---------- Cửu Vĩ Hồ: hoa tán · thiên ma chín thương · thái âm thiên hồ ----------
const cuuL = { body: 0xfaf3e6, acc: 0xff8fb0, glow: 0xffb3d0, mat: 0xe8486a };
function cuuHoaTan(L, K) { // áo dài đuôi phượng, che dù, chín đuôi xòe tròn
  const M = mau(L), S = M.S, R = dung2(K, M, { HY: 0.7, TH: 0.42, ho: [0.125, 0.11], eo: [0.105, 0.095], ng: [0.14, 0.115], vai: 0.15, s: 1, chan: 0, ao: (t, a, n) => mix(0xc83a62, 0xf27a9a, sm(-0.2, 1, n[1] + n[2] * 0.5)), dau: { xb: 1 } });
  vay(K, R, { r0: 0.115, r1: 0.27, phong: 0.6, c: 0xd84a72, z: 0 }); coAo(K, R, 0xfff4e6, 0.15);
  R.duoi.push(...quat(K, R.root, 9, [0, 0.7, -0.1], [[0, 0], [0.2, 0.08], [0.34, 0.34], [0.4, 0.66], [0.3, 0.92]], [0.025, 0.065, 0.095, 0.08, 0.004], doi(M.col, M.acc, 0.55, 0.9), { xoe: 1.55, ngan: 0 }));
  const A = tay(K, R, [[0.155, 1.06, 0.02], [0.3, 0.92, 0.1], [0.26, 1.06, 0.3]], 0.042, { vk: 1, ao: 0xe8688a, loe: 0.13 }); tay(K, R, [[-0.155, 1.06, 0.02], [-0.28, 0.86, 0.06], [-0.1, 0.84, 0.24]], 0.042, { ao: 0xe8688a, loe: 0.13 });
  const g = A.T, T = [g[0] + 0.02, 1.98, g[2] - 0.2]; gay(K, A.vk, [g[0], 0.9, g[2] + 0.02], T, 0.014, 0x7a3a2a, TRON); const e = K.bone(A.vk, T); K.add(e, () => new THREE.ConeGeometry(0.62, 0.24, 18, 4, true), (t, a, n, p) => { const r = Math.hypot(p[0] - T[0], p[2] - T[2]) / 0.62; return r > 0.93 ? S.kl : r > 0.5 && r < 0.6 ? C(0xfff4e6) : cos(a * TAU * 9) > 0 ? C(0xe0456e) : C(0xf07896); }, { k: VAI, p: [T[0], T[1] - 0.1, T[2]], r: [0.08, 0, -0.06] }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; gay(K, e, [T[0] + sin(a) * 0.6, T[1] - 0.22, T[2] + cos(a) * 0.6], [T[0] + sin(a) * 0.6, T[1] - 0.36, T[2] + cos(a) * 0.6], 0.012, S.kl, VAI, { n: 4 }); }
  for (let i = 0; i < 5; i++) K.add(R.head, () => feather([0.13, R.HP[1] + 0.12, R.HP[2] + 0.06], [0.5 + sin(i / 5 * TAU) * 0.8, 0.4 + cos(i / 5 * TAU) * 0.8, 0.5], 0.09, 0.07, [0.5, 0.3, 1], 0), 0xff8fb0, { k: VU }); cham2(K, R.head, [0.15, R.HP[1] + 0.14, R.HP[2] + 0.09], 0.02, S.kl, { k: KIM });
  return xong(K, R, { danh: 'dam', rong: 0.6 });
}
function cuuThienMa(L, K) { // thân trên hạ thấp, chín đuôi cứng như thương vươn qua vai
  const M = mau(L), S = M.S, D = 0x5a2040, R = dung2(K, M, { HY: 0.62, TH: 0.52, ho: [0.17, 0.14], eo: [0.13, 0.12], ng: [0.23, 0.17], vai: 0.25, cui: 0.2, s: 1.12, cr: 0.09, x: 0.14, dang: 1.6, quan: D, dau: { xb: 1, nanh: 0.09, tl: 1.15, may: 1 } });
  for (const q of HAI) { const A = tay(K, R, [[q * 0.27, 1.02, 0.12], [q * 0.52, 0.84, 0.1], [q * 0.56, 0.62, 0.36]], 0.075, { cang: 1.2, vuot: 0.17, vc: doi(0x7a1a40, 0xff6a90), vg: 0.2 }); giapVai(K, R.chest, [q * 0.28, 1.06, 0.1], [q * 0.8, 0.7, 0], 0.14, S); gai(K, R.chest, [q * 0.33, 1.14, 0.1], [q * 0.9, 0.9, -0.2], 0.24, 0.04, S.kl, { k: KIM }); }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.4, sx = sin(a), up = cos(a), T = [[sx * 0.05, 0.66, -0.12], [sx * 0.4, 0.62 + up * 0.32, -0.5], [sx * 0.95, 0.8 + up * 0.75, -0.42], [sx * 1.12, 0.84 + up * 0.92, 0.08], [sx * 1.02, 0.7 + up * 0.86, 0.42]], d = duoi(K, R.root, T, [0.04, 0.075, 0.08, 0.05, 0.03], doi(M.col, M.acc, 0.35, 0.85), { nb: 2, n: 6, m: 11, u: a, seed: i, fur: 0.08 }); R.duoi.push(d); luoi(K, d.b[1], [cong(T[4], chuan(them(T[3], T[4].map(v => -v))), 0.05), them(T[4], [0, -0.03, 0.1]), them(T[4], [-sx * 0.06, -0.14, 0.34])], [0.03, 0.07, 0.002], Math.abs(sx) > 0.7 ? [0, 1, 0] : [1, 0, 0], doi(S.kl, 0xffd0dc), { day: 0.025, m: 6 }); }
  K.add(R.chest, () => loft([[0, 0.76, 0.04], [0, 0.92, 0.1], [0, 1.04, 0.15]], [[0.14, 0.13], [0.235, 0.185], [0.24, 0.175]], { n: 14, m: 6 }), (t, a, n) => t < 0.14 || t > 0.88 ? S.kl : C(D), { k: KIM }); bi(K, R.chest, [0, 0.94, 0.29], [0.055, 0.07, 0.03], S.E, { k: KIM, gl: 0.55 });
  for (let i = -2; i <= 2; i++) K.add(R.root, () => feather([i * 0.07, 0.7, 0.13 - Math.abs(i) * 0.02], [i * 0.15, -1, 0.1], 0.36, 0.12, [0, 0.1, 1], 0), t => t > 0.82 ? S.kl : C(D), { k: VAI }); for (let i = -1; i <= 1; i++) gai(K, R.head, [i * 0.08, R.HP[1] + 0.15, R.HP[2] - 0.02], [i * 0.5, 0.9, -0.5], 0.26 - Math.abs(i) * 0.06, 0.03, S.kl, { k: KIM });
  return xong(K, R, { danh: 'hai', rong: 0.7, quatDuoi: 1, lac: 1.8 });
}
function cuuThaiAm(L, K) { // chân hươu thon phi trên không, chín dải đuôi dài, vành nguyệt sau vai
  const M = mau(L), S = M.S, R = bon(K, M, { Y: 0.98, L: 0.46, ch: 0.17, wa: 0.115, hi: 0.14, lw: 0.82, bay: 1, dau: [{ P: [0, 1.56, 0.62], s: 1.08, nr: 0.1, vong: 0.0, xb: 1, tl: 1.25 }] });
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, v = Math.abs(u); R.duoi.push(duoi(K, R.root, [[u * 0.04, 1.02, -0.44], [u * 0.24, 1.12 - v * 0.1, -0.74], [u * 0.62, 1.22 - v * 0.26, -1.06], [u * 0.86, 1.46 - v * 0.5 + (i % 2) * 0.12, -1.36], [u * 1.16, 1.74 - v * 0.62 + (i % 2) * 0.2, -1.56]], [0.025, 0.065, 0.095, 0.075, 0.004], doi(M.col, M.acc, 0.3, 1), { nb: 2, n: 6, m: 13, fur: 0.12, u, seed: i, gl: 0.12 })); }
  const O = [0, 1.32, 0.02], h = K.bone(R.root, O); R.xoay.push({ b: h, v: 0.3 }); vongT(K, h, O, 0.56, 0.022, S.kl, { m: 40 }); vongT(K, h, O, 0.48, 0.01, 0xffd6e4, { k: TRON, gl: 0.6, m: 32 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; cham2(K, h, [sin(a) * 0.56, O[1] + cos(a) * 0.56, O[2]], 0.045, mix(S.E, 0xffffff, 0.3), { k: KIM, gl: 0.6 }); }
  for (const q of HAI) { ong(K, R.head, [[q * 0.07, 1.72, 0.6], [q * 0.17, 1.9, 0.5], [q * 0.2, 2.06, 0.52], [q * 0.12, 2.18, 0.6]], [0.022, 0.02, 0.014, 0.002], doi(S.kl, 0xfff2d8), { k: KIM, gl: 0.25, n: 6 }); ong(K, R.head, [[q * 0.16, 1.89, 0.51], [q * 0.29, 1.98, 0.44], [q * 0.32, 2.1, 0.46]], [0.015, 0.012, 0.002], 0xffe9b8, { k: KIM, gl: 0.25, n: 5, m: 5 });
    R.duoi.push(duoi(K, R.root, [[q * 0.1, 1.24, 0.3], [q * 0.4, 1.4, 0.14], [q * 0.66, 1.1, -0.1], [q * 0.84, 0.82, -0.46], [q * 1.02, 0.86, -0.8]], [[0.02, 0.008], [0.05, 0.008], [0.055, 0.008], [0.05, 0.008], [0.03, 0.003]], doi(0xffb8cc, 0xffffff), { nb: 2, k: VAI, u: q, face: [0, 0, 1], gl: 0.12 })); }
  for (let i = 0; i < 8; i++) { const k = i / 7; for (const q of HAI) gai(K, k < 0.4 ? R.head : R.root, [q * 0.03, 1.68 - k * 0.5, 0.5 - k * 0.34], [q * 0.4, 0.3, -0.9], 0.24, 0.05, doi(M.col, M.acc), { m: 3 }); }
  return xong(K, R, { danh: 'lao', bay: 0.09, flyer: true, rong: 0.85, quatDuoi: 1 });
}

// ---------- Tử Ảnh Hồ: u hồn đèn lồng · đoạt hồn liêm · mộng điệp hồ ----------
const anhL = { body: 0x5a3a7a, acc: 0xff9ae0, glow: 0xd08aff, mat: 0xff9af0 };
function anhDen(L, K) { // không chân, thân khói cuộn, trùm mũ, xách đèn
  const M = mau(L), S = M.S, D = 0x2e2146, R = dung2(K, M, { HY: 0.72, TH: 0.4, ho: [0.14, 0.13], eo: [0.13, 0.12], ng: [0.155, 0.13], vai: 0.16, cui: 0.08, s: 1.08, chan: 0, ao: (t, a, n) => mix(D, 0x5a4684, sm(0, 1, n[1])), dau: { xb: 1 } });
  R.duoi.push(duoi(K, R.root, [[0, 0.82, 0], [0, 0.6, 0.02], [0.1, 0.38, 0.0], [-0.08, 0.2, -0.06], [0.14, 0.08, -0.16], [0.42, 0.2, -0.1]], [0.13, [0.2, 0.18], 0.15, 0.09, 0.05, 0.003], t => mix(mix(D, 0x5a4684, 0.3), S.E, sm(0.35, 1, t)), { nb: 4, n: 12, m: 22, fur: 0.1, gl: 0.18, k: TRON }));
  for (let i = 0; i < 5; i++) R.duoi.push(duoi(K, R.root, [[(i - 2) * 0.03, 0.66, -0.12], [(i - 2) * 0.12, 0.68, -0.38], [(i - 2) * 0.22, 0.86 - Math.abs(i - 2) * 0.08, -0.6], [(i - 2) * 0.26, 1.08 - Math.abs(i - 2) * 0.12, -0.7]], [0.03, 0.08, 0.08, 0.003], doi(M.col, S.E, 0.2, 1), { nb: 2, fur: 0.15, u: (i - 2) / 2, gl: 0.15, seed: i }));
  const P = R.HP; K.add(R.head, () => loft([[0, P[1] - 0.2, P[2] - 0.06], [0, P[1] - 0.06, P[2] - 0.09], [0, P[1] + 0.1, P[2] - 0.1], [0, P[1] + 0.24, P[2] - 0.16], [0, P[1] + 0.3, P[2] - 0.34]], [[0.17, 0.15], [0.235, 0.17], [0.23, 0.17], [0.12, 0.11], 0.004], { n: 14, m: 12 }), t => mix(D, 0x5a4684, sm(0.2, 1, t)), { k: VAI });
  const A = tay(K, R, [[0.17, 1.06, 0.06], [0.36, 1.0, 0.12], [0.5, 1.12, 0.32]], 0.044, { vk: 1, ao: D, loe: 0.17, vien: S.E }), B = tay(K, R, [[-0.17, 1.06, 0.06], [-0.32, 0.86, 0.1], [-0.3, 0.8, 0.32]], 0.044, { ao: D, loe: 0.17, vien: S.E, vuot: 0.07 });
  const g = A.T, T = them(g, [0.04, 0.3, 0.24]); ong(K, A.vk, [them(g, [-0.02, -0.12, -0.1]), them(g, [0.01, 0.1, 0.08]), T], [0.016, 0.016, 0.012], 0x3a2a30, { k: TRON, n: 5, m: 5 }); const e = K.bone(A.vk, T); gay(K, e, T, them(T, [0, -0.13, 0]), 0.006, S.kl); const q = them(T, [0, -0.28, 0]); bi(K, e, q, [0.12, 0.15, 0.12], (t, a, n, p) => mix(0xff9ae0, 0xfff0ff, sm(0.5, 1, Math.abs(cos(a * TAU * 5)))), { k: TRON, gl: 0.75 }); for (const s of HAI) K.add(e, () => new THREE.CylinderGeometry(0.06, 0.06, 0.035, 8), S.kl, { k: KIM, p: them(q, [0, s * 0.145, 0]) }); for (let i = -1; i <= 1; i++) gay(K, e, them(q, [i * 0.02, -0.15, 0]), them(q, [i * 0.03, -0.32, 0]), 0.009, S.E, VAI, { n: 4 });
  return xong(K, R, { danh: 'chem', bay: 0.07, rong: 0.55 });
}
function anhLiem(L, K) { // cao gầy, áo choàng rách, lưỡi hái lớn
  const M = mau(L), S = M.S, D = 0x231733, R = dung2(K, M, { HY: 0.86, TH: 0.54, ho: [0.13, 0.115], eo: [0.11, 0.1], ng: [0.18, 0.135], vai: 0.2, cui: 0.1, s: 1.04, cr: 0.066, x: 0.1, dang: 1.5, quan: D, ao: (t, a, n) => mix(D, 0x4a3468, sm(0, 1, n[1])), dau: { xb: 1, tl: 1.3, may: 1, nanh: 0.05 } });
  const v = K.bone(R.chest, [0, 1.0, -0.12]); R.vat = v; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, l = 1.02 + 0.14 * sin(i * 2.4); K.add(v, () => feather([sin(a) * 0.24, 1.38 - Math.abs(i - 4) * 0.02, 0.06 - cos(a) * 0.18], [sin(a) * 0.52, -1, -cos(a) * 0.35], l, 0.24, [sin(a), 0.2, -cos(a)], -0.05), t => mix(D, 0x6a3a9a, sm(0.4, 1, t)), { k: VAI }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, l = 0.5 + 0.08 * sin(i * 2.1); K.add(R.root, () => feather([sin(a) * 0.13, 0.95, cos(a) * 0.115], [sin(a) * 0.3, -1, cos(a) * 0.3], l, 0.2, [sin(a), 0.2, cos(a)], -0.02), t => mix(D, 0x7a4ab0, sm(0.5, 1, t)), { k: VAI }); } K.add(R.root, () => loft([[0, 0.99, 0], [0, 0.91, 0]], [[0.125, 0.115], [0.145, 0.13]], { n: 14, m: 2 }), S.kl, { k: KIM }); bi(K, R.root, [0, 0.95, 0.13], [0.04, 0.04, 0.02], S.E, { k: KIM, gl: 0.5 });
  for (const q of HAI) { giapVai(K, R.chest, [q * 0.22, 1.36, 0.06], [q * 0.7, 0.8, 0], 0.13, S); for (let i = 0; i < 2; i++) gai(K, R.chest, [q * (0.24 + i * 0.07), 1.45 - i * 0.05, 0.05], [q * (0.4 + i * 0.5), 1, -0.3], 0.26 - i * 0.06, 0.035, doi(D, S.E), { k: KIM, gl: 0.15 }); }
  const A = tay(K, R, [[0.22, 1.3, 0.08], [0.42, 1.04, 0.1], [0.36, 1.0, 0.36]], 0.054, { ao: D, vuot: 0.05, vk: 1 }), B = tay(K, R, [[-0.22, 1.3, 0.08], [-0.4, 1.06, 0.04], [-0.36, 0.84, 0.2]], 0.054, { ao: D, vuot: 0.09 }), g = A.T;
  const T = [g[0] + 0.06, 2.02, g[2] - 0.02]; gay(K, A.vk, [g[0] - 0.04, 0.28, g[2]], T, 0.021, 0x4a3448); luoi(K, A.vk, [them(T, [0.12, -0.05, 0]), them(T, [-0.2, 0.05, 0.03]), them(T, [-0.62, -0.02, 0.05]), them(T, [-0.98, -0.34, 0.05])], [0.05, 0.12, 0.1, 0.002], [0, 1, 0], (t, a, n, p) => mix(S.E, 0xf4e6ff, sm(0.1, 0.8, t)), { day: 0.02, m: 14, gl: 0.15 }); cham2(K, A.vk, T, 0.065, S.kl, { k: KIM }); gai(K, A.vk, T, [0.15, 1, 0], 0.22, 0.035, S.kl, { k: KIM });
  for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; R.duoi.push(duoi(K, R.root, [[u * 0.04, 0.86, -0.12], [u * 0.24, 0.7, -0.4], [u * 0.5, 0.52, -0.66], [u * 0.72, 0.56, -0.92]], [0.035, 0.075, 0.075, 0.003], doi(M.col, S.E, 0.3, 1), { nb: 2, fur: 0.15, u, seed: i, gl: 0.12 })); }
  return xong(K, R, { danh: 'chem', rong: 0.6 });
}
function anhDiep(L, K) { // hồ nhỏ, bốn cánh bướm khổng lồ
  const M = mau(L), S = M.S, R = bon(K, M, { Y: 1.0, L: 0.34, ch: 0.15, wa: 0.115, hi: 0.13, lw: 0.75, bay: 1, dau: [{ P: [0, 1.32, 0.46], s: 1.12, nr: 0.095, xb: 1 }] });
  for (const q of HAI) { const b = K.bone(R.root, [q * 0.07, 1.12, 0.04]), cb = (P, W, ph) => { const O = [q * 0.07, 1.12, 0.04], e = ph ? K.bone(R.root, O) : b; R.canh.push({ b: e, s: q, a: 0.5, ph: ph ? -0.5 : 0 });
      K.add(e, () => { const pos = [], uv = [], id = [], n = 16, m = 6; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, k = j / m, c = P(u); pos.push(O[0] + q * c[0] * k, O[1] + c[1] * k, O[2] + c[2] * k - 0.05 * sin(k * 3.14)); uv.push(u, k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; id.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g; }, (t, a) => t > 0.9 ? C(0x2a1840) : t > 0.6 && t < 0.78 && Math.abs(a - 0.5) < 0.17 ? C(0xfff0b0) : mix(mix(0x3a2068, S.E, sm(0.1, 0.65, t)), 0xffb8ec, sm(0.55, 0.88, t)), { k: TRON, gl: 0.24 });
      for (let i = 1; i < 6; i++) { const c = P(i / 6); gay(K, e, O, [O[0] + q * c[0] * 0.92, O[1] + c[1] * 0.92, O[2] + c[2] * 0.92 - 0.012], 0.007, 0x2a1840, TRON, { n: 4 }); } };
    cb(u => { const a = 1.42 - u * 1.5, r = 0.72 + 0.5 * Math.pow(sin((u * 0.8 + 0.1) * 3.14), 1.2) - 0.06 * Math.abs(sin(u * 12)); return [cos(a) * r, sin(a) * r, -0.32 * r]; }); cb(u => { const a = -0.02 - u * 1.35, r = 0.5 + 0.34 * sin(u * 3.0) + (u > 0.7 ? (u - 0.7) * 0.9 : 0); return [cos(a) * r, sin(a) * r, -0.4 * r]; }, 0, 1);
    ong(K, R.head, [[q * 0.05, 1.47, 0.5], [q * 0.13, 1.68, 0.56], [q * 0.27, 1.8, 0.52], [q * 0.33, 1.72, 0.5]], [0.01, 0.008, 0.008, 0.012], S.E, { k: TRON, gl: 0.5, n: 5, m: 9 }); }
  R.duoi.push(...quat(K, R.root, 5, [0, 1.04, -0.32], [[0, 0], [0.22, -0.06], [0.44, -0.02], [0.64, 0.14], [0.78, 0.34]], [0.025, 0.06, 0.08, 0.065, 0.004], doi(M.col, S.E, 0.3, 1), { xoe: 1.0, gl: 0.15 })); tinhThe(K, R.head, [0, 1.46, 0.58], [0, 1, 0.3], 0.13, 0.024, S, 0.5);
  return xong(K, R, { danh: 'lao', bay: 0.1, flyer: true, rong: 0.8 });
}

// ---------- Liệt Điện Báo: lôi cung vệ · sáu chân sừng sét · lôi thần trống trời ----------
const baoL = { body: 0x2a2a3a, acc: 0x8ad8ff, glow: 0x9ae0ff, van: 0x4a6a9a, mat: 0x9af0ff };
/** tia sét gãy khúc: các đoạn thẳng nối nhau */
const set = (K, b, P, w, S) => { for (let i = 0; i < P.length - 1; i++) { const k = 1 - i / P.length * 0.6; K.add(b, () => loft([P[i], pha(P[i], P[i + 1], 0.5), P[i + 1]], [[w * k, w * k * 0.55], [w * k * 0.9, w * k * 0.5], i === P.length - 2 ? 0.002 : [w * k * 0.8, w * k * 0.45]], { n: 5, m: 2, face: [0.3, 0, 1] }), t => mix(S.E, 0xffffff, 0.35 + t * 0.4), { k: TRON, gl: 0.7 }); } };
function baoCung(L, K) {
  const M = mau(L), S = M.S, V = 0x3a5a9a, R = dung2(K, M, { kind: 'bao', HY: 0.8, TH: 0.5, ho: [0.13, 0.115], eo: [0.11, 0.1], ng: [0.17, 0.13], vai: 0.19, s: 0.92, cr: 0.068, x: 0.1, quan: V, ao: (t, a, n) => t > 0.55 && n[0] > 0.1 ? M.col : mix(V, 0x6a92d8, sm(0, 1, n[1] + n[2] * 0.4)), dau: { xb: 1 } });
  for (const q of HAI) K.add(R.root, () => feather([q * 0.07, 0.9, 0.09], [q * 0.18, -1, 0.05], 0.4, 0.16, [0, 0.1, 1], 0), t => t > 0.85 ? S.kl : C(V), { k: VAI }); K.add(R.root, () => loft([[0, 0.95, 0], [0, 0.87, 0]], [[0.125, 0.115], [0.14, 0.125]], { n: 14, m: 2 }), S.kl, { k: KIM });
  const B = tay(K, R, [[-0.2, 1.22, 0.02], [-0.42, 1.18, 0.16], [-0.5, 1.2, 0.46]], 0.052, { ao: V }), A = tay(K, R, [[0.2, 1.22, 0.02], [0.44, 1.14, 0.0], [0.2, 1.17, 0.26]], 0.052, {}), g = them(B.T, [0, 0, 0.02]); B.yen = 0.2; A.nang = B.nang = 0.25;
  const c = [[0, 0.78, -0.24], [0, 0.6, -0.02], [0, 0.26, 0.0], [0, 0, 0.05], [0, -0.26, 0.0], [0, -0.6, -0.02], [0, -0.78, -0.24]].map(p => them(g, p)); ong(K, B.lo, c, [0.012, 0.03, 0.034, 0.03, 0.034, 0.03, 0.012], t => mix(S.kl, V, sm(0.06, 0.2, Math.abs(t - 0.5))), { k: KIM, n: 6, m: 22, face: [1, 0, 0] }); for (const q of [0, 6]) gay(K, B.lo, c[q], A.T, 0.006, S.sang, TRON, { gl: 0.7, n: 4 }); for (const s of HAI) set(K, B.lo, [them(g, [0, s * 0.4, 0.02]), them(g, [0.03, s * 0.5, 0.14]), them(g, [-0.03, s * 0.56, 0.1]), them(g, [0, s * 0.72, 0.24])], 0.028, S);
  set(K, B.lo, [A.T, them(pha(A.T, g, 0.5), [0.02, 0.03, 0]), them(g, [-0.02, -0.02, 0.1]), them(g, [0, 0, 0.42])], 0.026, S);
  bi(K, R.chest, [0.1, 1.08, -0.18], [0.07, 0.24, 0.07], 0x5a3a2a, { r: [0, 0, -0.5] }); for (let i = 0; i < 4; i++) gay(K, R.chest, [0.17 + i * 0.02, 1.25, -0.18 + (i % 2) * 0.04], [0.28 + i * 0.03, 1.48, -0.2 + (i % 2) * 0.05], 0.014, S.E, VU, { gl: 0.3, n: 4 });
  R.duoi.push(duoi(K, R.root, [[0, 0.8, -0.1], [0, 0.58, -0.34], [0.05, 0.4, -0.62], [0.08, 0.6, -0.92], [0.04, 0.86, -0.96]], [0.04, 0.036, 0.034, 0.034, 0.016], (t, a, n) => mix(M.col, S.E, sm(0.6, 1, t)), { gl: 0.08 }));
  return xong(K, R, { danh: 'dam', rong: 0.5 });
}
function baoLucTuc(L, K) { // mình dài sáu chân, sừng và vây sét
  const M = mau(L), S = M.S, R = bon(K, M, { Y: 0.7, L: 0.68, ch: 0.23, wa: 0.2, hi: 0.2, lw: 1.1, vuot: 0.09, dang: 1.25, cap: [[0.68, 1], [0.0, 1, 1.05], [-0.7, 0]], kind: 'bao', dau: [{ P: [0, 0.94, 1.0], s: 1.12, nr: 0.16, nanh: 0.13, xb: 1 }] }); R.legs[2].g = R.legs[3].g = Math.PI;
  for (const q of HAI) { set(K, R.head, [[q * 0.1, 1.1, 0.94], [q * 0.26, 1.34, 0.8], [q * 0.2, 1.42, 0.7], [q * 0.44, 1.78, 0.46]], 0.045, S); set(K, R.head, [[q * 0.26, 1.34, 0.8], [q * 0.4, 1.42, 0.86], [q * 0.46, 1.58, 0.84]], 0.028, S); for (let i = 0; i < 3; i++) { const z = 0.46 - i * 0.42; set(K, R.root, [[q * 0.17, 0.84, z], [q * 0.4, 1.02, z - 0.08], [q * 0.36, 1.1, z - 0.16], [q * (0.66 - i * 0.05), 1.36 - i * 0.08, z - 0.36]], 0.045, S); }
    R.duoi.push(duoi(K, R.root, [[q * 0.05, 0.76, -0.68], [q * 0.18, 0.8, -0.94], [q * 0.34, 1.06, -1.12], [q * 0.36, 1.34, -1.04]], [0.05, 0.045, 0.04, 0.02], M.long, { u: q })); set(K, R.duoi.at(-1).b[2], [[q * 0.36, 1.32, -1.05], [q * 0.44, 1.48, -0.94], [q * 0.32, 1.52, -0.92], [q * 0.42, 1.76, -0.72]], 0.045, S); }
  for (let i = 0; i < 8; i++) { const z = 0.5 - i * 0.14; gai(K, R.root, [0, R.lung(z) - 0.03, z], [0, 1, -0.8], 0.2, 0.045, doi(M.col, S.E, 0.2, 0.9), { m: 3, gl: 0.15 }); }
  for (const l of R.legs) K.add(l.lo, () => new THREE.CylinderGeometry(0.07, 0.078, 0.06, 9, 1, true), S.kl, { k: KIM, p: [l.x * 1.25, 0.2, l.z - (l.f ? 0 : 0.045)] });
  return xong(K, R, { danh: 'can', rong: 0.7 });
}
function baoLoiThan(L, K) { // nhảy giữa mây, hai chùy, vòng tám trống
  const M = mau(L), S = M.S, R = dung2(K, M, { kind: 'bao', HY: 0.84, TH: 0.52, ho: [0.17, 0.145], eo: [0.16, 0.14], ng: [0.25, 0.18], vai: 0.27, s: 0.98, chan: 0, dau: { xb: 1, nanh: 0.06 } }), V = 0x5a4ac0;
  for (const q of HAI) { const u = K.bone(R.root, [q * 0.13, 0.82, 0]), P = q > 0 ? [[0.12, 0.88, 0], [0.24, 0.78, 0.2], [0.26, 0.6, 0.28], [0.26, 0.42, 0.1], [0.26, 0.32, 0.12]] : [[-0.12, 0.88, 0], [-0.24, 0.68, 0.06], [-0.28, 0.5, 0.04], [-0.3, 0.36, -0.22], [-0.3, 0.24, -0.26]], lo = K.bone(u, P[2]); ong(K, u, P, [0.1, 0.13, 0.115, 0.062, 0.05], (t, a, n, p) => t < 0.56 ? mix(V, 0x8a7ae8, sm(0, 1, n[1])) : t < 0.62 ? S.kl : M.da(n, p), { n: 9, m: 14, face: [1, 0, 0], w: (p, t) => [u, lo, sm(0.42, 0.6, t)] }); const e = P[4]; bi(K, lo, [e[0], e[1] - 0.03, e[2] + 0.04], [0.07, 0.05, 0.1], M.soft); R.legs.push({ u, lo, x: q * 0.13, f: 0, z: 0 }); }
  K.add(R.root, () => loft([[0, 0.98, 0], [0, 0.88, 0]], [[0.17, 0.15], [0.19, 0.165]], { n: 14, m: 2 }), S.kl, { k: KIM }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.add(R.root, () => feather([sin(a) * 0.17, 0.92, cos(a) * 0.15], [sin(a) * 0.6, -1, cos(a) * 0.6], 0.26, 0.16, [sin(a), 0.3, cos(a)], 0), doi(0xe8c050, 0xf4e6b0), { k: VAI }); }
  const O = [0, 1.34, -0.3], h = K.bone(R.chest, O); vongT(K, h, O, 0.72, 0.022, S.kl, { m: 40 }); R.xoay.push({ b: h, v: 0.3 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, p = [sin(a) * 0.72, O[1] + cos(a) * 0.72, O[2]]; K.add(h, () => new THREE.CylinderGeometry(0.13, 0.13, 0.15, 12, 1), (t, a, n, v) => Math.abs(n[2]) > 0.8 ? (Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.05 ? C(0x3a5ad8) : C(0xf4ecd8)) : C(0xa8323a), { k: TRON, p, r: [Math.PI / 2, 0, 0] }); vongT(K, h, them(p, [0, 0, 0.07]), 0.13, 0.014, S.kl, { m: 12, n: 4 }); }
  const A = tay(K, R, [[0.29, 1.28, 0.03], [0.54, 1.2, 0.04], [0.62, 1.44, 0.22]], 0.078, {}), B = tay(K, R, [[-0.29, 1.28, 0.03], [-0.5, 1.06, 0.06], [-0.48, 0.98, 0.34]], 0.078, {}); for (const [T, d] of [[A, [-0.2, 0.9, 0.3]], [B, [-0.35, 0.3, 1]]]) { const e = chuan(d), p = cong(T.T, e, 0.28); gay(K, T.lo, cong(T.T, e, -0.13), p, 0.022, 0x5a3a2a); bi(K, T.lo, p, [0.085, 0.085, 0.085], S.kl, { k: KIM }); for (const s of HAI) set(K, T.lo, [p, them(p, [s * 0.1, 0.07, 0.04]), them(p, [s * 0.09, 0.14, 0.03]), them(p, [s * 0.2, 0.26, 0.06])], 0.03, S); }
  for (const q of HAI) { R.duoi.push(duoi(K, R.chest, [[q * 0.2, 1.36, -0.12], [q * 0.4, 1.62, -0.16], [q * 0.34, 1.98, -0.2], [q * 0.5, 2.18, -0.24]], [[0.03, 0.01], [0.06, 0.01], [0.06, 0.01], [0.03, 0.004]], doi(0xe8f4ff, S.E), { k: VAI, u: q, nb: 2, gl: 0.12 })); set(K, R.head, [[q * 0.1, R.HP[1] + 0.16, R.HP[2]], [q * 0.18, R.HP[1] + 0.3, R.HP[2] - 0.05], [q * 0.13, R.HP[1] + 0.33, R.HP[2] - 0.06], [q * 0.24, R.HP[1] + 0.52, R.HP[2] - 0.1]], 0.038, S); }
  R.duoi.push(duoi(K, R.root, [[0, 0.86, -0.13], [0.05, 0.66, -0.36], [0.16, 0.6, -0.62], [0.24, 0.8, -0.8]], [0.045, 0.04, 0.036, 0.014], doi(M.col, S.E, 0.5, 1))); may(K, R.root, [[-0.3, 0.12, -0.15, 0.2], [0.02, 0.1, 0, 0.24], [0.32, 0.17, 0.06, 0.2], [0.14, 0.12, -0.28, 0.18], [-0.14, 0.1, 0.18, 0.17]], C(0x8a9ad0));
  return xong(K, R, { danh: 'hai', bay: 0.06, rong: 0.7 });
}

// ---------- Bạch Hổ: quyền sư · kiếm xỉ hổ vương · nhân mã bạch đế ----------
const hoTL = { body: 0xf3f3f0, acc: 0x30343a, van: 0x24262c, mat: 0x4ab0e8 };
function hoQuyen(L, K) { // thế tấn thấp rộng, vai u, băng tay lớn, chuỗi hạt
  const M = mau(L), S = sac({ ...L, acc: 0x4a90d0 }, 4), Q = 0xd8742a, R = dung2(K, M, { kind: 'bao', HY: 0.56, TH: 0.56, ho: [0.2, 0.17], eo: [0.19, 0.165], ng: [0.31, 0.215], vai: 0.35, cui: 0.08, s: 1.12, cr: 0.105, x: 0.2, dang: 1.75, dui: 1.5, quan: Q, dau: { xb: 1 } });
  K.add(R.root, () => loft([[0, 0.7, 0], [0, 0.6, 0]], [[0.21, 0.185], [0.225, 0.195]], { n: 14, m: 2 }), 0x2a2a34, { k: VAI }); for (const q of HAI) R.duoi.push(duoi(K, R.root, [[q * 0.03 + 0.12, 0.64, 0.16], [q * 0.06 + 0.16, 0.46, 0.22], [q * 0.1 + 0.18, 0.26, 0.2]], [[0.03, 0.01], [0.045, 0.01], [0.04, 0.004]], 0x2a2a34, { nb: 1, k: VAI, n: 5, m: 5, u: q }));
  ong(K, R.chest, [[0.34, 1.06, 0.02], [0.14, 1.0, 0.24], [-0.12, 0.82, 0.25], [-0.24, 0.66, 0.06]], [[0.07, 0.02], [0.09, 0.022], [0.09, 0.022], [0.05, 0.02]], Q, { k: VAI, face: [0.6, 0.8, 0], n: 6, m: 10 }); for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 3.7; cham2(K, R.chest, [sin(a) * 0.23, 1.1 - cos(a) * 0.2, 0.14 + cos(a) * 0.14], 0.045, i === 6 ? S.kl : 0x6a3420, { k: KIM }); }
  const bang = A => { const v = A.v, q = A.T; K.add(A.lo, () => loft([cong(q, v, -0.3), cong(q, v, -0.16), cong(q, v, -0.06)], [0.125, 0.132, 0.12], { n: 9, m: 6, face: [1, 0, 0] }), t => sin(t * 20) > 0.2 ? C(0xf4ecd8) : C(0xc8b890), { k: VAI }); };
  bang(tay(K, R, [[0.37, 1.0, 0.04], [0.6, 0.78, 0.04], [0.48, 0.86, 0.38]], 0.108, { cang: 1.15, ban: 1.5 })); bang(tay(K, R, [[-0.37, 1.0, 0.04], [-0.6, 0.86, 0.14], [-0.4, 1.02, 0.46]], 0.108, { cang: 1.15, ban: 1.5 }));
  R.duoi.push(duoi(K, R.root, [[0, 0.56, -0.16], [0, 0.36, -0.42], [0.06, 0.34, -0.7], [0.1, 0.62, -0.86], [0.04, 0.84, -0.76]], [0.055, 0.05, 0.05, 0.05, 0.02], (t, a, n) => mix(M.col, M.soc, sm(0.2, 0.6, sin(t * 34)))));
  return xong(K, R, { danh: 'dam', rong: 0.68 });
}
function hoKiemXi(L, K) { // thân trước đồ sộ, nanh kiếm dài, giáp vàng, cờ lệnh
  const M = mau(L), S = sac({ ...L, acc: 0x3a78c0 }, 4), R = bon(K, M, { Y: 0.86, L: 0.6, ch: 0.34, wa: 0.23, hi: 0.2, gu: 0.34, mong: -0.2, lw: 1.55, lt: 1.2, vuot: 0.11, dang: 1.15, kind: 'bao', dau: [{ P: [0, 1.1, 1.0], s: 1.42, nr: 0.25, nanh: 0.36, xb: 1, vong: 0.04 }] }), P = R.HP;
  for (const q of HAI) { giapVai(K, R.root, [q * 0.31, 1.12, 0.34], [q, 0.6, 0.05], 0.27, S); giapVai(K, R.root, [q * 0.36, 0.94, 0.36], [q, 0.15, 0.1], 0.2, S); giapVai(K, R.root, [q * 0.17, 0.72, -0.36], [q, 0.6, 0], 0.2, S); for (let i = 0; i < 4; i++) gai(K, R.head, [q * 0.27, P[1] - 0.02 - i * 0.07, P[2] - 0.02], [q * 0.8, -0.35 - i * 0.2, -0.4], 0.26, 0.075, i % 2 ? M.soc : 0xffffff, { m: 4 });
    for (let i = 0; i < 3; i++) gai(K, R.root, [q * (0.34 + i * 0.03), 1.3 - i * 0.14, 0.34 - i * 0.02], [q * (0.7 + i * 0.4), 1 - i * 0.3, -0.15], 0.44 - i * 0.08, 0.06, doi(S.kl, 0xfff4cc), { k: KIM, e: [-q * 0.15, 0.25, 0] });
    const o = [q * 0.12, 1.3, 0.0], d = chuan([q * 0.55, 1, -0.35]), e = k => cong(o, d, k); gay(K, R.root, o, e(0.86), 0.018, S.kl); gai(K, R.root, e(0.84), d, 0.14, 0.03, S.kl, { k: KIM }); R.duoi.push(duoi(K, R.root, [e(0.62), them(e(0.62), [q * 0.06, -0.01, -0.2]), them(e(0.6), [q * 0.1, -0.06, -0.42]), them(e(0.58), [q * 0.18, -0.02, -0.62])], [[0.17, 0.008], [0.16, 0.008], [0.12, 0.008], 0.004], (t, a, n, p) => t < 0.1 ? S.kl : C(0x2f6ab8), { nb: 2, k: VAI, face: d, u: q, n: 6 })); }
  K.add(R.head, () => loft([[0, P[1] + 0.12, P[2] + 0.27], [0, P[1] + 0.27, P[2] + 0.12], [0, P[1] + 0.31, P[2] - 0.08]], [[0.05, 0.025], [0.14, 0.03], [0.13, 0.02]], { n: 8, m: 6 }), t => t < 0.12 || t > 0.85 ? S.kl : S.men, { k: KIM }); bi(K, R.head, [0, P[1] + 0.23, P[2] + 0.21], [0.045, 0.05, 0.03], S.E, { k: KIM, gl: 0.5 }); for (let i = 0; i < 6; i++) gai(K, R.root, [0, R.lung(0.1 - i * 0.13) - 0.02, 0.1 - i * 0.13], [0, 1, -0.6], 0.15, 0.05, S.kl, { k: KIM, m: 3 });
  R.duoi.push(duoi(K, R.root, [[0, 0.72, -0.6], [0, 0.6, -0.84], [0, 0.56, -1.08], [0, 0.76, -1.3], [0, 1.02, -1.28]], [0.07, 0.06, 0.055, 0.055, 0.02], (t, a, n) => mix(M.col, M.soc, sm(0.2, 0.6, sin(t * 34)))));
  return xong(K, R, { danh: 'can', rong: 0.72, cao: 1.42 });
}
function hoBachDe(L, K) { // thân hổ bốn chân, thân trên tướng giáp cầm kích, áo choàng, cờ lưng
  const M = mau(L), S = sac({ ...L, acc: 0x4a90d8, glow: 0x8ac8ff }, 4), GI = 0x2f5a9a, R = bon(K, M, { Y: 0.74, L: 0.52, ch: 0.24, wa: 0.19, hi: 0.2, lw: 1.2, vuot: 0.07, kind: 'bao', dau: [{ P: [0, 1.74, 0.5], s: 1.0, nr: 0.02, xb: 1 }] });
  const root = R.root, chest = K.bone(root, [0, 1.12, 0.38]); root.remove(R.head); chest.add(R.head); R.head.at = [0, 1.56, 0.42]; R.head.position.set(0, 0.44, 0.04); R.chest = chest; // đầu theo thân trên
  ong(K, root, [[0, 0.72, 0.3], [0, 0.9, 0.36], [0, 1.1, 0.38], [0, 1.34, 0.4], [0, 1.5, 0.42], [0, 1.62, 0.45]], [0.2, [0.2, 0.2], [0.165, 0.15], [0.245, 0.175], [0.2, 0.13], 0.075], M.long, { n: 14, m: 14, w: (p, t) => [root, chest, sm(0.3, 0.55, t)] });
  K.add(chest, () => loft([[0, 1.08, 0.38], [0, 1.26, 0.4], [0, 1.46, 0.41]], [[0.175, 0.16], [0.25, 0.19], [0.235, 0.165]], { n: 16, m: 10 }), (t, a, n, p) => t < 0.08 || t > 0.92 ? S.kl : sin(p[1] * 110) > 0.6 ? S.kl : C(GI), { k: KIM }); bi(K, chest, [0, 1.32, 0.59], [0.07, 0.07, 0.025], S.E, { k: KIM, gl: 0.45 });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.55; K.add(root, () => feather([sin(a) * 0.18, 1.06, 0.38 + cos(a) * 0.16], [sin(a) * 0.55, -1, cos(a) * 0.5], 0.3, 0.17, [sin(a), 0.3, cos(a)], 0), t => t > 0.8 ? S.kl : C(GI), { k: KIM }); }
  const A = tay(K, R, [[0.28, 1.44, 0.42], [0.48, 1.24, 0.42], [0.5, 1.26, 0.72]], 0.072, { ban: 1.2, vk: 2 }), B = tay(K, R, [[-0.28, 1.44, 0.42], [-0.48, 1.22, 0.4], [-0.42, 1.06, 0.62]], 0.072, { ban: 1.2 }); for (const q of HAI) { giapVai(K, chest, [q * 0.29, 1.5, 0.41], [q * 0.8, 0.7, 0], 0.15, S); giapVai(K, chest, [q * 0.34, 1.41, 0.41], [q, 0.3, 0], 0.12, S); giapVai(K, root, [q * 0.17, 0.86, -0.32], [q, 0.7, 0], 0.18, S); }
  const g = A.T; gay(K, A.vk, [g[0], 0.4, g[2]], [g[0], 2.14, g[2]], 0.024, 0x6a2a2a); luoi(K, A.vk, [[g[0], 2.1, g[2]], [g[0], 2.24, g[2]], [g[0], 2.52, g[2]]], [0.03, 0.06, 0.002], [0, 0, 1], S.sang, { day: 0.02 }); luoi(K, A.vk, [[g[0], 1.94, g[2] + 0.12], [g[0], 2.1, g[2] + 0.2], [g[0], 2.3, g[2] + 0.12]], [0.002, 0.07, 0.002], [0, 0, 1], S.sang, { day: 0.018 }); gay(K, A.vk, [g[0], 2.1, g[2]], [g[0], 2.1, g[2] + 0.16], 0.014, S.kl); for (let i = 0; i < 5; i++) gai(K, A.vk, [g[0], 2.06, g[2]], [sin(i * 1.3) * 0.6, -1, cos(i * 1.3) * 0.6], 0.2, 0.028, 0xd83a2a, { m: 3 });
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5, o = [u * 0.12, 1.36, 0.24], d = chuan([u * 0.75, 1, -0.3]), e = k => cong(o, d, k); gay(K, chest, o, e(0.86), 0.012, S.kl, KIM, { n: 4 }); K.add(chest, () => loft([e(0.44), e(0.62), e(0.82)].map(p => them(p, [0, 0, -0.1])), [[0.1, 0.006], [0.1, 0.006], [0.03, 0.006]], { n: 6, m: 5, face: [0, 0, 1] }), t => t < 0.12 ? S.kl : C(i % 2 ? 0xc83a32 : GI), { k: VAI }); }
  const v = K.bone(chest, [0, 1.44, 0.24]); R.vat = v; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.4; K.add(v, () => feather([sin(a) * 0.2, 1.46, 0.3 - cos(a) * 0.07], [sin(a) * 0.4, -0.75, -0.8], 0.86, 0.26, [sin(a) * 0.5, 0.8, -0.6], -0.08), t => t > 0.9 ? S.kl : mix(0xc83a32, 0x8a2228, t), { k: VAI }); }
  for (let i = -2; i <= 2; i++) tinhThe(K, R.head, [i * 0.07, 1.9 - Math.abs(i) * 0.012, 0.54], [i * 0.3, 1, 0], 0.24 - Math.abs(i) * 0.05, 0.03, { ...S, E: S.kl }, 0.2);
  R.duoi.push(duoi(K, root, [[0, 0.8, -0.52], [0, 0.7, -0.74], [0.04, 0.74, -0.98], [0.06, 1.0, -1.12], [0.02, 1.22, -1.02]], [0.055, 0.05, 0.048, 0.048, 0.02], (t, a, n) => mix(M.col, M.soc, sm(0.2, 0.6, sin(t * 34))))); for (const l of R.legs) for (const q of HAI) cham2(K, l.lo, [l.x * 1.08 + q * 0.07, 0.07, l.z], [0.08, 0.045, 0.09], 0xeaf4ff, { k: TRON, gl: 0.15 });
  return xong(K, R, { danh: 'dam', rong: 0.7, bonChan: 1 });
}

const h3 = (L, ds) => ds.map(([n, dung, x]) => ({ n, look: L, dung, ...x }));
export const HINH = {
  ngoctho: h3(thoL, [['Phi Nhĩ Linh Thỏ', thoPhiNhi, { co: 1.15 }], ['Ngọc Chùy Thỏ', thoBua], ['Nguyệt Cung Tiên', thoTrang]]),
  tieuho: h3(hoL, [['Hành Giả Hồ', hoHanhGia], ['Xích Diễm Hồ', hoBomLua], ['Hỏa Vân Hồ Long', hoLong, { goc: 0.75 }]]),
  hoangkhuyen: h3(khL, [['Hộ Viện Khuyển', khHoVe], ['Tam Thủ Ngao', khTamThu, { co: 1.2 }], ['Kim Cang Khuyển', khToaSen]]),
  linhmieu: h3(mieuL, [['Dạ Hành Miêu', mieuDaHanh], ['Liêm Vĩ Yêu Miêu', mieuLiem, { goc: 0.8 }], ['Nguyệt Châu Miêu', mieuTien]]),
  tuyetdiem: h3(dieuL, [['Trường Ảnh Điêu', dieuTruong, { goc: 0.9 }], ['Băng Quyền Tướng', dieuTuong], ['Hàn Vân Phi Điêu', dieuPhi]]),
  bachlang: h3(langL, [['Tuyết Đao Lang', langDao], ['Vạn Kiếm Cự Lang', langKiem], ['Thiên Dực Lang', langThan]]),
  xichlang: h3(xichL, [['Song Đầu Lang', xichSongDau], ['Viêm Ngục Tướng', xichNgucTuong], ['Nhật Luân Tôn', xichNhatLuan]]),
  hanbangho: h3(bangL, [['Tuyết Vũ Hồ Cơ', bangVu], ['Băng Câu Vĩ Hồ', bangCauVi, { goc: 0.8 }], ['Huyền Băng Hậu', bangHau]]),
  cuuvi: h3(cuuL, [['Hoa Tán Hồ Nương', cuuHoaTan], ['Cửu Vĩ Thiên Ma', cuuThienMa], ['Thái Âm Thiên Hồ', cuuThaiAm]]),
  tuanhho: h3(anhL, [['U Đăng Hồn Hồ', anhDen], ['Đoạt Hồn Liêm Hồ', anhLiem], ['Mộng Điệp Hồ', anhDiep]]),
  lietdiem: h3(baoL, [['Lôi Cung Báo Vệ', baoCung], ['Lục Túc Lôi Báo', baoLucTuc], ['Lôi Cổ Thần Báo', baoLoiThan]]),
  bachho: h3(hoTL, [['Phục Ma Quyền Hổ', hoQuyen], ['Kiếm Xỉ Hổ Vương', hoKiemXi], ['Tây Cực Bạch Đế', hoBachDe]]),
};
