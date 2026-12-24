// Vân Kiếm Lục — hình tiến hóa của linh thú, nhóm B: rùa, gấu, sư tử, hươu, kỳ lân, bạch trạch, mộc tinh, vượn. Mỗi loài ba hình: cam, đỏ, vàng (xem PET.md)
// Cả nhóm dùng chung một bộ khớp (r): mỗi hình chỉ khai hình khối và cho biết đâu là chân, tay, cánh, đuôi, vòng; hàm xong() lo mọi chuyển động.
import { TO } from './linhthu.js';
const { THREE, TAU, DA, TRON, KIM, LONG, VU, VAY, cl, sm, C, mix, dark, OCT, loft, headP, headG, plate, feather, eye, flame, cong, chuan, cheo, huong } = TO;
const NHO = () => new THREE.SphereGeometry(1,7,4), VUA = () => new THREE.SphereGeometry(1,9,6), CAU = () => new THREE.SphereGeometry(1,10,7);
const { sin, cos } = Math, VAI = 1, PI = Math.PI, HAI = [-1,1], NAM = [PI / 2,0,0]; // NAM: vòng nằm ngang
const g = (s, p) => [p[0] * s, p[1], p[2]], nua = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], tru = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const o3 = (e, x, y, z) => [e[0] + x, e[1] + y, e[2] + z], tr3 = (a, R, y) => [sin(a) * R, y, cos(a) * R]; // điểm dời từ e; điểm trên vòng tròn nằm
const bam = (a, b = 0, c = 0) => { const x = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); }; // số "ngẫu nhiên" cố định theo vị trí

// ---------- bộ khớp ----------
const mo = (L, K, p) => { const r = { K, L, chan: [], tay: [], duoi: [], canh: [], quay: [], dua: [] }; r.root = K.bone(null, p); return r; };
/** vỏ của mọi hình: mở bộ khớp ở p rồi vẽ; b: xương gốc, c và acc: màu thân, màu điểm */
const D = (p, ve) => (L, K) => { const r = mo(L, K, p); return ve(r, L, K, r.root, C(L.body), C(L.acc)); };
/** gắn chuyển động. o: h, r (chiều cao, bán kính), bay: biên độ trôi, bon: nửa thân dài nếu đi bốn chân, nhip, nga */
function xong(r, o) {
  const { K, root, chest, head } = r, y0 = root.position.y, bay = o.bay || 0, bon = o.bon || 0, nd = o.nd ?? 1;
  return K.end({
    height: o.h, radius: o.r, flyer: !!o.flyer,
    anim(st, t, dt, sp) {
      const a = Math.min(1, sp / 2.5), c = t * ((o.nhip || 4) + sp * 1.3), p = cl(st.p || 0), atk = st.mode === 'atk', q = st.mode === 'cast' ? 0.88 + 0.12 * sin(t * 7) : 0;
      const w = atk ? sm(0,0.2, p) * (1 - sm(0.24,0.4, p)) : 0, h = atk ? sm(0.24,0.4, p) * (1 - sm(0.52,1, p)) : 0, br = sin(t * 1.9);
      const cx = bon ? -(w * 0.34 + q * 0.12) + h * 0.16 : bay ? a * 0.16 - w * 0.12 + h * 0.2 : 0;
      root.rotation.x = cx; root.position.y = y0 + (bay ? sin(t * 1.6) * bay + q * bay * 1.6 : Math.abs(sin(c)) * 0.035 * a + br * 0.004) + bon * Math.abs(sin(cx)); root.position.z = h * 0.32 - w * 0.08;
      if (bay) root.rotation.z = sin(t * 1.1) * 0.025;
      if (chest) { chest.rotation.x = br * 0.018 + a * (bay ? 0 : o.nga ?? 0.12) - w * 0.16 + h * 0.26 - q * 0.1; chest.rotation.y = (h * 0.4 - w * 0.35) * (o.van ?? 1); }
      if (head) { head.rotation.x = sin(t * 0.9) * 0.04 - (chest && !bay ? a * 0.1 : 0) - w * 0.12 + h * (bon ? -0.2 : 0.02) - q * 0.12; head.rotation.y = sin(t * 0.6) * 0.22 * nd * (1 - a) * (1 - w) * (1 - h) - (chest && atk ? chest.rotation.y * 0.8 : 0); head.rotation.z = sin(t * 0.43 + 1) * 0.045 * nd; }
      for (const l of r.chan) { const f = c + l.ph; l.u.rotation.x = sin(f) * l.am * a - (l.f ? w * 0.75 + q * 0.2 : 0) + (l.f || !bon ? 0 : -cx * 0.8); l.lo.rotation.x = Math.max(0, -cos(f)) * l.kn * a + (l.f ? w * 1.1 + q * 0.3 : 0); }
      for (const l of r.tay) { const d = l.danh; l.u.rotation.x = sin(c + l.ph) * 0.5 * a * l.di + sin(t * 1.9 + l.ph) * 0.03 - w * 1.5 * d + h * 0.55 * d - q * l.cx; l.u.rotation.z = l.s * (sin(t * 1.4 + l.ph) * 0.025 + q * l.cz + w * 0.15 * d); l.lo.rotation.x = -a * 0.25 * l.di - w * 0.5 * d + h * 0.25 * d; }
      r.duoi.forEach((d, i) => d.b.forEach((b, k) => { const x = t * (d.v || 2.3) - k * 0.85 + i * 0.9; b.rotation.y = sin(x) * d.am; b.rotation.x = sin(x * 0.7 + 1) * d.am * 0.45 - (k ? 0 : a * (d.a || 0)); if (d.z) b.rotation.z = sin(x * 0.8) * d.z; }));
      for (const v of r.canh) { const x = t * v.v * (1 + a * 0.5 + (atk ? 0.6 : 0)) + v.ph, f = sin(x) * v.am * (1 + a * 0.6) - w * 0.25 + h * 0.4 + q * 0.18; v.a.rotation.z = v.s * f; v.a.rotation.y = v.s * (sin(x - 0.4) * v.am * 0.35 + a * 0.25); if (v.b) v.b.rotation.z = v.s * sin(x - 0.8) * v.am * 0.8; }
      for (const v of r.quay) v.b.rotation[v.ax || 'z'] = t * v.v * (1 + 0) + (v.ph || 0);
      for (const v of r.dua) v.b.rotation[v.ax || 'x'] = sin(t * (v.v || 1.6) + (v.ph || 0)) * v.am + (v.a || 0) * a;
    },
  });
}

// ---------- màu và khối dùng chung ----------
const da2 = (c, soft, l = 0.74) => (t, a, n) => mix(mix(c, dark(c, l), sm(0.2,1, n[1] * 0.6 - n[2] * 0.7)), soft, sm(0.35,0.95, n[2] * 0.9 - n[1] * 0.35)); // thân đứng: lưng sậm, bụng nhạt
const da4 = (c, soft, l = 0.76) => (t, a, n) => mix(mix(c, dark(c, l), sm(0.35,1, n[1]) * 0.8), soft, sm(0.15,-0.75, n[1])); // thân bốn chân
const voCay = (c, l = 0.55) => (t, a, n, p) => mix(c, dark(c, l), sm(0.1,0.9, sin(Math.atan2(p[0], p[2]) * 9 + p[1] * 8 + p[2] * 5)) * 0.75);
const daNui = (c, moc) => (t, a, n, p) => mix(mix(c, dark(c, 0.7), bam(Math.round(n[0] * 9), Math.round(n[1] * 9), Math.round(n[2] * 9)) * 0.8), moc || c, moc ? sm(0.45,0.85, n[1]) * 0.8 : 0);
const tuft = (K, b, o, d, l, w, c, x = {}) => K.add(b, () => loft([o, [o[0] + d[0] * l * 0.5, o[1] + d[1] * l * 0.5 + (x.up || 0) * l * 0.1, o[2] + d[2] * l * 0.5], cong(o, d, l)], [[w * 0.8, w * 0.5], [w, w * 0.55], w * 0.05], { n: 5, m: 3 }), c, x); // chùm lông nhọn
const dai = (a, b, x = 0.1, y = 0.9) => t => mix(a, b, sm(x, y, t));
const vuong = (P, J, E) => { const a = chuan(tru(J, P)), b = chuan(tru(E, J)), c = cheo(a, b); return Math.hypot(...c) > 0.15 ? chuan(c) : Math.abs(a[0]) < 0.8 ? [1,0,0] : [0,0,1]; }; // hướng ngang không trùng trục chi
/** ống bất kỳ */
const ong = (K, b, pts, rr, col, x = {}) => K.add(b, () => loft(pts, rr, { n: x.n || 7, m: x.m || (pts.length - 1) * 3, face: x.face || vuong(pts[0], pts[pts.length >> 1], pts.at(-1)), fur: x.fur || 0 }), col, { k: x.k ?? TRON, gl: x.gl, ao: x.ao, w: x.w });
const cau = (K, b, p, s, col, x = {}) => K.add(b, x.nho ? NHO : x.vua ? VUA : CAU, col, { k: x.k ?? TRON, gl: x.gl, ao: x.ao, p, s, r: x.r });
const gai = (K, b, p, d, l, w, col, x = {}) => { d = chuan(d); const e = cong(p, d, l), u = x.cong || [0,0,0]; ong(K, b, [cong(p, d, -w * 0.6), nua(p, e, 0.45), cong(e, u, l)], [w, w * 0.72,0.002], col, { n: 5, m: 4, k: KIM, ...x }); }; // sừng, gai, vuốt
const tt = (K, b, p, d, l, w, c0, c1, gl = 0.3) => { d = chuan(d); K.add(b, OCT, (t, a, n, q) => mix(c0, c1, sm(0, l, (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2])), { k: KIM, gl, p: cong(p, d, l * 0.36), s: [w, l * 0.64, w], r: huong([0,1,0], d) }); }; // tinh thể
const vt = (K, b, p, R, th, col, x = {}) => K.add(b, () => new THREE.TorusGeometry(1, th / Math.max(...[].concat(R)), x.n || 5, x.m || 22, x.cung || TAU), col, { k: x.k ?? KIM, gl: x.gl, p, s: Array.isArray(R) ? [R[0], R[1], Math.max(...R)] : R, r: x.r }); // vòng, mặt nhìn ra trước
const hon = (K, b, p, s, col, sd = 1) => K.add(b, () => { const G = new THREE.IcosahedronGeometry(1,1), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.82 + 0.34 * bam(Math.round(x * 50) + sd, Math.round(y * 50), Math.round(z * 50)); P.setXYZ(i, x * k, y * k, z * k); } G.computeVertexNormals(); return G; }, col, { k: TRON, p, s, r: [sd, sd * 2,0] }); // hòn đá
const chop = (K, b, p, rr, h, c, moc, tuyet, sd = 1) => K.add(b, () => { const G = new THREE.CylinderGeometry(0.03,1,1,8,5, true).toNonIndexed(), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.round((Math.atan2(z, x) + PI) / TAU * 8) % 8, k = 0.72 + 0.5 * bam(a + sd * 9, Math.round(y * 5)); P.setXYZ(i, x * k, y + (Math.abs(y) < 0.45 ? 0.07 * (bam(a, sd, y) - 0.5) : 0), z * k); } G.computeVertexNormals(); return G; }, (t, a, n, q) => { const y = (q[1] - p[1]) / h; return mix(mix(moc, daNui(c)(t, a, n, q), sm(0.05,0.45, y + n[1] * -0.2)), tuyet, sm(0.62,0.72, y)); }, { k: TRON, p: [p[0], p[1] + h / 2, p[2]], s: [rr, h, rr] }); // ngọn núi
/** chi hai đoạn: gốc P, khớp J, cuối E */
function chi(r, cha, P, J, E, rr, col, x = {}) {
  const K = r.K, u = K.bone(cha, P), lo = K.bone(u, J), [r0, r1, r2] = rr, th = x.bap ?? 1.12;
  K.add(u, () => loft([P, nua(P, J), J, nua(J, E), E, cong(E, chuan(tru(E, J)), 0.02)], [r0, Math.max(r0, r1) * th, r1, Math.max(r1, r2) * (x.bap2 ?? 1.02), r2, r2 * 0.4], { n: x.n || 8, m: x.m || 11, face: vuong(P, J, E), fur: x.fur || 0 }), col, { k: x.k ?? LONG, gl: x.gl, w: (p, t) => [u, lo, sm(0.32,0.5, t)] });
  return { u, lo, E, J, P };
}
/** chân. kieu: banh (thú), guoc (móng guốc), tru (cột, rùa), ung (hài giáp). x.f: chân trước, x.ph: pha */
function chan(r, s, P, J, A, rr, col, x = {}) {
  const K = r.K, o = chi(r, x.cha || r.root, g(s, P), g(s, J), g(s, A), rr, col, x), E = o.E, w = rr[2], c = x.mau || col, kl = x.k ?? LONG, b = o.lo, zt = E[2];
  if (x.kieu === 'guoc') K.add(b, () => new THREE.CylinderGeometry(w * 0.95, w * 1.5, E[1] + 0.02,9), x.mong || 0x5a4a44, { k: KIM, p: [E[0], (E[1] + 0.02) / 2, zt + 0.02], r: [-0.06,0,0] });
  else if (x.kieu === 'tru') { cau(K, b, [E[0], 0.06, zt + 0.02], [w * 1.25,0.065, w * 1.35], c, { k: kl }); for (const i of [-1,0,1]) cau(K, b, [E[0] + i * w * 0.7,0.035, zt + w * (1.25 - Math.abs(i) * 0.2)], [w * 0.28,0.032, w * 0.4], x.mong || 0xe0d4b0, { nho: 1 }); }
  else if (x.kieu === 'ung') { cau(K, b, [E[0], 0.07, zt + w * 0.7], [w * 1.15,0.075, w * 2], c, { k: KIM }); vt(K, b, [E[0], E[1] + 0.03, zt], [w * 1.2, w * 1.2], 0.02, x.mong || c, { r: NAM, m: 12 }); }
  else { const y0 = x.kieu === 'khong' ? E[1] - w * 0.5 : 0; cau(K, b, [E[0], y0 + w * 0.62, zt + w * 0.6], [w * 1.25, w * 0.66, w * 1.7], c, { k: kl }); for (const i of [-1,0,1]) { cau(K, b, [E[0] + i * w * 0.72, y0 + w * 0.42, zt + w * (2 - Math.abs(i) * 0.25)], [w * 0.42, w * 0.44, w * 0.55], c, { k: kl, nho: 1 }); if (x.mong) gai(K, b, [E[0] + i * w * 0.75, y0 + w * 0.4, zt + w * (2.35 - Math.abs(i) * 0.25)], [i * 0.15,-0.35,1], w * 0.75, w * 0.2, x.mong, { n: 5, m: 3 }); } }
  r.chan.push({ u: o.u, lo: o.lo, f: x.f, ph: x.ph ?? (s > 0 ? 0 : PI), kn: x.kn ?? 0.9, am: x.am ?? 0.55 }); return o;
}
/** tay. x.tay: cỡ bàn tay, x.vuot: màu vuốt, x.danh: mức vung khi đánh, x.di: mức vung khi đi */
function tay(r, s, P, J, E, rr, col, x = {}) {
  const K = r.K, o = chi(r, x.cha || r.chest || r.root, g(s, P), g(s, J), g(s, E), rr, col, x), h = x.tay ?? rr[2] * 1.15, d = chuan(tru(o.E, o.J)), p = cong(o.E, d, h * 0.6), c = x.mau || col, kt = x.kt ?? (x.k ?? LONG);
  if (h) { cau(K, o.lo, p, [h, h * 1.02, h], c, { k: kt, vua: 1 }); const f = vuong(o.P, o.J, o.E), sd = Math.abs(d[1]) > 0.7 ? [0,0,1] : [0,1,0], up = Math.abs(d[1]) > 0.7 ? [1,0,0] : [0,0,1]; for (let i = 0, m = x.ng || 4; i < m; i++) { const v = (i - (m - 1) / 2) * h * 2 / m, q = [p[0] + sd[0] * v + d[0] * h * 0.75, p[1] + sd[1] * v + d[1] * h * 0.75, p[2] + sd[2] * v + d[2] * h * 0.75]; cau(K, o.lo, q, h * 0.33, c, { k: kt, nho: 1 }); if (x.vuot) gai(K, o.lo, cong(q, d, h * 0.2), [d[0] - s * 0.25, d[1], d[2] + 0.2], h * (x.dv || 0.75), h * 0.17, x.vuot, { n: 5, m: 3 }); } }
  r.tay.push({ u: o.u, lo: o.lo, s, ph: x.ph ?? (s > 0 ? PI : 0), danh: x.danh ?? (s > 0 ? 1 : 0.45), di: x.di ?? 1, cx: x.cx ?? (x.di <= 0.3 ? 0.4 : 1.1), cz: x.cz ?? 0.35 }); o.H = p; return o;
}
/** thân đứng liền cổ. o: hy (hông), ey (eo), vy (ngực), dau [y, z]; hong, eo, nguc: [ngang, dày]; co; z: ngực đưa ra trước */
function than(r, o, col, x = {}) {
  const K = r.K, z = o.z || 0, hy = o.hy, ey = o.ey ?? (hy + o.vy) / 2, [dy, dz] = o.dau; r.chest = K.bone(r.root, [0, ey - 0.05, z * 0.3]); r.head = K.bone(r.chest, [0, dy - 0.06, dz - 0.03]);
  K.add(r.chest, () => loft([[0, hy - 0.16,0], [0, hy, 0], [0, ey, z * 0.4], [0, o.vy, z], [0, o.vy + (dy - o.vy) * 0.45, z + (dz - z) * 0.25], [0, dy - 0.02, dz - 0.02]], [[o.hong[0] * 0.5, o.hong[1] * 0.6], o.hong, o.eo, o.nguc, [o.nguc[0] * 0.66, o.nguc[1] * 0.72], o.co], { n: x.n || 15, m: x.m || 17, fur: x.fur || 0 }), col, { k: x.k ?? LONG, w: (p, t) => t < 0.6 ? [r.root, r.chest, sm(0.2,0.42, t)] : [r.chest, r.head, sm(0.82,1, t)] });
}
/** thân bốn chân nằm ngang. o: Y, Z (nửa dài), hong, eo, nguc (bán kính), co: các điểm cổ, cr: bán kính cổ; xương đầu ở điểm cổ cuối */
function thanNgang(r, o, col, x = {}) {
  const K = r.K, { Y, Z } = o, e = o.co.at(-1); r.head = K.bone(r.root, [0, e[1] - 0.03, e[2] - 0.05]); const P = [[0, Y + 0.03, -Z - 0.08], [0, Y + 0.04, -Z], [0, Y + 0.02, -Z * 0.55], [0, Y, 0], [0, Y, Z * 0.55], ...o.co], n = P.length;
  K.add(r.root, () => loft(P, [0.02, o.hong * 0.74, [o.hong, o.hong * 1.04], o.eo, [o.nguc, o.nguc * 1.06], ...o.cr], { n: x.n || 15, m: x.m || 24, fur: x.fur || 0 }), col, { k: x.k ?? LONG, w: (p, t) => [r.root, r.head, sm(1 - 1.6 / n, 1 - 0.3 / n, t)] });
}
/** đuôi hoặc dải: ba xương */
function duoi(r, cha, P, rr, col, x = {}) {
  const K = r.K, m = P.length - 1, b = []; let pr = cha; for (const i of [0, Math.max(1, Math.round(m * 0.35)), Math.max(2, Math.round(m * 0.7))]) b.push(pr = K.bone(pr, P[i].slice())); const k1 = Math.round(m * 0.35) / m, k2 = Math.round(m * 0.7) / m;
  K.add(cha, () => loft(P, rr, { n: x.n || 7, m: x.m || 14, face: x.face || [1,0,0], fur: x.fur || 0, seed: P[1][0] }), col, { k: x.k ?? LONG, gl: x.gl, ao: x.ao, w: (p, t) => t < k1 ? [cha, b[0], sm(0, k1 * 0.5, t)] : t < k2 ? [b[0], b[1], sm(k1 * 0.7, k1 * 1.35, t)] : [b[1], b[2], sm(k2 * 0.85, k2 * 1.15, t)] });
  const d = { b, am: x.am ?? 0.16, v: x.v, a: x.a ?? 0.1, z: x.z, e: P.at(-1) }; r.duoi.push(d); return d;
}
/** cánh lông hai khớp ở lưng. A gốc, B khuỷu, D đầu cánh; d0, d1: hướng lông ở đầu và gốc; l dài, w rộng, n số lông */
function canhL(r, cha, s, A, B, D, o) {
  const K = r.K, [a, b, d] = [A, B, D].map(p => g(s, p)), b1 = K.bone(cha, a), b2 = K.bone(b1, b), k = o.k ?? VU, up = o.up || [0,0.25,1], c0 = o.c0, c1 = o.c1, gl = o.gl || 0, d0 = g(s, chuan(o.d0)), d1 = g(s, chuan(o.d1)), l = o.l, w = o.w, rr = o.rr || 0.05;
  ong(K, b1, [a, nua(a, b), b], [rr, rr * 1.1, rr * 0.85], c0, { k, n: 7, m: 6 }); ong(K, b2, [b, nua(b, d), d], [rr * 0.85, rr * 0.6, rr * 0.2], c0, { k, n: 6, m: 5 });
  const at = q => q < 0.45 ? nua(a, b, q / 0.45) : nua(b, d, (q - 0.45) / 0.55), n = o.n || 12;
  for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) { const q = 0.06 + (i + h * 0.5) / n * 0.93, p = at(q), v = nua(d1, d0, q * q * 0.6 + q * 0.4), L = l * (o.f ? o.f(q) : 0.7 + 0.35 * sin(q * 2.4)) * (h ? 0.46 : 1); K.add(q < 0.45 ? b1 : b2, () => feather([p[0], p[1], p[2] + (h ? 0.022 : -0.004 * i)], v, L, w * (h ? 0.95 : 1), up, o.uon ?? 0.04), h ? dai(c0, mix(c0, c1,0.45), 0.2,1) : dai(c0, c1,0.3,0.8), { k, gl }); }
  r.canh.push({ a: b1, b: b2, s, am: o.am ?? 0.14, v: o.v ?? 2.2, ph: o.ph || 0 }); return { b1, b2 };
}
/** áo dài hoặc váy: tà uốn nếp. Trả về hai xương để đuôi áo đong đưa */
function ao(r, y0, y1, r0, r1, col, x = {}) {
  const K = r.K, z = x.z || 0, zb = x.zb ?? -0.05, ym = y0 + (y1 - y0) * 0.4, b1 = K.bone(r.root, [0, y0, z]), b2 = K.bone(b1, [0, ym, z]), N = x.N || 9, n = 36, m = 9;
  K.add(b1, () => { const pos = [], uv = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const k = j / m, a = i / n * TAU, e = Math.pow(k, x.mu || 0.85), f = 1 + (x.nep ?? 0.09) * k * sin(a * N), R = [r0[0] + (r1[0] - r0[0]) * e, r0[1] + (r1[1] - r0[1]) * e]; pos.push(sin(a) * R[0] * f, y0 + (y1 - y0) * k + (x.rang || 0) * k * k * cos(a * N), z + (zb - z) * k * k + cos(a) * R[1] * f); uv.push(i / n, k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals(); return G; }, col, { k: x.k ?? VAI, gl: x.gl, w: (p, t) => [b1, b2, sm(0.25,0.7, t)] });
  r.dua.push({ b: b1, am: 0.025, a: x.a ?? 0.12, v: 1.5 }, { b: b2, am: 0.05, a: x.a2 ?? 0.2, v: 1.5, ph: -0.8 }, { b: b2, ax: 'z', am: 0.04, v: 1.1 }); return [b1, b2];
}
/** mắt gọn cho đầu rắn và đầu phụ */
const matNho = (K, b, P, q, s, iris, slit) => { const d = [s * 0.75,0,0.66]; cau(K, b, P, q * 1.15,0x140f16, { nho: 1, ao: 0 }); cau(K, b, cong(P, d, q * 0.3), q * 0.95, iris, { nho: 1, gl: 0.7, ao: 0 }); cau(K, b, cong(P, d, q * 0.75), [q * (slit ? 0.2 : 0.42), q * 0.62, q * 0.5], 0x0a080c, { nho: 1, ao: 0, r: [0, s * 0.85,0] }); };
/** đầu. H: khối đầu; o: col, mat (màu mõm), e: [x, y, z, cỡ mắt], iris, mo: mỏ rùa, may: màu lông mày, nanh, tai: tron | nhon | dai | la */
function dau(r, HP, H, o, b = r.head) {
  const K = r.K, k = o.k ?? LONG, col = C(o.col), mat = o.mat ?? mix(col, 0xfff0dc, 0.45), hp = (x, y, z) => { const q = 1 / Math.hypot(x, y, z), h = headP(H, x * q, y * q, z * q); return [HP[0] + h[0], HP[1] + h[1], HP[2] + h[2]]; }, [ex, ey, ez, er] = o.e || [0.48,0.2,0.83,0.034];
  K.add(b, () => headG(H, o.net || 16, o.net ? 9 : 12), (t, a, n, p) => { const y = (p[1] - HP[1]) / H.h; return mix(mix(col, dark(col, 0.75), sm(0.4,1, n[1]) * 0.6), mat, Math.max(sm(0.25,0.7, t), sm(-0.12,-0.5, y) * sm(-0.1,0.08, p[2] - HP[2]))); }, { k, p: HP });
  for (const s of HAI) { const P = hp(ex * s, ey, ez); if (o.net) matNho(K, b, P, er, s * 0.75, o.iris); else eye(K, b, P, er, s * Math.atan2(ex, ez) * 0.86, o.iris, { gl: o.gl ?? 0.4, slit: o.slit }); if (o.may) ong(K, b, [[P[0] - s * er * 0.95, P[1] + er * 0.6, P[2] + er * 0.7], [P[0] + s * er * 0.2, P[1] + er * 1.35, P[2] + er * 0.45], [P[0] + s * er * 1.25, P[1] + er * 1.75, P[2] - er * 0.75]], [er * 0.2, er * 0.42,0.003], o.may, { n: 5, m: 5, k, face: [0,1,0] }); }
  const N = hp(0, H.sy / H.h * 0.2,1);
  if (o.mo) ong(K, b, [[HP[0], HP[1] + H.sy * 0.3, HP[2] + H.d * 0.8], [HP[0], HP[1] + H.sy * 0.8, HP[2] + H.d + H.sn * 0.9], [HP[0], HP[1] + H.sy * 0.8 - H.h * 0.5, HP[2] + H.d + H.sn * 1.08]], [[H.w * 0.42, H.h * 0.38], [H.w * 0.28, H.h * 0.26], 0.002], o.mo, { n: 8, m: 6, k: KIM, face: [1,0,0] });
  else { const nw = H.sw * 0.56 + 0.006; cau(K, b, [N[0], N[1] + H.sh * 0.42, N[2] - 0.004], [nw, nw * 0.72, nw * 0.7], o.mui ?? 0x1c1618, { k: KIM, ao: 0, vua: 1 }); for (const s of HAI) { ong(K, b, [[N[0], N[1] - H.sh * 0.12, N[2] + 0.001], [N[0] + s * H.sw * 0.4, N[1] - H.sh * 0.5, N[2] - 0.012], [N[0] + s * H.sw * 0.95, N[1] - H.sh * 0.32, N[2] - 0.05]], [0.004,0.006,0.002], 0x3a2226, { n: 4, m: 5, face: [0,1,0], ao: 0 }); if (o.nanh) gai(K, b, [N[0] + s * H.sw * 0.62, N[1] - H.sh * 0.4, N[2] - 0.035], [s * 0.1, o.nanh < 0 ? 1 : -1,0.15], Math.abs(o.nanh), 0.013,0xfff8ea, { n: 5, m: 3, k: TRON }); } }
  const T = o.tai, tc = o.ctai ?? dark(col, 0.85), tr = o.ctrong ?? mix(col, 0x2a1a18,0.4);
  if (T) for (const s of HAI) {
    if (T === 'tron') { const p = [HP[0] + s * H.w * 0.74, HP[1] + H.h * 0.74, HP[2] - 0.02], q = H.w * 0.33; cau(K, b, p, [q, q * 1.05, q * 0.55], tc, { k, vua: 1, nho: o.net, r: [0, s * 0.3,0] }); cau(K, b, [p[0], p[1], p[2] + q * 0.32], [q * 0.65, q * 0.68, q * 0.34], tr, { k: DA, nho: 1, r: [0, s * 0.3,0] }); }
    else { const l = o.ltai || H.w, d = chuan(T === 'nhon' ? [s * 0.35,1,-0.05] : T === 'la' ? [s, 0.1,-0.25] : [s, 0.55,-0.15]), p = [HP[0] + s * H.w * 0.62, HP[1] + H.h * 0.62, HP[2] - 0.03], w = l * 0.27, P = [cong(p, d, -0.02), cong(p, d, l * 0.45), cong(p, d, l)]; ong(K, b, P, [[w * 0.8, w * 0.45], [w, w * 0.4], 0.003], dai(col, tc, 0.5,0.9), { k, n: 7, m: 6, face: [d[1], -d[0], 0] }); ong(K, b, P.map((q, i) => [q[0], q[1], q[2] + (i === 2 ? 0 : w * 0.26)]), [[w * 0.45, w * 0.25], [w * 0.6, w * 0.25], 0.002], tr, { k: DA, n: 6, m: 5, face: [d[1], -d[0], 0] }); }
  }
  return hp;
}
const QUY = f => ({ w: 0.155 * f, h: 0.14 * f, d: 0.165 * f, sn: 0.08 * f, sw: 0.06 * f, sh: 0.055 * f, sy: -0.034 * f, ck: 0.05 }), GAU = f => ({ w: 0.22 * f, h: 0.2 * f, d: 0.19 * f, sn: 0.12 * f, sw: 0.075 * f, sh: 0.062 * f, sy: -0.06 * f, ck: 0.16 }), SU = f => ({ w: 0.2 * f, h: 0.195 * f, d: 0.18 * f, sn: 0.12 * f, sw: 0.08 * f, sh: 0.066 * f, sy: -0.055 * f, ck: 0.1 }), LOC = f => ({ w: 0.14 * f, h: 0.14 * f, d: 0.16 * f, sn: 0.17 * f, sw: 0.042 * f, sh: 0.04 * f, sy: -0.05 * f, ck: 0.05 }), LAN = f => ({ w: 0.165 * f, h: 0.165 * f, d: 0.175 * f, sn: 0.19 * f, sw: 0.062 * f, sh: 0.054 * f, sy: -0.045 * f, ck: 0.12 }), VUON = f => ({ w: 0.18 * f, h: 0.185 * f, d: 0.165 * f, sn: 0.07 * f, sw: 0.075 * f, sh: 0.06 * f, sy: -0.07 * f, ck: 0.12 });
const eQ = f => [0.62,0.24,0.72,0.038 * f], eG = f => [0.46,0.18,0.84,0.034 * f], eS = f => [0.46,0.2,0.83,0.038 * f], eL = f => [0.62,0.16,0.7,0.045 * f], eK = f => [0.52,0.2,0.78,0.038 * f];
/** mai rùa. rx: xoay quanh trục ngang (0: nằm trên lưng, -PI/2: đeo sau lưng) */
function mai(K, b, p, R, rx, sh, vien, gl = 0) {
  const r = [rx, 0,0], k = { k: KIM, p, r }, c = i => (t, a, n) => mix(dark(sh, 0.85 + 0.12 * (i % 3)), vien, sm(0.8,1, rx ? -n[2] : n[1]) * 0.35);
  K.add(b, () => new THREE.SphereGeometry(1,20,7,0, TAU, 0, PI / 2), mix(sh, vien, gl ? 1 : 0.4), { k: TRON, gl, p, r, s: R }); for (const i of [0,1]) K.add(b, () => plate(i * PI, (i + 1) * PI, 0,0.38, R), c(i), k); for (let i = 0; i < 6; i++) K.add(b, () => plate((i - 0.5) / 6 * TAU, (i + 0.5) / 6 * TAU, 0.38,0.94, R, 0.05), c(i), k); for (let i = 0; i < 10; i++) K.add(b, () => plate((i - 0.5) / 10 * TAU, (i + 0.5) / 10 * TAU, 0.94,1.42, R, 0.035), c(i + 1), k);
  K.add(b, () => new THREE.TorusGeometry(1,0.075,6,26).rotateX(PI / 2), mix(sh, vien, 0.6), { k: KIM, p, r, s: [R[0] * 1.02,0.55, R[2] * 1.02] });
  if (rx) K.add(b, () => new THREE.CircleGeometry(1, 20), (t, a, n, q) => mix(vien, sh, sm(0.95,0.75, Math.hypot((q[0] - p[0]) / R[0], (q[1] - p[1]) / R[2]))), { k: KIM, p: [p[0], p[1], p[2] + 0.012], s: [R[0], R[2], 1] }); // yếm che lòng mai
}
/** gạc phân nhánh: thân P, nhánh [vị trí trên thân, hướng, dài] */
function gac(K, b, s, P, w, nh, col, gl = 0.25) { P = P.map(p => g(s, p)); const m = P.length - 1, at = k => { const i = Math.min(m - 1, Math.floor(k * m)); return nua(P[i], P[i + 1], k * m - i); }, c = t => mix(col, 0xffffff, t * 0.5); ong(K, b, P, P.map((_, i) => i === m ? 0.002 : w * (1 - i / m * 0.55)), c, { n: 6, k: KIM, gl }); for (const [k, d, l] of nh) gai(K, b, at(k), g(s, d), l, w * (0.8 - k * 0.3), c, { gl, cong: [0,0.18,0] }); }
/** giáp vai tròn có viền */
const giapVai = (K, b, p, R, c, kl, r) => { K.add(b, () => new THREE.SphereGeometry(1,11,4,0, TAU, 0, PI * 0.52), c, { k: KIM, p, s: R, r }); K.add(b, () => new THREE.TorusGeometry(1,0.09,4,14).rotateX(PI / 2), kl, { k: KIM, p, s: [R[0], R[1] * 0.9, R[2]], r }); };
/** giáp ôm thân: ống hở có viền trên dưới */
const giapThan = (K, b, P, rr, c, kl) => K.add(b, () => loft(P, rr, { n: 16, m: 10 }), (t, a, n) => t < 0.12 || t > 0.88 ? C(kl) : mix(c, dark(c, 0.7), sm(0.2,0.95, Math.abs(n[0]))), { k: KIM });
const tam = (K, b, p, d, l, w, c, kl, up = [0,0,1]) => K.add(b, () => feather(p, d, l, w, up, -0.02), t => t < 0.12 || t > 0.86 ? C(kl) : C(c), { k: KIM }); // tấm giáp che hông
const luoi = (K, b, P, rr, c0, c1, gl = 0.12, face) => K.add(b, () => loft(P, rr, { n: 4, m: (P.length - 1) * 3, face: face || [1,0,0] }), dai(c0, c1,0,1), { k: KIM, gl }); // lưỡi binh khí: tiết diện thoi
const may = (K, b, p, R, n, c, c2, gl = 0.12, sd = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + sd, q = 0.75 + 0.4 * bam(i, sd); cau(K, b, [p[0] + cos(a) * R * 0.72, p[1] + (i % 2) * 0.03, p[2] + sin(a) * R * 0.62], [R * 0.42 * q, R * 0.24 * q, R * 0.38 * q], (t, x, m) => mix(c2, c, sm(-0.6,0.5, m[1])), { gl, ao: 0, vua: 1 }); } };
const ngoiSen = (K, b, y, x, z, w, col, k = LONG) => { for (const s of HAI) { ong(K, b, [[s * x * 0.45, y + 0.04,-0.02], [s * x, y, z * 0.55], [s * x * 0.72, y - 0.05, z * 0.95], [-s * x * 0.12, y - 0.07, z]], [w * 0.95, w * 1.1, w * 0.85, w * 0.55], col, { k, n: 9, m: 12, face: [0,1,0] }); } }; // hai chân xếp bằng

export const HINH = {};

// ======================================================================
// THẠCH QUY: rùa cõng núi · tướng đá · tôn giả núi bốn tay
// ======================================================================
const DAT = { body: 0x8a8578, acc: 0x5f8a4a, glow: 0xb8e070 };
HINH.thachquy = [
  { n: 'Cõng Sơn Quy', co: 1.15, look: DAT, dung: D([0,0.86,0], (r, L, K, b, c, acc) => {
    const sk = da4(c, mix(c, 0xe8dcc0,0.4)), moc = acc, da = C(0x77726a);
    thanNgang(r, { Y: 0.86, Z: 0.5, hong: 0.32, eo: 0.38, nguc: 0.33, co: [[0,1.0,0.74], [0,1.28,0.9], [0,1.52,0.98]], cr: [0.2,0.145,0.12] }, sk, { k: VAY });
    dau(r, [0,1.6,1.07], QUY(1.45), { col: mix(c, moc, 0.2), k: VAY, e: eQ(1.35), iris: 0xffc84a, mo: 0xd8c890, may: 0x5a564c });
    for (const s of HAI) { chan(r, s, [0.27,0.84,0.4], [0.36,0.46,0.43], [0.36,0.1,0.4], [0.17,0.15,0.135], sk, { k: VAY, kieu: 'tru', f: 1, am: 0.4 }); chan(r, s, [0.27,0.84,-0.42], [0.36,0.46,-0.4], [0.36,0.1,-0.44], [0.17,0.15,0.135], sk, { k: VAY, kieu: 'tru', ph: s > 0 ? PI : 0, am: 0.4, kn: 0.6 }); }
    mai(K, b, [0,0.9,-0.04], [0.6,0.4,0.74], 0,0x5c564c, moc);
    for (const [x, y, z, R, h, sd] of [[0,1.12,-0.14,0.44,1.2,1], [0.3,1.1,0.14,0.27,0.66,2], [-0.31,1.1,-0.02,0.28,0.8,3], [0.2,1.08,-0.46,0.27,0.62,4], [-0.12,1.14,0.36,0.2,0.38,5]]) chop(K, b, [x, y, z], R, h, da, moc, 0xf2f6f8, sd);
    ong(K, b, [[0.02,1.95,0.08], [0.05,1.7,0.2], [0.03,1.45,0.3], [0.07,1.22,0.46]], [[0.02,0.012], [0.04,0.014], [0.045,0.014], [0.07,0.02]], dai(0xbfe8f4,0xffffff), { gl: 0.35, n: 6 }); // thác nước
    for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.3 + 0.2 * bam(i), x = sin(a) * q, z = cos(a) * q * 1.15 - 0.04, y = 1.22 - q * 0.35; for (let j = 0; j < 2; j++) K.add(b, () => new THREE.ConeGeometry(0.075 - j * 0.02,0.15,6), mix(0x3f6a3a, L.acc, bam(i, 3)), { k: VU, p: [x, y + 0.08 + j * 0.08, z] }); }
    for (let i = 0; i < 5; i++) tuft(K, r.head, [(i - 2) * 0.035,1.5,1.2 - Math.abs(i - 2) * 0.03], [(i - 2) * 0.12,-1,-0.1], 0.24 - Math.abs(i - 2) * 0.04,0.035, dai(dark(moc, 0.7), moc)); // râu rêu
    duoi(r, b, [[0,0.82,-0.6], [0,0.72,-0.8], [0,0.55,-0.95], [0,0.42,-1.12]], [0.12,0.09,0.06,0.004], sk, { k: VAY });
    return xong(r, { h: 1.8, r: 0.85, bon: 0.45, nhip: 3 });
  }) },
  { n: 'Bàn Thạch Tướng', co: 1.2, look: { ...DAT, body: 0x7c776c }, dung: D([0,0.62,0], (r, L, K, b, c, acc) => {
    const sang = C(0xc8f06a), moc = acc, da = daNui(c, moc), tr = daNui(dark(c, 0.8));
    than(r, { hy: 0.66, ey: 0.86, vy: 1.36, z: 0.06, dau: [1.62,0.3], hong: [0.24,0.2], eo: [0.22,0.19], nguc: [0.36,0.26], co: 0.14 }, mix(sang, c, 0.35), { k: TRON });
    const t = r.chest, h = r.head; dau(r, [0,1.63,0.4], QUY(1.5), { col: mix(c, 0xb0a890,0.2), k: VAY, e: eQ(1.3), iris: 0xe8ff6a, gl: 0.8, mo: 0xbfb088, may: 0x4a463e });
    hon(K, h, [0,1.74,0.34], [0.2,0.1,0.2], da, 11); hon(K, r.root, [0,0.62,0], [0.32,0.17,0.25], tr, 3); hon(K, t, [0,0.95,0.08], [0.24,0.13,0.2], da, 4);
    for (const s of HAI) { hon(K, t, [s * 0.23,1.3,0.16], [0.27,0.27,0.22], da, 5 + s); hon(K, t, [s * 0.62,1.58,0], [0.34,0.31,0.32], da, 8 + s); gai(K, t, [s * 0.6,1.8,-0.02], [s * 0.35,1,-0.1], 0.3,0.09, dai(dark(c, 0.8), c), { k: TRON }); gai(K, t, [s * 0.8,1.7,-0.04], [s * 0.9,0.7,-0.1], 0.24,0.075, dai(dark(c, 0.8), c), { k: TRON });
      const o = tay(r, s, [0.6,1.45,0.02], [0.84,0.98,0.06], [0.8,0.56,0.24], [0.11,0.1,0.1], mix(sang, c, 0.35), { k: TRON, tay: 0, di: 0.7 }); hon(K, o.u, [s * 0.74,1.17,0.04], [0.18,0.2,0.18], tr, 12 + s); hon(K, o.lo, [s * 0.83,0.78,0.13], [0.24,0.25,0.24], da, 14 + s); hon(K, o.lo, [s * 0.8,0.45,0.28], [0.25,0.21,0.25], da, 16 + s); for (let i = 0; i < 3; i++) hon(K, o.lo, [s * 0.8 + (i - 1) * 0.15,0.36,0.44], [0.085,0.12,0.09], tr, 20 + i);
      const l = chan(r, s, [0.2,0.6,0], [0.27,0.36,0.06], [0.28,0.12,0], [0.12,0.11,0.11], mix(sang, c, 0.45), { k: TRON, kieu: 'tru', mau: c, am: 0.45 }); hon(K, l.u, [s * 0.25,0.46,0.04], [0.18,0.17,0.19], tr, 24 + s); hon(K, l.lo, [s * 0.28,0.15,0.04], [0.2,0.16,0.25], da, 26 + s); }
    mai(K, t, [0,1.2,-0.12], [0.5,0.34,0.54], -PI / 2,0x565046, moc); for (let i = 0; i < 5; i++) gai(K, t, [(i % 2 ? 0.16 : -0.16) * (i ? 1 : 0), 1.6 - i * 0.2,-0.38], [(i % 2 ? 0.3 : -0.3) * (i ? 1 : 0), 0.45,-1], 0.26,0.085, dai(dark(c, 0.7), c), { k: TRON });
    tt(K, t, [0,1.24,0.32], [0,0,1], 0.12,0.09, sang, 0xffffff, 0.7);
    return xong(r, { h: 1.95, r: 1.05, nhip: 2.6, nga: 0.1 });
  }) },
  { n: 'Thái Nhạc Tôn', co: 1.2, look: { ...DAT, body: 0xa39c88 }, dung: D([0,0.8,0], (r, L, K, b, c, acc) => {
    const moc = acc, kl = C(0xe2bc58), sang = C(0xd8f47a), sk = da2(c, mix(c, 0xf4e8c8,0.6));
    hon(K, b, [0,0.52,0.04], [0.68,0.16,0.6], daNui(dark(c, 0.8), moc), 2); K.add(b, () => new THREE.ConeGeometry(0.5,0.42,9,3).rotateX(PI), daNui(dark(c, 0.62)), { k: TRON, p: [0,0.26,0.02] });
    than(r, { hy: 0.8, ey: 1.02, vy: 1.36, z: 0.03, dau: [1.8,0.16], hong: [0.33,0.28], eo: [0.31,0.27], nguc: [0.32,0.24], co: 0.115 }, (t, a, n, p) => { const x = sk(t, a, n); return n[2] > 0.45 && p[1] < 1.5 && sin(p[1] * 42) > 0.86 ? dark(x, 0.72) : x; }, { k: VAY });
    ngoiSen(K, b, 0.76,0.42,0.42,0.12, mix(c, 0x6a7a4a, 0.25), VAY);
    const t = r.chest, h = r.head; dau(r, [0,1.87,0.25], QUY(1.5), { col: c, k: VAY, e: eQ(1.25), iris: 0xf4ff8a, gl: 0.8, mo: 0xe8d8a0, may: 0xf4f0e0 });
    for (let i = 0; i < 7; i++) tuft(K, h, [(i - 3) * 0.032,1.77,0.4 - Math.abs(i - 3) * 0.03], [(i - 3) * 0.1,-1,0.12], 0.44 - Math.abs(i - 3) * 0.07,0.036, dai(mix(moc, 0xffffff, 0.35), 0xf4f4e4));
    const nui = [[0,0,1.15,0.27], [0.3,-0.08,0.92,0.23], [-0.3,-0.08,0.98,0.23], [0.58,-0.22,0.66,0.2], [-0.58,-0.22,0.6,0.2]]; mai(K, t, [0,1.22,-0.12], [0.5,0.26,0.56], -PI / 2,0x6e6654, kl); nui.forEach(([x, y, l, R], i) => chop(K, t, [x, 1.45 + y, -0.34 - Math.abs(x) * 0.12], R, l, dark(c, 0.85), moc, 0xfff6dc, i + 3)); // năm ngọn núi làm hào quang
    vt(K, t, [0,1.5,-0.22], [0.8,0.8], 0.022, kl, { gl: 0.25, m: 40 });
    for (const s of HAI) { tay(r, s, [0.31,1.4,0.02], [0.5,1.1,0.12], [0.16,0.96,0.4], [0.1,0.085,0.07], sk, { k: VAY, cx: 0.5, danh: 0.9, di: 0.1 }); const o = tay(r, s, [0.33,1.46,-0.06], [0.68,1.38,0.02], [0.78,1.72,0.12], [0.095,0.08,0.065], sk, { k: VAY, danh: 0.6, di: 0.1, cx: 0.2 }); hon(K, o.lo, [s * 0.8,1.94,0.14], 0.12, daNui(c, moc), 5 + s); giapVai(K, t, [s * 0.36,1.46,-0.02], [0.17,0.13,0.17], mix(c, moc, 0.4), kl, [0,0, -s * 0.5]); }
    tt(K, b, [0,0.98,0.45], [0,1,0], 0.22,0.08,0x8ac04a, sang, 0.7); const v = K.bone(b, [0,0.62,0]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; hon(K, v, [sin(a) * 1.0,0.62 + (i % 2) * 0.1, cos(a) * 1.0], 0.07 + 0.05 * bam(i), daNui(c, moc), i); } r.quay.push({ b: v, ax: 'y', v: 0.5 });
    return xong(r, { h: 2.08, r: 1.05, bay: 0.05 });
  }) },
];

// ======================================================================
// HUYỀN QUY: rùa biển bơi trong gió lạnh · rùa đứng cầm khiên băng · long quy
// ======================================================================
const BANG = { body: 0x2a4a5a, acc: 0x9ae8d8, glow: 0x7ae8e0 }, BA = C(0x5ac8e0), BS = C(0xe8fcff);
HINH.huyenquy = [
  { n: 'Hàn Hải Ngao', look: { ...BANG, body: 0x35647a }, dung: D([0,0.95,0], (r, L, K, b, c, acc) => {
    const sk = (t, a, n, p) => mix(da4(c, mix(c, 0xf0fff8,0.7))(t, a, n), acc, sm(0.6,0.9, sin(p[0] * 26) * cos(p[2] * 24)) * 0.5);
    thanNgang(r, { Y: 0.93, Z: 0.5, hong: 0.2, eo: 0.26, nguc: 0.24, co: [[0,1.0,0.7], [0,1.12,0.88]], cr: [0.17,0.14] }, sk, { k: VAY });
    dau(r, [0,1.17,1.0], QUY(1.45), { col: c, k: VAY, e: eQ(1.6), iris: 0x7affe8, mo: 0xd8f0e8 });
    K.add(b, CAU, mix(c, 0xf0fff8,0.75), { k: VAY, p: [0,0.88,-0.02], s: [0.44,0.15,0.64] }); mai(K, b, [0,0.94,-0.06], [0.52,0.27,0.76], 0,0x1f4254, acc);
    for (let i = 0; i < 6; i++) tt(K, b, [0,1.19 - Math.abs(i - 2) * 0.02,0.36 - i * 0.17], [0,1,-0.75], 0.34 - Math.abs(i - 2) * 0.05,0.055, BA, BS, 0.35);
    for (const s of HAI) { const q = p => g(s, p); // vây trước to như cánh
      const a = q([0.34,0.95,0.38]), e = q([0.86,1.06,0.36]), u = K.bone(b, a), v = K.bone(u, e); K.add(u, () => loft([a, q([0.6,1.02,0.42]), e, q([1.16,1.06,0.08]), q([1.36,1.0,-0.34])], [[0.09,0.05], [0.17,0.05], [0.2,0.038], [0.15,0.022], 0.004], { n: 10, m: 18, face: [0.25 * s, 0,1] }), (t, x, n, p) => mix(sk(t, x, n, p), acc, sm(0.55,1, t) * 0.6), { k: VAY, w: (p, t) => [u, v, sm(0.38,0.6, t)] }); r.canh.push({ a: u, b: v, s, am: 0.32, v: 2, ph: 0 });
      for (let i = 0; i < 4; i++) tt(K, i > 1 ? v : u, q([0.55 + i * 0.2,1.05 + (i > 1 ? 0.01 : 0), 0.53 - i * i * 0.05]), q([0.25,0.25,1]), 0.17,0.03, BA, BS, 0.3);
      const f = q([0.28,0.9,-0.55]), w = K.bone(b, f); K.add(w, () => loft([f, q([0.42,0.88,-0.75]), q([0.5,0.84,-1.02])], [[0.08,0.04], [0.13,0.03], 0.004], { n: 8, m: 8 }), sk, { k: VAY }); r.canh.push({ a: w, s, am: 0.22, v: 2, ph: -1.4 }); }
    duoi(r, b, [[0,0.92,-0.72], [0,0.92,-0.95], [0,0.96,-1.15], [0,1.04,-1.34]], [0.08,0.05,0.03,0.003], sk, { k: VAY }); 
    return xong(r, { h: 1.4, r: 0.95, bay: 0.08, nd: 0.7 });
  }) },
  { n: 'Băng Thuẫn Quy', co: 1.2, look: BANG, dung: D([0,0.72,0], (r, L, K, b, c, acc) => {
    const kl = C(0xc8d8e4), bl = mix(c, 0xe8fff8,0.62), sk = da2(mix(c, acc, 0.15), bl);
    than(r, { hy: 0.74, ey: 1.0, vy: 1.4, z: 0.05, dau: [1.76,0.22], hong: [0.29,0.24], eo: [0.32,0.27], nguc: [0.34,0.25], co: 0.13 }, (t, a, n, p) => { const x = sk(t, a, n); return n[2] > 0.5 && p[1] < 1.48 && (sin(p[1] * 36) > 0.88 || Math.abs(p[0]) < 0.01) ? dark(x, 0.65) : x; }, { k: VAY });
    const t = r.chest, h = r.head; dau(r, [0,1.8,0.3], QUY(1.55), { col: mix(c, acc, 0.15), k: VAY, e: eQ(1.3), iris: 0xaafff0, gl: 0.8, mo: 0xd8e8e0, may: 0xd8f4f8 }); for (const [x, l] of [[0,0.34], [0.09,0.26], [-0.09,0.26]]) tt(K, h, [x, 1.93,0.27], [x * 2.5,1,-0.35], l, 0.05, BA, BS, 0.4);
    mai(K, t, [0,1.16,-0.12], [0.52,0.36,0.6], -PI / 2,0x1c3848, acc, 0.3); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = Math.sqrt(i / 9) * 0.36; tt(K, t, [sin(a) * q, 1.2 + cos(a) * q, -0.44 + q * 0.35], [sin(a) * q * 2.2,0.35 + cos(a) * q * 2,-1], 0.42 - q * 0.4,0.075, BA, BS, 0.35); }
    vt(K, r.root, [0,0.8,0], [0.33,0.28], 0.045, kl, { r: NAM }); for (let i = -1; i <= 1; i++) tam(K, r.root, [i * 0.17,0.8,0.27 - Math.abs(i) * 0.05], [i * 0.2,-1,0.12], 0.34,0.2,0x1f4a5e, kl);
    for (const s of HAI) { const l = chan(r, s, [0.19,0.7,0], [0.27,0.42,0.08], [0.27,0.1,0], [0.16,0.12,0.11], sk, { k: VAY, kieu: 'tru', am: 0.5 }); giapVai(K, l.lo, [s * 0.27,0.4,0.13], [0.11,0.11,0.09], BA, kl, [PI / 2,0,0]); giapVai(K, t, [s * 0.42,1.45,0], [0.2,0.17,0.2], 0x2a6078, kl, [0,0, -s * 0.55]); tt(K, t, [s * 0.46,1.56,0], [s * 0.6,1,0], 0.26,0.06, BA, BS, 0.35); }
    const R1 = tay(r, 1, [0.38,1.4,0.03], [0.62,1.08,0.02], [0.66,0.94,0.34], [0.12,0.1,0.085], sk, { k: VAY, di: 0.3 }), e = R1.H; ong(K, R1.lo, [o3(e, 0,-0.72,-0.14), o3(e, 0,0.62,0.12)], [0.028,0.028], 0x35586a, { k: KIM, n: 7, m: 2 }); luoi(K, R1.lo, [o3(e, 0,0.56,0.11), o3(e, 0,0.74,0.15), o3(e, 0,1.18,0.24)], [[0.05,0.05], [0.14,0.05], 0.003], BA, BS, 0.45); for (const s of HAI) tt(K, R1.lo, o3(e, 0,0.62,0.12), [s, 0.35,0], 0.22,0.04, BA, BS, 0.4);
    const R2 = tay(r, -1, [0.38,1.4,0.03], [0.6,1.06,0.1], [0.5,1.04,0.42], [0.12,0.1,0.085], sk, { k: VAY, di: 0.15, danh: 0.3 }), f = R2.H; // khiên băng sáu cạnh
    K.add(R2.lo, () => new THREE.CylinderGeometry(0.42,0.5,0.07,6).rotateX(PI / 2), kl, { k: KIM, p: o3(f, -0.04,-0.04,0.12), s: [0.9,1.25,1], r: [0,-0.25,0] }); K.add(R2.lo, () => new THREE.CylinderGeometry(0.2,0.42,0.1,6).rotateX(PI / 2), (q, a, n) => mix(BA, BS, sm(0.3,1, n[2]) * 0.4), { k: KIM, gl: 0.3, p: o3(f, -0.05,-0.04,0.16), s: [0.9,1.25,1], r: [0,-0.25,0] }); tt(K, R2.lo, o3(f, -0.07,-0.04,0.2), [-0.25,0,1], 0.2,0.09, BA, BS, 0.5);
    return xong(r, { h: 2.0, r: 1.0, nhip: 3 });
  }) },
  { n: 'Băng Long Quy', co: 1.2, look: { ...BANG, body: 0x2c5a72 }, dung: D([0,0.7,0], (r, L, K, b, c, acc) => {
    const kl = C(0xe8d48a), sk = da4(c, mix(c, 0xe8fff8,0.65));
    thanNgang(r, { Y: 0.68, Z: 0.42, hong: 0.24, eo: 0.3, nguc: 0.27, co: [[0,0.88,0.62], [0,1.2,0.72], [0,1.52,0.56], [0,1.78,0.6]], cr: [0.2,0.15,0.125,0.11] }, sk, { k: VAY, m: 32 });
    const h = r.head, H = LAN(1.2), hp = dau(r, [0,1.86,0.7], H, { col: c, k: VAY, e: eK(1.25), iris: 0xb8fff4, gl: 0.9, may: 0xe8fcff, nanh: 0.07, mat: mix(c, acc, 0.45), tai: 'la', ltai: 0.2, ctai: acc });
    for (const s of HAI) { gac(K, h, s, [[0.07,2.0,0.64], [0.15,2.18,0.5], [0.2,2.4,0.4], [0.13,2.58,0.34]], 0.034, [[0.35, [0.6,0.6,-0.4], 0.2], [0.6, [0.8,0.6,0.1], 0.18]], BA, 0.45); ong(K, h, [[s * 0.06,1.8,0.98], [s * 0.2,1.74,1.06], [s * 0.3,1.86,1.0], [s * 0.42,1.8,0.94]], [0.014,0.012,0.008,0.002], acc, { gl: 0.4, n: 5, m: 10 }); }
    for (let i = 0; i < 9; i++) { const k = i / 8, p = [0,1.9 - k * 0.98,0.52 - sin(k * 3.1) * -0.03 + (k > 0.5 ? (k - 0.5) * 0.12 : 0)]; for (const s of HAI) tuft(K, i < 3 ? h : b, [s * 0.03, p[1], p[2]], [s * 0.45,0.35,-1], 0.26,0.05, dai(acc, BS), { gl: 0.25, up: 2 }); }
    mai(K, b, [0,0.72,-0.08], [0.52,0.34,0.62], 0,0x1d3e52, acc, 0.4);
    for (const s of HAI) for (let i = 0; i < 4; i++) { const p = [s * (0.2 + i * 0.07), 1.0 - i * 0.05,0.02 - i * 0.12]; tt(K, b, p, [s * (0.55 + i * 0.35), 1.15 - i * 0.3,-0.55], 1.05 - i * 0.17,0.1, BA, BS, 0.4); } // cánh băng tám phiến
    tt(K, b, [0,1.02,-0.15], [0,1,-0.4], 0.5,0.09, BA, BS, 0.4);
    for (const s of HAI) { chan(r, s, [0.27,0.68,0.36], [0.44,0.5,0.5], [0.42,0.26,0.58], [0.12,0.09,0.065], sk, { k: VAY, mong: 0xe8fcff, f: 1, am: 0.18, kn: 0.2, kieu: 'khong' }); chan(r, s, [0.27,0.66,-0.34], [0.44,0.48,-0.34], [0.42,0.26,-0.5], [0.13,0.1,0.07], sk, { k: VAY, kieu: 'khong', mong: 0xe8fcff, am: 0.18, kn: 0.2 }); }
    const d = duoi(r, b, [[0,0.7,-0.55], [0.05,0.62,-0.82], [0.2,0.62,-1.05], [0.3,0.85,-1.2], [0.2,1.12,-1.28]], [0.16,0.12,0.09,0.06,0.03], sk, { k: VAY, a: 0 }); for (let i = -2; i <= 2; i++) tt(K, d.b[2], d.e, [i * 0.4,1,-0.3], 0.38 - Math.abs(i) * 0.05,0.06, BA, BS, 0.45);
    const v = K.bone(b, [0,0.12,0]); vt(K, v, [0,0.12,0], [0.7,0.7], 0.03, kl, { r: NAM, gl: 0.3, m: 36 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tt(K, v, tr3(a, 0.72,0.12), tr3(a, 1,0.15), i % 2 ? 0.16 : 0.26,0.05, BA, BS, 0.45); } r.quay.push({ b: v, ax: 'y', v: 0.6 });
    return xong(r, { h: 2.08, r: 1.0, bay: 0.06, nd: 0.8 });
  }) },
];

// ======================================================================
// HUYỀN VŨ: rùa thân rắn · nguyên soái hai rắn · đế quân áo bào, rắn thần quấn quanh
// ======================================================================
const VUL = { body: 0x2a3a4a, acc: 0x5ad8a8, glow: 0x7affd8 };
const vayRan = c => (t, a, n) => mix(mix(c, 0xe8ffe0, sm(0,-0.8, n[1]) * 0.6), dark(c, 0.55), sm(0.5,0.9, sin(t * 60)) * 0.6);
/** đầu rắn ở P, nhìn theo góc yaw: khối nhỏ gắn vào xương b */
function dauRan(K, b, P, f, c, iris) {
  const H = { w: 0.085 * f, h: 0.062 * f, d: 0.1 * f, sn: 0.07 * f, sw: 0.034 * f, sh: 0.022 * f, sy: -0.012 * f, ck: 0.1 }; K.add(b, () => headG(H, 12,9), (t, a, n) => mix(c, 0xe8ffe0, sm(0,-0.8, n[1]) * 0.6), { k: VAY, p: P });
  for (const s of HAI) { matNho(K, b, [P[0] + s * 0.052 * f, P[1] + 0.03 * f, P[2] + 0.06 * f], 0.021 * f, s, iris, 1); gai(K, b, [P[0] + s * 0.03 * f, P[1] - 0.012 * f, P[2] + 0.15 * f], [0,-1,0.1], 0.05 * f, 0.008 * f, 0xffffff, { n: 4, m: 3 }); ong(K, b, [[P[0], P[1] - 0.02 * f, P[2] + 0.16 * f], [P[0], P[1] - 0.026 * f, P[2] + 0.23 * f], [P[0] + s * 0.02 * f, P[1] - 0.02 * f, P[2] + 0.28 * f]], [0.006 * f, 0.005 * f, 0.001], 0xe03a4a, { n: 4, m: 4 }); }
}
HINH.huyenvu = [
  { n: 'Song Linh Xà Quy', co: 1.2, look: { ...VUL, body: 0x35506a }, dung: D([0,0.55,0], (r, L, K, b, c, acc) => {
    const x = C(0x2f8a68), bl = mix(c, 0xe8fff0,0.6), sk = da2(c, bl), P = []; for (let i = 0; i <= 13; i++) { const a = 0.35 - i * 0.62, q = 0.3 + 0.3 * sm(0,6, i) - 0.0 * i; P.push([sin(a) * q, i > 3 ? 0.15 + Math.max(0,0.02 * (i - 9)) : 0.42 - i * 0.075, cos(a) * q]); }
    P.unshift([0,0.74,0.02]); const e = P.at(-1); // thân dưới là rắn cuộn, chót đuôi là đầu rắn
    K.add(b, () => loft(P, P.map((_, i) => 0.21 - i * 0.0075), { n: 11, m: 54, face: [0,1,0] }), vayRan(x), { k: VAY });
    than(r, { hy: 0.72, ey: 0.98, vy: 1.36, z: 0.04, dau: [1.7,0.2], hong: [0.22,0.2], eo: [0.23,0.2], nguc: [0.31,0.23], co: 0.12 }, (t, a, n, p) => { const y = mix(sk(t, a, n), x, sm(0.95,0.7, p[1])); return n[2] > 0.4 && p[1] < 1.45 && sin(p[1] * 40) > 0.85 ? dark(y, 0.65) : y; }, { k: VAY });
    const t = r.chest, h = r.head; dau(r, [0,1.76,0.28], QUY(1.5), { col: c, k: VAY, e: eQ(1.3), iris: 0x9affd8, gl: 0.6, mo: 0xd8e0b8, may: 0x1c2632 }); mai(K, t, [0,1.18,-0.1], [0.44,0.28,0.5], -PI / 2,0x1c2a3a, acc, 0.25);
    for (const s of HAI) { tay(r, s, [0.33,1.38,0.03], [0.58,1.1,0.02], [0.56,0.98,0.36], [0.105,0.085,0.07], sk, { k: VAY, vuot: 0xd8e8d0, di: 0.4 }); for (let i = 0; i < 3; i++) K.add(h, () => feather([s * 0.13,1.78 - i * 0.07,0.2], [s, 0.45 - i * 0.5,-0.5], 0.3 - i * 0.05,0.12, [0,0.4,1], 0.03), dai(x, acc), { k: TRON, gl: 0.15 }); } // mang bành
    const d = duoi(r, b, [e, [e[0] * 1.45,0.42, e[2] * 1.15], [e[0] * 1.75,0.78, e[2] * 1.2 - 0.05], [e[0] * 1.6,1.12, e[2] * 1.1 + 0.02], [e[0] * 1.6,1.3, e[2] * 1.1 + 0.2]], [0.11,0.095,0.085,0.075,0.066], vayRan(x), { k: VAY, am: 0.1, a: 0, n: 9 }); dauRan(K, d.b[2], o3(d.e, 0,0.015,0.07), 1.5, x, 0xffc020);
    r.dua.push({ b, ax: 'y', am: 0.06, v: 1.2 }); return xong(r, { h: 1.95, r: 0.85, nhip: 3, nga: 0.18 });
  }) },
  { n: 'Thủy Nguyên Soái', co: 1.2, look: VUL, dung: D([0,0.82,0], (r, L, K, b, c, acc) => {
    const kl = C(0xb8c8c0), x = C(0x2f7a5a), gi = C(0x1f4a58), sk = da2(mix(c, acc, 0.12), mix(c, 0xe8fff0,0.5));
    than(r, { hy: 0.84, ey: 1.06, vy: 1.46, z: 0.04, dau: [1.8,0.14], hong: [0.24,0.2], eo: [0.22,0.19], nguc: [0.35,0.24], co: 0.12 }, sk, { k: VAY }); const t = r.chest, h = r.head;
    giapThan(K, t, [[0,0.98,0.02], [0,1.2,0.03], [0,1.44,0.05], [0,1.56,0.06]], [[0.25,0.225], [0.3,0.25], [0.375,0.27], [0.28,0.21]], gi, kl); vt(K, t, [0,1.3,0.29], 0.11,0.022, kl); cau(K, t, [0,1.3,0.29], [0.09,0.09,0.05], acc, { k: KIM, gl: 0.6 });
    dau(r, [0,1.87,0.22], QUY(1.45), { col: c, k: VAY, e: eQ(1.3), iris: 0x9affd8, gl: 0.9, mo: 0xc8d0a8, may: kl }); K.add(h, () => new THREE.SphereGeometry(1,14,6,0, TAU, 0, PI * 0.5), gi, { k: KIM, p: [0,1.9,0.17], s: [0.235,0.2,0.24], r: [-0.15,0,0] }); vt(K, h, [0,1.905,0.18], [0.24,0.25], 0.026, kl, { r: [PI / 2 - 0.15,0,0] }); luoi(K, h, [[0,2.05,0.24], [0,2.2,0.18], [0,2.36,0.02]], [[0.02,0.09], [0.02,0.12], 0.003], kl, acc, 0.15);
    mai(K, t, [0,1.24,-0.14], [0.52,0.32,0.58], -PI / 2,0x1c2632, acc, 0.3); vt(K, r.root, [0,0.9,0], [0.265,0.23], 0.045, kl, { r: NAM }); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.62; tam(K, r.root, [sin(a) * 0.25,0.9, cos(a) * 0.21], [sin(a) * 0.35,-1, cos(a) * 0.3], 0.44,0.2, gi, kl, tr3(a, 1,0)); }
    for (const s of HAI) { chan(r, s, [0.16,0.8,0], [0.22,0.47,0.06], [0.22,0.12,0], [0.14,0.11,0.1], gi, { k: KIM, kieu: 'ung', mong: kl }); giapVai(K, t, [s * 0.45,1.5,0], [0.23,0.18,0.22], gi, kl, [0,0, -s * 0.6]);
      const d = duoi(r, t, [[s * 0.2,1.3,-0.36], [s * 0.46,1.62,-0.42], [s * 0.7,1.95,-0.26], [s * 0.6,2.24,-0.04], [s * 0.62,2.3,0.14]], [0.1,0.1,0.09,0.08,0.07], vayRan(x), { k: VAY, am: 0.09, a: 0, n: 9 }); dauRan(K, d.b[2], o3(d.e, 0,0.01,0.07), 1.55, x, 0xffc020); }
    const o = tay(r, 1, [0.4,1.44,0.02], [0.62,1.12,0], [0.64,1.0,0.32], [0.11,0.09,0.08], sk, { k: VAY, di: 0.3 }), e = o.H; ong(K, o.lo, [o3(e, 0,-0.85,-0.1), o3(e, 0,0.72,0.08)], [0.026,0.026], 0x24404a, { k: KIM, n: 7, m: 2 }); const y = e[1] + 0.7, z = e[2] + 0.08; luoi(K, o.lo, [[e[0], y, z], [e[0], y + 0.16, z + 0.02], [e[0], y + 0.5, z + 0.05]], [[0.03,0.03], [0.055,0.03], 0.003], kl, acc, 0.3); for (const s of HAI) luoi(K, o.lo, [[e[0], y, z], [e[0] + s * 0.17, y + 0.06, z], [e[0] + s * 0.15, y + 0.38, z + 0.03]], [[0.03,0.03], [0.04,0.03], 0.003], kl, acc, 0.3, [0,0,1]);
    tay(r, -1, [0.4,1.44,0.02], [0.66,1.14,0], [0.62,0.86,0.22], [0.11,0.09,0.08], sk, { k: VAY, vuot: 0xd8e8d0 });
    return xong(r, { h: 2.08, r: 0.95, nhip: 3.4 });
  }) },
  { n: 'Huyền Thiên Đế', co: 1.2, look: { ...VUL, body: 0x33506a, glow: 0x9affe0 }, dung: D([0,1.0,0], (r, L, K, b, c, acc) => {
    const kl = C(0xf0cc62), x = C(0x3a9a78), v1 = C(0x18283c), v2 = C(0x2a6a80), sk = da2(mix(c, acc, 0.2), mix(c, 0xe8fff0,0.6));
    ao(r, 1.08,0.2, [0.2,0.17], [0.56,0.5], (t, a) => t > 0.93 ? kl : t > 0.84 ? v2 : Math.abs(a - 0.5) > 0.44 ? mix(v2, acc, 0.35) : mix(v1, v2, t * 0.6), { N: 11 }); may(K, b, [0,0.17,0], 0.5,8,0xe8fff8,0x6ab8b0,0.25);
    than(r, { hy: 1.05, ey: 1.2, vy: 1.55, z: 0.02, dau: [1.9,0.1], hong: [0.2,0.17], eo: [0.2,0.17], nguc: [0.29,0.2], co: 0.11 }, (t, a, n, p) => p[1] > 1.66 - Math.max(0, n[2]) * 0.12 ? sk(t, a, n) : Math.abs(p[0] - (1.62 - p[1]) * 0.25) < 0.035 && n[2] > 0 ? kl : v1, { k: VAI }); const t = r.chest, h = r.head;
    vt(K, b, [0,1.12,0], [0.225,0.195], 0.04, kl, { r: NAM }); ong(K, b, [[0,1.1,0.2], [0,0.8,0.31], [0,0.42,0.47]], [[0.07,0.012], [0.08,0.012], [0.09,0.012]], (q) => q > 0.88 ? kl : acc, { k: VAI, m: 8 });
    dau(r, [0,1.96,0.18], QUY(1.4), { col: mix(c, acc, 0.2), k: VAY, e: eQ(1.25), iris: 0xc8fff0, gl: 0.9, mo: 0xe8d8a0, may: 0xe8fff4 }); for (let i = 0; i < 5; i++) tuft(K, h, [(i - 2) * 0.03,1.87,0.33 - Math.abs(i - 2) * 0.03], [(i - 2) * 0.08,-1,0.1], 0.4 - Math.abs(i - 2) * 0.06,0.03, dai(0xb8d8d0,0xffffff));
    K.add(h, () => new THREE.CylinderGeometry(0.17,0.15,0.16,12,1), (t, a, n) => n[1] > 0.5 ? v1 : kl, { k: KIM, p: [0,2.13,0.12] }); K.add(h, () => new THREE.BoxGeometry(0.34,0.03,0.56), v1, { k: KIM, p: [0,2.23,0.14], r: [0.08,0,0] }); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) K.add(h, OCT, j === 3 ? acc : kl, { k: KIM, gl: 0.2, p: [(i - 3) * 0.05,2.19 - j * 0.035,0.41], s: 0.017 }); // mũ miện rèm châu
    const hq = K.bone(t, [0,1.62,-0.3]), M = C(0x1c2c3e); mai(K, hq, [0,1.62,-0.34], [0.72,0.16,0.72], -PI / 2, M, kl, 0.35); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tt(K, hq, [sin(a) * 0.74,1.62 + cos(a) * 0.74,-0.34], [sin(a), cos(a), 0], 0.26,0.07, kl, 0xfff4c0,0.35); } // mai rùa làm vầng hào quang
    for (const s of HAI) { giapVai(K, t, [s * 0.31,1.62,0], [0.17,0.12,0.17], v2, kl, [0,0, -s * 0.5]); }
    const tayAo = q => q > 0.88 ? kl : mix(v1, v2, q); const o = tay(r, 1, [0.28,1.56,0], [0.5,1.28,0.06], [0.42,1.24,0.4], [0.09,0.12,0.17], tayAo, { k: VAI, tay: 0.07, mau: sk, kt: VAY, di: 0.1, cx: 0.9 }), e = o.H; ong(K, o.lo, [o3(e, 0,-0.14,0), o3(e, 0,0.12,0)], [0.022,0.022], kl, { k: KIM, m: 2 }); luoi(K, o.lo, [o3(e, 0,0.12,0), o3(e, 0,0.2,0), o3(e, 0,0.95,0.04), o3(e, 0,1.12,0.05)], [[0.1,0.03], [0.055,0.022], [0.045,0.018], 0.002], mix(acc, 0xffffff, 0.3), 0xffffff, 0.4);
    const o2 = tay(r, -1, [0.28,1.56,0], [0.5,1.26,0.06], [0.3,1.22,0.38], [0.09,0.12,0.17], tayAo, { k: VAI, tay: 0.07, mau: sk, kt: VAY, di: 0.1, cx: 0.9 }); cau(K, o2.lo, o3(o2.H, 0,0.17,0.02), 0.1, mix(acc, 0xffffff, 0.3), { k: KIM, gl: 0.7 });
    const P = []; for (let i = 0; i <= 12; i++) { const a = -2.2 + i * 0.6; P.push([sin(a) * (0.74 - i * 0.008), 0.5 + i * 0.062, cos(a) * (0.7 - i * 0.008)]); } const rn = K.bone(b, [0,0.9,0]); K.add(rn, () => loft(P, P.map((_, i) => i ? 0.05 + 0.035 * Math.min(1, i / 5) : 0.004), { n: 8, m: 34, face: [0,1,0] }), vayRan(x), { k: VAY, gl: 0.12 });
    const f = P.at(-1), d = duoi(r, rn, [f, o3(f, -0.1,0.2,-0.22), o3(f, -0.12,0.46,-0.2), o3(f, -0.12,0.6,-0.02)], [0.085,0.08,0.075,0.07], vayRan(x), { k: VAY, am: 0.06, a: 0 }); dauRan(K, d.b[2], o3(d.e, 0,0.01,0.08), 1.6, x, 0xffd040); r.dua.push({ b: rn, ax: 'y', am: 0.16, v: 0.9 });
    return xong(r, { h: 2.2, r: 0.95, bay: 0.05, nd: 0.5 });
  }) },
];

// ======================================================================
// MỘC HÙNG: gấu đứng vác chùy cây · gấu bốn tay thân gỗ · gấu thần ngồi giữa quạt lá
// ======================================================================
const RUNG = { body: 0x6b4a2e, acc: 0x8fd06a }, laC = (c, k = 0.55) => dai(dark(c, k), mix(c, 0xf4ff9a, 0.25), 0.1,1);
const la = (K, b, p, d, l, w, c, up = [0,0.6,1], k = 0.55) => K.add(b, () => feather(p, d, l, w, up, 0.04), laC(c, k), { k: VU });
HINH.mochu = [
  { n: 'Lâm Vương Hùng', co: 1.2, look: RUNG, dung: D([0,0.62,0], (r, L, K, b, c, acc) => {
    const bl = mix(c, 0xf4deb0,0.62), sk = da2(c, bl), go = C(0x8a6440);
    than(r, { hy: 0.66, ey: 0.96, vy: 1.38, z: 0.04, dau: [1.66,0.12], hong: [0.38,0.34], eo: [0.42,0.38], nguc: [0.35,0.28], co: 0.17 }, sk, { fur: 0.03 }); const t = r.chest, h = r.head;
    dau(r, [0,1.8,0.2], GAU(1.25), { col: c, mat: bl, e: eG(1.3), iris: 0x9ae06a, may: dark(c, 0.55), tai: 'tron' });
    for (const s of HAI) { gac(K, h, s, [[0.12,1.98,0.14], [0.28,2.1,0.06], [0.4,2.3,0.04], [0.36,2.52,0.08]], 0.04, [[0.3, [0.7,0.5,0.3], 0.18], [0.62, [0.8,0.4,-0.2], 0.2]], go, 0); for (const [x, y, d] of [[0.36,2.52, [0.2,1,0.1]], [0.52,2.3, [1,0.3,0]], [0.44,2.2, [0.8,0.1,0.5]], [0.3,2.42, [-0.8,0.6,0.2]], [0.58,2.44, [0.8,0.8,0]]]) la(K, h, [s * x, y, 0.06], g(s, d), 0.17,0.11, acc);
      chan(r, s, [0.22,0.62,0], [0.29,0.36,0.09], [0.28,0.1,0], [0.21,0.16,0.13], sk, { kieu: 'banh', mong: 0x3a2a20, am: 0.5, fur: 0.03 }); for (let i = 0; i < 9; i++) la(K, t, [s * (0.1 + i * 0.042), 1.56 - i * 0.035,0.24 - i * 0.05], [s * (0.35 + i * 0.09), -0.75,0.5 - i * 0.13], 0.34,0.17, mix(acc, 0x3f7a3a, bam(i) * 0.6), [s * 0.5,0.5,1]); }
    for (let i = 0; i < 18; i++) { const x = ((i % 6) - 2.5) * 0.13, j = Math.floor(i / 6); la(K, t, [x, 1.56 - j * 0.24,-0.22 - j * 0.09], [x * 0.7,-1,-0.42], 0.42,0.2, mix(acc, 0x3f7a3a, bam(i, 2) * 0.7), [0,0.3,-1]); } // áo choàng lá
    vt(K, b, [0,0.84,0.0], [0.43,0.39], 0.035,0x4a6a34, { r: NAM, k: LONG }); cau(K, b, [0,0.84,0.39], [0.08,0.08,0.04], 0xf0c050, { k: KIM });
    const o = tay(r, 1, [0.36,1.4,0.02], [0.64,1.14,0.02], [0.62,1.22,0.34], [0.16,0.13,0.11], sk, { vuot: 0x3a2a20, di: 0.2, fur: 0.03 }), e = o.H; ong(K, o.lo, [o3(e, -0.02,-0.36,0.14), o3(e, 0,0,0), o3(e, 0.05,0.5,-0.16), o3(e, 0.09,0.95,-0.34), o3(e, 0.1,1.08,-0.4)], [0.04,0.05,0.11,0.19,0.08], voCay(go), { n: 9, m: 14 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.52 + i * 0.065, q = 0.12 + i * 0.008; gai(K, o.lo, [e[0] + 0.05 + y * 0.04 + sin(a) * q, e[1] + y, e[2] - 0.16 - (y - 0.5) * 0.4 + cos(a) * q], tr3(a, 1,0.2), 0.13,0.035,0xc8a878, { n: 5, m: 3 }); } la(K, o.lo, o3(e, 0.12,0.98,-0.3), [0.8,0.7,0], 0.24,0.13, acc);
    tay(r, -1, [0.36,1.4,0.02], [0.62,1.08,0.02], [0.6,0.8,0.22], [0.16,0.13,0.115], sk, { vuot: 0x3a2a20, fur: 0.03 }); cau(K, b, [0,0.66,-0.36], 0.1, c, { k: LONG });
    return xong(r, { h: 2.0, r: 0.9, nhip: 3.2 });
  }) },
  { n: 'Tứ Tí Mộc Hùng', co: 1.15, look: { ...RUNG, body: 0x5a3e28 }, dung: D([0,0.66,0], (r, L, K, b, c, acc) => {
    const go = C(0x7e6044), sk = da2(c, mix(c, go, 0.6)), vo = voCay(go), nh = C(0xd8ff7a);
    than(r, { hy: 0.68, ey: 0.94, vy: 1.42, z: 0.18, dau: [1.62,0.44], hong: [0.27,0.24], eo: [0.3,0.27], nguc: [0.5,0.36], co: 0.18 }, sk, { fur: 0.05 }); const t = r.chest, h = r.head;
    dau(r, [0,1.62,0.56], GAU(1.25), { col: c, mat: mix(c, go, 0.7), e: eG(1.2), iris: 0xe8ff6a, gl: 0.9, may: go, tai: 'tron', nanh: 0.1 }); for (const s of HAI) gai(K, h, [s * 0.1,1.5,0.78], [s * 0.35,1,0.3], 0.15,0.028,0xf4ecd0, { k: TRON });
    for (let i = 0; i < 4; i++) ong(K, h, [[(i - 1.5) * 0.1,1.8,0.5], [(i - 1.5) * 0.16,1.9 + (i % 2) * 0.05,0.42], [(i - 1.5) * 0.24,2.06 + (i % 2) * 0.07,0.3]], [0.045,0.034,0.002], vo, { n: 6 });
    for (const s of HAI) { for (let i = 0; i < 3; i++) ong(K, t, [[s * (0.02 + i * 0.05), 1.0 + i * 0.16,0.3 + i * 0.1], [s * (0.2 + i * 0.05), 1.05 + i * 0.16,0.27 + i * 0.09], [s * (0.36 + i * 0.05), 1.14 + i * 0.16,0.1 + i * 0.06]], [[0.06,0.04], [0.07,0.045], 0.004], vo, { n: 7, face: [0,1,0] }); // sườn gỗ
      giapVai(K, t, [s * 0.54,1.6,0.08], [0.27,0.22,0.27], mix(go, 0x4a6a34,0.45), go, [0,0, -s * 0.5]); for (let i = 0; i < 3; i++) ong(K, t, [[s * (0.46 + i * 0.1), 1.72 - i * 0.03,0.05 - i * 0.05], [s * (0.52 + i * 0.13), 1.92 - i * 0.05,0], [s * (0.5 + i * 0.2), 2.1 - i * 0.08,-0.05]], [0.06,0.045,0.003], vo, { n: 6 });
      const o = tay(r, s, [0.5,1.5,0.14], [0.86,1.1,0.16], [0.78,0.6,0.42], [0.19,0.15,0.2], vo, { k: LONG, bap2: 1.2, tay: 0.17, mau: go, vuot: 0xf0e8c8, dv: 1.1, di: 0.7, fur: 0.05 }); for (let i = 0; i < 4; i++) la(K, o.lo, [s * 0.92,0.98 - i * 0.09,0.2 + i * 0.05], [s, 0.4,-0.3], 0.2,0.11, acc);
      tay(r, s, [0.36,1.22,0.22], [0.56,0.9,0.34], [0.36,0.86,0.68], [0.12,0.1,0.1], da2(mix(c, 0xe0b070,0.4), mix(c, 0xe0b070,0.7)), { tay: 0.1, vuot: 0xf0e8c8, danh: 0.7, di: 0.3, fur: 0.04, ph: 1.2 });
      chan(r, s, [0.19,0.66,0], [0.31,0.38,0.1], [0.3,0.11,0], [0.18,0.15,0.13], vo, { kieu: 'banh', mong: 0xf0e8c8, mau: go, am: 0.5, fur: 0.04 }); }
    for (let i = 0; i < 6; i++) tuft(K, t, [0,1.72 - i * 0.14,-0.1 - sin(i * 0.6) * 0.1], [0,0.7 - i * 0.12,-1], 0.32,0.09, laC(acc), { up: 2 });
    cau(K, t, [0,1.34,0.53], [0.075,0.1,0.04], nh, { gl: 0.85 }); vt(K, t, [0,1.34,0.53], [0.1,0.125], 0.03, go, { k: LONG });
    return xong(r, { h: 1.9, r: 1.0, nhip: 3, nga: 0.16 });
  }) },
  { n: 'Sâm La Thần Hùng', co: 1.2, look: { body: 0x9a7048, acc: 0xa6e078, glow: 0xe0ffa0 }, dung: D([0,0.62,0], (r, L, K, b, c, acc) => {
    const kl = C(0xf0ca5c), bl = mix(c, 0xfff0cc, 0.75), sk = da2(c, bl), go = C(0x9a7a50), hoa = C(0xffd0dc);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = (i + j * 0.5) / 9 * TAU; K.add(b, () => feather(tr3(a, 0.24,0.24 + j * 0.05), tr3(a, 1, j ? 0.75 : 0.28), 0.78 - j * 0.14,0.36, [-sin(a) * 0.4,1, -cos(a) * 0.4], -0.1), dai(j ? hoa : acc, j ? C(0xffffff) : mix(acc, 0xffffff, 0.4)), { k: TRON, gl: 0.12 }); } // đài sen
    than(r, { hy: 0.64, ey: 0.9, vy: 1.3, z: 0.03, dau: [1.6,0.1], hong: [0.42,0.37], eo: [0.43,0.38], nguc: [0.36,0.28], co: 0.17 }, sk, { fur: 0.03 }); const t = r.chest, h = r.head; ngoiSen(K, b, 0.56,0.5,0.5,0.15, sk);
    dau(r, [0,1.74,0.18], GAU(1.3), { col: c, mat: bl, e: eG(1.3), iris: 0xd8ff8a, gl: 0.8, may: 0xfff4d0, tai: 'tron' });
    const q = K.bone(t, [0,1.3,-0.25]); for (let j = 0; j < 3; j++) { const n = [13,11,9][j]; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (4.1 - j * 0.3), d = [sin(a), cos(a), -0.08], R = 0.3; K.add(q, () => feather([d[0] * R, 1.3 + d[1] * R, -0.3 + j * 0.05], d, [1.02,0.74,0.46][j], [0.27,0.22,0.18][j], [0,0,1], 0.05), (k) => k > 0.86 ? mix(kl, 0xffffff, 0.3) : mix([dark(acc, 0.42), dark(acc, 0.65), mix(acc, 0xfff8b0,0.3)][j], [dark(acc, 0.8), acc, 0xfaffd0][j], sm(0.1,0.85, k)), { k: VU, gl: 0.08 + j * 0.08 }); } } r.dua.push({ b: q, ax: 'z', am: 0.03, v: 1.2 }); // quạt lá
    for (const s of HAI) { gac(K, h, s, [[0.12,1.92,0.12], [0.26,2.06,0.06], [0.32,2.26,0.06], [0.24,2.42,0.12]], 0.04, [[0.35, [0.8,0.5,0.1], 0.2], [0.65, [0.7,0.7,0], 0.17]], kl, 0.25); for (let i = 0; i < 3; i++) K.add(h, OCT, hoa, { k: TRON, gl: 0.4, p: [s * (0.24 + i * 0.1), 2.44 - i * 0.12,0.1], s: 0.05 }); }
    for (const s of HAI) { tay(r, s, [0.35,1.32,0.03], [0.56,0.98,0.14], [0.2,0.86,0.5], [0.15,0.13,0.11], sk, { fur: 0.03, di: 0.1, cx: 0.7, danh: 1 }); vt(K, r.tay.at(-1).lo, [s * 0.28,0.88,0.43], 0.12,0.024, kl, { r: [0.3, s * 0.95,0], m: 14 }); for (let i = 0; i < 5; i++) la(K, t, [s * (0.12 + i * 0.05), 1.48 - i * 0.02,0.22 - i * 0.05], [s * (0.3 + i * 0.15), -0.6,0.6 - i * 0.15], 0.26,0.15, acc, [0,0.6,1]); }
    cau(K, b, [0,1.02,0.56], 0.115, mix(acc, 0xffffff, 0.45), { k: KIM, gl: 0.75 }); for (const s of HAI) la(K, b, [0,1.1,0.56], [s * 0.7,1,0], 0.2,0.1, acc);
    vt(K, t, [0,1.42,0.1], [0.27,0.25], 0.022, kl, { r: [1.2,0,0] });
    return xong(r, { h: 2.0, r: 1.05, bay: 0.045 });
  }) },
];

// ======================================================================
// KIM SƯ: sư tử có cánh · chiến tướng vác đại đao · sư vương ba đầu, vầng mặt trời
// ======================================================================
const SUT = { body: 0xe8b84a, acc: 0xb8602a, mane: 0x9a4a1e };
/** bờm quanh đầu HP: ba lớp, f: cỡ */
const bom = (K, bs, HP, f, m, m2, n = 12, lp = 3) => { for (let j = 0; j < lp; j++) for (let i = 0; i < n; i++) { const a = (i + j * 0.5) / n * TAU, d = (0.16 + j * 0.035) * f; tuft(K, bs[Math.min(j, bs.length - 1)], [HP[0] + sin(a) * d, HP[1] + cos(a) * d * 0.95, HP[2] - (0.03 + j * 0.08) * f], [sin(a) * 0.82, cos(a) * 0.74 - 0.22,-0.4 - j * 0.12], (0.23 + j * 0.06 + (cos(a) < -0.5 ? 0.07 : 0)) * f, 0.075 * f, dai(dark(m, 1 - j * 0.15), mix(m, m2,0.65 - j * 0.15))); } };
const duoiSu = (r, b, P, w, sk, m, x = {}) => { const d = duoi(r, b, P, P.map((_, i) => w * (1 - i * 0.1)), sk, { n: 7, m: 12, ...x }); for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; tuft(r.K, d.b[2], d.e, [cos(a) * 0.5, sin(a) * 0.5 + 0.4,-0.5], 0.24,0.06, m); } return d; };
HINH.kimsi = [
  { n: 'Kim Dực Sư', co: 1.05, look: SUT, dung: D([0,0.94,0], (r, L, K, b, c, acc) => {
    const m = C(L.mane), sk = da4(c, mix(c, 0xfff4d8,0.6)), kl = C(0xffe08a);
    thanNgang(r, { Y: 0.94, Z: 0.5, hong: 0.2, eo: 0.19, nguc: 0.27, co: [[0,1.12,0.66], [0,1.36,0.72], [0,1.5,0.78]], cr: [0.24,0.19,0.13] }, sk);
    const HP = [0,1.56,0.9]; dau(r, HP, SU(1.3), { col: c, e: eS(1.25), iris: 0xffa030, may: dark(c, 0.5), tai: 'tron', nanh: 0.06 }); bom(K, [r.head, r.head, b], HP, 1.25, m, 0xffc86a);
    for (const s of HAI) { chan(r, s, [0.17,0.94,0.44], [0.2,0.5,0.42], [0.2,0.09,0.45], [0.15,0.1,0.085], sk, { kieu: 'banh', f: 1, mong: 0x5a3a20, am: 0.6 }); chan(r, s, [0.16,0.94,-0.42], [0.21,0.54,-0.32], [0.2,0.09,-0.48], [0.18,0.105,0.08], sk, { kieu: 'banh', mong: 0x5a3a20, ph: s > 0 ? PI : 0, am: 0.6, kn: -0.7 });
      canhL(r, b, s, [0.15,1.1,0.26], [0.42,1.62,0.02], [0.86,2.2,-0.3], { d0: [0.55,0.75,-0.5], d1: [0.35,-0.35,-1], l: 0.86, w: 0.17, n: 13, c0: c, c1: C(0xfff6d8), up: [1,0.15,0.3], am: 0.13, v: 2, rr: 0.075 }); }
    duoiSu(r, b, [[0,1.0,-0.55], [0,0.9,-0.78], [0,0.95,-1.02], [0,1.2,-1.16], [0,1.45,-1.12]], 0.05, sk, dai(m, 0xffc86a));
    vt(K, b, [0,1.2,0.68], [0.25,0.23], 0.028, kl, { r: [0.95,0,0] });
    return xong(r, { h: 1.78, r: 0.9, bon: 0.42, nhip: 3.6 });
  }) },
  { n: 'Cuồng Sư Tướng', co: 1.2, look: { ...SUT, body: 0xd89a34, mane: 0xa83a18 }, dung: D([0,0.86,0], (r, L, K, b, c, acc) => {
    const m = C(L.mane), kl = C(0xf4c848), gi = C(0x7a2018), sk = da2(c, mix(c, 0xfff0d0,0.55));
    than(r, { hy: 0.88, ey: 1.08, vy: 1.48, z: 0.05, dau: [1.76,0.15], hong: [0.23,0.19], eo: [0.21,0.18], nguc: [0.38,0.25], co: 0.15 }, sk); const t = r.chest, h = r.head;
    giapThan(K, t, [[0,1.02,0.02], [0,1.22,0.04], [0,1.44,0.06], [0,1.56,0.07]], [[0.235,0.21], [0.3,0.25], [0.4,0.275], [0.3,0.22]], gi, kl); K.add(t, () => headG(SU(0.75), 12,9), kl, { k: KIM, p: [0,1.32,0.26] }); for (const s of HAI) cau(K, t, [s * 0.055,1.35,0.38], 0.016,0xff5a20, { gl: 0.9, nho: 1 });
    const HP = [0,1.86,0.24]; dau(r, HP, SU(1.3), { col: c, e: eS(1.2), iris: 0xff7a20, gl: 0.8, may: dark(m, 0.7), tai: 'tron', nanh: 0.09 }); bom(K, [h, h, t], HP, 1.3, m, 0xff9a3a, 13); for (const s of HAI) gai(K, h, [s * 0.15,2.04,0.18], [s * 0.7,0.8,-0.1], 0.3,0.045, dai(gi, kl), { cong: [-s * 0.15,0.35,0] });
    vt(K, b, [0,0.94,0], [0.255,0.22], 0.05, kl, { r: NAM }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.6; tam(K, b, [sin(a) * 0.24,0.94, cos(a) * 0.2], [sin(a) * 0.4,-1, cos(a) * 0.3], i % 2 ? 0.36 : 0.46,0.18, gi, kl, tr3(a, 1,0)); }
    const cp = K.bone(t, [0,1.56,-0.2]), c2 = K.bone(cp, [0,1.0,-0.42]); K.add(cp, () => loft([[0,1.62,-0.16], [0,1.35,-0.32], [0,0.95,-0.44], [0,0.55,-0.56], [0,0.26,-0.72]], [[0.26,0.02], [0.38,0.03], [0.42,0.03], [0.46,0.03], [0.52,0.02]], { n: 16, m: 14, fur: 0.12 }), dai(0xc02a1c, 0x6a1210), { k: VAI, w: (p, q) => [cp, c2, sm(0.3,0.7, q)] }); r.dua.push({ b: cp, am: 0.03, a: 0.2 }, { b: c2, am: 0.06, a: 0.3, ph: -0.7 });
    for (const s of HAI) { chan(r, s, [0.15,0.84,0], [0.22,0.48,0.09], [0.22,0.1,-0.02], [0.155,0.11,0.09], sk, { kieu: 'banh', mong: 0x3a2018 }); const l = r.chan.at(-1); giapVai(K, l.lo, [s * 0.22,0.47,0.14], [0.11,0.12,0.1], gi, kl, [PI / 2,0,0]); giapVai(K, t, [s * 0.48,1.54,0.02], [0.25,0.2,0.24], gi, kl, [0,0, -s * 0.55]); gai(K, t, [s * 0.56,1.68,0.02], [s * 0.6,1,0], 0.24,0.05, kl); }
    const o = tay(r, 1, [0.42,1.46,0.03], [0.68,1.18,0], [0.66,1.1,0.34], [0.135,0.11,0.095], sk, { vuot: 0x3a2018, di: 0.25 }), e = o.H; ong(K, o.lo, [o3(e, 0,-0.32,0.08), o3(e, 0,0.22,-0.05)], [0.03,0.03], 0x4a2018, { m: 2 }); vt(K, o.lo, o3(e, 0,0.24,-0.055), [0.08,0.13], 0.03, kl, { r: NAM, m: 12 }); luoi(K, o.lo, [o3(e, 0,0.24,-0.05), o3(e, 0,0.6,-0.08), o3(e, 0,1.05,-0.1), o3(e, 0,1.45,0.04)], [[0.1,0.03], [0.14,0.032], [0.2,0.03], 0.003], 0xb8c0cc, 0xfff0c8,0.12, [0,0,1]); luoi(K, o.lo, [o3(e, 0,0.28,0.02), o3(e, 0,0.95,0.02)], [[0.012,0.035], [0.012,0.035]], 0xff6a2a, 0xffd060,0.6); // đại đao
    tay(r, -1, [0.42,1.46,0.03], [0.68,1.16,0], [0.62,0.88,0.24], [0.135,0.11,0.1], sk, { vuot: 0x3a2018 });
    duoiSu(r, b, [[0,0.84,-0.18], [0.08,0.66,-0.42], [0.28,0.52,-0.6], [0.52,0.62,-0.66], [0.62,0.84,-0.62]], 0.045, sk, dai(m, 0xff9a3a));
    return xong(r, { h: 2.15, r: 0.95, nhip: 3.6 });
  }) },
  { n: 'Tam Thủ Nhật Sư', co: 1.2, look: { body: 0xf4cc62, acc: 0xffe9a0, glow: 0xffe08a, mane: 0xd8782a }, dung: D([0,0.5,0], (r, L, K, b, c, acc) => {
    const m = C(L.mane), kl = C(0xffd45a), tr = C(0xfff6dc), sk = da2(c, mix(c, 0xffffff, 0.6)); may(K, b, [0,0.2,-0.05], 0.68,6,0xfff8e4,0xe8b868,0.2);
    r.chest = K.bone(b, [0,0.7,-0.1]); const t = r.chest; r.head = K.bone(t, [0,1.58,0.2]); const h = r.head; // ngồi chồm: thân dựng, hai chân trước chống thẳng
    K.add(b, () => loft([[0,0.42,-0.5], [0,0.5,-0.36], [0,0.78,-0.16], [0,1.12,0.04], [0,1.38,0.12], [0,1.56,0.17]], [[0.12,0.1], [0.32,0.26], [0.3,0.29], [0.33,0.28], [0.26,0.22], 0.15], { n: 16, m: 18 }), sk, { k: LONG, w: (p, q) => [b, t, sm(0.2,0.5, q)] });
    for (const s of HAI) { cau(K, b, [s * 0.3,0.46,-0.14], [0.19,0.25,0.33], sk, { k: LONG }); cau(K, b, [s * 0.34,0.31,0.16], [0.11,0.075,0.18], sk, { k: LONG, vua: 1 }); tay(r, s, [0.24,1.1,0.16], [0.24,0.7,0.25], [0.22,0.38,0.3], [0.15,0.105,0.09], sk, { di: 0.08, cx: 0.5, danh: 0.8, ng: 3 }); vt(K, r.tay.at(-1).lo, [s * 0.225,0.46,0.29], 0.105,0.03, kl, { r: NAM, m: 12, n: 4 }); }
    const HP = [0,1.74,0.34]; dau(r, HP, SU(1.35), { col: c, e: eS(1.25), iris: 0xffffff, gl: 0.9, may: tr, tai: 'tron', nanh: 0.06 }); bom(K, [h, h, t], HP, 1.32, m, 0xffe090,9); for (let i = 0; i < 5; i++) tuft(K, t, [(i % 2 - 0.5) * 0.16,1.62 - i * 0.12,-0.02 - i * 0.03], [(i % 2 - 0.5) * 0.5,-0.5,-0.8], 0.34,0.1, dai(m, 0xffe090)); // đầu giữa
    for (const s of HAI) { const B = K.bone(t, [s * 0.18,1.3,0.1]), P = [s * 0.5,1.46,0.24]; ong(K, B, [[s * 0.14,1.24,0.08], [s * 0.34,1.34,0.12], P], [0.17,0.14,0.11], sk, { k: LONG }); dau(r, P, SU(1.0), { col: c, e: eS(1.1), iris: s > 0 ? 0xff9a3a : 0x6ad0ff, gl: 0.9, may: tr, tai: 'tron', net: 13 }, B); bom(K, [B], P, 1.05, m, 0xffe090,8,1); r.dua.push({ b: B, ax: 'y', am: 0.12, v: 0.9, ph: s }, { b: B, ax: 'z', am: 0.04, v: 1.3, ph: s }); }
    const v = K.bone(t, [0,1.5,-0.36]); vt(K, v, [0,1.5,-0.36], 0.72,0.035, kl, { gl: 0.4, m: 26, n: 4 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = [sin(a), cos(a), 0], l = i % 2 ? 0.24 : 0.42; tt(K, v, cong([0,1.5,-0.36], d, 0.72), d, l, 0.055, kl, 0xfffbe0,0.5); if (i % 4 === 0) ong(K, v, [cong([0,1.5,-0.36], d, 0.1), cong([0,1.5,-0.36], d, 0.7)], [0.016,0.016], kl, { m: 2, n: 5, gl: 0.3 }); } r.quay.push({ b: v, v: 0.35 }); // vầng mặt trời
    for (const [x, i] of [[-0.6,0], [0,1], [0.6,2]]) duoiSu(r, b, [[x * 0.15,0.46,-0.52], [x * 0.7,0.5,-0.8], [x * 1.3,0.75,-0.95], [x * 1.6,1.05,-0.9]], 0.05, sk, dai(m, 0xffe090), { am: 0.12, a: 0, n: 6 });
    vt(K, t, [0,1.42,0.16], [0.27,0.24], 0.03, kl, { r: [1.15,0,0] }); tt(K, t, [0,1.26,0.38], [0,-1,0.1], 0.2,0.07, kl, 0xffffff, 0.6);
    return xong(r, { h: 1.98, r: 1.0, bay: 0.045, nd: 0.6, van: 0.4 });
  }) },
];

// ======================================================================
// NGUYỆT LỘC: nửa người nửa hươu cầm cung · hiệp sĩ hươu cầm nguyệt đao · lộc tiên trước vầng trăng khuyết
// ======================================================================
const NGU = { body: 0xe8dcc8, acc: 0xb8d8ff, glow: 0xd8e8ff }, AT = C(0xd8e4f4), BAC = C(0xd4deea);
/** trăng khuyết trong mặt phẳng đứng, hở về phía trên khi xoay q */
const trang = (K, b, p, R, w, q, c0, c1, gl, day = 0.03) => K.add(b, () => { const P = [], W = []; for (let i = 0; i <= 10; i++) { const a = q + (i / 10 - 0.5) * 4.5; P.push([p[0] + sin(a) * R, p[1] - cos(a) * R, p[2]]); W.push([Math.max(0.003, w * sin(i / 10 * PI)), Math.max(0.002, day * sin(i / 10 * PI))]); } const G = loft(P, W, { n: 6, m: 30, face: [0.001,0.002,1] }); return G; }, (t) => mix(c0, c1, sin(t * PI)), { k: KIM, gl });
HINH.nguyetlu = [
  { n: 'Lộc Linh Xạ Thủ', co: 1.2, look: { ...NGU, body: 0xd8c4a4 }, dung: D([0,0.8,0], (r, L, K, b, c, acc) => {
    const tr = C(0xfffaf0), sk = da4(c, mix(c, tr, 0.6)), sd = da2(c, mix(c, tr, 0.7)), la1 = C(0x4a6aa8);
    K.add(b, () => loft([[0,0.84,-0.62], [0,0.85,-0.54], [0,0.82,-0.3], [0,0.8,0], [0,0.82,0.24], [0,0.94,0.36], [0,1.08,0.38]], [0.02,0.13, [0.18,0.19], 0.165,0.2, [0.17,0.16], [0.14,0.12]], { n: 14, m: 22 }), sk, { k: LONG });
    r.chest = K.bone(b, [0,1.06,0.36]); const t = r.chest; r.head = K.bone(t, [0,1.66,0.44]); const h = r.head;
    K.add(t, () => loft([[0,1.0,0.36], [0,1.14,0.37], [0,1.44,0.4], [0,1.56,0.41], [0,1.72,0.45]], [[0.15,0.13], [0.135,0.115], [0.21,0.145], [0.13,0.1], 0.07], { n: 14, m: 14 }), sd, { k: LONG, w: (p, q) => [t, h, sm(0.8,1, q)] }); giapThan(K, t, [[0,1.12,0.37], [0,1.28,0.38], [0,1.44,0.4], [0,1.52,0.41]], [[0.15,0.13], [0.185,0.15], [0.225,0.16], [0.17,0.125]], la1, BAC);
    dau(r, [0,1.79,0.52], LOC(1.25), { col: c, mat: tr, e: eL(1.15), iris: 0x6a90d8, tai: 'dai', ltai: 0.2, ctai: c });
    for (const s of HAI) { gac(K, h, s, [[0.06,1.92,0.46], [0.18,2.06,0.38], [0.26,2.28,0.38], [0.18,2.48,0.46]], 0.026, [[0.25, [0.3,0.4,0.9], 0.17], [0.5, [0.9,0.5,0], 0.18], [0.75, [0.5,0.8,-0.5], 0.15]], AT, 0.3); tam(K, t, [s * 0.2,1.54,0.38], [s, -0.35,0], 0.22,0.2, la1, BAC, [0,1,0]);
      chan(r, s, [0.13,0.78,0.26], [0.15,0.44,0.24], [0.15,0.11,0.27], [0.1,0.055,0.038], sk, { kieu: 'guoc', f: 1, am: 0.62 }); chan(r, s, [0.13,0.8,-0.44], [0.16,0.48,-0.34], [0.15,0.11,-0.5], [0.14,0.065,0.038], sk, { kieu: 'guoc', ph: s > 0 ? PI : 0, am: 0.62, kn: -0.7 }); for (let i = 0; i < 5; i++) cau(K, b, [s * (0.12 + (i % 2) * 0.03), 0.94 - (i % 2) * 0.05,-0.45 + i * 0.12], [0.02,0.013,0.024], 0xffffff, { nho: 1, gl: 0.3, k: LONG }); }
    const o = tay(r, -1, [0.2,1.47,0.4], [0.42,1.36,0.52], [0.5,1.42,0.84], [0.062,0.05,0.042], sd, { di: 0.05, danh: 0.12, cx: 0.2, tay: 0.055 }), e = o.H, D = (y, z) => [e[0] - 0.01, e[1] + y, e[2] + z]; ong(K, o.lo, [D(-0.72,-0.26), D(-0.55,-0.08), D(-0.28,0.02), D(0,0.03), D(0.28,0.02), D(0.55,-0.08), D(0.72,-0.26)], [0.006,0.024,0.032,0.03,0.032,0.024,0.006], t2 => mix(BAC, acc, Math.abs(t2 - 0.5) * 2), { k: KIM, gl: 0.3, n: 6, m: 24 }); for (const y of HAI) ong(K, o.lo, [D(0.7 * y, -0.26), D(0,-0.42)], [0.006,0.006], 0xffffff, { gl: 0.7, n: 4, m: 2 }); // cung trăng
    luoi(K, o.lo, [D(0,-0.44), D(0.005,0.1), D(0.01,0.3)], [0.01,0.01,0.002], BAC, 0xffffff, 0.6); tt(K, o.lo, D(0,0.2), [0,0,1], 0.22,0.035, acc, 0xffffff, 0.7);
    tay(r, 1, [0.2,1.47,0.4], [0.42,1.36,0.28], [0.12,1.42,0.56], [0.062,0.05,0.042], sd, { di: 0.05, danh: 0.35, cx: 0.2, tay: 0.055 }); ong(K, t, [[0.16,1.24,0.22], [-0.16,1.62,0.2]], [0.06,0.07], la1, { k: KIM, m: 2 }); for (let i = 0; i < 4; i++) la(K, t, [-0.15 - (i % 2) * 0.04,1.6,0.18 + (i >> 1) * 0.04], [-0.4,0.9,0], 0.17,0.05,0xffffff, [0,0,1], 0.7);
    duoi(r, b, [[0,0.88,-0.58], [0,0.96,-0.68], [0,0.95,-0.78], [0,0.88,-0.84]], [0.04,0.06,0.05,0.004], dai(c, 0xffffff), { m: 10 }); K.add(b, () => loft([[0,0.99,0.18], [0,1.0,-0.05], [0,1.02,-0.36]], [[0.19,0.03], [0.21,0.03], [0.17,0.02]], { n: 10, m: 6 }), (q) => q < 0.12 || q > 0.88 ? BAC : la1, { k: VAI });
    return xong(r, { h: 2.0, r: 0.85, bon: 0.32, nhip: 4, van: 0.3 });
  }) },
  { n: 'Ngân Lộc Tướng', co: 1.2, look: { ...NGU, body: 0xc4b8b0 }, dung: D([0,1.0,0], (r, L, K, b, c, acc) => {
    const kl = C(0xe8f0f8), gi = C(0x2e3c68), sk = da2(c, mix(c, 0xffffff, 0.5));
    than(r, { hy: 1.02, ey: 1.2, vy: 1.54, z: 0.03, dau: [1.86,0.12], hong: [0.17,0.15], eo: [0.15,0.13], nguc: [0.27,0.19], co: 0.09 }, sk); const t = r.chest, h = r.head;
    giapThan(K, t, [[0,1.14,0.01], [0,1.32,0.02], [0,1.52,0.035], [0,1.64,0.04]], [[0.17,0.155], [0.225,0.19], [0.29,0.21], [0.2,0.15]], gi, kl); trang(K, t, [0,1.46,0.245], 0.075,0.028,0, acc, 0xffffff, 0.7,0.02);
    dau(r, [0,1.95,0.22], LOC(1.3), { col: c, mat: C(0xffffff), e: eL(1.05), iris: 0x9ac8ff, gl: 0.9, may: gi, tai: 'dai', ltai: 0.19 }); luoi(K, h, [[0,2.06,0.38], [0,2.14,0.24], [0,2.14,0.06]], [[0.03,0.02], [0.07,0.03], 0.004], kl, acc);
    for (const s of HAI) { gac(K, h, s, [[0.06,2.08,0.16], [0.26,2.16,0.02], [0.52,2.3,-0.04], [0.68,2.56,0.02], [0.62,2.82,0.1]], 0.036, [[0.22, [0.1,0.8,0.6], 0.24], [0.42, [0,1,0.2], 0.32], [0.6, [-0.2,1,0], 0.28], [0.72, [0.9,0.5,0], 0.2]], AT, 0.3); // gạc xòe rộng
      chan(r, s, [0.12,0.98,0], [0.19,0.62,0.16], [0.18,0.13,-0.06], [0.13,0.085,0.048], sk, { kieu: 'guoc', mong: 0x3a4468, am: 0.5, bap: 1.15 }); const l = r.chan.at(-1); giapVai(K, l.lo, [s * 0.19,0.61,0.2], [0.085,0.13,0.07], gi, kl, [PI / 2,0,0]); luoi(K, l.lo, [[s * 0.19,0.54,0.19], [s * 0.185,0.36,0.11], [s * 0.18,0.2,0.03]], [[0.05,0.02], [0.065,0.025], [0.05,0.02]], gi, kl);
      for (let i = 0; i < 3; i++) tam(K, t, [s * (0.24 + i * 0.03), 1.64 - i * 0.055,0.0], [s, 0.25 - i * 0.4,0], 0.32 - i * 0.03,0.27, gi, kl, [0,1,0]); }
    vt(K, b, [0,1.06,0], [0.185,0.165], 0.035, kl, { r: NAM }); for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.8; tam(K, b, [sin(a) * 0.17,1.06, cos(a) * 0.15], [sin(a) * 0.45,-1, cos(a) * 0.4], 0.36,0.17, gi, kl, tr3(a, 1,0)); }
    const cp = K.bone(t, [-0.16,1.62,-0.12]), c2 = K.bone(cp, [-0.25,1.1,-0.35]); K.add(cp, () => loft([[-0.14,1.66,-0.1], [-0.24,1.35,-0.26], [-0.3,0.95,-0.38], [-0.34,0.55,-0.52]], [[0.13,0.02], [0.24,0.025], [0.27,0.025], [0.3,0.01]], { n: 12, m: 12, fur: 0.12 }), dai(mix(acc, 0x6a8ad0,0.6), 0xf4f8ff), { k: VAI, w: (p, q) => [cp, c2, sm(0.3,0.7, q)] }); r.dua.push({ b: cp, am: 0.04, a: 0.25 }, { b: c2, am: 0.07, a: 0.3, ph: -0.7 });
    const o = tay(r, 1, [0.29,1.54,0.02], [0.5,1.26,0], [0.5,1.2,0.32], [0.075,0.065,0.055], sk, { di: 0.25, tay: 0.07 }), e = o.H; ong(K, o.lo, [o3(e, 0,-0.95,-0.1), o3(e, 0,0.75,0.08)], [0.022,0.022], gi, { k: KIM, n: 7, m: 2 }); const Z = e[2] + 0.09, Y = e[1]; K.add(o.lo, () => { const P = [], W = []; for (let i = 0; i <= 10; i++) { const a = -0.6 + i / 10 * 3.5; P.push([e[0], Y + 0.98 - cos(a) * 0.3, Z + sin(a) * 0.3 - 0.04]); W.push([0.014 * sin(i / 10 * PI) + 0.002,0.1 * sin(i / 10 * PI) + 0.003]); } return loft(P, W, { n: 4, m: 22, face: [1,0,0] }); }, q => mix(kl, acc, Math.abs(q - 0.5)), { k: KIM, gl: 0.35 }); tt(K, o.lo, [e[0], Y + 0.72, Z], [0,1,0], 0.3,0.035, kl, 0xffffff, 0.3); trang(K, o.lo, [e[0], Y - 0.95, e[2] - 0.1], 0.1,0.03,0, kl, acc, 0.3,0.02); // nguyệt đao
    tay(r, -1, [0.29,1.54,0.02], [0.48,1.24,-0.02], [0.44,0.98,0.16], [0.075,0.065,0.055], sk, { tay: 0.07 }); duoi(r, b, [[0,1.0,-0.13], [0,0.98,-0.24], [0,0.88,-0.32], [0,0.78,-0.34]], [0.04,0.06,0.05,0.004], dai(c, 0xffffff), { m: 8 });
    return xong(r, { h: 2.15, r: 0.85, nhip: 4 });
  }) },
  { n: 'Quảng Hàn Tiên', co: 1.2, look: { body: 0xfaf4ec, acc: 0xc8dcff, glow: 0xe8f0ff }, dung: D([0,1.0,0], (r, L, K, b, c, acc) => {
    const kl = C(0xf0dca0), v1 = C(0xf4f8ff), v2 = C(0x8aa4e0), v3 = C(0x4a5aa8), sk = da2(c, 0xffffff, 0.84);
    ao(r, 1.2,0.24, [0.125,0.11], [0.5,0.5], (t, a) => t > 0.95 ? kl : mix(v1, mix(v2, v3, sm(0.6,1, t)), sm(0.25,0.95, t)), { N: 12, zb: -0.14, mu: 1.25, rang: 0.05 }); ao(r, 1.2,0.62, [0.14,0.125], [0.32,0.3], (t) => t > 0.92 ? kl : mix(v2, v1, t), { N: 6, nep: 0.14, rang: 0.1, zb: -0.05 });
    than(r, { hy: 1.18, ey: 1.27, vy: 1.55, z: 0.01, dau: [1.9,0.08], hong: [0.125,0.11], eo: [0.12,0.105], nguc: [0.19,0.135], co: 0.068 }, (t, a, n, p) => p[1] > 1.64 ? sk(t, a, n) : Math.abs(p[0] - (1.6 - p[1]) * 0.28) < 0.022 && n[2] > 0 ? kl : mix(v2, v1, sm(1.3,1.6, p[1])), { k: VAI }); const t = r.chest, h = r.head; vt(K, b, [0,1.23,0], [0.135,0.12], 0.03, kl, { r: NAM });
    dau(r, [0,1.98,0.16], LOC(1.3), { col: c, mat: C(0xffffff), e: eL(1.2), iris: 0x9ab8ff, gl: 0.8, tai: 'la', ltai: 0.21, ctrong: C(0xf4c8d0) }); trang(K, h, [0,2.11,0.27], 0.045,0.018,0, kl, 0xffffff, 0.8,0.014);
    for (const s of HAI) gac(K, h, s, [[0.05,2.1,0.12], [0.2,2.24,0.04], [0.34,2.46,0.02], [0.32,2.74,0.06], [0.2,2.98,0.1]], 0.028, [[0.2, [0.1,0.7,0.7], 0.2], [0.38, [0.9,0.4,0], 0.24], [0.55, [0.9,0.7,0], 0.22], [0.7, [-0.5,0.9,0.1], 0.18], [0.82, [0.7,0.9,0], 0.16]], 0xf4f8ff, 0.45);
    const m = K.bone(t, [0,1.6,-0.3]); trang(K, m, [0,1.62,-0.32], 0.86,0.17,-0.55,0xfff2c0,0xffffff, 0.55,0.05); r.dua.push({ b: m, ax: 'z', am: 0.06, v: 0.7 }); for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.24; K.add(m, OCT, 0xffffff, { k: KIM, gl: 0.8, p: [sin(a) * 0.82,1.68 - cos(a) * 0.74,-0.32], s: 0.026 + (i % 3) * 0.013 }); } // vầng trăng và sao
    for (let i = 0; i < 7; i++) tuft(K, i < 3 ? h : t, [0,2.06 - i * 0.075,0.03 - i * 0.012], [(i % 2 ? 0.3 : -0.3), -0.4,-0.9], 0.36,0.07, dai(0xffffff, acc), { gl: 0.12 });
    const lua = q => mix(v1, v2, sm(0.35,1, q)); for (const s of HAI) { const o = tay(r, s, [0.18,1.55,0.01], s > 0 ? [0.4,1.34,0.08] : [0.42,1.38,0.02], s > 0 ? [0.3,1.5,0.38] : [0.68,1.5,0.2], [0.06,0.085,0.13], lua, { k: VAI, tay: 0.055, mau: sk, kt: LONG, di: 0.08, cx: 0.5, danh: s > 0 ? 1 : 0.6 }), e = o.E; duoi(r, o.lo, [e, o3(e, s * 0.04,-0.24,-0.04), o3(e, s * 0.07,-0.5,-0.1), o3(e, s * 0.05,-0.74,-0.14)], [[0.1,0.05], [0.14,0.035], [0.16,0.025], [0.18,0.008]], q => q > 0.93 ? kl : lua(0.4 + q * 0.6), { k: VAI, am: 0.08, m: 10, n: 8, face: [0,0.1,1] });
      if (s > 0) { cau(K, o.lo, o3(o.H, -0.02,0.17,0.02), 0.1,0xf4f8ff, { k: KIM, gl: 0.75 }); trang(K, o.lo, o3(o.H, -0.02,0.17,0.02), 0.16,0.02,0.4, kl, 0xffffff, 0.6,0.016); }
      const P = [[s * 0.2,1.3,-0.14], [s * 0.6,1.5,-0.34], [s * 0.96,1.2,-0.3], [s * 0.86,0.78,-0.24], [s * 1.08,0.42,-0.36]]; duoi(r, t, P, P.map((_, i) => [i === 4 ? 0.015 : 0.075,0.008]), dai(acc, 0xffffff), { k: VAI, gl: 0.15, am: 0.1, m: 22, n: 6, face: [0,0.3,1], z: 0.06 }); } // dải lụa
    may(K, b, [0,0.16,-0.12], 0.46,7,0xffffff, 0xa8bce8,0.25);
    return xong(r, { h: 2.18, r: 1.0, bay: 0.055, nd: 0.7 });
  }) },
];

// ======================================================================
// KỲ LÂN: lân mình dài cưỡi mây · chiến thần cầm hỏa thương · thánh lân bốn cánh chồm vó
// ======================================================================
const LANH = { body: 0xe8c25a, acc: 0x3fb7a0, glow: 0xffe08a }, LUA1 = C(0xffe07a), LUA2 = C(0xf0481a);
/** bờm lửa dọc các điểm P trên xương bs */
const bomLan = (K, f, P, l, w, c0, c1) => P.forEach((p, i) => { for (const s of HAI) tuft(K, f(i / (P.length - 1)), o3(p, s * 0.025,0,0), [s * 0.42,0.42,-0.85], l * (1 - 0.25 * i / P.length), w, dai(c0, c1), { gl: 0.22, up: 2 }); });
const dauLan = (r, HP, f, c, acc, x = {}) => { const K = r.K, h = r.head; dau(r, HP, LAN(f), { col: c, mat: mix(c, 0xfff8e0,0.5), k: VAY, e: eK(f * 1.05), iris: x.iris ?? 0xff8a30, gl: 0.8, may: acc, tai: 'la', ltai: 0.17 * f, nanh: 0.045 * f, ...x }); for (const s of HAI) ong(K, h, [[HP[0] + s * 0.05 * f, HP[1] - 0.05 * f, HP[2] + 0.3 * f], [HP[0] + s * 0.18 * f, HP[1] - 0.1 * f, HP[2] + 0.36 * f], [HP[0] + s * 0.28 * f, HP[1] + 0.02, HP[2] + 0.28 * f], [HP[0] + s * 0.4 * f, HP[1] - 0.05 * f, HP[2] + 0.2 * f]], [0.013 * f, 0.012 * f, 0.008 * f, 0.002], acc, { gl: 0.3, n: 5, m: 9 }); for (let i = -1; i <= 1; i++) tuft(K, h, [HP[0] + i * 0.035 * f, HP[1] - 0.1 * f, HP[2] + 0.2 * f], [i * 0.2,-1,-0.15], 0.17 * f, 0.03 * f, dai(acc, mix(acc, 0xffffff, 0.5))); };
const vayLan = (c, acc) => (t, a, n, p) => mix(da4(c, mix(c, 0xfff8dc, 0.7), 0.8)(t, a, n), acc, sm(0.55,0.95, n[1]) * 0.55);
HINH.kylan = [
  { n: 'Vân Du Lân', co: 1.15, look: LANH, dung: D([0,1.0,0], (r, L, K, b, c, acc) => {
    const sk = vayLan(c, acc); // mình dài uốn khúc
    r.head = K.bone(b, [0,1.56,0.66]); const h = r.head, P = [[0,1.6,0.72], [0,1.4,0.62], [0,1.08,0.6], [0.05,0.84,0.36], [0.14,0.88,0.02], [0.02,1.12,-0.3], [-0.14,1.14,-0.62], [-0.1,0.92,-0.9], [0.06,0.82,-1.16], [0.1,0.98,-1.42]], B = [[0,1.0,0.1], [0,1.12,-0.4], [-0.1,0.95,-0.85], [0.06,0.82,-1.15]], bs = []; let pr = b; for (const q of B) bs.push(pr = K.bone(pr, q));
    const wt = (p, t) => t < 0.14 ? [h, b, sm(0,0.12, t)] : t < 0.4 ? [b, bs[0], sm(0.26,0.4, t)] : t < 0.6 ? [bs[0], bs[1], sm(0.45,0.6, t)] : t < 0.78 ? [bs[1], bs[2], sm(0.63,0.78, t)] : [bs[2], bs[3], sm(0.8,0.95, t)];
    K.add(b, () => loft(P, [0.11,0.135,0.18,0.2,0.185,0.175,0.165,0.13,0.09,0.05], { n: 12, m: 52 }), sk, { k: VAY, w: wt }); r.duoi.push({ b: bs, am: 0.1, v: 2, a: 0, e: P.at(-1) });
    dauLan(r, [0,1.7,0.84], 1.3, c, acc); gai(K, h, [0,1.86,0.88], [0,1,0.12], 0.5,0.042, dai(0xffe7a0,0xffffff), { gl: 0.35, cong: [0,0,0.1] }); for (const s of HAI) gai(K, h, [s * 0.1,1.84,0.76], [s * 0.5,0.6,-0.9], 0.34,0.03,0xffe7a0, { cong: [0,0.3,0] });
    bomLan(K, k => k < 0.4 ? h : b, [[0,1.86,0.7], [0,1.76,0.6], [0,1.62,0.54], [0,1.46,0.48], [0,1.28,0.44], [0,1.12,0.38]], 0.36,0.075, acc, mix(acc, 0xffffff, 0.55)); for (let i = 0; i < 9; i++) { const k = i / 8, q = [0.13 - k * 0.2,1.06 + sin(k * 4.2 - 0.6) * 0.17 + 0.03,0.12 - k * 1.05]; tuft(K, bs[k < 0.4 ? 0 : k < 0.75 ? 1 : 2], q, [0,0.8,-0.8], 0.22,0.055, dai(acc, mix(acc, 0xffffff, 0.5)), { gl: 0.2 }); }
    const e = P.at(-1); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; tuft(K, bs[3], o3(e, 0,-0.02,0.04), [sin(a) * 0.55, cos(a) * 0.7 + 0.2,-0.75], 0.42 - Math.abs(a) * 0.08,0.08, dai(acc, 0xe8fff4), { gl: 0.3 }); }
    for (const s of HAI) { const o = { k: VAY, kieu: 'khong', mong: 0xfff0c0, mau: c, am: 0.35, kn: 0.4 }; chan(r, s, [0.15,0.98,0.52], [0.32,0.72,0.5], [0.3,0.54,0.68], [0.09,0.07,0.055], sk, { ...o, f: 1 }); chan(r, s, [0.12,1.02,-0.62], [0.3,0.78,-0.54], [0.28,0.56,-0.68], [0.1,0.075,0.055], sk, { ...o, cha: bs[1], ph: s > 0 ? PI : 0 }); flame(K, r.chan.at(-1).lo, [s * 0.28,0.6,-0.72], 0.24,0.04,1); flame(K, r.chan.at(-2).lo, [s * 0.32,0.6,0.6], 0.24,0.04,1); }
    may(K, b, [0,0.32,0.5], 0.34,6,0xfffaf0,0xc8dcc8,0.2); may(K, bs[1], [0,0.36,-0.6], 0.32,6,0xfffaf0,0xc8dcc8,0.2,1);
    return xong(r, { h: 1.92, r: 1.15, bay: 0.07 });
  }) },
  { n: 'Hỏa Lân Thần', co: 1.2, look: { ...LANH, body: 0xdca040, glow: 0xff9a3a }, dung: D([0,0.98,0], (r, L, K, b, c, acc) => {
    const kl = C(0xffd45a), gi = C(0x14564e), sk = (t, a, n, p) => da2(c, mix(c, 0xfff0c0,0.6))(t, a, n);
    than(r, { hy: 1.0, ey: 1.2, vy: 1.56, z: 0.04, dau: [1.86,0.14], hong: [0.2,0.17], eo: [0.18,0.155], nguc: [0.33,0.22], co: 0.115 }, sk, { k: VAY }); const t = r.chest, h = r.head;
    giapThan(K, t, [[0,1.14,0.02], [0,1.32,0.03], [0,1.54,0.05], [0,1.66,0.06]], [[0.2,0.18], [0.27,0.22], [0.35,0.245], [0.25,0.18]], gi, kl); tt(K, t, [0,1.44,0.27], [0,1,0.1], 0.2,0.075, LUA2, LUA1,0.8);
    dauLan(r, [0,1.95,0.24], 1.25, c, acc, { iris: 0xffe050 }); luoi(K, h, [[0,2.1,0.3], [0,2.4,0.4], [0,2.74,0.36]], [[0.045,0.045], [0.032,0.032], 0.002], kl, 0xffffff, 0.4); for (const s of HAI) { gai(K, h, [s * 0.12,2.06,0.16], [s * 0.8,0.5,-0.4], 0.4,0.042, dai(gi, kl), { cong: [0,0.4,0] }); }
    for (let i = 0; i < 8; i++) flame(K, i < 4 ? h : t, [0,2.12 - i * 0.075,0.1 - i * 0.03], 0.36 - i * 0.015,0.075,1.1,0.7);
    vt(K, b, [0,1.06,0], [0.21,0.185], 0.04, kl, { r: NAM }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.75; tam(K, b, [sin(a) * 0.2,1.06, cos(a) * 0.17], [sin(a) * 0.5,-1, cos(a) * 0.4], 0.42,0.18, gi, kl, tr3(a, 1,0)); }
    for (const s of HAI) { chan(r, s, [0.14,0.96,0], [0.22,0.6,0.15], [0.21,0.14,-0.06], [0.145,0.095,0.06], sk, { k: VAY, kieu: 'guoc', mong: kl }); const l = r.chan.at(-1); for (const o of HAI) flame(K, l.lo, [s * 0.21 + o * 0.05,0.16,-0.09], 0.26,0.05,1); giapVai(K, l.lo, [s * 0.22,0.59,0.19], [0.095,0.13,0.08], gi, kl, [PI / 2,0,0]);
      giapVai(K, t, [s * 0.42,1.62,0.01], [0.22,0.17,0.21], gi, kl, [0,0, -s * 0.6]); for (let i = 0; i < 3; i++) flame(K, t, [s * (0.4 + i * 0.07), 1.76 - i * 0.05,0.05 - i * 0.05], 0.3 - i * 0.04,0.065,0.8);
      const v = K.bone(t, [s * 0.44,1.98,-0.36]), p = v.at; vt(K, v, p, 0.24,0.035, kl, { m: 20 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = [sin(a), cos(a), 0]; tt(K, v, cong(p, d, 0.25), [d[0] + d[1] * 0.7, d[1] - d[0] * 0.7,0], 0.2,0.045, LUA2, LUA1,0.8); if (i % 2) ong(K, v, [p, cong(p, d, 0.24)], [0.012,0.012], kl, { n: 4, m: 1 }); } r.quay.push({ b: v, v: -s * 2.6 }); } // hai phong hỏa luân sau vai
    const o = tay(r, 1, [0.36,1.55,0.02], [0.58,1.26,-0.02], [0.58,1.16,0.3], [0.1,0.085,0.07], sk, { k: VAY, vuot: 0xfff0c0, di: 0.25 }), e = o.H; ong(K, o.lo, [o3(e, 0.02,-0.6,-0.66), o3(e, -0.03,0.5,0.56)], [0.024,0.024], 0x8a2818, { k: KIM, n: 7, m: 2 }); const q = o3(e, -0.03,0.49,0.55), d = [-0.02,0.67,0.74]; luoi(K, o.lo, [q, cong(q, d, 0.14), cong(q, d, 0.5)], [[0.035,0.03], [0.085,0.03], 0.003], kl, LUA1,0.4); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; tuft(K, o.lo, q, [cos(a) * 0.6, sin(a) * 0.5 - 0.5,-0.3], 0.2,0.04, dai(LUA2, LUA1), { gl: 0.5 }); } // hỏa thương cầm chéo
    tay(r, -1, [0.36,1.55,0.02], [0.6,1.28,-0.04], [0.56,1.0,0.16], [0.1,0.085,0.07], sk, { k: VAY, vuot: 0xfff0c0 });
    const dd = duoi(r, b, [[0,0.98,-0.15], [0,0.8,-0.4], [0.02,0.74,-0.68], [0,0.94,-0.92], [0,1.2,-0.98]], [0.09,0.08,0.065,0.05,0.03], sk, { k: VAY }); for (let i = 0; i < 5; i++) flame(K, dd.b[2], [(i - 2) * 0.05, dd.e[1] - 0.08, dd.e[2]], 0.4 - Math.abs(i - 2) * 0.07,0.07,0.5 + (i % 2) * 0.4);
    return xong(r, { h: 2.16, r: 0.95, nhip: 4 });
  }) },
  { n: 'Thiên Lân Hoàng', co: 1.15, look: { body: 0xfff0c4, acc: 0x4cc8b0, glow: 0xffe8a0 }, dung: D([0,0.96,-0.1], (r, L, K, b, c, acc) => {
    const kl = C(0xffd45a), tr = C(0xffffff), sk = (t, a, n, p) => mix(da2(c, tr, 0.85)(t, a, n), acc, sm(0.5,0.95, n[1] * 0.5 - n[2] * 0.8) * 0.45); // thân chồm dựng chếch
    const e = [0,2.0,0.42]; r.head = K.bone(b, [0,1.94,0.36]); const h = r.head; K.add(b, () => loft([[0,0.8,-0.52], [0,0.84,-0.42], [0,1.0,-0.22], [0,1.24,0.02], [0,1.46,0.18], [0,1.72,0.24], [0,1.92,0.3], e], [0.02,0.17, [0.21,0.22], 0.18, [0.225,0.23], 0.16,0.12,0.09], { n: 14, m: 20 }), sk, { k: VAY, w: (p, t) => [b, h, sm(0.78,0.95, t)] });
    dauLan(r, [0,2.06,0.5], 1.25, c, acc, { iris: 0x6af0d8, gl: 0.9 }); gai(K, h, [0,2.2,0.52], [0,1,0.25], 0.62,0.045, dai(kl, tr), { gl: 0.55 }); for (const s of HAI) gac(K, h, s, [[0.1,2.2,0.42], [0.22,2.32,0.28], [0.3,2.52,0.2], [0.24,2.74,0.22]], 0.032, [[0.4, [0.8,0.5,0], 0.2], [0.65, [0.6,0.8,-0.3], 0.18]], kl, 0.4);
    bomLan(K, k => k < 0.45 ? h : b, [[0,2.2,0.36], [0,2.1,0.26], [0,1.96,0.2], [0,1.82,0.14], [0,1.66,0.08], [0,1.5,0.0]], 0.42,0.085, acc, tr);
    for (const s of HAI) { const o = { k: VAY, kieu: 'guoc0', mong: kl }; // hai chân sau đạp mây, hai chân trước co lên
      chan(r, s, [0.15,0.94,-0.3], [0.2,0.62,-0.1], [0.19,0.3,-0.36], [0.17,0.09,0.055], sk, { ...o, kieu: 'khong', am: 0.22, kn: -0.3 }); chan(r, s, [0.17,1.38,0.26], [0.22, s > 0 ? 1.34 : 1.2,0.64], [0.2, s > 0 ? 1.02 : 0.88,0.62], [0.11,0.07,0.05], sk, { ...o, kieu: 'khong', f: 1, am: 0.25, kn: 0.3 });
      for (const l of r.chan.slice(-2)) flame(K, l.lo, [l.lo.at[0], l.f ? (s > 0 ? 1.06 : 0.92) : 0.34, l.f ? 0.58 : -0.42], 0.3,0.07,0.9);
      const w = { c0: c, c1: tr, gl: 0.18, up: [0,0.15,1], w: 0.17, am: 0.12, v: 1.7 }; canhL(r, b, s, [0.14,1.5,0.02], [0.62,1.98,-0.18], [1.12,2.5,-0.3], { ...w, d0: [0.7,0.75,-0.1], d1: [0.45,-0.75,-0.25], l: 0.78, n: 10, rr: 0.07 }); canhL(r, b, s, [0.14,1.26,-0.12], [0.56,1.34,-0.3], [0.98,1.36,-0.4], { ...w, c1: mix(acc, tr, 0.45), d0: [1,0.1,-0.15], d1: [0.35,-0.95,-0.25], l: 0.56, n: 8, rr: 0.055, ph: -0.8 }); }
    for (const [x, j] of [[-0.35,0], [0,1], [0.35,2]]) duoi(r, b, [[x * 0.1,0.86,-0.48], [x * 0.5,0.74,-0.76], [x * 1.1,0.84,-1.04], [x * 1.5,1.12,-1.22], [x * 1.6,1.42,-1.2]], [0.06,0.1,0.12,0.09,0.004], dai(acc, tr, 0.2,0.95), { fur: 0.16, gl: 0.2, am: 0.12, a: 0, n: 6, m: 10 });
    vt(K, h, [0,2.12,0.14], 0.44,0.02, kl, { gl: 0.6, m: 26, n: 4 }); vt(K, b, [0,1.62,0.22], [0.21,0.2], 0.03, kl, { r: [1.0,0,0] }); may(K, b, [0,0.16,-0.2], 0.55,6, tr, 0xe8cc88,0.25);
    return xong(r, { h: 2.26, r: 1.2, bay: 0.06, nd: 0.6 });
  }) },
];

// ======================================================================
// BẠCH TRẠCH: thư sinh cầm quyển trục · dực thú hai chân lưỡi gió · thần trạch sáu cánh không chân
// ======================================================================
const TRA = { body: 0xfafaff, acc: 0x8ac8ff, glow: 0xd8f0ff }, G1 = C(0x7ab8f0), G2 = C(0xe8f8ff);
const sungTrach = (K, h, HP, f, c0, c1) => { for (const s of HAI) ong(K, h, [[HP[0] + s * 0.09 * f, HP[1] + 0.12 * f, HP[2] - 0.02], [HP[0] + s * 0.24 * f, HP[1] + 0.2 * f, HP[2] - 0.14 * f], [HP[0] + s * 0.32 * f, HP[1] + 0.06 * f, HP[2] - 0.22 * f], [HP[0] + s * 0.38 * f, HP[1] - 0.04 * f, HP[2] - 0.06 * f], [HP[0] + s * 0.42 * f, HP[1] + 0.06 * f, HP[2] + 0.08 * f]], [0.045 * f, 0.042 * f, 0.034 * f, 0.022 * f, 0.002], dai(c0, c1), { k: KIM, gl: 0.15, n: 7, m: 14, fur: 0.12 }); }; // sừng cuộn như sừng cừu
HINH.bachtrach = [
  { n: 'Tuệ Thư Sinh', co: 1.2, look: { ...TRA, body: 0xeef2fa }, dung: D([0,0.8,0], (r, L, K, b, c, acc) => {
    const v1 = C(0x3a5c94), v2 = C(0xf0f4fa), kl = C(0xe0c070), sk = da2(c, 0xffffff, 0.82), giay = C(0xf8ecc8);
    for (const s of HAI) chan(r, s, [0.1,0.7,0], [0.12,0.4,0.03], [0.12,0.11,0], [0.08,0.07,0.06], v2, { k: VAI, kieu: 'ung', mau: C(0x2a3a5c), mong: kl, am: 0.42 });
    ao(r, 0.98,0.14, [0.19,0.165], [0.36,0.33], (t, a) => t > 0.94 ? kl : Math.abs(a - 0.5) > 0.42 ? v2 : mix(v1, dark(v1,0.7), t), { N: 8, zb: -0.02 });
    than(r, { hy: 0.94, ey: 1.1, vy: 1.42, z: 0.02, dau: [1.72,0.1], hong: [0.19,0.165], eo: [0.185,0.16], nguc: [0.25,0.18], co: 0.1 }, (t, a, n, p) => p[1] > 1.55 ? sk(t, a, n) : n[2] > 0 && Math.abs(p[0]) < (p[1] - 1.12) * 0.26 ? v2 : v1, { k: VAI }); const t = r.chest, h = r.head; vt(K, b, [0,1.02,0], [0.205,0.18], 0.035, kl, { r: NAM }); ong(K, b, [[0.08,1.0,0.18], [0.1,0.8,0.24], [0.1,0.58,0.29]], [0.014,0.014,0.014], acc, { m: 5 }); cau(K, b, [0.1,0.72,0.265], [0.045,0.045,0.015], 0x9af0c8, { k: KIM, nho: 1 });
    const HP = [0,1.82,0.2]; dau(r, HP, LAN(1.2), { col: c, mat: C(0xffffff), e: eK(1.35), iris: 0x5a9ae8, may: G1, tai: 'la', ltai: 0.17, ctai: G1 }); sungTrach(K, h, HP, 1.05,0x8a9ab8,0xe8f0ff);
    K.add(h, () => new THREE.CylinderGeometry(0.1,0.13,0.2,10), (q, a, n) => dark(v1,0.8), { k: VAI, p: [0,2.05,0.1], r: [-0.15,0,0] }); vt(K, h, [0,1.98,0.11], 0.135,0.018, kl, { r: [PI / 2 - 0.15,0,0], m: 14 }); for (const s of HAI) duoi(r, h, [[s * 0.1,2.08,0.02], [s * 0.24,2.1,-0.08], [s * 0.36,1.92,-0.14], [s * 0.4,1.66,-0.18]], [[0.03,0.006], [0.045,0.006], [0.05,0.006], [0.055,0.004]], v1, { k: VAI, m: 10, n: 6, am: 0.12, face: [0,0,1] }); // mũ thư sinh hai dải
    for (let i = 0; i < 5; i++) tuft(K, h, [(i - 2) * 0.03,1.72,0.36 - Math.abs(i - 2) * 0.02], [(i - 2) * 0.1,-1,0.05], 0.27 - Math.abs(i - 2) * 0.04,0.032, dai(0xffffff, acc));
    const lua = q => q > 0.9 ? kl : mix(v1, mix(v1, acc, 0.4), q); const o = tay(r, 1, [0.24,1.42,0.01], [0.42,1.18,0.06], [0.34,1.22,0.36], [0.075,0.1,0.15], lua, { k: VAI, tay: 0.06, mau: sk, kt: LONG, di: 0.2 }), e = o.H; // bút lông lớn
    ong(K, o.lo, [o3(e, 0.06,0.5,-0.1), o3(e, 0,0,0), o3(e, -0.02,-0.2,0.05)], [0.018,0.022,0.024], 0x6a4a30, { m: 4 }); ong(K, o.lo, [o3(e, -0.02,-0.18,0.045), o3(e, -0.03,-0.28,0.07), o3(e, -0.04,-0.44,0.1)], [0.03,0.05,0.002], dai(0xffffff, G1,0.3,0.8), { k: LONG, gl: 0.2 });
    const o2 = tay(r, -1, [0.24,1.42,0.01], [0.42,1.18,0.08], [0.3,1.16,0.38], [0.075,0.1,0.15], lua, { k: VAI, tay: 0.06, mau: sk, kt: LONG, di: 0.08, danh: 0.3 }), f = o2.H; K.add(o2.lo, () => loft([o3(f, -0.02,0.08,-0.34), o3(f, -0.02,0.09,0), o3(f, 0.0,0.02,0.22), o3(f, 0.02,-0.3,0.3), o3(f, 0.02,-0.62,0.26)], [[0.15,0.006], [0.15,0.006], [0.15,0.006], [0.15,0.006], [0.15,0.006]], { n: 6, m: 18 }), (q) => sin(q * 70) > 0.75 ? C(0x8a9ac0) : giay, { k: VAI, gl: 0.12 }); for (const [y, z] of [[0.08,-0.34], [-0.62,0.26]]) ong(K, o2.lo, [[f[0] - 0.22, f[1] + y, f[2] + z], [f[0] + 0.2, f[1] + y, f[2] + z]], [0.03,0.03], kl, { k: KIM, m: 1, n: 7 });
    for (const x of [-1,0,1]) duoi(r, b, [[x * 0.05,0.86,-0.18], [x * 0.2,0.72,-0.46], [x * 0.42,0.86,-0.7], [x * 0.52,1.16,-0.76], [x * 0.5,1.42,-0.66]], [0.05,0.1,0.13,0.1,0.004], dai(c, G1,0.5,0.95), { fur: 0.16, am: 0.13, n: 7, m: 14 });
    return xong(r, { h: 2.0, r: 0.8, nhip: 3.6, nga: 0.06 });
  }) },
  { n: 'Phong Dực Trạch', co: 1.1, look: { ...TRA, body: 0xd4e0f0 }, dung: D([0,1.1,0], (r, L, K, b, c, acc) => {
    const dm = C(0x33558a), sk = (t, a, n, p) => mix(da4(c, 0xffffff)(t, a, n), dm, sm(0.3,0.9, n[1]) * 0.55);
    thanNgang(r, { Y: 1.08, Z: 0.4, hong: 0.18, eo: 0.17, nguc: 0.27, co: [[0,1.24,0.6], [0,1.44,0.8], [0,1.58,0.98]], cr: [0.19,0.13,0.1] }, sk, { fur: 0.05 });
    const h = r.head, HP = [0,1.62,1.1]; dau(r, HP, LAN(1.35), { col: c, mat: C(0xffffff), e: eK(1.15), iris: 0x5af0ff, gl: 0.9, may: dm, nanh: 0.1, tai: 'la', ltai: 0.24, ctai: dm }); for (const s of HAI) { for (let i = 0; i < 3; i++) gai(K, h, [s * (0.08 + i * 0.03), 1.8 - i * 0.05,1.04 - i * 0.06], [s * (0.3 + i * 0.3), 0.55 - i * 0.2,-1], 0.58 - i * 0.13,0.042, dai(dm, G2), { cong: [0,0.12,0], gl: 0.12 }); gai(K, h, [s * 0.05,1.5,1.34], [s * 0.3,-1,0.3], 0.1,0.02,0xffffff); } gai(K, h, [0,1.76,1.24], [0,0.8,0.5], 0.3,0.036, dai(G1, G2), { gl: 0.4 });
    for (let i = 0; i < 8; i++) tuft(K, i < 3 ? h : b, [0,1.74 - i * 0.055,0.96 - i * 0.12], [i % 2 ? 0.25 : -0.25,0.65,-0.9], 0.32,0.075, dai(dm, G2), { gl: 0.12, up: 2 }); for (let i = -2; i <= 2; i++) tuft(K, b, [i * 0.06,1.05,0.62 - Math.abs(i) * 0.03], [i * 0.25,-0.9,0.3], 0.28,0.07, dai(0xffffff, acc));
    for (const s of HAI) { chan(r, s, [0.17,1.06,-0.16], [0.27,0.66,0.16], [0.25,0.12,-0.02], [0.2,0.1,0.075], sk, { kieu: 'banh', mong: dm, mau: c, am: 0.6 }); // hai chân săn mồi
      const A = [0.2,1.24,0.3], B = [0.66,1.62,0.1], D = [1.0,1.5,0.28], w = canhL(r, b, s, A, B, D, { d0: [0.75,-0.5,-0.65], d1: [0.05,-0.25,-1], l: 0.92, w: 0.19, n: 11, c0: mix(c, dm, 0.35), c1: G2, k: KIM, gl: 0.14, up: [0,1,0.3], am: 0.16, v: 1.8, rr: 0.085, uon: 0 }); // cánh tay, lông cứng như lưỡi dao
      for (let i = 0; i < 3; i++) luoi(K, w.b2, [[s * (0.98 + i * 0.02), 1.5,0.27 - i * 0.05], [s * (1.12 + i * 0.05), 1.34 - i * 0.02,0.4 - i * 0.1], [s * (1.14 + i * 0.08), 1.08,0.46 - i * 0.14]], [[0.03,0.03], [0.045,0.018], 0.002], dm, G2,0.2); gai(K, w.b2, [s * 0.66,1.64,0.12], [s * 0.2,0.9,0.5], 0.24,0.04, dai(dm, G2)); }
    for (const x of [-1,0,1]) { const d = duoi(r, b, [[x * 0.04,1.08,-0.42], [x * 0.16,1.02,-0.74], [x * 0.3,1.08,-1.06], [x * 0.4,1.26,-1.34]], [0.09,0.07,0.05,0.03], sk, { am: 0.12, n: 7, m: 11 }); luoi(K, d.b[2], [cong(d.e, [0,-0.1,0.2], 0.3), d.e, cong(d.e, [x * 0.3,0.6,-0.75], 0.42)], [[0.02,0.02], [0.1,0.02], 0.002], dm, G2,0.3); }
    return xong(r, { h: 1.85, r: 1.1, bon: 0.2, nhip: 3.6 });
  }) },
  { n: 'Vạn Tượng Trạch', co: 1.15, look: { body: 0xf8f6fc, acc: 0xa8d4ff, glow: 0xe8f6ff }, dung: D([0,1.0,0], (r, L, K, b, c, acc) => {
    const kl = C(0xf2d272), sk = da2(c, 0xffffff, 0.84), lo = C(0x6a9ae0); r.chest = K.bone(b, [0,1.15,0]); const t = r.chest; r.head = K.bone(t, [0,1.78,0.1]); const h = r.head;
    K.add(t, () => loft([[0,1.0,-0.02], [0,1.18,0], [0,1.45,0.04], [0,1.66,0.05], [0,1.84,0.1]], [[0.17,0.16], [0.18,0.165], [0.25,0.2], [0.17,0.14], 0.1], { n: 15, m: 16, fur: 0.04 }), sk, { w: (p, q) => [t, h, sm(0.8,1, q)] });
    const d = duoi(r, b, [[0,1.12,0], [0,0.88,0.03], [0.02,0.62,-0.02], [0.12,0.4,-0.16], [0.06,0.24,-0.4], [-0.16,0.24,-0.58], [-0.34,0.4,-0.62]], [0.175,0.19,0.16,0.125,0.095,0.06,0.004], dai(c, lo, 0.35,1), { n: 13, m: 30, am: 0.09, a: 0.25, gl: 0.08, fur: 0.05 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, y = 1.06 - (i % 2) * 0.1; K.add(b, () => feather([sin(a) * 0.14, y, cos(a) * 0.13], tr3(a, 0.5,-1), 0.42,0.17, tr3(a, 1,0.4), -0.03), dai(c, acc), { k: VU }); } // thân dưới là dải mây, không chân
    const HP = [0,1.92,0.22]; dau(r, HP, LAN(1.3), { col: c, mat: C(0xffffff), k: LONG, e: eK(1.25), iris: 0x8ad8ff, gl: 0.9, may: kl, tai: 'la', ltai: 0.2, ctai: acc }); sungTrach(K, h, HP, 1.35, kl, 0xfffbe8); gai(K, h, [0,2.08,0.28], [0,1,0.12], 0.46,0.04, dai(kl, 0xffffff), { gl: 0.5 }); eye(K, h, [0,2.03,0.385], 0.034,0,0xffd060, { gl: 0.9, pitch: -0.5 }); // thiên nhãn
    const lt = { c0: c, up: [0,0.1,1], w: 0.16, v: 1.5, am: 0.09 }; for (const s of HAI) { canhL(r, t, s, [0.12,1.6,-0.08], [0.46,2.08,-0.2], [0.78,2.66,-0.24], { ...lt, c1: acc, d0: [0.5,0.9,0], d1: [0.75,-0.35,-0.1], l: 0.66, n: 9, rr: 0.06, gl: 0.16 }); canhL(r, t, s, [0.14,1.5,-0.12], [0.66,1.72,-0.26], [1.2,1.94,-0.32], { ...lt, c1: lo, d0: [0.95,0.2,0], d1: [0.35,-0.9,-0.1], l: 0.66, n: 9, rr: 0.06, gl: 0.12, ph: -0.7 }); canhL(r, t, s, [0.12,1.36,-0.1], [0.46,1.2,-0.22], [0.86,0.86,-0.26], { ...lt, c1: acc, d0: [0.6,-0.8,0], d1: [0.0,-1,-0.05], l: 0.54, n: 7, rr: 0.05, gl: 0.16, ph: -1.4 });
      tay(r, s, [0.22,1.52,0.04], [0.38,1.28,0.12], [0.13,1.22,0.38], [0.08,0.065,0.055], sk, { di: 0.05, tay: 0.06, cx: 0.6, danh: 1 }); vt(K, r.tay.at(-1).lo, [s * 0.17,1.225,0.34], 0.07,0.018, kl, { r: [0, s * 0.9,0], m: 12 }); }
    cau(K, t, [0,1.36,0.46], 0.085, G2, { k: KIM, gl: 0.8 }); vt(K, t, [0,1.58,0.05], [0.2,0.175], 0.028, kl, { r: [1.3,0,0] });
    for (const x of [-1,1]) duoi(r, b, [[x * 0.08,0.96,-0.12], [x * 0.3,0.72,-0.34], [x * 0.56,0.5,-0.4], [x * 0.7,0.62,-0.38], [x * 0.74,0.84,-0.32]], [0.05,0.09,0.1,0.07,0.004], dai(c, lo, 0.4,1), { fur: 0.15, n: 7, m: 13, am: 0.12, a: 0 });
    const v = K.bone(b, [0,1.1,0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.add(v, () => new THREE.BoxGeometry(0.13,0.19,0.012), (q, x, n) => Math.abs(n[2]) > 0.8 || Math.abs(n[0]) > 0.5 ? mix(acc, kl, i % 2 ? 0.8 : 0) : kl, { k: KIM, gl: 0.45, p: [sin(a) * 0.82,0.98 + (i % 2) * 0.06, cos(a) * 0.82], r: [0, a, 0] }); } vt(K, v, [0,0.99,0], 0.82,0.01, kl, { r: NAM, gl: 0.5, m: 32, n: 4 }); r.quay.push({ b: v, ax: 'y', v: 0.5 }); // vòng thẻ bùa vạn vật
    return xong(r, { h: 2.12, r: 1.2, bay: 0.06, nd: 0.7 });
  }) },
];

// ======================================================================
// MỘC LINH TINH: tiên hoa áo cánh hoa · cổ thụ đi bằng rễ · thần cây trên đảo nổi
// ======================================================================
const MOC = { body: 0x7a5a3a, acc: 0x7fd06a };
/** mặt gỗ: hai mắt, má, miệng ở mặt trước */
const matGo = (K, b, y, z, f, iris, gl, may) => { for (const s of HAI) { eye(K, b, [s * 0.095 * f, y, z], 0.052 * f, s * 0.34, iris, { gl }); if (may) ong(K, b, [[s * 0.03 * f, y + 0.045 * f, z + 0.05 * f], [s * 0.1 * f, y + 0.095 * f, z + 0.04 * f], [s * 0.19 * f, y + 0.12 * f, z - 0.03 * f]], [0.02 * f, 0.03 * f, 0.004], may, { n: 6, m: 5, k: LONG, face: [0,1,0] }); else cau(K, b, [s * 0.16 * f, y - 0.085 * f, z - 0.025 * f], [0.036 * f, 0.02 * f, 0.012 * f], 0xf09a90, { k: DA, ao: 0, nho: 1, r: [0, s * 0.6,0] }); } ong(K, b, [[-0.045 * f, y - 0.1 * f, z + 0.018 * f], [0, y - (may ? 0.095 : 0.125) * f, z + 0.03 * f], [0.045 * f, y - 0.1 * f, z + 0.018 * f]], [0.004,0.011 * f, 0.004], 0x2a1610, { n: 5, m: 5, face: [0,1,0], ao: 0 }); };
HINH.mocinh = [
  { n: 'Bách Hoa Linh', look: { body: 0xc89a6a, acc: 0x8ede78 }, dung: D([0,0.85,0], (r, L, K, b, c, acc) => {
    const h1 = C(0xf28ab4), h2 = C(0xffe4ee), vg = C(0xffd45a), go = mix(c, 0xf8dcb0,0.55), sk = voCay(go, 0.82);
    for (const s of HAI) chan(r, s, [0.09,0.8,0], [0.12,0.45,0.04], [0.11,0.08,0], [0.065,0.05,0.04], sk, { kieu: 'banh', am: 0.5 });
    for (let j = 0; j < 3; j++) { const q = K.bone(b, [0,0.98 - j * 0.02,0]); r.dua.push({ b: q, am: 0.03, v: 1.7, ph: -j * 0.6, a: 0.12 }, { b: q, ax: 'z', am: 0.03, v: 1.2, ph: j }); for (let i = 0; i < 8; i++) { const a = (i + j * 0.5) / 8 * TAU; K.add(q, () => feather(tr3(a, 0.08,1.0 - j * 0.03), [sin(a) * (1.05 - j * 0.32), -0.8 - j * 0.1, cos(a) * (1.05 - j * 0.32)], 0.52 + j * 0.13,0.36, tr3(a, 0.6,1), 0.09 - j * 0.03), dai(j ? h2 : vg, mix(h1,0xffffff, j * 0.2)), { k: TRON }); } } // váy cánh hoa ba lớp
    than(r, { hy: 0.96, ey: 1.08, vy: 1.3, dau: [1.52,0.02], hong: [0.13,0.115], eo: [0.1,0.09], nguc: [0.15,0.115], co: 0.06 }, (t, a, n, p) => p[1] < 1.36 ? mix(dark(acc, 0.6), acc, sm(1.0,1.36, p[1])) : go, { k: TRON }); const t = r.chest, h = r.head; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; la(K, t, [sin(a) * 0.1,1.38, cos(a) * 0.08], tr3(a, 1,-0.25), 0.2,0.12, acc, [0,1,0]); }
    K.add(h, () => new THREE.SphereGeometry(1,18,13), go, { k: TRON, p: [0,1.72,0.03], s: [0.235,0.22,0.21] }); matGo(K, h, 1.71,0.222,1.1,0x4ab85a, 0.3);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const a = PI * (0.32 + j * 0.02) + i / 10 * PI * 1.36; la(K, h, [sin(a) * 0.17,1.86 - j * 0.07, cos(a) * 0.15], [sin(a) * 0.55,-0.75 - j * 0.15, cos(a) * 0.5], 0.36 + j * 0.13,0.17, mix(acc, 0x4a9a5a, j * 0.3 + bam(i, j) * 0.2), tr3(a, 1,0.6)); } // tóc lá
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; la(K, h, tr3(a, 0.04,1.93), tr3(a, 1, i % 9 < 2 || i > 7 ? 0.1 : -0.12), 0.24,0.17, acc, [0,1,0]); } for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = (i + j * 0.5) / 6 * TAU; K.add(h, () => feather([0.13 + sin(a) * 0.02,1.95,0.1 + cos(a) * 0.02], [sin(a) + 0.3,0.55 + j * 0.8, cos(a) + 0.2], 0.2 - j * 0.04,0.13, [0,1,0], -0.04), dai(j ? h2 : h1, j ? C(0xffffff) : h2), { k: TRON }); } cau(K, h, [0.15,2.0,0.12], 0.04, vg, { gl: 0.4, nho: 1 });
    for (const s of HAI) { for (let j = 0; j < 2; j++) { const a = [s * 0.05,1.3 - j * 0.08,-0.12], w = K.bone(t, a), d = j ? [s * 0.9,-0.42,-0.35] : [s * 0.85,0.75,-0.35]; K.add(w, () => feather(a, d, j ? 0.62 : 0.95, j ? 0.36 : 0.46, [0,0.2,1], 0.05), dai(mix(acc, 0xffffff, 0.25), h2,0.2,0.95), { k: VU, gl: 0.22 }); for (let i = 0; i < 2; i++) K.add(w, () => feather(cong(a, d, 0.05), [d[0], d[1] + (i ? 0.45 : -0.4), d[2]], j ? 0.44 : 0.68,0.24, [0,0.2,1], 0.05), dai(acc, h1,0.3,1), { k: VU, gl: 0.22 }); r.canh.push({ a: w, s, am: 0.2, v: 3.4, ph: -j * 0.7 }); } // cánh lá mỏng
      const o = tay(r, s, [0.14,1.32,0], [0.27,1.12,0.04], [0.3,0.98,0.24], [0.045,0.036,0.03], sk, { tay: 0.042, danh: s > 0 ? 1 : 0.5 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; la(K, o.lo, cong(o.E, chuan(tru(o.J, o.E)), 0.05), [cos(a), sin(a), 0.2], 0.12,0.09, acc); }
      if (s > 0) { const e = o.H; ong(K, o.lo, [o3(e, 0,-0.4,0.04), o3(e, 0,0.2,0), o3(e, 0,0.7,0.02), o3(e, 0,0.86,0.14)], [0.016,0.018,0.016,0.014], 0x5a9a4a, { m: 10 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.add(o.lo, () => feather(o3(e, 0,0.85,0.15), [sin(a) * 0.8, cos(a) * 0.8 - 0.1,0.55], 0.23,0.16, [0,0.3,1], -0.05), dai(h1, h2), { k: TRON }); } cau(K, o.lo, o3(e, 0,0.85,0.2), 0.055, vg, { gl: 0.7 }); } } // trượng hoa
    return xong(r, { h: 1.95, r: 0.8, nhip: 4.4 });
  }) },
  { n: 'Cổ Thụ Tướng', look: { ...MOC, body: 0x5e4a38 }, dung: D([0,0.62,0], (r, L, K, b, c, acc) => {
    const vo = voCay(c, 0.45), reu = C(0x6a9a4a), nh = C(0xffb84a);
    r.chest = K.bone(b, [0,0.85,0]); const t = r.chest; r.head = K.bone(t, [0,1.5,0]); const h = r.head;
    K.add(b, () => loft([[0,0.42,0], [0,0.55,0], [0,0.85,0.02], [0,1.25,0.04], [0,1.6,0.02], [0,1.86,-0.02], [0,1.98,-0.03]], [0.2,0.36,0.29, [0.36,0.31], [0.38,0.32], [0.29,0.25], 0.12], { n: 18, m: 24, fur: 0.09 }), (q, a, n, p) => mix(vo(q, a, n, p), reu, sm(0.45,0.9, n[1]) * 0.8), { k: LONG, w: (p, q) => q < 0.5 ? [b, t, sm(0.2,0.4, q)] : [t, h, sm(0.62,0.9, q)] });
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, s = sin(a), z = cos(a), P = [s * 0.2,0.62, z * 0.2], J = [s * 0.58,0.56, z * 0.56], E = [s * 0.84,0.06, z * 0.82], o = chi(r, b, P, J, E, [0.16,0.12,0.06], vo, { fur: 0.12, bap: 1 }); for (const k of [-0.5,0.5]) ong(K, o.lo, [[E[0] - s * 0.06,0.12, E[2] - z * 0.06], [E[0] + sin(a + k) * 0.12,0.05, E[2] + cos(a + k) * 0.12], [E[0] + sin(a + k) * 0.28,0.02, E[2] + cos(a + k) * 0.28]], [0.05,0.035,0.004], vo, { n: 5 }); r.chan.push({ u: o.u, lo: o.lo, ph: i * 2.4, am: 0.28, kn: -0.3 }); } // sáu rễ làm chân
    for (const s of HAI) { K.add(h, CAU, 0x1a100a, { k: TRON, p: [s * 0.14,1.6,0.285], s: [0.1,0.065,0.06], r: [0, s * 0.35, s * 0.35] }); cau(K, h, [s * 0.14,1.595,0.33], [0.05,0.036,0.03], nh, { gl: 0.9, nho: 1 }); ong(K, h, [[s * 0.02,1.62,0.36], [s * 0.14,1.7,0.36], [s * 0.3,1.8,0.24]], [0.045,0.06,0.02], vo, { k: LONG, face: [0,1,0] }); }
    K.add(h, CAU, 0x1a100a, { p: [0,1.36,0.32], s: [0.17,0.08,0.06], k: TRON }); cau(K, h, [0,1.35,0.33], [0.12,0.045,0.04], nh, { gl: 0.6 }); for (let i = 0; i < 6; i++) gai(K, h, [(i - 2.5) * 0.052, i % 2 ? 1.28 : 1.44,0.375 - Math.abs(i - 2.5) * 0.012], [0, i % 2 ? 1 : -1,0.1], 0.1,0.022,0xc8a878); cau(K, h, [0,1.52,0.36], [0.055,0.1,0.07], vo, { k: LONG });
    const canhTru = [[0,1.9,-0.05,0.1,0.8,-0.2], [0.18,1.85,0,0.5,0.62,0.05], [-0.18,1.85,-0.02,-0.55,0.66,0], [0.1,1.88,-0.14,0.3,0.5,-0.45], [-0.1,1.88,-0.14,-0.28,0.48,-0.5]]; canhTru.forEach(([x, y, z, dx, dy, dz], i) => { const e = [x + dx, y + dy, z + dz], m = [x + dx * 0.35, y + dy * 0.55, z + dz * 0.4]; ong(K, h, [[x, y - 0.12, z], m, e], [0.085,0.055,0.003], vo, { k: LONG, n: 6, fur: 0.1 }); for (let j = 0; j < 3; j++) { const p = nua(m, e, j * 0.3), v = [(j % 2 ? 1 : -1) * 0.7 + dx, 0.6, (j - 1) * 0.6]; gai(K, h, p, v, 0.24,0.026, vo, { k: LONG }); if (i < 3 || j === 1) la(K, h, cong(p, chuan(v), 0.2), v, 0.17,0.11, mix(acc, 0xe89a3a, bam(i, j) * 0.8)); } }); // cành trơ gai
    for (const s of HAI) { hon(K, t, [s * 0.44,1.5,0], [0.22,0.2,0.22], vo, 3 + s); for (let i = 0; i < 4; i++) la(K, t, [s * (0.38 + i * 0.05), 1.66,0.1 - i * 0.07], [s * 0.4,0.8,0.3 - i * 0.2], 0.17,0.1, reu);
      const o = tay(r, s, [0.44,1.44,0.03], [0.86,1.12,0.1], [0.84,0.72,0.42], [0.13,0.11,0.17], vo, { fur: 0.14, tay: 0.14, bap2: 1.25, vuot: c, dv: 2.4, di: 0.5, k: LONG }); gai(K, o.lo, [s * 0.92,1.12,0.06], [s * 0.7,0.6,-0.5], 0.32,0.07, vo, { k: LONG }); for (let i = 0; i < 3; i++) duoi(r, o.lo, [[s * (0.8 + i * 0.05), 0.94 - i * 0.06,0.24], [s * (0.82 + i * 0.06), 0.78,0.22], [s * (0.8 + i * 0.07), 0.6,0.2 + i * 0.03]], [0.014,0.013,0.005], reu, { m: 6, n: 4, am: 0.12 }); }
    return xong(r, { h: 2.0, r: 1.1, nhip: 3, nga: 0.06, nd: 0.5 });
  }) },
  { n: 'Thiên Mộc Thần', look: { body: 0xb08a5c, acc: 0x8fe08a, glow: 0xe8ffb0 }, dung: D([0,0.6,0], (r, L, K, b, c, acc) => {
    const vo = voCay(c, 0.6), kl = C(0xffd86a), hg = C(0xffc4d8), dat = daNui(0x8a7458, acc);
    hon(K, b, [0,0.62,0], [0.62,0.15,0.6], dat, 4); K.add(b, () => new THREE.ConeGeometry(0.5,0.46,9,3).rotateX(PI), daNui(0x6e5a44), { k: TRON, p: [0,0.36,0] }); for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3, x = sin(a), z = cos(a); duoi(r, b, [[x * 0.4,0.55, z * 0.4], [x * 0.34,0.34, z * 0.34], [x * 0.42,0.18, z * 0.4], [x * 0.3,0.04, z * 0.3]], [0.05,0.038,0.026,0.003], vo, { n: 5, m: 8, am: 0.07, a: 0.1 }); } // đảo nổi, rễ buông
    r.chest = K.bone(b, [0,0.8,0]); const t = r.chest; r.head = K.bone(t, [0,1.28,0]); const h = r.head;
    K.add(b, () => loft([[0,0.6,0], [0,0.72,0], [0,0.95,0.02], [0,1.25,0.03], [0,1.52,0], [0,1.8,-0.03]], [0.38,0.27,0.21, [0.24,0.22], 0.19,0.1], { n: 16, m: 20, fur: 0.07 }), vo, { k: LONG, w: (p, q) => q < 0.45 ? [b, t, sm(0.1,0.35, q)] : [t, h, sm(0.5,0.8, q)] }); matGo(K, h, 1.28,0.235,1.15,0xc8f06a, 0.7, dark(c, 0.55)); tt(K, h, [0,1.42,0.22], [0,1,0.2], 0.12,0.04, kl, 0xffffff, 0.7); for (let i = 0; i < 7; i++) tuft(K, h, [(i - 3) * 0.045,1.13,0.245 - Math.abs(i - 3) * 0.02], [(i - 3) * 0.1,-1,0.15], 0.34 - Math.abs(i - 3) * 0.05,0.045, dai(mix(acc, 0xffffff, 0.3), 0xf8ffe8));
    const tan = (p, R, h0, c0, c1, n, q) => { K.add(q, () => new THREE.SphereGeometry(1,13,7), (x, a, m) => mix(c0, c1, sm(-0.4,0.9, m[1])), { k: VU, p, s: [R, h0, R] }); for (let i = 0; i < n; i++) { const a = i / n * TAU; K.add(q, () => feather([p[0] + sin(a) * R * 0.8, p[1] - h0 * 0.05, p[2] + cos(a) * R * 0.8], tr3(a, 1,-0.42), R * 0.42, R * 0.5, tr3(a, 0.5,1), 0.03), dai(c0, c1), { k: VU }); } }; // tán lá nhiều tầng như lọng
    const q1 = K.bone(h, [0,1.6,0]), q2 = K.bone(q1, [0,2.0,0]); r.dua.push({ b: q1, ax: 'z', am: 0.02, v: 1.1 }, { b: q2, ax: 'z', am: 0.03, v: 1.1, ph: -0.6 }); ong(K, q1, [[0,1.6,0], [0.02,2.0,-0.02], [0,2.5,0]], [0.13,0.09,0.04], vo, { k: LONG }); for (const [x, z, y] of [[0.62,0.1,1.78], [-0.62,0.05,1.84], [0.1,-0.6,1.8], [-0.1,0.52,1.98]]) { ong(K, q1, [[0,1.58,0], [x * 0.5, y - 0.1, z * 0.5], [x, y, z]], [0.08,0.05,0.03], vo, { k: LONG, n: 6 }); tan([x, y + 0.05, z], 0.44,0.2, dark(acc, 0.45), acc, 9, q1); } tan([0,2.22,0], 0.52,0.24, dark(acc, 0.6), mix(acc, 0xf8ffb0,0.35), 11, q2); tan([0,2.56,0], 0.32,0.22, acc, 0xf8ffc0,9, q2);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, R = 0.5 + 0.35 * bam(i); cau(K, q1, [sin(a) * R, 1.62 + 0.12 * bam(i, 2), cos(a) * R], 0.055, i % 2 ? kl : hg, { gl: 0.6, nho: 1 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, x = sin(a) * 0.86, z = cos(a) * 0.8; duoi(r, q1, [[x, 1.76, z], [x * 1.04,1.52, z * 1.04], [x, 1.28, z], [x * 1.05,1.08, z * 1.03]], [0.012,0.022,0.026,0.003], dai(acc, 0xfaffd0), { k: VU, n: 5, m: 8, am: 0.1 }); }
    for (const s of HAI) { const o = tay(r, s, [0.18,1.02,0.03], [0.46,0.98,0.14], [0.52,1.2,0.36], [0.065,0.05,0.04], vo, { tay: 0.05, di: 0.05, danh: 1, cx: 0.4, fur: 0.08 }); cau(K, o.lo, o3(o.H, 0,0.13,0.03), 0.065, s > 0 ? kl : hg, { gl: 0.8, k: KIM }); }
    vt(K, q2, [0,2.36,0], 0.72,0.018, kl, { r: [PI / 2 - 0.15,0,0], gl: 0.6, m: 34 });
    return xong(r, { h: 2.1, r: 1.05, bay: 0.05, nd: 0.4, van: 0.3 });
  }) },
];

// ======================================================================
// LÔI VIÊN: khỉ gầy múa côn · vượn khổng lồ chống tay · lôi tôn sáu tay giữa vòng trống
// ======================================================================
const LOI = { body: 0x5a4a7a, acc: 0xf0e06a, glow: 0xd8c8ff }, SE = C(0xfff08a), MAT = C(0xe8c0a0);
const dauVuon = (r, HP, f, c, x = {}) => { const K = r.K; dau(r, HP, VUON(f), { col: c, mat: MAT, e: [0.36,0.14,0.92,0.036 * f], iris: 0xf0e06a, gl: 0.9, may: dark(c, 0.6), mui: 0x7a4a3a, nanh: x.nanh || 0, ...x }); for (const s of HAI) { const p = [HP[0] + s * 0.185 * f, HP[1], HP[2] - 0.02]; cau(K, r.head, p, [0.035 * f, 0.07 * f, 0.055 * f], c, { k: LONG }); cau(K, r.head, [p[0] + s * 0.012, p[1], p[2] + 0.02 * f], [0.028 * f, 0.048 * f, 0.034 * f], MAT, { k: DA, nho: 1 }); } };
/** tia sét gấp khúc nổi trên thân */
const set = (K, b, P, w, gl = 0.8) => { for (let i = 1; i < P.length; i++) K.add(b, () => loft([P[i - 1], nua(P[i - 1], P[i]), P[i]], [w * (1 - (i - 1) / P.length), w * (1 - (i - 0.5) / P.length), w * (1 - i / P.length) * 0.9 + 0.002], { n: 4, m: 2, face: vuong(P[i - 1], P[i], P[i]) }), SE, { k: TRON, gl }); };
HINH.loivien = [
  { n: 'Lôi Côn Linh Hầu', look: { ...LOI, body: 0x7a68a8 }, dung: D([0,0.72,0], (r, L, K, b, c, acc) => {
    const bl = mix(c, 0xf4e8ff, 0.7), sk = da2(c, bl), kh = C(0x3a2c5c);
    than(r, { hy: 0.74, ey: 0.94, vy: 1.24, z: 0.1, dau: [1.5,0.22], hong: [0.15,0.135], eo: [0.135,0.12], nguc: [0.2,0.155], co: 0.08 }, sk, { fur: 0.03 }); const t = r.chest, h = r.head;
    dauVuon(r, [0,1.63,0.29], 1.3, c); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; tuft(K, h, [sin(a) * 0.15,1.8 - Math.abs(i - 4) * 0.012,0.24 - (i % 2) * 0.06], [sin(a) * 0.8,0.9,-0.45], 0.3 - Math.abs(i - 4) * 0.02,0.06, dai(c, SE), { gl: 0.2 }); } for (const s of HAI) for (let i = 0; i < 3; i++) tuft(K, h, [s * 0.2,1.6 - i * 0.06,0.24], [s * 0.8,-0.2 - i * 0.3,-0.4], 0.17,0.045, dai(c, bl));
    vt(K, h, [0,1.71,0.28], [0.245,0.23], 0.02,0x6ad0ff, { r: [PI / 2 - 0.2,0,0], gl: 0.4 }); for (const s of HAI) duoi(r, t, [[s * 0.04,1.42,-0.04], [s * 0.14,1.36,-0.3], [s * 0.2,1.42,-0.54], [s * 0.3,1.32,-0.78]], [[0.05,0.008], [0.06,0.008], [0.06,0.006], [0.045,0.003]], dai(acc, 0xffb040), { k: VAI, n: 6, m: 12, am: 0.2, a: -0.2, face: [0.3,1,0] }); vt(K, t, [0,1.4,0.13], [0.15,0.14], 0.05, acc, { r: [PI / 2 + 0.35,0,0], k: VAI }); // khăn quàng
    ao(r, 0.86,0.46, [0.16,0.145], [0.24,0.22], (q) => q > 0.86 ? acc : kh, { N: 5, nep: 0.14, rang: 0.05 }); vt(K, b, [0,0.86,0], [0.165,0.15], 0.032, acc, { r: NAM, k: VAI });
    for (const s of HAI) { chan(r, s, [0.11,0.7,0], [0.24,0.42,0.2], [0.24,0.09,-0.02], [0.095,0.068,0.05], sk, { kieu: 'banh', mau: MAT, am: 0.65, kn: 1.1 }); vt(K, r.chan.at(-1).lo, [s * 0.24,0.2,0.03], 0.066,0.022, acc, { r: NAM, m: 12 }); } // khuỵu gối
    const o = tay(r, 1, [0.2,1.26,0.09], [0.46,1.08,0.06], [0.5,1.12,0.38], [0.065,0.055,0.05], sk, { mau: MAT, kt: DA, tay: 0.065, di: 0.2 }), e = o.H, d = chuan([-0.5,0.86,0.1]), A = cong(e, d, -0.78), B = cong(e, d, 1.0); ong(K, o.lo, [A, B], [0.034,0.034], 0x4a3a8a, { k: KIM, n: 8, m: 2 }); for (const [q, v] of [[-0.78,-1], [1.0,1]]) { ong(K, o.lo, [cong(e, d, q - 0.1), cong(e, d, q + 0.1)], [0.052,0.052], acc, { k: KIM, m: 2, gl: 0.25 }); tt(K, o.lo, cong(e, d, q + v * 0.1), [d[0] * v, d[1] * v, d[2] * v], 0.17,0.045, SE, 0xffffff, 0.8); } vt(K, o.lo, cong(e, d, 0.55), 0.045,0.014, acc, { r: huong([0,0,1], d), m: 10 }); // lôi côn cầm chéo
    tay(r, -1, [0.2,1.26,0.09], [0.44,1.04,-0.02], [0.42,0.86,0.24], [0.065,0.055,0.05], sk, { mau: MAT, kt: DA, tay: 0.065 }); for (const s of HAI) set(K, t, [[s * 0.02,1.2,0.262], [s * 0.09,1.26,0.25], [s * 0.08,1.16,0.25], [s * 0.15,1.2,0.215]], 0.018);
    duoi(r, b, [[0,0.76,-0.12], [0,0.6,-0.36], [0,0.66,-0.66], [0,0.98,-0.82], [0,1.32,-0.74], [0,1.44,-0.52], [0,1.28,-0.44]], [0.045,0.045,0.045,0.045,0.045,0.05,0.012], dai(c, SE, 0.7,0.95), { am: 0.12, m: 22, gl: 0.05 });
    return xong(r, { h: 1.88, r: 0.85, nhip: 5, nga: 0.15 });
  }) },
  { n: 'Cuồng Lôi Viên', look: { ...LOI, body: 0x43375e }, dung: D([0,0.8,0], (r, L, K, b, c, acc) => {
    const nd = C(0x7a6a8a), sk = da2(c, mix(c, 0xa898c8,0.35)), T0 = C(0x9a7af0), T1 = C(0xfff4b0);
    r.head = K.bone(b, [0,1.36,0.62]); const h = r.head; K.add(b, () => loft([[0,0.62,-0.5], [0,0.7,-0.4], [0,0.9,-0.2], [0,1.16,0.12], [0,1.34,0.38], [0,1.42,0.58], [0,1.42,0.68]], [0.05, [0.24,0.22], [0.3,0.27], [0.45,0.37], [0.46,0.33], [0.24,0.2], 0.14], { n: 18, m: 24, fur: 0.06 }), (q, a, n, p) => mix(sk(q, a, n), mix(c, 0xe0d8f0,0.5), sm(0.35,0.05, q) * sm(0,0.6, n[1])), { w: (p, q) => [b, h, sm(0.8,1, q)] }); // lưng bạc
    dauVuon(r, [0,1.42,0.8], 1.45, c, { mat: C(0x8a7a90), nanh: 0.09, mui: 0x1c1620, iris: 0xfff06a }); for (let i = 0; i < 7; i++) tuft(K, h, [(i - 3) * 0.045,1.66,0.74 - (i % 2) * 0.05], [(i - 3) * 0.16,0.7,-0.8], 0.3,0.075, dai(c, dark(c, 0.7))); for (const s of HAI) gai(K, h, [s * 0.18,1.6,0.76], [s, 0.25,0.1], 0.42,0.065, dai(nd, T1,0.3,1), { cong: [-s * 0.15,0.55,0.12], gl: 0.12 });
    for (const s of HAI) { chan(r, s, [0.36,1.2,0.36], [0.68,0.78,0.36], [0.6,0.17,0.56], [0.24,0.17,0.18], sk, { f: 1, kieu: 'khong', am: 0.42, bap2: 1.2, fur: 0.07, kn: 0.4, mau: nd }); const l = r.chan.at(-1); for (let i = 0; i < 4; i++) cau(K, l.lo, [s * (0.5 + i * 0.075), 0.08,0.62 - Math.abs(i - 1.5) * 0.02], [0.05,0.08,0.075], nd, { k: DA }); vt(K, l.lo, [s * 0.625,0.36,0.48], [0.215,0.215], 0.06,0x8a7a40, { r: [PI / 2 - 0.3,0,0], m: 16 }); for (let i = 0; i < 4; i++) gai(K, l.lo, [s * (0.625 + sin(i * 1.57 + 0.8) * 0.2), 0.37,0.49 + cos(i * 1.57 + 0.8) * 0.2], [s * sin(i * 1.57 + 0.8), 0.15, cos(i * 1.57 + 0.8)], 0.15,0.035, acc);
      chan(r, s, [0.2,0.68,-0.34], [0.32,0.4,-0.14], [0.3,0.1,-0.34], [0.18,0.13,0.11], sk, { kieu: 'banh', mau: nd, mong: 0x2a2030, ph: s > 0 ? PI : 0, am: 0.5, kn: 0.6, fur: 0.05 });
      for (let i = 0; i < 4; i++) tt(K, b, [s * (0.14 + i * 0.07), 1.52 - i * 0.1,0.3 - i * 0.17], [s * (0.25 + i * 0.14), 1,-0.5 - i * 0.1], 0.52 - i * 0.07,0.08, T0, T1,0.45); } // tinh thể sét trên lưng
    for (let i = 0; i < 4; i++) tt(K, b, [0,1.6 - i * 0.14,0.34 - i * 0.2], [0,1,-0.55 - i * 0.12], 0.66 - i * 0.1,0.095, T0, T1,0.45);
    return xong(r, { h: 1.75, r: 1.0, bon: 0.3, nhip: 3 });
  }) },
  { n: 'Lôi Cổ Tôn', look: { body: 0x8a78c8, acc: 0xfff08a, glow: 0xe8dcff }, dung: D([0,0.95,0], (r, L, K, b, c, acc) => {
    const kl = C(0xffd45a), sk = da2(c, mix(c, 0xffffff, 0.55)), m1 = C(0x6a5cb0), m2 = C(0xe0d8ff), v1 = C(0x3a2c78);
    than(r, { hy: 0.96, ey: 1.12, vy: 1.48, z: 0.03, dau: [1.78,0.12], hong: [0.21,0.18], eo: [0.2,0.17], nguc: [0.35,0.23], co: 0.11 }, sk, { fur: 0.02 }); const t = r.chest, h = r.head;
    duoi(r, b, [[0,1.02,0], [0,0.78,0.02], [0.04,0.52,0], [-0.08,0.3,-0.12], [0.1,0.16,-0.34], [0.36,0.2,-0.5]], [0.2,0.33,0.29,0.2,0.12,0.004], dai(v1, m2,0.05,0.8), { k: VAI, fur: 0.12, n: 10, m: 13, am: 0.08, a: 0.25, gl: 0.08 }); may(K, b, [0,0.76,0], 0.44,5, m2, m1,0.12); may(K, r.duoi[0].b[1], [0,0.44,-0.02], 0.32,4, m2, m1,0.12,1); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, x = sin(a), z = cos(a); set(K, b, [[x * 0.5,0.56, z * 0.42], [x * 0.38,0.46, z * 0.36], [x * 0.52,0.24, z * 0.44]], 0.03); } // thân dưới là mây giông
    vt(K, b, [0,0.98,0], [0.225,0.2], 0.05, kl, { r: NAM }); K.add(b, CAU, kl, { k: KIM, p: [0,0.98,0.2], s: [0.09,0.08,0.04] }); for (const s of HAI) K.add(t, () => loft([[s * 0.2,1.62,-0.02], [s * 0.2,1.5,0.22], [s * 0.05,1.24,0.235], [-s * 0.1,1.04,0.19]], [[0.05,0.012], [0.055,0.012], [0.05,0.012], [0.05,0.01]], { n: 5, m: 8, face: [1,0.3 * s, 0] }), kl, { k: VAI });
    dauVuon(r, [0,1.92,0.2], 1.3, c, { may: SE }); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.32; tt(K, h, [sin(a) * 0.17,2.04 + cos(a) * 0.05,0.16], [sin(a) * 0.9,1,-0.15], 0.38 - Math.abs(i - 4) * 0.04,0.042, kl, 0xffffff, 0.5); } vt(K, h, [0,2.03,0.17], [0.225,0.22], 0.03, kl, { r: [PI / 2 - 0.15,0,0] }); tt(K, h, [0,2.0,0.37], [0,1,0], 0.1,0.03,0x9ad8ff, 0xffffff, 0.8); for (let i = 0; i < 5; i++) tuft(K, h, [(i - 2) * 0.05,1.76,0.28 - Math.abs(i - 2) * 0.03], [(i - 2) * 0.2,-1,0.1], 0.26,0.05, dai(m2,0xffffff));
    const tr = K.bone(t, [0,1.5,-0.36]), O = tr.at; vt(K, tr, O, 0.88,0.022, kl, { gl: 0.3, m: 28, n: 4 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = [sin(a), cos(a), 0], p = cong(O, d, 0.88); K.add(tr, () => new THREE.CylinderGeometry(0.135,0.135,0.12,10).rotateX(PI / 2), (q, x, n) => Math.abs(n[2]) > 0.7 ? C(0xfff2d8) : C(0x9a2a3a), { k: TRON, p }); vt(K, tr, o3(p, 0,0,0.055), 0.13,0.018, kl, { m: 8, n: 3 }); K.add(tr, OCT, SE, { k: KIM, gl: 0.7, p: o3(p, 0,0,0.06), s: [0.05,0.07,0.02] }); const q = cong(O, d, 1.03); set(K, tr, [q, cong(cong(O, [sin(a + 0.07), cos(a + 0.07), 0], 1.12), d, 0), cong(O, [sin(a - 0.04), cos(a - 0.04), 0], 1.2), cong(O, d, 1.34)], 0.026); } r.quay.push({ b: tr, v: 0.4 }); // vòng bảy trống sấm
    for (const s of HAI) { const T = (P, J, E, x) => tay(r, s, P, J, E, [0.105,0.085,0.07], sk, { mau: MAT, kt: DA, di: 0.1, cx: 0.4, tay: 0.08, ng: 3, m: 8, ...x }); giapVai(K, t, [s * 0.4,1.58,0], [0.18,0.14,0.18], v1, kl, [0,0, -s * 0.55]);
      const o1 = T([0.36,1.54,-0.02], [0.66,1.72,0], [0.7,2.06,0.14], { danh: 1, cx: 0.2 }), e = o1.H; ong(K, o1.lo, [o3(e, 0,0,-0.2), o3(e, 0,0,0.2)], [0.022,0.022], 0x6a3a20, { m: 2 }); K.add(o1.lo, CAU, kl, { k: KIM, gl: 0.15, p: o3(e, 0,0,0.25), s: [0.09,0.09,0.1] }); // dùi trống
      const o2 = T([0.36,1.44,0], [0.72,1.32,0.06], [0.92,1.42,0.32], { danh: 0.7 }), f = o2.H; if (s > 0) set(K, o2.lo, [o3(f, 0,-0.42,0), o3(f, 0.07,-0.1,0), o3(f, -0.06,0.06,0), o3(f, 0.04,0.46,0.05)], 0.055,0.9); else { cau(K, o2.lo, o3(f, 0,0.15,0), 0.1, m2, { k: KIM, gl: 0.8 }); vt(K, o2.lo, o3(f, 0,0.15,0), 0.15,0.012, kl, { r: [1.2,0.3,0], m: 10 }); }
      T([0.32,1.32,0.05], [0.5,1.08,0.14], [0.13,1.1,0.42], { danh: 0.4 }); for (const l of r.tay.slice(-3)) vt(K, l.lo, l === r.tay.at(-1) ? [s * 0.2,1.1,0.37] : l === r.tay.at(-2) ? [s * 0.88,1.4,0.27] : [s * 0.69,2.0,0.12], 0.085,0.022, kl, { n: 3, r: l === r.tay.at(-3) ? [PI / 2 - 0.3,0,0] : [0, s * (l === r.tay.at(-1) ? 0.9 : -0.6), 0], m: 9 }); }
    duoi(r, b, [[0,0.98,-0.16], [-0.1,0.8,-0.42], [-0.36,0.72,-0.6], [-0.6,0.92,-0.62], [-0.62,1.16,-0.5]], [0.05,0.05,0.045,0.045,0.03], dai(c, SE, 0.6,0.95), { am: 0.12, a: 0 });
    return xong(r, { h: 2.12, r: 1.15, bay: 0.06, nd: 0.6, van: 0.35 });
  }) },
];
