// Vân Kiếm Lục — xưởng nặn yêu thú: trộn các khối mềm thành một thân liền (trường khoảng cách + lưới bề mặt),
// tự gắn xương, tô màu theo đỉnh, nướng bóng khuất, cắm lông từng chùm, sừng vuốt răng; mỗi con chỉ một lệnh vẽ.
import * as THREE from 'three';
import { patch } from './look.js';
import { softRamp } from './foliage.js';

export const rnd32 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const C = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const len = Math.hypot, nrm = v => { const l = len(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// nhiễu 3 chiều êm, dùng để loang màu và làm sần bề mặt
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = x - X, b = y - Y, c = z - Z; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c); const l = (p, q, t) => p + (q - p) * t; return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), a), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), a), b), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), a), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), a), b), c); }

export class Sculpt {
  constructor(bones) { this.bones = bones; this.ix = {}; bones.forEach((b, i) => this.ix[b[0]] = i); this.P = []; this.N = []; this.parts = [[this.P, this.N]]; }
  // khối rời (hàm dưới): không dính da với thân nên há miệng thật
  split() { this.P = []; this.N = []; this.parts.push([this.P, this.N]); return this; }
  use(i) { [this.P, this.N] = this.parts[i]; }
  // khối thuôn từ a tới b
  R(bone, a, b, ra, rb, col, k = 0.08) { this.P.push({ t: 0, b: this.ix[bone], a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, k, c: C(col) }); return this; }
  // bầu dục, xoay quanh trục ngang một góc rx
  E(bone, a, r, col, k = 0.08, rx = 0, rz = 0) { this.P.push({ t: 1, b: this.ix[bone], a, r, k, c: C(col), cx: Math.cos(rx), sx: Math.sin(rx), cz: Math.cos(rz), sz: Math.sin(rz) }); return this; }
  // khoét lõm
  X(a, r, col, k = 0.03, rx = 0, rz = 0) { this.N.push({ t: 1, a, r, k, c: C(col), cx: Math.cos(rx), sx: Math.sin(rx), cz: Math.cos(rz), sz: Math.sin(rz) }); return this; }
  dist(p, x, y, z) {
    x -= p.a[0]; y -= p.a[1]; z -= p.a[2];
    if (p.t === 0) { const d = p.d, L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; let h = L ? (x * d[0] + y * d[1] + z * d[2]) / L : 0; h = h < 0 ? 0 : h > 1 ? 1 : h; return len(x - d[0] * h, y - d[1] * h, z - d[2] * h) - (p.ra + (p.rb - p.ra) * h); }
    let u = x * p.cz + y * p.sz, v = -x * p.sz + y * p.cz, w = z; const v2 = v * p.cx + w * p.sx; w = -v * p.sx + w * p.cx; v = v2;
    const r = p.r, k0 = len(u / r[0], v / r[1], w / r[2]), k1 = len(u / (r[0] * r[0]), v / (r[1] * r[1]), w / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
  }
  f(x, y, z, L = this.P, bump = 1) {
    let d = 1e3; for (let i = 0; i < L.length; i++) { const p = L[i], e = this.dist(p, x, y, z), h = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.min(d, e) - h * h * p.k * 0.25; }
    for (const p of this.N) { const e = -this.dist(p, x, y, z), h = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.max(d, e) + h * h * p.k * 0.25; }
    return bump && this.bump ? d + this.bump(x, y, z) : d;
  }
  // ---- lưới bề mặt: chỉ xét các khối ô nằm sát vỏ ----
  mesh(h) {
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of this.P) for (let i = 0; i < 3; i++) { const r = p.t ? Math.max(...p.r) : Math.max(p.ra, p.rb), e = p.t ? p.a[i] : p.a[i] + p.d[i]; lo[i] = Math.min(lo[i], p.a[i] - r, e - r); hi[i] = Math.max(hi[i], p.a[i] + r, e + r); }
    const B = 4, nb = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i] + h * 4) / (h * B))), n = nb.map(b => b * B + 1), [nx, ny, nz] = n; lo = lo.map(v => v - h * 2); const V = new Float32Array(nx * ny * nz).fill(9), R = h * B * 0.87, id = (i, j, k) => i + nx * (j + ny * k), act = [];
    for (let k = 0; k < nb[2]; k++) for (let j = 0; j < nb[1]; j++) for (let i = 0; i < nb[0]; i++) {
      const cx = lo[0] + (i + 0.5) * B * h, cy = lo[1] + (j + 0.5) * B * h, cz = lo[2] + (k + 0.5) * B * h; let dm = 1e9; const D = this.P.map(p => { const d = this.dist(p, cx, cy, cz); if (d < dm) dm = d; return d; });
      if (dm > R * 1.35 + 0.05) continue; const L = this.P.filter((p, q) => D[q] < Math.max(dm, 0) + 2 * R + p.k + 0.02); if (dm < 0 && this.f(cx, cy, cz, L) < -R * 1.6 - 0.05) { for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = id(i * B + a, j * B + b, k * B + c); if (V[q] === 9) V[q] = -9; } continue; }
      act.push([i, j, k, L]); for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = id(i * B + a, j * B + b, k * B + c); if (Math.abs(V[q]) === 9) V[q] = this.f(lo[0] + (i * B + a) * h, lo[1] + (j * B + b) * h, lo[2] + (k * B + c) * h, L); }
    }
    const pos = [], loc = [], tri = [], vid = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [bi, bj, bk, L] of act) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const i = bi * B + a, j = bj * B + b, k = bk * B + c, v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, s = 0; for (const [p, q] of E) if ((v[p] < 0) !== (v[q] < 0)) { const t = v[p] / (v[p] - v[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; s++; }
      vid[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / s) * h, lo[1] + (j + y / s) * h, lo[2] + (k + z / s) * h); loc.push(L);
    }
    for (const [bi, bj, bk] of act) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const i = bi * B + a, j = bj * B + b, k = bk * B + c, s = V[id(i, j, k)] < 0; if (!i || !j || !k) continue;
      const quad = (e, q) => { if (s === (e < 0) || q.some(w => w < 0)) return; const [A, D, F, G] = q; s ? tri.push(A, D, F, A, F, G) : tri.push(A, F, D, A, G, F); };
      quad(V[id(i + 1, j, k)], [vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)]]);
      quad(V[id(i, j + 1, k)], [vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)]]);
      quad(V[id(i, j, k + 1)], [vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)]]);
    }
    return { pos, loc, tri };
  }
}

// ---------- gom đỉnh ----------
class Out {
  constructor(S) { this.S = S; this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.x = []; this.d = []; this.t = []; }
  v(p, n, c, w, fx, dir) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.si.push(w[0], w[2], w[4], w[6]); this.sw.push(w[1], w[3], w[5], w[7]); this.x.push(fx[0], fx[1], fx[2]); this.d.push(dir[0], dir[1], dir[2]); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new THREE.Int16BufferAttribute(this.n.map(v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)), 3, true)); g.setAttribute('color', new THREE.Uint16BufferAttribute(this.c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 65535)), 3, true)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4)); g.setAttribute('aFx', new F(this.x, 3)); g.setAttribute('aDir', new THREE.Int8BufferAttribute(this.d.map(v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), 3, true)); g.setIndex(this.t); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
const one = i => [i, 1, 0, 0, 0, 0, 0, 0];
// ---------- phần cứng: sừng, vuốt, răng, mắt, tai, lá ----------
export class Hard {
  constructor(S, O, near) { this.S = S; this.O = O; this.near = near; }
  // ống thuôn chạy theo các điểm; flat < 1 thì bẹt
  tube(bone, pts, r0, r1, c0, c1, o = {}) {
    const O = this.O, W = one(this.S.ix[bone]), sg = o.seg || (this.near ? 7 : 4), steps = o.steps || (this.near ? 7 : 4), cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), a = C(c0), b = C(c1), base = O.p.length / 3, fr = cur.computeFrenetFrames(steps, false);
    for (let i = 0; i <= steps; i++) { const t = i / steps, q = cur.getPoint(t), N = fr.normals[i], B = fr.binormals[i], T = fr.tangents[i], r = (r0 + (r1 - r0) * Math.pow(t, o.pow || 1)) * (1 + (o.ring ? Math.sin(t * 34) * 0.07 * (1 - t) : 0)), g = o.glow ? o.glow * sst(o.g0 ?? 0, o.g1 ?? 1, t) : 0; for (let k = 0; k < sg; k++) { const an = k / sg * 6.2832, u = Math.cos(an), w = Math.sin(an) * (o.flat || 1), n = nrm([N.x * u + B.x * w / (o.flat || 1), N.y * u + B.y * w / (o.flat || 1), N.z * u + B.z * w / (o.flat || 1)]); O.v([q.x + (N.x * u + B.x * w) * r, q.y + (N.y * u + B.y * w) * r, q.z + (N.z * u + B.z * w) * r], n, mix3(a, b, t).map(v => v * (0.72 + 0.28 * sst(0, 0.3, t))), W, [g, o.bark || 0, o.gloss ?? 0.6], [T.x, T.y, T.z]); } }
    for (let i = 0; i < steps; i++) for (let k = 0; k < sg; k++) { const A = base + i * sg + k, B = base + i * sg + (k + 1) % sg; O.t.push(A, B, A + sg, B, B + sg, A + sg); }
    const e = cur.getPoint(1), T = fr.tangents[steps], tip = O.v([e.x + T.x * r1, e.y + T.y * r1, e.z + T.z * r1], [T.x, T.y, T.z], b, W, [o.glow || 0, 0, o.gloss ?? 0.6], [T.x, T.y, T.z]), L = base + steps * sg; for (let k = 0; k < sg; k++) O.t.push(L + k, L + (k + 1) % sg, tip); return this;
  }
  ball(bone, p, r, col, o = {}) { const O = this.O, W = one(this.S.ix[bone]), R = Array.isArray(r) ? r : [r, r, r], a = this.near ? 12 : 7, b = this.near ? 8 : 5, base = O.p.length / 3, c = C(col); for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const th = j / b * Math.PI, ph = i / a * 6.2832, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; O.v([p[0] + n[0] * R[0], p[1] + n[1] * R[1], p[2] + n[2] * R[2]], nrm([n[0] / R[0], n[1] / R[1], n[2] / R[2]]), c, W, [o.glow || 0, 0, o.gloss ?? 0.8], [0, 1, 0]); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const A = base + j * (a + 1) + i, B = A + a + 1; O.t.push(A, A + 1, B, B, A + 1, B + 1); } return this; }
  // tai: vành cong hình lá, mặt trong màu khác. dir: hướng tai, face: hướng lòng tai
  ear(bone, p, dir, face, L, w, c0, c1, o = {}) {
    const O = this.O, W = one(this.S.ix[bone]), D = nrm(dir), F = nrm(face), X = nrm(cross(D, F)), Z = cross(X, D), n = this.near ? 8 : 5, m = this.near ? 6 : 4, a = C(c0), b = C(c1), tc = C(o.tip ?? c0);
    for (const side of [1, -1]) { const base = O.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, ww = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)), o.sharp || 0.8) * (1 - (o.notch && t > 0.62 && t < 0.8 ? 0.3 : 0)), be = (o.bend || 0) * t * t * L; for (let k = 0; k <= m; k++) { const u = k / m * 2 - 1, cup = (1 - u * u) * w * (o.cup || 0.55) * (1 - t * 0.7), th = side > 0 ? 0 : w * 0.16 * (1 - u * u); const q = [0, 1, 2].map(j => p[j] + D[j] * t * L + X[j] * u * ww - Z[j] * (cup + th) - Z[j] * be), nn = nrm([0, 1, 2].map(j => (Z[j] + X[j] * -u * 0.9 * side) * side)); let col = side > 0 ? mix3(b, a, sst(0.55, 1, Math.abs(u))) : mix3(a, tc, sst(0.6, 0.9, t)); if (side > 0) col = col.map(v => v * (0.6 + 0.4 * t)); O.v(q, nn, col, W, [0, side > 0 ? 0.2 : 0.8, 0], D); } } for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const A = base + i * (m + 1) + k, B = A + m + 1; side > 0 ? O.t.push(A, A + 1, B, B, A + 1, B + 1) : O.t.push(A, B, A + 1, B, B + 1, A + 1); } } return this;
  }
  // phiến lá gấp nếp hai mặt
  leaf(bone, p, dir, up, L, w, c0, c1, o = {}) { const O = this.O, W = one(this.S.ix[bone]), D = nrm(dir), X = nrm(cross(D, nrm(up))), Z = cross(X, D), a = C(c0), b = C(c1), P = (t, u, h) => [0, 1, 2].map(j => p[j] + D[j] * t * L + X[j] * u * w + Z[j] * (h * w - (o.droop || 0.25) * t * t * L)); const N = o.n || Z, fx = [o.glow || 0, 0, 0.15]; const q = [O.v(P(0, 0, 0), N, a, W, fx, D), O.v(P(0.45, 1, 0.35), N, mix3(a, b, 0.6), W, fx, D), O.v(P(0.45, -1, 0.35), N, mix3(a, b, 0.6), W, fx, D), O.v(P(0.5, 0, 0), N, mix3(a, b, 0.3), W, fx, D), O.v(P(1, 0, 0), N, b, W, fx, D)]; O.t.push(q[0], q[1], q[3], q[3], q[1], q[4], q[0], q[3], q[2], q[2], q[3], q[4]); return this; }
}

// dựng hình cho một loài. D: { bones, sculpt(S), paint(p,n,c,w) -> {c, fx}, flow(p,n), fur: {n, f(p,n)->{l,w,c?,lift}}, hard(H, rnd) }
export function forge(D, near) { const it = forgeSteps(D, near); for (;;) { const r = it.next(); if (r.done) return r.value; } }
// bản chia nhỏ: mỗi lần next() chỉ nặn một ít, để nặn dần giữa các khung hình mà không khựng
export function* forgeSteps(D, near) {
  const S = new Sculpt(D.bones); D.sculpt(S, near); if (D.bump) S.bump = D.bump; const O = new Out(S), R = rnd32(D.seed || 7), tau = D.tau || 0.03; let body = 0;
  for (let part = 0; part < S.parts.length; part++) { S.use(part); const h = D.h * (near ? 1 : 1.75) * (part ? 0.72 : 1), M = S.mesh(h), nv = M.pos.length / 3, v0 = O.p.length / 3;
  yield;
  for (let i = 0; i < nv; i++) {
    if (i % 24 === 23) yield;
    let x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], n; const L = M.loc[i], e = 0.004, F = (a, b, c) => S.f(a, b, c, L), G = q => nrm([F(x + q, y, z) - F(x - q, y, z), F(x, y + q, z) - F(x, y - q, z), F(x, y, z + q) - F(x, y, z - q)]);
    for (let s = 0; s < 2; s++) { n = G(e); const d = Math.max(-h * 0.5, Math.min(h * 0.5, F(x, y, z))) * 0.9; x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; } n = G(near ? h * 0.35 : h * 0.6);
    // trọng số xương & màu theo khối gần nhất
    const W = new Map(); let dm = 1e9; const dd = L.map(p => { const d = S.dist(p, x, y, z); if (d < dm) dm = d; return d; }); let col = [0, 0, 0], sw = 0; L.forEach((p, q) => { const w = Math.exp(-(dd[q] - dm) / tau); if (w < 0.004) return; W.set(p.b, (W.get(p.b) || 0) + w); const cw = w * w; col[0] += p.c[0] * cw; col[1] += p.c[1] * cw; col[2] += p.c[2] * cw; sw += cw; }); col = col.map(v => v / sw);
    for (const p of S.N) { const d = Math.abs(S.dist(p, x, y, z)); col = mix3(col, p.c, 1 - sst(0.004, 0.02 + p.k * 0.5, d)); }
    const T = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), s = T.reduce((a, b) => a + b[1], 0), w = [0, 0, 0, 0, 0, 0, 0, 0]; T.forEach(([b, v], q) => { w[q * 2] = b; w[q * 2 + 1] = v / s; });
    let ao = 1; for (const [q, k] of [[0.05, 0.45], [0.14, 0.4], [0.3, 0.3]]) { const r = q * (D.ao || 1); ao *= 1 - k * (1 - Math.min(1, Math.max(0, S.f(x + n[0] * r, y + n[1] * r, z + n[2] * r, S.P, 0) / r))); }
    const pt = D.paint([x, y, z], n, col, part ? 'jaw' : D.bones[T[0][0]][0], ao), c = pt.c.map(v => v * (0.42 + 0.58 * ao)); O.v([x, y, z], n, c, w, [pt.fx[0], pt.fx[1] + 4, pt.fx[2]], D.flow([x, y, z], n)); // +4: đánh dấu da thịt, để phân biệt với sừng, vuốt, áo gắn thêm
  }
  for (const t of M.tri) O.t.push(t + v0); if (!part) body = O.t.length; }
  yield;
  S.use(0);
  // lông: rải theo diện tích, gốc sậm ngọn sáng, pháp tuyến theo da nên mảng sáng tối liền lạc
  let more = null; if (D.fur) { const T = O.t.slice(0, body), A = []; let sum = 0; for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, P = O.p, u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], q = cross(u, v); sum += len(...q) * (D.fur.d ? D.fur.d([P[a], P[a + 1], P[a + 2]]) : 1); A.push(sum); }
    const cards = (R, cnt, big, th, tl) => { for (let i = 0; i < cnt; i++) { const r = R() * sum; let lo = 0, hi = A.length - 1; while (lo < hi) { const m = lo + hi >> 1; A[m] < r ? lo = m + 1 : hi = m; } let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const I = [T[lo * 3], T[lo * 3 + 1], T[lo * 3 + 2]], w = [1 - u - v, u, v], g = (B, k) => B[I[0] * 3 + k] * w[0] + B[I[1] * 3 + k] * w[1] + B[I[2] * 3 + k] * w[2], p = [g(O.p, 0), g(O.p, 1), g(O.p, 2)], n = nrm([g(O.n, 0), g(O.n, 1), g(O.n, 2)]), f = D.fur.f(p, n, R); if (!f) continue;
      const c = f.c ? C(f.c) : [g(O.c, 0), g(O.c, 1), g(O.c, 2)], fl = D.flow(p, n), dn = fl[0] * n[0] + fl[1] * n[1] + fl[2] * n[2], tg = nrm([fl[0] - n[0] * dn, fl[1] - n[1] * dn, fl[2] - n[2] * dn]), jx = (R() - 0.5) * 0.5, B = cross(n, tg), t2 = nrm([tg[0] + B[0] * jx, tg[1] + B[1] * jx, tg[2] + B[2] * jx]), b2 = cross(n, t2), l = f.l * (0.75 + R() * 0.5) * (big > 1 ? 1.15 : 1) * tl, wd = f.w * big * th * (0.8 + R() * 0.4), li = f.lift ?? 0.45;
      const k = I[w.indexOf(Math.max(...w))] * 4, sk = [O.si[k], O.sw[k], O.si[k + 1], O.sw[k + 1], O.si[k + 2], O.sw[k + 2], O.si[k + 3], O.sw[k + 3]], at = (a, s, o) => [0, 1, 2].map(j => p[j] + t2[j] * a * l + b2[j] * s * wd + n[j] * o), fx = [f.g || 0, f.s ?? 0.7, 0], tn = q => nrm([0, 1, 2].map(j => n[j] * 1.2 + b2[j] * q * 0.55 + t2[j] * 0.15)), tone = 0.9 + R() * 0.2;
      const a = O.v(at(0, 1, -0.012), tn(0.6), c.map(q => q * 0.78 * tone), sk, fx, t2), b = O.v(at(0, -1, -0.012), tn(-0.6), c.map(q => q * 0.78 * tone), sk, fx, t2), m = O.v(at(0.45, 0, l * li * 0.55 + 0.004), tn(0), c.map(q => q * tone), sk, fx, t2), e = O.v(at(1, 0, l * li * 0.55), nrm([0, 1, 2].map(j => n[j] + t2[j] * 0.5)), c.map(q => Math.min(1, q * 1.32 * tone + 0.015)), sk, fx, t2); O.t.push(a, m, b, a, e, m, m, e, b); } };
    cards(R, Math.round(D.fur.n * (near ? 1 : 0.3)), near ? 1 : 1.55, 1, 1); more = () => cards(rnd32(777), Math.round(D.fur.n * 0.55), 1, 0.55, 1.12); }
  yield;
  if (D.hard) D.hard(new Hard(S, O, near), rnd32(99), near); const base = O.t.length;
  // phần thêm cho bậc Vừa và Cao: nằm cuối bảng chỉ mục nên bậc Thấp bỏ qua được (yeuLow)
  if (near) { yield; more?.(); if (D.them) D.them(new Hard(S, O, near), rnd32(55)); }
  const g = O.geo(); g.userData.base = base; return g;
}

// ---------- chất da: chỉ chạy ở bậc Vừa và Cao (uDet > 0) ----------
// vân lấy theo toạ độ nặn gốc nên dính vào da, không trôi khi con thú cử động; vân nhỏ hơn điểm ảnh thì tự mờ
// mỗi loài khai be: [loại, số ô trên một mét, độ nổi]
const SKIN = { long: 0, vay: 1, da: 2, giap: 3, vai: 4, bang: 5, xuong: 6, go: 7, mem: 8 };
const DA = `uniform float uDet, uBoss; uniform vec3 uSkin;
vec3 vkH3(vec3 p){ return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
// ô vảy ba chiều: x khoảng cách tới mép ô, y độ xuôi theo hướng mọc (-1 gốc, 1 ngọn), z số riêng của ô
vec3 vkCell(vec3 q, vec3 T, float jt){ vec3 b = floor(q - 0.5); float d1 = 9.0, d2 = 9.0, y = 0.0, id = 0.0;
  for (int i = 0; i < 8; i++) { vec3 g = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), h = vkH3(g), d = q - g - 0.5 - (h - 0.5) * jt; float l = dot(d, d); if (l < d1) { d2 = d1; d1 = l; y = dot(d, T); id = h.x; } else d2 = min(d2, l); }
  return vec3(sqrt(d2) - sqrt(d1), y, id); }
vec3 vkRelief(vec3 N, float h){ vec3 P = -vViewPosition, X = dFdx(P), Y = dFdy(P), A = cross(Y, N), B = cross(N, X); float d = dot(X, A); return normalize(abs(d) * N - sign(d) * (dFdx(h) * A + dFdy(h) * B) + 1e-9 * N); }
`;
// vật liệu: chất da theo loài, vân lông theo hướng mọc, chỗ sáng tự phát quang, bóng nhẫy ở sừng vuốt, tan biến khi chết
export function hideMat(M, D) {
  const m = patch(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: softRamp(), side: THREE.DoubleSide }), { rim: true }); m.userData.em = m.emissive.clone(); M.list.push(m);
  const be = D.be || ['long', 10, 1], u = m.userData.u = { uGlow: { value: 1 }, uGCol: { value: new THREE.Color(D.glow || 0xffffff) }, uDis: { value: 0 }, uStr: { value: D.streak || [42, 5, 0.34] }, uSkin: { value: [SKIN[be[0]], be[1], be[2]] }, uBoss: { value: D.chua ? be[0] === 'long' ? 0.45 : 1 : 0 } }, prev = m.onBeforeCompile;
  m.onBeforeCompile = s => { prev(s); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('(0.3 + 0.7 * diffuseColor.rgb)', '(0.02 + 1.25 * diffuseColor.rgb)');
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aFx; attribute vec3 aDir; varying vec3 vFx; varying vec3 vBP; varying vec3 vBD; varying vec3 vBN; varying float vSk;\nvoid main() {\nvFx = aFx; vSk = step(3.0, aFx.y); vFx.y -= vSk * 4.0; vBP = position; vBD = aDir; vBN = normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vFx; varying vec3 vBP; varying vec3 vBD; varying vec3 vBN; varying float vSk; uniform float uGlow; uniform vec3 uGCol; uniform float uDis; uniform vec3 uStr;\n${DA}\nvoid main() {\nfloat dn = vkNoise(vBP.xy * 9.0 + vBP.z * 7.0) * 0.7 + vkNoise(vBP.zy * 23.0) * 0.3; if (uDis > 0.001 && dn < uDis * 1.05) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat stk = 0.5, rh = 0.0, wet = 0.0; { vec3 T = normalize(vBD + 1e-4), B = normalize(cross(normalize(vBN), T) + 1e-4); vec2 q = vec2(dot(vBP, B) * uStr.x, dot(vBP, T) * uStr.y); stk = vkNoise(q) * 0.62 + vkNoise(q * vec2(2.3, 1.7) + 3.1) * 0.38; diffuseColor.rgb *= 1.0 - vFx.x; diffuseColor.rgb *= 1.0 + (stk - 0.5) * 2.0 * uStr.z * vFx.y;
      if (uDet > 0.0) { float S = uSkin.y, am = uSkin.z, kd = uSkin.x, body = kd < 0.5 ? smoothstep(0.0, 0.12, vFx.y) : vSk, w = length(fwidth(vBP)) * S, k = body * (1.0 - smoothstep(0.3, 0.85, w)); vec3 c = vec3(1.0); const mat3 RO = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6); vec3 Q = RO * vBP * S, TQ = RO * T; // xoay lưới để ô không thẳng hàng với thân
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.79, 0.88), smoothstep(0.42, 0.95, lum) * max(body, 0.75)); // lông trắng không cháy sáng, còn thấy khối
        if (kd < 0.5) { float f = vkNoise(q * vec2(3.4, 1.3) + 9.0), g = vkNoise(q * vec2(0.35, 0.5) + 2.0), kf = body * (1.0 - smoothstep(0.3, 0.9, fwidth(q.x) * 2.4)); c = vec3(1.0 + ((f - 0.5) * 0.5 * kf + (g - 0.5) * 0.42 * body) * am); rh = (f * 0.5 * kf + stk * 0.5) * 0.006 * am * body; }
        else if (kd < 1.5) { vec3 e = vkCell(Q, TQ, 0.8); float ed = smoothstep(0.0, 0.2, e.x), tip = clamp(e.y + 0.5, 0.0, 1.0); c = vec3(mix(0.56, 1.0, ed) * (0.84 + 0.32 * tip) * (0.93 + 0.14 * e.z)); c += vec3(0.12, 0.15, 0.17) * smoothstep(0.6, 0.95, tip) * ed; rh = smoothstep(0.0, 0.5, e.x) * (0.7 + tip * 0.5) / S * 0.2 * am * k; wet = 0.45 * ed * k; }
        else if (kd < 2.5) { vec3 e = vkCell(Q + (vkNoise(vBP.xy * 7.0) - 0.5) * 0.8, TQ, 0.95); float ed = smoothstep(0.0, 0.09, e.x), g = vkNoise(vBP.xy * S * 5.0 + vBP.z * S * 4.0); c = vec3(mix(0.4, 1.0, ed) * (0.78 + 0.34 * e.z) * (0.84 + 0.32 * g)) + 0.14 * smoothstep(0.2, 0.09, e.x) * ed; rh = (smoothstep(0.0, 0.2, e.x) * (0.18 + e.z * 0.12) + g * 0.06) / S * am * k; }
        else if (kd < 3.5) { vec3 e = vkCell(Q, TQ, 0.9); float pt = smoothstep(0.3, 0.6, e.x) * step(0.45, e.z), g = vkNoise(Q.xy * 0.6 + Q.z * 0.5); c = vec3((0.8 + 0.4 * g) * (1.0 + 0.22 * pt)); rh = (pt * 0.14 + g * 0.2) / S * am * k; wet = 0.5 * k; }
        else if (kd < 4.5) { float a = sin(dot(vBP, B) * S * 40.0) * sin(dot(vBP, T) * S * 40.0), kf = 1.0 - smoothstep(0.25, 0.8, w * 9.0), f = vkNoise(vec2(atan(vBP.x, vBP.z) * 7.0, vBP.y * 1.6)), g = vkNoise(vec2(atan(vBP.x, vBP.z) * 15.0 + 4.0, vBP.y * 2.6)); f = f * 0.65 + g * 0.35; c = mix(vec3(0.68, 0.7, 0.82), vec3(1.14, 1.1, 1.04), f) * (1.0 + a * 0.08 * kf); rh = f * 0.045 * am * body; }
        else if (kd < 5.5) { vec3 e = vkCell(Q, TQ, 1.0); float cr = smoothstep(0.07, 0.0, e.x), g = vkNoise(vBP.xy * S * 0.7 + vBP.z * 3.0); c = mix(vec3(0.72, 0.86, 1.0), vec3(1.16, 1.12, 1.08), e.z * 0.6 + g * 0.4) + cr * vec3(0.45, 0.6, 0.68); rh = smoothstep(0.0, 0.35, e.x) * (0.4 + e.y * 0.4) * 0.3 / S * am * k; wet = 1.0 * k; }
        else if (kd < 6.5) { float g = vkNoise(q * vec2(1.6, 0.8)), h = vkNoise(vBP.xy * S + vBP.z * S * 0.8), pt = smoothstep(0.3, 0.16, h); c = mix(vec3(0.74, 0.64, 0.52), vec3(1.08, 1.05, 1.0), smoothstep(0.1, 0.65, g * 0.5 + h * 0.5)) * (1.0 - pt * 0.45); rh = (g * 0.4 - pt * 0.6) / S * 0.3 * am * k; }
        else if (kd < 7.5) { float g = vkNoise(q * vec2(0.55, 0.5) + 6.0), cr = smoothstep(0.16, 0.0, abs(g - 0.5)), f = vkNoise(q * vec2(1.7, 0.9)); c = vec3((1.0 - cr * 0.5) * (0.82 + 0.4 * f)); rh = (f * 0.4 - cr) / S * 0.3 * am * k; }
        else { float g = vkNoise(vBP.xy * S + vBP.z * S * 0.7); c = vec3(0.92 + 0.16 * g); wet = 0.8 * body; }
        diffuseColor.rgb *= mix(vec3(1.0), c, kd < 0.5 || (kd > 3.5 && kd < 4.5) || kd > 7.5 ? body : k * min(am, 1.0) * (1.0 - 0.45 * smoothstep(0.04, 0.16, w))); } }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); if (uDet > 0.0) normal = vkRelief(normal, rh);')
      .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition), Ld = normalize((viewMatrix * vec4(-0.55, 0.75, 0.4, 0.0)).xyz); float sp = pow(max(dot(uDet > 0.0 ? normalize(mix(normalize(vNormal), normal, 0.08)) : normal, normalize(V + Ld)), 0.0), 34.0); outgoingLight += vec3(1.0, 0.96, 0.88) * smoothstep(0.35, 0.75, sp) * vFx.z * 0.55 * (uDet > 0.0 ? 1.0 - 0.45 * vSk : 1.0); outgoingLight += diffuseColor.rgb * pow(max(dot(normal, normalize(V + Ld)), 0.0), 7.0) * vFx.y * stk * 0.45;
        vec3 gc = uGCol * (0.75 + 0.85 * uGlow);
        if (uDet > 0.0) { float nv = clamp(dot(normal, V), 0.0, 1.0), up = dot(normal, viewMatrix[1].xyz), fr = 1.0 - nv;
          outgoingLight *= mix(vec3(0.6, 0.66, 0.84), vec3(1.05, 1.03, 0.99), smoothstep(-0.75, 0.45, up)); // khối: bụng và mặt dưới ngả lam
          outgoingLight += (0.25 + diffuseColor.rgb) * smoothstep(0.35, 0.8, pow(max(dot(normalize(mix(normalize(vNormal), normal, 0.1)), normalize(V + Ld)), 0.0), 18.0)) * wet * 0.4;
          if (uSkin.x > 4.5 && uSkin.x < 5.5 || uSkin.x > 7.5) outgoingLight += uGCol * fr * fr * 0.42; // băng và thân sứa: viền trong suốt
          outgoingLight += uGCol * uBoss * smoothstep(0.45, 1.0, fr) * smoothstep(-0.5, 0.5, up) * (0.2 + 0.16 * sin(uTime * 1.8 + vBP.y * 2.0)) * (0.6 + 0.5 * uGlow); // boss: viền linh khí thở theo nhịp
          float fl = vkNoise(vBP.xy * 5.0 + vec2(vBP.z * 4.0, -uTime * 1.1)) * 0.6 + vkNoise(vBP.zy * 11.0 - vec2(0.0, uTime * 1.9)) * 0.4; // chỗ phát sáng: lõi nóng, viền đậm, chảy chậm
          float mx = max(gc.r, max(gc.g, gc.b)); gc = mix(gc * vec3(0.92, 0.66, 0.7), mix(gc, pow(gc / mx, vec3(0.62)) * mx, 0.85), smoothstep(0.35, 0.95, nv * 0.6 + fl * 0.5)); }
        outgoingLight = mix(outgoingLight, gc, clamp(vFx.x * (0.35 + 0.65 * uGlow), 0.0, 1.0));
        if (uDis > 0.001) outgoingLight = mix(uGCol * 3.0, outgoingLight, smoothstep(0.0, 0.09, dn - uDis * 1.05)); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'vknan'; return m;
}
