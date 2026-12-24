// Vân Kiếm Lục — linh thú: nặn bằng ống uốn và khối cong, mỗi con gộp thành MỘT lưới có xương (một lệnh vẽ)
// Mọi khối đặt thẳng theo toạ độ cả con vật (mét, mặt nhìn về +z); xương chỉ là điểm xoay. Hình khối dựng một lần cho mỗi loài rồi dùng chung.
import * as THREE from 'three';
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const DA = 0, TRON = 6, KIM = 3, LONG = 5, VU = 7, VAY = 9; // loại chất liệu, xem bảng trong hero.js
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, gs = (x, s) => Math.exp(-x * x / (s * s));
const C = c => (c.isColor ? c : new THREE.Color(c)), mix = (a, b, k) => C(a).clone().lerp(C(b), k), dark = (c, k) => C(c).clone().multiplyScalar(k);
const CACHE = new Map();

// ---------- khối cơ bản ----------
const PR = {}, prim = (k, f) => PR[k] || (PR[k] = f());
const BALL = () => prim('b', () => new THREE.SphereGeometry(1, 14, 10)), BEAD = () => prim('d', () => new THREE.SphereGeometry(1, 8, 6)), OCT = () => prim('o', () => new THREE.OctahedronGeometry(1, 0));
const LENS = () => prim('l', () => new THREE.SphereGeometry(1, 12, 4, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2)); // nửa cầu úp ra trước, làm mắt
// ống uốn theo đường cong. r: bán kính dọc đường, mỗi mục là số hoặc [ngang, dọc]; face: hướng "ngang"; fur: độ xù
function loft(pts, r, { n = 10, m = 12, face = [1, 0, 0], fur = 0, seed = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), rc = new THREE.CatmullRomCurve3(r.map((q, i) => Array.isArray(q) ? new V3(q[0], q[1], i * 0.001) : new V3(q, q, i * 0.001))), pos = [], uv = [], idx = [], F = new V3(...face), S = new V3(), U = new V3(), T = new V3(), p = new V3(), q = new V3();
  for (let i = 0; i <= m; i++) {
    const k = i / m; c.getPoint(k, p); c.getTangent(k, T); rc.getPoint(k, q); S.copy(F).addScaledVector(T, -F.dot(T)).normalize(); U.crossVectors(T, S).normalize();
    for (let a = 0; a < n; a++) { const t = a / n * TAU, f = 1 + fur * Math.sin(k * 3.14) * ((a + i) % 2 ? 1 : -0.5) * (0.7 + 0.3 * Math.sin(a * 2.3 + i * 1.7 + seed)), x = Math.cos(t) * Math.max(1e-4, q.x) * f, y = Math.sin(t) * Math.max(1e-4, q.y) * f; pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y); uv.push(a / n, k); }
  }
  for (let i = 0; i < m; i++) for (let a = 0; a < n; a++) { const b = (a + 1) % n, o = i * n; idx.push(o + a, o + b, o + n + a, o + b, o + n + b, o + n + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// khối đầu: cầu bóp méo, có mõm nhô và má phồng. H = { w, h, d, sn: mõm dài, sw, sh: nửa bề rộng và cao mõm, sy: mõm thấp hơn tâm, ck: má }
function headP(H, x, y, z) {
  const m = sm(0.5, 0.96, z) * gs(y + 0.18, 0.62), q = 1 + (H.ck || 0) * gs(y + 0.3, 0.35) * gs(z - 0.25, 0.5), j = 1 - 0.18 * Math.max(0, -y);
  return [(x * H.w * q * j) * (1 - m) + x * H.sw * 2.2 * m, y * H.h * (1 - m) + (H.sy + y * H.sh * 1.6) * m, z * H.d + m * H.sn, m];
}
function headG(H, n = 20, r = 15) {
  const g = new THREE.SphereGeometry(1, n, r).rotateX(Math.PI / 2), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const q = headP(H, p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); u.setXY(i, 0, q[3]); }
  g.computeVertexNormals(); return g;
}
// mảng mai rùa: từ góc a0..a1 quanh trục và t0..t1 từ đỉnh xuống, viền vát
function plate(a0, a1, t0, t1, R, up = 0.035) {
  const n = 4, m = 3, pos = [], idx = [], gap = 0.012;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const e = i === 0 || i === n || j === 0 || j === m, k = e ? 1 : 1 + up / 0.42, a = a0 + gap / Math.max(0.2, Math.sin(t0 + (t1 - t0) * j / m)) + (a1 - a0 - 2 * gap / Math.max(0.2, Math.sin(t0 + (t1 - t0) * j / m))) * i / n, t = t0 + gap + (t1 - t0 - 2 * gap) * j / m; pos.push(Math.sin(t) * Math.sin(a) * R[0] * k, Math.cos(t) * R[1] * k, Math.sin(t) * Math.cos(a) * R[2] * k); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// lông vũ phẳng: gốc ở o, dài l theo hướng d, rộng w; up: hướng mặt trên
function feather(o, d, l, w, up = [0, 1, 0], bend = 0) {
  const O = new V3(...o), T = new V3(...d).normalize(), U = new V3(...up), S = new V3().crossVectors(T, U).normalize(), N = new V3().crossVectors(S, T), pos = [], uv = [], idx = [], K = [[0, 0.3], [0.3, 0.85], [0.68, 1], [0.9, 0.62], [1, 0.08]];
  K.forEach(([k, q], i) => { for (const s of [-1, 0, 1]) { const p = O.clone().addScaledVector(T, l * k).addScaledVector(S, s * w * q * 0.5).addScaledVector(N, (s ? 0 : w * 0.09) - bend * k * k); pos.push(p.x, p.y, p.z); uv.push(0, k); } if (i) for (const c of [0, 1]) { const a = (i - 1) * 3 + c; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- bộ gom khối ----------
class Kit {
  constructor(key, M, n = 0) { this.key = key; this.n = n; this.T = {}; this.M = M; this.geo = CACHE.get(key); this.bones = []; this.g = new THREE.Group(); this.v = 0; if (!this.geo) this.A = { P: [], N: [], C: [], U: [], I: [], W: [], X: [] }; }
  bone(parent, p) { const b = new THREE.Group(), q = parent?.at || [0, 0, 0]; b.at = p; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.i = this.bones.length; this.bones.push(b); (parent || this.g).add(b); return b; }
  get o() { return this.A ? this.A.I.length : 0; } // số chỉ mục đã có, để đánh dấu khoảng của từng khối
  // tô lại hình gốc: f(xương chính, vị trí, pháp tuyến) -> [màu, tỉ lệ pha, độ tự sáng] hoặc null
  nhuom(f) { const A = this.A; for (let i = 0; i < this.v; i++) { const j = i * 3, x = f(A.X[i * 4 + (A.W[i * 4 + 1] > 0.5 ? 1 : 0)], [A.P[j], A.P[j + 1], A.P[j + 2]], [A.N[j], A.N[j + 1], A.N[j + 2]]), k = Math.floor(A.U[i * 2]); if (!x || k === DA || k === TRON) continue; ['r', 'g', 'b'].forEach((c, q) => A.C[j + q] += (x[0][c] - A.C[j + q]) * x[1]); A.U[i * 2] = k + Math.max(A.U[i * 2] - k, x[2] * Math.min(1, x[1] * 2)); } }
  // f: hàm trả hình khối (chỉ gọi khi dựng lần đầu). col: màu hoặc hàm (k dọc dải, a quanh dải, pháp tuyến, vị trí). w: hàm vị trí -> [xương, xương, tỉ lệ xương hai]
  add(b, f, col, { k = LONG, gl = 0, p, s, r, w, ao = 1, keep } = {}) {
    if (this.geo) return; let g = f(); const own = !keep && !Object.values(PR).includes(g);
    if (p || s || r) { const m = new THREE.Matrix4().compose(new V3(...(p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), Array.isArray(s) ? new V3(...s) : new V3().setScalar(s ?? 1)); g = own ? g.applyMatrix4(m) : g.clone().applyMatrix4(m); }
    const A = this.A, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, fn = typeof col === 'function' ? col : null, c0 = fn ? null : C(col);
    for (let i = 0; i < n; i++) {
      const q = [P.getX(i), P.getY(i), P.getZ(i)], v = [N.getX(i), N.getY(i), N.getZ(i)], a = U ? U.getX(i) : 0, t = U ? U.getY(i) : 0, c = fn ? fn(t, a, v, q) : c0, e = ao && !gl ? 0.3 * sm(0.25, -0.95, v[1]) : 0; // bụng và mặt dưới tối, ngả lam: giữ khối cho con vật màu trắng ở mọi bậc hình
      A.P.push(...q); A.N.push(...v); A.C.push(c.r * (1 - e), c.g * (1 - e * 0.92), c.b * (1 - e * 0.7)); A.U.push(k + Math.min(0.95, gl), t);
      if (w) { const x = w(q, t); A.X.push(x[0].i, x[1].i, 0, 0); A.W.push(1 - x[2], x[2], 0, 0); } else { A.X.push(b.i, 0, 0, 0); A.W.push(1, 0, 0, 0); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) A.I.push(g.index.getX(i) + this.v); else for (let i = 0; i < n; i++) A.I.push(this.v + i);
    this.v += n; if (own) g.dispose();
  }
  end(o) {
    let g = this.geo;
    if (!g) {
      const A = this.A, f = (a, n) => new THREE.Float32BufferAttribute(a, n); g = new THREE.BufferGeometry(); g.setAttribute('position', f(A.P, 3)); g.setAttribute('normal', f(A.N, 3)); g.setAttribute('color', f(A.C, 3)); g.setAttribute('uv', f(A.U, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.X, 4)); g.setAttribute('skinWeight', f(A.W, 4));
      g.setIndex(A.I); g.computeBoundingSphere(); g.userData.lop = 1; CACHE.set(this.key, g); this.A = null;
    }
    const m = new THREE.SkinnedMesh(g, this.M.da({ side: THREE.DoubleSide })), M = this.M, off = M.dispose; this.g.add(m); this.g.updateMatrixWorld(true); const sk = new THREE.Skeleton(this.bones); m.bind(sk);
    m.boundingSphere = g.boundingSphere.clone(); m.boundingSphere.radius *= 1.6; // đuôi, cánh vung ra ngoài vẫn không bị cắt
    M.dispose = function () { off.call(this); sk.dispose(); };
    return { g: this.g, ...o };
  }
}
// mắt to có tròng, con ngươi và đốm sáng; P là điểm trên mặt, y: xoay ngang
function eye(K, b, P, r, yaw, iris, { gl = 0, pitch = -0.06, slit = 0 } = {}) {
  const s = Math.sign(P[0]) || 1, q = [pitch, yaw, 0], at = (dx, dy, dz) => { const c = Math.cos(yaw), n = Math.sin(yaw); return [P[0] + dx * c + dz * n, P[1] + dy, P[2] - dx * n + dz * c]; }, o = { k: TRON, ao: 0 };
  K.add(b, LENS, 0x140f16, { ...o, p: at(0, 0, 0), s: [r * 1.08, r * 1.2, r * 0.5], r: q });
  K.add(b, LENS, (t, a, n, p) => mix(dark(iris, 0.55), mix(iris, 0xffffff, 0.35), sm(P[1] + r * 0.5, P[1] - r * 0.9, p[1])), { ...o, gl, p: at(0, -r * 0.08, r * 0.1), s: [r * 0.88, r * 0.98, r * 0.48], r: q });
  K.add(b, LENS, 0x0a080c, { ...o, p: at(0, 0, r * 0.2), s: [r * (slit ? 0.2 : 0.48), r * 0.66, r * 0.42], r: q });
  K.add(b, BEAD, 0xffffff, { ...o, gl: 0.5, p: at(-r * 0.28 * s, r * 0.42, r * 0.52), s: r * 0.24 });
}
// chùm lông nhọn từ o về hướng d
const tuft = (K, b, o, d, l, w, c, x = {}) => K.add(b, () => loft([o, [o[0] + d[0] * l * 0.5, o[1] + d[1] * l * 0.5 + (x.up || 0) * l * 0.1, o[2] + d[2] * l * 0.5], [o[0] + d[0] * l, o[1] + d[1] * l, o[2] + d[2] * l]], [[w * 0.8, w * 0.5], [w, w * 0.55], [w * 0.05, w * 0.05]], { n: 6, m: 4 }), c, x);
const flame = (K, b, o, l, w, back = 0.5, gl = 0.75) => K.add(b, () => loft([o, [o[0], o[1] + l * 0.4, o[2] - l * back * 0.2], [o[0] + w * 0.25, o[1] + l * 0.75, o[2] - l * back * 0.8], [o[0], o[1] + l, o[2] - l * back]], [w * 0.6, w, w * 0.55, 0.002], { n: 6, m: 6 }), t => mix(0xffe07a, 0xf0481a, sm(0.1, 0.9, t)), { k: TRON, gl });

// ======================================================================
// LỚN LÊN THEO BẬC: 9 bậc gom thành 5 nấc hình (0: E D · 1: C B · 2: A S · 3: SR SSR · 4: UR)
// Nấc 0 là hình gốc. Các nấc sau chỉ thêm khối vào xương sẵn có, nên vẫn một lưới, một lệnh vẽ và không đổi dáng đi.
// Mọi hàm lon* chỉ chạy lúc dựng khối lần đầu (K.A còn), vì chúng dò bề mặt của hình gốc để đặt khối cho khít.
// ======================================================================
const NAC = [0, 0, 1, 1, 2, 2, 3, 3, 4], nacOf = bac => NAC[bac] ?? 0;
const cong = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], chuan = d => { const l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; }, cheo = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const huong = (from, d) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(...from), new V3(...chuan(d)))); return [e.x, e.y, e.z]; };
/** màu theo loài: E là màu linh khí, kl là màu kim loại viền (bạc rồi vàng), men là mặt giáp */
function sac(L, n) {
  const a = {}, b = {}, E = C(L.glow || L.acc).clone(), q = {}; E.getHSL(a); C(L.body).getHSL(b); C(L.acc).getHSL(q);
  if (L.glow && q.s > 0.45 && q.l < 0.9 && b.s > 0.2 && Math.abs(a.h - b.h) < 0.06 && Math.abs(q.h - b.h) > Math.abs(a.h - b.h)) Object.assign(a, q); // linh khí trùng màu lông thì lấy màu điểm, để sừng và giáp nổi lên
  if (a.s < 0.2 || a.l > 0.97) { a.h = b.s > 0.2 ? b.h : 0.57; a.s = 0.55; }
  E.setHSL(a.h, Math.max(0.62, a.s), cl(a.l, 0.5, 0.6));
  const kl = C(n >= 3 ? 0xf2c04a : 0xc4d0da), men = new THREE.Color().setHSL(a.h, 0.5, n >= 3 ? 0.24 : 0.32); return { E, kl, men, sang: mix(E, 0xffffff, 0.38) };
}
// dò từ điểm o bên trong ra theo hướng d, trả về điểm xa nhất chạm mặt lưới trong khoảng chỉ mục rg
function cham(K, o, d, rg) {
  const { P, I } = K.A, [dx, dy, dz] = d = chuan(d); let far = -1;
  for (let i = rg[0]; i < rg[1]; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
    const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-10) continue;
    const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det; if (t > far) far = t;
  }
  return far > 0 ? cong(o, d, far) : null;
}
const tua = (K, b, o, d, l, w, c, x) => { d = chuan(d); K.add(b, () => loft([cong(o, d, -w * 0.5), cong(o, d, l * 0.45), cong([o[0], o[1] - l * 0.06, o[2]], d, l)], [[w * 0.7, w * 0.45], [w, w * 0.5], 0.002], { n: 5, m: 3 }), c, x); }; // chùm lông gọn
// sừng cong từ hướng a sang hướng b
function sung(K, b, o, d0, d1, l, w, n, S) {
  d0 = chuan(d0); d1 = chuan(d1); const p1 = cong(o, d0, l * 0.36), p2 = cong(p1, chuan([d0[0] + d1[0], d0[1] + d1[1], d0[2] + d1[2]]), l * 0.34), gocs = n >= 4 ? C(0xe8b23c) : mix(S.men, S.E, 0.25);
  K.add(b, () => loft([cong(o, d0, -w * 0.9), o, p1, p2, cong(p2, d1, l * 0.34)], [w * 1.05, w, w * 0.78, w * 0.46, 0.002], { n: 6, m: 8, fur: 0.1 }), t => mix(gocs, mix(S.sang, 0xfff6dc, 0.3), sm(0.25, 0.95, t)), { k: KIM, gl: n >= 3 ? 0.22 : 0.08 });
}
// viên ngọc dẹt có đế kim loại, nằm trên mặt da theo pháp tuyến d
function ngoc(K, b, p, d, r, S, tall = 1.35) {
  const q = huong([0, 0, 1], d); K.add(b, OCT, S.kl, { k: KIM, p, r: q, s: [r * 1.45, r * tall * 1.4, r * 0.42] }); K.add(b, OCT, S.E, { k: KIM, gl: 0.55, p: cong(p, chuan(d), r * 0.22), r: q, s: [r, r * tall, r * 0.62] });
}
// tinh thể mọc từ p theo hướng d
const tinh = (K, b, p, d, l, w, S, gl = 0.28) => { d = chuan(d); K.add(b, OCT, (t, a, nn, q) => mix(dark(S.E, 0.8), S.sang, sm(0, l, (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2])), { k: KIM, gl, p: cong(p, d, l * 0.36), s: [w, l * 0.64, w], r: huong([0, 1, 0], d) }); };
// miếng giáp ôm sát thân: dò lưới quanh tâm c, giữa hướng f, cao theo u; có viền kim loại nổi
const LUOI = [0, 0.1, 0.18, 0.5, 0.82, 0.9, 1], NOI = [0.002, 0.02, 0.013, 0.018, 0.013, 0.02, 0.002];
function giap(K, b, c, f, u, A, B, rg, S, { vat = 0.5, day = 1, w } = {}) {
  f = chuan(f); u = chuan(u); const s = cheo(u, f), G = [], D = []; let tong = 0, dem = 0;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const v = LUOI[j], bb = B[0] + (B[1] - B[0]) * v, h = 1 - vat * (1 - v) * (1 - v), aa = (LUOI[i] * 2 - 1) * A * h, d = chuan([0, 1, 2].map(k => (f[k] * Math.cos(aa) + s[k] * Math.sin(aa)) * Math.cos(bb) + u[k] * Math.sin(bb))), p = cham(K, c, d, rg), l = p ? Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) : 0; D.push(d); G.push(l); if (l) { tong += l; dem++; } }
  if (dem < 25) return; const tb = tong / dem; // tia trượt ra ngoài hoặc vướng khối khác thì lấy bán kính trung bình cho mặt giáp phẳng phiu
  for (let i = 0; i < 49; i++) G[i] = cl(G[i] || tb, tb * 0.72, tb * 1.32);
  K.add(b, () => {
    const pos = [], uv = [], idx = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const k = j * 7 + i, e = Math.min(NOI[i], NOI[j]) + (i > 1 && i < 5 && j > 1 && j < 5 ? 0 : i === 1 || i === 5 || j === 1 || j === 5 ? 0.003 : 0); const p = cong(c, D[k], G[k] + (e - 0.004) * day + (i % 6 && j % 6 ? 0.004 : 0)); pos.push(...p); uv.push(LUOI[i], LUOI[j]); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const o = j * 7 + i; idx.push(o, o + 1, o + 7, o + 1, o + 8, o + 7); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, (t, a) => Math.min(t, a, 1 - t, 1 - a) < 0.15 ? S.kl : mix(S.men, S.E, 0.04 + 0.26 * t), { k: KIM, w });
}
// vòng ôm quanh c, mặt phẳng vòng vuông góc với trục ax
function vong(K, b, c, ax, rg, r, S, w) {
  ax = chuan(ax); const x = chuan(cheo(Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ax)), y = cheo(ax, x), P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = [0, 1, 2].map(k => x[k] * Math.cos(a) + y[k] * Math.sin(a)), p = cham(K, c, d, rg); if (p) P.push(cong(p, d, r * 0.4)); }
  if (P.length < 8) return; P.push(P[0]); K.add(b, () => loft(P, P.map(() => r), { n: 4, m: 15, face: ax }), S.kl, { k: KIM, w });
}
const dai = (K, b, p, r, h, S, q) => K.add(b, () => new THREE.CylinderGeometry(r, r * 1.08, h, 8, 1, true), (t, a, n) => S.kl, { k: KIM, p, r: q }); // vòng chân
// vân sáng: nét cong nổi trên da qua các hướng dò
function van(K, b, c, ds, r, rg, S) { const P = ds.map(d => cham(K, c, d, rg)).filter(Boolean); if (P.length > 2) K.add(b, () => loft(P.map((p, i) => cong(p, chuan(ds[i]), r * 0.25)), P.map((_, i) => i === 0 || i === P.length - 1 ? 0.001 : r), { n: 4, m: 6 }), S.E, { k: TRON, gl: 0.6 }); }
// cánh ánh sáng của nấc UR: chùm lông dài tỏa từ o
function canh(K, b, o, s, l, w, m, S, up = 0.9) { for (let i = 0; i < m; i++) { const k = i / (m - 1); K.add(b, () => feather(cong(o, [0, -1, -1], k * w * 0.5), [s * (0.55 + 0.25 * k), up * (1 - k * 0.85), -0.62 - k * 0.35], l * (1 - 0.42 * k), w, [s * 0.4, 0.6, 0.6], 0.05 * l), t => mix(mix(S.kl, S.E, sm(0, 0.35, t)), S.sang, sm(0.55, 1, t)), { k: VU, gl: 0.42, ao: 0 }); } }
// mũ miện: hàng tinh thể xòe trên trán
function mien(K, b, c, R, n, rg, S, l, zf = 0.55) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, d = [u * R, 1 - Math.abs(u) * 0.25, zf], p = cham(K, c, d, rg); if (p) { tinh(K, b, p, [u * 0.6, 1, 0.12], l * (1 - Math.abs(u) * 0.4), l * 0.17, S, 0.45); if (n > 3) K.add(b, OCT, S.kl, { k: KIM, p, s: l * 0.16 }); } } }

function lonQuad(K, n, L, o) {
  const { T, B, Y, LZ, HP, H, head, root, legs, tails, legH, z, col, lw, er } = o, S = sac(L, n), A0 = [0, K.o], RT = K.T.than, RD = K.T.dau, hs = [0, 0.8, 1, 1.2, 1.42][n], kh = H.h / 0.18;
  // chân và đuôi ngả dần sang màu linh khí
  const lo = new Set(legs.map(l => l.lo.i)), du = new Set(tails.map(t => t.b[2].i));
  K.nhuom((b, p) => lo.has(b) ? [S.E, sm(legH * 0.42, 0.02, p[1]) * [0, 0.25, 0.4, 0.5, 0.6][n], n >= 3 ? 0.12 : 0] : du.has(b) ? [S.E, [0, 0.4, 0.5, 0.6, 0.7][n], [0, 0, 0.08, 0.16, 0.24][n]] : null);
  // sừng: mỗi loài một kiểu [lệch ngang, ra trước, hướng gốc, hướng ngọn, dài, to]
  const SU = { tho: [0, 0.42, [0, 0.85, 0.5], [0, 1, 0.15], 0.27, 0.026], ho: [0.3, 0.25, [0.3, 0.9, -0.1], [-0.15, 1, -0.25], 0.23, 0.017], lang: [0.32, 0.05, [0.35, 0.8, -0.35], [0.2, 0.45, -0.9], 0.31, 0.027], cho: [0.3, 0.3, [0.35, 1, 0.1], [0.05, 0.9, 0.45], 0.2, 0.026], meo: [0.28, 0.2, [0.3, 1, -0.1], [-0.2, 0.9, 0.3], 0.18, 0.018], bao: [0.34, 0.1, [0.5, 0.8, -0.25], [0.05, 1, -0.35], 0.27, 0.028], gau: [0.62, 0.05, [1, 0.55, -0.25], [0.35, 0.1, 1], 0.34, 0.045], su: [0.36, 0.25, [0.4, 1, -0.05], [0.1, 0.75, -0.7], 0.36, 0.032], loc: [0.3, 0.45, [0.35, 0.7, 0.55], [0.1, 1, 0.2], 0.2, 0.015], lan: [0.7, -0.1, [0.8, 0.5, -0.45], [0.25, 0.8, -0.6], 0.32, 0.024], quy: [0.5, 0.1, [0.6, 0.8, -0.3], [0.3, 0.5, -0.8], 0.22, 0.024] }[T];
  if (T === 'quy' || !SU[0]) { const p = cham(K, HP, T === 'quy' ? [0, 0.6, 1] : [0, 1, SU[1]], RD); if (p) sung(K, head, p, T === 'quy' ? [0, 0.8, 0.5] : SU[2], T === 'quy' ? [0, 1, -0.1] : SU[3], (T === 'quy' ? 0.13 : SU[4]) * hs, 0.026 * (0.8 + 0.1 * n), n, S); }
  if (SU[0] && (T !== 'quy' || n > 1)) for (const s of [-1, 1]) { const q = p => [p[0] * s, p[1], p[2]], p = cham(K, HP, [SU[0] * s, 1, SU[1]], RD); if (!p) continue; sung(K, head, p, q(SU[2]), q(SU[3]), SU[4] * hs * kh, SU[5] * (0.8 + 0.1 * n) * kh, n, S); if (n >= 3 && SU[4] > 0.25) sung(K, head, cong(p, chuan(q(SU[2])), SU[4] * hs * 0.3), q([0.7, 0.7, 0.2]), q([0.2, 1, 0.1]), SU[4] * 0.42 * hs, SU[5] * 0.55, n, S); } // từ SR sừng chẻ nhánh
  { const p = cham(K, HP, [0, 0.62, 0.8], RD); if (p) ngoc(K, head, p, [0, 0.62, 0.8], (0.022 + 0.004 * n) * kh, S); }
  if (n >= 4) mien(K, head, HP, 0.6, 5, RD, S, 0.13 * kh, 0.45);
  // bờm dọc gáy
  if (T === 'su') { if (n >= 2) for (let i = 0; i < 13; i++) { const a = (i + 0.25) / 13 * TAU, d = 0.24; tua(K, root, [HP[0] + Math.sin(a) * d, HP[1] + Math.cos(a) * d * 0.9 - 0.02, HP[2] - 0.24], [Math.sin(a) * 0.8, Math.cos(a) * 0.75 - 0.15, -0.6], 0.27 + 0.03 * n, 0.07, t => mix(dark(L.mane, 0.7), S.E, sm(0.35, 1, t)), { gl: n >= 3 ? 0.12 : 0 }); } }
  else if (T !== 'quy') {
    const m = [0, 6, 7, 8, 9][n], l = [0, 0.19, 0.22, 0.25, 0.28][n] * (T === 'tho' ? 0.8 : 1), a = [0, HP[1] - 0.02, HP[2] - 0.07], b = [0, Y, LZ * (n > 2 ? 0.15 : 0.45)];
    for (let i = 0; i < m; i++) { const k = i / (m - 1), c = [0, a[1] + (b[1] - a[1]) * Math.pow(k, 0.8), a[2] + (b[2] - a[2]) * k], sd = i % 2 ? 0.28 : -0.28, p = cham(K, c, [sd, 1, -0.25], k < 0.2 ? [RD[0], RD[1]] : [RT[0], RD[1]]); if (p) tua(K, k < 0.3 ? head : root, p, [sd * 1.1, 0.62, -0.9], l * (1.05 - 0.35 * k), l * 0.27, t => mix(dark(col, 0.72), S.E, sm(0.05, 0.6, t)), { gl: n >= 3 ? 0.18 : 0.06 }); }
  }
  // vân sáng bên sườn
  if (n >= 2 && T !== 'quy') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const zz = 0.12 - i * 0.13, c = [0, Y, zz * z]; van(K, root, c, [[s, 0.75, 0.25], [s, 0.3, 0], [s, -0.05, 0.12], [s * 0.9, -0.4, -0.12]], 0.013, RT, S); }
  // giáp vai, giáp hông, giáp lưng, vòng cổ
  if (n >= 2 && T !== 'quy') { for (const l of legs) if (l.f || (n >= 3 && T !== 'tho')) giap(K, l.u, [l.u.at[0] * 0.35, l.u.at[1] - 0.01, l.u.at[2]], [Math.sign(l.x), 0.12, l.f ? 0.1 : -0.1], [0, 1, 0], l.f ? 0.72 : 0.62, [-0.62, 0.55], K.T.chanThan, S); }
  if (n >= 2) { const c = [0, Y + B.nu * z * 0.66, LZ + B.nf * z * 0.62], ax = [0, B.nu + 0.06, B.nf + 0.03]; if (T !== 'su') { vong(K, root, c, ax, RT, 0.017 + 0.002 * n, S, () => [root, head, 0.35]); } const p = cham(K, c, [0, -0.35, 1], T === 'su' ? A0 : RT); if (p) ngoc(K, root, cong(p, [0, -0.6, 0.6], 0.03), [0, -0.1, 1], 0.03 + 0.005 * n, S); }
  if (n >= 3 && T !== 'quy') for (let i = 0; i < 2; i++) giap(K, root, [0, Y, LZ * (0.3 - i * 0.66)], [0, 1, 0], [0, 0, 1], 0.95, [-0.42, 0.42], RT, S, { vat: 0.25 });
  if (n >= 3) for (const l of legs) { const q = [l.lo.at[0], legH * (l.f ? 0.3 : 0.38) + 0.015, l.u.at[2] + (l.f ? 0 : -0.04)]; dai(K, l.lo, q, 0.056 * lw * (T === 'quy' ? 1.18 : 1) + 0.006, 0.045, S); }
  // tinh thể sống lưng, mai rùa
  if (T === 'quy') { const m = [0, 3, 6, 9, 12][n], c = [0, Y, -0.05]; for (let i = 0; i < m; i++) { const a = i * 2.4 + 0.5, r = i ? 0.32 + 0.6 * Math.sqrt(i / 12) : 0, d = [Math.sin(a) * r, 1, Math.cos(a) * r], p = cham(K, c, d, K.T.mai); if (p) tinh(K, root, p, [d[0] * 0.8, 1, d[2] * 0.8], (i ? 0.13 : 0.2) * (0.75 + 0.22 * n), 0.03 + 0.006 * n, S); }
    if (n >= 2) for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, d = [Math.sin(a), 0.05, Math.cos(a)], p = cham(K, c, d, K.T.mai); if (p && !(d[2] > 0.8)) K.add(root, OCT, S.kl, { k: KIM, p: cong(p, d, 0.02), s: [0.032, 0.05 + 0.014 * n, 0.032], r: huong([0, 1, 0], [d[0], 0.25, d[2]]) }); } if (n >= 3) giap(K, head, HP, [0, 1, 0.1], [0, 0, 1], 0.8, [-0.7, 0.35], RD, S, { vat: 0.3 }); }
  else if (n >= (L.flame || L.leafy ? 3 : 2)) { const m = [0, 0, 3, 5, 6][n]; for (let i = 0; i < m; i++) { const k = i / (m - 1), c = [0, Y, LZ * (0.42 - k * 1.15)], p = cham(K, c, [0, 1, 0], RT); if (p) tinh(K, root, cong(p, [0, 1, 0], n >= 3 ? 0.012 : 0), [0, 1, -0.55], (0.13 + 0.03 * n) * (0.65 + 0.5 * Math.sin(k * 2.6 + 0.35)), 0.022 + 0.004 * n, S); } }
  // chót đuôi
  if (n >= 3 && tails.length < 5) for (const t of tails) { const nf = tails.length > 1 ? 2 : 4, q = t.tip; if (T === 'quy' || T === 'tho' || T === 'gau' || T === 'loc') { if (T === 'quy') tinh(K, t.b[2], q, [0, 0.2, -1], 0.2, 0.035, S); continue; } for (let i = 0; i < nf; i++) { const a = nf > 1 ? (i / (nf - 1) - 0.5) * 1.5 : 0; K.add(t.b[2], () => feather(cong(q, [0, 1, -0.3], -0.06), [Math.sin(a) * 0.9 + t.u * 0.4, 0.75, -0.6 * Math.cos(a)], 0.17 + 0.03 * n, 0.07, [0, 0.4, 1], 0.03), k => mix(S.E, S.sang, k), { k: VU, gl: 0.35, ao: 0 }); } }
  if (n >= 4) for (const s of [-1, 1]) { const c = [0, Y + (T === 'quy' ? 0.05 : 0.02), LZ * (T === 'quy' ? 0.3 : 0.55)], p = cham(K, c, [s, 0.85, -0.1], T === 'quy' ? K.T.mai : RT); if (p) canh(K, root, p, s, (T === 'tho' ? 0.44 : 0.62) * z, 0.13, 6, S); }
}

function lonFlyer(K, n, L, o) {
  const { ph, pt, ra, Y, w, HP, hr, fly, head, wings, tails, S: W, x0 } = o, S = sac(L, n), all = [0, K.o], RT = K.T.than, RD = K.T.dau, cu = [0, 1, 1.25, 1.5, 1.8][n], b2 = new Set(wings.map(v => v.b2.i)), xa = x0 + W.a + W.b;
  K.nhuom((b, p) => b2.has(b) ? [S.E, sm(xa * 0.72, xa * 1.35, Math.hypot(p[0], p[2] * 0.6)) * [0, 0.6, 0.72, 0.82, 0.92][n], [0, 0.06, 0.12, 0.2, 0.28][n]] : null);
  { const d = [0, 0.7, 0.75], p = cham(K, HP, d, RD); if (p) ngoc(K, head, p, d, 0.012 + 0.003 * n, S); }
  for (let i = 0, m = n > 1 ? 5 : 3; i < m; i++) { const u = i - (m - 1) / 2; K.add(head, () => feather([u * 0.018, HP[1] + hr * 0.7, HP[2] - 0.045], [u * 0.2, ph ? 0.75 : 0.55, -0.9], (0.19 - Math.abs(u) * 0.025) * cu, 0.05, [0, 1, 0.3], -0.03), t => mix(L.body, S.E, sm(0.1, 0.7, t)), { k: VU, gl: 0.1 + 0.07 * n }); } // mào dài thêm
  for (const v of wings) {
    const { s, arm, b1 } = v; if (n >= 2) for (let i = 0; i < 3; i++) { const q = arm(0.78 + i * 0.1), a = 0.75 - i * 0.34 + (W.sp < 0.6 ? 0.3 : 0); K.add(v.b2, () => feather([q[0], q[1] - 0.02, q[2]], [s * Math.cos(a), 0, -Math.sin(a)], W.l * (1.15 + 0.05 * n), W.w * 0.62, [0, 1, 0], -0.05), t => mix(L.body, S.E, sm(0.15, 0.6, t)), { k: VU, gl: 0.12 + 0.05 * n }); } // lông cánh đầu dài
    if (n >= 2) for (let i = 0; i < 4; i++) { const q = arm(0.06 + i * 0.13); K.add(b1, () => feather([q[0], q[1] + 0.032 - i * 0.002, q[2] + 0.045], [s * 0.75, -0.02, -0.65], W.l * 0.27, W.w * 0.95, [0, 1, 0], 0.01), t => t < 0.35 || t > 0.8 ? S.kl : mix(S.men, S.E, 0.25), { k: KIM }); } // giáp cánh
    if (n >= 3) { const q = arm(0.5); tinh(K, v.b2, [q[0], q[1] + 0.02, q[2] + 0.03], [s * 0.25, 0.45, 0.8], 0.13 + 0.02 * n, 0.024, S); const p = cham(K, HP, [s * 0.5, 0.9, -0.1], RD); if (p) sung(K, head, p, [s * 0.5, 0.7, -0.5], [s * 0.1, 0.8, -0.6], hr * (n >= 4 ? 2.9 : 2), hr * 0.17, n, S); }
    if (n >= 4) for (let i = 0; i < 6; i++) { const k = i / 5, q = arm(0.1 + k * 0.38); K.add(b1, () => feather([q[0], q[1] - 0.05, q[2] - 0.05], [s * (0.35 + k * 0.6), -0.12, -1 + k * 0.45], W.l * (1.25 + 0.15 * k), W.w * 0.75, [0, 1, 0], 0.06), t => mix(mix(S.kl, S.E, sm(0, 0.35, t)), S.sang, sm(0.5, 1, t)), { k: VU, gl: 0.4, ao: 0 }); } // tầng cánh sáng thứ hai
  }
  if (n >= 2) { const c = [0, Y + 0.05, 0.24], p = cham(K, c, [0, -0.45, 1], RT); if (p) ngoc(K, fly, p, [0, -0.3, 1], 0.022 + 0.004 * n, S); }
  if (n >= 3) { giap(K, fly, [0, Y, 0.06], [0, -0.75, 0.65], [0, 0.65, 0.75], 0.85, [-0.65, 0.5], RT, S, { day: 0.8 }); for (let i = 0; i < n; i++) { const p = cham(K, [0, Y, 0.16 - i * 0.12], [0, 1, 0], RT); if (p) tinh(K, fly, p, [0, 1, -0.6], 0.2 - i * 0.015, 0.027, S); } }
  if (ph || pt) { if (n >= 2) for (const x of tails) if (x.e) tinh(K, x.o, x.e, [0, 0.1, -1], 0.07 + 0.03 * n, 0.018 + 0.004 * n, S); }
  else if (n >= 2) for (const x of [tails[0], tails.at(-1)]) { const s = Math.sign(x.u); for (let i = 0; i < n - 1; i++) K.add(x.o, () => feather([s * 0.03, Y + 0.03, -0.32], [s * (0.18 + i * 0.2), 0.05, -1], 0.66 + 0.13 * n - i * 0.14, 0.075, [0, 1, 0], 0.06), t => mix(L.body, S.E, sm(0.15, 0.6, t)), { k: VU, gl: 0.1 + 0.06 * n }); } // dải đuôi
  if (n >= 4) mien(K, head, HP, 0.6, 5, RD, S, hr * 0.95, 0.3);
}

function lonBug(K, n, L, o) {
  const { bf, Y, HP, fly, head, wings, fan } = o, S = sac(L, n), RT = K.T.than;
  K.nhuom((b, p) => wings.some(w => w.i === b) ? [S.E, sm(0.45, 1.0, Math.hypot(p[0], p[2])) * 0.14 * n, 0.12 + 0.05 * n] : null);
  ngoc(K, head, [0, HP[1] + 0.07, HP[2] + 0.078], [0, 0.6, 0.8], 0.016 + 0.003 * n, S);
  for (const s of [-1, 1]) {
    const b = wings[s < 0 ? 0 : 1]; sung(K, head, [s * 0.05, HP[1] + 0.09, HP[2] - 0.01], [s * 0.5, 0.9, -0.1], [s * 0.1, 0.7, 0.7], 0.1 + 0.035 * n, 0.012 + 0.002 * n, n, S);
    for (let i = 0; i < n + 1; i++) { const q = 0.86 - i * 0.17, a = bf ? -0.12 + 1.12 * q : -0.32 + 0.5 * q, r = bf ? 0.95 * (0.68 + 0.34 * Math.sin(q * 2.6 + 0.2)) : 0.8 * Math.sqrt(Math.sin(q * Math.PI)); // nằm sát mép cánh
      K.add(b, OCT, S.sang, { k: KIM, gl: 0.5, p: [s * Math.cos(a) * r, Y + 0.085, 0.12 + Math.sin(a) * r], s: [0.03, 0.014, 0.03] }); } // ngọc trên cánh
    if (n >= 2) for (let i = 0; i < n; i++) K.add(fly, () => feather([s * 0.03, Y - 0.02, bf ? -0.36 : -0.42], [s * (0.16 + i * 0.22), -0.1, -1], 0.62 - i * 0.12, 0.05, [0, 1, 0], 0.1), t => mix(L.acc, S.sang, t), { k: VU, gl: 0.3, ao: 0 }); // dải lụa đuôi
    if (n >= 3) { const q = fan(s, Y + 0.12, 0.13, k => 0.5 * Math.pow(Math.sin(0.2 + k * 2.7), 0.6) * (n >= 4 ? 1.35 : 1), 0.35, 1.35); K.add(b, q.f, (t) => mix(S.E, t > 0.75 ? S.kl : S.sang, sm(0.5, 1, t)), { k: TRON, gl: 0.3, ao: 0 }); } // đôi cánh thứ ba
    if (n >= 4) for (let i = 0; i < 3; i++) K.add(b, () => feather([s * 0.06, Y + 0.06, -0.02 - i * 0.04], [s * (0.8 - i * 0.22), 0.1, -0.75 - i * 0.2], 0.95 - i * 0.12, 0.08, [0, 1, 0], 0.05), t => mix(S.kl, S.sang, sm(0.1, 0.6, t)), { k: VU, gl: 0.4, ao: 0 });
  }
  if (n >= 2) giap(K, fly, [0, Y, 0.1], [0, 1, 0], [0, 0, 1], 1.0, [-0.75, 0.75], RT, S, { day: 0.7, vat: 0.2 });
  if (n >= 3) for (let i = 0; i < n - 1; i++) vong(K, fly, [0, Y - 0.02, -0.17 - i * 0.09], [0, 0, 1], RT, 0.011, S);
  if (n >= 4) for (let i = -1; i <= 1; i++) tinh(K, head, [i * 0.045, HP[1] + 0.095, HP[2] + 0.01], [i * 0.5, 1, 0.1], 0.13 - Math.abs(i) * 0.03, 0.018, S);
}

function lonBlob(K, n, L, o) {
  const { Y, core, body, ex, mat } = o, S = sac(L, n), R = K.T.than, g = L.ghost, c = [0, Y + (g ? 0.08 : 0), 0], xoay = ex.find(x => x.vong)?.b || core;
  K.nhuom((b, p) => [S.E, sm(Y - 0.1, Y - (g ? 0.8 : 0.42), p[1]) * 0.12 * n, 0]);
  { const d = [0, 0.72, 0.8], p = cham(K, c, d, R); if (p) ngoc(K, body, p, d, 0.028 + 0.005 * n, S); }
  for (const s of [-1, 1]) {
    { const p = cham(K, c, [s * 0.62, 1, 0.1], R); if (p) sung(K, body, p, [s * 0.75, 0.8, -0.05], [s * 0.05, 1, -0.1], 0.17 + 0.05 * n, 0.03 + 0.004 * n, n, S); }
    if (n >= 2) for (let i = 0; i < 2; i++) { const d = [s, 0.12 - i * 0.28, -0.25], p = cham(K, c, d, R); if (p) K.add(body, () => feather(cong(p, chuan(d), -0.02), [s, 0.35 - i * 0.3, -0.45], 0.2 + 0.03 * n - i * 0.03, 0.1, [0, 1, 0.2], 0.04), t => mix(L.body, S.E, sm(0.2, 0.9, t)), { k: VU, gl: 0.2 }); } // vây hai bên
    if (n >= 3) giap(K, body, c, [s, 0.5, -0.35], [0, 1, 0], 0.62, [-0.42, 0.42], R, S);
    if (n >= 4) { const p = cham(K, c, [s * 0.7, 0.5, -0.7], R); if (p) canh(K, body, p, s, 0.66, 0.15, 5, S); }
  }
  if (n >= 2) { const y = Y - (g ? 0.28 : 0.2), m = 7; for (let i = 0; i < m; i++) { const a = (i + 0.5) / m * TAU, d = [Math.sin(a), 0, Math.cos(a)], p = cham(K, [0, y, 0], d, R); if (p) K.add(body, () => feather(cong(p, d, -0.01), [d[0] * 0.8, g ? -0.9 : -0.35, d[2] * 0.8], 0.13 + 0.02 * n, 0.12, [d[0], 0.6, d[2]], 0.03), t => mix(S.men, S.E, sm(0, 0.8, t)), { k: VU, gl: 0.12 }); } vong(K, body, [0, y, 0], [0, 1, 0], R, 0.014 + 0.002 * n, S); } // đài hoa và đai
  if (n >= 3) for (let i = 0, m = n + 1; i < m; i++) { const a = (i + 0.5) / m * TAU, r = 0.68; tinh(K, xoay, [Math.sin(a) * r, Y - 0.05 + (i % 2) * 0.1, Math.cos(a) * r], [0, 1, 0], 0.17, 0.028, S, 0.5); }
  if (n >= 4) mien(K, body, c, 0.36, 3, R, S, 0.19, 0.42);
}

function lonToad(K, n, L, o) {
  const { Y, body } = o, S = sac(L, n), R = K.T.than, c = [0, Y + 0.02, -0.05];
  K.nhuom((b, p) => [S.E, sm(0.14, 0.02, p[1]) * 0.14 * n, 0]);
  { const p = cham(K, [0, Y + 0.05, 0.2], [0, 1, 0.55], R); if (p) ngoc(K, body, p, [0, 1, 0.55], 0.026 + 0.004 * n, S); }
  for (const s of [-1, 1]) {
    sung(K, body, [s * 0.225, Y + 0.4, 0.2], [s * 0.45, 0.9, -0.4], [s * 0.05, 0.8, -0.7], 0.1 + 0.055 * n, 0.024 + 0.004 * n, n, S);
    if (n >= 2) { for (let i = 0; i < 3; i++) van(K, body, [0, Y, 0.2 - i * 0.1], [[s * 0.35, 1, 0], [s * 0.7, 0.9, 0.1], [s, 0.7, 0], [s, 0.4, -0.1]], 0.012, R, S); }
    if (n >= 3) dai(K, body, [s * 0.345, 0.1, 0.352], 0.064, 0.05, S);
    if (n >= 4) { const p = cham(K, c, [s * 0.75, 0.8, -0.3], R); if (p) canh(K, body, p, s, 0.6, 0.13, 6, S, 1); }
  }
  for (let i = 0, m = [0, 3, 5, 9, 11][n]; i < m; i++) { const a = i * 2.4, r = i ? 0.25 + 0.4 * Math.sqrt(i / 11) : 0, d = [Math.cos(a) * r, 1, Math.sin(a) * r - 0.35], p = cham(K, c, d, R); if (p) tinh(K, body, p, [d[0], 1, d[2] - 0.1], (i ? 0.13 : 0.2) + 0.022 * n, 0.026 + 0.005 * n, S); }
  if (n >= 2) for (const s of [-1, 1]) giap(K, body, [0, Y, -0.12], [s, 0.75, -0.1], [-s * 0.75, 1, 0], 0.62 + 0.04 * n, [-0.42, 0.34], R, S, { vat: 0.25 });
  if (n >= 4) mien(K, body, [0, Y + 0.05, 0.16], 0.24, 3, R, S, 0.17, 0.3);
}

function lonBiped(K, n, L, o) {
  const { tree, HY, chest, head, hips, arms, legs } = o, S = sac(L, n), R = K.T.than, A = [0, K.o], hc = tree ? [0, HY + 0.93, -0.02] : [0, HY + 0.92, 0.12], RD = K.T.dau;
  K.nhuom((b, p) => arms.some(a => a.i === b) ? [S.E, sm(HY + 0.3, HY - 0.1, p[1]) * 0.12 * n, n >= 3 ? 0.08 : 0] : legs.some(a => a.i === b) ? [S.E, sm(HY * 0.5, 0, p[1]) * 0.12 * n, 0] : null);
  if (tree) ngoc(K, head, [0, HY + 0.765, 0.232], [0, 0.1, 1], 0.022 + 0.004 * n, S); else { const p = cham(K, hc, [0, 0.75, 0.75], RD); if (p) ngoc(K, head, p, [0, 0.6, 0.8], 0.02 + 0.004 * n, S); }
  for (const s of [-1, 1]) {
    const arm = arms[s < 0 ? 0 : 1], [ax, ay] = arm.at, p = tree ? [s * 0.15, HY + 1.13, 0.02] : cham(K, hc, [s * 0.55, 1, 0], RD), l = (tree ? 0.28 : 0.22) + 0.07 * n;
    if (p) { const d0 = tree ? [s * 0.6, 0.9, 0.05] : [s * 0.9, 0.55, 0], d1 = tree ? [s * 0.3, 1, -0.2] : [-s * 0.05, 1, 0.1]; sung(K, head, p, d0, d1, l, 0.024 + 0.004 * n, n, S); if (n >= 2) sung(K, head, cong(p, chuan(d0), l * 0.32), [s, 0.35, 0.25], [s * 0.3, 1, 0.2], l * 0.5, 0.017, n, S); if (n >= 3 && tree) sung(K, head, cong(p, chuan([s * 0.5, 1, 0]), l * 0.6), [-s * 0.5, 0.9, 0.2], [0, 1, 0], l * 0.34, 0.012, n, S); }
    if (n >= 2) { giap(K, arm, [ax * 0.86, ay - 0.05, 0], [s, 0.55, 0], [0, 1, 0], 0.95, [-0.7, 0.55], K.T.tay, S, { day: 1.3 }); if (n >= 3) tinh(K, arm, cong([ax * 1.12, ay + (tree ? 0.01 : 0.06), 0], [s, 1, 0], 0.01), [s * 0.8, 0.8, 0], 0.15 + 0.03 * n, 0.032, S); }
    if (n >= 3) { K.add(arm, () => new THREE.CylinderGeometry(tree ? 0.054 : 0.108, tree ? 0.05 : 0.098, 0.13, 9, 2, true), (t, a, nn, q) => S.kl, { k: KIM, p: [ax * 1.215, ay - 0.42, 0.045], r: [-0.15, 0, -s * 0.05] }); dai(K, legs[s < 0 ? 0 : 1], [legs[s < 0 ? 0 : 1].at[0] * 1.1, 0.16, -0.005], tree ? 0.082 : 0.096, 0.055, S); }
    if (n >= 4) canh(K, chest, [s * 0.09, HY + (tree ? 0.45 : 0.6), tree ? -0.2 : -0.2], s, 0.8, 0.15, 6, S);
  }
  const by = HY + (tree ? 0.12 : 0.0); if (n >= 2) { const p = cham(K, [0, by, 0], [0, 0, 1], R); vong(K, chest, [0, by, 0], [0, 1, 0], R, 0.02 + 0.002 * n, S); if (p) ngoc(K, chest, cong(p, [0, 0, 1], 0.02), [0, 0, 1], 0.036 + 0.004 * n, S); }
  if (n >= 3) for (let i = -1; i <= 1; i++) { const p = cham(K, [0, by, 0], [i * 0.55, -0.1, 1], R); if (p) K.add(chest, () => feather(cong(p, [i * 0.4, 0, 1], 0.012), [i * 0.2, -1, 0.22], 0.24 - Math.abs(i) * 0.04, 0.15, [i * 0.4, 0.2, 1], 0.02), t => t > 0.8 || t < 0.1 ? S.kl : mix(S.men, S.E, 0.2), { k: KIM }); } // vạt giáp
  for (let i = 0, m = [0, 4, 4, 6, 6][n]; i < m; i++) { const s = i % 2 ? 1 : -1, y = HY + (tree ? 0.4 : 0.58) - Math.floor(i / 2) * 0.13, p = cham(K, [0, y, 0], [s * 0.45, 0.1, -1], R); if (p) tinh(K, chest, p, [s * 0.45, 0.7, -0.9], 0.15 + 0.03 * n, 0.03 + 0.003 * n, S); }
  if (n >= 4 && !tree) mien(K, head, hc, 0.5, 5, RD, S, 0.16, 0.35); if (n >= 4 && tree) for (let i = -2; i <= 2; i++) tinh(K, head, [i * 0.055, HY + 1.2 - Math.abs(i) * 0.02, 0.1], [i * 0.25, 1, 0.15], 0.2 - Math.abs(i) * 0.03, 0.026, S);
}

function lonSpider(K, n, L, o) {
  const { Y, core, ab, legs } = o, S = sac(L, n), RB = K.T.bung, RN = K.T.nguc, c = [0, Y + 0.1, -0.45], lo = new Set(legs.map(l => l.lo.i));
  K.nhuom((b, p) => lo.has(b) ? [S.E, sm(Y * 0.7, 0, p[1]) * 0.18 * n, 0.05 * n] : null);
  { const p = cham(K, [0, Y, 0.1], [0, 0.85, 0.6], RN); if (p) ngoc(K, core, p, [0, 0.85, 0.6], 0.022 + 0.004 * n, S); }
  for (let i = 0, m = [0, 4, 6, 8, 10][n]; i < m; i++) { const s = i % 2 ? 1 : -1, r = Math.floor(i / 2), d = [s * (0.42 + (r % 2) * 0.3), 1, 0.45 - r * 0.34], p = cham(K, c, d, RB); if (p) tinh(K, ab, p, [d[0], 1, d[2] - 0.35], (0.12 + 0.035 * n) * (1 - 0.08 * r), 0.026 + 0.005 * n, S); } // gai tinh thể trên bụng
  for (const s of [-1, 1]) { const p = cham(K, [0, Y, 0.1], [s * 0.45, 1, 0.25], RN); if (p) sung(K, core, p, [s * 0.5, 0.8, 0.3], [s * 0.05, 0.75, 0.75], 0.1 + 0.055 * n, 0.02 + 0.004 * n, n, S); if (n >= 3) giap(K, ab, c, [s, 0.25, 0.1], [0, 1, 0], 0.75, [-0.32, 0.42], RB, S); if (n >= 4) { const q = cham(K, c, [s * 0.5, 0.9, 0.55], RB); if (q) canh(K, ab, q, s, 0.62, 0.13, 6, S); } }
  if (n >= 2) { giap(K, core, [0, Y - 0.02, 0.08], [0, 1, -0.15], [0, 0.15, 1], 0.85, [-0.6, 0.45], RN, S, { vat: 0.2 }); for (const l of legs) { const q = l.lo.at, d = chuan([q[0], 0, q[2] - 0.05]); tinh(K, l.lo, cong(q, [0, 1, 0], 0.02), [d[0] * 0.5, 1, d[2] * 0.5], 0.1 + 0.025 * n, 0.022, S); } } // gai khớp chân
  if (n >= 3) for (const l of legs) { const a = l.u.at, b = l.lo.at, m = [a[0] + (b[0] - a[0]) * 0.45, Y + 0.165, a[2] + (b[2] - a[2]) * 0.45]; K.add(l.u, () => new THREE.CylinderGeometry(0.062, 0.062, 0.04, 7, 1, true), S.kl, { k: KIM, p: m, r: huong([0, 1, 0], [b[0] - a[0], 0.36, b[2] - a[2]]) }); }
  if (n >= 4) mien(K, core, [0, Y, 0.1], 0.45, 3, RN, S, 0.17, 0.35);
}

function lonSerpent(K, n, L, o) {
  const { Y, N, gap, head, segs, HP, H, dragon, bony, R, end } = o, S = sac(L, n), RT = K.T.than, RD = K.T.dau, O = { ...S }, r = z => R(cl(-z / end)), tren = (z, d) => (!bony && cham(K, [0, Y, z], d, RT)) || cong([0, Y, z], chuan(d), r(z) * 1.05), seg = z => segs[cl(Math.round(-z / gap) - 1, 0, N - 1)], di = new Set(segs.slice(9).map(b => b.i));
  K.nhuom((b, p, v) => p[2] < 0 && !bony && Math.abs(v[1]) < 0.35 ? [S.E, 0.13 * n, 0.06 * n] : di.has(b) ? [S.E, sm(-end * 0.65, -end, p[2]) * 0.2 * n, 0.04 * n] : null); // vệt sáng hai sườn
  { const d = [0, 0.8, 0.62], p = cham(K, HP, d, RD); if (p) ngoc(K, head, p, d, 0.022 + 0.004 * n, S); }
  for (const s of [-1, 1]) {
    const p = cham(K, HP, [s * (dragon ? 0.85 : 0.5), 1, dragon ? -0.35 : 0], RD); if (p) sung(K, head, p, [s * 0.7, 0.6, -0.6], dragon ? [s * 0.6, 0.15, -1] : [s * 0.1, 0.8, -0.7], (dragon ? 0.15 : 0.1) + 0.06 * n, 0.018 + 0.004 * n, n, S);
    for (let i = 0; i < Math.min(4, n + 2); i++) K.add(head, () => feather([s * 0.13, HP[1] + 0.04 - i * 0.035, HP[2] - 0.03], [s * (0.75 + i * 0.05), 0.55 - i * 0.32, -0.75], 0.17 + 0.03 * n - i * 0.015, 0.075, [0, 0.8, 0.5], 0.02), t => mix(L.body, S.E, sm(0.1, 0.8, t)), { k: VU, gl: 0.08 + 0.06 * n }); // mang xòe
    if (n >= 4) { const z = -gap * 3; canh(K, segs[2], tren(z, [s, 0.75, 0]), s, 0.85, 0.19, 5, S); for (let i = 0; i < 2; i++) { const q = -gap * 8; K.add(segs[7], () => feather(tren(q, [s, 0.4, 0]), [s * 0.8, 0.45 - i * 0.3, -0.7], 0.36 - i * 0.05, 0.1, [0, 1, 0.3], 0.03), t => mix(S.E, S.sang, t), { k: VU, gl: 0.35, ao: 0 }); } }
  }
  for (let i = 0, m = [0, 4, 6, 8, 10][n]; i < m; i++) { const z = -gap * (1.3 + i * (n > 2 ? 1 : 1.35)), g = i < (n >= 3 ? 3 : 0) ? 0.012 : 0; if (dragon) { for (const s of [-1, 1]) tinh(K, seg(z), tren(z, [s * 0.75, 1, 0]), [s * 0.8, 0.8, -0.6], (0.1 + 0.025 * n) * (1 - i * 0.05), 0.02 + 0.003 * n, S); } else tinh(K, seg(z), cong(tren(z, [0, 1, 0]), [0, 1, 0], g), [0, 1, -0.6], (0.13 + 0.035 * n) * (1 - i * 0.05), 0.024 + 0.004 * n, S); }
  if (n >= 2) for (let i = 0; i < 2 + (n > 2 && dragon); i++) { const z = -gap * (1 + i); if (bony) K.add(seg(z), () => feather(cong([0, Y, z], [0, 1, 0], r(z) * 1.25), [0, 0.12, -1], 0.24, 0.26, [0, 1, 0], 0.02), t => t < 0.2 || t > 0.75 ? S.kl : S.men, { k: KIM }); else giap(K, segs[i], [0, Y, z], [0, 1, 0], [0, 0, 1], 1.0, [-0.6, 0.6], RT, S, { day: 0.8, vat: 0.3 }); } // giáp cổ
  if (n >= 3) for (const q of n > 3 && dragon ? [5, 8, 10] : [5, 8]) if (!bony) vong(K, segs[q], [0, Y, -gap * (q + 1)], [0, 0, 1], RT, 0.016, S);
  if (n >= 2) for (let i = 0, m = n + 1; i < m; i++) { const u = i - (m - 1) / 2; K.add(segs[N - 1], () => feather([0, Y, -end + 0.05], [u * 0.3, 0.12, -1], 0.36 + 0.06 * n - Math.abs(u) * 0.06, 0.1, [0, 1, 0], 0.04), t => mix(L.body, S.E, sm(0, 0.6, t)), { k: VU, gl: 0.1 + 0.07 * n }); } // quạt đuôi
  if (n >= 4) mien(K, head, HP, 0.55, 5, RD, O, 0.16, 0.1);
}

// ======================================================================
// THÚ BỐN CHÂN
// ======================================================================
// L: nửa dài thân · ch, wa, hi: bán kính ngực, eo, hông · nu, nf: cổ vươn lên, ra trước · nr: bán kính cổ · H: đầu · lw: chân to
const KIEU = {
  tho: { L: 0.34, ch: 0.2, wa: 0.235, hi: 0.27, nu: 0.17, nf: 0.1, nr: 0.15, lw: 0.9, H: { w: 0.18, h: 0.185, d: 0.17, sn: 0.05, sw: 0.075, sh: 0.075, sy: -0.055, ck: 0.16 }, e: [0.62, 0.12, 0.7, 0.056] },
  ho: { L: 0.46, ch: 0.185, wa: 0.15, hi: 0.175, nu: 0.27, nf: 0.13, nr: 0.115, lw: 0.78, H: { w: 0.18, h: 0.155, d: 0.15, sn: 0.16, sw: 0.034, sh: 0.034, sy: -0.055, ck: 0.22 }, e: [0.5, 0.16, 0.8, 0.043] },
  lang: { L: 0.5, ch: 0.235, wa: 0.175, hi: 0.19, nu: 0.24, nf: 0.17, nr: 0.15, lw: 1, H: { w: 0.18, h: 0.165, d: 0.165, sn: 0.17, sw: 0.05, sh: 0.048, sy: -0.05, ck: 0.16 }, e: [0.48, 0.2, 0.82, 0.036] },
  cho: { L: 0.44, ch: 0.21, wa: 0.18, hi: 0.19, nu: 0.24, nf: 0.13, nr: 0.135, lw: 0.95, H: { w: 0.185, h: 0.175, d: 0.165, sn: 0.11, sw: 0.058, sh: 0.052, sy: -0.05, ck: 0.12 }, e: [0.5, 0.16, 0.8, 0.045] },
  meo: { L: 0.44, ch: 0.175, wa: 0.155, hi: 0.175, nu: 0.22, nf: 0.13, nr: 0.115, lw: 0.8, H: { w: 0.19, h: 0.165, d: 0.155, sn: 0.055, sw: 0.055, sh: 0.045, sy: -0.055, ck: 0.12 }, e: [0.54, 0.12, 0.78, 0.053] },
  bao: { L: 0.54, ch: 0.25, wa: 0.205, hi: 0.215, nu: 0.17, nf: 0.2, nr: 0.17, lw: 1.18, H: { w: 0.205, h: 0.185, d: 0.17, sn: 0.062, sw: 0.082, sh: 0.062, sy: -0.055, ck: 0.2 }, e: [0.5, 0.2, 0.8, 0.036] },
  gau: { L: 0.5, ch: 0.27, wa: 0.28, hi: 0.27, nu: 0.17, nf: 0.2, nr: 0.19, lw: 1.35, H: { w: 0.2, h: 0.185, d: 0.17, sn: 0.12, sw: 0.066, sh: 0.055, sy: -0.055, ck: 0.12 }, e: [0.46, 0.16, 0.84, 0.032] },
  su: { L: 0.52, ch: 0.26, wa: 0.205, hi: 0.215, nu: 0.24, nf: 0.2, nr: 0.17, lw: 1.2, H: { w: 0.19, h: 0.185, d: 0.17, sn: 0.12, sw: 0.075, sh: 0.062, sy: -0.055, ck: 0.1 }, e: [0.46, 0.2, 0.83, 0.036] },
  loc: { L: 0.47, ch: 0.195, wa: 0.16, hi: 0.18, nu: 0.42, nf: 0.2, nr: 0.092, lw: 0.68, H: { w: 0.13, h: 0.13, d: 0.15, sn: 0.17, sw: 0.038, sh: 0.036, sy: -0.05, ck: 0.05 }, e: [0.66, 0.16, 0.68, 0.043] },
  lan: { L: 0.52, ch: 0.24, wa: 0.19, hi: 0.205, nu: 0.38, nf: 0.2, nr: 0.135, lw: 0.95, H: { w: 0.16, h: 0.16, d: 0.17, sn: 0.19, sw: 0.058, sh: 0.05, sy: -0.045, ck: 0.12 }, e: [0.54, 0.2, 0.78, 0.036] },
  quy: { L: 0.48, ch: 0.24, wa: 0.28, hi: 0.23, nu: 0.12, nf: 0.36, nr: 0.105, lw: 1.35, H: { w: 0.135, h: 0.125, d: 0.15, sn: 0.07, sw: 0.055, sh: 0.05, sy: -0.03, ck: 0.05 }, e: [0.62, 0.24, 0.72, 0.034] },
};
const kieu = L => L.shell ? 'quy' : L.ear === 'long' ? 'tho' : L.ear === 'fox' ? 'ho' : L.ear === 'cat' ? (L.stripes && L.size >= 0.8 ? 'bao' : 'meo') : L.ear === 'horse' ? (L.antler ? 'loc' : 'lan') : L.mane ? 'su' : L.bulky ? 'gau' : L.ear === 'round' ? 'cho' : 'lang';

function quad(L, K) {
  const T = kieu(L), B = { ...KIEU[T], H: { ...KIEU[T].H } }, bk = L.bulky ? 1.3 : 1, z = L.bulky && T !== 'quy' ? 1.14 : 1, legH = 0.42 * (L.legs ?? 1), Y = legH + 0.24, LZ = B.L * z, col = C(L.body), acc = C(L.acc), gl = L.glow ? 0.3 : 0, white = col.getHSL({}).l > 0.78;
  const hk = { tho: 1.1, ho: 1.08, lang: 1.14, cho: 1.14, meo: 1.16, bao: 1.16, gau: 1.16, su: 1.1, loc: 1.06, lan: 1.1, quy: 1.15 }[T]; for (const k of ['w', 'h', 'd', 'sn', 'sw', 'sh', 'sy']) B.H[k] *= hk; // đầu to hơn tỉ lệ thật một chút cho có nét
  const root = K.bone(null, [0, Y, 0]), HP = [0, Y + B.nu * z + 0.05, LZ + B.nf * z + 0.05], head = K.bone(root, [HP[0], HP[1] - 0.05, HP[2] - 0.09]);
  // --- màu lông: lưng màu chính, bụng và ngực màu nhạt; vằn, đốm theo loài
  const soft = T === 'lan' ? mix(col, 0xfff4d8, 0.45) : T === 'quy' ? mix(col, acc, 0.35) : T === 'bao' && white ? C(0xffffff) : white ? mix(col, acc, 0.16) : acc.getHSL({}).l > 0.6 && !gl ? acc : mix(col, 0xfff0dc, 0.5), back = white ? mix(col, acc.getHSL({}).l < 0.4 ? 0xc8c4bc : acc, 0.22) : dark(col, 0.78);
  const stripe = L.stripes ? (white ? C(0x24262c) : gl ? acc : dark(col, 0.42)) : null;
  const skin = (n, p) => { const u = sm(0.15, -0.75, n[1]), c = mix(mix(col, back, sm(0.35, 1, n[1]) * 0.8), soft, u); if (stripe) { const s = Math.sin(p[2] * 27 + Math.abs(p[0]) * 9 + Math.sin(p[1] * 13)); c.lerp(stripe, sm(0.45, 0.8, s) * sm(-0.55, 0, n[1])); } return c; };
  const kl = T === 'quy' ? VAY : LONG;
  // --- thân liền cổ
  const nz = LZ + B.nf * z, ny = Y + B.nu * z, q = v => v * z;
  K.add(root, () => loft([[0, Y + 0.05, -LZ - 0.05], [0, Y + 0.05, -LZ + 0.04], [0, Y + 0.02, -LZ * 0.55], [0, Y, 0], [0, Y - 0.01, LZ * 0.5], [0, Y + 0.05, LZ * 0.88], [0, Y + (ny - Y) * 0.6, LZ + (nz - LZ) * 0.6], [0, ny, nz], [0, ny + 0.03, nz + 0.05]],
    [0.02, q(B.hi * 0.72), [q(B.hi), q(B.hi * 1.04)], [q(B.wa), q(B.wa)], [q(B.ch), q(B.ch * 1.06)], [q(B.ch * 0.84), q(B.ch * 0.9)], q(B.nr * 1.08), q(B.nr * 0.92), 0.03], { n: stripe ? 18 : 14, m: stripe ? 38 : 20 }), (t, a, n, p) => skin(n, p), { k: kl, w: (p, t) => [root, head, sm(0.74, 0.96, t) * 0.85] });
  K.T.than = [0, K.o];
  // --- đầu
  const H = B.H, hp = (x, y, w) => { const r = 1 / Math.hypot(x, y, w), h = headP(H, x * r, y * r, w * r); return [HP[0] + h[0], HP[1] + h[1], HP[2] + h[2]]; };
  const face = T === 'quy' ? mix(col, acc, 0.25) : soft;
  K.add(head, () => headG(H), (t, a, n, p) => { const y = (p[1] - HP[1]) / H.h, c = mix(col, back, sm(0.4, 1, n[1]) * 0.5); c.lerp(face, Math.max(sm(0.25, 0.7, t), sm(-0.12, -0.45, y) * sm(-0.1, 0.08, p[2] - HP[2]))); if (stripe) { const x = Math.abs(p[0]), s = Math.max(sm(0.4, 0.8, Math.sin((p[2] - HP[2]) * 46 + x * 14)) * sm(0.35, 0.6, y), sm(0.5, 0.8, Math.sin(y * 9 + 1)) * sm(0.6, 0.85, x / H.w) * sm(0.5, 0.2, t)); c.lerp(stripe, s); } return c; }, { k: kl, p: HP }); K.T.dau = [K.T.than[1], K.o];
  const [ex, ey, ez, e0] = B.e, er = e0 * hk, iris = L.eye ?? (T === 'loc' ? 0x7a4a2a : white ? (T === 'tho' ? 0xd8485a : gl ? acc : 0x4a9ad8) : T === 'ho' || T === 'lang' || T === 'bao' || T === 'su' ? 0xf0b030 : gl ? acc : 0x6a4224), wild = ['lang', 'bao', 'su', 'lan'].includes(T);
  for (const s of [-1, 1]) {
    const P = hp(ex * s, ey, ez); eye(K, head, P, er, s * Math.atan2(ex, ez) * 0.86, iris, { gl: L.eye || gl ? 0.45 : 0, slit: ['ho', 'meo', 'bao'].includes(T) });
    if (wild) K.add(head, () => loft([[P[0] - s * er * 0.9, P[1] + er * 0.7, P[2] + er * 0.62], [P[0] + s * er * 0.2, P[1] + er * 1.3, P[2] + er * 0.4], [P[0] + s * er * 1.4, P[1] + er * 1.9, P[2] - er * 0.6]], [0.007, 0.013, 0.004], { n: 5, m: 5, face: [0, 1, 0] }), stripe || (white ? mix(col, acc, 0.6) : dark(col, 0.5)));
    if (T === 'tho' || T === 'ho' || T === 'meo') K.add(head, BEAD, 0xf08a94, { k: DA, ao: 0, p: hp(0.62 * s, -0.22, 0.74), s: [0.03, 0.017, 0.012], r: [0, s * 0.7, 0] });
  }
  if (T !== 'quy') { // mũi, miệng
    const N = hp(0, H.sy / H.h * 0.2, 1), nw = T === 'tho' ? 0.02 : H.sw * 0.56 + 0.006; K.add(head, BEAD, T === 'tho' || (T === 'meo' && !L.glow) ? 0xe06a7c : 0x1c1618, { k: KIM, ao: 0, p: [0, N[1] + H.sh * 0.42, N[2] - 0.004], s: [nw, nw * 0.72, nw * 0.7] });
    for (const s of [-1, 1]) K.add(head, () => loft([[0, N[1] - H.sh * 0.12, N[2] + 0.001], [s * H.sw * 0.4, N[1] - H.sh * 0.5, N[2] - 0.012], [s * H.sw * 0.95, N[1] - H.sh * 0.32, N[2] - 0.05]], [0.0035, 0.005, 0.002], { n: 4, m: 5, face: [0, 1, 0] }), 0x3a2226, { k: TRON, ao: 0 });
    if (T === 'bao' || T === 'su') for (const s of [-1, 1]) K.add(head, () => loft([[s * H.sw * 0.55, N[1] - H.sh * 0.35, N[2] - 0.03], [s * H.sw * 0.58, N[1] - H.sh * 1.0, N[2] - 0.026]], [0.011, 0.001], { n: 5, m: 2 }), 0xfff8ea, { k: TRON });
  } else K.add(head, () => loft([[0, HP[1] - 0.005, HP[2] + H.d * 0.8], [0, HP[1] - 0.02, HP[2] + H.d + H.sn * 0.9], [0, HP[1] - 0.075, HP[2] + H.d + H.sn * 1.05]], [[0.055, 0.045], [0.036, 0.03], 0.002], { n: 8, m: 6 }), 0xd8c890, { k: TRON });
  // --- tai
  const ears = [], inner = white ? mix(0xf4a0b0, acc, gl ? 0.5 : 0.15) : T === 'ho' || T === 'meo' ? C(0xf2b8a8) : mix(col, 0x2a1a18, 0.4);
  if (T !== 'quy') for (const s of [-1, 1]) {
    const E = { tho: [0.085, 0.14, -0.03, 0.4, 0.052, 0.12, -0.18], ho: [0.115, 0.1, -0.02, 0.25, 0.075, 0.24, 0], lang: [0.105, 0.115, -0.03, 0.17, 0.056, 0.2, 0], meo: [0.115, 0.1, -0.01, 0.15, 0.062, 0.24, 0], loc: [0.095, 0.08, -0.05, 0.17, 0.042, 1.0, 0], lan: [0.11, 0.1, -0.06, 0.15, 0.04, 0.8, 0], cho: [0.115, 0.13, -0.02, 0.19, 0.062, 0.9, 0] }[T];
    const at = [HP[0] + s * (E ? E[0] * hk : H.w * 0.72), HP[1] + (E ? E[1] * hk : H.h * 0.72), HP[2] + (E ? E[2] : -0.02)], b = K.bone(head, at); ears.push(b);
    if (!E) { K.add(b, BALL, dark(col, 0.9), { p: at, s: [0.062, 0.066, 0.034], r: [0, s * 0.3, 0] }); K.add(b, BALL, inner, { k: DA, p: [at[0], at[1] - 0.004, at[2] + 0.02], s: [0.04, 0.043, 0.02], r: [0, s * 0.3, 0] }); continue; }
    const [, , , l, w, out, bd] = E, drop = T === 'cho', P = drop ? [at, [at[0] + s * l * 0.42, at[1] + 0.02, at[2] + 0.02], [at[0] + s * l * 0.62, at[1] - l * 0.45, at[2] + 0.05], [at[0] + s * l * 0.52, at[1] - l * 0.85, at[2] + 0.07]] : [at, [at[0] + s * l * out * 0.4, at[1] + l * 0.4, at[2]], [at[0] + s * l * out * 0.8, at[1] + l * (out > 0.7 ? 0.62 : 0.78), at[2] + bd * l * 0.4], [at[0] + s * l * out, at[1] + l * (out > 0.7 ? 0.7 : 1), at[2] + bd * l]];
    const tip = T === 'ho' ? (white || gl ? acc : C(0x3a2420)) : L.stripes ? stripe : back, fr = drop ? [0, 0, 1] : [1, 0, 0.25 * s];
    K.add(b, () => loft(P, T === 'tho' ? [[w * 0.62, w * 0.45], [w * 1.0, w * 0.42], [w * 0.9, w * 0.36], [0.004, 0.004]] : [[w * 0.95, w * 0.5], [w * 0.92, w * 0.38], [w * 0.5, w * 0.25], [0.003, 0.003]], { n: 8, m: 8, face: fr }), t => mix(col, tip, sm(0.55, 0.85, t)));
    if (!drop) K.add(b, () => loft(P.map(([x, y, v], i) => [x, y + (i === 3 ? -l * 0.14 : 0.012), v + w * (T === 'tho' ? 0.26 : 0.3)]), T === 'tho' ? [[w * 0.3, w * 0.2], [w * 0.62, w * 0.24], [w * 0.52, w * 0.2], [0.003, 0.003]] : [[w * 0.62, w * 0.3], [w * 0.6, w * 0.22], [w * 0.28, w * 0.12], [0.002, 0.002]], { n: 6, m: 6, face: fr }), t => mix(inner, white ? 0xffffff : col, sm(0.75, 0, t) * 0.25), { k: DA });
  }
  // --- chân: hai đoạn, có gối
  const oChan = K.o, legs = [], hoof = T === 'loc' || T === 'lan', sock = hoof ? mix(col, soft, 0.4) : T === 'ho' && !white ? C(gl ? dark(col, 0.55) : 0x3a2624) : T === 'tho' || white ? mix(col, soft, 0.6) : T === 'bao' ? soft : T === 'quy' ? dark(col, 0.85) : soft, lw = B.lw * (L.bulky && T !== 'gau' && T !== 'su' ? 1.12 : 1);
  for (const [x, f] of [[1, 1], [-1, 1], [1, 0], [-1, 0]]) {
    const w = B.ch * z * (T === 'quy' ? 1.02 : 0.62) * x, zz = f ? LZ * 0.62 : -LZ * 0.62, top = Y + (f ? -0.02 : 0.02), kn = legH * (f ? 0.52 : 0.6) + 0.02, u = K.bone(root, [w, top, zz]), lo = K.bone(u, [w, kn, zz + (f ? -0.02 : 0.05)]), wx = w + x * 0.012, by = (p) => [u, lo, sm(kn + 0.05, kn - 0.05, p[1])];
    const big = T === 'tho' && !f ? 1.35 : 1, r = v => v * lw * (T === 'quy' ? 1.15 : 1);
    K.add(u, () => loft(f ? [[w * 0.85, top + 0.1, zz], [wx, top - 0.05, zz + 0.01], [wx, kn, zz - 0.02], [wx, legH * 0.24, zz + 0.0], [wx, 0.055, zz + 0.02], [wx, 0.03, zz + 0.022]] : [[w * 0.8, top + 0.12, zz + 0.02], [wx, top - 0.06, zz + 0.02], [wx, kn, zz + 0.07], [wx, legH * 0.34 + 0.02, zz - 0.055], [wx, 0.06, zz - 0.02], [wx, 0.03, zz - 0.01]],
      f ? [[r(0.05), r(0.07)], [r(0.095), r(0.12)], r(0.062), r(0.05), r(0.052), r(0.03)] : [[r(0.05), r(0.09)], [r(0.1) * big, r(0.155) * big], [r(0.075) * big, r(0.09) * big], r(0.046), r(0.05), r(0.03)], { n: 9, m: 13 }), (t, a, n, p) => { const c = skin([n[0], Math.max(-0.1, n[1]), n[2]], p); return c.lerp(sock, sm(0.62, 0.78, t)); }, { k: kl, w: by });
    const pz = zz + (f ? 0.045 : 0.02), pl = T === 'tho' && !f ? 1.5 : 1;
    if (hoof) K.add(lo, () => new THREE.CylinderGeometry(0.045 * lw + 0.01, 0.062 * lw + 0.012, 0.075, 9), T === 'lan' ? 0xc89a3a : 0x5a4a44, { k: KIM, p: [wx, 0.036, pz - 0.022], r: [-0.08, 0, 0] });
    else { K.add(lo, BALL, sock, { k: kl, p: [wx, 0.043, pz], s: [r(0.066), 0.045, r(0.085) * pl] }); if (T !== 'quy' && T !== 'tho') for (const o of [-1, 0, 1]) K.add(lo, BEAD, sock, { k: kl, p: [wx + o * r(0.036), 0.034, pz + r(0.07 - Math.abs(o) * 0.012)], s: [r(0.024), 0.03, r(0.032)] }); else if (T === 'quy') for (const o of [-1, 0, 1]) K.add(lo, BEAD, 0xe0d4b0, { k: TRON, p: [wx + o * r(0.034), 0.024, pz + r(0.076)], s: [0.014, 0.018, 0.026] }); }
    if (hoof && T === 'lan') for (const o of [-1, 1]) tuft(K, lo, [wx + o * 0.03, 0.12, pz - 0.05], [o * 0.35, 0.25, -0.9], 0.13, 0.035, acc, { gl: gl * 0.6 });
    legs.push({ u, lo, f, x });
  }
  const rChan = [oChan, K.o];
  // --- đuôi
  const tails = [], nT = T === 'quy' ? 1 : L.tails ?? 1, by = Y + 0.07, bz = -LZ + 0.01;
  for (let i = 0; i < nT; i++) {
    const u = nT > 1 ? (i / (nT - 1) - 0.5) * 2 : 0, fan = nT > 4 ? 1.25 : 0.72, a = u * fan, sx = Math.sin(a), up = Math.cos(a);
    const PT = { ho: [[0, 0], [0.16, 0.02], [0.34, 0.16], [0.46, 0.38], [0.44, 0.62]], lang: [[0, 0], [0.13, 0.0], [0.28, -0.03], [0.42, 0.03], [0.55, 0.14]], cho: [[0, 0], [0.09, 0.1], [0.07, 0.23], [-0.04, 0.27], [-0.09, 0.2]], meo: [[0, 0], [0.2, -0.05], [0.36, 0.06], [0.42, 0.28], [0.52, 0.42]], bao: [[0, 0], [0.18, -0.1], [0.34, -0.14], [0.5, 0], [0.58, 0.18]], su: [[0, 0], [0.16, -0.1], [0.32, -0.16], [0.48, -0.04], [0.56, 0.14]], lan: [[0, 0], [0.14, 0.14], [0.3, 0.16], [0.44, 0.02], [0.54, 0.02]], loc: [[0, 0], [0.05, 0.02], [0.1, 0.0], [0.13, -0.03], [0.15, -0.06]], tho: [[0, 0], [0.03, 0.02], [0.06, 0.03], [0.09, 0.04], [0.12, 0.05]], gau: [[0, 0], [0.03, 0.01], [0.06, 0.02], [0.09, 0.02], [0.11, 0.02]], quy: [[0, -0.09], [0.1, -0.12], [0.2, -0.17], [0.27, -0.2], [0.32, -0.21]] }[T];
    const long = nT > 1 ? 1.12 - Math.abs(u) * 0.12 : 1, P = PT.map(([d, y], j) => [sx * (y * 0.95 + d * 0.35) * long + u * 0.03, by + (nT > 4 ? y * Math.max(0.12, up) * 1.25 : y) * long, bz - d * long * (nT > 4 ? 0.75 : 1) + (nT > 4 ? -Math.abs(u) * 0.02 : 0)]), w = nT > 4 ? 0.075 : nT > 1 ? 0.088 : 0.105;
    const R = { ho: [0.035, w * 0.85, w * 1.2, w, 0.004], lang: [0.045, 0.075, 0.1, 0.082, 0.004], cho: [0.045, 0.075, 0.085, 0.06, 0.004], meo: L.furry ? [0.035, 0.06, 0.07, 0.06, 0.004] : [0.03, 0.03, 0.03, 0.03, 0.012], bao: [0.045, 0.042, 0.04, 0.042, 0.02], su: [0.04, 0.03, 0.026, 0.026, 0.02], lan: [0.05, 0.085, 0.1, 0.075, 0.004], loc: [0.03, 0.045, 0.045, 0.03, 0.004], tho: [0.03, 0.07, 0.085, 0.07, 0.01], gau: [0.04, 0.06, 0.07, 0.055, 0.01], quy: [0.06, 0.045, 0.03, 0.018, 0.003] }[T];
    const b = []; let pr = root; for (let j = 0; j < 3; j++) pr = b[j] = K.bone(pr, P[j === 0 ? 0 : j === 1 ? 1 : 3].slice()); tails.push({ b, u, tip: P[4] });
    const tip = T === 'lan' ? acc : T === 'loc' || T === 'tho' ? C(0xffffff) : T === 'meo' || T === 'bao' ? (stripe || acc) : T === 'su' ? C(L.mane) : T === 'gau' ? col : acc, tb = T === 'lan' ? mix(acc, col, 0.35) : col;
    K.add(root, () => loft(P, R, { n: nT > 4 ? 7 : 9, m: nT > 4 ? 11 : L.stripes ? 22 : 14, fur: ['ho', 'lang', 'lan', 'tho', 'cho'].includes(T) || L.furry ? 0.14 : 0, seed: i }), (t, x, n) => { const c = mix(tb, back, sm(0.2, 1, n[1]) * 0.4); if (stripe) c.lerp(stripe, sm(0.2, 0.6, Math.sin(t * 34))); return c.lerp(tip, sm(0.6, 0.74, t)); }, { k: kl, gl: nT > 1 ? gl * 0.4 : 0, w: (p, t) => t < 0.33 ? [root, b[0], sm(0, 0.12, t)] : t < 0.6 ? [b[0], b[1], sm(0.25, 0.5, t)] : [b[1], b[2], sm(0.6, 0.85, t)] });
    if (T === 'su') for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; tuft(K, b[2], P[4], [Math.cos(a) * 0.5, Math.sin(a) * 0.5 + 0.3, -0.7], 0.16, 0.045, tip); }
  }
  // --- lông ngực, má, bờm
  const ruff = T === 'lang' ? 11 : T === 'ho' ? 9 : L.furry && T === 'meo' ? 8 : 0;
  for (let i = 0; i < ruff; i++) { const a = (i / (ruff - 1) - 0.5) * 3.9, y = Y + B.nu * z * 0.62, d = B.nr * z * 1.05; tuft(K, root, [Math.sin(a) * d * 0.8, y - Math.cos(a) * d * 0.45, LZ + B.nf * 0.55 + Math.cos(a) * d * 0.55], [Math.sin(a) * 0.65, -0.85, Math.cos(a) * 0.36], T === 'lang' ? 0.21 : 0.18, 0.062, mix(soft, col, Math.abs(a) / 2.6)); }
  if (T === 'lang' || T === 'ho' || T === 'bao') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) tuft(K, head, hp(0.86 * s, -0.12 - i * 0.24, 0.12), [s * 0.62, -0.42 - i * 0.16, -0.5], T === 'bao' ? 0.085 : 0.12, 0.036, i ? soft : col);
  if (T === 'tho') for (let i = -1; i <= 1; i++) tuft(K, root, [i * 0.045, Y + 0.05, LZ * 0.92 + 0.06], [i * 0.3, -0.8, 0.5], 0.12, 0.05, soft);
  if (L.mane && T === 'su') for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { // bờm sư tử ba lớp, lớp trong sáng hơn
    const a = (i + r * 0.5) / 13 * TAU, d = 0.15 + r * 0.035, o = [HP[0] + Math.sin(a) * d, HP[1] + Math.cos(a) * d * 0.95 - 0.01, HP[2] - 0.03 - r * 0.075]; tuft(K, r === 2 ? root : head, o, [Math.sin(a) * 0.82, Math.cos(a) * 0.72 - 0.28, -0.38 - r * 0.12], 0.2 + r * 0.045 + (Math.cos(a) < -0.5 ? 0.06 : 0), 0.066, (t => mix(dark(L.mane, 0.9 - r * 0.16), mix(L.mane, 0xffc86a, 0.45), sm(0.2, 1, t) * (1 - r * 0.3))));
  }
  if (T === 'lan') for (let i = 0; i < 9; i++) { const k = i / 8, y = HP[1] + 0.14 - k * (B.nu * 0.72) * z, v = HP[2] - 0.07 - k * 0.32; for (const s of [-1, 1]) tuft(K, k < 0.4 ? head : root, [s * 0.025, y, v], [s * 0.42, 0.28 - k * 0.2, -0.85], 0.23 - k * 0.05, 0.058, t => mix(acc, mix(acc, 0xffffff, 0.5), t), { gl: gl * 0.7, up: 2 }); }
  if (T === 'loc') { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.add(root, BEAD, 0xffffff, { p: [s * (0.115 + (i % 2) * 0.03), Y + 0.15 - (i % 2) * 0.05, -LZ * 0.7 + i * 0.13], s: [0.018, 0.012, 0.022], r: [0, 0, -s * 0.8], gl: gl * 0.6 }); }
  // --- sừng, gạc, lửa, băng, lá
  if (L.horn) K.add(head, () => loft([[0, HP[1] + 0.12, HP[2] + 0.06], [0, HP[1] + 0.26, HP[2] + 0.1], [0, HP[1] + 0.42, HP[2] + 0.07]], [0.036, 0.024, 0.002], { n: 7, m: 8, fur: 0.12 }), t => mix(0xffe7a0, 0xffffff, t), { k: KIM, gl: 0.35 });
  if (T === 'lan') for (const s of [-1, 1]) K.add(head, () => loft([[s * 0.06, HP[1] + 0.13, HP[2] - 0.02], [s * 0.1, HP[1] + 0.24, HP[2] - 0.09], [s * 0.12, HP[1] + 0.3, HP[2] - 0.2]], [0.022, 0.016, 0.002], { n: 6, m: 6 }), 0xffe7a0, { k: KIM, gl: 0.2 });
  if (L.antler) for (const s of [-1, 1]) { // gạc phân nhánh
    const o = (x, y, v) => [s * x, HP[1] + y, HP[2] + v], ln = (P, r) => K.add(head, () => loft(P, r, { n: 6, m: 7 }), t => mix(L.antler, 0xffffff, t * 0.6), { k: KIM, gl: gl * 0.9 });
    ln([o(0.05, 0.11, -0.02), o(0.14, 0.24, -0.08), o(0.2, 0.4, -0.08), o(0.14, 0.56, -0.0)], [0.02, 0.018, 0.014, 0.002]); ln([o(0.1, 0.18, -0.055), o(0.13, 0.25, 0.04), o(0.11, 0.33, 0.08)], [0.013, 0.01, 0.002]); ln([o(0.175, 0.32, -0.085), o(0.26, 0.4, -0.06), o(0.28, 0.5, -0.03)], [0.012, 0.01, 0.002]); ln([o(0.2, 0.41, -0.08), o(0.24, 0.5, -0.13), o(0.22, 0.6, -0.15)], [0.011, 0.008, 0.002]);
  }
  if (L.flame) { const y0 = Y + B.wa * z * 0.86; for (let i = 0; i < 6; i++) flame(K, root, [0, y0 + (i ? 0 : 0.03), LZ * 0.62 - i * LZ * 0.25], 0.2 + 0.07 * Math.sin(i * 1.9 + 1), 0.05, 0.75); for (const l of legs) for (const s of [-1, 1]) flame(K, l.lo, [l.lo.at[0] + s * 0.03, 0.1, l.lo.at[2] - 0.03], 0.13, 0.026, 1.1); if (T === 'lang') flame(K, tails[0].b[2], [0, by + 0.12, bz - 0.5], 0.24, 0.06, 1); }
  if (L.crystal) for (let i = 0; i < 7; i++) { const a = i * 2.4, s = i % 2 ? 1 : -1, up = T === 'quy' ? 0.42 : B.wa; K.add(root, OCT, t => mix(acc, 0xffffff, 0.35), { k: KIM, gl: 0.4, p: [s * (0.04 + (i % 3) * 0.05), Y + up + 0.02, LZ * 0.55 - i * 0.14], s: [0.03, 0.09 + (i % 3) * 0.035, 0.03], r: [-0.4, a, -s * 0.35] }); }
  if (L.leafy) { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + (i % 5) * 0.035; K.add(root, () => feather([Math.cos(a) * r, Y + B.wa * z * (1.02 - r * 1.2), LZ * 0.7 - i * 0.065], [Math.cos(a) * 0.8, 0.5, -0.5], 0.17, 0.1, [0, 1, 0], 0.05), t => mix(dark(acc, 0.6), acc, t), { k: VU }); } for (const s of [-1, 1]) K.add(head, () => feather([0, HP[1] + 0.17, HP[2]], [s * 0.7, 0.8, 0.1], 0.17, 0.1, [0, 0.4, 1], 0.03), t => mix(dark(acc, 0.65), acc, t), { k: VU }); }
  // --- mai rùa và rắn
  const snake = [], oMai = K.o;
  if (L.shell) {
    const w = 0.4 * bk, h = 0.37 * bk, R = [w, h, 0.62], o = [0, Y + 0.0, -0.05], sh = C(L.shell), seam = gl ? acc : mix(sh, acc, 0.35), pl = { k: KIM, p: o };
    K.add(root, () => new THREE.SphereGeometry(1, 28, 9, 0, TAU, 0, Math.PI / 2), seam, { k: TRON, gl: gl ? 0.55 : 0, p: o, s: R });
    const pc = (a, i) => (t, x, n, p) => mix(dark(sh, 0.85 + 0.25 * ((i * 7) % 3) / 2), mix(sh, acc, 0.45), sm(0.75, 1, n[1]) * 0.6 + (L.rocky ? 0.25 * Math.max(0, Math.sin(p[0] * 40) * Math.cos(p[2] * 37)) : 0));
    K.add(root, () => plate(0, TAU / 2, 0, 0.36, R), pc(0, 0), pl); K.add(root, () => plate(TAU / 2, TAU, 0, 0.36, R), pc(0, 1), pl);
    for (let i = 0; i < 6; i++) K.add(root, () => plate((i - 0.5) / 6 * TAU, (i + 0.5) / 6 * TAU, 0.36, 0.92, R, 0.05), pc(1, i), pl); for (let i = 0; i < 12; i++) K.add(root, () => plate((i - 0.5) / 12 * TAU, (i + 0.5) / 12 * TAU, 0.92, 1.42, R, 0.03), pc(2, i), pl);
    K.add(root, () => { const g = new THREE.TorusGeometry(1, 0.075, 7, 32).rotateX(Math.PI / 2); return g; }, mix(sh, acc, 0.55), { k: KIM, p: [o[0], o[1] + 0.005, o[2]], s: [w * 1.02, 0.55, 0.64] }); K.add(root, BALL, soft, { k: VAY, p: [0, Y - 0.04, -0.04], s: [w * 0.94, 0.16, 0.58] });
  }
  K.T.mai = [oMai, K.o];
  if (L.snake) { // rắn quấn mai (Huyền Vũ)
    const c = C(L.snake), top = Y + 0.44 * bk, P = []; for (let i = 0; i <= 10; i++) { const a = 2.6 + i * 0.62, r = 0.36 * bk - i * 0.012; P.push([Math.sin(a) * r, Y + 0.16 * bk + i * 0.027 * bk, Math.cos(a) * r * 1.35 - 0.05]); }
    const e = P[10]; const Q = [e, [e[0] * 0.4 - 0.04, top + 0.12, e[2] * 0.4 - 0.18], [0, top + 0.32, -0.3], [0, top + 0.5, -0.16], [0, top + 0.54, 0.0]], bs = [[0, top, -0.25], [0, top + 0.3, -0.28], [0, top + 0.52, -0.08]]; let pr = root; for (const b of bs) snake.push(pr = K.bone(pr, b)); const sc = (t, a, n) => mix(mix(c, 0xe8ffe0, sm(0, -0.8, n[1]) * 0.6), dark(c, 0.55), sm(0.5, 0.9, Math.sin(t * 60)) * 0.6);
    K.add(root, () => loft(P, [0.004, 0.04, 0.055, 0.06, 0.062], { n: 9, m: 34, face: [0, 1, 0] }), sc, { k: VAY }); K.add(root, () => loft(Q, [0.062, 0.062, 0.058, 0.054, 0.05], { n: 9, m: 16 }), sc, { k: VAY, w: (p, t) => t < 0.4 ? [root, snake[0], sm(0.05, 0.35, t)] : t < 0.75 ? [snake[0], snake[1], sm(0.4, 0.7, t)] : [snake[1], snake[2], sm(0.75, 0.95, t)] });
    const h = [0, top + 0.55, 0.07], S = { w: 0.085, h: 0.06, d: 0.1, sn: 0.06, sw: 0.03, sh: 0.02, sy: -0.012, ck: 0.1 }; K.add(snake[2], () => headG(S, 14, 10), (t, a, n) => mix(c, 0xe8ffe0, sm(0, -0.8, n[1]) * 0.6), { k: VAY, p: h }); for (const s of [-1, 1]) { eye(K, snake[2], [s * 0.052, h[1] + 0.028, h[2] + 0.062], 0.018, s * 0.8, 0xffc020, { gl: 0.6, slit: 1 }); K.add(snake[2], () => loft([[0, h[1] - 0.02, h[2] + 0.15], [0, h[1] - 0.025, h[2] + 0.2], [s * 0.014, h[1] - 0.02, h[2] + 0.235]], [0.005, 0.004, 0.001], { n: 4, m: 4 }), 0xe03a4a, { k: TRON }); }
  }
  if (K.n && K.A) { K.T.chanThan = rChan; lonQuad(K, K.n, L, { T, B, Y, LZ, HP, H, head, root, legs, tails, legH, z, col, lw }); }
  const h0 = head.position.clone();
  return K.end({
    height: legH + 0.6 * bk, radius: 0.5 * bk,
    anim(st, t, dt, sp) {
      const c = t * (4 + sp * 1.6), a = Math.min(1, sp / 3), hop = T === 'tho' ? a : 0;
      for (const l of legs) { const f = c + (hop ? (l.f ? 0 : 2.2) : (l.x > 0) === !!l.f ? 0 : Math.PI), s = Math.sin(f); l.u.rotation.x = s * 0.62 * a; l.lo.rotation.x = Math.max(0, Math.cos(f)) * (l.f ? 0.95 : -0.75) * a + (l.f ? 0.03 : -0.03) * Math.sin(t * 2) * (1 - a); }
      const lunge = st.mode === 'atk' ? Math.sin(Math.min(1, st.p) * Math.PI) : 0, br = Math.sin(t * 2);
      root.position.y = Y + Math.abs(Math.sin(c)) * (0.05 + hop * 0.12) * a + br * 0.007; root.position.z = lunge * 0.3; root.rotation.x = lunge * 0.22 + Math.sin(c * 2) * 0.03 * a; root.scale.set(1 + br * 0.008, 1 + br * 0.012, 1);
      head.rotation.x = Math.sin(c * 2) * 0.05 * a - lunge * 0.35 + Math.sin(t * 0.9) * 0.05 * (1 - a); head.rotation.y = Math.sin(t * 0.6) * 0.28 * (1 - a) * (1 - lunge); head.rotation.z = Math.sin(t * 0.37 + 1) * 0.08 * (1 - a); head.position.copy(h0);
      ears.forEach((e, i) => { e.rotation.z = Math.pow(Math.max(0, Math.sin(t * 1.3 + i * 2.1)), 24) * 0.3 * (i ? -1 : 1); e.rotation.x = -(T === 'tho' ? 0.5 : 0.25) * a - lunge * 0.3; });
      tails.forEach(({ b, u }, i) => b.forEach((o, k) => { const p = t * (T === 'cho' ? 9 : 2.6) - k * 0.9 + i * 0.8, m = T === 'tho' || T === 'gau' ? 0.12 : 0.2; o.rotation.y = Math.sin(p) * m; o.rotation.x = Math.sin(p * 0.7 + 1) * 0.09 - (k ? 0 : a * 0.14); o.rotation.z = u ? Math.sin(p * 0.8) * 0.06 : 0; }));
      snake.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.8 - i * 0.8) * 0.14; o.rotation.x = Math.sin(t * 1.2 - i) * 0.06 + lunge * 0.3; });
    },
  });
}

// ======================================================================
// CHIM
// ======================================================================
function flyer(L, K) {
  const kind = L.bird || 'song'; if (kind === 'butterfly' || kind === 'firefly') return bug(L, K);
  const ph = kind === 'phoenix', ra = kind === 'raptor', sw = kind === 'swallow', pt = kind === 'pheasant', cr = kind === 'crow', Y = 1.5, col = C(L.body), acc = C(L.acc), gl = L.glow ? 0.3 : 0, white = col.getHSL({}).l > 0.75;
  const fly = K.bone(null, [0, Y, 0]), w = ra ? 0.2 : sw ? 0.135 : pt ? 0.185 : ph ? 0.155 : 0.16, nk = ph ? 0.3 : pt ? 0.2 : ra ? 0.05 : 0.03, HP = [0, Y + 0.09 + nk, 0.34 + nk * 0.5], head = K.bone(fly, [0, HP[1] - 0.04, HP[2] - 0.05]), hr = ra ? 0.125 : ph || pt ? 0.092 : 0.112;
  const bel = cr ? mix(col, acc, 0.35) : acc, bc = (n, k) => mix(mix(col, dark(col, 0.72), sm(0.4, 1, n[1])), bel, sm(0.1, -0.6, n[1]) * k);
  K.add(fly, () => loft([[0, Y + 0.02, -0.42], [0, Y + 0.01, -0.28], [0, Y - 0.01, -0.06], [0, Y - 0.01, 0.14], [0, Y + 0.06 + nk * 0.25, 0.28 + nk * 0.1], [0, HP[1] - 0.03, HP[2] - 0.03]], [0.012, w * 0.55, w, w * 0.98, ph || pt ? 0.082 : w * 0.72, hr * 0.72], { n: 14, m: 20 }), (t, a, n) => { const c = bc(n, 1); return ph || pt ? c.lerp(acc, sm(0.62, 0.72, t) * sm(0.9, 0.8, t) * 0.6) : c; }, { k: VU, w: (p, t) => [fly, head, sm(0.78, 1, t)] });
  K.T.than = [0, K.o];
  // đầu và mỏ
  const H = { w: hr, h: hr * 0.94, d: hr * 1.05, sn: 0.02, sw: 0.03, sh: 0.03, sy: -0.02, ck: 0.06 }, bk = cr ? 0x3a3036 : 0xf2c14a;
  K.add(head, () => headG(H, 16, 12), (t, a, n, p) => { const c = bc(n, 0.8); if (ra) c.lerp(mix(acc, 0xffffff, 0.3), sm(-0.02, 0.05, p[1] - HP[1]) * 0.75); if (sw) c.lerp(C(0xd8543a), sm(0, -0.05, p[1] - HP[1]) * sm(0.02, 0.07, p[2] - HP[2])); return c; }, { k: VU, p: HP }); K.T.dau = [K.T.than[1], K.o];
  for (const s of [-1, 1]) { eye(K, head, [s * hr * 0.66, HP[1] + hr * 0.2, HP[2] + hr * 0.66], ra ? 0.027 : 0.03, s * 0.82, L.eye ?? (ra ? 0xffc030 : ph ? 0xff8a3a : cr ? 0xff6a3a : 0x5a3a24), { gl: L.eye || gl ? 0.4 : 0 }); if (ra) K.add(head, () => loft([[s * 0.03, HP[1] + 0.05, HP[2] + 0.125], [s * 0.085, HP[1] + 0.075, HP[2] + 0.085], [s * 0.13, HP[1] + 0.1, HP[2] - 0.02]], [0.01, 0.018, 0.003], { n: 5, m: 5, face: [0, 1, 0] }), dark(col, 0.6)); }
  const bl = ra ? 0.13 : cr ? 0.17 : ph ? 0.12 : 0.1, bz = HP[2] + hr * 0.92; K.add(head, () => loft([[0, HP[1] - 0.006, bz - 0.02], [0, HP[1] - 0.008, bz + bl * 0.55], [0, HP[1] - (ra ? 0.07 : ph ? 0.035 : 0.022), bz + bl]], [[ra ? 0.045 : 0.032, ra ? 0.045 : 0.03], [ra ? 0.034 : 0.022, ra ? 0.036 : 0.02], 0.002], { n: 8, m: 7 }), bk, { k: KIM }); K.add(head, () => loft([[0, HP[1] - 0.036, bz - 0.02], [0, HP[1] - 0.042, bz + bl * 0.6]], [[0.026, 0.014], 0.003], { n: 6, m: 3 }), dark(bk, 0.75), { k: KIM });
  // mào
  if (ph) for (let i = -2; i <= 2; i++) K.add(head, () => feather([i * 0.01, HP[1] + hr * 0.8, HP[2] - 0.02], [i * 0.24, 0.9, -0.55], 0.25 - Math.abs(i) * 0.03, 0.05, [0, 0.5, 1], 0.06), t => mix(col, mix(acc, 0xffffff, 0.2), sm(0.3, 0.8, t)), { k: VU, gl: gl * 1.4 });
  else if (pt) { for (const s of [-1, 0, 1]) K.add(head, () => feather([s * 0.01, HP[1] + hr * 0.7, HP[2] - 0.03], [s * 0.18, 0.42, -0.9], 0.22, 0.05, [0, 1, 0], 0.05), acc, { k: VU }); for (const s of [-1, 1]) K.add(head, BEAD, 0xe0242a, { k: DA, p: [s * hr * 0.76, HP[1] - 0.018, HP[2] + hr * 0.5], s: [0.02, 0.036, 0.034] }); }
  else for (let i = 0; i < (ra ? 5 : 3); i++) K.add(head, () => feather([(i - (ra ? 2 : 1)) * 0.022, HP[1] + hr * 0.66, HP[2] - 0.03], [(i - (ra ? 2 : 1)) * 0.2, 0.3, -0.95], ra ? 0.17 : 0.1, 0.05, [0, 1, 0], -0.02), ra ? acc : dark(col, 0.8), { k: VU });
  for (const s of [-1, 1]) { // chân co, móng
    const x = 0.07 * s, y = Y - w * 0.9, c = cr ? 0x3a3036 : 0xe0a030; K.add(fly, () => loft([[x, y + 0.04, -0.05], [x, y - 0.05, -0.08], [x, y - (ra ? 0.14 : 0.1), -0.04]], [ra ? 0.045 : 0.024, ra ? 0.026 : 0.013, 0.011], { n: 6, m: 5 }), t => mix(col, c, sm(0.35, 0.5, t)), { k: TRON }); for (let i = -1; i <= 1; i++) K.add(fly, () => loft([[x, y - (ra ? 0.14 : 0.1), -0.04], [x + i * 0.025, y - (ra ? 0.17 : 0.115), 0.0], [x + i * 0.034, y - (ra ? 0.215 : 0.14), 0.012]], [0.01, 0.01, 0.001], { n: 5, m: 4 }), c, { k: KIM });
  }
  // cánh nhiều lớp lông, hai khớp: cánh trong và cánh ngoài
  const S = ra ? { a: 0.42, b: 0.44, l: 0.56, n: 8, w: 0.15, sp: 1 } : ph ? { a: 0.44, b: 0.46, l: 0.6, n: 9, w: 0.15, sp: 0.9 } : sw ? { a: 0.3, b: 0.42, l: 0.5, n: 8, w: 0.085, sp: 0.45 } : pt ? { a: 0.3, b: 0.26, l: 0.38, n: 7, w: 0.13, sp: 0.95 } : { a: 0.32, b: 0.32, l: 0.42, n: 7, w: 0.13, sp: 0.9 };
  const wings = [-1, 1].map(s => {
    const x0 = w * 0.62, y = Y + 0.06, zf = 0.12, b1 = K.bone(fly, [x0 * s, y, zf]), xm = x0 + S.a, b2 = K.bone(b1, [xm * s, y, zf + 0.05]), arm = k => k < 0.5 ? [s * (x0 + S.a * k * 2), y, zf + 0.05 * k * 2] : [s * (xm + S.b * (k - 0.5) * 2), y, zf + 0.05 - 0.1 * (k - 0.5) * 2 * (sw ? 2.2 : 1)];
    const wc = dark(col, 0.8), tipC = cr ? acc : white ? mix(acc, 0xa8c8e8, 0.4) : acc;
    K.add(b1, () => loft([[s * w * 0.2, y - 0.02, zf - 0.05], arm(0.12), arm(0.3), arm(0.5)], [[0.05, 0.05], 0.046, 0.034, 0.028], { n: 7, m: 6, face: [0, 1, 0] }), col, { k: VU }); K.add(b2, () => loft([arm(0.5), arm(0.75), arm(1)], [0.028, 0.02, 0.006], { n: 6, m: 5, face: [0, 1, 0] }), col, { k: VU });
    for (let i = 0; i < S.n; i++) { const k = i / (S.n - 1), o = arm(0.5 + k * 0.48), a = (1 - k) * 1.35 * S.sp + 0.12 + (sw ? 0.5 : 0); K.add(b2, () => feather([o[0], o[1] - 0.006 - i * 0.0015, o[2]], [s * Math.cos(a), 0, -Math.sin(a)], S.l * (0.72 + 0.34 * Math.sin(k * 2.2 + 0.4)), S.w * (ra ? 0.72 : 0.9), [0, 1, 0], -0.03), t => mix(col, tipC, sm(0.42, 0.78, t)), { k: VU, gl: gl * 0.5 }); }
    for (let i = 0; i < S.n; i++) { const k = i / (S.n - 1), o = arm(k * 0.5); K.add(b1, () => feather([o[0], o[1] - 0.008, o[2]], [s * 0.18, 0, -1], S.l * (0.6 + 0.12 * k), S.w * 1.05), t => mix(wc, tipC, sm(0.6, 0.88, t)), { k: VU, gl: gl * 0.4 }); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < S.n; i++) { const k = (i + r * 0.5) / S.n, o = arm(k * 0.94); K.add(k * 0.94 < 0.5 ? b1 : b2, () => feather([o[0], o[1] + 0.012 + (1 - r) * 0.006, o[2] + 0.02], [s * (0.25 + k * 0.85), 0, -1], S.l * (r ? 0.36 : 0.22) * (1 - k * 0.2), S.w * 0.9), t => mix(r ? dark(col, 0.92) : mix(col, 0xffffff, 0.1), r ? mix(col, tipC, 0.6) : mix(col, 0xffffff, 0.3), sm(0.5, 0.95, t)), { k: VU }); }
    return { b1, b2, s, arm };
  });
  // đuôi
  const tails = [], n = ph ? 5 : pt ? 3 : sw ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const u = i - (n - 1) / 2, o = [u * 0.026, Y + 0.02 - Math.abs(u) * 0.004, -0.32];
    if (ph || pt) { // lông đuôi dài có "mắt" ở chót
      const l = (ph ? 1.2 : 1.02) - Math.abs(u) * (ph ? 0.15 : 0.32), a = u * (ph ? 0.24 : 0.12), P = k => [o[0] + Math.sin(a) * l * k, o[1] + Math.sin(k * 3) * 0.1 - k * 0.1, o[2] - Math.cos(a) * l * k], bs = []; let pr = fly; for (let j = 0; j < 4; j++) { bs.push(pr = K.bone(pr, P(j * 0.25))); tails.push({ o: pr, j, u, e: j === 3 && P(1) }); }
      const wt = (p, t) => { const q = t * 4, j = Math.min(3, Math.floor(q)); return j ? [bs[j - 1], bs[j], sm(-0.5, 0.5, q - j)] : [bs[0], bs[0], 0]; };
      K.add(fly, () => loft([0, 0.25, 0.5, 0.75, 1].map(P), [[0.02, 0.008], [0.035, 0.008], [0.042, 0.008], [0.036, 0.008], [0.01, 0.004]], { n: 6, m: 16, face: [Math.cos(a), 0, Math.sin(a)], fur: 0.25 }), t => mix(col, acc, 0.5 + 0.5 * Math.sin(t * 19)), { k: VU, gl: gl * 0.6, w: wt });
      const e = P(1); for (const [r, c, dy] of [[0.085, acc, 0], [0.056, col, 0.006], [0.028, ph ? 0x2a6ad8 : 0x3a2a20, 0.012]]) K.add(bs[3], BEAD, c, { k: VU, gl: gl * 0.8, p: [e[0], e[1] + dy, e[2] - 0.02], s: [r * 0.72, 0.012, r * 1.15], r: [0, a, 0] });
    } else { const b = K.bone(fly, o); tails.push({ o: b, j: 0, u }); if (sw) K.add(b, () => feather(o, [u * 0.62, 0, -1], 0.62, 0.09), t => mix(col, acc, sm(0.7, 1, t) * 0.7), { k: VU }); else K.add(b, () => feather([o[0], o[1] - (i % 2) * 0.006, o[2]], [u * (ra ? 0.24 : 0.17), 0, -1], ra ? 0.5 : 0.36, ra ? 0.17 : 0.12), t => mix(col, acc, sm(0.62, 0.9, t)), { k: VU, gl: gl * 0.4 }); }
  }
  if (L.flame) for (let i = 0; i < 4; i++) flame(K, fly, [0, Y + w * 0.8, 0.16 - i * 0.12], 0.17, 0.04, 0.9);
  if (L.crystal) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) K.add(fly, OCT, 0xe8fbff, { k: KIM, gl: 0.35, p: [s * 0.07, Y + w * 0.86, 0.1 - i * 0.14], s: [0.02, 0.07, 0.02], r: [-0.5, 0, -s * 0.4] });
  if (K.n && K.A) lonFlyer(K, K.n, L, { ph, pt, ra, Y, w, HP, hr, fly, head, wings, tails, S, x0: w * 0.62 });
  const spd = ra ? 5 : ph ? 5.5 : sw ? 13 : 10, amp = ra || ph ? 0.5 : 0.7;
  return K.end({
    height: 2.0, radius: 0.5, flyer: true,
    anim(st, t, dt, sp) {
      const q = t * (st.mode === 'atk' ? 16 : spd), f = 0.1 + Math.sin(q) * amp, f2 = Math.sin(q - 0.9) * amp * 0.75;
      for (const o of wings) { o.b1.rotation.z = f * o.s; o.b2.rotation.z = f2 * o.s; o.b2.rotation.y = Math.max(0, -Math.cos(q)) * 0.22 * o.s; }
      fly.position.y = Y + Math.sin(t * 2.5) * 0.12; fly.rotation.x = Math.min(0.35, sp * 0.05); fly.position.z = 0; head.rotation.x = -fly.rotation.x * 0.7; head.rotation.y = Math.sin(t * 0.8) * 0.2;
      if (st.mode === 'atk') { const k = Math.sin(Math.min(1, st.p) * Math.PI); fly.position.y -= k * 0.8; fly.position.z = k * 0.6; fly.rotation.x = 0.6 * k; }
      for (const x of tails) { x.o.rotation.x = Math.sin(t * 3 - x.j * 0.7) * 0.13; x.o.rotation.y = Math.sin(t * 1.9 - x.j * 0.8 + x.u) * 0.07; }
    },
  });
}
// côn trùng: đom đóm và bướm
function bug(L, K) {
  const Y = 1.4, bf = L.bird === 'butterfly', col = C(L.body), acc = C(L.acc), dk = bf ? C(0x3a2a3a) : col, fly = K.bone(null, [0, Y, 0]), head = K.bone(fly, [0, Y + 0.03, 0.26]), HP = [0, Y + 0.05, 0.36];
  K.add(fly, () => loft([[0, Y - 0.03, bf ? -0.42 : -0.5], [0, Y - 0.03, -0.3], [0, Y - 0.01, -0.12], [0, Y, 0.02], [0, Y + 0.01, 0.16], [0, Y + 0.03, 0.28]], bf ? [0.01, 0.05, 0.06, 0.05, 0.085, 0.05] : [0.03, 0.16, 0.18, 0.12, 0.16, 0.09], { n: 12, m: 18 }), t => bf ? mix(dk, acc, sm(0.4, 0.9, Math.sin(t * 40)) * sm(0.55, 0.45, t) * 0.6) : t < 0.5 ? mix(acc, dk, sm(0.75, 0.95, Math.sin(t * 40))) : dk, { k: bf ? LONG : TRON }); K.T.than = [0, K.o];
  if (!bf) K.add(fly, BALL, acc, { k: TRON, gl: 0.95, p: [0, Y - 0.05, -0.32], s: [0.145, 0.13, 0.17] }); else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tuft(K, fly, [Math.cos(a) * 0.05, Y + 0.02 + Math.sin(a) * 0.05, 0.25], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, -0.4], 0.1, 0.035, mix(acc, 0xffffff, 0.4)); }
  K.add(head, BALL, dk, { k: TRON, p: HP, s: [0.115, 0.105, 0.1] });
  for (const s of [-1, 1]) {
    eye(K, head, [s * 0.066, HP[1] + 0.012, HP[2] + 0.068], 0.05, s * 0.6, bf ? 0xff8ad0 : 0xd8f060, { gl: 0.3 }); K.add(head, BEAD, 0xf08a94, { k: DA, ao: 0, p: [s * 0.07, HP[1] - 0.052, HP[2] + 0.066], s: [0.02, 0.011, 0.01] });
    K.add(head, () => loft([[s * 0.035, HP[1] + 0.085, HP[2] + 0.03], [s * 0.07, HP[1] + 0.2, HP[2] + 0.07], [s * 0.14, HP[1] + 0.28, HP[2] + 0.13]], [0.009, 0.006, 0.005], { n: 5, m: 7 }), dk, { k: TRON }); K.add(head, BEAD, acc, { k: TRON, gl: 0.5, p: [s * 0.14, HP[1] + 0.285, HP[2] + 0.135], s: 0.024 });
    for (let i = 0; i < 3; i++) K.add(fly, () => loft([[s * 0.05, Y - 0.05, 0.16 - i * 0.08], [s * 0.13, Y - 0.12, 0.17 - i * 0.1], [s * 0.1, Y - 0.22, 0.18 - i * 0.12]], [0.012, 0.009, 0.004], { n: 5, m: 5 }), dk, { k: TRON });
  }
  // cánh: lưới tỏa từ gốc, viền sẫm có chấm, trong lòng chuyển màu
  const fan = (s, y, z0, R, a0, a1, c) => ({ f: () => { const n = 12, m = 5, pos = [], uv = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + (a1 - a0) * k, r = R(k) * j / m; pos.push(s * Math.cos(a) * r, y + Math.sin(j / m * 3) * 0.015, z0 + Math.sin(a) * r); uv.push(k, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }, c });
  const rim = mix(col, 0x141a3a, 0.72), up = (t, a) => t > 0.92 ? rim : t > 0.72 ? (Math.floor(a * 12) % 2 ? mix(acc, 0xffffff, 0.5) : rim) : mix(mix(acc, 0xffffff, 0.3), col, sm(0.15, 0.6, t)), ve = (t, a) => mix(0xeafaff, 0xa8d8e8, sm(0.4, 0.9, Math.sin(a * 24)) * 0.6 + t * 0.2);
  const wings = [-1, 1].map(s => {
    const b = K.bone(fly, [0.05 * s, Y + 0.07, 0.1]), y = Y + 0.07, W = bf ? [fan(s, y, 0.12, k => 1.02 * (0.68 + 0.34 * Math.sin(k * 2.6 + 0.2)), -0.12, 1.0, up), fan(s, y - 0.012, 0.06, k => 0.72 * (0.72 + 0.3 * Math.sin(k * 3.1)) * (1 + 0.1 * Math.cos(k * 25)), -1.25, -0.1, up)] : [fan(s, y, 0.06, k => 0.85 * Math.pow(Math.sin(k * Math.PI), 0.5) + 0.05, -0.32, 0.18, ve), fan(s, y - 0.02, 0.0, k => 0.6 * Math.pow(Math.sin(k * Math.PI), 0.5) + 0.05, -0.85, -0.35, ve)];
    for (const o of W) K.add(b, o.f, (t, a) => o.c(t, a), { k: TRON, gl: bf ? 0.22 : 0.15, ao: 0 }); return b;
  });
  if (K.n && K.A) lonBug(K, K.n, L, { bf, Y, HP, fly, head, wings, fan });
  return K.end({
    height: 1.8, radius: 0.45, flyer: true,
    anim(st, t, dt, sp) {
      const f = bf ? 0.35 + Math.sin(t * (st.mode === 'atk' ? 14 : 7)) * 0.75 : 0.2 + Math.sin(t * 42) * 0.45, k = st.mode === 'atk' ? Math.sin(Math.min(1, st.p) * Math.PI) : 0; wings[0].rotation.z = -f; wings[1].rotation.z = f;
      fly.position.set(Math.sin(t * 1.7) * 0.12, 1.4 + Math.sin(t * 2.9) * 0.16 - k * 0.7, k * 0.6); fly.rotation.x = Math.min(0.25, sp * 0.04) + k * 0.4; head.rotation.y = Math.sin(t * 0.9) * 0.2;
    },
  });
}

// ======================================================================
// LINH THỂ TRÒN: giọt nước, lửa, hồn, cóc
// ======================================================================
function blob(L, K) {
  if (L.toad) return toad(L, K);
  const Y = L.ghost ? 1.1 : 0.42, col = C(L.body), acc = C(L.acc), core = K.bone(null, [0, Y, 0]), body = K.bone(core, [0, Y - 0.3, 0]), ex = [], g = L.flame ? 0.55 : 0.2;
  const drop = (H, R, top) => { const n = 22, m = 18, p = []; for (let j = 0; j <= m; j++) { const k = j / m, t = k * Math.PI; p.push(new THREE.Vector2(Math.max(1e-4, Math.sin(t) * R * (k > 0.55 ? 1 - Math.pow((k - 0.55) / 0.45, 1.5) * 0.35 : 1)), Y - Math.cos(t) * H + Math.pow(k, 7) * top)); } return new THREE.LatheGeometry(p, n); };
  if (L.ghost) { // hồn phách: thân lụa cuộn đuôi, hai tay ngắn, vòng ngọc
    const ta = K.bone(body, [0, Y - 0.35, -0.05]), tb = K.bone(ta, [0, Y - 0.65, -0.15]);
    K.add(body, () => loft([[0, Y + 0.42, -0.02], [0, Y + 0.34, 0], [0, Y + 0.1, 0.02], [0, Y - 0.2, 0], [0, Y - 0.5, -0.1], [0.06, Y - 0.78, -0.3], [-0.04, Y - 0.86, -0.52]], [0.02, 0.24, 0.36, 0.3, 0.19, 0.09, 0.004], { n: 18, m: 24 }), (t, a, n) => mix(mix(col, acc, 0.35), t > 0.5 ? acc : dark(col, 0.85), sm(0.35, 1, t) * 0.8), { k: 1, gl: 0.3, w: (p, t) => t < 0.72 ? [body, ta, sm(0.45, 0.7, t)] : [ta, tb, sm(0.72, 0.9, t)] }); K.T.than = [0, K.o];
    for (const s of [-1, 1]) { const b = K.bone(body, [0.3 * s, Y - 0.02, 0.05]); ex.push({ b, s, tay: 1 }); K.add(b, () => loft([[s * 0.27, Y, 0.04], [s * 0.42, Y - 0.08, 0.14], [s * 0.46, Y - 0.04, 0.3]], [0.07, 0.085, 0.012], { n: 9, m: 8 }), t => mix(col, acc, t), { k: 1, gl: 0.3 }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, b = i ? ex.at(-1).b : K.bone(core, [0, Y, 0]); if (!i) ex.push({ b, vong: 1 }); K.add(b, BEAD, mix(acc, 0xffffff, 0.3), { k: KIM, gl: 0.6, p: [Math.sin(a) * 0.55, Y - 0.16, Math.cos(a) * 0.55], s: 0.042 }); } ex.push({ b: ta, duoi: 1 }, { b: tb, duoi: 2 });
  } else {
    K.add(body, () => drop(0.4, 0.45, L.flame ? 0.18 : 0.26), (t, a, n, p) => mix(mix(dark(col, 0.8), col, sm(-0.8, 0.2, n[1])), L.flame ? mix(acc, 0xffffff, 0.2) : mix(acc, col, 0.3), L.flame ? sm(0.05, -0.38, p[1] - Y) : sm(0.1, 0.55, p[1] - Y)), { k: L.flame ? TRON : KIM, gl: g }); K.T.than = [0, K.o];
    if (L.flame) for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, m = i === 8, b = K.bone(body, m ? [0, Y + 0.25, -0.04] : [Math.cos(a) * 0.24, Y + 0.18, Math.sin(a) * 0.24]); ex.push({ b, i }); flame(K, b, b.at, m ? 0.6 : 0.36 + (i % 2) * 0.1, m ? 0.15 : 0.1, 0.35, 0.8); }
    else for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = i ? ex[0].b : K.bone(core, [0, Y, 0]); if (!i) ex.push({ b, vong: 1 }); K.add(b, () => new THREE.LatheGeometry([[0, -0.05], [0.036, -0.035], [0.045, 0], [0.026, 0.04], [0.0, 0.09]].map(q => new THREE.Vector2(...q)), 8), mix(col, 0xffffff, 0.4), { k: KIM, gl: 0.3, p: [Math.sin(a) * 0.62, Y + 0.05 + (i % 2) * 0.14, Math.cos(a) * 0.62] }); }
    for (const s of [-1, 1]) K.add(body, BALL, L.flame ? col : mix(col, 0xffffff, 0.2), { k: KIM, gl: g, p: [s * 0.2, Y - 0.38, 0.16], s: [0.12, 0.05, 0.15] });
  }
  const f = L.ghost ? 0.335 : 0.4, ey = Y + 0.08; for (const s of [-1, 1]) { eye(K, body, [s * 0.15, ey, f], 0.075, s * 0.36, L.eye ?? (L.flame ? 0x8a2a10 : L.ghost ? 0xf0b8ff : 0x2a6ab8), { gl: 0.2 }); K.add(body, BEAD, 0xff8a9a, { k: DA, ao: 0, p: [s * 0.235, ey - 0.1, f - 0.045], s: [0.04, 0.02, 0.014], r: [0, s * 0.6, 0] }); }
  K.add(body, () => loft([[-0.05, ey - 0.075, f + 0.035], [0, ey - 0.1, f + 0.045], [0.05, ey - 0.075, f + 0.035]], [0.004, 0.009, 0.004], { n: 5, m: 6, face: [0, 1, 0] }), 0x4a2030, { k: TRON, ao: 0 });
  if (K.n && K.A) lonBlob(K, K.n, L, { Y, core, body, ex });
  return K.end({
    height: L.ghost ? 2.0 : 1.2, radius: 0.5,
    anim(st, t, dt, sp) {
      const sq = Math.sin(t * (5 + sp)); body.scale.set(1 + sq * 0.05, 1 - sq * 0.07, 1 + sq * 0.05); core.position.y = L.ghost ? 1.1 + Math.sin(t * 2) * 0.15 : 0.42 + Math.abs(sq) * 0.08 * Math.min(1, sp);
      for (const x of ex) if (x.vong) { x.b.rotation.y = t * 0.8; x.b.position.y = Math.sin(t * 1.6) * 0.05; } else if (x.tay) x.b.rotation.z = Math.sin(t * 2.4 + x.s) * 0.25 * x.s; else if (x.duoi) { x.b.rotation.z = Math.sin(t * 2.2 - x.duoi) * 0.2; x.b.rotation.x = Math.sin(t * 1.7 - x.duoi) * 0.14 + Math.min(0.4, sp * 0.08); } else { x.b.scale.y = 0.95 + Math.sin(t * 12 + x.i * 2) * 0.24; x.b.rotation.z = Math.sin(t * 7 + x.i) * 0.1; }
      core.scale.setScalar(st.mode === 'atk' || st.mode === 'cast' ? 1 + Math.sin(Math.min(1, st.p) * Math.PI) * 0.25 : 1);
    },
  });
}
function toad(L, K) {
  const Y = 0.42, col = C(L.body), acc = C(L.acc), gold = acc.getHSL({}).l < 0.6, bel = mix(col, 0xfff6dc, 0.65), spot = gold ? dark(col, 0.62) : mix(col, 0x1a7a60, 0.5), core = K.bone(null, [0, Y, 0]), body = K.bone(core, [0, Y - 0.3, 0]);
  K.add(body, () => loft([[0, Y - 0.16, -0.5], [0, Y - 0.12, -0.38], [0, Y + 0.0, -0.1], [0, Y + 0.08, 0.16], [0, Y + 0.08, 0.36], [0, Y + 0.05, 0.47]], [0.03, [0.3, 0.2], [0.46, 0.32], [0.42, 0.29], [0.31, 0.19], [0.06, 0.03]], { n: 20, m: 20 }), (t, a, n, p) => mix(mix(col, spot, sm(0.55, 0.8, Math.sin(p[0] * 17 + 1) * Math.cos(p[2] * 15)) * sm(0.2, 0.6, n[1]) * 0.8), bel, sm(0, -0.45, n[1])), { k: VAY }); K.T.than = [0, K.o];
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.1 + (i % 4) * 0.075, x = Math.cos(a) * r, z = -0.12 + Math.sin(a) * r; K.add(body, BEAD, mix(col, gold ? 0xfff0b0 : 0xe8fff4, 0.35), { k: KIM, p: [x, Y + 0.31 - r * r * 1.5 + (z > 0 ? 0.05 : 0), z], s: [0.036, 0.026, 0.036] }); }
  K.add(body, () => loft([[-0.32, Y + 0.09, 0.24], [-0.2, Y + 0.0, 0.42], [0, Y - 0.02, 0.485], [0.2, Y + 0.0, 0.42], [0.32, Y + 0.09, 0.24]], [0.004, 0.01, 0.011, 0.01, 0.004], { n: 5, m: 18, face: [0, 1, 0] }), 0x4a2a20, { k: TRON, ao: 0 });
  for (const s of [-1, 1]) {
    K.add(body, BALL, col, { k: VAY, p: [s * 0.2, Y + 0.31, 0.24], s: [0.115, 0.115, 0.11] }); eye(K, body, [s * 0.215, Y + 0.335, 0.315], 0.078, s * 0.42, L.eye ?? (gold ? 0xe03a2a : 0xf0c040), { gl: 0.2 }); K.add(body, BEAD, 0x3a2420, { k: TRON, p: [s * 0.045, Y + 0.13, 0.45], s: [0.011, 0.008, 0.008] });
    K.add(body, () => loft([[s * 0.34, Y - 0.05, -0.12], [s * 0.5, Y + 0.0, 0.06], [s * 0.53, Y - 0.2, -0.12], [s * 0.45, 0.06, -0.2]], [0.1, 0.13, 0.08, 0.05], { n: 10, m: 12 }), (t, a, n) => mix(col, bel, sm(0, -0.6, n[1]) * 0.6), { k: VAY }); K.add(body, () => loft([[s * 0.28, Y - 0.08, 0.26], [s * 0.38, Y - 0.2, 0.32], [s * 0.34, 0.05, 0.36]], [0.09, 0.066, 0.045], { n: 8, m: 8 }), col, { k: VAY });
    for (let i = -1; i <= 1; i++) { K.add(body, () => loft([[s * 0.34, 0.045, 0.36], [s * 0.36 + i * 0.05, 0.035, 0.45], [s * 0.36 + i * 0.075, 0.022, 0.51]], [0.03, 0.02, 0.018], { n: 6, m: 4 }), mix(col, acc, gold ? 0.7 : 0.25), { k: VAY }); K.add(body, () => loft([[s * 0.45, 0.045, -0.2], [s * 0.52 + i * 0.05, 0.035, -0.05], [s * 0.54 + i * 0.09, 0.022, 0.03]], [0.035, 0.024, 0.02], { n: 6, m: 4 }), mix(col, acc, gold ? 0.7 : 0.25), { k: VAY }); }
  }
  // cóc vàng ngậm đồng tiền, cóc ngọc ngậm viên châu
  if (gold) for (const [r, t, a] of [[0.085, 0.018, 0], [0.032, 0.01, Math.PI / 4]]) K.add(body, () => new THREE.TorusGeometry(r, t, a ? 4 : 7, a ? 4 : 20), 0xffd860, { k: KIM, gl: 0.15, p: [0, Y - 0.09, 0.485], r: [-0.12, 0, a] }); else K.add(body, BALL, 0xd8fff0, { k: KIM, gl: 0.4, p: [0, Y - 0.06, 0.5], s: 0.062 });
  if (K.n && K.A) lonToad(K, K.n, L, { Y, body });
  return K.end({
    height: 1.2, radius: 0.5,
    anim(st, t, dt, sp) { const sq = Math.sin(t * (3 + sp)), k = st.mode === 'atk' || st.mode === 'cast' ? Math.sin(Math.min(1, st.p) * Math.PI) : 0, a = Math.min(1, sp / 2); body.scale.set(1 + sq * 0.02, 1 + sq * 0.035, 1 + sq * 0.015); core.position.y = 0.42 + Math.abs(Math.sin(t * 5)) * 0.2 * a; core.rotation.x = -Math.cos(t * 5) * 0.12 * a; core.scale.setScalar(1 + k * 0.25); },
  });
}

// ======================================================================
// HAI CHÂN: tinh linh cây, vượn sấm
// ======================================================================
function biped(L, K) {
  const col = C(L.body), acc = C(L.acc), gl = L.glow ? 0.35 : 0, tree = L.leafy, HY = 0.8, hips = K.bone(null, [0, HY, 0]), chest = K.bone(hips, [0, HY + 0.05, 0]), head = K.bone(chest, [0, HY + (tree ? 0.55 : 0.78), tree ? 0 : 0.12]), dk = dark(col, 0.62);
  const bark = (t, a, n, p) => mix(col, dk, sm(0.1, 0.9, Math.sin(Math.atan2(p[0], p[2]) * 9 + p[1] * 7)) * 0.7);
  const legs = [-1, 1].map(s => { const x = s * (tree ? 0.13 : 0.17), u = K.bone(hips, [x, HY, 0]); K.add(u, () => loft([[x * 0.9, HY + 0.06, 0], [x * 1.15, HY - 0.2, 0.05], [x * 1.1, HY - 0.5, -0.02], [x * 1.1, 0.06, 0.0], [x * 1.1, 0.03, 0]], tree ? [0.09, 0.085, 0.06, 0.075, 0.04] : [0.1, 0.14, 0.09, 0.07, 0.04], { n: 9, m: 11 }), tree ? bark : col); K.add(u, BALL, tree ? dk : mix(col, 0xe8c0a0, 0.5), { k: tree ? LONG : DA, p: [x * 1.15, 0.045, 0.06], s: [0.085, 0.05, 0.14] }); return u; });
  const oThan = K.o; let hy = head.at[1];
  if (tree) { // gốc cây có mặt, tán lá làm tóc
    K.add(chest, () => loft([[0, HY - 0.14, 0], [0, HY - 0.05, 0], [0, HY + 0.25, 0.01], [0, HY + 0.6, 0], [0, HY + 0.88, -0.02], [0, HY + 0.96, -0.02]], [0.06, 0.2, 0.23, 0.25, 0.2, 0.06], { n: 18, m: 16, fur: 0.05 }), bark, { w: (p, t) => [chest, head, sm(0.35, 0.7, t)] }); K.T.than = K.T.dau = [oThan, K.o];
    for (const [x, y, z, r] of [[0, 1.1, -0.03, 0.25], [0.2, 1.0, 0.0, 0.18], [-0.2, 1.0, -0.02, 0.19], [0.05, 1.0, -0.2, 0.2], [0.02, 0.98, 0.12, 0.15]]) K.add(head, BALL, (t, a, n) => mix(dark(acc, 0.5), acc, sm(-0.5, 0.9, n[1])), { k: VU, p: [x, HY + y, z], s: [r, r * 0.72, r] });
    for (let i = 0; i < 46; i++) { const k = i / 45, a = i * 2.4, y = 1 - k * 1.25, r = Math.sqrt(Math.max(0.05, 1 - y * y * 0.95)) * 0.3; K.add(head, () => feather([Math.cos(a) * r * 0.75, HY + 0.95 + y * 0.2, Math.sin(a) * r * 0.75 - 0.03], [Math.cos(a), y - 0.75, Math.sin(a)], 0.25, 0.17, [Math.cos(a), 1.1, Math.sin(a)], 0.05), t => mix(dark(acc, 0.55 + 0.3 * k), mix(acc, 0xf4ff9a, 0.25), sm(0.1, 1, t)), { k: VU }); }
    for (let i = 0; i < 4; i++) K.add(head, BEAD, i % 2 ? 0xffb8d0 : 0xfff0b0, { k: TRON, gl: 0.3, p: [Math.cos(i * 1.7 + 0.6) * 0.25, HY + 1.05 + (i % 3) * 0.05, Math.sin(i * 1.7 + 0.6) * 0.25], s: 0.04 });
    for (const s of [-1, 1]) { eye(K, head, [s * 0.095, HY + 0.66, 0.222], 0.058, s * 0.36, 0x5ab84a, { gl: 0.25 }); K.add(head, BEAD, 0xe88a70, { k: DA, ao: 0, p: [s * 0.15, HY + 0.57, 0.197], s: [0.034, 0.018, 0.012], r: [0, s * 0.6, 0] }); }
    K.add(head, () => loft([[-0.04, HY + 0.565, 0.247], [0, HY + 0.545, 0.252], [0.04, HY + 0.565, 0.247]], [0.004, 0.009, 0.004], { n: 5, m: 5, face: [0, 1, 0] }), 0x2a1610, { k: TRON, ao: 0 });
  } else { // vượn: ngực vồng, vai rộng, mặt trần, lông dựng tích điện
    K.add(chest, () => loft([[0, HY - 0.16, -0.02], [0, HY - 0.06, -0.02], [0, HY + 0.22, 0.02], [0, HY + 0.5, 0.05], [0, HY + 0.7, 0.05], [0, HY + 0.84, 0.08]], [0.06, [0.24, 0.2], [0.27, 0.24], [0.38, 0.27], [0.27, 0.2], 0.1], { n: 18, m: 18, fur: 0.04 }), (t, a, n) => mix(col, mix(col, 0xffffff, 0.3), sm(0.5, 0.95, n[2]) * 0.8)); K.T.than = [oThan, K.o];
    hy = HY + 0.92; const H = { w: 0.185, h: 0.19, d: 0.17, sn: 0.07, sw: 0.07, sh: 0.055, sy: -0.075, ck: 0.12 }, HP = [0, hy, 0.14]; K.add(head, () => headG(H), (t, a, n, p) => { const x = p[0] / 0.13, y = (p[1] - hy + 0.02) / 0.14; return mix(col, mix(0xe8c0a0, acc, 0.15), sm(1.05, 0.8, Math.hypot(x, y)) * sm(0.05, 0.1, p[2] - HP[2])); }, { p: HP }); K.T.dau = [K.T.than[1], K.o];
    for (const s of [-1, 1]) { eye(K, head, [s * 0.062, hy + 0.025, HP[2] + 0.158], 0.034, s * 0.3, acc, { gl: 0.6 }); K.add(head, BALL, 0xe0b090, { k: DA, p: [s * 0.185, hy, HP[2] - 0.02], s: [0.03, 0.055, 0.045] }); K.add(head, () => loft([[s * 0.01, hy + 0.055, HP[2] + 0.172], [s * 0.07, hy + 0.085, HP[2] + 0.158], [s * 0.13, hy + 0.08, HP[2] + 0.1]], [0.012, 0.018, 0.005], { n: 5, m: 5, face: [0, 1, 0] }), dk); K.add(head, BEAD, 0x2a1a18, { k: TRON, p: [s * 0.016, hy - 0.045, HP[2] + 0.232], s: [0.009, 0.007, 0.006] }); }
    K.add(head, () => loft([[-0.055, hy - 0.095, HP[2] + 0.2], [0, hy - 0.105, HP[2] + 0.225], [0.055, hy - 0.095, HP[2] + 0.2]], [0.003, 0.007, 0.003], { n: 5, m: 6, face: [0, 1, 0] }), 0x3a1a18, { k: TRON, ao: 0 });
    for (let i = 0; i < 9; i++) tuft(K, head, [Math.sin(i * 0.7 - 2.8) * 0.1, hy + 0.14, HP[2] - 0.02 - (i % 3) * 0.05], [Math.sin(i * 0.7 - 2.8) * 0.6, 0.9, -0.3], 0.17, 0.042, t => mix(col, acc, t), { gl: gl }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tuft(K, chest, [s * (0.27 + i * 0.03), HY + 0.68 - i * 0.05, -0.02 - i * 0.03], [s * 0.7, 0.55, -0.5], 0.2, 0.055, t => mix(col, acc, t), { gl: gl * 0.8 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add(chest, () => loft([[0, HY + 0.5 - i * 0.12, 0.325 - i * 0.022], [s * 0.08, HY + 0.56 - i * 0.12, 0.32 - i * 0.022], [s * 0.18, HY + 0.54 - i * 0.12, 0.275 - i * 0.022]], [0.012, 0.018, 0.002], { n: 5, m: 6, face: [0, 1, 0] }), acc, { k: TRON, gl: 0.7 });
  }
  const oTay = K.o, arms = [-1, 1].map(s => {
    const x = s * (tree ? 0.24 : 0.35), y = HY + (tree ? 0.42 : 0.62), b = K.bone(chest, [x, y, 0]);
    K.add(b, () => loft([[x * 0.75, y + 0.02, 0], [x * 1.12, y - 0.06, 0], [x * 1.25, y - 0.32, 0.03], [x * 1.18, y - 0.58, 0.08]], tree ? [0.05, 0.05, 0.036, 0.04] : [0.1, 0.13, 0.095, 0.075], { n: 9, m: 11 }), tree ? bark : col);
    if (tree) for (let i = -1; i <= 1; i++) { K.add(b, () => loft([[x * 1.18, y - 0.56, 0.08], [x * 1.18 + i * 0.05, y - 0.66, 0.11], [x * 1.18 + i * 0.07, y - 0.72, 0.15]], [0.026, 0.016, 0.003], { n: 5, m: 5 }), dk); K.add(b, () => feather([x * 1.15, y - 0.2 - (i + 1) * 0.12, 0], [s, 0.4, i * 0.5], 0.14, 0.08, [0, 1, 0], 0.03), t => mix(dark(acc, 0.6), acc, t), { k: VU }); }
    else { K.add(b, BALL, mix(col, 0xe8c0a0, 0.5), { k: DA, p: [x * 1.17, y - 0.64, 0.1], s: [0.08, 0.095, 0.085] }); for (let i = 0; i < 4; i++) K.add(b, () => loft([[x * 1.17 + (i - 1.5) * 0.036, y - 0.69, 0.13], [x * 1.17 + (i - 1.5) * 0.038, y - 0.76, 0.14], [x * 1.17 + (i - 1.5) * 0.034, y - 0.79, 0.1]], [0.022, 0.02, 0.012], { n: 6, m: 4 }), mix(col, 0xe8c0a0, 0.5), { k: DA }); }
    return b;
  });
  if (K.n && K.A) { K.T.tay = [oTay, K.o]; lonBiped(K, K.n, L, { tree, HY, chest, head, hips, arms, legs }); }
  return K.end({
    height: 2.0, radius: L.furry ? 0.6 : 0.45,
    anim(st, t, dt, sp) {
      const c = t * (4 + sp * 1.2), a = Math.min(1, sp / 2.5); legs[0].rotation.x = Math.sin(c) * 0.6 * a; legs[1].rotation.x = -Math.sin(c) * 0.6 * a; hips.position.y = HY + Math.abs(Math.cos(c)) * 0.05 * a;
      arms[0].rotation.x = -Math.sin(c) * 0.5 * a + Math.sin(t * 1.8) * 0.04; arms[1].rotation.x = Math.sin(c) * 0.5 * a - Math.sin(t * 1.8) * 0.04; chest.rotation.x = Math.sin(t * 1.8) * 0.03; head.rotation.y = Math.sin(t * 0.7) * 0.25 * (1 - a); head.rotation.z = Math.sin(t * 1.1) * 0.05;
      if (st.mode === 'atk') { const p = Math.min(1, st.p), k = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6; arms[1].rotation.x = -2.6 * k + (p > 0.4 ? 1.2 * (1 - k) : 0); arms[0].rotation.x = -1.2 * k; chest.rotation.x = 0.35 * (p > 0.4 ? k : 0) - 0.15 * (p <= 0.4 ? k : 0); }
      if (st.mode === 'cast') { arms[0].rotation.x = arms[1].rotation.x = -2.4; arms[0].rotation.z = -0.4; arms[1].rotation.z = 0.4; } else { arms[0].rotation.z = -0.12; arms[1].rotation.z = 0.12; }
    },
  });
}

// ======================================================================
// NHỆN
// ======================================================================
function spider(L, K) {
  const Y = 0.55, col = C(L.body), acc = C(L.acc), core = K.bone(null, [0, Y, 0]), ab = K.bone(core, [0, Y + 0.04, -0.12]), dk = dark(col, 0.6);
  K.add(ab, () => loft([[0, Y + 0.05, -0.1], [0, Y + 0.09, -0.2], [0, Y + 0.17, -0.45], [0, Y + 0.12, -0.72], [0, Y + 0.02, -0.88]], [0.06, 0.2, [0.36, 0.31], [0.26, 0.23], 0.012], { n: 18, m: 18 }), (t, a, n, p) => { const x = Math.abs(p[0]), v = sm(0.03, 0, Math.abs(x - 0.05 - 0.07 * Math.abs(Math.sin(p[2] * 13)))) * sm(0.2, 0.5, n[1]); return mix(mix(col, dk, sm(0.4, 0.9, Math.sin(p[2] * 26)) * 0.6), acc, v); }, { k: L.rocky ? VAY : LONG }); K.T.bung = [0, K.o];
  for (let i = 0; i < 4; i++) K.add(ab, BEAD, acc, { k: KIM, gl: 0.45, p: [0, Y + 0.475 - Math.abs(i - 1.2) * 0.045, -0.3 - i * 0.12], s: [0.05 - i * 0.006, 0.02, 0.045] }); if (L.rocky) for (let i = 0; i < 6; i++) K.add(ab, OCT, mix(col, 0x2a2420, 0.4), { k: TRON, p: [(i % 2 ? 1 : -1) * (0.14 + (i % 3) * 0.05), Y + 0.4 - (i % 3) * 0.04, -0.28 - i * 0.08], s: [0.05, 0.11, 0.05], r: [-0.3, i, (i % 2 ? -1 : 1) * 0.4] });
  const oNguc = K.o; K.add(core, BALL, col, { p: [0, Y, 0.1], s: [0.23, 0.18, 0.25] }); K.add(core, BALL, dk, { p: [0, Y + 0.06, 0.06], s: [0.17, 0.14, 0.17] }); K.T.nguc = [oNguc, K.o];
  const ic = L.eye ?? acc; for (const s of [-1, 1]) { eye(K, core, [s * 0.075, Y + 0.07, 0.31], 0.055, s * 0.3, ic, { gl: 0.35 }); eye(K, core, [s * 0.155, Y + 0.1, 0.25], 0.032, s * 0.8, ic, { gl: 0.35 }); K.add(core, () => loft([[s * 0.06, Y - 0.05, 0.32], [s * 0.075, Y - 0.12, 0.38], [s * 0.04, Y - 0.2, 0.37]], [0.036, 0.026, 0.002], { n: 7, m: 6 }), t => mix(dk, acc, sm(0.4, 0.6, t)), { k: KIM }); }
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1, k = i % 4, a = 0.95 - k * 0.6, dx = Math.cos(a) * s, dz = Math.sin(a), o = [0.17 * s, Y, 0.18 - k * 0.09], P = (r, y) => [o[0] + dx * r, y, o[2] + dz * r], u = K.bone(core, o), lo = K.bone(u, P(0.36, Y + 0.3)), far = 0.72 + (k === 0 || k === 3 ? 0.1 : 0);
    K.add(u, () => loft([o, P(0.16, Y + 0.16), P(0.36, Y + 0.31), P(0.55, Y - 0.05), P(far, 0.02)], [0.05, 0.052, 0.036, 0.034, 0.005], { n: 7, m: 15, face: [-dz, 0, dx] }), t => mix(col, acc, sm(0.7, 0.95, Math.sin(t * 24 + 1.2)) * 0.75), { w: (p, t) => [u, lo, sm(0.42, 0.58, t)] }); legs.push({ u, lo, k, s });
  }
  if (K.n && K.A) lonSpider(K, K.n, L, { Y, core, ab, legs });
  return K.end({
    height: 1.2, radius: 0.7,
    anim(st, t, dt, sp) {
      const c = t * (6 + sp * 2), a = Math.min(1, sp / 2); for (const l of legs) { const f = c + l.k * 1.6 + (l.s > 0 ? Math.PI : 0); l.u.rotation.z = Math.max(0, Math.sin(f)) * (0.3 * a + 0.02) * l.s; l.u.rotation.y = Math.cos(f) * 0.28 * a; l.lo.rotation.z = -Math.max(0, Math.sin(f)) * 0.2 * a * l.s; }
      core.position.y = Y + Math.sin(c * 2) * 0.02 * a + Math.sin(t * 2) * 0.012; ab.rotation.x = Math.sin(t * 2.2) * 0.04; const k = st.mode === 'atk' || st.mode === 'cast' ? Math.sin(Math.min(1, st.p) * Math.PI) : 0; core.rotation.x = -k * 0.35; if (k) for (const l of legs) if (l.k === 0) l.u.rotation.z = 0.5 * k * l.s;
    },
  });
}

// ======================================================================
// RỒNG, RẮN: thân là một ống liền, uốn mượt theo 14 đốt
// ======================================================================
function serpent(L, K) {
  const Y = 1.4, N = 14, gap = 0.26, col = C(L.body), acc = C(L.acc), gl = L.glow ? 0.3 : 0, bony = L.bony, dragon = L.horns, fly = K.bone(null, [0, Y, 0]), head = K.bone(fly, [0, Y, 0]), segs = [], bel = bony ? col : mix(acc, 0xffffff, dragon ? 0.15 : 0.3), end = N * gap;
  for (let i = 0; i < N; i++) segs.push(K.bone(fly, [0, Y, -(i + 1) * gap]));
  const pt = i => i < 0 ? head : segs[Math.min(N - 1, i)], wz = p => { const q = Math.max(0, -p[2] / gap - 1 + 1), i = Math.floor(q); return [pt(i - 1), pt(i), sm(0, 1, q - i)]; };
  const R = k => (dragon ? 0.17 : 0.15) * (k < 0.12 ? 0.8 + k * 1.7 : 1) * (1 - Math.pow(k, 1.6) * 0.88);
  if (bony) { // xương sống, sườn, lửa hồn chạy dọc tủy
    for (let i = 0; i < N * 2; i++) { const k = i / (N * 2), z = -0.12 - k * (end - 0.1), r = R(k), w = wz([0, 0, z]), b = w[2] > 0.5 ? w[1] : w[0]; K.add(b, BEAD, dark(col, 0.95), { k: TRON, p: [0, Y, z], s: [r * 0.42, r * 0.4, 0.065] }); K.add(b, () => loft([[0, Y + r * 0.3, z], [0, Y + r * 1.1, z - 0.07]], [r * 0.16, 0.002], { n: 5, m: 3 }), col, { k: TRON }); if (i < N * 1.5 && i % 2 === 0) for (const s of [-1, 1]) K.add(b, () => loft([[s * r * 0.3, Y, z], [s * r * 1.05, Y - r * 0.15, z - 0.01], [s * r * 0.95, Y - r * 0.9, z + 0.02], [s * r * 0.25, Y - r * 1.25, z + 0.05]], [0.022, 0.02, 0.017, 0.004], { n: 5, m: 8 }), col, { k: TRON }); }
    K.add(fly, () => loft([[0, Y - 0.04, 0], [0, Y - 0.04, -end * 0.5], [0, Y - 0.03, -end * 0.95]], [0.05, 0.055, 0.005], { n: 6, m: 30 }), acc, { k: TRON, gl: 0.9, w: wz });
  } else {
    const P = []; for (let i = 0; i <= 8; i++) P.push([0, Y, 0.06 - i / 8 * (end + 0.02)]);
    K.add(fly, () => loft(P, P.map((_, i) => R(i / 8)), { n: 14, m: 62 }), (t, a, n) => { const b = sm(-0.25, -0.6, n[1]), c = mix(col, dark(col, 0.62), sm(0.5, 1, n[1])); if (!dragon) c.lerp(mix(acc, col, 0.3), sm(0.6, 0.9, Math.sin(t * 90)) * sm(0.2, 0.7, n[1]) * 0.7); return c.lerp(b > 0 && Math.sin(t * 190) > 0.5 ? dark(bel, 0.8) : bel, b); }, { k: VAY, gl: gl * 0.15, w: wz });
  }
  K.T.than = [0, K.o];
  if (dragon && !bony) for (let i = 0; i < 26; i++) { const k = i / 26, z = -0.08 - k * end * 0.95, r = R(k), w = wz([0, 0, z]); K.add(w[2] > 0.5 ? w[1] : w[0], () => loft([[0, Y + r * 0.8, z + 0.03], [0, Y + r * 1.5, z - 0.03], [0, Y + r * 1.75 + 0.02, z - 0.13]], [[r * 0.12, r * 0.4], [r * 0.08, r * 0.26], 0.002], { n: 6, m: 4 }), t => mix(acc, 0xffffff, t * 0.4), { k: VU, gl: gl }); } // vây lưng
  // đầu
  const HP = [0, Y + 0.03, 0.1], H = dragon ? { w: 0.185, h: 0.155, d: 0.2, sn: 0.24, sw: 0.066, sh: 0.05, sy: -0.02, ck: 0.18 } : { w: 0.17, h: 0.12, d: 0.2, sn: 0.12, sw: 0.055, sh: 0.036, sy: -0.02, ck: 0.12 }, kd = bony ? TRON : VAY;
  const oDau = K.o; K.add(head, () => headG(H, 22, 16), (t, a, n, p) => mix(mix(col, dark(col, 0.75), sm(0.5, 1, n[1])), bel, sm(-0.1, -0.5, n[1])), { k: kd, p: HP }); K.T.dau = [oDau, K.o];
  const iris = L.eye ?? (bony ? acc : dragon ? 0xffc030 : 0xf0e040); for (const s of [-1, 1]) {
    const e = [s * 0.112, HP[1] + 0.06, HP[2] + 0.135]; if (bony) { K.add(head, BEAD, 0x141014, { k: TRON, ao: 0, p: e, s: [0.045, 0.045, 0.04] }); K.add(head, BEAD, acc, { k: TRON, gl: 0.95, p: [e[0] * 1.12, e[1], e[2] + 0.022], s: 0.024 }); } else eye(K, head, e, 0.042, s * 0.72, iris, { gl: 0.4, slit: 1 });
    K.add(head, () => loft([[s * 0.05, HP[1] + 0.085, HP[2] + 0.23], [s * 0.115, HP[1] + 0.125, HP[2] + 0.14], [s * 0.18, HP[1] + 0.15, HP[2] - 0.02]], [0.014, 0.026, 0.004], { n: 6, m: 6, face: [0, 1, 0] }), dragon ? acc : dark(col, 0.7), { k: dragon ? VU : kd }); K.add(head, BEAD, 0x1a1214, { k: TRON, p: [s * 0.032, HP[1] + 0.02, HP[2] + H.d + H.sn - 0.045], s: [0.012, 0.01, 0.014] });
    K.add(head, () => loft([[0, HP[1] - 0.05, HP[2] + H.d + H.sn - 0.012], [s * H.sw * 1.1, HP[1] - 0.05, HP[2] + H.d + H.sn * 0.6], [s * 0.13, HP[1] - 0.03, HP[2] + 0.1]], [0.005, 0.006, 0.002], { n: 4, m: 8, face: [0, 1, 0] }), 0x3a1a1c, { k: TRON, ao: 0 });
    if (dragon) { // sừng hươu, bờm, râu
      const o = (x, y, z) => [s * x, HP[1] + y, HP[2] + z], hc = t => mix(bony ? col : 0xf2e2b0, 0xffffff, t * 0.4); K.add(head, () => loft([o(0.07, 0.12, -0.02), o(0.13, 0.25, -0.14), o(0.15, 0.32, -0.3), o(0.13, 0.42, -0.42)], [0.03, 0.026, 0.018, 0.002], { n: 7, m: 10 }), hc, { k: KIM }); K.add(head, () => loft([o(0.135, 0.255, -0.15), o(0.2, 0.36, -0.14), o(0.2, 0.44, -0.18)], [0.018, 0.013, 0.002], { n: 6, m: 6 }), hc, { k: KIM });
      for (let i = 0; i < 5; i++) tuft(K, head, o(0.13 + (i % 2) * 0.02, 0.1 - i * 0.05, -0.04), [s * (0.55 + i * 0.05), 0.35 - i * 0.2, -0.8], 0.27 - i * 0.02, 0.05, t => mix(acc, mix(acc, 0xffffff, 0.5), t), { gl: gl * 0.8, up: 1 });
      if (!bony) K.add(head, () => loft([o(0.06, -0.035, 0.38), o(0.2, -0.06, 0.5), o(0.3, 0.02, 0.36), o(0.36, -0.05, 0.12), o(0.46, 0.0, -0.08)], [0.013, 0.012, 0.01, 0.008, 0.002], { n: 5, m: 16 }), acc, { k: TRON, gl: gl * 0.6 });
      K.add(head, () => loft([o(0.045, -0.06, 0.35), o(0.047, -0.115, 0.36)], [0.014, 0.001], { n: 5, m: 2 }), 0xfffaf0, { k: TRON });
    } else K.add(head, () => loft([[0, HP[1] - 0.03, HP[2] + 0.31], [0, HP[1] - 0.035, HP[2] + 0.4], [s * 0.025, HP[1] - 0.025, HP[2] + 0.46]], [0.008, 0.006, 0.001], { n: 4, m: 5 }), 0xe03a4a, { k: TRON });
  }
  // bốn chân rồng và chót đuôi
  if (dragon && !bony) for (const [i, s] of [[2, -1], [2, 1], [7, -1], [7, 1]]) { const b = segs[i], z = b.at[2], r = R((i + 1) / N); K.add(b, () => loft([[s * r * 0.6, Y - r * 0.3, z], [s * (r + 0.1), Y - r - 0.03, z - 0.06], [s * (r + 0.09), Y - r - 0.16, z + 0.04]], [0.06, 0.045, 0.026], { n: 8, m: 8 }), col, { k: VAY }); for (let j = -1; j <= 1; j++) K.add(b, () => loft([[s * (r + 0.09), Y - r - 0.15, z + 0.04], [s * (r + 0.09) + j * 0.045, Y - r - 0.18, z + 0.1], [s * (r + 0.09) + j * 0.055, Y - r - 0.24, z + 0.12]], [0.018, 0.015, 0.001], { n: 5, m: 4 }), t => mix(col, 0xfff0d0, sm(0.4, 0.7, t)), { k: KIM }); }
  if (dragon) for (let i = -2; i <= 2; i++) tuft(K, segs[N - 1], [0, Y, -end + 0.06], [0, i * 0.34, -1], 0.36 - Math.abs(i) * 0.06, 0.05, t => mix(acc, mix(acc, 0xffffff, 0.5), t), { gl: gl });
  if (K.n && K.A) lonSerpent(K, K.n, L, { Y, N, gap, head, segs, HP, H, dragon, bony, R, end });
  return K.end({
    height: 2.2, radius: 0.6, flyer: true,
    anim(st, t, dt, sp) {
      const k = st.mode === 'atk' || st.mode === 'cast' ? Math.sin(Math.min(1, st.p) * Math.PI) : 0; fly.position.y = Y + Math.sin(t * 1.6) * 0.15 - k * 0.4; head.position.set(Math.sin(t * 3 + 0.55) * 0.1, k * 0.2 + 0.02, k * 0.5); head.rotation.x = -k * 0.3; head.rotation.y = Math.cos(t * 3 + 0.55) * 0.16;
      for (let i = 0; i < N; i++) { const ph = t * 3 - i * 0.55; segs[i].position.set(Math.sin(ph) * 0.35 * (0.3 + i / N), Math.sin(t * 2 - i * 0.4) * 0.18 - i * 0.03, -(i + 1) * gap); }
    },
  });
}

const DUNG = { quad, biped, flyer, blob, spider, serpent };
/** Dựng một linh thú theo dáng arch và bảng màu L; M là bộ vật liệu của con vật. L.bac (0..8, thiếu thì coi là E) chọn nấc hình; khối dùng chung theo nấc, không theo bậc */
export const buildLinh = (arch, L, M) => { if (arch === 'hinh') return L.dung(L, new Kit('hinh:' + L.khoa, M)); const { size, bac, ...k } = L, n = nacOf(bac); if (size >= 0.8) k.to = 1; return DUNG[arch](L, new Kit(arch + JSON.stringify(k) + (n ? '#' + n : ''), M, n)); };
/** đồ nghề cho các tệp hinh-*.js vẽ hình tiến hóa */
export const TO = { THREE, V3, TAU, DA, TRON, KIM, LONG, VU, VAY, cl, sm, gs, C, mix, dark, BALL, BEAD, OCT, LENS, loft, headP, headG, plate, feather, eye, tuft, flame, cong, chuan, cheo, huong, sac, cham, tua, sung, ngoc, tinh, giap, vong, dai, van, canh, mien };
/** dựng bằng thân có sẵn (quad, flyer, blob, serpent, spider, biped) với màu và tỉ lệ khác; nac 0..4 thêm sừng giáp */
export const thanSan = (arch, L, K, nac = 0) => { K.n = nac; return DUNG[arch](L, K); };
