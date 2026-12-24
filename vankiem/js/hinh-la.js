// Vân Kiếm Lục — hình tiến hóa của linh thú, nhóm D: rồng, rắn, nhện, cóc, tinh linh, hồn phách. Mỗi loài ba hình: cam, đỏ, vàng (xem PET.md)
// Các khung dùng chung: nguoi (thân đứng, ngồi, đuôi rắn, vạt áo), thu (thú có chân), dai (thân dài nhiều đốt), canhDoi (đôi cánh), và các kiểu đầu.
import { TO } from './linhthu.js';
const { sin, cos, abs, max, min, sqrt, floor, hypot } = Math, NAM = [Math.PI / 2, 0, 0]; // NAM: xoay cho vòng nằm ngang
const { THREE, V3, TAU, DA, TRON, KIM, LONG, VU, VAY, cl, sm, C, mix, dark, BALL, BEAD, OCT, LENS, loft, headG, feather, eye, tuft, flame, chuan, cheo, huong } = TO, VAI = 1, TOC = 2;
const cong = (p, d, k = 1) => TO.cong(p, d, k), vec = p => new V3(...p), cung = P => new THREE.CatmullRomCurve3(P.map(vec)), nhan = (p, s) => [p[0] * s, p[1], p[2]], HAI = [-1,1];

// ---------- khối ----------
/** ống uốn, up: hướng sống lưng (mảng, hàm theo t, hoặc bỏ trống để tự chuyển theo đường cong). uv.x = 0,25 là sống lưng, 0,75 là bụng */
function ong(P, R, { n = 10, m = 14, up, fur = 0 } = {}) {
  const c = cung(P), rc = cung(R.map((q, i) => Array.isArray(q) ? [q[0], q[1], i*.001] : [q, q, i*.001])), p = new V3(), T = new V3(), q = new V3(), U = new V3(), S = new V3(), pos = [], uv = [], idx = [];
  c.getTangent(0, T); U.set(0,0,-1); if (abs(T.z) > .7) U.set(0,1,0);
  for (let i = 0; i <= m; i++) {
    const t = i / m; c.getPoint(t, p); c.getTangent(t, T); rc.getPoint(t, q); if (up) U.set(...(typeof up === 'function' ? up(t) : up)); U.addScaledVector(T, -U.dot(T)).normalize(); S.crossVectors(U, T);
    for (let j = 0; j < n; j++) { const a = j / n * TAU, f = 1 + fur * sin(t * 3.14) * ((i + j) % 2 ? 1 : -.6), x = cos(a) * max(1e-4, q.x) * f, y = sin(a) * max(1e-4, q.y) * f; pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y); uv.push(j / n, t); }
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const b = (j + 1) % n, o = i * n; idx.push(o + j, o + b, o + n + j, o + b, o + n + b, o + n + j); }
  return luoi(pos, idx, uv);
}
function luoi(pos, idx, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/** màng căng từ gốc a ra cạnh b..c, mép khoét sâu loe, võng theo sag */
function mang(a, b, c, loe = .18, sag = [0,0,0]) {
  const pos = [], uv = [], idx = [], N = 5, M = 4;
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const v = j / N, u = i / M, k = u * (1 - loe * sin(v * Math.PI)), h = sin(v * Math.PI) * u; pos.push(...[0,1,2].map(x => a[x] + (b[x] + (c[x] - b[x]) * v - a[x]) * k + sag[x] * h)); uv.push(v, u); }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const o = i * (N + 1) + j; idx.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); }
  return luoi(pos, idx, uv);
}
/** tấm phẳng có bề dày theo đường viền [x, y], mặt quay ra +z */
const tam = (P, day = .04, vat = .012) => new THREE.ExtrudeGeometry(new THREE.Shape(P.map(q => new THREE.Vector2(...q))), { depth: day, bevelSize: vat, bevelThickness: vat, bevelSegments: 1, curveSegments: 4 });
const tien = (P, n = 14) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(max(1e-4, q[0]), q[1])), n);
const vanh = (r, d, n = 24, k = 5) => new THREE.TorusGeometry(r, d, k, n);
const day = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const CAU = () => new THREE.SphereGeometry(1,9,7); // cầu nhẹ cho bàn tay, bàn chân, mây
/** nhóm con: vẽ quanh gốc 0 rồi đặt vào chỗ at, phóng s, xoay r; vẫn gộp chung một lưới */
function hop(K, at, s = 1, r = [0,0,0]) {
  const qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), m = new THREE.Matrix4().compose(vec(at), qt, new V3(s, s, s)), v = m.clone().invert(), h = new V3();
  return { add(b, f, c, { p, s: ts, r: tr, ...o } = {}) {
    if (K.geo) return; let g = f(); if (f === BALL || f === BEAD || f === OCT || f === LENS) g = g.clone();
    if (p || ts || tr) g.applyMatrix4(new THREE.Matrix4().compose(vec(p || [0,0,0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(tr || [0,0,0]))), Array.isArray(ts) ? vec(ts) : new V3().setScalar(ts ?? 1)));
    g.applyMatrix4(m); K.add(b, () => g, typeof c === 'function' ? (t, a, n, q) => c(t, a, n, h.set(...q).applyMatrix4(v).toArray()) : c, o);
  } };
}
/** thân dài có m đốt xương nối tiếp, từ gốc cha ra ngọn */
function dai(K, cha, P, R, m, col, { up = [0,1,0], n = 10, seg = 24, k = VAY, gl = 0, fur = 0 } = {}) {
  const c = cung(P), rc = cung(R.map((q, i) => Array.isArray(q) ? [q[0], q[1], i*.001] : [q, q, i*.001])), B = [], f = typeof up === 'function' ? up : () => up, at = t => c.getPoint(cl(t)).toArray(); let pr = cha;
  for (let i = 0; i < m; i++) B.push(pr = K.bone(pr, at(i / m)));
  if (col) K.add(cha, () => ong(P, R, { n, m: seg, up: f, fur }), col, { k, gl, w: (p, t) => { const q = t * m, j = floor(q + .5); return j >= m ? [B[m - 1], B[m - 1],0] : [j ? B[j - 1] : cha, B[j], sm(-.5,.5, q - j)]; } });
  const T = t => c.getTangent(cl(t)).toArray(), U = t => { const d = vec(T(t)), u = vec(f(t)); return u.addScaledVector(d, -u.dot(d)).normalize().toArray(); };
  return { B, at, T, U, r: t => rc.getPoint(cl(t)).y, rx: t => rc.getPoint(cl(t)).x, b: t => B[min(m - 1, floor(t * m))], cuoi: B[m - 1] };
}
const nhon = (K, b, p, d, l, w, c, o = {}) => { d = chuan(d); const e = o.cong || [0,0,0]; K.add(b, () => ong([cong(p, d, -w*.6), cong(p, d, l*.4), [0,1,2].map(x => p[x] + d[x] * l + e[x] * l)],[[w, w * (o.det || 1)],[w*.72, w*.72 * (o.det || 1)],.002], { n: o.n || 6, m: o.m || 4, up: o.up }), c, { k: o.k ?? KIM, gl: o.gl || 0 }); };
/** hàng gai hoặc vây dọc sống lưng của thân dài D */
function gai(K, D, t0, t1, n, l, w, c, { lech = .6, k = VU, gl = 0, mong = .3, ben = 0, thon = 1 } = {}) {
  for (let i = 0; i < n; i++) { const u = i / max(1, n - 1), t = t0 + (t1 - t0) * u, T = D.T(t), U = D.U(t), S = cheo(U, T), h = l * (thon ? .55 + .45 * sin(u * 2.6 + .35) : 1), d = chuan([0,1,2].map(x => U[x] * (1 - abs(ben)*.5) + S[x] * ben - T[x] * lech)), p = cong(D.at(t), chuan([0,1,2].map(x => U[x] * (1 - abs(ben)*.5) + S[x] * ben)), D.r(t)*.75);
    K.add(D.b(t), () => ong([p, cong(p, d, h*.5), cong(cong(p, d, h), T, -h*.18)],[[w * mong, w],[w * mong*.8, w*.68],.002], { n: 6, m: 4, up: T }), c, { k, gl }); }
}
const vay = (c, bel, { dam = .66, soc, so = 60 } = {}) => (t, a) => { const h = sin(a * TAU), q = mix(c, dark(c, dam), sm(.35,1, h)); if (soc !== undefined) q.lerp(C(soc), sm(.55,.85, sin(t * so)) * sm(-.2,.4, h)*.75); return q.lerp(C(bel), sm(-.4,-.75, h)); };
const doi = (a, b, k0 = 0, k1 = 1) => (t => mix(a, b, sm(k0, k1, t)));

// ---------- chi, vũ khí, cánh ----------
/** chân: hông, gối, cổ chân; bàn chân có móng */
function chan(K, cha, P, R, col, { k = VAY, mong = 3, vc = 0xe8dfc4, ban = 1, bc, bk } = {}) {
  const u = K.bone(cha, P[0]), l = K.bone(u, P[1]), [x, , z] = P[2], r = R.at(-1) * ban;
  K.add(u, () => ong(P, R, { n: 8, m: 10 }), col, { k, w: (p, t) => [u, l, sm(.4,.6, t)] }); K.add(l, CAU, bc || (typeof col === 'function' ? col(.5,0,[0,0,0], P[2]) : col), { k: bk ?? k, p: [x, r*.72, z + r*.55], s: [r * 1.15, r*.75, r * 1.7] });
  for (let i = 0; i < mong; i++) { const o = i - (mong - 1) / 2; nhon(K, l, [x + o * r*.75, r*.45, z + r * 1.75],[o*.25,-.12,1], r * 1.05, r*.3, vc, { cong: [0,-.15,0], n: 5, m: 3 }); }
  return { u, l, x, z };
}
/** tay: vai, khuỷu, bàn tay */
function tay(K, cha, P, R, col, { k = VAY, ban, vuot = 0, vc = 0xe8dfc4, bh = 1.2, w2 } = {}) {
  const u = K.bone(cha, P[0]), l = K.bone(u, P[1]), r = R.at(-1) * bh, d = chuan(cong(P[2], P[1],-1)); K.add(u, () => ong(P, R, { n: 8, m: 10 }), col, { k, w: (p, t) => [u, l, sm(.4,.6, t)] });
  if (ban !== null) K.add(l, CAU, ban || (typeof col === 'function' ? col(1,0,[0,0,0], P[2]) : col), { k: w2 ?? k, p: cong(P[2], d, r*.4), s: r });
  for (let i = 0; i < vuot; i++) { const o = i - (vuot - 1) / 2; nhon(K, l, cong(cong(P[2], d, r), [1,0,0], o * r*.7), cong(d, [.2 * o, 0,.35]), r * 1.6, r*.28, vc, { cong: [0,-.2,.1], n: 5, m: 3 }); }
  return { u, l, h: P[2], d };
}
const gay = (K, b, p, q, r, c, k = KIM) => K.add(b, () => ong([p, cong(p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]],.5), q],[r, r, r], { n: 6, m: 4 }), c, { k });
/** lưỡi cong dẹt: đường P, bề rộng W; mặt dẹt vuông góc với mat */
const luoiDao = (K, b, P, W, c, vien, { mat = [1,0,0], day = .2, gl = .12 } = {}) => K.add(b, () => ong(P, W.map(w => [w * day + .002, w]), { n: 6, m: 12, up: t => cheo(cung(P).getTangent(t).toArray(), mat) }), (t, a) => mix(c, vien, sm(.2,.95, sin(a * TAU))), { k: KIM, gl });
const ve = (K, b, P, R, n, m, c, k, gl = 0) => K.add(b, () => ong(P, R, { n, m }), c, { k, gl }); // ống trơn không cần hướng lưng
const vg = (K, b, q, c, p, r, gl = 0) => K.add(b, () => vanh(...q), c, { k: KIM, gl, p, r }); // vòng kim loại
const cau = (K, b, p, s, c, o = {}) => K.add(b, BALL, c, { k: KIM, p, s, ...o }), hat = (K, b, p, s, c, o = {}) => K.add(b, BEAD, c, { k: KIM, p, s, ...o });
const da8 = (K, b, p, d, l, w, c0, c1, gl = .25) => K.add(b, OCT, (t, a, n, q) => mix(c0, c1, sm(-l*.6, l, (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2])), { k: KIM, gl, p: cong(p, chuan(d), l*.35), s: [w, l*.65, w], r: huong([0,1,0], d) }); // tinh thể tám mặt
/** đôi cánh. kieu: 'da' màng, 'xuong' xương rách, 'long' lông vũ. l: sải mỗi bên, len: vểnh lên, sau: ngả ra sau */
function canhDoi(K, cha, o, { l = 1, kieu = 'da', c, mg, vien, len = .7, sau = .35, gl = 0, so = 4, nho = 1, k0 = VAY } = {}) {
  return HAI.map(s => {
    const G = nhan(o, s), q = (x, y, z) => [G[0] + s * x * l, G[1] + y * l, G[2] - z * l], E = q(.24,.26 * len + .06, sau*.4), W = q(.4,.62 * len + .05, sau*.35), b1 = K.bone(cha, G), b2 = K.bone(b1, E), r = .045 * l * nho, tip = [];
    K.add(b1, () => ong([G, E],[r * 1.5, r], { n: 7, m: 3 }), c, { k: k0 }); K.add(b2, () => ong([E, W],[r * 1.05, r*.8], { n: 7, m: 3 }), c, { k: k0 });
    if (kieu === 'long') {
      for (let i = 0; i < so + 4; i++) { const k = i / (so + 3), a = 1.25 * len - k * 1.75, p = k < .5 ? cong(W, [E[0] - W[0], E[1] - W[1], E[2] - W[2]], k * 1.2) : cong(E, [G[0] - E[0], G[1] - E[1], G[2] - E[2]], (k - .5) * 1.5); K.add(k < .5 ? b2 : b1, () => feather(p, [s * cos(a), sin(a), -sau*.8], l * (.98 - .5 * k), l*.17,[0,.25,1],.05), t => mix(c, vien, sm(.35,.85, t)), { k: VU, gl }); K.add(k < .5 ? b2 : b1, () => feather(cong(p, [0,0,1],.018 * l), [s * cos(a), sin(a), -sau*.8], l * (.5 - .22 * k), l*.15,[0,.25,1],.03), t => mix(mg, c, sm(.3,1, t)), { k: VU, gl }); }
    } else {
      for (let i = 0; i < so; i++) { const k = i / (so - 1), a = 1.1 * len - k * (1.45 + .25 * len); tip.push([W[0] + s * cos(a) * l * (.8 - .12 * k), W[1] + sin(a) * l*.85, W[2] - sau * l * (.35 + .3 * k)]); }
      tip.forEach((e, i) => K.add(b2, () => ong([W, cong(cong(W, [e[0] - W[0], e[1] - W[1], e[2] - W[2]],.5), [0,1,0],.05 * l), e],[r*.7, r*.45,.003], { n: 5, m: 6 }), c, { k: k0 })); nhon(K, b2, W, [s*.1,1,.3],.16 * l, r*.7, vien);
      const ria = kieu === 'xuong' ? .45 : .2, mau = (t, a) => mix(mix(mg, dark(mg, .65), sm(.75,.1, t)), vien, sm(.82,1, t)*.7); for (let i = 0; i < so - 1; i++) K.add(b2, () => mang(W, tip[i], tip[i + 1], ria, [0,0,-.05 * l]), mau, { k: VAI, gl });
      K.add(b1, () => mang(E, tip.at(-1), q(.03,-.42, sau*.5), ria, [0,0,-.04 * l]), mau, { k: VAI, gl, w: p => [b1, b2, sm(.2 * l, .5 * l, abs(p[0] - G[0]))] });
    }
    return { b1, b2, s };
  });
}
const vo = (W, t, a, f = 5) => W.forEach((w, i) => { const q = sin(t * f - (i >> 1)*.6); w.b1.rotation.z = q * a * w.s; w.b2.rotation.z = sin(t * f - .8 - (i >> 1)*.6) * a*.7 * w.s; w.b1.rotation.y = -cos(t * f) * a*.3 * w.s; });
const luon = (B, t, ay, ax = ay*.5, f = 2.4, tre = .8) => B.forEach((b, i) => { b.rotation.y = sin(t * f - i * tre) * ay; b.rotation.x = sin(t * f*.7 - i * tre + 1) * ax; });
/** nhịp đòn: v = -1 lấy đà, +1 lúc chạm (p khoảng 0,4), rồi về 0; c là mức ra chiêu */
const nhip = st => { const p = cl(st.p ?? .5); return { v: st.mode !== 'atk' ? 0 : p < .26 ? -sm(0,.26, p) : p < .42 ? -1 + 2 * sm(.26,.42, p) : 1 - sm(.45,1, p), c: st.mode === 'cast' ? sm(0,.25, p) * (1 - sm(.75,1, p)) : 0 }; };

// ---------- đầu (vẽ quanh gốc 0, mặt nhìn +z, bán kính khoảng 0,2) ----------
function dauRong(H, b, { c, bel, acc, mat = 0xffc030, gl = 0, xuong = 0, sung = 1, bo = 5, rau = 1, ha = .3, sc = 0xf2e2b0 }) {
  const k = xuong ? TRON : VAY, da = (t, a, n) => mix(mix(c, dark(c, .72), sm(.45,1, n[1])), bel, sm(-.1,-.5, n[1])); H.add(b, () => headG({ w: .185, h: .15, d: .2, sn: .26, sw: .07, sh: .05, sy: .0, ck: .18 }, xuong ? 12 : 18, xuong ? 9 : 13), da, { k });
  H.add(b, () => ong([[0,-.05,-.02],[0,-.085 - ha*.1,.18],[0,-.07 - ha*.3,.41]],[[.13,.05],[.085,.035],[.035,.018]], { n: xuong ? 8 : 10, m: xuong ? 5 : 7 }), da, { k }); H.add(b, BEAD, 0x7a1e28, { k: TRON, ao: 0, p: [0,-.05 - ha*.07,.19], s: [.06,.02 + ha*.035,.15] });
  for (const s of HAI) {
    const e = [s*.118,.055,.125]; if (xuong) { H.add(b, BEAD, 0x120e16, { k: TRON, ao: 0, p: e, s: [.052,.05,.045] }); H.add(b, BEAD, mat, { k: TRON, gl: .95, p: [e[0] * 1.13, e[1], e[2] + .026], s: .028 }); } else eye(H, b, e, .046, s*.72, mat, { gl: .45, slit: 1 });
    H.add(b, () => loft([[s*.05,.085,.24],[s*.12,.13,.14],[s*.19,.16,-.03]],[.014,.028,.004], { n: 6, m: 6, face: [0,1,0] }), xuong ? dark(c, .8) : acc, { k: xuong ? TRON : VU }); H.add(b, BEAD, 0x1a1214, { k: TRON, p: [s*.036,.022,.405], s: [.013,.011,.016] });
    for (const z of [.4,.3]) H.add(b, () => loft([[s * (z > .35 ? .045 : .068), -.03, z],[s * (z > .35 ? .047 : .07), -.095, z + .01]],[.014,.001], { n: 5, m: 2 }), 0xfffaf0, { k: TRON });
    const hc = t => mix(sc, 0xffffff, t*.4), S = (P, r) => H.add(b, () => loft(P.map(q => nhan(q, s)), r, { n: 5, m: xuong ? 5 : 7 }), hc, { k: KIM, gl: gl*.3 });
    if (sung === 1) { S([[.07,.12,-.02],[.13,.25,-.14],[.15,.33,-.3],[.13,.43,-.42]],[.032,.027,.019,.002]); S([[.135,.255,-.15],[.2,.36,-.14],[.2,.45,-.18]],[.019,.014,.002]); } else if (sung === 2) S([[.1,.1,-.04],[.24,.17,-.14],[.33,.24,.0],[.33,.31,.16]],[.045,.04,.026,.002]); else if (sung === 3) for (let i = 0; i < 3; i++) S([[.05 + i*.045,.12 - i*.03,-.05],[.08 + i*.09,.26 - i*.09,-.24],[.09 + i*.12,.3 - i*.12,-.48 + i*.07]],[.032 - i*.004,.024 - i*.003,.002]);
    for (let i = 0; i < bo; i++) tuft(H, b, [s * (.13 + (i % 2)*.02), .1 - i*.05,-.05],[s * (.55 + i*.05), .35 - i*.2,-.8],.3 - i*.02,.055, t => mix(acc, mix(acc, 0xffffff, .5), t), { gl: gl*.8, up: 1 });
    if (rau) H.add(b, () => loft([[s*.06,-.005,.4],[s*.2,-.03,.52],[s*.3,.05,.38],[s*.36,-.03,.12],[s*.48,.02,-.08]],[.014,.013,.011,.008,.002], { n: 5, m: 14 }), acc, { k: TRON, gl: gl*.6 });
  }
}
function dauRan(H, b, { c, bel, mat = 0xf0e040 }) {
  H.add(b, () => headG({ w: .18, h: .12, d: .2, sn: .13, sw: .06, sh: .038, sy: -.02, ck: .12 }, 18,12), (t, a, n) => mix(mix(c, dark(c, .7), sm(.4,1, n[1])), bel, sm(-.05,-.5, n[1])), { k: VAY });
  for (const s of HAI) { eye(H, b, [s*.115,.055,.13],.046, s*.72, mat, { gl: .45, slit: 1 }); H.add(b, () => loft([[s*.05,.08,.23],[s*.12,.12,.13],[s*.19,.13,-.03]],[.013,.024,.004], { n: 6, m: 5, face: [0,1,0] }), dark(c, .6), { k: VAY }); H.add(b, () => loft([[0,-.03,.31],[0,-.035,.4],[s*.025,-.025,.46]],[.009,.007,.001], { n: 4, m: 4 }), 0xe03a4a, { k: TRON }); H.add(b, () => loft([[s*.05,-.045,.27],[s*.052,-.11,.28]],[.012,.001], { n: 5, m: 2 }), 0xfffaf0, { k: TRON }); }
}
function dauCoc(H, b, { c, bel, dom, mat, rong = 1 }) {
  H.add(b, () => headG({ w: .31 * rong, h: .19, d: .24, sn: .05, sw: .13, sh: .06, sy: -.02, ck: .12 }, 20,14), (t, a, n, p) => mix(mix(c, dom, sm(.5,.8, sin(p[0] * 22 + 1) * cos(p[2] * 19)) * sm(.2,.6, n[1])), bel, sm(.05,-.4, n[1])), { k: VAY });
  H.add(b, () => loft([[-.27 * rong, .0,.1],[-.17 * rong, -.055,.22],[0,-.06,.29],[.17 * rong, -.055,.22],[.27 * rong, .0,.1]],[.004,.01,.011,.01,.004], { n: 5, m: 14, face: [0,1,0] }), 0x4a2a20, { k: TRON, ao: 0 });
  for (const s of HAI) { H.add(b, CAU, c, { k: VAY, p: [s*.17,.16,.06], s: [.105,.105,.1] }); eye(H, b, [s*.185,.18,.125],.074, s*.4, mat, { gl: .25 }); H.add(b, BEAD, 0x3a2420, { k: TRON, p: [s*.04,.045,.285], s: [.011,.008,.008] }); }
}
/** mặt người tròn, tóc: màu tóc */
function dauNguoi(H, b, { da, mat, toc, dai: td = 0, gl = 0, mai = 5 }) {
  H.add(b, () => headG({ w: .175, h: .19, d: .17, sn: .012, sw: .05, sh: .04, sy: -.05, ck: .1 }, 18,14), da, { k: DA }); const tc = doi(dark(toc, .8), mix(toc, 0xffffff, .3));
  for (const s of HAI) { eye(H, b, [s*.072,.0,.142],.046, s*.36, mat, { gl: .35 }); H.add(b, () => loft([[s*.03,.062,.172],[s*.08,.08,.155],[s*.135,.07,.11]],[.006,.01,.002], { n: 5, m: 5, face: [0,1,0] }), dark(toc, .6), { k: TOC }); H.add(b, BEAD, 0xff9a9a, { k: DA, ao: 0, p: [s*.115,-.06,.13], s: [.026,.013,.01], r: [0, s*.6,0] }); }
  H.add(b, () => loft([[-.03,-.085,.172],[0,-.097,.178],[.03,-.085,.172]],[.003,.007,.003], { n: 5, m: 5, face: [0,1,0] }), 0x7a2a38, { k: TRON, ao: 0 });
  if (toc !== null) { H.add(b, BALL, toc, { k: TOC, gl, p: [0,.045,-.035], s: [.195,.19,.18] }); for (let i = 0; i < mai; i++) { const u = i / (mai - 1) * 2 - 1; H.add(b, () => loft([[u*.07,.21,.02],[u*.15,.17,.15 - abs(u)*.05],[u*.185,.07 - abs(u)*.13,.165 - abs(u)*.11]],[[.035,.03],[.045,.025],.002], { n: 6, m: 5 }), tc, { k: TOC, gl }); }
    if (td) for (let i = 0; i < 7; i++) { const u = i / 3 - 1; H.add(b, () => loft([[u*.1,.1,-.12],[u*.2,-.12,-.2],[u*.24, -td*.6,-.24 - .05 * (i % 2)],[u*.3, -td, -.3]],[.05,[.065,.045],[.05,.035],.002], { n: 7, m: 9 }), tc, { k: TOC, gl }); } }
}
/** mũ trụ có khe mắt sáng */
function muTru(H, b, { c, vien, mat }) {
  H.add(b, BALL, c, { k: KIM, p: [0,.02,0], s: [.2,.215,.2] }); H.add(b, () => ong([[0,.12,.175],[0,0,.215],[0,-.17,.15]],[[.035,.02],[.05,.025],[.015,.02]], { n: 6, m: 6 }), vien, { k: KIM });
  for (const s of HAI) { H.add(b, () => loft([[s*.035,.012,.205],[s*.1,.035,.185],[s*.165,.06,.12]],[.012,.022,.004], { n: 5, m: 5, face: [0,1,0] }), mat, { k: TRON, gl: .9, ao: 0 }); H.add(b, () => loft([[s*.03,.075,.2],[s*.12,.1,.17],[s*.2,.13,.05]],[.014,.02,.006], { n: 6, m: 5, face: [0,1,0] }), vien, { k: KIM }); H.add(b, () => ong([[s*.18,.02,.05],[s*.19,-.12,.08],[s*.12,-.22,.11]],[[.05,.02],[.05,.02],.01], { n: 6, m: 5 }), dark(c, .8), { k: KIM }); }
}

// ======================================================================
// KHUNG NGƯỜI: thân đứng; phần dưới là chân, vạt áo, đuôi hoặc ngồi xếp bằng
// ======================================================================
function nguoi(L, K, o) {
  const { hy = .66, sy = 1.2, vai = .27, eo = .17, hong = .19, ng = .17, bung = 0, ao, ka = VAI, da = ao, kd = DA, co = .09, tr = .065, cr = .1, dx = .13, duoi = 'chan' } = o, hips = K.bone(null, [0, hy, 0]), chest = K.bone(hips, [0, hy + (sy - hy)*.3,0]), head = K.bone(chest, [0, sy + .04,0]), J = { hips, chest, head, hy, sy, legs: [], duoi: [] }, my = hy + (sy - hy)*.35;
  K.add(chest, () => ong([[0, hy - .12,0],[0, hy, 0],[0, my, bung*.4],[0, sy - .12,.01],[0, sy, 0],[0, sy + .1,.01]],[[hong*.5, hong*.45],[hong, hong*.85],[eo + bung, eo*.85 + bung],[vai*.86, ng],[vai*.66, ng*.72],[co, co]], { n: 16, m: 18, up: [0,0,-1] }), ao, { k: ka, w: (p, t) => [hips, chest, sm(.1,.4, t)] });
  const T0 = [[vai + .09, sy - .27,.0],[vai + .07, sy - .48,.17]];
  J.tay = HAI.map((s, i) => { const [e, h] = o.tay?.[i] || T0; return tay(K, chest, [[s * vai*.92, sy - .05,0], nhan(e, s), nhan(h, s)],[tr * 1.25, tr * (o.ct || 1), tr*.85], o.mt || ao, { k: o.kt ?? ka, ban: da, w2: kd, vuot: o.vuot, vc: o.vc, bh: o.bh || 1.25 }); });
  if (duoi === 'chan') J.legs = HAI.map(s => chan(K, hips, [[s * dx, hy, 0],[s * dx * 1.25, hy*.52,.05],[s * dx * 1.2,.07,-.02]],[cr * 1.25, cr, cr*.8], o.quan || ao, { k: o.kq ?? ka, mong: o.mong ?? 0, vc: o.vc, bc: o.giay || da, bk: o.kg ?? KIM }));
  else if (duoi === 'vay') { // vạt áo dài phủ chân
    const y = o.gau ?? .03, r = o.xoe || .36, v = K.bone(hips, [0, hy - .05,0]), v2 = K.bone(v, [0, (hy + y) / 2,0]); J.duoi = [v, v2]; J.vay = 1;
    K.add(v, () => ong([[0, hy + .05,0],[0, hy - .08,0],[0, (hy + y) / 2,-.02],[0, y, o.keo ? -o.keo : -.03]],[[eo * 1.05, eo*.9],[hong * 1.1, hong],[r*.72, r*.66],[r, r*.95]], { n: 20, m: 12, up: [0,0,-1], fur: .035 }), o.mv || ao, { k: VAI, w: (p, t) => [v, v2, sm(.4,.8, t)] });
  } else if (duoi === 'ngoi') for (const s of HAI) { K.add(hips, () => ong([[s*.1, hy - .02,0],[s*.3, hy + .0,.16],[s*.22, hy - .07,.34],[-s*.1, hy - .09,.33]],[.13,.115,.09,.05], { n: 9, m: 10 }), o.quan || ao, { k: ka }); cau(K, hips, [-s*.16, hy - .08,.34],[.07,.045,.06], da, { k: kd }); }
  else J.duoi = (J.D = dai(K, hips, duoi, o.rd, o.md || 5, o.mv === null ? null : o.mv || ao, { up: o.ud || [0,0,-1], k: o.kv ?? VAY, n: o.nd || 12, seg: o.sd || 26, gl: o.gd || 0 })).B;
  const them = o.them?.(J); const nl = !J.legs.length, tb = o.tb ?? (o.tay ? .6 : 1), dv = o.dv || 1, gio = o.gio ?? 1;
  return K.end({
    height: o.cao, radius: o.rong || .45, flyer: !!o.bay,
    anim(st, t, dt, sp) {
      const a = min(1, sp / 2.5), c = t * (4.5 + sp * 1.3), { v, c: q } = nhip(st), br = sin(t * 2), [A, B] = J.tay;
      hips.position.y = hy + (nl && o.troi !== 0 ? sin(t * 1.8)*.05 : abs(cos(c))*.05 * a - .02 * a) + q*.06; hips.position.z = max(0, v)*.18 * dv; hips.rotation.x = nl ? a*.16 : a*.08;
      J.legs.forEach((l, i) => { const f = c + i * Math.PI; l.u.rotation.x = sin(f)*.6 * a - (i ? -1 : 1) * max(0, v)*.25; l.l.rotation.x = max(0, cos(f))*.8 * a; });
      chest.rotation.set(br*.02 + max(0, v)*.22 - q*.08, -v*.3 * dv, 0); chest.scale.setScalar(1 + br*.008); head.rotation.set(-max(0, v)*.15 + br*.02, sin(t*.7)*.2 * (1 - a) + v*.2, sin(t*.9)*.03);
      B.u.rotation.x = (v < 0 ? v * 1.5 * gio : -v*.5) - q * 1.1 * gio + sin(c)*.4 * a * tb + br*.03; B.l.rotation.x = v < 0 ? v*.5 * gio : v*.6 * (1 - gio); B.u.rotation.z = q*.25 + .03 * br; A.u.rotation.x = (o.kieu === 'doi' ? (v < 0 ? v * 1.5 : -v*.5) : -max(0, v)*.25) - q * 1.1 - sin(c)*.4 * a * tb - br*.03; A.u.rotation.z = -q*.25 - .03 * br;
      if (J.vay) { J.duoi[0].rotation.x = sin(t * 2.1)*.03 + a*.16; J.duoi[1].rotation.x = sin(t * 2.1 - .8)*.05 + a*.2; J.duoi[1].rotation.z = sin(t * 1.6)*.05; } else J.duoi.forEach((b, i) => { const m = o.ld ?? .1; if (o.phang) b.rotation.y = sin(t * (2 + a * 2) - i*.8) * m * (1 + a); else b.rotation.z = sin(t * (2 + a * 2) - i*.8) * m * (1 + a*.6); b.rotation.x = o.phang ? 0 : sin(t * 1.7 - i*.7) * m*.7; });
      them?.(t, a, v, q, st);
    },
  });
}

// ======================================================================
// KHUNG THÚ: thân ngang trên hai hay bốn chân, cổ và đuôi nhiều đốt
// ======================================================================
function thu(L, K, o) {
  const y = o.y, root = K.bone(null, [0, y, 0]), J = { root, legs: [], W: [] };
  if (o.than) K.add(root, () => ong(o.than, o.rt, { n: 16, m: 18, up: [0,1,0] }), o.da, { k: o.k ?? VAY }); o.xuong?.(J);
  J.tail = dai(K, root, o.duoi, o.rd, o.md || 4, o.xg ? null : o.da, { k: o.k ?? VAY, seg: 20 }); J.co = (o.cacCo || [o.co]).map(P => { const D = dai(K, root, P, o.rc, o.mc || 2, o.xg ? null : o.da, { k: o.k ?? VAY, seg: 14, n: 12, up: o.uc || [0,1,-.6] }), h = K.bone(D.cuoi, P.at(-1)); return { D, h, at: P.at(-1) }; });
  o.chan.forEach(([P, R, x]) => { for (const s of HAI) J.legs.push({ ...chan(K, root, P.map(p => nhan(p, s)), R, o.dc || o.da, { k: o.k ?? VAY, mong: 3,...x }), s, f: P[0][2] > 0 ? 1 : 0 }); });
  const them = o.them?.(J), hai = J.legs.length === 2, w = o.vung ?? .14;
  return K.end({
    height: o.cao, radius: o.rong || .7, flyer: false,
    anim(st, t, dt, sp) {
      const a = min(1, sp / 2.8), c = t * (4 + sp * (o.nhanh || 1.3)), { v, c: q } = nhip(st), br = sin(t * 2), A = o.buoc || .5, d = max(0, v);
      J.legs.forEach(l => { const f = c + (hai ? (l.s > 0 ? 0 : Math.PI) : (l.s > 0) === !!l.f ? 0 : Math.PI); l.u.rotation.x = sin(f) * A * a + d * (l.f ? -.25 : .1); l.l.rotation.x = max(0, cos(f)) * (l.f && !hai ? .7 : .6) * a; l.u.rotation.z = o.xoai ? max(0, cos(f))*.25 * a * l.s : 0; });
      root.position.y = y + abs(sin(c))*.05 * a + br*.008; root.position.z = v < 0 ? v*.12 : v*.26; root.rotation.x = v < 0 ? v * (o.ngang ?? .16) : v*.12 - q*.12; root.rotation.y = sin(c)*.04 * a; root.rotation.z = sin(c)*.03 * a; root.scale.set(1 + br*.008,1 + br*.01,1);
      J.co.forEach(({ D, h }, i) => { const m = D.B.length; D.B.forEach((b, j) => { b.rotation.x = br*.02 + sin(t * 1.4 + i * 1.7 - j)*.03 + (v < 0 ? v*.3 : v*.34) / m; b.rotation.y = sin(t*.7 + i * 2 - j*.6)*.1 * (1 - a) / m * 2; }); h.rotation.x = -d*.3 + (v < 0 ? -v*.2 : 0) - q*.35 + sin(c * 2)*.04 * a; });
      J.tail.B.forEach((b, i) => { b.rotation.y = sin(t * (2.2 + a * 2.5) - i*.8) * w - v*.12; b.rotation.x = sin(t * 1.5 - i*.7)*.04; }); them?.(t, a, v, q, st);
    },
  });
}

// ---------- các mảnh hay dùng ----------
const xepBang = (K, b, n, r, y, l, w, c0, c1, { ng = .5, gl = .15, k = VU, z = 0, lech = 0 } = {}) => { for (let i = 0; i < n; i++) { const a = (i + lech) / n * TAU; K.add(b, () => feather([sin(a) * r, y, cos(a) * r + z],[sin(a) * (1 - ng*.5), ng, cos(a) * (1 - ng*.5)], l, w, [-sin(a) * ng, 1, -cos(a) * ng],-.12 * l), t => mix(c0, c1, sm(.1,.95, t)), { k, gl }); } }; // cánh sen tỏa tròn
const dongTien = (K, b, p, r, c, q = [0,0,0]) => { const H = hop(K, p, r, q); H.add(b, () => vanh(.8,.2,12,4), c, { k: KIM, s: [1,1,.55] }); H.add(b, () => new THREE.CylinderGeometry(.75,.75,.12,14).rotateX(Math.PI / 2), dark(c, .78), { k: KIM }); H.add(b, () => vanh(.3,.09,4,4), mix(c, 0xffffff, .4), { k: KIM, r: [0,0, Math.PI / 4] }); H.add(b, () => new THREE.BoxGeometry(.34,.34,.16), 0x3a2418, { k: TRON }); };
const giapVai = (K, J, c, vien, r, { gl = 0, sung = 0, nx = 0, ny = 0 } = {}) => J.tay.forEach((T, i) => { const s = HAI[i], p = T.u.at; for (let j = 0; j < 3; j++) K.add(T.u, () => new THREE.SphereGeometry(1,10,4,0, TAU, 0,1.35), (t, a, n, q) => mix(vien, c, sm(.02,.1, t)), { k: KIM, gl, p: [p[0] + s * (.02 + nx + j * r*.22), p[1] + .03 + ny - j * r*.42, p[2]], s: [r * (1 - j*.12), r*.8, r * (1.05 - j*.1)], r: [0,0, -s * (.35 + j*.25)] }); if (sung) nhon(K, T.u, [p[0] + s * (.05 + nx), p[1] + r*.6 + ny, p[2]],[s*.6,1,-.2], sung, r*.26, vien, { cong: [-s*.15,.1,0] }); });
const daiLua = (K, b, P, w, c0, c1, m = 4, gl = .15, up) => dai(K, b, P, P.map((_, i) => i === P.length - 1 ? .003 : [w * (i ? 1 : .6), .008]), m, doi(c0, c1), { k: VAI, n: 6, seg: 18, gl, up }); // dải lụa
const may = (K, b, ds, c) => ds.forEach(([x, y, z, r]) => K.add(b, CAU, (t, a, n) => mix(dark(c, .8), mix(c, 0xffffff, .6), sm(-.6,.6, n[1])), { k: TRON, p: [x, y, z], s: [r, r*.7, r] }));

const LK = (body, acc, glow) => ({ body, acc, ...(glow ? { glow } : {}) }), W = 0xffffff;
// ======================================================================
// THỦY LINH: sứa nước · vệ sĩ khiên băng · người cá cầm đinh ba
// ======================================================================
function suaNuoc(L, K) {
  const c = C(L.body), y = 1.42, core = K.bone(null, [0, y, 0]), bell = K.bone(core, [0, y, 0]), D = [], drop = K.bone(core, [0, y - .2,0]);
  K.add(bell, () => tien([[.001,.46],[.2,.43],[.38,.32],[.5,.14],[.55,-.04],[.5,-.12],[.36,-.08],[.2,.02],[.001,.06]],24), (t, a, n, p) => mix(mix(c, W, .35), c, sm(.4,.0, p[1] - y)).lerp(C(0x2a86c8), sm(.0,-.1, p[1] - y)*.7).lerp(C(W), .6 * sm(.75,1, sin(a * TAU * 6)) * sm(.05,.25, p[1] - y)), { k: KIM, gl: .22, p: [0, y, 0] });
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; hat(K, bell, [sin(a)*.54, y - .07, cos(a)*.54],[.07,.055,.07],0xe8fbff, { gl: .35 }); }
  for (const s of HAI) { eye(K, bell, [s*.17, y + .1,.47],.085, s*.36,0x2a6ab8, { gl: .2 }); K.add(bell, BEAD, 0xff9ab0, { k: DA, ao: 0, p: [s*.3, y - .01,.435], s: [.045,.022,.015], r: [0, s*.6,0] }); }
  K.add(bell, () => loft([[-.05, y + .015,.53],[0, y - .01,.54],[.05, y + .015,.53]],[.004,.01,.004], { n: 5, m: 6, face: [0,1,0] }), 0x1a4a78, { k: TRON, ao: 0 });
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, x = sin(a), z = cos(a), P = [0,1,2,3,4].map(j => [x * (.44 + .07 * sin(j * 2 + i)), y - .06 - j*.29, z * (.44 + .07 * sin(j * 2 + i))]); D.push({ i, B: dai(K, bell, P, [.03,.028,.024,.018,.004],3, doi(c, mix(c, W, .75)), { up: [x, .01, z], n: 6, seg: 14, k: TRON, gl: .3 }).B }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, x = sin(a), z = cos(a), P = [0,1,2,3,4].map(j => [x*.13 + .05 * sin(j * 2.4 + i), y - j*.2, z*.13 + .05 * cos(j * 2.4 + i)]); D.push({ i: i + 6, B: dai(K, bell, P, [[.08,.02],[.12,.02],[.1,.02],[.07,.015],.004],2, doi(mix(c, W, .6), c), { up: [x, .01, z], n: 6, seg: 14, k: VAI, gl: .3, fur: .3 }).B }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.add(drop, () => tien([[.001,-.06],[.045,-.04],[.055,0],[.03,.05],[.001,.12]],8), mix(c, W, .5), { k: KIM, gl: .35, p: [sin(a)*.82, y - .1 + (i % 2)*.22, cos(a)*.82] }); }
  return K.end({ height: 1.88, radius: .55, flyer: true, anim(st, t, dt, sp) { const { v, c: q } = nhip(st), a = min(1, sp / 2.5), f = t * (2.6 + a * 2.5), s = sin(f); core.position.y = y + sin(f - .9)*.07 + q*.15; core.position.z = v < 0 ? v*.15 : v*.35; core.rotation.x = a*.35 - v*.4; bell.scale.set(1 + s*.06 + q*.12,1 - s*.08,1 + s*.06 + q*.12); drop.rotation.y = t*.8 + q * 3; D.forEach(({ B, i }) => B.forEach((b, j) => { b.rotation.x = sin(f - j*.9 + i)*.13 + a*.16 - max(0, v)*.45; b.rotation.z = cos(f*.8 - j*.9 + i * 1.7)*.12; })); } });
}
const thuylinh = [
  { n: 'Thủy Mẫu Linh', look: LK(0x5fc7e8, W, 0x9be8ff), dung: suaNuoc },
  { n: 'Huyền Băng Vệ', look: LK(0x4fb0dc, W, 0x9be8ff), dung(L, K) {
    const c = C(L.body), g = mix(c, 0x1c4a80,.45), b = 0xd8f4ff;
    return nguoi(L, K, { cao: 1.85, rong: .6, hy: .6, sy: 1.25, vai: .4, eo: .26, hong: .27, ng: .26, tr: .115, cr: .14, dx: .19, ao: doi(dark(g, .8), g), ka: KIM, da: g, kd: KIM, quan: g, giay: dark(g, .7), tay: [[[.6,.98,.06],[.52,.86,.32]],[[.62,.95,-.02],[.62,.74,.2]]], tb: .25, them(J) {
      const [A, B] = J.tay, H = hop(K, [0,1.5,.03],1.15); muTru(H, J.head, { c: g, vien: b, mat: 0x9bf0ff }); for (let i = 0; i < 5; i++) da8(K, J.head, [0,1.74 - i*.05,.1 - i*.09],[0,1,-.45 - i*.12],.3 - i*.035,.045, c, C(b), .35);
      giapVai(K, J, c, b, .23, { nx: .05 }); for (const [i, s] of [[0,-1],[1,1]]) for (let j = 0; j < 3; j++) da8(K, J.tay[i].u, [s * (.42 + j*.09), 1.36 - j*.03,-.05],[s * (.3 + j*.3), 1,-.2],.3 - j*.05,.055, c, C(b), .35);
      const S = hop(K, [-.5,.86,.46],1,[0,-.25,0]), vp = [[0,-.78],[.3,-.45],[.4,.1],[.36,.52],[.16,.6],[0,.74],[-.16,.6],[-.36,.52],[-.4,.1],[-.3,-.45]]; S.add(A.l, () => tam(vp, .06,.03), b, { k: KIM, gl: .12 }); S.add(A.l, () => tam(vp.map(p => [p[0] * .82, p[1] * .84]), .06,.02), g, { k: KIM, p: [0,0,.05] }); S.add(A.l, OCT, mix(c, W, .4), { k: KIM, gl: .6, p: [0,.1,.13], s: [.13,.24,.07] }); for (const s of HAI) S.add(A.l, () => ong([[0,-.5,.13],[s*.2,-.2,.13],[s*.24,.35,.12]],[.01,.022,.006], { n: 5, m: 8 }), b, { k: KIM, gl: .4 }); // khiên
      const h = B.h; gay(K, B.l, cong(h, [0,-.35,-.5],.55), cong(h, [0,.35,.5],1.1), .035,0x2a4a68); const m = cong(h, [0,.35,.5],1.25); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - i / 4, r = sqrt(max(0,1 - y * y)); da8(K, B.l, m, [cos(a) * r, y, sin(a) * r],.25,.07, c, C(b), .35); } K.add(B.l, OCT, c, { k: KIM, gl: .2, p: m, s: .17 }); // chùy băng
      vg(K, J.hips, [.27, .045, 18], b, [0,.64,0], NAM); for (let i = -1; i <= 1; i++) K.add(J.hips, () => tam([[-.1,0],[.1,0],[.08,-.24],[0,-.33],[-.08,-.24]],.02), c, { k: KIM, p: [i*.19,.64,.2 - abs(i)*.06], r: [-.15, i*.5,0] });
    } });
  } },
  { n: 'Thương Hải Quân', look: LK(0x5fc7e8, W, 0x9be8ff), dung(L, K) {
    const c = C(L.body), d = C(0x1f6fb0), x = C(0xeafaff), v = 0xf2d27a, P = [[0,1.0,0],[0,.8,.05],[.02,.55,.05],[.04,.32,-.12],[.02,.2,-.42],[0,.32,-.72],[0,.52,-.92]];
    return nguoi(L, K, { gio: .4, cao: 1.95, bay: 1, hy: 1.0, sy: 1.42, vai: .23, eo: .14, hong: .18, ng: .14, tr: .055, ao: doi(d, c), da: 0xd8f0f8, duoi: P, rd: [.18,.195,.17,.13,.09,.055,.03], md: 6, ld: .09, mv: (t, a) => mix(mix(c, d, sm(.1,.9, t)), x, sm(.6,1, sin(t * 60 + sin(a * TAU * 5) * 1.2))*.35), tay: [[[.36,1.2,.05],[.42,1.12,.3]],[[.38,1.22,.02],[.46,1.14,.24]]], them(J) {
      const H = hop(K, [0,1.7,.03],1.2), B = J.tay[1], cu = J.duoi.at(-1); dauNguoi(H, J.head, { da: 0xe4f6fb, mat: 0x2a8ad8, toc: 0x2f8fd0, dai: .62, gl: .05 });
      for (let i = -2; i <= 2; i++) da8(K, J.head, [i*.07,1.94 - abs(i)*.02,.08 - abs(i)*.03],[i*.25,1,0],.24 - abs(i)*.05,.03, C(v), x, .3); for (const s of HAI) for (let i = 0; i < 3; i++) K.add(J.head, () => feather([s*.2,1.7 - i*.04,.0],[s, .5 - i*.45,-.4],.24 - i*.03,.09,[0,.5,1],.02), doi(c, x), { k: VU, gl: .2 });
      for (const s of HAI) { for (let i = 0; i < 4; i++) K.add(cu, () => feather([0,.46,-.86],[s * (.35 + i*.28), .95 - i*.28,-.55],.62 - i*.06,.2,[0,.4,1],.08), doi(c, x, .1,.9), { k: VU, gl: .25 }); K.add(J.hips, () => feather([s*.16,.92,0],[s*.8,-.75,-.2],.42,.2,[0,.4,1],.06), doi(d, x), { k: VU, gl: .15 }); }
      giapVai(K, J, d, v, .1); vg(K, J.chest, [.12, .022, 18], v, [0,1.42,.02], [Math.PI / 2 - .25,0,0]); vg(K, J.hips, [.175, .03, 20], v, [0,1.0,0], NAM); K.add(J.hips, OCT, x, { k: KIM, gl: .6, p: [0,.99,.19], s: [.045,.07,.03] });
      const h = B.h, m = [h[0],2.12, h[2]]; gay(K, B.l, [h[0],.35, h[2]], m, .022, v); ve(K, B.l, [[m[0] - .17,2.36, m[2]],[m[0] - .15,2.16, m[2]],[m[0],2.1, m[2]],[m[0] + .15,2.16, m[2]],[m[0] + .17,2.36, m[2]]], [.004,.022,.026,.022,.004], 6, 14, v, KIM, .15); da8(K, B.l, [m[0],2.14, m[2]],[0,1,0],.36,.035, c, x, .4); // đinh ba
      const R = K.bone(J.hips, [0,1.25,-.22]); K.add(R, () => ong(day(13, i => { const a = i / 12 * TAU; return [sin(a)*.72,1.3 + cos(a)*.72,-.26]; }), day(13, i => .035 + .02 * sin(i * 1.6)), { n: 7, m: 48, fur: .25 }), (t) => mix(c, x, .5 + .5 * sin(t * 40)), { k: TRON, gl: .4 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ve(K, R, [[sin(a)*.72,1.3 + cos(a)*.72,-.26],[sin(a + .15)*.85,1.3 + cos(a + .15)*.85,-.27],[sin(a + .42)*.88,1.3 + cos(a + .42)*.88,-.26]], [.045,.04,.003], 6, 6, doi(c, x), TRON, .4); }
      return t => { R.rotation.z = sin(t*.8)*.12; };
    } });
  } },
];

// ======================================================================
// HỎA TINH LINH: đồng tử lửa · tượng dung nham tay lớn · quân vương ngồi sen lửa
// ======================================================================
const hoatinh = [
  { n: 'Xích Diễm Đồng', look: LK(0xff7a2a, 0xffe06a, 0xffa84a), dung(L, K) {
    const c = C(L.body), v = C(L.acc), r = C(0xc8301c);
    return nguoi(L, K, { cao: 1.45, hy: .42, sy: .82, vai: .2, eo: .17, hong: .17, ng: .15, tr: .055, cr: .075, dx: .1, ao: doi(r, c), da: 0xffd0a0, quan: r, giay: 0x7a2418, kieu: 'doi', tay: [[[.36,.72,.05],[.5,.82,.14]],[[.36,.72,.05],[.5,.82,.14]]], them(J) {
      const H = hop(K, [0,1.13,.02],1.55); dauNguoi(H, J.head, { da: 0xffdcb4, mat: 0xe04a1a, toc: 0xf0501c, gl: .25, mai: 6 }); const F = []; for (let i = 0; i < 9; i++) { const m = i === 8, a = i / 8 * TAU, b = m || i < 4 ? K.bone(J.head, [m ? 0 : cos(a * 2)*.13,1.36, m ? 0 : sin(a * 2)*.13]) : F[i - 4]; F.push(b); flame(K, b, [m ? 0 : cos(a)*.17, m ? 1.4 : 1.32, m ? -.02 : sin(a)*.15 - .02], m ? .55 : .36 + (i % 2)*.09, m ? .13 : .09,.45,.8); }
      for (const [i, s] of [[0,-1],[1,1]]) { const b = J.tay[i].l, h = J.tay[i].h; hat(K, b, cong(h, [s*.05,.13,.03]), .1, v, { k: TRON, gl: .9 }); for (let j = 0; j < 4; j++) flame(K, b, [h[0] + s*.05 + cos(j * 1.57)*.05, h[1] + .12, h[2] + .03 + sin(j * 1.57)*.05],.27,.05,.3,.85); vg(K, b, [.06, .018, 12], v, cong(h, J.tay[i].d, -.06), huong([0,0,1], J.tay[i].d), .2); }
      K.add(J.hips, () => ong([[0,.5,0],[0,.42,0],[0,.26,0]],[[.175,.16],[.2,.18],[.27,.25]], { n: 14, m: 6, fur: .1 }), doi(v, c), { k: VAI, gl: .1 }); vg(K, J.hips, [.18, .03, 16], v, [0,.48,0], NAM);
      const Lx = HAI.map(s => daiLua(K, J.chest, [[s*.1,.84,-.12],[s*.32,.95,-.28],[s*.4,.68,-.5],[s*.62,.72,-.72]],.055, r, v, 3,.3)); dongTien(K, J.chest, [0,.66,.17],.06,0xffd860);
      return t => { F.forEach((b, i) => { b.scale.y = .95 + sin(t * 11 + i * 2)*.16; b.rotation.z = sin(t * 6 + i)*.07; }); Lx.forEach((D, i) => luon(D.B, t + i, .2,.15,3)); };
    } });
  } },
  { n: 'Dung Nham Tướng', look: LK(0xf0682a, 0xffd24a, 0xffa84a), dung(L, K) {
    const c = C(L.body), v = C(L.acc), da = C(0x5a2c22), nut = (t, a, n, p) => mix(mix(da, dark(da, .6), sm(.2,1, n[1])), mix(c, v, .4), sm(.86,.97, sin(p[0] * 17 + sin(p[1] * 13) * 2) * sin(p[1] * 15 + p[2] * 9 + 1)*.5 + .5 + .12)), da5 = (b, p, s, q = 0) => K.add(b, () => new THREE.IcosahedronGeometry(1,0), (t, a, n) => mix(da, c, sm(.3,-.8, n[1])*.7), { k: TRON, p, s, r: [q, q * 2, q * 1.3] });
    return nguoi(L, K, { cao: 1.6, rong: .75, hy: .5, sy: 1.22, vai: .52, eo: .33, hong: .27, ng: .36, co: .16, tr: .15, ct: 1.25, cr: .15, dx: .21, ao: nut, ka: TRON, da, kd: TRON, bh: 1.5, dv: .8, tay: [[[.86,.88,.02],[.8,.4,.26]],[[.86,.88,.02],[.8,.4,.26]]], kieu: 'doi', tb: .35, them(J) {
      const H = hop(K, [0,1.3,.3],1.1); H.add(J.head, BALL, da, { k: TRON, s: [.21,.19,.2] }); ve(H, J.head, [[-.2,.09,.08],[0,.07,.2],[.2,.09,.08]], [.03,.055,.03], 6, 6, dark(da, .6), TRON); ve(H, J.head, [[-.15,-.09,.09],[0,-.13,.17],[.15,-.09,.09]], [.05,.08,.05], 6, 6, da, TRON); for (const s of HAI) { H.add(J.head, BEAD, v, { k: TRON, gl: .95, ao: 0, p: [s*.085,.015,.175], s: [.045,.026,.03], r: [0,0, s*.3] }); nhon(H, J.head, [s*.07,-.08,.2],[s*.1,1,.25],.09,.024,0xffe8c0); nhon(H, J.head, [s*.17,.12,0],[s, .6,-.1],.3,.06, dark(da, .55), { cong: [0,.14,.05] }); }
      const F = K.bone(J.chest, [0,1.3,-.12]); for (let i = 0; i < 7; i++) flame(K, F, [(i % 3 - 1)*.2,1.26 - (i > 2)*.1,-.1 - (i / 3 | 0)*.13],.42 + (i % 2)*.16,.1,.5,.85);
      for (const [i, s] of [[0,-1],[1,1]]) { const T = J.tay[i], h = T.h; da5(T.u, [s*.56,1.24,0],[.27,.23,.27], s); da5(T.u, [s*.7,1.4,-.06],[.13,.2,.13], s * 2); for (let j = 0; j < 3; j++) flame(K, T.u, [s * (.5 + j*.1), 1.4,-.05 + j*.05],.26,.055,.5,.85); da5(T.l, [h[0], h[1] - .12, h[2] + .05],[.27,.25,.27], s*.7); for (let j = 0; j < 4; j++) da5(T.l, [h[0] + (j - 1.5)*.115, h[1] - .17, h[2] + .25],[.07,.09,.08], j); ve(K, T.l, [[h[0] - .12,.62,.36],[h[0],.54,.4],[h[0] + .1,.62,.34]], [.004,.03,.004], 5, 6, v, TRON, .9); }
      K.add(J.chest, OCT, v, { k: TRON, gl: .95, p: [0,1.0,.36], s: [.12,.17,.07] }); for (const s of HAI) for (let i = 0; i < 3; i++) ve(K, J.chest, [[s*.11,1.04 - i*.07,.365],[s*.21,1.12 - i*.12,.34],[s*.33,1.1 - i*.16,.25]], [.026,.02,.003], 5, 5, v, TRON, .85);
      return t => { F.scale.y = 1 + sin(t * 9)*.1; };
    } });
  } },
  { n: 'Viêm Dương Quân', look: LK(0xff7a2a, 0xffe06a, 0xffa84a), dung(L, K) {
    const c = C(L.body), v = C(L.acc), r = C(0xb8281c);
    return nguoi(L, K, { cao: 1.95, rong: .6, bay: 1, hy: .86, sy: 1.34, vai: .25, eo: .17, hong: .2, ng: .16, ao: doi(r, c, .2,1), da: 0xffd8b0, duoi: 'ngoi', tay: [[[.4,1.1,.06],[.33,.98,.3]],[[.4,1.12,.08],[.36,1.32,.3]]], them(J) {
      const H = hop(K, [0,1.65,.03],1.25), S = K.bone(J.hips, [0,1.5,-.26]), sen = K.bone(J.hips, [0,.7,.05]); dauNguoi(H, J.head, { da: 0xffe2c0, mat: 0xe8501a, toc: 0xd83a1c, dai: .4, gl: .15 });
      for (let i = -2; i <= 2; i++) flame(K, J.head, [i*.075,1.86 - abs(i)*.02,.06],.32 - abs(i)*.06,.05,.1,.85); vg(K, J.head, [.19, .025, 20], v, [0,1.84,.02], [Math.PI / 2 - .1,0,0], .2);
      K.add(sen, () => tien([[.001,.5],[.2,.52],[.34,.64],[.3,.76],[.001,.76]],18), doi(v, c), { k: TRON, gl: .4, p: [0,0,.05] }); xepBang(K, sen, 10,.2,.62,.46,.3, r, v, { ng: .75, gl: .35, z: .05 }); xepBang(K, sen, 10,.22,.58,.55,.32, r, c, { ng: .3, gl: .3, z: .05, lech: .5 }); xepBang(K, sen, 8,.15,.56,.4,.24, r, v, { ng: -.5, gl: .3, z: .05 });
      vg(K, S, [.52, .035, 28, 5], v, [0,1.5,-.28], 0, .4); vg(K, S, [.4, .016, 26, 4], v, [0,1.5,-.28], 0, .4); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i % 2 ? .22 : .38; K.add(S, () => feather([sin(a)*.52,1.5 + cos(a)*.52,-.28],[sin(a), cos(a), 0], l, i % 2 ? .09 : .13,[0,0,1]), doi(v, c), { k: KIM, gl: .5 }); }
      giapVai(K, J, r, v, .12); ve(K, J.chest, [[-.13,1.4,.06],[0,1.18,.17],[.13,1.4,.06]], [.018,.024,.018], 5, 10, v, KIM, .1); vg(K, J.hips, [.185, .03, 18], v, [0,.92,0], NAM);
      const b = J.tay[1].l, h = cong(J.tay[1].h, [0,.17,.02]); K.add(b, BALL, v, { k: TRON, gl: .95, p: h, s: .11 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; flame(K, b, [h[0] + cos(a)*.08, h[1] + .02, h[2] + sin(a)*.08],.26,.045,.2,.85); }
      const Lx = HAI.map(s => daiLua(K, J.chest, [[s*.16,1.38,-.12],[s*.5,1.2,-.2],[s*.72,.85,-.12],[s*.86,.55,-.24],[s * 1.0,.62,-.3]],.06, r, v, 4,.3)); return t => { S.rotation.z = t*.3; sen.rotation.y = sin(t*.6)*.1; Lx.forEach((D, i) => luon(D.B, t + i, .12,.12)); };
    } });
  } },
];

// ======================================================================
// U HỒN PHÁCH: sứ giả nón rộng xách đèn · ma tướng lưỡi hái · quân vương ngồi trăng khuyết
// ======================================================================
const uhonphach = [
  { n: 'Dẫn Hồn Sứ', look: LK(0x7a6ad8,0xe8e0ff, 0xb8a8ff), dung(L, K) {
    const c = C(L.body), d = C(0x3a2f78), x = C(L.acc), v = C(0xffc860);
    return nguoi(L, K, { gio: .4, cao: 1.95, rong: .45, bay: 1, hy: .95, sy: 1.42, vai: .2, eo: .17, hong: .19, ng: .15, ao: doi(d, c), da: x, kd: DA, duoi: [[0,1.0,0],[0,.75,0],[0,.45,-.04],[.04,.22,-.2],[-.04,.12,-.42]], rd: [.17,.27,.27,.14,.004], kv: VAI, gd: .1, md: 4, mv: doi(d, mix(c, x, .5), .1,1), ld: .08, tay: [[[.3,1.16,.04],[.14,1.08,.24]],[[.34,1.2,.06],[.36,1.28,.32]]], them(J) {
      const H = hop(K, [0,1.66,.03],1.15), B = J.tay[1], h = B.h; H.add(J.head, BALL, d, { k: VAI, p: [0,-.01,-.03], s: [.2,.22,.19] }); H.add(J.head, BALL, 0x181228, { k: TRON, ao: 0, p: [0,-.03,.06], s: [.15,.17,.12] }); for (const s of HAI) H.add(J.head, BEAD, 0xe0b8ff, { k: TRON, gl: .95, ao: 0, p: [s*.065,-.01,.17], s: [.032,.042,.02] });
      H.add(J.head, () => tien([[.52,.04],[.54,.05],[.3,.19],[.12,.31],[.001,.46]],24), (t, a, n, p) => mix(c, d, .5 + .5 * sin(t * 34)), { k: LONG }); vg(H, J.head, [.53, .014, 28, 5], x, [0,.045,0], NAM); for (const s of HAI) for (let i = 0; i < 2; i++) H.add(J.head, () => ong([[s*.36,.1,.36 - i*.7],[s*.38,-.1,.38 - i*.74],[s*.37,-.32,.36 - i*.7]],[[.04,.004],[.045,.004],[.03,.004]], { n: 5, m: 5, up: [0,0,1] }), doi(x, c), { k: VAI, gl: .25 });
      gay(K, B.l, [h[0],.6, h[2] - .12],[h[0],1.98, h[2] + .12],.02,0x2a2038); ve(K, B.l, [[h[0],1.95, h[2] + .11],[h[0],2.1, h[2] + .22],[h[0],2.04, h[2] + .42],[h[0],1.92, h[2] + .42]], [.02,.02,.016,.008], 6, 10, 0x2a2038, KIM);
      const D = K.bone(B.l, [h[0],1.92, h[2] + .42]), Q = hop(K, [h[0],1.7, h[2] + .42]); Q.add(D, () => tien([[.001,.2],[.05,.19],[.17,.11],[.19,.1],[.13,.09]],6), d, { k: KIM }); Q.add(D, () => tien([[.1,.1],[.145,.02],[.12,-.11]],6), v, { k: TRON, gl: .9 }); Q.add(D, () => tien([[.12,-.1],[.15,-.13],[.001,-.17]],6), d, { k: KIM }); for (let i = 0; i < 3; i++) ve(Q, D, [[(i - 1)*.04,-.16,0],[(i - 1)*.05,-.25,.01],[(i - 1)*.045,-.36,0]], [.012,.014,.004], 5, 4, c, VAI);
      for (const T of J.tay) ve(K, T.l, [cong(T.h, T.d, -.22), cong(T.h, T.d, -.04)], [.07,.13], 10, 3, doi(c, x), VAI); const P = K.bone(J.hips, [0,1.1,0]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const p = [sin(a)*.62,1.0 + i*.12, cos(a)*.62]; ve(K, P, [cong(p, [0,-.07,0]), p, cong(p, [.02,.12,-.02]), cong(p, [0,.24,-.05])], [.01,.07,.04,.002], 7, 8, doi(W, 0x9a7aff), TRON, .8); }
      return (t, a, v) => { D.rotation.x = sin(t * 1.9)*.14 - v*.6; D.rotation.z = sin(t * 1.3)*.12; P.rotation.y = -t*.7; };
    } });
  } },
  { n: 'Câu Hồn Tướng', look: LK(0x6a58c8,0xe8e0ff, 0xb8a8ff), dung(L, K) {
    const c = C(L.body), d = C(0x2a2058), x = C(L.acc), xg = C(0xeee6d4), e = 0xc89aff;
    return nguoi(L, K, { gio: .4, cao: 1.8, rong: .7, bay: 1, hy: .78, sy: 1.32, vai: .4, eo: .22, hong: .24, ng: .24, tr: .09, ao: (t, a, n) => mix(d, c, sm(.2,1, n[2])*.5), ka: KIM, da: xg, kd: TRON, vuot: 4, vc: xg, duoi: [[0,.82,0],[0,.6,0],[.02,.35,-.08],[-.03,.14,-.25]], rd: [.24,.27,.17,.005], md: 3, kv: VAI, mv: doi(d, c), gd: .1, tay: [[[.62,1.02,.08],[.6,.86,.36]],[[.64,1.04,.04],[.62,1.0,.34]]], them(J) {
      const H = hop(K, [0,1.52,.12],1.2), B = J.tay[1], h = B.h; H.add(J.head, () => headG({ w: .17, h: .19, d: .18, sn: .06, sw: .065, sh: .06, sy: -.09, ck: .05 }, 16,12), xg, { k: TRON }); for (const s of HAI) { H.add(J.head, BEAD, 0x120c20, { k: TRON, ao: 0, p: [s*.075,-.0,.145], s: [.055,.05,.04], r: [0,0, s*.3] }); H.add(J.head, BEAD, e, { k: TRON, gl: .95, ao: 0, p: [s*.078,.0,.178], s: .028 }); ve(H, J.head, [[s*.13,.1,0],[s*.34,.18,0],[s*.42,.4,.08],[s*.3,.56,.12]], [.055,.05,.034,.003], 7, 10, doi(d, xg, .1,.9), KIM); }
      for (let i = 0; i < 5; i++) H.add(J.head, BEAD, dark(xg, .6), { k: TRON, p: [(i - 2)*.026,-.125,.235 - abs(i - 2)*.008], s: [.008,.025,.008] }); H.add(J.head, BEAD, 0x120c20, { k: TRON, ao: 0, p: [0,-.055,.215], s: [.018,.026,.015] });
      giapVai(K, J, d, xg, .2, { nx: .05, sung: .34 }); for (let i = 0; i < 3; i++) for (const s of HAI) ve(K, J.chest, [[0,1.22 - i*.11,.25 - i*.02],[s*.15,1.24 - i*.11,.25 - i*.025],[s*.27,1.18 - i*.11,.12]], [.02,.026,.005], 5, 6, xg, TRON);
      const V = [0,1,2,3,4].map(i => { const u = i / 2 - 1, b = K.bone(J.chest, [u*.32,1.32,-.16]); K.add(b, () => ong([[u*.3,1.34,-.14],[u*.55,1.0,-.36],[u*.8,.55,-.5],[u * 1.02,.16 + (i % 2)*.14,-.62]],[[.13,.02],[.2,.02],[.24,.02],[.02,.01]], { n: 8, m: 12, up: [u*.5,0,-1], fur: .1 }), doi(d, mix(c, x, .2), .3,1), { k: VAI, gl: .06 }); return b; });
      const m = [h[0] + .02,2.08, h[2] + .12]; gay(K, B.l, [h[0],.3, h[2] - .1], m, .028,0x2a1c30); luoiDao(K, B.l, [[m[0], m[1] - .06, m[2] - .12],[m[0], m[1] + .12, m[2] + .2],[m[0], m[1] + .06, m[2] + .55],[m[0], m[1] - .2, m[2] + .84]],[.05,.1,.085,.003], C(0x8a7ae0), C(0xf4eeff), { gl: .35 }); K.add(B.l, BEAD, e, { k: KIM, gl: .7, p: m, s: .065 }); nhon(K, B.l, m, [0,.4,-1],.24,.045, xg); // lưỡi hái
      return (t, a) => V.forEach((b, i) => { b.rotation.x = sin(t * 2 - i*.7)*.06 + a*.35; b.rotation.z = sin(t * 1.5 + i)*.04; });
    } });
  } },
  { n: 'U Nguyệt Quân', look: LK(0x7a6ad8,0xe8e0ff, 0xb8a8ff), dung(L, K) {
    const c = C(L.body), d = C(0x3c2e92), x = C(L.acc), v = C(0xffe9a8);
    return nguoi(L, K, { cao: 1.95, rong: .6, bay: 1, hy: .84, sy: 1.26, vai: .21, eo: .13, hong: .17, ng: .14, tr: .055, ao: doi(d, c), da: 0xf0e8ff, duoi: [[0,.86,0],[0,.84,.16],[.02,.74,.36],[.03,.5,.42],[.02,.24,.36],[0,.1,.26],[0,.06,.2]], rd: [.17,.175,.15,.15,.18,.2,.01], ud: t => [0, t < .5 ? 1 : .4, t < .5 ? .1 : 1], md: 4, kv: VAI, mv: doi(d, mix(c, x, .6), .2,1), gd: .08, ld: .04, troi: 1, tay: [[[.36,1.06,.0],[.5,.9,.14]],[[.34,1.08,.08],[.32,1.22,.32]]], them(J) {
      const H = hop(K, [0,1.55,.03],1.2), M = K.bone(J.hips, [0,1.2,-.08]), b = J.tay[1].l, h = J.tay[1].h; dauNguoi(H, J.head, { da: 0xf6f0ff, mat: 0x8a5ae8, toc: 0xd8d0f8, dai: .72, gl: .12 }); for (let i = -2; i <= 2; i++) da8(K, J.head, [i*.07,1.77 - abs(i)*.02,.09 - abs(i)*.03],[i*.35,1,0],.22 - abs(i)*.04,.026, v, C(W), .4);
      K.add(M, () => ong(day(11, i => { const a = -2.62 + i / 10 * 4.6; return [cos(a - .65)*.86,1.36 + sin(a - .65)*.9,-.1]; }), [.004,.06,.12,.17,.2,.21,.2,.17,.12,.06,.004].map(r => [r*.55 + .002, r]), { n: 10, m: 40, up: t => { const a = -2.62 + t * 4.6 - .65; return [cos(a), sin(a), 0]; } }), (t, a) => mix(v, x, .5 + .5 * sin(a * TAU)), { k: KIM, gl: .45 });
      for (let i = 0; i < 6; i++) { const a = 1.9 + i*.28; K.add(M, OCT, W, { k: KIM, gl: .7, p: [cos(a)*.62 - .1,1.5 + sin(a)*.62,-.2], s: [.03,.05 + (i % 2)*.03,.03] }); }
      K.add(b, BALL, (t, a, n) => mix(c, W, sm(-.5,.8, n[1])), { k: KIM, gl: .6, p: cong(h, [0,.14,.02]), s: .09 }); for (const T of J.tay) ve(K, T.l, [cong(T.h, T.d, -.24), cong(T.h, T.d, -.02)], [.06,[.15,.09]], 10, 4, doi(c, x), VAI, .1);
      vg(K, J.hips, [.15, .026, 18], v, [0,.93,0], NAM, .1); ve(K, J.chest, [[-.12,1.32,.05],[0,1.1,.15],[.12,1.32,.05]], [.014,.02,.014], 5, 10, v, KIM);
      const Lx = [[-1,0],[1,0],[-1,1],[1,1]].map(([s, j]) => daiLua(K, J.chest, [[s*.14,1.28,-.12],[s*.5,1.5 - j*.5,-.4],[s*.85,1.3 - j*.6,-.5],[s * 1.15,1.5 - j*.85,-.6]],.075, c, x, 4,.3)); return t => { M.rotation.z = sin(t*.9)*.05; Lx.forEach((D, i) => luon(D.B, t + i * 1.3,.14,.16)); };
    } });
  } },
];

// ======================================================================
// CÓC: người cóc che lá sen, lực sĩ, tiên cưỡi hồ lô · chưởng quỹ, thú nuốt vàng, thần tài bốn tay
// ======================================================================
const TH = { c: 0x7fd8b4, bel: 0xf2fff2, dom: 0x3fa888, mat: 0xf0c040 }, KT = { c: 0xe0b04a, bel: 0xfff2cc, dom: 0xa8742a, mat: 0xe03a2a };
const ngocthiem = [
  { n: 'Hà Diệp Đồng', look: LK(0x8fe0c0, W), dung(L, K) {
    const c = C(TH.c), la = C(0x3a9a5a), h0 = C(0xff9ac0);
    return nguoi(L, K, { gio: .4, cao: 1.4, hy: .36, sy: .84, vai: .2, eo: .2, hong: .21, ng: .17, bung: .05, co: .13, tr: .05, cr: .07, dx: .13, ao: (t, a) => mix(c, TH.bel, sm(-.3,-.7, sin(a * TAU))), ka: VAY, da: c, kd: VAY, bk: VAY, kg: VAY, mong: 3, vc: TH.c, tay: [[[.32,.68,.05],[.22,.62,.24]],[[.35,.72,.03],[.34,.9,.2]]], them(J) {
      dauCoc(hop(K, [0,1.06,.03],1.12), J.head, TH); const b = J.tay[1].l, h = J.tay[1].h, U = K.bone(b, [h[0],1.0, h[2]]), o = [.12,1.92,.02];
      ve(K, U, [[h[0],.45, h[2] - .02],[h[0],1.0, h[2]],[h[0] + .03,1.5, h[2] - .04],[o[0], o[1] - .02, o[2]]], [.02,.024,.02,.018], 6, 12, la, VU); K.add(U, () => { const g = new THREE.CircleGeometry(1,28,.12, TAU - .24); const N = 5, pos = [], idx = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= 30; j++) { const a = .1 + j / 30 * (TAU - .2), r = i / N * (.74 + .035 * sin(a * 7)); pos.push(o[0] + sin(a) * r, o[1] - r * r*.42 + .035 * sin(a * 7) * i / N, o[2] - cos(a) * r); } for (let i = 0; i < N; i++) for (let j = 0; j < 30; j++) { const q = i * 31 + j; idx.push(q, q + 31, q + 1, q + 1, q + 31, q + 32); } g.dispose(); return luoi(pos, idx, pos.flatMap((_, i) => i % 3 ? [] : [(i / 3 % 31) / 30, (i / 93 | 0) / N])); }, (t, a) => mix(mix(la, 0xa8e878,.35), mix(la, 0xe8ffb0,.6), sm(.7,1, abs(sin(a * 30)))), { k: VU }); // ô lá sen
      K.add(J.hips, () => ong([[0,.5,0],[0,.38,0],[0,.22,0]],[[.23,.2],[.24,.215],[.3,.27]], { n: 14, m: 6, fur: .08 }), doi(la, 0x9ae07a), { k: VU }); const s = cong(J.tay[0].h, [0,.03,.06]); K.add(J.tay[0].l, BALL, 0xe8fff8, { k: KIM, gl: .45, p: s, s: .085 }); xepBang(K, J.head, 6,.03,1.34,.14,.1, h0, mix(h0, W, .6), { ng: .6, z: -.05 }); hat(K, J.head, [0,1.36,-.05],.035,0xffe070);
      return t => { U.rotation.z = sin(t * 1.6)*.04; U.rotation.x = sin(t * 1.2)*.04; };
    } });
  } },
  { n: 'Ngọc Lực Sĩ', look: LK(0x7ad8b0, W), dung(L, K) {
    const c = C(TH.c), ng = C(0x2f8f74), x = C(0xd8fff0), v = 0xf0d890;
    return nguoi(L, K, { cao: 1.62, rong: .8, hy: .52, sy: 1.12, vai: .44, eo: .36, hong: .38, ng: .32, bung: .12, co: .2, tr: .13, cr: .17, dx: .27, ao: (t, a) => mix(c, TH.bel, sm(-.2,-.7, sin(a * TAU))), ka: VAY, da: c, kd: VAY, kg: VAY, giay: c, mong: 3, vc: TH.c, quan: ng, kq: VAI, kieu: 'doi', tay: [[[.78,.98,.04],[.86,.92,.36]],[[.78,.98,.04],[.86,.92,.36]]], tb: .25, them(J) {
      const H = hop(K, [0,1.32,.1],1.25); dauCoc(H, J.head, { ...TH, rong: 1.05 }); K.add(J.head, () => ong([[-.36,1.44,.02],[0,1.46,.31],[.36,1.44,.02],[0,1.42,-.3],[-.36,1.44,.02]],[.03,.035,.03,.03,.03], { n: 6, m: 24, up: [0,1,0] }), 0xe04a5a, { k: VAI }); for (const s of HAI) ve(K, J.head, [[0,1.43,-.3],[s*.1,1.42,-.42],[s*.16,1.25,-.56]], [.03,.05,.01], 6, 5, 0xe04a5a, VAI);
      K.add(J.chest, BALL, TH.bel, { k: DA, p: [0,.76,.18], s: [.42,.38,.38] }); K.add(J.hips, () => ong(day(13, i => { const a = i / 12 * TAU; return [sin(a)*.46,.52 - cos(a)*.05, cos(a)*.46 + .05]; }), Array(13).fill(.07), { n: 8, m: 40, up: [0,1,0], fur: .25 }), (t) => mix(v, 0xb89040,.5 + .5 * sin(t * 150)), { k: LONG }); K.add(J.hips, () => tam([[-.2,0],[.2,0],[.15,-.4],[-.15,-.4]],.02), ng, { k: VAI, p: [0,.48,.5], r: [.1,0,0] }); K.add(J.hips, OCT, x, { k: KIM, gl: .45, p: [0,.5,.57], s: [.1,.11,.05] });
      giapVai(K, J, ng, x, .24, { nx: .04, ny: .02 }); for (const T of J.tay) { ve(K, T.l, [cong(T.h, T.d, -.24), cong(T.h, T.d, -.06)], [.15,.135], 10, 3, ng, KIM); const h = T.h, m = [h[0], h[1] + .62, h[2] + .14]; gay(K, T.l, [h[0], h[1] - .25, h[2] - .05],[h[0], h[1] + .5, h[2] + .12],.034, v); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.add(T.l, BEAD, i % 2 ? ng : mix(ng, x, .5), { k: KIM, gl: .12, p: [m[0] + sin(a)*.12, m[1], m[2] + cos(a)*.12], s: [.12,.24,.12] }); } nhon(K, T.l, [m[0], m[1] + .2, m[2]],[0,1,.1],.16,.06, v); vg(K, T.l, [.12, .03, 14], v, [m[0], m[1] - .22, m[2]], NAM); }
      for (let i = 0; i < 7; i++) da8(K, J.chest, [(i % 2 ? 1 : -1)*.13 * (i > 0), 1.12 - i*.06,-.28 - (i % 3)*.02],[(i % 2 ? .5 : -.5) * (i > 0), .5,-1],.3 - i*.015,.07, ng, x, .3);
    } });
  } },
  { n: 'Hồ Lô Thiềm Tiên', look: LK(0x8fe0c0, W), dung(L, K) {
    const c = C(TH.c), ao = C(0xf4fbf4), la = C(0x3fa07a), v = 0xf0d890;
    return nguoi(L, K, { gio: .4, cao: 1.95, rong: .75, bay: 1, hy: .98, sy: 1.4, vai: .24, eo: .22, hong: .25, ng: .18, bung: .04, co: .13, tr: .065, ao: doi(la, ao, .1,.5), da: c, kd: VAY, duoi: 'ngoi', quan: la, tay: [[[.38,1.16,.06],[.3,1.1,.32]],[[.4,1.18,.05],[.46,1.24,.28]]], them(J) {
      dauCoc(hop(K, [0,1.62,.05],1.12), J.head, TH); const E = K.bone(J.head, [0,1.52,.3]); for (let i = -2; i <= 2; i++) ve(K, E, [[i*.05,1.54,.32],[i*.075,1.38,.4],[i*.07,1.18,.38],[i*.05,.98 + abs(i)*.06,.4]], [[.03,.02],[.05,.028],[.045,.024],.003], 6, 10, doi(0xe4ece8, W), TOC); for (const s of HAI) ve(K, J.head, [[s*.13,1.88,.23],[s*.3,1.9,.2],[s*.4,1.72,.18],[s*.42,1.5,.2]], [.018,.026,.018,.002], 6, 9, W, TOC); // râu, lông mày dài
      ve(K, J.head, [[0,1.84,-.06],[0,1.95,-.08],[0,2.04,-.08]], [.09,.075,.05], 10, 5, la, VAI); K.add(J.head, OCT, 0xe8fff8, { k: KIM, gl: .4, p: [0,1.96,.02], s: [.035,.05,.025] });
      const G = K.bone(J.hips, [0,.62,0]), hl = (t, a, n, p) => mix(mix(0x58c49a, 0xd8f8a8, sm(-.3,.8, p[2])), 0x2a7a60, sm(-.2,-.9, n[1])*.6); K.add(G, () => tien([[.001,-.62],[.22,-.58],[.4,-.36],[.42,-.14],[.27,.1],[.22,.18],[.3,.36],[.28,.54],[.14,.68],[.055,.76],[.05,.9],[.075,.92],[.001,.95]].reverse(), 22), hl, { k: KIM, gl: .06, r: NAM, p: [0,.55,-.06] }); K.add(G, () => vanh(.24,.04,20), 0xe0485a, { k: VAI, p: [0,.55,.1] }); for (const s of HAI) ve(K, G, [[s*.16,.74,.12],[s*.34,.62,.2],[s*.4,.36,.16],[s*.46,.12,.06]], [[.03,.01],[.045,.01],[.045,.01],[.03,.01]], 6, 8, 0xe0485a, VAI); K.add(G, () => feather([0,.62,.8],[.4,.8,.3],.3,.2,[0,.3,1]), doi(la, 0xb8f090), { k: VU });
      may(K, G, [[.36,.2,.3,.2],[-.38,.18,.24,.22],[.34,.16,-.32,.24],[-.32,.18,-.36,.22],[0,.12,-.05,.28],[.08,.2,-.66,.17]], C(0xd8f4ec));
      const b = J.tay[1].l, h = J.tay[1].h; gay(K, b, cong(h, [0,-.3,-.05]), cong(h, [0,.42,.1]), .022,0x9a6a3a, LONG); const PT = K.bone(b, cong(h, [0,.42,.1])); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, o = PT.at; ve(K, PT, [o, cong(o, [cos(a)*.1,.12, sin(a)*.1 - .04]), cong(o, [cos(a)*.17,-.05, sin(a)*.16 - .14]), cong(o, [cos(a)*.17,-.34, sin(a)*.15 - .2])], [.022,.034,.03,.002], 5, 9, doi(W, 0xd8ece4), TOC); } // phất trần
      for (const T of J.tay) ve(K, T.l, [cong(T.h, T.d, -.22), cong(T.h, T.d, -.04)], [.07,[.13,.1]], 10, 3, doi(ao, v, .8,.95), VAI); return (t, a, v) => { E.rotation.x = sin(t * 1.7)*.05 + a*.2; PT.rotation.x = sin(t * 1.9)*.15 - v*.6; };
    } });
  } },
];
const kimthiem = [
  { n: 'Chưởng Quỹ Thiềm', look: LK(0xe0b84a, 0xc0392b), dung(L, K) {
    const r = C(0xb8322a), v = C(0xffd860), n = C(0x3a2230);
    return nguoi(L, K, { cao: 1.62, rong: .6, hy: .4, sy: .96, vai: .29, eo: .29, hong: .31, ng: .24, bung: .05, co: .16, tr: .075, cr: .08, dx: .14, ao: (t, a) => mix(r, v, sm(.93,.99, sin(a * TAU) * -1)), da: KT.c, kd: VAY, quan: n, giay: n, kg: VAI, tay: [[[.48,.76,.08],[.42,.72,.34]],[[.46,.74,.04],[.4,.62,.26]]], tb: .4, them(J) {
      const H = hop(K, [0,1.2,.05],1.18), h = J.tay[0].h; dauCoc(H, J.head, KT); K.add(J.hips, () => ong([[0,.52,0],[0,.4,0],[0,.14,0]],[[.33,.29],[.34,.31],[.4,.37]], { n: 18, m: 6, fur: .03 }), doi(r, v, .86,.9), { k: VAI }); K.add(J.hips, () => vanh(.33,.04,22), n, { k: KIM, s: [1,.9,1], p: [0,.53,.01], r: NAM });
      ve(K, J.head, [[0,1.42,-.04],[0,1.54,-.05],[0,1.62,-.07]], [[.2,.17],[.19,.16],[.14,.12]], 14, 5, n, VAI); K.add(J.head, BALL, n, { k: VAI, p: [0,1.66,-.12], s: [.16,.13,.1] }); hat(K, J.head, [0,1.52,.13],[.04,.045,.025],0x5fe0b0, { gl: .3 }); for (const s of HAI) K.add(J.head, () => feather([s*.17,1.55,-.1],[s, .12,-.05],.44,.13,[0,.2,1]), n, { k: VAI }); // mũ cánh chuồn
      dongTien(K, J.tay[0].l, [h[0] * 1.02, h[1] + .02, h[2] + .13],.4, v, [0,-.2,0]); const b = J.tay[1].l, q = J.tay[1].h; for (let i = 0; i < 4; i++) dongTien(K, b, [q[0] + .02, q[1] - .08 - i*.1, q[2] + .05],.075, v, [0, i % 2 ? .9 : -.5,0]); // xâu tiền
      const G = K.bone(J.chest, [.05,.9,-.24]); K.add(G, () => tien([[.001,.5],[.24,.53],[.33,.7],[.27,.94],[.1,1.06],[.17,1.16],[.001,1.13]].map(q => [q[0], q[1] - .1]), 16), (t, a, n) => mix(0xd8a058,0x9a6a34, sm(.3,-.7, n[1])), { k: VAI, p: [.04,0,-.46] }); K.add(G, () => vanh(.11,.03,12), r, { k: VAI, p: [.04,.95,-.46], r: NAM }); dongTien(K, G, [.04,.68,-.8],.14, v); for (const s of HAI) ve(K, J.head, [[s*.1,1.19,.36],[s*.24,1.2,.38],[s*.36,1.08,.34]], [.014,.018,.002], 5, 7, n, TOC); return (t, a) => { G.rotation.z = sin(t * 2)*.03; G.rotation.x = sin(t * 9)*.04 * a; };
    } });
  } },
  { n: 'Thôn Kim Thú', look: LK(0xe0a83a, 0xc0392b), dung(L, K) {
    const c = C(KT.c), v = C(0xffdc6a), r = C(0xb8322a), da = vay(c, KT.bel, { soc: KT.dom, so: 42 });
    return thu(L, K, { dc: doi(c, mix(c, KT.dom, .5)), cao: 1.45, rong: .85, y: .85, da, than: [[0,.55,-.62],[0,.66,-.48],[0,.82,-.1],[0,.98,.26],[0,.98,.5]], rt: [.05,[.3,.27],[.44,.4],[.48,.42],[.3,.26]], co: [[0,.98,.3],[0,1.0,.42],[0,1.02,.52]], rc: [.3,.32,.26], duoi: [[0,.6,-.5],[0,.55,-.72],[0,.6,-.9],[0,.72,-1.02]], rd: [.16,.12,.08,.005], md: 3, buoc: .45, ngang: .25,
      chan: [[[[.5,.98,.34],[.68,.55,.3],[.62,.12,.5]],[.19,.17,.15], { ban: 1.2, vc: v }],[[[.32,.62,-.36],[.5,.42,-.22],[.46,.1,-.44]],[.2,.15,.1], { ban: 1.2, vc: v }]], them(J) {
        const h = J.co[0].h, j = K.bone(h, [0,.98,.6]), H = hop(K, [0,1.12,.7],1.55); H.add(h, () => headG({ w: .3, h: .17, d: .24, sn: .06, sw: .14, sh: .05, sy: 0, ck: .1 }, 20,14), (t, a, n) => mix(c, KT.dom, sm(.4,1, n[1])*.6), { k: VAY }); ve(H, j, [[0,-.1,-.08],[0,-.24,.1],[0,-.25,.32]], [[.24,.09],[.25,.07],[.14,.05]], 14, 8, (t, a, n) => mix(c, KT.bel, sm(0,-.5, n[1])), VAY); H.add(h, BALL, 0x7a1a24, { k: TRON, ao: 0, p: [0,-.1,.06], s: [.22,.12,.18] }); ve(H, j, [[0,-.15,.0],[0,-.17,.2],[0,-.13,.38],[0,-.2,.46]], [[.08,.03],[.1,.03],[.08,.025],.01], 8, 10, 0xe85a6a, TRON);
        for (const s of HAI) { H.add(h, BALL, c, { k: VAY, p: [s*.17,.13,.08], s: [.09,.085,.09] }); eye(H, h, [s*.185,.145,.14],.058, s*.4, KT.mat, { gl: .5, slit: 1 }); H.add(h, () => loft([[s*.06,.12,.2],[s*.18,.21,.17],[s*.29,.21,.04]],[.018,.03,.006], { n: 6, m: 6, face: [0,1,0] }), r, { k: VAY }); nhon(H, h, [s*.2,.17,-.02],[s*.7,.7,-.3],.34,.055, v, { cong: [0,.14,.1], m: 7 }); for (let i = 0; i < 4; i++) { nhon(H, h, [s * (.045 + i*.058), -.03,.28 - i * i*.012],[0,-1,.1], i === 1 ? .13 : .07,.022,0xfff6e0, { k: TRON }); nhon(H, j, [s * (.03 + i*.05), -.2,.32 - i * i*.016],[0,1,.1], i === 2 ? .14 : .07,.02,0xfff6e0, { k: TRON }); } }
        const F = [[0,1.4,.12,0],[.26,1.3,.06,.5],[-.26,1.3,.06,-.5],[.13,1.14,-.24,.3],[-.13,1.14,-.24,-.3]]; F.forEach(([x, y, z, u], i) => { const k = 1 - i*.06, d = chuan([u, 1,-.55]), q = huong([0,1,0], d), o = cong([x, y, z], d, .12); K.add(J.root, () => tam([[-.03,-.1],[.03,-.1],[.035,.05],[.14,.06],[.13,.12],[.07,.13],[.085,.46],[0,.66],[-.085,.46],[-.07,.13],[-.13,.12],[-.14,.06],[-.035,.05]].map(q => [q[0] * k, q[1] * k]), .02), v, { k: KIM, gl: .12, p: o, r: q }); dongTien(K, J.root, cong([x, y, z], d, -.02), .13 * k, mix(v, r, .25), huong([0,0,1], d)); }); // lưng cắm kiếm tiền
        for (const l of J.legs) if (l.f) ve(K, l.l, [[l.x * 1.04,.42,.34],[l.x, .24,.44]], [.175,.185], 10, 3, v, KIM);
        return (t, a, v0, q) => { j.rotation.x = .05 + sin(t * 2)*.04 + (v0 < 0 ? -v0*.35 : -v0*.25) + q*.4; };
      } });
  } },
  { n: 'Tài Bảo Thần', look: LK(0xe8bc4a, 0xc0392b), dung(L, K) {
    const r = C(0xc0342a), v = C(0xffd860), x = C(0xfff2c0);
    return nguoi(L, K, { cao: 1.95, rong: .8, bay: 1, hy: .84, sy: 1.34, vai: .29, eo: .26, hong: .29, ng: .22, bung: .06, co: .15, tr: .07, ao: (t, a) => mix(KT.c, KT.bel, sm(-.3,-.7, sin(a * TAU))), ka: VAY, da: KT.c, kd: VAY, quan: r, kt: VAY, mt: C(KT.c), duoi: 'ngoi', kieu: 'doi', tay: [[[.46,1.1,.06],[.38,.98,.32]],[[.46,1.1,.06],[.38,.98,.32]]], them(J) {
      dauCoc(hop(K, [0,1.58,.05],1.18), J.head, KT); const M = K.bone(J.hips, [0,1.34,-.3]), S = K.bone(J.hips, [0,.5,0]);
      const T2 = HAI.map(s => tay(K, J.chest, [[s*.24,1.3,-.08],[s*.6,1.36,-.08],[s*.68,1.66,.04]],[.08,.065,.052], KT.c, { k: VAY, ban: KT.c })); dongTien(K, T2[0].l, cong(T2[0].h, [0,.22,0]), .17, v); K.add(T2[1].l, OCT, 0x5fe0b0, { k: KIM, gl: .5, p: cong(T2[1].h, [0,.2,0]), s: [.1,.16,.1] });
      const h = J.tay[0].h, y = J.tay[1].h; const NB = (b, p, s) => { const Q = hop(K, p, s); Q.add(b, () => ong([[-.62,.34,0],[-.42,.06,0],[0,-.1,0],[.42,.06,0],[.62,.34,0]],[[.05,.03],[.24,.16],[.36,.22],[.24,.16],[.05,.03]], { n: 10, m: 10, up: [0,1,0] }), (t, a, n) => mix(dark(v, .75), v, sm(-.8,.3, n[1])), { k: KIM, gl: .08 }); Q.add(b, CAU, x, { k: KIM, gl: .1, p: [0,.1,0], s: [.26,.16,.24] }); }; NB(S, [0,.5,.06],1.3); NB(J.tay[1].l, cong(y, [0,.1,.03]), .24); K.add(J.tay[0].l, BALL, 0xff6a5a, { k: KIM, gl: .5, p: cong(h, [0,.12,.03]), s: .09 });
      vg(K, M, [.62, .028, 28, 4], v, [0,1.4,-.32], 0, .25); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dongTien(K, M, [sin(a)*.62,1.4 + cos(a)*.62,-.32],.15, i % 2 ? v : x); }
      ve(K, J.head, [[0,1.78,-.02],[0,1.92,-.03],[0,2.02,-.03]], [.15,.17,.08], 12, 5, r, VAI); vg(K, J.head, [.155, .026, 18], v, [0,1.8,-.02], NAM); for (let i = -2; i <= 2; i++) K.add(J.head, () => feather([i*.07,1.8,.13 - abs(i)*.04],[i*.25,1,.1],.3 - abs(i)*.05,.1,[0,0,1]), doi(v, x), { k: KIM, gl: .15 });
      K.add(J.chest, () => ong([[-.2,1.36,.08],[-.12,1.12,.26],[0,1.02,.31],[.12,1.12,.26],[.2,1.36,.08]],[.03,.035,.04,.035,.03], { n: 5, m: 12, fur: .3 }), v, { k: KIM }); dongTien(K, J.chest, [0,.96,.33],.1, v); K.add(J.hips, () => vanh(.29,.05,22), r, { k: VAI, p: [0,.86,.01], r: NAM }); for (const T of [...J.tay, ...T2]) vg(K, T.l, [.065, .02, 12], v, cong(T.h, T.d, -.04), huong([0,0,1], T.d));
      const Lx = HAI.map(s => daiLua(K, J.chest, [[s*.2,1.36,-.14],[s*.55,1.12,-.34],[s*.78,.75,-.2],[s*.98,.55,-.34]],.07, r, v, 3,.1)); return (t, a, v0, q) => { M.rotation.z = -t*.35; T2.forEach((T, i) => { T.u.rotation.z = sin(t * 1.4 + i * 2)*.06; T.u.rotation.x = -max(0, v0)*.7 - q*.3; }); Lx.forEach((D, i) => luon(D.B, t + i, .12,.1)); };
    } });
  } },
];

// ======================================================================
// NHỆN: thích khách tám tay, nữ vương nửa nhện, tiên dệt lưới · bọ cạp đá, cự thú cõng núi, thần đá sáu tay
// ======================================================================
const chanNhen = (K, b, o, a, far, cao, r, c, x, { gl = 0, m2 = 1 } = {}) => { const s = Math.sign(o[0]) || 1, dx = cos(a) * s, dz = sin(a), P = (q, y) => [o[0] + dx * q, y, o[2] + dz * q], u = K.bone(b, o), g = P(far*.42, o[1] + cao), l = K.bone(u, g); K.add(u, () => ong([o, g, P(far*.78, o[1] * .45), P(far, .02)],[r, r*.95, r*.7,.006], { n: 7, m: 15, up: [-dz, 0, dx] }), t => mix(c, x, sm(.6,.9, sin(t * 22 + 1))*.8), { k: LONG, gl, w: (p, t) => [u, l, sm(.27,.4, t)] }); if (m2) nhon(K, u, cong(g, [0,1,0],-.01), [dx*.4,1, dz*.4], r * 2.6, r*.6, x); return { u, l, s, a }; };
const buocNhen = (Cs, t, a, v) => Cs.forEach((l, i) => { const f = t * (6 + a * 6) + (i >> 1) * 1.6 + (l.s > 0 ? Math.PI : 0); l.u.rotation.z = max(0, sin(f)) * (.3 * a + .02) * l.s + (i < 2 ? max(0, v)*.35 * l.s : 0); l.u.rotation.y = cos(f)*.24 * a; });
const matNhen = (H, b, c, n = 3, z = .165) => { for (const s of HAI) for (let i = 0; i < n; i++) H.add(b, BEAD, c, { k: TRON, gl: .85, ao: 0, p: [s * (.05 + i*.045), .02 + i*.045, z - i*.03], s: [.03 - i*.004,.034 - i*.004,.02] }); };
const luctrichu = [
  { n: 'Thúy Ti Ảnh', look: LK(0x3f7a3a, 0xc9ff8a), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1c3a20);
    return nguoi(L, K, { cao: 1.8, rong: .6, hy: .86, sy: 1.36, vai: .21, eo: .12, hong: .15, ng: .14, tr: .05, cr: .075, dx: .12, ao: (t, a) => mix(mix(d, c, sm(-.2,-.8, sin(a * TAU))), x, sm(.8,.95, sin(t * 50)) * sm(-.3,-.8, sin(a * TAU))*.8), da: c, quan: doi(d, c), giay: x, kd: KIM, kieu: 'doi', tay: [[[.4,1.14,.02],[.42,1.0,.28]],[[.4,1.14,.02],[.42,1.0,.28]]], them(J) {
      const H = hop(K, [0,1.58,.03],1.05), Ch = [], AB = K.bone(J.hips, [0,.95,-.12]); H.add(J.head, BALL, d, { k: VAI, s: [.19,.21,.19] }); ve(H, J.head, [[0,.14,.13],[0,0,.19],[0,-.16,.13]], [[.1,.03],[.15,.03],[.04,.03]], 8, 8, c, KIM); for (const s of HAI) { eye(H, J.head, [s*.075,.02,.19],.058, s*.35, x, { gl: .6 }); H.add(J.head, BEAD, x, { k: TRON, gl: .85, ao: 0, p: [s*.055,.115,.175], s: .022 }); H.add(J.head, BEAD, x, { k: TRON, gl: .85, ao: 0, p: [s*.13,.11,.14], s: .018 }); } H.add(J.head, () => ong([[-.16,-.09,.08],[0,-.09,.2],[.16,-.09,.08]],[[.03,.06],[.03,.07],[.03,.06]], { n: 6, m: 8, up: [0,1,0] }), x, { k: VAI }); for (const s of HAI) nhon(H, J.head, [s*.1,.17,.02],[s*.35,1,-.3],.34,.03, x, { cong: [s*.06,0,-.1], m: 6 });
      ve(K, AB, [[0,.95,-.08],[0,.96,-.2],[0,1.02,-.45],[0,.94,-.68],[0,.84,-.8]], [.05,.13,[.24,.22],[.16,.15],.006], 14, 14, (t, a) => mix(c, x, sm(.75,.95, sin(t * 28)) * sm(.1,.6, sin(a * TAU))), LONG);
      for (const s of HAI) for (let i = 0; i < 2; i++) { const o = [s*.12,1.24 - i*.12,-.12], g = [s * (.5 + i*.1), 1.78 - i*.42,-.4], u = K.bone(J.chest, o), l = K.bone(u, g); K.add(u, () => ong([o, g, [s * (.85 + i*.16), 1.42 - i*.45,-.22],[s * (.95 + i*.2), .95 - i*.6,.0]],[.045,.045,.035,.004], { n: 7, m: 16 }), t => mix(c, x, sm(.6,.9, sin(t * 20 + 1))), { k: LONG, w: (p, t) => [u, l, sm(.25,.42, t)] }); nhon(K, u, g, [s*.3,1,-.2],.13,.03, x); Ch.push({ u, l, s, i }); }
      for (const T of J.tay) { const h = T.h; gay(K, T.l, cong(h, [0,.02,-.14]), cong(h, [0,0,.1]), .022,0x2a2018); luoiDao(K, T.l, [cong(h, [0,0,.08]), cong(h, [0,.0,.42]), cong(h, [0,.22,.8])],[.06,.085,.003], c, x, { gl: .25 }); vg(K, T.l, [.055, .016, 10], x, cong(h, T.d, -.08), huong([0,0,1], T.d)); }
      K.add(J.hips, () => ong([[0,.98,0],[0,.85,0],[0,.6,0]],[[.14,.12],[.18,.15],[.25,.2]], { n: 14, m: 6, fur: .14 }), doi(c, d), { k: VAI }); vg(K, J.hips, [.14, .025, 14], x, [0,.96,0], NAM); const Lx = daiLua(K, J.chest, [[.08,1.42,-.12],[.25,1.46,-.4],[.2,1.3,-.7],[.36,1.36,-.95]],.06, x, c, 3,.1);
      return (t, a, v, q) => { Ch.forEach((l, i) => { l.u.rotation.z = sin(t * 1.9 + i)*.07 + q*.25 * l.s; l.u.rotation.x = -v*.35; l.l.rotation.z = sin(t * 1.9 + i - .7)*.08; }); AB.rotation.x = sin(t * 2)*.06 - a*.1; luon(Lx.B, t, .2,.2,3); };
    } });
  } },
  { n: 'Liêm Độc Hậu', look: LK(0x3f7a3a, 0xc9ff8a), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x24482a), vo = (t, a) => mix(c, d, sm(0,.9, sin(a * TAU)));
    return nguoi(L, K, { cao: 1.7, rong: .9, hy: .78, sy: 1.26, vai: .27, eo: .17, hong: .21, ng: .19, tr: .075, ao: vo, ka: KIM, da: null, duoi: [[0,.8,.0],[0,.66,-.08],[0,.66,-.3]], rd: [.2,.26,.2], md: 1, mv: vo, kv: KIM, ld: 0, troi: 0, kieu: 'doi', tb: .15, tay: [[[.58,1.34,.1],[.62,1.52,.42]],[[.58,1.34,.1],[.62,1.52,.42]]], them(J) {
      const H = hop(K, [0,1.46,.08],1.15), AB = K.bone(J.hips, [0,.68,-.28]), Ch = []; H.add(J.head, () => headG({ w: .18, h: .16, d: .18, sn: .05, sw: .06, sh: .05, sy: -.06, ck: 0 }, 16,12), vo, { k: KIM }); matNhen(H, J.head, 0xf4ff8a, 4); for (const s of HAI) { nhon(H, J.head, [s*.05,-.08,.17],[s*.35,-.7,.6],.17,.03, x, { cong: [-s*.08,-.03,0], m: 6 }); for (let i = 0; i < 3; i++) nhon(H, J.head, [s * (.05 + i*.06), .13 - i*.03,-.03],[s * (.2 + i*.4), 1 - i*.25,-.35],.36 - i*.06,.035, i % 2 ? c : x, { cong: [0,.06,.06], m: 6 }); }
      ve(K, AB, [[0,.68,-.25],[0,.74,-.4],[0,.9,-.75],[0,.82,-1.1],[0,.6,-1.32]], [.1,.24,[.44,.38],[.32,.28],.008], 18, 18, (t, a) => { const h = sin(a * TAU); return mix(mix(c, d, .5 + .5 * sin(t * 30)), x, sm(.2,.05, abs(abs(cos(a * TAU)) - .3 - .15 * sin(t * 12))) * sm(.1,.6, h)); }, LONG); for (let i = 0; i < 5; i++) nhon(K, AB, [0,1.06 + .17 * sin(i*.8 + .3) - i*.03,-.42 - i*.17],[0,1,-.6],.26,.06, x, { det: .5 });
      for (let i = 0; i < 3; i++) for (const s of HAI) Ch.push(chanNhen(K, J.hips, [s*.18,.66,.02 - i*.12],.75 - i*.72,1.0,.42 - i*.03,.075, c, x));
      giapVai(K, J, d, x, .15, { sung: .22 }); for (const [i, s] of [[0,-1],[1,1]]) { const T = J.tay[i], h = T.h; luoiDao(K, T.l, [cong(h, [0,-.08,-.12]), cong(h, [s*.02,.14,.1]), cong(h, [s*.04,.02,.5]), cong(h, [s*.02,-.42,.72]), cong(h, [0,-.86,.68])],[.07,.13,.13,.09,.003], d, x, { gl: .25, day: .25 }); }
      for (let i = 0; i < 3; i++) ve(K, J.chest, [[-.15 + i*.015,1.14 - i*.12,.13],[0,1.09 - i*.12,.2 - i*.015],[.15 - i*.015,1.14 - i*.12,.13]], [.006,.024,.006], 5, 8, x, KIM, .2);
      return (t, a, v) => { buocNhen(Ch, t, a, 0); AB.rotation.x = sin(t * 2)*.04 + max(0, v)*.12; };
    } });
  } },
  { n: 'Thiên Ti Tiên', look: LK(0x4a8a44,0xc9ff8a), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x2a5a34), W0 = C(0xf4fff0), v = C(0xf0dc90);
    return nguoi(L, K, { cao: 1.95, rong: .6, bay: 1, hy: 1.02, sy: 1.44, vai: .21, eo: .13, hong: .17, ng: .14, tr: .055, ao: doi(d, c), da: 0xeef6e0, duoi: [[0,1.05,0],[0,.85,.02],[0,.55,.02],[.02,.3,-.12],[-.02,.18,-.4]], rd: [.16,.22,.2,.13,.005], md: 4, kv: VAI, ld: .07, mv: (t, a) => mix(mix(d, W0, sm(.15,.9, t)), x, sm(.75,1, sin(t * 40 + cos(a * TAU) * 3))*.5), tay: [[[.38,1.24,.04],[.52,1.36,.24]],[[.38,1.24,.04],[.52,1.36,.24]]], kieu: 'doi', them(J) {
      const H = hop(K, [0,1.73,.03],1.15), M = K.bone(J.hips, [0,1.35,-.3]), R = .98, z = -.3; dauNguoi(H, J.head, { da: 0xf6fbea, mat: 0x4aa83a, toc: 0x2f6a3c, dai: .5 }); for (let i = 0; i < 3; i++) hat(H, J.head, [(i - 1)*.045,.1 + (i === 1)*.02,.165],.017, x, { k: TRON, gl: .8 }); for (const s of HAI) { H.add(J.head, BALL, 0x2f6a3c, { k: TOC, p: [s*.13,.23,-.05], s: [.085,.09,.08] }); for (let i = 0; i < 2; i++) ve(H, J.head, [[s*.13,.26,-.05],[s * (.28 + i*.05), .4 - i*.12,-.05],[s * (.36 + i*.06), .22 - i*.14,.0]], [.018,.016,.002], 5, 7, v, KIM, .1); }
      // lưới tơ tròn sau lưng
      const tv = (i, r) => { const a = (i + .5) / 10 * TAU, q = 1 + .12 * (i % 2); return [sin(a) * r * q, 1.35 + cos(a) * r * q, z]; }; for (let i = 0; i < 10; i++) { ve(K, M, [tv(i, .05), tv(i, R*.5), tv(i, R)], [.012,.012,.012], 4, 2, doi(W0, x), KIM, .45); K.add(M, OCT, x, { k: KIM, gl: .6, p: tv(i, R), s: [.035,.05,.035] }); for (let j = 1; j < 5; j++) { const r = R * (.12 + j*.2), A = tv(i, r), B = tv(i + 1, r); ve(K, M, [A, [(A[0] + B[0])*.46,1.35 + (A[1] + B[1] - 2.7)*.46, z], B], [.01,.01,.01], 3, 4, mix(W0, x, j / 6), KIM, .45); } }
      for (const s of HAI) for (let i = 0; i < 3; i++) ve(K, M, [[s*.1,1.3 - i*.05,-.16],[s * (.55 + i*.08), 1.78 - i*.42,-.34],[s * (.95 - i*.05), 1.62 - i*.62,-.2],[s * (1.08 - i*.12), 1.3 - i*.62,-.06]], [.03,.034,.022,.003], 6, 12, t => mix(v, c, sm(.6,.9, sin(t * 20))), KIM, .08);
      for (const T of J.tay) ve(K, T.l, [cong(T.h, T.d, -.26), cong(cong(T.h, T.d, -.08), [0,-.05,0]), cong(cong(T.h, T.d, -.02), [0,-.1,0])], [.06,[.1,.14],[.12,.2]], 10, 4, doi(c, W0), VAI); const h = J.tay[1].h, h2 = J.tay[0].h; K.add(J.tay[1].l, () => tien([[.001,-.16],[.05,-.06],[.055,.06],[.001,.2]],8), (t, a, n) => mix(W0, x, .5 + .5 * sin(t * 30)), { k: KIM, gl: .35, p: cong(h, [0,.12,.02]) }); for (let i = 0; i < 3; i++) hat(K, J.tay[0].l, cong(h2,[(i - 1)*.08,.13 + (i === 1)*.05,.03]), .035, x, { k: TRON, gl: .8 });
      vg(K, J.hips, [.14, .026, 16], v, [0,1.1,0], NAM); vg(K, J.chest, [.11, .02, 16], v, [0,1.45,.02], [Math.PI / 2 - .25,0,0]); return (t, a, v0, q) => { M.rotation.z = sin(t*.7)*.06; M.scale.setScalar(1 + q*.15 + sin(t * 1.8)*.015); };
    } });
  } },
];
const nhamtri = [
  { n: 'Nham Giáp Hạt', look: LK(0x5a4a3e, 0xff8a3a), dung(L, K) {
    const c = C(0x6e5a48), x = C(L.acc), d = C(0x3a2e28), y = .42, core = K.bone(null, [0, y, 0]), dot = (b, p, s, r = [0,0,0]) => { K.add(b, BALL, (t, a, n) => mix(c, d, sm(.5,-.4, n[1])), { k: KIM, p, s, r }); K.add(b, () => vanh(1,.07,14,4), mix(x, c, .35), { k: KIM, gl: .12, p, s: [s[0], s[1], s[2]], r: [r[0], r[1], r[2]] }); }, Ch = [];
    for (let i = 0; i < 4; i++) dot(core, [0, y + .03 * sin(i), .26 - i*.22],[.3 - abs(i - 1)*.03,.2 - i*.015,.17]); K.add(core, BALL, c, { k: KIM, p: [0, y - .02,.36], s: [.25,.15,.18] }); for (const s of HAI) { eye(K, core, [s*.09, y + .08,.48],.06, s*.3,0xffb03a, { gl: .5 }); hat(K, core, [s*.18, y + .08,.43],.028, x, { k: TRON, gl: .8 }); nhon(K, core, [s*.05, y - .08,.5],[s*.2,-.4,1],.12,.035, x, { cong: [-s*.06,0,0] }); }
    for (let i = 0; i < 3; i++) for (const s of HAI) Ch.push(chanNhen(K, core, [s*.22, y, .1 - i*.2],.25 - i*.55,.72,.26,.055, c, x, { m2: 0 }));
    const Tay = HAI.map(s => { const e = [s*.62, y + .16,.42], h = [s*.58, y + .12,.82], T = tay(K, core, [[s*.22, y + .02,.34], e, h],[.085,.08,.07], c, { k: KIM, ban: null }), H = hop(K, h, 1,[0, -s*.15,0]), k = K.bone(T.l, cong(h, [-s*.08,0,.12])); H.add(T.l, BALL, (t, a, n) => mix(c, d, sm(.4,-.5, n[1])), { k: KIM, p: [s*.03,.02,.16], s: [.17,.14,.23] }); ve(H, T.l, [[s*.08,.02,.25],[s*.17,.02,.45],[s*.05,.02,.66]], [[.09,.08],[.065,.06],.003], 7, 8, doi(c, x, .4,1), KIM); ve(H, k, [[-s*.07,.02,.25],[-s*.14,.02,.42],[-s*.02,.02,.62]], [[.065,.06],[.05,.045],.003], 7, 8, doi(c, x, .4,1), KIM); for (let i = 0; i < 3; i++) H.add(T.l, OCT, x, { k: KIM, gl: .3, p: [s*.04,.15 - i*.01,.06 + i*.1], s: [.035,.06,.035] }); return { ...T, k, s }; });
    const P = [[0, y + .04,-.5],[0, y + .2,-.82],[0, y + .62,-1.0],[0, y + 1.05,-.88],[0, y + 1.3,-.52],[0, y + 1.28,-.2]], D = dai(K, core, P, [.1,.09,.08,.08,.075,.07],5, d, { k: KIM, n: 8 }); for (let i = 0; i <= 5; i++) { const p = D.at(i / 5), b = D.B[min(4, i)]; if (i < 5) { const q = D.at((i + .5) / 5), T = D.T((i + .5) / 5); dot(b, q, [.135 - i*.008,.135 - i*.008,.19], huong([0,0,1], T)); nhon(K, b, cong(q, D.U((i + .5) / 5), .1), D.U((i + .5) / 5), .12,.04, x); } else { K.add(b, BALL, mix(c, x, .4), { k: KIM, gl: .15, p, s: [.13,.14,.15] }); ve(K, b, [p, cong(p, [0,.02,.2]), cong(p, [0,-.2,.34])], [.09,.055,.002], 7, 8, doi(c, x), KIM, .55); } }
    return K.end({ height: 1.3, radius: .8, anim(st, t, dt, sp) { const { v, c: q } = nhip(st), a = min(1, sp / 2.5); buocNhen(Ch, t, a, 0); core.position.y = y + sin(t * 12)*.015 * a + sin(t * 2)*.012; core.position.z = v < 0 ? v*.12 : v*.2; core.rotation.x = max(0, v)*.08; D.B.forEach((b, i) => { b.rotation.x = sin(t * 1.8 - i*.5)*.04 + (v < 0 ? v*.09 : v*.2); b.rotation.y = sin(t * 1.3 - i*.6)*.05; }); Tay.forEach(T => { T.u.rotation.y = sin(t * 1.5)*.08 * T.s - max(0, v)*.3 * T.s + q*.35 * T.s; T.u.rotation.x = -q*.4; T.k.rotation.y = -T.s * (.18 + .16 * sin(t * 2.4 + T.s)) - T.s * (v < 0 ? -v*.35 : 0); }); } });
  } },
  { n: 'Phụ Sơn Tri', look: LK(0x5a4a3e, 0xff8a3a), dung(L, K) {
    const c = C(0x6a5646), x = C(L.acc), d = C(0x3a302a), da = (t, a, n, p) => mix(mix(c, d, sm(.2,.8, sin(p[1] * 21 + p[0] * 7)*.5 + .5)*.6), x, sm(.9,.98, sin(p[0] * 13 + p[2] * 9) * sin(p[1] * 17 + p[2] * 6)*.5 + .55)*.8), khoi = (b, p, s, r, q = da) => K.add(b, () => new THREE.DodecahedronGeometry(1,0), q, { k: TRON, p, s, r: [r, r * 1.7, r*.6] });
    return thu(L, K, { cao: 1.95, rong: 1.0, y: .95, da, k: TRON, than: [[0,.9,-.62],[0,.95,-.4],[0,1.0,0],[0,.95,.4],[0,.88,.58]], rt: [.1,[.42,.28],[.55,.36],[.44,.3],.12], co: [[0,.88,.42],[0,.84,.56],[0,.82,.68]], rc: [.22,.22,.2], mc: 1, duoi: [[0,.92,-.5],[0,.95,-.72],[0,.86,-.95]], rd: [.3,.24,.01], md: 2, buoc: .32, nhanh: .8, chan: [], them(J) {
      const h = J.co[0].h; for (const f of [1,-1]) for (const s of HAI) { const P = [[s*.38,.98, f*.34],[s*.86,1.2, f*.62],[s*.92,.1, f*.74]], u = K.bone(J.root, P[0]), l = K.bone(u, P[1]); K.add(u, () => ong([P[0], P[1],[s*.96,.7, f*.72], P[2],[s*.92,.02, f*.74]],[.16,.18,.16,.2,.19], { n: 8, m: 14 }), da, { k: TRON, w: (p, t) => [u, l, sm(.15,.33, t)] }); khoi(l, cong(P[1],[0,.03,0]), [.23,.2,.23], s + f); khoi(l, [s*.93,.14, f*.76],[.25,.15,.27], s * 2 + f); K.add(l, () => vanh(.17,.035,10,4), x, { k: TRON, gl: .6, p: [s*.96,.62, f*.73], r: NAM }); nhon(K, l, cong(P[1],[0,.12,0]), [s*.4,1, f*.3],.34,.09, d, { k: TRON }); J.legs.push({ u, l, s, f: f > 0 ? 1 : 0, x: 0 }); }
      const nui = (t, a, n, p) => mix(mix(c, d, sm(.4,-.2, n[1])), 0x7a9a4a, sm(.55,.9, n[1]) * sm(2.0,1.2, p[1])); khoi(J.root, [0,1.3,-.08],[.55,.32,.55],.4, nui); for (const [px, pz, h0, r] of [[0,-.1,.95,.34],[.3,.12,.55,.22],[-.32,.06,.66,.24],[.18,-.42,.6,.24],[-.2,-.42,.45,.22]]) K.add(J.root, () => tien([[r * 1.25,0],[r*.95, h0*.3],[r*.62, h0*.5],[r*.42, h0*.78],[.001, h0]],6), (t, a, n, p) => mix(nui(t, a, n, p), W, sm(.62,.72, t) * (h0 > .6)), { k: TRON, p: [px, 1.32, pz], r: [0, px * 5 + 1,0] }); // núi trên lưng
      for (const [qx, qz] of [[.36,.36],[-.4,.34],[.42,-.2]]) { ve(K, J.root, [[qx, 1.4, qz],[qx * 1.05,1.58, qz]], [.02,.014], 5, 2, 0x5a3a28, LONG); for (let i = 0; i < 3; i++) K.add(J.root, () => new THREE.ConeGeometry(.12 - i*.03,.14,7), 0x4f8a42, { k: VU, p: [qx * 1.05,1.56 + i*.08, qz] }); }
      const H = hop(K, [0,.84,.76],1.2); H.add(h, () => new THREE.DodecahedronGeometry(1,0), da, { k: TRON, s: [.25,.19,.2] }); for (const s of HAI) { eye(H, h, [s*.085,.03,.185],.052, s*.3,0xffb03a, { gl: .6 }); H.add(h, BEAD, 0xffb03a, { k: TRON, gl: .85, ao: 0, p: [s*.17,.08,.14], s: .026 }); H.add(h, BEAD, 0xffb03a, { k: TRON, gl: .85, ao: 0, p: [s*.06,.115,.15], s: .022 }); ve(H, h, [[s*.09,-.08,.14],[s*.2,-.17,.3],[s*.07,-.24,.42]], [.065,.055,.003], 7, 8, doi(d, x, .4,1), KIM, .1); }
    } });
  } },
  { n: 'Khôn Nham Thần', look: LK(0x6a5848,0xff8a3a), dung(L, K) {
    const c = C(0x7a6654), x = C(L.acc), d = C(0x43362e), v = C(0xf0c050), da = (t, a, n, p) => mix(mix(c, d, sm(.35,-.5, n[1])), x, sm(.9,.99, sin(p[0] * 15 + p[1] * 6) * sin(p[1] * 14 + p[2] * 8)*.5 + .55)*.85), khoi = (b, p, s, r) => K.add(b, () => new THREE.DodecahedronGeometry(1,0), da, { k: TRON, p, s, r: [r, r * 1.7, r*.6] });
    return nguoi(L, K, { cao: 2.0, rong: .8, bay: 1, hy: .95, sy: 1.5, vai: .36, eo: .24, hong: .24, ng: .24, co: .13, tr: .09, ao: da, ka: TRON, da: d, kd: TRON, bh: 1.5, duoi: [[0,.98,0],[0,.78,0],[0,.48,0],[0,.12,0]], rd: [.24,.36,.22,.005], md: 2, nd: 7, sd: 5, kv: TRON, mv: da, ld: .03, kieu: 'doi', tay: [[[.62,1.22,.12],[.34,1.08,.38]],[[.62,1.22,.12],[.34,1.08,.38]]], them(J) {
      const H = hop(K, [0,1.76,.03],1.15), R = K.bone(J.hips, [0,1.35,0]); H.add(J.head, () => new THREE.DodecahedronGeometry(1,1), da, { k: TRON, s: [.19,.22,.19] }); for (const s of HAI) { H.add(J.head, () => loft([[s*.04,.01,.185],[s*.09,.03,.175],[s*.15,.06,.12]],[.01,.024,.004], { n: 5, m: 5, face: [0,1,0] }), 0xffd06a, { k: TRON, gl: .95, ao: 0 }); ve(H, J.head, [[s*.02,.07,.2],[s*.12,.09,.18],[s*.2,.15,.06]], [.028,.034,.01], 6, 5, d, TRON); } H.add(J.head, OCT, x, { k: KIM, gl: .7, p: [0,.13,.18], s: [.03,.05,.025] }); for (let i = 0; i < 5; i++) ve(K, J.head, [[(i - 2)*.05,1.62,.17],[(i - 2)*.065,1.48,.23],[(i - 2)*.05,1.34 + abs(i - 2)*.05,.25]], [.035,.035,.003], 5, 5, d, TRON);
      for (let i = 0; i < 5; i++) { const u = i - 2; K.add(J.head, () => tien([[.055,0],[.04,.16],[.001,.36 - abs(u)*.07]],5), doi(v, x), { k: KIM, gl: .2, p: [u*.085,1.93 - abs(u)*.025,0], r: [0,0, -u*.16] }); }
      const T2 = []; for (const j of [0,1]) for (const s of HAI) { const T = tay(K, J.chest, j ? [[s*.3,1.22,-.08],[s*.7,.98,-.1],[s*.96,.84,.1]] : [[s*.32,1.46,-.08],[s*.7,1.62,-.12],[s*.86,2.02,-.02]],[.11,.095,.085], da, { k: TRON, ban: d, bh: 1.4 }); khoi(T.l, cong(T.h, T.d, .05), [.13,.13,.13], s + j); T2.push({ ...T, s, j }); }
      da8(K, T2[0].l, cong(T2[0].h, [0,.22,0]), [0,1,0],.3,.09, C(0xc85a20), C(0xffe0a0), .45); khoi(T2[1].l, cong(T2[1].h, [0,.28,0]), [.19,.17,.19],2); for (const [i, s] of [[0,-1],[1,1]]) { khoi(J.tay[i].u, [s*.42,1.52,0],[.24,.2,.23], s); vg(K, J.tay[i].l, [.1, .03, 12], v, cong(J.tay[i].h, J.tay[i].d, -.1), huong([0,0,1], J.tay[i].d)); } K.add(J.chest, BALL, x, { k: TRON, gl: .9, p: [0,1.1,.4], s: .11 });
      for (let i = 0; i < 6; i++) nhon(K, J.duoi[0],[sin(i * 1.05)*.26,.72, cos(i * 1.05)*.26],[sin(i * 1.05)*.4,-1, cos(i * 1.05)*.4],.34 + (i % 2)*.12,.12, da, { k: TRON, n: 5 }); vg(K, J.hips, [.32, .055, 14, 4], v, [0,.86,0], NAM);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = .08 + (i % 3)*.035; khoi(R, [sin(a) * 1.02,.62 + (i % 2)*.12, cos(a) * 1.02],[r, r*.8, r], i); } return (t, a, v0, q) => { R.rotation.y = t*.5; T2.forEach((T, i) => { T.u.rotation.z = sin(t * 1.3 + i)*.06 + q*.2 * T.s; T.u.rotation.x = T.j ? 0 : v0 < 0 ? v0*.4 : -v0*.9; }); };
    } });
  } },
];

// ======================================================================
// THANH XÀ: mãng xà bành cổ cuộn mình · xà tướng song đao · đằng xà bốn cánh
// ======================================================================
/** thân dài tự do, đường đi từ đuôi tới đầu; đầu gắn ở cuối */
function rong(L, K, o) {
  const core = K.bone(null, o.tam || [0,.9,0]), D = dai(K, core, o.P, o.R, o.m || 12, o.da, { up: o.up, n: 11, seg: o.seg || 66, k: VAY }), h = K.bone(D.cuoi, o.P.at(-1)), them = o.them({ core, D, h, at: o.P.at(-1) }), A = o.bien ?? .05, cy = core.at[1];
  return K.end({ height: o.cao, radius: o.rong || .7, flyer: !!o.bay, anim(st, t, dt, sp) {
    const { v, c: q } = nhip(st), a = min(1, sp / 2.5), n = D.B.length; core.position.y = cy + (o.bay ? sin(t * 1.6)*.06 : 0) + q*.08; core.position.z = v < 0 ? v*.12 : v*.3; core.rotation.x = (o.bay ? a*.18 : a*.05) + max(0, v) * (o.bay ? .18 : .06); core.rotation.y = o.bay ? sin(t*.8)*.06 : 0;
    D.B.forEach((b, i) => { const k = i / (n - 1), g = o.dat ? sm(o.dat, o.dat + .15, k) : 1, f = t * (1.8 + a * 2.5) - i*.75; b.rotation.z = sin(f) * A * g; b.rotation.x = sin(f*.7 + 1) * A*.6 * g + (i > n - 4 ? (v < 0 ? v*.14 : v*.16) : 0); b.rotation.y = o.dat ? (1 - g) * sin(f)*.015 : 0; });
    h.rotation.x = -max(0, v)*.35 - min(0, v)*.3 - q*.3; h.rotation.y = sin(t*.7)*.18 * (1 - a); h.rotation.z = sin(t*.9)*.05; them?.(t, a, v, q);
  } });
}
const cuon = (n, r0, r1, y0, y1, a0, vong) => day(n, i => { const k = i / (n - 1), a = a0 + k * vong * TAU, r = r0 + (r1 - r0) * k; return [sin(a) * r, y0 + (y1 - y0) * k, cos(a) * r]; });
const thanhxa = [
  { n: 'Trúc Linh Mãng', look: LK(0x3fb07a, 0xe8ffcf), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1f6a4a), P = [...cuon(13,.62,.36,.1,.34,2.2,1.75), [.12,.5,-.24],[0,.78,-.2],[0,1.08,-.1],[0,1.36,.02],[0,1.52,.16]], n = P.length - 1;
    return rong(L, K, { cao: 1.65, rong: .65, tam: [0,.1,0], dat: .72, bien: .04, m: 12, P, R: P.map((_, i) => i < 2 ? .004 + i*.04 : i < 12 ? .08 + .045 * min(1, (i - 2) / 4) : i === n - 2 ? [.27,.075] : i === n - 1 ? [.3,.075] : i === n ? [.1,.09] : .13), up: t => t < .74 ? [0,1,0] : [0,.12,-1], da: (t, a) => { const h = sin(a * TAU), q = mix(c, d, sm(.4,.8, sin(t * 105)) * sm(-.2,.4, h)); q.lerp(x, sm(-.35,-.7, h) * (sin(t * 260) > .6 ? .75 : 1)); const m = abs(t - .945) / .03, w = abs(abs(cos(a * TAU)) - .55) / .22; return q.lerp(C(0xffe27a), h > 0 ? sm(1,.7, hypot(m, w)) : 0); }, them({ D, h, at }) {
      dauRan(hop(K, [at[0], at[1] + .05, at[2] + .08],1.25), h, { c, bel: x }); K.add(h, OCT, 0xa8ffd8, { k: KIM, gl: .6, p: [0, at[1] + .2, at[2] + .14], s: [.035,.05,.03] }); for (let i = -1; i <= 1; i++) K.add(h, () => feather([i*.05, at[1] + .17, at[2]],[i*.45,.9,-.6],.26,.11,[0,.4,1],-.03), doi(d, 0xa8f07a), { k: VU }); for (const [i, u] of [[1,1],[2,-1],[3,1]]) K.add(D.B[1], () => feather([.62 * sin(i * 2), .14,.62 * cos(i * 2)],[sin(i * 2 + u)*.7,.8, cos(i * 2 + u)*.7],.3,.09,[0,.5,1],.06), doi(d, 0xa8f07a), { k: VU });
    } });
  } },
  { n: 'Thanh Xà Tướng', look: LK(0x3fb07a, 0xe8ffcf), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1c5c44), v = C(0xe8c860), P = [[0,.8,0],[0,.55,.06],[.02,.24,.0],[.2,.13,-.3],[-.1,.12,-.62],[-.5,.11,-.42],[-.55,.1,.05],[-.3,.08,.35],[.1,.06,.48],[.42,.05,.4]];
    return nguoi(L, K, { cao: 1.85, rong: .7, hy: .8, sy: 1.32, vai: .32, eo: .18, hong: .21, ng: .21, co: .12, tr: .085, ao: vay(c, x), ka: VAY, da: c, kd: VAY, vuot: 3, vc: x, duoi: P, rd: [.2,.21,.19,.17,.15,.13,.11,.085,.05,.004], ud: t => t < .16 ? [0,0,-1] : t < .3 ? [0,.6,-.8] : [0,1,0], md: 8, sd: 60, mv: vay(c, x, { soc: d, so: 95 }), phang: 1, ld: .035, troi: 0, kieu: 'doi', tb: .3, tay: [[[.6,1.14,.04],[.68,1.06,.34]],[[.6,1.14,.04],[.68,1.06,.34]]], them(J) {
      dauRan(hop(K, [0,1.6,.12],1.3), J.head, { c, bel: x }); for (let i = 0; i < 5; i++) nhon(K, J.head, [0,1.76 - i*.045,.12 - i*.075],[0,1,-.8],.24 - i*.015,.04, i % 2 ? c : v, { det: .4 }); for (const s of HAI) nhon(K, J.head, [s*.17,1.66,.02],[s*.8,.35,-.8],.34,.05, v, { cong: [0,.14,0], m: 6 });
      giapVai(K, J, d, v, .19, { nx: .02, sung: .2 }); K.add(J.chest, () => ong([[0,1.36,.1],[0,1.18,.2],[0,.98,.17]],[[.16,.03],[.21,.045],[.1,.03]], { n: 10, m: 8, up: [0,0,-1] }), (t, a) => mix(d, v, sm(.75,.95, abs(cos(a * TAU)))), { k: KIM }); hat(K, J.chest, [0,1.2,.25],[.045,.06,.03],0x9affd0, { gl: .6 }); vg(K, J.hips, [.205, .04, 18], v, [0,.84,0], NAM); for (let i = -2; i <= 2; i++) K.add(J.hips, () => tam([[-.075,0],[.075,0],[.06,-.2],[0,-.28],[-.06,-.2]],.015), i % 2 ? c : d, { k: KIM, p: [sin(i*.6)*.22,.83, cos(i*.6)*.22], r: [-.12, i*.6,0] });
      for (const [i, s] of [[0,-1],[1,1]]) { const T = J.tay[i], h = T.h, q = (y, z, w = 0) => [h[0] + s * w, h[1] + y, h[2] + z]; gay(K, T.l, q(-.14,-.08), q(.12,.08), .026,0x4a2a20); K.add(T.l, BALL, v, { k: KIM, p: q(.13,.08), s: [.075,.035,.075] }); luoiDao(K, T.l, [q(.13,.08), q(.42,.24,.04), q(.74,.22,.14), q(1.0,.0,.26)],[.04,.085,.1,.003], C(0xa8e8cc), C(0xf4fff8), { gl: .15 }); vg(K, T.l, [.085, .022, 12], v, cong(h, T.d, -.1), huong([0,0,1], T.d)); }
    } });
  } },
  { n: 'Cửu Tiêu Đằng Xà', look: LK(0x3fb07a, 0xe8ffcf), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1f7a56), v = C(0xf4e08a), P = [[.3,.12,-.75],[.0,.2,-.62],[-.28,.32,-.36],[-.22,.44,.0],[.12,.58,.14],[.26,.8,-.06],[.1,1.05,-.24],[0,1.35,-.16],[0,1.62,.02],[0,1.78,.26]];
    return rong(L, K, { cao: 1.95, rong: .8, bay: 1, tam: [0,1.05,-.2], bien: .05, m: 10, P, R: [.004,.05,.085,.115,.135,.15,.165,.16,.125,.11], up: t => [0,1 - t*.6,-.25 - t*.9], da: vay(c, x, { soc: d, so: 80 }), them({ D, h, at }) {
      const b = D.B[7], W1 = canhDoi(K, b, [.1,1.38,-.24], { l: .98, kieu: 'long', c, mg: d, vien: mix(x, W, .3), len: .95, sau: .4, gl: .12, so: 5 }), W2 = canhDoi(K, D.B[5],[.12,.95,-.24], { l: .62, kieu: 'long', c: d, mg: d, vien: v, len: .35, sau: .6, gl: .12, so: 3 }), H = hop(K, [at[0], at[1] + .04, at[2] + .08],1.2); dauRan(H, h, { c, bel: x, mat: 0xffd03a });
      for (let i = -3; i <= 3; i++) H.add(h, () => feather([i*.03,.09,-.06],[i*.24,.85 - abs(i)*.12,-.55],.44 - abs(i)*.05,.1,[0,.5,1],.05), doi(i % 2 ? c : d, i % 2 ? v : x, .2,.9), { k: VU, gl: .15 }); for (const s of HAI) for (let i = 0; i < 3; i++) H.add(h, () => feather([s*.16,.02 - i*.03,-.04],[s*.9,.2 - i*.35,-.6],.26,.09,[0,.8,.5],.03), doi(c, v), { k: VU, gl: .12 }); H.add(h, OCT, 0xa8ffd8, { k: KIM, gl: .7, p: [0,.12,.12], s: [.035,.055,.03] });
      gai(K, D, .2,.68,9,.17,.05, doi(c, v), { gl: .12 }); for (let i = -2; i <= 2; i++) K.add(D.B[0], () => feather([.24,.14,-.72],[.55 + i*.16,.1 + abs(i)*.12,-.8 + i*.3],.52 - abs(i)*.07,.13,[0,1,0],.03), doi(d, i % 2 ? v : x), { k: VU, gl: .15 }); return (t, a, v0) => { vo(W1, t, .2 + a*.12,4 + a * 2); vo(W2, t - .25,.16 + a*.1,4 + a * 2); if (v0) W1.forEach(w => { w.b1.rotation.y -= v0*.4 * w.s; }); };
    } });
  } },
];

// ======================================================================
// RỒNG
// ======================================================================
const banggiao = [
  { n: 'Hàn Giao Thú', look: LK(0x9fd8ff, W, 0xc8f0ff), dung(L, K) {
    const c = C(L.body), x = C(0xf0fbff), d = C(0x4a94d8), da = vay(c, x, { soc: d, so: 50 });
    return thu(L, K, { dc: doi(c, mix(c, d, .6)), cao: 1.05, rong: .7, y: .46, da, xoai: 1, than: [[0,.46,-.6],[0,.48,-.42],[0,.5,0],[0,.54,.38],[0,.6,.55]], rt: [.12,[.2,.17],[.27,.21],[.25,.2],.13], co: [[0,.56,.42],[0,.68,.62],[0,.82,.74]], rc: [.17,.14,.13], duoi: [[0,.46,-.5],[0,.4,-.85],[0,.3,-1.2],[0,.32,-1.55]], rd: [.17,.125,.08,.05], buoc: .55, vung: .2,
      chan: [[[[.18,.5,.34],[.5,.42,.3],[.48,.07,.42]],[.1,.085,.06], { ban: 1.3 }],[[[.17,.46,-.38],[.5,.4,-.34],[.5,.07,-.44]],[.12,.09,.06], { ban: 1.3 }]], them(J) {
        const { h, at } = J.co[0]; const H = hop(K, [at[0], at[1] + .03, at[2] + .06],1.15); dauRong(H, h, { c, bel: x, acc: d, mat: 0x3aa0ff, sung: 3, bo: 0, rau: 0, sc: 0xd8f4ff, gl: .6 }); const F = HAI.map(s => { const b = K.bone(h, [s*.14, at[1] + .05, at[2] - .02]), g = b.at, Q = [0,1,2,3].map(i => { const a = 1.25 - i*.62; return [g[0] + s * cos(a)*.4, g[1] + sin(a)*.42, g[2] - .2]; }); Q.forEach(q => ve(K, b, [g, q], [.02,.003], 5, 3, x, KIM, .2)); for (let i = 0; i < 3; i++) K.add(b, () => mang(g, Q[i], Q[i + 1],.2), t => mix(d, c, .4), { k: VAI, gl: .12 }); return { b, s }; }); // mang xòe
        for (let i = 0; i < 8; i++) da8(K, J.root, [0,.7 - abs(i - 2)*.008,.36 - i*.12],[0,1,-.5],.26 - abs(i - 2.5)*.025,.05, d, x, .35); gai(K, J.tail, .08,.75,5,.17,.045, doi(d, x), { gl: .2 }); for (let i = 0; i < 8; i++) { const a = i * 2.4, y = 1 - i / 3.5, r = sqrt(max(0,1 - y * y)); da8(K, J.tail.cuoi, [0,.33,-1.58],[cos(a) * r, y, sin(a) * r - .35],.24,.07, d, x, .35); }
        return (t, a, v, q) => F.forEach(({ b, s }) => { b.rotation.y = s * (sin(t * 1.6)*.1 + a*.35 - q*.4 - max(0, v)*.35); });
      } });
  } },
  { n: 'Bạo Băng Giao', look: LK(0x7fc4f4, W, 0xc8f0ff), dung(L, K) {
    const c = C(L.body), x = C(0xf0fbff), d = C(0x2f6fb8), g = C(0x24508c), da = vay(c, x, { soc: d, so: 44 });
    return thu(L, K, { dc: doi(c, g), cao: 1.75, rong: .85, y: 1.0, da, than: [[0,1.0,-.5],[0,1.04,-.3],[0,1.08,.05],[0,1.16,.36],[0,1.24,.5]], rt: [.16,[.27,.27],[.32,.31],[.27,.27],.17], co: [[0,1.18,.38],[0,1.38,.58],[0,1.5,.74]], rc: [.23,.2,.18], duoi: [[0,1.0,-.38],[0,1.0,-.8],[0,.95,-1.2],[0,1.02,-1.62]], rd: [.24,.17,.1,.03], buoc: .6, nhanh: 1.1, vung: .12,
      chan: [[[[.25,1.0,-.1],[.36,.56,.14],[.33,.12,-.08]],[.22,.14,.095], { ban: 1.45, vc: x }]], them(J) {
        const { h, at } = J.co[0], H = hop(K, [0, at[1] + .05, at[2] + .1],1.85); dauRong(H, h, { c, bel: x, acc: g, mat: 0xffe06a, sung: 2, bo: 0, rau: 0, sc: 0xd8f4ff, gl: .6, ha: .75 }); for (let i = 0; i < 4; i++) da8(H, h, [0,.13 - i*.022,.02 + i*.1],[0,1,-.5],.2 - i*.035,.035, d, x, .35);
        const T = HAI.map(s => { const q = tay(K, J.root, [[s*.22,1.12,.38],[s*.36,.95,.42],[s*.3,.9,.62]],[.075,.055,.045], da, { vuot: 3, vc: x }); return q; }); const giapL = (b, p, s, r) => K.add(b, () => new THREE.SphereGeometry(1,10,4,0, TAU, 0,1.3), (t) => mix(x, g, sm(.03,.14, t)), { k: KIM, p, s, r }); for (let i = 0; i < 5; i++) giapL(J.root, [0,1.19 + .06 * sin(i), .4 - i*.2],[.3 - abs(i - 1.5)*.02,.28,.17],[-.35,0,0]); for (let i = 0; i < 3; i++) { const t = .15 + i*.2; giapL(J.tail.b(t), J.tail.at(t), [J.tail.r(t) * 1.15, J.tail.r(t) * 1.2,.15],[-.4,0,0]); }
        for (let i = 0; i < 6; i++) for (const s of HAI) da8(K, J.root, [s*.1,1.42 - i*.015,.42 - i*.18],[s*.45,1,-.55],.36 - abs(i - 1.5)*.04,.06, d, x, .35); for (const l of J.legs) { for (let j = 0; j < 3; j++) da8(K, l.u, [l.s * (.4 - j*.01), .98 - j*.13,-.06 + j*.06],[l.s, .7,-.5],.24 - j*.03,.055, d, x, .35); ve(K, l.l, [[l.x, .46,.1],[l.x, .2,-.03]], [[.13,.14],[.12,.13]], 8, 3, g, KIM); }
        luoiDao(K, J.tail.cuoi, [[0,1.0,-1.35],[0,1.14,-1.65],[0,1.3,-1.95],[0,1.62,-2.1]],[.05,.14,.13,.003], d, x, { gl: .35 }); return (t, a, v) => T.forEach((q, i) => { q.u.rotation.x = sin(t * 2.2 + i)*.08 - max(0, v)*.5; });
      } });
  } },
  { n: 'Huyền Băng Long', look: LK(0x9fd8ff, W, 0xc8f0ff), dung(L, K) {
    const c = C(L.body), x = C(0xf0fbff), d = C(0x4a94d8), v = C(0xe8f0ff), P = [[.1,.02,-.72],...cuon(17,.36,.47,.18,1.3,3.4,2.05), [.18,1.62,.2],[.02,1.72,.42],[0,1.64,.62]], n = P.length - 1;
    return rong(L, K, { cao: 1.95, rong: .75, bay: 1, tam: [0,.9,0], bien: .018, m: 14, seg: 60, P, R: P.map((_, i) => i === 0 ? .004 : i === n ? .12 : .05 + .095 * min(1, i / 9)), up: t => { const i = cl(t * n, 0, n - .01), a = P[floor(i)], b = P[min(n, floor(i) + 1)], k = i % 1, z = sm(.82,.93, t); return [(a[0] + (b[0] - a[0]) * k) * (1 - z) + 1e-3,.35 + z*.8, (a[2] + (b[2] - a[2]) * k) * (1 - z) - z*.5]; }, da: vay(c, x, { soc: d, so: 130 }), them({ core, D, h, at }) {
      dauRong(hop(K, [0, at[1] + .02, at[2] + .1],1.35,[.1,0,0]), h, { c, bel: x, acc: v, mat: 0x3aa0ff, sung: 1, bo: 6, rau: 1, sc: 0xd8f4ff, gl: .5 }); gai(K, D, .1,.93,22,.17,.045, doi(d, x), { gl: .25, thon: 0 }); for (const [t, s] of [[.42,1],[.6,1],[.76,-1],[.88,1]]) { const p = D.at(t), U = D.U(t), T = D.T(t), o = cong(p, U, .1), q = cong(cong(o, U, .2), T, .12), b = D.b(t); ve(K, b, [p, cong(cong(p, U, .24), T, -.06), q], [.075,.055,.035], 8, 7, c, VAY); for (let j = -1; j <= 1; j++) nhon(K, b, q, [U[0] * .5 + T[0] * .8, j*.55, U[2] * .5 + T[2] * .8],.12,.02, x, { n: 5 }); }
      const I = K.bone(core, [0,.9,0]); K.add(I, () => tien([[.001,.0],[.17,.35],[.24,.9],[.2,1.35],[.001,2.15]],6), (t, a, nn, p) => mix(d, x, sm(.2,1.8, p[1])), { k: KIM, gl: .35 }); for (let i = 0; i < 7; i++) { const a = i * 2.4; da8(K, I, [sin(a)*.16,.4 + i*.16, cos(a)*.16],[sin(a), .9, cos(a)],.34,.07, d, x, .35); } const R = K.bone(core, [0,.55,0]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; da8(K, R, [sin(a)*.92,.42 + (i % 3)*.14, cos(a)*.92],[sin(a)*.4,1, cos(a)*.4],.16 + (i % 2)*.07,.045, c, x, .45); }
      for (let i = -2; i <= 2; i++) tuft(K, D.B[0],[.1,.05,-.68],[.15 + i*.3,.1 + abs(i)*.1,-.9],.38,.05, doi(d, x), { gl: .25 }); return t => { R.rotation.y = -t*.6; };
    } });
  } },
];

/** xương sống và sườn dọc thân dài D */
function xuongSong(K, D, c, n, r, { lua } = {}) {
  for (let i = 0; i < n; i++) { const t = i / (n - 1), p = D.at(t), U = D.U(t), T = D.T(t), b = D.b(t), q = r * (1 - .6 * t); K.add(b, () => new THREE.SphereGeometry(1,6,4), dark(c, .92), { k: TRON, p, s: [q, q, q * 1.15] }); nhon(K, b, cong(p, U, q*.6), cong(U, T, -.5), q * 2.1, q*.45, c, { k: TRON, n: 4, m: 2 }); }
  if (lua) K.add(D.B[0], () => ong([0,.25,.5,.75,.97].map(t => cong(D.at(t), D.U(t), -r*.5)), [.05,.05,.04,.03,.004], { n: 6, m: 24 }), lua, { k: TRON, gl: .9, w: (p, t) => { const m = D.B.length, q = t*.97 * m, j = floor(q + .5); return j >= m ? [D.B[m - 1], D.B[m - 1],0] : [D.B[max(0, j - 1)], D.B[j], sm(-.5,.5, q - j)]; } });
}
const longNguc = (K, b, c, P, R, n) => { const cv = cung(P); for (let i = 0; i < n; i++) { const p = cv.getPoint(i / (n - 1)).toArray(), k = R * (.72 + .4 * sin((i + .6) / n * Math.PI)); for (const s of HAI) ve(K, b, [[p[0], p[1], p[2]],[p[0] + s * k*.95, p[1] + k*.05, p[2]],[p[0] + s * k*.98, p[1] - k * 1.0, p[2] + .05],[p[0] + s * k*.12, p[1] - k * 1.5, p[2] + .1]], [.035,.036,.03,.012], 5, 5, c, TRON); } };
const cotlong = [
  { n: 'Cốt Dực Long', look: LK(0xe8e0d0,0x6affc8,0x6affc8), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x2f5a5a);
    return thu(L, K, { cao: 1.7, rong: .8, y: .9, da: c, k: TRON, xg: 1, co: [[0,1.12,.3],[0,1.34,.46],[0,1.5,.6]], rc: .1, mc: 3, rd: [.1,.03], md: 4, duoi: [[0,.88,-.25],[0,.74,-.6],[0,.55,-.95],[0,.5,-1.35]], rc: [.1,.1], chan: [[[[.18,.88,-.1],[.28,.5,.12],[.26,.09,-.06]],[.075,.055,.045], { ban: 1.7, vc: 0x9fe8d0 }]], ngang: .2, them(J) {
      const { h, at, D } = J.co[0], B = [[0,.88,-.28],[0,.98,0],[0,1.14,.32]], S = dai(K, J.root, B, [.1,.1,.1],1, null); xuongSong(K, S, c, 7,.09); longNguc(K, J.root, c, [[0,.98,-.08],[0,1.06,.12],[0,1.16,.32]],.2,5); xuongSong(K, D, c, 6,.085); xuongSong(K, J.tail, c, 12,.08, { lua: x }); K.add(J.root, BALL, x, { k: TRON, gl: .9, p: [0,.92,.12], s: [.09,.1,.13] }); K.add(J.root, BALL, c, { k: TRON, p: [0,.88,-.14], s: [.17,.1,.12] });
      dauRong(hop(K, [0, at[1] + .03, at[2] + .08],1.3), h, { c, bel: c, acc: x, mat: x, xuong: 1, sung: 3, bo: 0, rau: 0, sc: 0xf4eee0, ha: .8 }); nhon(K, J.tail.cuoi, [0,.5,-1.32],[0,.2,-1],.26,.08, c, { k: TRON, det: .3 }); const V = canhDoi(K, J.root, [.13,1.18,.14], { l: 1.12, kieu: 'xuong', c, mg: d, vien: x, len: .95, sau: .4, gl: .18, k0: TRON, nho: .8 }); return (t, a, v, q) => { vo(V, t, .12 + a*.18 + q*.2,2.6 + a * 4); V.forEach(w => { w.b1.rotation.y += -max(0, v)*.5 * w.s; }); };
    } });
  } },
  { n: 'Tam Thủ Cốt Long', look: LK(0xe8e0d0,0x6affc8,0x6affc8), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x3a4a50);
    return thu(L, K, { cao: 1.65, rong: .95, y: .85, da: c, k: TRON, xg: 1, mc: 3, rc: [.1,.1], rd: [.1,.03], uc: [0,1,-.5], cacCo: [[[0,1.12,.4],[0,1.42,.52],[0,1.6,.72],[0,1.62,.9]],[[.2,1.05,.36],[.46,1.22,.52],[.62,1.3,.76],[.64,1.24,.94]],[[-.2,1.05,.36],[-.46,1.22,.52],[-.62,1.3,.76],[-.64,1.24,.94]]], duoi: [[0,.92,-.55],[0,.95,-.95],[0,.72,-1.3],[0,.6,-1.7]], buoc: .45, nhanh: 1.0,
      chan: [[[[.34,.95,.36],[.5,.52,.32],[.48,.1,.42]],[.13,.065,.075], { ban: 1.6, vc: 0x9fe8d0 }],[[[.3,.88,-.46],[.46,.5,-.28],[.44,.1,-.5]],[.14,.065,.07], { ban: 1.6, vc: 0x9fe8d0 }]], them(J) {
        const S = dai(K, J.root, [[0,.92,-.6],[0,1.08,-.2],[0,1.12,.4]],[.1,.1,.1],1, null); xuongSong(K, S, c, 8,.12); longNguc(K, J.root, c, [[0,1.0,-.36],[0,1.08,0],[0,1.1,.4]],.33,6); xuongSong(K, J.tail, c, 10,.12, { lua: x }); K.add(J.root, BALL, x, { k: TRON, gl: .9, p: [0,.86,.1], s: [.15,.16,.24] }); for (const z of [.36,-.46]) ve(K, J.root, [[-.36,.95, z],[0,1.06, z],[.36,.95, z]], [[.1,.09],[.12,.1],[.1,.09]], 8, 8, c, TRON);
        J.co.forEach(({ D, h, at }, i) => { xuongSong(K, D, c, 5,.105 - (i > 0)*.015); dauRong(hop(K, [at[0], at[1] + .02, at[2] + .06], i ? 1.02 : 1.35,[.12, i === 1 ? .35 : i ? -.35 : 0,0]), h, { c, bel: c, acc: x, mat: x, xuong: 1, sung: i ? 3 : 2, bo: 0, rau: 0, sc: i ? 0xf4eee0 : 0xa8c8b8, ha: .9 }); });
        for (let i = 0; i < 5; i++) nhon(K, J.root, [0,1.16 - i*.02,.3 - i*.19],[0,1,-.7],.36 - i*.03,.06, d, { k: TRON, det: .4 }); for (const s of HAI) { K.add(J.root, () => new THREE.SphereGeometry(1,10,4,0, TAU, 0,1.3), (t) => mix(x, d, sm(.02,.14, t)), { k: KIM, p: [s*.38,.98,.36], s: [.2,.18,.22], r: [0,0, -s*.7] }); nhon(K, J.root, [s*.46,1.1,.34],[s*.8,.8,-.3],.3,.05, c, { k: TRON }); } nhon(K, J.tail.cuoi, [0,.6,-1.66],[.35,.3,-1],.3,.05, x, { gl: .3 }); nhon(K, J.tail.cuoi, [0,.6,-1.66],[-.35,.3,-1],.3,.05, x, { gl: .3 });
      } });
  } },
  { n: 'Minh Cốt Đế', look: LK(0xe8e0d0,0x6affc8,0x6affc8), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x24403f), v = C(0xd8b860);
    return nguoi(L, K, { gio: .4, cao: 1.95, rong: .8, bay: 1, hy: .95, sy: 1.48, vai: .32, eo: .09, hong: .13, ng: .09, co: .07, tr: .06, ao: dark(c, .8), ka: TRON, da: c, kd: TRON, mt: c, vuot: 4, vc: c, duoi: [[0,.98,0],[0,.75,.0],[0,.48,-.1],[.08,.28,-.36],[-.02,.2,-.7],[-.12,.34,-.95]], rd: [.1,.1], md: 5, mv: null, ld: .09, tay: [[[.54,1.22,.06],[.6,1.3,.34]],[[.54,1.18,.04],[.56,1.14,.34]]], them(J) {
      const H = hop(K, [0,1.74,.08],1.3); dauRong(H, J.head, { c, bel: c, acc: x, mat: x, xuong: 1, sung: 1, bo: 0, rau: 0, sc: 0xf4eee0, ha: .5 }); for (let i = -2; i <= 2; i++) da8(K, J.head, [i*.065,1.92 - abs(i)*.02,.08 - abs(i)*.02],[i*.25,1,0],.26 - abs(i)*.05,.03, v, C(0xfff4c8), .3); xuongSong(K, J.D, c, 13,.1, { lua: x });
      for (let i = 0; i < 5; i++) for (const s of HAI) ve(K, J.chest, [[0,1.44 - i*.085,-.08],[s * (.26 - i*.02), 1.43 - i*.085,.0],[s * (.2 - i*.015), 1.37 - i*.085,.18],[s*.03,1.36 - i*.085,.21]], [.028,.03,.028,.012], 5, 7, c, TRON); K.add(J.chest, BALL, x, { k: TRON, gl: .95, p: [0,1.24,.06], s: [.1,.13,.09] });
      giapVai(K, J, d, v, .19, { nx: .03, sung: .3 }); vg(K, J.hips, [.16, .035, 16], v, [0,.98,0], NAM); const A = [0,1,2,3,4,5].map(i => { const a = (i + .5) / 6 * TAU, b = K.bone(J.hips, [sin(a)*.15,.97, cos(a)*.13]); K.add(b, () => ong([b.at, [sin(a)*.26,.72, cos(a)*.24],[sin(a)*.36,.42 - (i % 2)*.1, cos(a)*.36 - .05]],[[.1,.015],[.14,.015],[.02,.008]], { n: 6, m: 6, up: [sin(a), 0, cos(a)], fur: .12 }), doi(d, x, .4,1.3), { k: VAI }); return b; });
      const V = [...canhDoi(K, J.chest, [.12,1.36,-.12], { l: 1.05, kieu: 'xuong', c, mg: d, vien: x, len: 1.15, sau: .3, gl: .2, k0: TRON, nho: .75 }), ...canhDoi(K, J.chest, [.1,1.18,-.12], { l: .78, kieu: 'xuong', c, mg: d, vien: x, len: .1, sau: .4, gl: .2, k0: TRON, nho: .8, so: 3 })];
      const T = J.tay[1], h = T.h; gay(K, T.l, [h[0],.4, h[2] - .06],[h[0],1.95, h[2] + .05],.028, c, TRON); const m = [h[0],2.1, h[2] + .06]; K.add(T.l, OCT, x, { k: KIM, gl: .8, p: m, s: [.09,.15,.09] }); for (const s of HAI) ve(K, T.l, [[m[0],1.9, m[2]],[m[0] + s*.17,2.0, m[2]],[m[0] + s*.18,2.2, m[2]],[m[0] + s*.06,2.36, m[2]]], [.03,.034,.026,.003], 6, 10, c, TRON); const h2 = J.tay[0].h; for (let i = 0; i < 4; i++) ve(K, J.tay[0].l, [cong(h2,[cos(i * 1.57)*.05,.14, sin(i * 1.57)*.05 + .05]), cong(h2,[cos(i * 1.57)*.08,.26, sin(i * 1.57)*.08 + .04]), cong(h2,[0,.44 + i*.03,.02])], [.03,.045,.002], 6, 6, doi(0xd8fff0, x), TRON, .85); // trượng, lửa hồn
      return (t, a, v0, q) => { vo(V, t, .1 + a*.08 + q*.2,2.4 + a * 2); A.forEach((b, i) => { b.rotation.x = sin(t * 2 - i)*.08 + a*.3; }); };
    } });
  } },
];
const thanhlong = [
  { n: 'Thanh Long Mã', look: LK(0x2fa37a, 0xf2d16b, 0x7affd0), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1a6a5a), bel = C(0xe8ffd8), da = vay(c, bel, { soc: d, so: 60 }), lua = doi(x, 0x8affd8);
    return thu(L, K, { dc: doi(c, mix(c, x, .7), .3,1), cao: 1.85, rong: .7, y: 1.02, da, than: [[0,1.02,-.56],[0,1.08,-.42],[0,1.02,-.05],[0,1.06,.3],[0,1.16,.46]], rt: [.1,[.21,.22],[.2,.2],[.21,.24],.14], co: [[0,1.1,.32],[0,1.4,.54],[0,1.68,.62],[0,1.78,.7]], rc: [[.17,.2],[.125,.16],[.105,.125],.09], mc: 3, duoi: [[0,1.1,-.48],[0,1.2,-.75],[0,1.0,-1.05],[0,.72,-1.2]], rd: [.08,.06,.045,.02], buoc: .75, nhanh: 1.6,
      chan: [[[[.13,1.0,.3],[.15,.56,.36],[.15,.07,.3]],[.105,.062,.045], { mong: 0, bc: 0xd8b050, bk: KIM, ban: 1.25 }],[[[.13,1.02,-.4],[.16,.6,-.34],[.16,.07,-.5]],[.14,.07,.045], { mong: 0, bc: 0xd8b050, bk: KIM, ban: 1.25 }]], them(J) {
        const { h, at, D } = J.co[0]; dauRong(hop(K, [0, at[1] + .03, at[2] + .06],1.1,[.3,0,0]), h, { c, bel, acc: x, sung: 1, bo: 4, rau: 1, gl: .3 }); for (let i = 0; i < 9; i++) { const t = .08 + i*.11, p = cong(D.at(t), D.U(t), D.r(t)*.7), b = D.b(t); for (const s of HAI) tuft(K, b, [s*.02, p[1], p[2]],[s*.3,.35,-.95],.4 - abs(i - 4)*.02,.075, lua, { gl: .3, up: 2 }); }
        for (let i = 0; i < 9; i++) { const u = i / 4 - 1; tuft(K, J.tail.b(.4 + (i % 3)*.28), J.tail.at(.35 + (i % 3)*.28), [u*.45,.25 - (i % 3)*.4,-.9],.5,.075, lua, { gl: .3, up: 1 }); } for (const l of J.legs) for (const s of HAI) { const b = l.l; ve(K, b, [[l.x + s*.03,.2, l.z - .03],[l.x + s*.09,.33, l.z - .14],[l.x + s*.1,.4, l.z - .3]], [.03,.04,.002], 6, 5, lua, TRON, .45); }
        for (const s of HAI) for (let i = 0; i < 4; i++) K.add(J.root, () => feather([s*.17,1.16 - i*.05,.36],[s*.7,.5 - i*.28,-.8],.42 - i*.05,.12,[0,.8,.5],.04), doi(d, x), { k: VU, gl: .15 }); ve(K, J.root, [[-.21,1.2,.36],[0,.98,.52],[.21,1.2,.36]], [.022,.03,.022], 6, 10, x, KIM, .1); K.add(J.root, OCT, 0x8affd8, { k: KIM, gl: .6, p: [0,.95,.55], s: [.05,.075,.04] });
      } });
  } },
  { n: 'Kình Thiên Tướng', look: LK(0x2fa37a, 0xf2d16b, 0x7affd0), dung(L, K) {
    const c = C(L.body), x = C(L.acc), g = C(0x175048), bel = C(0xe8ffd8), do_ = C(0xc83a34);
    return nguoi(L, K, { gio: .4, cao: 1.95, rong: .65, hy: .86, sy: 1.42, vai: .33, eo: .2, hong: .21, ng: .21, co: .12, tr: .085, cr: .11, dx: .15, ao: (t, a) => mix(g, c, sm(.2,1, sin(t * 46))*.6), ka: KIM, da: c, kd: VAY, vuot: 3, vc: x, mt: vay(c, bel), kt: VAY, quan: g, giay: x, mong: 3, vc: x, tay: [[[.54,1.16,-.02],[.44,.98,.2]],[[.56,1.2,.02],[.58,1.12,.32]]], tb: .35, them(J) {
      dauRong(hop(K, [0,1.72,.08],1.15), J.head, { c, bel, acc: x, sung: 1, bo: 6, rau: 1, gl: .3 }); giapVai(K, J, g, x, .21, { nx: .03, ny: .02 }); for (const [i, s] of [[0,-1],[1,1]]) { const p = [s*.42,1.56,.06]; hat(K, J.tay[i].u, p, [.075,.07,.085], x); nhon(K, J.tay[i].u, cong(p, [0,.03,.03]), [s*.4,.8,-.5],.16,.03, x); ve(K, J.tay[i].l, [cong(J.tay[i].h, J.tay[i].d, -.24), cong(J.tay[i].h, J.tay[i].d, -.05)], [.095,.085], 8, 3, x, KIM); }
      K.add(J.chest, BALL, x, { k: KIM, p: [0,1.22,.2], s: [.12,.12,.04] }); K.add(J.chest, OCT, 0x8affd8, { k: KIM, gl: .7, p: [0,1.22,.24], s: [.05,.07,.03] }); vg(K, J.hips, [.21, .045, 18], x, [0,.94,0], NAM); for (const a of [-1.15,-.4,.4,1.15,2.3,-2.3]) K.add(J.hips, () => tam([[-.1,0],[.1,0],[.13,-.3],[0,-.4],[-.13,-.3]],.02), (t, q, n, p) => mix(g, x, sm(.62,.55, p[1])), { k: KIM, p: [sin(a)*.2,.93, cos(a)*.19], r: [-.22, a, 0] });
      const AC = [-1,0,1].map(u => { const b = K.bone(J.chest, [u*.16,1.44,-.2]); K.add(b, () => ong([[u*.17,1.46,-.19],[u*.24,1.05,-.32],[u*.33,.6,-.42],[u*.4,.2,-.56]],[[.12,.015],[.16,.015],[.19,.015],[.16,.01]], { n: 8, m: 10, up: [u*.25,0,-1], fur: .06 }), doi(do_, dark(do_, .6)), { k: VAI }); return b; }), CO = HAI.map(s => { const o = [s*.12,1.4,-.22], e = [s*.52,2.22,-.42], b = K.bone(J.chest, o); gay(K, b, o, e, .018, x); K.add(b, () => mang(e, [e[0] - s*.05, e[1] - .36, e[2] + .04],[e[0] + s*.42, e[1] - .12, e[2] - .22],.1), (t, a) => mix(do_, x, sm(.8,.95, t)), { k: VAI }); nhon(K, b, e, [s*.4,1,-.2],.14,.035, x); return { b, s }; }); // áo choàng, cờ lưng
      const DU = dai(K, J.hips, [[0,.92,-.16],[0,.66,-.5],[0,.32,-.8],[.12,.22,-1.15]],[.13,.11,.075,.02],4, vay(c, bel, { soc: g, so: 30 }), { up: [0,.8,-.6] }); gai(K, DU, .1,.9,6,.14,.04, doi(x, 0x8affd8), { gl: .2 });
      const T = J.tay[1], h = T.h, m = [h[0],2.1, h[2] + .14]; gay(K, T.l, [h[0],.12, h[2] - .16], m, .03,0x5a2a24); hat(K, T.l, m, [.05,.07,.05], x); luoiDao(K, T.l, [[m[0], m[1], m[2]],[m[0], m[1] + .22, m[2] + .12],[m[0], m[1] + .48, m[2] + .12],[m[0], m[1] + .72, m[2] - .1]],[.05,.13,.15,.003], C(0x9ff0d0), C(W), { gl: .25 }); nhon(K, T.l, [m[0], m[1] + .2, m[2] + .02],[0,.5,-1],.2,.05, x); ve(K, T.l, [[m[0], m[1] - .05, m[2]],[m[0], m[1] - .16, m[2] + .06],[m[0], m[1] - .36, m[2] + .05]], [.03,.05,.004], 6, 5, do_, TOC); // đại đao
      return (t, a) => { AC.forEach((b, i) => { b.rotation.x = sin(t * 2 - i*.6)*.05 + a*.55; }); CO.forEach(({ b, s }) => { b.rotation.x = sin(t * 2.4 + s)*.04 - a*.12; }); luon(DU.B, t, .14,.05); };
    } });
  } },
  { n: 'Thái Cổ Long Tổ', look: LK(0x2fa37a, 0xf2d16b, 0x7affd0), dung(L, K) {
    const c = C(L.body), x = C(L.acc), d = C(0x1a6a5a), bel = C(0xfff4c0), cy = 1.12, R0 = .84, P = [[1.12,.62,-.42],...day(15, i => { const a = .12 - i / 14 * 5.1, r = R0 - .05 * cos(i*.9); return [sin(a + 1.75) * r, cy + cos(a + 1.75) * r, -.34 + i*.022]; }), [.36,.62,.22],[.06,.82,.42],[0,1.12,.42],[0,1.3,.58]], n = P.length - 1;
    return rong(L, K, { cao: 1.95, rong: .9, bay: 1, tam: [0, cy, -.1], bien: .014, m: 14, seg: 60, P, R: P.map((_, i) => i === 0 ? .004 : i > n - 2 ? .125 : .05 + .105 * min(1, i / 8)), up: t => { const i = cl(t * n, 0, n - .01), j = floor(i), k = i - j, X = P[j][0] + (P[j + 1][0] - P[j][0]) * k, Y = P[j][1] + (P[j + 1][1] - P[j][1]) * k - cy, z = sm(.76,.9, t); return [X * (1 - z) + 1e-3, Y * (1 - z) + z*.4,-.25 - z]; }, da: vay(c, bel, { soc: d, so: 150 }), them({ core, D, h, at }) {
      dauRong(hop(K, [0, at[1] + .03, at[2] + .08],1.5), h, { c, bel, acc: x, sung: 1, bo: 6, rau: 1, gl: .45, ha: .6 }); for (let i = 0; i < 3; i++) for (const s of HAI) nhon(K, h, [s * (.08 + i*.05), at[1] + .22 - i*.02, at[2] - .02],[s * (.5 + i*.35), .9 - i*.2,-.8],.3,.035, x); gai(K, D, .08,.9,17,.2,.05, doi(x, 0x9affe0), { gl: .3, thon: 0 });
      for (const [t, q] of [[.26,.5],[.42,.5],[.58,.5],[.72,.6]]) { const p = D.at(t), T = D.T(t), o = chuan([p[0], p[1] - cy, .5]), b = D.b(t), e = cong(cong(p, o, .3), T, .1); ve(K, b, [p, cong(cong(p, o, .2), T, -.1), e], [.09,.07,.045], 6, 6, c, VAY); for (let j = -1; j <= 2; j++) nhon(K, b, e, [o[0] * .8 + T[0] * j*.5, o[1] * .8 + T[1] * j*.5,.5],.16,.026, x, { n: 5, cong: [0,-.03,.03] }); for (let j = 0; j < 2; j++) tuft(K, b, cong(p, o, .12), [o[0] * .5 - T[0] * .8, o[1] * .5 - T[1] * .8,-.3],.26,.045, doi(x, 0x9affe0), { gl: .3, up: j }); }
      for (let i = -2; i <= 2; i++) tuft(K, D.B[0],[1.09,.66,-.4],[.7 + i*.12,-.35 + i*.35,-.5],.44 - abs(i)*.05,.065, doi(x, 0x9affe0), { gl: .35 }); const G = K.bone(core, [0, cy, -.36]), M = K.bone(core, [0,.2,0]); vg(K, G, [.5, .022, 28, 4], x, [0, cy, -.4], 0, .4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = [sin(a)*.5, cy + cos(a)*.5,-.4]; hat(K, G, p, [.085,.085,.05], i % 2 ? x : C(0x8affd8), { gl: .35 }); ve(K, G, [cong(p, [sin(a), cos(a), 0],-.08), cong(p, [sin(a + .5), cos(a + .5), 0],-.2), cong(p, [sin(a - .3), cos(a - .3), 0],-.26), cong(p, [sin(a), cos(a), 0],-.4)], [.014,.018,.016,.002], 4, 3, 0xc8fff0, TRON, .8); }
      const nc = K.bone(core, [0,.72,.85]); K.add(nc, BALL, (t, a, nn) => mix(0x4affc0, W, sm(-.4,.9, nn[1])), { k: KIM, gl: .75, p: [0,.72,.85], s: .11 }); for (let i = 0; i < 4; i++) ve(K, nc, [[cos(i * 1.57)*.09,.78,.83 + sin(i * 1.57)*.07],[cos(i * 1.57)*.1,.88,.8 + sin(i * 1.57)*.07],[0,1.0 + (i % 2)*.05,.76]], [.03,.035,.002], 5, 5, doi(x, 0x9affe0), TRON, .7); may(K, M, [[.5,.16,.15,.2],[-.5,.15,.12,.22],[.18,.12,.3,.2],[-.2,.12,.28,.19],[.76,.2,-.1,.14],[-.78,.2,-.08,.15]], C(0xd0f4e8));
      return t => { G.rotation.z = t*.4; nc.position.y = .72 - cy + sin(t * 2.2)*.05; M.position.x = sin(t*.7)*.05; };
    } });
  } },
];

export const HINH = { thuylinh, hoatinh, uhonphach, ngocthiem, kimthiem, luctrichu, nhamtri, thanhxa, banggiao, cotlong, thanhlong };
