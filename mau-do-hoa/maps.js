// Mẫu thiết kế map — dựng thử bằng engine của game, chưa nối vào game
import * as THREE from 'three';
import { World } from '../vankiem/js/world.js';
import { gradMap, buildCreature, buildHero } from '../vankiem/js/models.js';
import { patch } from '../vankiem/js/look.js';
import { buildVillage } from '../vankiem/js/village.js';
import { ZONES, MOBS } from '../vankiem/js/data.js';

const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hsh(X, Y) * (1 - u) + hsh(X + 1, Y) * u) * (1 - v) + (hsh(X, Y + 1) * (1 - u) + hsh(X + 1, Y + 1) * u) * v; };
const fbm = (x, y) => vn(x, y) * 0.53 + vn(x * 2, y * 2) * 0.27 + vn(x * 4, y * 4) * 0.13 + vn(x * 8, y * 8) * 0.07;
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const tm = (c, o = {}, fx) => patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), fx);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// đường cong qua các điểm → khoảng cách gần nhất & tham số
export function curve(pts, n = 90) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), P = c.getPoints(n);
  const f = (x, z) => { let b = 1e9, bt = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q.x - p.x, dz = q.z - p.z, t = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), d = (p.x + dx * t - x) ** 2 + (p.z + dz * t - z) ** 2; if (d < b) { b = d; bt = (i + t) / n; } } f.t = bt; return Math.sqrt(b); };
  f.P = P; return f;
}
const disc = (x, z, r) => (a, b) => Math.hypot(a - x, b - z) - r;

class Kit {
  constructor(w, G, seed) { this.w = w; this.G = G; this.r = mul(seed); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); }
  inst(geo, mat, list, shadow = true) { // list: [x,y,z, sx,sy,sz, rx,ry,rz, màu?]
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); im.count = list.length; const c = new THREE.Color();
    list.forEach((a, i) => { im.setMatrixAt(i, this.m.compose(V(a[0], a[1], a[2]), this.q.setFromEuler(this.e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) im.setColorAt(i, c.set(a[9])); });
    im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; this.G.add(im); return im;
  }
  spread(n, area, ok) { const o = []; for (let t = 0; o.length < n && t < n * 40; t++) { const x = mix(area[0], area[1], this.r()), z = mix(area[2], area[3], this.r()); const k = (this.av || []).some(q => Math.hypot(x - q[0], z - q[1]) < q[2]) ? 0 : ok(x, z); if (k && this.r() < k) o.push([x, z]); } return o; }
  mesh(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = this.G) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m; }
  bamboo(pts, h, leaf, trunk) {
    const g = new THREE.CylinderGeometry(0.11, 0.16, 10, 6); g.translate(0, 5, 0); const lg = new THREE.OctahedronGeometry(1, 1);
    const a = [], b = []; for (const [cx, cz] of pts) for (let i = 0; i < 5; i++) { const x = cx + (this.r() - 0.5) * 2.6, z = cz + (this.r() - 0.5) * 2.6, y = h(x, z), s = 0.8 + this.r() * 0.6, l = (this.r() - 0.5) * 0.16; a.push([x, y, z, 1.1, s, 1.1, l, 0, l]); for (let k = 0; k < 5; k++) b.push([x + (this.r() - 0.5) * 1.5, y + (10.3 - k * 0.95) * s, z + (this.r() - 0.5) * 1.5, 1.25 - k * 0.1, 0.2, 0.42, (this.r() - 0.5) * 0.9, this.r() * 6, (this.r() - 0.5) * 0.7, new THREE.Color(leaf).multiplyScalar(0.78 + this.r() * 0.42)]); }
    this.inst(g, tm(trunk), a); this.inst(lg, tm(0xffffff), b);
  }
  round(pts, h, cols, trunk, k = 1) { // cây tán tròn
    const g = new THREE.CylinderGeometry(0.22, 0.4, 4, 6); g.translate(0, 2, 0); const ic = new THREE.IcosahedronGeometry(1, 1), a = [], b = [];
    for (const [x, z] of pts) { const y = h(x, z), s = (0.8 + this.r() * 0.7) * k, c = new THREE.Color(cols[Math.floor(this.r() * cols.length)]); a.push([x, y - 0.2, z, s, s, s, 0, this.r() * 6, 0]); for (const [dx, dy, dz, r] of [[0, 4.9, 0, 2.3], [1.4, 4.2, 0.6, 1.5], [-1.2, 4.3, -0.8, 1.6]]) b.push([x + dx * s, y + dy * s, z + dz * s, r * s, r * 0.82 * s, r * s, 0, this.r() * 6, 0, c.clone().multiplyScalar(0.86 + this.r() * 0.26)]); }
    this.inst(g, tm(trunk), a); this.inst(ic, tm(0xffffff), b);
  }
  pine(pts, h, snow) {
    const g = new THREE.CylinderGeometry(0.18, 0.3, 3, 5); g.translate(0, 1.5, 0); const c = new THREE.ConeGeometry(1, 1, 8), a = [], b = [];
    for (const [x, z] of pts) { const y = h(x, z), s = 0.8 + this.r() * 0.8; a.push([x, y, z, s, s, s]); [[2.9, 2.3, 2.8, 0x3f6a5f], [4.5, 1.7, 2.4, 0x5f8a7f], [5.9, 1.1, 2, 0xf4f8fb]].forEach(q => b.push([x, y + q[0] * s, z, q[1] * s, q[2] * s, q[1] * s, 0, this.r() * 6, 0, q[3]])); }
    this.inst(g, tm(0x4a3a30), a); this.inst(c, tm(0xffffff), b);
  }
  dead(pts, h, col) { const g = new THREE.CylinderGeometry(0.1, 0.35, 5, 5); g.translate(0, 2.5, 0); const b = new THREE.CylinderGeometry(0.04, 0.12, 2.4, 4); b.translate(0, 1.2, 0); const A = [], B = []; for (const [x, z] of pts) { const y = h(x, z), s = 0.8 + this.r() * 0.7; A.push([x, y - 0.2, z, s, s, s, (this.r() - 0.5) * 0.2, 0, (this.r() - 0.5) * 0.2]); for (let i = 0; i < 4; i++) B.push([x, y + (2 + i * 0.7) * s, z, s, s, s, 0.5 + this.r() * 0.5, i * 1.8, 0.4]); } this.inst(g, tm(col), A); this.inst(b, tm(col), B); }
  rocks(pts, h, col, k = 1, moss) { this.inst(new THREE.DodecahedronGeometry(1, 0), tm(col, {}, moss ? { moss } : undefined), pts.map(([x, z]) => { const s = (0.5 + this.r() * 1.6) * k; return [x, h(x, z) + s * 0.3, z, s, s * 0.8, s, this.r(), this.r() * 6, this.r()]; })); }
  grass(pts, h, A, B) { const g = new THREE.ConeGeometry(0.07, 0.62, 3); g.translate(0, 0.28, 0); const a = new THREE.Color(A), b = new THREE.Color(B); this.inst(g, tm(0xffffff), pts.map(([x, z]) => { const s = 0.8 + this.r() * 0.9; return [x, h(x, z), z, s * 1.4, s, s * 1.4, (this.r() - 0.5) * 0.5, this.r() * 6, (this.r() - 0.5) * 0.5, a.clone().lerp(b, this.r())]; }), false); }
  water(f, y, area, deep, shal, n = 150) { // mặt nước chỉ phủ chỗ f(x,z) < 0; màu theo độ sâu, mép bọt trắng
    const g = new THREE.PlaneGeometry(area[1] - area[0], area[3] - area[2], n, n); g.rotateX(-Math.PI / 2); g.translate((area[0] + area[1]) / 2, 0, (area[2] + area[3]) / 2);
    const P = g.attributes.position, ix = g.index.array, d = new Float32Array(P.count), keep = [], C = new Float32Array(P.count * 3), a = new THREE.Color(deep), b = new THREE.Color(shal), w = new THREE.Color(0xf2fbff), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); d[i] = f(x, z); P.setY(i, typeof y === 'function' ? y(x, z) : y); const s = vn(x * 0.7, z * 0.7); c.copy(b).lerp(a, sm(-0.3, -4.5, d[i] + s)); c.lerp(w, sm(-1.3, -0.2, d[i] + s * 0.5) * 0.8); if (s > 0.8) c.lerp(w, 0.2); c.toArray(C, i * 3); }
    for (let i = 0; i < ix.length; i += 3) if (Math.min(d[ix[i]], d[ix[i + 1]], d[ix[i + 2]]) < 0.8) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    g.setIndex(keep); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.93 })); m.renderOrder = 2; this.G.add(m);
  }
  roof(par, W, D, H, y, mat, ridge) { const s = new THREE.Shape(), d = D / 2, t = 0.25; s.moveTo(-d - 0.3, 0.35); s.quadraticCurveTo(-d * 0.45, H * 0.18, 0, H); s.quadraticCurveTo(d * 0.45, H * 0.18, d + 0.3, 0.35); s.lineTo(d + 0.1, 0.35 - t); s.quadraticCurveTo(d * 0.45, H * 0.18 - t, 0, H - t); s.quadraticCurveTo(-d * 0.45, H * 0.18 - t, -d - 0.1, 0.35 - t); const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -W / 2); g.rotateY(Math.PI / 2); this.mesh(g, mat, 0, y, 0, 0, 0, 0, par); this.mesh(new THREE.BoxGeometry(W * 0.9, 0.3, 0.35), ridge || mat, 0, y + H, 0, 0, 0, 0, par); }
  pagoda(x, y, z, o = {}) { // tháp / điện nhiều tầng
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.yaw || 0; g.scale.setScalar(o.s || 1); this.G.add(g);
    const wall = tm(o.wall ?? 0xeee4cf), rf = tm(o.roof ?? 0x2f5a52, { side: THREE.DoubleSide }), red = tm(o.col ?? 0xa8352a), st = tm(o.stone ?? 0xb8b0a0); let W = o.w || 8, D = o.d || 6, Y = 0;
    this.mesh(new THREE.BoxGeometry(W + 3, 1, D + 3), st, 0, 0.3, 0, 0, 0, 0, g); this.mesh(new THREE.BoxGeometry(3, 0.5, 1.6), st, 0, 0.2, D / 2 + 2, 0, 0, 0, g); Y = 0.8;
    for (let k = 0; k < (o.n || 1); k++) { const H = 2.9; this.mesh(new THREE.BoxGeometry(W, H, D), wall, 0, Y + H / 2, 0, 0, 0, 0, g); const cg = new THREE.CylinderGeometry(0.16, 0.18, H, 7); for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) this.mesh(cg, red, (i / 3 - 0.5) * (W + 0.5), Y + H / 2, s * (D / 2 + 0.3), 0, 0, 0, g); if (o.glow) for (const s of [-1, 1]) this.mesh(new THREE.BoxGeometry(W * 0.62, 1.2, 0.1), new THREE.MeshBasicMaterial({ color: o.glow }), 0, Y + 1.4, s * (D / 2 + 0.04), 0, 0, 0, g); this.roof(g, W + 2.4, D + 2.4, 1.7, Y + H, rf); Y += H + 1.1; W *= 0.74; D *= 0.74; }
    return g;
  }
  bridge(ax, az, bx, bz, ya, yb, o = {}) { // cầu cong lan can đỏ (o.sag < 0: cầu treo võng xuống)
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.7), a = Math.atan2(bx - ax, bz - az), pl = [], ps = [], w = o.w || 3, up = o.sag ?? 1.4, cx = Math.cos(a), sx = -Math.sin(a);
    for (let i = 0; i <= n; i++) { const t = i / n, x = mix(ax, bx, t), z = mix(az, bz, t), y = mix(ya, yb, t) + Math.sin(t * Math.PI) * up, tl = -Math.atan((yb - ya + Math.cos(t * Math.PI) * up * Math.PI) / L); pl.push([x, y, z, w, 0.16, L / n * (o.gap || 0.86), tl, a, 0]); for (const s of [-1, 1]) { const X = x + cx * s * w / 2, Z = z + sx * s * w / 2; if (i % 3 === 0) ps.push([X, y + 0.55, Z, 0.17, 1.2, 0.17, 0, a, 0]); ps.push([X, y + 1.05, Z, 0.11, 0.11, L / n * 1.1, tl, a, 0]); } }
    const b = new THREE.BoxGeometry(1, 1, 1); this.inst(b, tm(o.deck ?? 0x9a6a42), pl); this.inst(b, tm(o.rail ?? 0xa8352a), ps);
  }
  mobs(ids, pts, h, scale = 1) { pts.forEach(([x, z], i) => { const D = MOBS[ids[i % ids.length]], c = buildCreature(D.arch, D.look, scale); c.root.position.set(x, h(x, z), z); c.root.rotation.y = this.r() * 6; try { c.anim({ mode: 'idle', p: 0, t: i, spd: 0 }, i * 0.7, 0.016, 0); } catch { } this.G.add(c.root); }); }
}
// núi viền
const rim = (x, z, cx, cz, rx, rz) => Math.hypot((x - cx) / rx, (z - cz) / rz);

// ======================================================================
export const MAPS = {};
// ---------- 1. Thanh Vân Cốc: thung lũng dài, suối từ thác chảy xuyên qua ----------
{
  const river = curve([[-44, -196], [-40, -172], [-30, -150], [-12, -132], [8, -118], [20, -98], [16, -78], [28, -58], [52, -46], [70, -38]]);
  const main = curve([[0, -10], [0, -28], [-6, -46], [-4, -66], [-1, -88], [2, -104], [4, -128], [14, -150], [22, -172]]), west = curve([[-5, -50], [-24, -56], [-44, -68], [-56, -86]]), east = curve([[-2, -92], [24, -106], [44, -118], [56, -128]]), thac = curve([[2, -126], [-14, -146], [-24, -162], [-30, -172]]), rice = curve([[0, -26], [22, -24], [38, -18]]);
  const lake = disc(62, -44, 15), wd = (x, z) => Math.min(river(x, z) - (3.4 + river.t * 1.6), lake(x, z) + (vn(x * 0.2, z * 0.2) - 0.5) * 4);
  const temple = [60, -134], tree = [-4, -72], bear = [24, -186], pool = disc(-41, -176, 10);
  const W = (x, z) => Math.min(wd(x, z), pool(x, z));
  const h = (x, z) => {
    const n = fbm(x * 0.03 + 3, z * 0.03 - 7); let y = (n - 0.5) * 7;
    y *= sm(0, 14, Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26)));
    y += sm(70, 0, -z - 100) * 0; y += sm(-60, -150, z) * 2.5;
    // đồi trà bậc thang phía đông thôn
    const tx = sm(26, 60, x) * sm(-34, -22, z) * sm(26, 8, z); y = mix(y, Math.floor(tx * 6.99) * 1.5, tx > 0.02 ? sm(0.02, 0.12, tx) : 0);
    const td = Math.hypot(x - temple[0], z - temple[1]); y = mix(y, 13, sm(34, 13, td)); // đồi miếu
    y = mix(y, 2.6, sm(17, 7, Math.hypot(x - tree[0], z - tree[1])));
    const pd = Math.min(main(x, z), west(x, z), east(x, z), thac(x, z), rice(x, z)); y = mix(y, y * 0.75, sm(5, 1, pd));
    y = mix(y, 1, sm(20, 14, Math.hypot(x - bear[0], z - bear[1])));
    const e = rim(x, z, 6, -84, 84, 128) + (n - 0.5) * 0.16; y += sm(0.94, 1.32, e) * (34 + n * 34);
    const w = W(x, z); y = mix(y, 0.2, sm(6, 1, w)); y -= sm(1.2, -2.6, w) * 2.2;
    return y;
  };
  MAPS.m1 = { zi: 0, size: 300, c: [6, -84], h, seg: 300, fog: [260, 620],
    col: (x, z, y, sl, c, K) => { c.copy(K.a).lerp(K.b, sm(0.35, 0.65, fbm(x * 0.06 + 9, z * 0.06))); const rk = sm(0.55, 0.95, sl); if (rk > 0) { const st = vn(y * 0.42 + fbm(x * 0.04, z * 0.04) * 6, 3); c.lerp(K.r, rk * 0.9); c.lerp(K.m ||= new THREE.Color(0x5f9450), rk * sm(0.45, 0.7, st) * 0.75); c.multiplyScalar(1 + rk * (sm(0.3, 0.5, st) - 0.5) * 0.3); } const p = Math.min(main(x, z), west(x, z), east(x, z), thac(x, z), rice(x, z)) + (vn(x * 0.5, z * 0.5) - 0.5) * 1.3; c.lerp(K.p, sm(2.3, 1.2, p) * 0.92); c.lerp(K.s, sm(2.2, 0.4, W(x, z)) * 0.9); if (Math.hypot(x - 24, z + 186) < 15) c.lerp(K.p, 0.55); },
    cols: { p: 0xcbb080, s: 0xd8cc9c },
    make(k) {
      k.w.houses = []; buildVillage(k.w, k.G, 'bamboo', () => h(0, 4), tm);
      const A = [-90, 100, -205, 40], vil = (x, z) => x > -20 && x < 20 && z > -16 && z < 28, path = (x, z) => Math.min(main(x, z), west(x, z), east(x, z), thac(x, z), rice(x, z)), inside = (x, z) => rim(x, z, 6, -84, 84, 128) < 1.05, free = (x, z, p = 1.5) => !vil(x, z) && path(x, z) > p + 1.2 && W(x, z) > p && inside(x, z) && Math.hypot(x - 24, z + 186) > 15 && Math.hypot(x - 60, z + 134) > 12 && Math.hypot(x + 4, z + 72) > 8;
      const tea = (x, z) => x > 24 && z > -36 && z < 26;
      k.bamboo(k.spread(150, A, (x, z) => free(x, z, 2) && x < -8 && z < -36 && z > -132 ? sm(-14, -34, x) : 0), h, 0x6fb84e, 0x9bc26a);
      k.round(k.spread(105, A, (x, z) => free(x, z, 2.5) && Math.hypot(x + 34, z + 170) > 19 && !tea(x, z) && !(x < -24 && z < -40 && z > -128) ? 0.8 : 0), h, [0x5fa84a, 0x79bd52, 0x4f9850], 0x6a4a34);
      k.round(k.spread(16, A, (x, z) => free(x, z, 2) && W(x, z) < 11 && z < -60 ? 1 : 0), h, [0xffc2d8, 0xf7a8c4], 0x5a3a34, 0.95);
      k.round(k.spread(260, [-125, 140, -250, 62], (x, z) => { const e = rim(x, z, 6, -84, 84, 128); return e > 1.06 && e < 1.5 && Math.hypot(x + 41, z + 186) > 16 && Math.hypot(x - 24, z + 200) > 17 ? 1 : 0; }), h, [0x4f9850, 0x5fa84a, 0x3f8a48], 0x5a4030, 1.25); k.rocks(k.spread(90, A, (x, z) => free(x, z, -0.4) ? (W(x, z) < 3 ? 1 : 0.18) : 0), h, 0x8a9488, 1, 0x5f9a48);
      k.grass(k.spread(15000, A, (x, z) => free(x, z, 0) && !tea(x, z) ? 0.25 + fbm(x * 0.08, z * 0.08) : 0), h, 0x4f9a3c, 0xa6d25e);
      // luống trà
      const rows = []; for (let x = 27; x < 76; x += 1.55) for (let z = -33; z < 22; z += 2.3) { if (Math.abs(h(x + 0.9, z) - h(x - 0.9, z)) < 0.5 && inside(x, z) && W(x, z) > 3 && path(x, z) > 2) rows.push([x, h(x, z) + 0.35, z, 0.85, 0.62, 0.95, 0, k.r(), 0, k.r() < 0.5 ? 0x3f8a3a : 0x4f9c42]); } k.inst(new THREE.IcosahedronGeometry(1, 1), tm(0xffffff), rows);
      k.pagoda(36, h(36, -14), -14, { w: 5, d: 4, s: 0.8, yaw: -1.2, wall: 0xd8c09a, roof: 0x8a6a3a });
      k.water(W, -0.35, [-60, 90, -200, -20], 0x2a86a0, 0x6fd0c8, 260);
      k.bridge(-1, -107, 5.5, -129, 1.4, 1.4, { sag: 2, w: 3.6 }); k.bridge(20, -103.5, 35, -113, 1.2, 2.2, { sag: 1, w: 2.6 });
      // thác
      const wf = tm(0xa8d4e2); for (let i = 0; i < 9; i++) k.mesh(new THREE.BoxGeometry(1.5, 27 + k.r() * 3, 0.5), wf, -47 + i * 1.35, 12.5, -186.5 + (i % 3) * 0.35, -0.12);
      k.inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), Array.from({ length: 26 }, () => { const s = 0.8 + k.r() * 1.5; return [-48 + k.r() * 13, 0.2, -184 + k.r() * 5, s, s * 0.6, s]; }), false);
      k.rocks(Array.from({ length: 16 }, (_, i) => [-58 + (i % 2) * 31 + k.r() * 3, -192 + i * 1.1]), (x, z) => 2 + k.r() * 16, 0x7f8a80, 3);
      // Cổ Thụ nghìn năm + đài đá nhận nhiệm vụ
      const ty = h(tree[0], tree[1]), tk = tm(0x6a4a34); k.mesh(new THREE.CylinderGeometry(1.5, 2.8, 11, 9), tk, tree[0], ty + 5, tree[1]); for (let i = 0; i < 7; i++) k.mesh(new THREE.CylinderGeometry(0.3, 0.8, 6, 6), tk, tree[0] + Math.cos(i * 0.9) * 2.4, ty + 0.4, tree[1] + Math.sin(i * 0.9) * 2.4, Math.sin(i * 0.9) * 1.2, 0, -Math.cos(i * 0.9) * 1.2);
      const cr = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 9; cr.push([tree[0] + Math.cos(a) * r, ty + 14.5 - r * 0.42 + k.r() * 2, tree[1] + Math.sin(a) * r, 3.4, 2.4, 3.4, 0, i, 0, [0x5aa845, 0x74bf50, 0x86cc5a][i % 3]]); } k.inst(new THREE.IcosahedronGeometry(1, 1), tm(0xffffff), cr);
      const red = tm(0xd23a2a); for (let i = 0; i < 26; i++) { const a = i * 1.1, r = 3 + (i % 5) * 1.1; k.mesh(new THREE.BoxGeometry(0.14, 1.6 + (i % 3) * 0.5, 0.05), red, tree[0] + Math.cos(a) * r, ty + 8.4, tree[1] + Math.sin(a) * r, 0, a); }
      // Phế Miếu trên đồi
      const my = h(...temple); k.pagoda(temple[0] + 2, my, temple[1] - 2, { w: 9, d: 7, n: 2, yaw: -0.95, wall: 0xc9bfa8, roof: 0x4a5a50, col: 0x7a3a2a }); const st = tm(0xaaa698); [[-9, 4, 4.2], [-7, 9, 2.4], [-2, 11, 3.6], [8, 8, 1.6], [-11, -2, 3]].forEach(([x, z, s], i) => k.mesh(new THREE.CylinderGeometry(0.5, 0.6, s, 8), st, temple[0] + x, my + s / 2, temple[1] + z, i === 3 ? 0.4 : 0, 0, i % 2 * 0.12));
      const sp = []; for (let i = 0; i < 26; i++) { const t = 0.62 + i / 26 * 0.38, p = east.P[Math.floor(t * 90)]; sp.push([p.x, h(p.x, p.z) + 0.08, p.z, 3, 0.3, 1.1, 0, -0.95 + Math.PI / 2 * 1.0, 0]); } k.inst(new THREE.BoxGeometry(1, 1, 1), st, sp);
      // Hắc Hùng Động
      const cy = h(...bear), rk = tm(0x6f786e, {}, { moss: 0x5f9a48 }); for (let i = 0; i < 15; i++) { const a = -0.25 + i / 14 * (Math.PI + 0.5); k.mesh(new THREE.DodecahedronGeometry(3.6, 0), rk, bear[0] + Math.cos(a) * 8.4, cy + Math.sin(a) * 8 + 0.6, bear[1] - 13 + (i % 2), i, i * 2, 0); } k.mesh(new THREE.CircleGeometry(8, 24), new THREE.MeshBasicMaterial({ color: 0x0c1210 }), bear[0], cy + 2, bear[1] - 12.6);
      for (const s of [-1, 1]) { k.mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 6), tk, bear[0] + s * 7.5, cy + 1.5, bear[1] - 4); k.mesh(new THREE.OctahedronGeometry(0.6), new THREE.MeshBasicMaterial({ color: 0xffa040 }), bear[0] + s * 7.5, cy + 3.4, bear[1] - 4); }
      // yêu thú: rải ngẫu nhiên khắp map, không thành bãi
      this.mob = k.spread(64, [-66, 82, -178, -22], (x, z) => free(x, z, 0.5) ? 1 : 0); k.mobs(['tho', 'moclinh', 'soi', 'tho', 'soi'], this.mob, h, 1.15); k.mobs(['gau'], [[24, -184]], h, 1.1);
    },
    lab: [['Tân Thủ Thôn', 0, 9, 4, 'q'], ['Đồi Trà', 52, 12, -8, 'q'], ['Cổ Thụ Đài', -4, 21, -72, 'q'], ['Trúc Hải', -48, 12, -78], ['Nguyệt Hồ', 64, 3, -44], ['Phế Miếu', 60, 27, -134, 'q'], ['Bến Thác', -38, 20, -180, 'q'], ['Hắc Hùng Động', 24, 16, -194, 'b']],
    cam: { over: [[40, 176, 92], [5, -6, -78], 46] },
    shots: { a: [[-4, -50], [-4, 7, -76], 60], b: [[-6, -152], [-44, 9, -186], 56], c: [[41, -117], [61, 10.5, -136], 60], d: [[4, -95], [2, 3, -122], 58], e: [[8, -27], [48, 6, -10], 56], f: [[19, -164], [24, 4, -194], 56], v: [[1, 3], [0, 3.5, -24], 58], t: [[-28, -58], [-56, 3, -84], 58] },
  };
}
// ---------- 2. Huyết Phong Lâm: mê cung khe núi, đi dưới đáy, cầu treo vắt ngang ----------
{
  const P = [curve([[0, 100], [-4, 70], [12, 46], [2, 22], [0, 0]]), curve([[0, 0], [-26, -10], [-40, -34], [-70, -44], [-84, -72]]), curve([[0, 0], [24, -14], [34, -42], [18, -66], [28, -96]]), curve([[12, 46], [40, 44], [62, 24], [58, -8], [34, -42]]), curve([[2, 22], [-32, 28], [-58, 12], [-40, -34]]), curve([[18, -66], [-10, -74], [-40, -34]])];
  const gd = (x, z) => { let b = 1e9; for (const f of P) b = Math.min(b, f(x, z)); return b; }, hub = disc(0, 0, 17), end = disc(28, -96, 14), st = disc(0, 92, 15);
  const g = (x, z) => Math.min(gd(x, z) - 5.2, hub(x, z), end(x, z), st(x, z)) + (vn(x * 0.16, z * 0.16) - 0.5) * 3;
  const h = (x, z) => { const n = fbm(x * 0.03, z * 0.03), d = g(x, z); return sm(0, 4.2, d) * (13 + n * 9) + (n - 0.5) * 1.6 + sm(0.95, 1.4, rim(x, z, 0, 0, 108, 116)) * 40; };
  MAPS.m2 = { zi: 1, size: 290, c: [0, 0], h, seg: 300, fog: [260, 640], cast: 1, cols: { p: 0xe0bc88, s: 0x8a5a44 },
    col: (x, z, y, sl, c, K) => { c.copy(K.a).lerp(K.b, fbm(x * 0.06, z * 0.06)); c.lerp(K.b2 ||= new THREE.Color(0xc0502e), sm(8, 14, y) * 0.45); c.lerp(K.s, sm(0.5, 0.9, sl)); c.lerp(K.p, sm(1.4, -1, g(x, z)) * 0.95); },
    make(k) {
      const A = [-112, 112, -118, 118], inn = (x, z) => rim(x, z, 0, 0, 108, 116) < 1.08;
      k.round(k.spread(400, A, (x, z) => inn(x, z) && g(x, z) > 7.5 ? 1 : 0), h, [0xd2452f, 0xe8783a, 0xc23428, 0xf0a040], 0x4a3226, 0.95);
      k.round(k.spread(26, A, (x, z) => g(x, z) < -2.5 && !hub(x, z) < 2 && hub(x, z) > 3 && g(x, z) > -4.4 ? 1 : 0), h, [0xd2452f, 0xe8783a], 0x4a3226, 0.7); k.rocks(k.spread(80, A, (x, z) => { const d = g(x, z); return d < 0.4 && d > -2.4 ? 1 : 0; }), h, 0x7a6a62, 0.9);
      const tk = tm(0x4a2a22); k.mesh(new THREE.CylinderGeometry(2.6, 5, 26, 10), tk, 0, 12, 0); for (let i = 0; i < 9; i++) k.mesh(new THREE.CylinderGeometry(0.4, 1.3, 11, 6), tk, Math.cos(i * 0.7) * 5, 0.8, Math.sin(i * 0.7) * 5, Math.sin(i * 0.7) * 1.25, 0, -Math.cos(i * 0.7) * 1.25);
      const c = []; for (let i = 0; i < 56; i++) { const a = i * 2.4, r = Math.sqrt(i / 56) * 14; c.push([Math.cos(a) * r, 33 - r * 0.42 + k.r() * 4, Math.sin(a) * r, 4.6, 3.4, 4.6, 0, i, 0, [0xd2452f, 0xe85a35, 0xb82f28, 0xf08a40][i % 4]]); } k.inst(new THREE.IcosahedronGeometry(1, 1), tm(0xffffff), c);
      for (const [a, b, c2, d] of [[-12, 60, 14, 62], [34, 54, 38, 34], [22, -30, 42, -26], [-52, -28, -46, -52], [-34, 16, -30, 38], [8, -58, 30, -62]]) k.bridge(a, b, c2, d, h(a, b), h(c2, d), { sag: -1.6, w: 2.2, deck: 0x7a5236, rail: 0xc8a060 });
      k.pagoda(-2, h(-2, 96), 98, { w: 8, d: 6, yaw: Math.PI, roof: 0x6a2a22 }); k.pagoda(28, h(28, -100), -102, { w: 9, d: 6, n: 2, roof: 0x3a1a20, wall: 0x8a5a4a, glow: 0xff5a3a });
      k.mobs(['hoyeu', 'nhendoc', 'mocyeu'], k.spread(30, A, (x, z) => g(x, z) < -2 && hub(x, z) > -8 ? 1 : 0), h, 1.3);
    }, lab: [['Trại Lữ Khách', 0, 12, 96, 'q'], ['Huyết Phong Thần Mộc', 0, 44, 0, 'q'], ['Mê cung khe núi', -52, 24, 12], ['Cầu treo', 36, 24, 44], ['Tiều Phu Trại', -80, 24, -66, 'q'], ['Hồ Ly Miếu', 28, 22, -100, 'b']], shots: { g: [[-1, 78], [6, 7, 48], 62] }, cam: { over: [[14, 196, 128], [0, -4, 0], 44] } };
}
// ---------- 3. Hàn Băng Nguyên: hồ băng khổng lồ ở giữa, cung điện kẹt trong băng ----------
{
  const lk = (x, z) => rim(x, z, 0, -6, 66, 54) * 58 - 58 + (fbm(x * 0.05, z * 0.05) - 0.5) * 16;
  const isl = disc(4, -10, 9), W = (x, z) => Math.max(lk(x, z), -isl(x, z));
  const ring = curve([[0, 92], [44, 74], [80, 36], [86, -16], [56, -66], [0, -84], [-52, -70], [-86, -18], [-78, 38], [-40, 74], [0, 92]], 140);
  const h = (x, z) => { const n = fbm(x * 0.035 + 5, z * 0.035); let y = (n - 0.4) * 9; const w = W(x, z); y = mix(y, 0.4, sm(9, 1, w)); y -= sm(1, -3, w) * 1.4; y = mix(y, y * 0.4 + 0.6, sm(6, 2, ring(x, z))); return y + sm(0.94, 1.4, rim(x, z, 0, 0, 112, 110) + (n - 0.5) * 0.2) * (34 + n * 40); };
  MAPS.m3 = { zi: 2, size: 290, c: [0, 0], h, seg: 280, fog: [260, 640], cols: { p: 0xb4c4d4, s: 0x9cc8de },
    col: (x, z, y, sl, c, K) => { c.copy(K.a).lerp(K.b, fbm(x * 0.05, z * 0.05)); c.lerp(K.r, sm(0.6, 1.0, sl) * 0.8); c.lerp(K.p, sm(2.8, 1.4, ring(x, z)) * 0.7); c.lerp(K.s, sm(2, -0.5, W(x, z))); },
    make(k) {
      const A = [-115, 115, -115, 115], inn = (x, z) => rim(x, z, 0, 0, 112, 110) < 1.05;
      const g = new THREE.PlaneGeometry(190, 170, 200, 200); g.rotateX(-Math.PI / 2); const P = g.attributes.position, C = new Float32Array(P.count * 3), a = new THREE.Color(0x6fb8dc), b = new THREE.Color(0xd6f0fa), w = new THREE.Color(0xffffff), c = new THREE.Color(), keep = [], d = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); d[i] = W(x, z); const n = fbm(x * 0.06, z * 0.06); c.copy(a).lerp(b, sm(0.3, 0.7, n)); const ck = Math.abs(fbm(x * 0.045 + 20, z * 0.045) - 0.5); c.lerp(w, sm(0.022, 0.004, ck) * 0.95); c.lerp(w, sm(-5, -0.5, d[i]) * 0.8); c.toArray(C, i * 3); } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) if (Math.min(d[ix[i]], d[ix[i + 1]], d[ix[i + 2]]) < 1) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const im = new THREE.Mesh(g, tm(0xffffff, { vertexColors: true })); im.position.y = -0.2; im.receiveShadow = true; k.G.add(im);
      k.pine(k.spread(210, A, (x, z) => inn(x, z) && W(x, z) > 5 && ring(x, z) > 4 ? 0.9 : 0), h); k.rocks(k.spread(60, A, (x, z) => inn(x, z) && W(x, z) > 1 && ring(x, z) > 4 ? 1 : 0), h, 0x8fa3b5, 1.2, 0xf4f8fb);
      const ice = tm(0x9fdcf4, { transparent: true, opacity: 0.88, emissive: 0x2a6a8a }), sp = []; for (const [cx, cz, n, s] of [[4, -10, 20, 1.5], [-34, 6, 8, 1.1], [36, 14, 9, 1.2], [-18, -36, 8, 1], [40, -34, 7, 1.1], [-86, -40, 7, 1.4], [84, 48, 7, 1.4]]) for (let i = 0; i < n; i++) { const an = i / n * 6.28 + k.r(), r = (cx === 4 ? 11 : 2) + k.r() * 4 * s, H = (3 + k.r() * 8) * s; sp.push([cx + Math.cos(an) * r, -0.6, cz + Math.sin(an) * r, 1.1 * s, H, 1.1 * s, Math.sin(an) * 0.35, 0, -Math.cos(an) * 0.35]); } const og = new THREE.ConeGeometry(1, 2, 5); og.translate(0, 0.8, 0); k.inst(og, ice, sp);
      k.pagoda(4, h(4, -10), -10, { w: 10, d: 8, n: 3, wall: 0xcfe6f2, roof: 0x5a9ac4, col: 0x3a6a9a, glow: 0x9ff0ff }); k.pagoda(-6, h(-6, 88), 92, { w: 7, d: 5, yaw: Math.PI, roof: 0xe4ecf2 }); k.pagoda(10, h(10, 92), 94, { w: 5, d: 4, yaw: 2.8, roof: 0xe4ecf2 }); k.pagoda(84, h(84, -30), -30, { w: 5, d: 4, yaw: -1.4, roof: 0xe4ecf2 });
      // vòm băng & thuyền kẹt
      for (let i = 0; i < 13; i++) { const an = i / 12 * Math.PI; k.mesh(new THREE.DodecahedronGeometry(2.6, 0), ice, -84 + Math.cos(an) * 11, Math.sin(an) * 14 + 2, 34, i, i, 0); } const wd = tm(0x5a4030), bo = new THREE.Group(); bo.position.set(-30, 0.6, 26); bo.rotation.set(0.12, 0.7, 0.22); k.G.add(bo); k.mesh(new THREE.BoxGeometry(5, 2.4, 14), wd, 0, 0, 0, 0, 0, 0, bo); k.mesh(new THREE.ConeGeometry(3.4, 5, 4), wd, 0, 0.2, 9, Math.PI / 2, Math.PI / 4, 0, bo); k.mesh(new THREE.CylinderGeometry(0.2, 0.3, 12, 6), wd, 0, 6, 0, 0, 0, 0, bo); k.mesh(new THREE.PlaneGeometry(6, 6), tm(0xb8aa94, { side: THREE.DoubleSide }), 0, 7.5, 0.1, 0, 0.3, 0.1, bo);
      k.mobs(['tuyetlang', 'bangtinh', 'tuyetnhan'], k.spread(30, A, (x, z) => inn(x, z) && rim(x, z, 0, 0, 112, 110) < 0.88 && isl(x, z) > 10 ? 1 : 0), h, 1.3);
    }, lab: [['Trạm Tuyết', 0, 12, 92, 'q'], ['Băng Cung', 4, 24, -10, 'b'], ['Thuyền Cổ', -30, 17, 26, 'q'], ['Hồ Vạn Niên', 40, 2, 0], ['Vòm Băng', -84, 22, 34], ['Lều Thợ Săn', 84, 12, -30, 'q']], shots: { g: [[14, 50], [4, 10, -8], 54] }, cam: { over: [[-20, 142, 168], [0, -6, 2], 44] } };
}
// ---------- 4. Hỏa Diệm Sơn: một ngọn núi lửa, đường xoắn ốc lên miệng núi ----------
{
  const R = 62, sp = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); const t = (R - r) / (R - 13) * 2.4 * Math.PI * 2; let d = (t - a + Math.PI * 100 - 1.57) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); return d / (Math.PI * 2) * (R - 13) / 2.4; };
  const lv = [curve([[13, 2], [36, 14], [58, 8], [84, 24], [120, 18]]), curve([[-10, 8], [-26, 32], [-52, 44], [-66, 72], [-94, 92]]), curve([[-4, -13], [-18, -40], [-6, -64], [-24, -92], [-20, -120]])];
  const lava = (x, z) => { let b = 1e9; lv.forEach(f => { b = Math.min(b, f(x, z) - (2 + f.t * 3)); }); return Math.min(b, disc(0, 0, 11)(x, z), disc(74, 62, 9)(x, z), disc(-80, -44, 10)(x, z)) + (vn(x * 0.25, z * 0.25) - 0.5) * 2; };
  const cone = r => r < 13 ? 42 : mix(42, 0, Math.pow(sm(13, R, r), 0.85));
  const path = curve([[0, 100], [6, 80], [2, 64]]);
  const h = (x, z) => { const r = Math.hypot(x, z), n = fbm(x * 0.045, z * 0.045); let y = cone(r) + (n - 0.5) * 6 * sm(0, 20, Math.abs(r - 12)); if (r < R + 2 && r > 12) { const s = sp(x, z); y = mix(cone(r), y + 2.5, sm(2, 5, s)); } y = r < 13 ? mix(34, 42, sm(9.5, 13, r)) : y; const l = lava(x, z); if (r > 12) y -= sm(2, -1.5, l) * 2; return y + sm(0.95, 1.4, rim(x, z, 0, 0, 114, 114) + (n - 0.5) * 0.2) * (30 + n * 40); };
  MAPS.m4 = { zi: 3, size: 290, c: [0, 0], h, seg: 320, fog: [250, 620], cast: 1, sun: [0xffc09a, 2.2], cols: { p: 0x8a6a56, s: 0xb8401a },
    col: (x, z, y, sl, c, K) => { const r = Math.hypot(x, z); c.copy(K.a).lerp(K.b, fbm(x * 0.06, z * 0.06)).multiplyScalar(1.15); c.lerp(K.r, sm(0.5, 1, sl) * 0.8); if (r < R + 2 && r > 12) c.lerp(K.p, sm(3, 1.6, sp(x, z)) * 0.9); c.lerp(K.p, sm(3, 1.6, path(x, z)) * 0.8); const l = lava(x, z); c.lerp(K.s, sm(7, 0.6, l) * 0.8); if (l < 0.3) c.set(0xff7a1c).lerp(new THREE.Color(0xffd050), sm(0.4, 0.75, fbm(x * 0.25, z * 0.25))).multiplyScalar(1.5); },
    make(k) {
      const A = [-115, 115, -115, 115], ok = (x, z) => rim(x, z, 0, 0, 114, 114) < 1.02 && lava(x, z) > 3 && Math.hypot(x, z) > R + 3 && path(x, z) > 4;
      k.dead(k.spread(80, A, (x, z) => ok(x, z) ? 1 : 0), h, 0x2a1c18); k.rocks(k.spread(130, A, (x, z) => ok(x, z) ? 1 : 0), h, 0x3a2e2c, 1.3); const ob = new THREE.ConeGeometry(1, 2, 5); ob.translate(0, 0.8, 0); k.inst(ob, tm(0x2c2432, { emissive: 0x1a0a08 }), k.spread(110, A, (x, z) => ok(x, z) && lava(x, z) < 12 ? 1 : 0).map(([x, z]) => { const s = 0.8 + k.r(); return [x, h(x, z), z, s, s * (2 + k.r() * 2), s, (k.r() - 0.5) * 0.7, 0, (k.r() - 0.5) * 0.7]; }));
      for (const [x, z, a] of [[70, 13, 0.4], [-60, 58, 0.8]]) { const L = 7, X = Math.cos(a + 1.57) * L, Z = Math.sin(a + 1.57) * L; k.bridge(x - X, z - Z, x + X, z + Z, h(x - X, z - Z), h(x + X, z + Z), { sag: 1, w: 2.4, deck: 0x5a4a46, rail: 0x2a2024 }); }
      k.pagoda(-6, h(-6, 98), 102, { w: 8, d: 5, yaw: Math.PI, roof: 0x5a2a20, wall: 0x9a8a80, glow: 0xffc060 }); k.pagoda(84, h(84, -40), -40, { w: 6, d: 5, n: 2, yaw: -1.1, roof: 0x3a2020, wall: 0x7a6a66, glow: 0xff9040 }); k.pagoda(-58, h(-58, -58) + 0.3, -70, { w: 6, d: 5, yaw: 0.8, roof: 0x5a2a20, wall: 0x9a8a80, glow: 0xffc060 });
      k.inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5a3a38, transparent: true, opacity: 0.55 }), Array.from({ length: 34 }, (_, i) => { const s = 3 + i * 0.28; return [i * 0.9 + (k.r() - 0.5) * 6, 48 + i * 1.7, (k.r() - 0.5) * 8 - i * 0.7, s, s * 0.8, s]; }), false);
      k.mobs(['hoalinh', 'dungnham', 'hoanhayeu'], k.spread(28, A, (x, z) => rim(x, z, 0, 0, 114, 114) < 0.85 && lava(x, z) > 3 && Math.hypot(x, z) > 60 ? 1 : 0), h, 1.3);
    }, lab: [['Doanh Trại Đá', -4, 12, 100, 'q'], ['Đường xoắn ốc', 40, 26, 34], ['Miệng Núi Lửa', 0, 52, 0, 'b'], ['Lò Rèn Địa Hỏa', 84, 16, -40, 'q'], ['Suối dung nham', -56, 6, 50], ['Hang Kỳ Lân', -58, 14, -70, 'q']], shots: { g: [[5, 92], [0, 24, 20], 60] }, cam: { over: [[24, 142, 172], [0, 4, 4], 44] } };
}
// ---------- 5. U Minh Cổ Mộ: đối xứng qua trục thần đạo, bốn bậc lên lăng ----------
{
  const lvl = z => (sm(46, 40, z) + sm(4, -2, z) + sm(-38, -44, z)) * 6.5, W = (x, z) => Math.abs(z - 66 + Math.sin(x * 0.05) * 4) - 6;
  const h = (x, z) => { const n = fbm(x * 0.04, z * 0.04), ax = Math.abs(x); let y = lvl(z); y = mix(y, y + (n - 0.5) * 5, sm(12, 24, ax)); if (ax < 5 && z > -72) y = (sm(54, 38, z) + sm(12, -4, z) + sm(-30, -46, z)) * 6.5; for (const [mx, mz, r] of [[34, 22, 11], [34, -20, 12], [62, 2, 10], [66, -52, 13]]) { const d = Math.hypot(ax - mx, z - mz); if (d < r) y += Math.sqrt(1 - (d / r) ** 2) * r * 0.5; } const w = W(x, z); y = mix(y, 0, sm(8, 1, w)); y -= sm(1, -2.5, w) * 2; return y + sm(0.95, 1.4, rim(x, z, 0, 0, 110, 114) + (n - 0.5) * 0.2) * (28 + n * 36); };
  MAPS.m5 = { zi: 4, size: 290, c: [0, 0], h, seg: 300, fog: [240, 620], sun: [0xc8dcff, 3.2], hemi: 2.6, cast: 1, cols: { p: 0x9a9c98, s: 0x3a5a50 },
    col: (x, z, y, sl, c, K) => { c.copy(K.a).lerp(K.b, fbm(x * 0.06, z * 0.06)); c.lerp(K.r, sm(0.5, 0.9, sl) * 0.9); if (z > -72) c.lerp(K.p, sm(5.4, 4.6, Math.abs(x) + (vn(x, z) - 0.5)) * 0.85); if (sl > 0.4 && Math.abs(x) < 90) c.lerp(K.w ||= new THREE.Color(0x8a909a), 0.8); if (Math.abs(z - 20) < 1.6 || Math.abs(z + 24) < 1.6) c.lerp(K.p, 0.55 * sm(80, 60, Math.abs(x))); c.lerp(K.s, sm(3, 0, W(x, z))); },
    make(k) {
      const A = [-110, 110, -110, 112], ok = (x, z) => rim(x, z, 0, 0, 110, 114) < 1.03 && Math.abs(x) > 9 && W(x, z) > 2, gh = 0x7affd0;
      k.water(W, -0.5, [-120, 120, 48, 84], 0x1a5a50, 0x4ac0a0, 180); k.bridge(0, 57, 0, 75, 0.4, 0.4, { sag: 1.6, w: 6, deck: 0x8a8c88, rail: 0x5a5e62 });
      k.dead(k.spread(120, A, (x, z) => ok(x, z) ? 1 : 0), h, 0x2e2828); k.rocks(k.spread(40, A, (x, z) => ok(x, z) ? 1 : 0), h, 0x5a5e62);
      const gv = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 13; j++) { const x = s * (13 + j * 5.2 + k.r()), z = 34 - i * 11 + k.r() * 2; if (ok(x, z) && k.r() < 0.72) gv.push([x, h(x, z) + 0.8, z, 1.2, 1.8 + k.r(), 0.35, (k.r() - 0.5) * 0.3, (k.r() - 0.5) * 0.4, (k.r() - 0.5) * 0.2]); } k.inst(new THREE.BoxGeometry(1, 1, 1), tm(0x8a9094), gv);
      const st = tm(0x9a9e9c), gl = new THREE.MeshBasicMaterial({ color: gh }); for (const z of [84, 34, -10, -52]) { const y = h(0, z); for (const s of [-1, 1]) { k.mesh(new THREE.BoxGeometry(1.1, 9, 1.1), st, s * 5.6, y + 4.5, z); k.mesh(new THREE.BoxGeometry(0.9, 7, 0.9), st, s * 9.2, y + 3.5, z); } k.mesh(new THREE.BoxGeometry(14, 1, 1.4), st, 0, y + 8.4, z); const g = new THREE.Group(); g.position.set(0, y, z); k.G.add(g); k.roof(g, 16, 3, 1.4, 9, tm(0x3a3e4a, { side: THREE.DoubleSide })); }
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 48 - i * 11, y = h(s * 6.6, z); k.mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 6), st, s * 6.8, y + 1.1, z); k.mesh(new THREE.OctahedronGeometry(0.7), gl, s * 6.8, y + 2.8, z); }
      const lx = h(0, -80); k.pagoda(0, lx, -80, { w: 20, d: 12, n: 3, s: 1.25, wall: 0x6a6e78, roof: 0x2a3040, col: 0x3a4a5a, stone: 0x7a7e80, glow: gh }); for (const s of [-1, 1]) k.pagoda(s * 32, h(s * 32, -72), -72, { w: 6, d: 6, n: 4, s: 0.8, wall: 0x6a6e78, roof: 0x2a3040, col: 0x3a4a5a, glow: gh }); k.pagoda(-16, h(-16, 94), 96, { w: 7, d: 5, yaw: Math.PI, roof: 0x3a3442, wall: 0xb8b4a8, glow: 0xffc878 });
      for (const s of [-1, 1]) for (const [mx, mz, r] of [[34, 22, 11], [34, -20, 12], [62, 2, 10], [66, -52, 13]]) { const y = h(s * (mx - r + 1), mz); k.mesh(new THREE.BoxGeometry(3.4, 4, 3), st, s * (mx - r + 1.5), y + 1.6, mz); k.mesh(new THREE.BoxGeometry(0.2, 2.6, 1.7), gl, s * (mx - r - 0.25), y + 1.2, mz); }
      k.inst(new THREE.SphereGeometry(0.4, 8, 6), gl, k.spread(60, A, (x, z) => ok(x, z) ? 1 : 0).map(([x, z]) => [x, h(x, z) + 2 + k.r() * 4, z, 1, 1, 1]), false); k.mobs(['oanhon', 'cuongthi', 'cotma'], k.spread(34, A, (x, z) => ok(x, z) && rim(x, z, 0, 0, 110, 114) < 0.86 ? 1 : 0), h, 1.4);
    }, lab: [['Nhà Thủ Mộ', -16, 13, 96, 'q'], ['Hoàng Tuyền Hà', 48, 2, 66], ['Thần Đạo', 0, 24, 12, 'q'], ['Mộ Phần Ngoại Tông', -64, 20, 4], ['Tàng Hồn Tháp', 34, 38, -72, 'q'], ['Minh Lăng', 0, 50, -80, 'b']], shots: { g: [[0, 97], [0, 13, 10], 56] }, cam: { over: [[34, 112, 176], [2, 0, 6], 44] } };
}
// ---------- 6. Thiên Không Đảo: quần đảo rời nhau trên biển mây, nối bằng cầu ----------
{
  const I = [[0, 84, 24, 0], [-50, 52, 20, 8], [46, 44, 18, 13], [-6, 14, 23, 18], [-70, -6, 16, 24], [62, -14, 20, 26], [-34, -44, 17, 33], [24, -60, 26, 42]];
  const at = (x, z) => { let b = null, bd = 1e9; for (const i of I) { const a = Math.atan2(z - i[1], x - i[0]), d = Math.hypot(x - i[0], z - i[1]) - i[2] * (0.92 + 0.13 * Math.sin(a * 3 + i[0]) + 0.05 * Math.sin(a * 7 + i[1])); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
  const h = (x, z) => { const [i, d] = at(x, z); return i[3] + (fbm(x * 0.07, z * 0.07) - 0.5) * 2.4 * sm(0, -6, d); };
  MAPS.m6 = { zi: 5, size: 10, c: [0, 0], h, islands: 1, fog: [230, 560], cols: {}, sky: { fog: 0xb4cdf2 },
    make(k) {
      const z6 = ZONES[5].pal, C = new THREE.Color(), a = new THREE.Color(z6.ground), b = new THREE.Color(z6.ground2), rk = tm(0xcabfa8), rk2 = tm(0xa89a86);
      for (const i of I) { const n = 44, rg = 12, pos = [], col = [], ix = []; for (let r = 0; r <= rg; r++) for (let s = 0; s < n; s++) { const an = s / n * 6.2832, R = i[2] * (0.92 + 0.13 * Math.sin(an * 3 + i[0]) + 0.05 * Math.sin(an * 7 + i[1])) * r / rg, x = i[0] + Math.cos(an) * R, z = i[1] + Math.sin(an) * R; pos.push(x, h(x, z), z); C.copy(a).lerp(b, fbm(x * 0.09, z * 0.09)).toArray(col, col.length); if (r < rg) { const p = r * n + s, q = r * n + (s + 1) % n; ix.push(p, q, p + n, q, q + n, p + n); } }
        const base = rg * n; [[0.93, 0.13], [0.72, 0.42], [0.45, 0.85], [0.12, 1.3]].forEach(([f, dn], L) => { for (let s = 0; s < n; s++) { const p = (rg * n + s) * 3, jt = 0.85 + hsh(s, L + i[0]) * 0.3; pos.push(mix(i[0], pos[p], f * jt), i[3] - i[2] * dn * jt, mix(i[1], pos[p + 2], f * jt)); C.set(L ? 0xa89a86 : 0xcabfa8).toArray(col, col.length); const u = (rg + L) * n + s, v = (rg + L) * n + (s + 1) % n; ix.push(u, v, u + n, v, v + n, u + n); } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; k.G.add(m); }
      const link = (p, q) => { const A = I[p], B = I[q], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; let s = 0, e = L; while (at(A[0] + ux * s, A[1] + uz * s)[1] < -1.5) s += 0.3; while (at(A[0] + ux * e, A[1] + uz * e)[1] < -1.5) e -= 0.3; k.bridge(A[0] + ux * s, A[1] + uz * s, A[0] + ux * e, A[1] + uz * e, A[3] + 0.2, B[3] + 0.2, { sag: 1.2, w: 3.2, deck: 0xc89a5a, rail: 0xb8352c }); };
      [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [4, 6], [6, 7], [5, 7]].forEach(l => link(...l));
      const A = [-90, 90, -90, 112], ok = (x, z, p = 3) => at(x, z)[1] < -p; k.round(k.spread(120, A, (x, z) => ok(x, z) && Math.hypot(x - 24, z + 60) > 15 && Math.hypot(x, z - 84) > 11 && Math.hypot(x + 6, z - 14) > 7 ? 1 : 0), h, [0xf2a6c8, 0xffd0e4, 0xf7bcd6], 0x6a4a3a, 0.8); k.grass(k.spread(3000, A, (x, z) => ok(x, z, 0.6) ? 1 : 0), h, 0x6aa85a, 0xc8e69a); k.rocks(k.spread(50, A, (x, z) => ok(x, z, 1) ? 1 : 0), h, 0xd8d2c0, 0.8);
      k.pagoda(24, h(24, -60), -62, { w: 14, d: 10, n: 4, roof: 0x3a6ab0, wall: 0xf4ece0, col: 0xc23a3a, glow: 0xfff0b0 }); k.pagoda(0, h(0, 86), 88, { w: 8, d: 6, yaw: Math.PI, roof: 0x9a3a52, wall: 0xf4ece0 }); k.pagoda(62, h(62, -14), -18, { w: 6, d: 6, n: 3, roof: 0x9a3a52, wall: 0xf4ece0 }); k.pagoda(-70, h(-70, -6), -8, { w: 6, d: 5, roof: 0x3a6ab0, wall: 0xf4ece0 });
      const cl = [], sc = new THREE.IcosahedronGeometry(1, 2); for (let i = 0; i < 420; i++) { const x = (k.r() - 0.5) * 620, z = (k.r() - 0.5) * 620 - 60, s = 12 + k.r() * 20; cl.push([x, -46 - k.r() * 9, z, s, s * 0.34, s * 0.8]); } k.inst(sc, tm(0xbccbe8, { emissive: 0x2a3a5a }), cl, false); k.mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshBasicMaterial({ color: 0x8fb0e0 }), 0, -52, 0, -Math.PI / 2);
      const wf = tm(0xa8d4e2, { transparent: true, opacity: 0.85 }); for (const [x, z, y] of [[-24, 26, 18], [52, 3, 26], [8, -36, 42]]) for (let j = 0; j < 4; j++) k.mesh(new THREE.BoxGeometry(1, 34, 0.4), wf, x + j * 0.9, y - 17, z + 1);
      k.mobs(['phongdieu', 'loithu', 'khoiloi'], k.spread(30, A, (x, z) => ok(x, z, 4) && at(x, z)[0] !== I[0] ? 1 : 0), h, 1.3);
    }, lab: [['Nghênh Tiên Đảo', 0, 13, 88, 'q'], ['Đào Hoa Đảo', -50, 18, 52], ['Trung Đảo', -6, 26, 14, 'q'], ['Lôi Trì Tháp', 62, 44, -18, 'q'], ['Phong Đảo', -70, 34, -6, 'q'], ['Thiên Cung', 24, 66, -62, 'b']], shots: { g: [[-12, 74], [-36, 12, 30], 62] }, cam: { over: [[40, 118, 176], [0, 8, 10], 44] } };
}

// ---------- dựng ----------
export function buildMap(scene, id, w = new World(scene)) {
  const M = MAPS[id], Z = ZONES[M.zi], pal = { ...Z.pal, ...(M.sky || {}) }; w.clear(); w.palette(pal); const G = new THREE.Group(); w.group = G; scene.add(G);
  w.sun.intensity = M.sun ? M.sun[1] : 2.7; w.sun.color.set(M.sun ? M.sun[0] : 0xffefd6); w.hemi.intensity = M.hemi || (M.zi === 3 ? 1.6 : 1.15); w.skyMat.uniforms.sunC.value.copy(w.sun.color); scene.fog.near = M.fog[0]; scene.fog.far = M.fog[1];
  if (!M.islands) {
    const n = M.seg, g = new THREE.PlaneGeometry(M.size, M.size, n, n); g.rotateX(-Math.PI / 2); g.translate(M.c[0], 0, M.c[1]); const P = g.attributes.position, C = new Float32Array(P.count * 3), K = { a: new THREE.Color(pal.ground), b: new THREE.Color(pal.ground2), r: new THREE.Color(pal.rock), p: new THREE.Color(M.cols.p), s: new THREE.Color(M.cols.s) }, c = new THREE.Color();
    for (let i = 0; i < P.count; i++) P.setY(i, M.h(P.getX(i), P.getZ(i))); g.computeVertexNormals(); const N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); M.col(x, z, P.getY(i), 1 / Math.max(0.2, N.getY(i)) - 0.35 > 0 ? (1 - N.getY(i)) * 2.2 : 0, c, K); c.toArray(C, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const t = new THREE.Mesh(g, tm(0xffffff, { vertexColors: true })); t.receiveShadow = true; t.castShadow = !!M.cast; G.add(t);
  }
  const k = new Kit(w, G, 11 + M.zi * 97); k.av = Object.values(M.shots).flatMap(([p, t]) => { const L = Math.hypot(t[0] - p[0], t[2] - p[1]), u = [(t[0] - p[0]) / L, (t[2] - p[1]) / L]; return [-7, -2, 3, 9].map(d => [p[0] + u[0] * d, p[1] + u[1] * d, d < 0 ? 5 : 3.6]); }); M.make(k);
  const H = buildHero({ robe: 0xf4f6f4, robe2: 0x3f9a8c, weapon: 'sword' }); w.hero = H; H.root.visible = false; for (let i = 0; i < 40; i++) H.pose({ mode: 'idle', t: 1 + i * 0.03, spd: 0, p: 0, combo: 1 }, 0.03); G.add(H.root); return { w, M, k };
}
