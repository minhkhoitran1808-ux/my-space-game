// Vân Kiếm Lục — Tân Thủ Thôn: làng nơi người chơi xuất hiện & hồi sinh ở mỗi vùng đất
import * as THREE from 'three';
import { buildNpcs } from './npc.js';
import { U, SURF } from './look.js';

// vùng làng (hình chữ nhật) — san phẳng đất, không mọc cây, không sinh quái
export const VILLAGE = { x0: -16, x1: 16, z0: -13, z1: 25 };
// khoảng cách từ điểm tới vùng làng (0 nếu ở trong)
export function villageDist(x, z) {
  const dx = Math.max(0, VILLAGE.x0 - x, x - VILLAGE.x1), dz = Math.max(0, VILLAGE.z0 - z, z - VILLAGE.z1);
  return Math.hypot(dx, dz);
}
export const inVillage = (x, z, pad = 0) => villageDist(x, z) <= pad;

// ---------- vân riêng của làng (cùng giao kèo với SURF trong look.js, chỉ chạy ở bậc Vừa và Cao) ----------
// rơm rạ: sợi xuôi mái, xếp từng lớp so le
SURF.rom = `vec3 vkBe(vec3 q, vec3 n){ float L = length(n.xz); if (L < 0.08 || L > 0.985) return vec3(1.0); vec2 dn = n.xz / L; vec2 u = vec2(dot(q.xz, vec2(-dn.y, dn.x)), dot(q.xz, dn) / max(n.y, 0.35)); float k = vkFar(u * 9.0);
  float g = vkNoise(vec2(u.x * 17.0, u.y * 1.7)) * 0.6 + vkNoise(vec2(u.x * 41.0, u.y * 3.1)) * 0.4, t = fract(u.y * 1.25 + vkNoise(vec2(u.x * 4.0, 2.0)) * 0.4); return mix(vec3(0.95), vec3((0.68 + 0.62 * g) * mix(0.66, 1.06, smoothstep(0.0, 0.28, t))), k); }`;
// vách gỗ tròn xếp ngang
SURF.khuc = `vec3 vkBe(vec3 q, vec3 n){ if (abs(n.y) > 0.7) return vec3(1.0); vec2 u = vec2(vkFace(q, n).x, q.y * 3.08); float k = vkFar(u * 2.0), f = fract(u.y), g = vkNoise(vec2(u.x * 1.4 + floor(u.y) * 7.0, u.y * 9.0)); return vec3(mix(1.0, (0.5 + 0.56 * sin(f * 3.14159)) * (0.84 + 0.32 * g), k)); }`;
// sân gạch xếp so le
SURF.gach = `vec3 vkBe(vec3 q, vec3 n){ vec2 u = q.xz * vec2(1.45, 2.9); float k = vkFar(u * 2.0); u.x += mod(floor(u.y), 2.0) * 0.5; vec2 f = fract(u), i = floor(u); float e = min(min(f.x, 1.0 - f.x) * 2.0, min(f.y, 1.0 - f.y)), h = vkHash(i);
  return mix(vec3(1.0), mix(vec3(0.5, 0.52, 0.46), mix(vec3(0.84, 0.86, 0.92), vec3(1.16, 1.05, 0.94), h) * (0.88 + 0.24 * vkNoise(q.xz * 6.0)), smoothstep(0.04, 0.13, e)), k); }`;
// phiến đá chữ nhật lớn, có vết nứt
SURF.phien = `vec3 vkBe(vec3 q, vec3 n){ vec2 u = q.xz * vec2(0.62, 1.05); float k = vkFar(u * 2.5); u.x += vkHash(vec2(floor(u.y), 2.0)); vec2 f = fract(u), i = floor(u); float e = min(min(f.x, 1.0 - f.x) * 1.7, min(f.y, 1.0 - f.y)), h = vkHash(i), g = vkNoise(q.xz * 4.0);
  float nut = smoothstep(0.022, 0.008, abs(f.x - 0.3 - h * 0.3 - (f.y - 0.5) * 0.3 - (vkNoise(q.xz * 3.7) - 0.5) * 0.35)) * step(0.74, h); return mix(vec3(1.0), vec3((0.84 + 0.26 * h) * (0.88 + 0.22 * g) * (1.0 - 0.3 * nut)) * mix(vec3(0.5, 0.54, 0.52), vec3(1.0), smoothstep(0.02, 0.09, e)), k); }`;
// đá núi lửa sáu cạnh, mạch còn ấm
SURF.lucgiac = `vec3 vkBe(vec3 q, vec3 n){ vec2 p = q.xz * 1.15, r = vec2(1.0, 1.732), a = mod(p, r) - r * 0.5, b = mod(p - r * 0.5, r) - r * 0.5, g = dot(a, a) < dot(b, b) ? a : b, id = p - g; float k = vkFar(p * 2.0); vec2 c = abs(g); float e = 0.5 - max(c.x, dot(c, vec2(0.5, 0.866)));
  float nong = smoothstep(0.6, 0.9, vkNoise(q.xz * 0.5 + 3.0)); return mix(vec3(1.0), mix(mix(vec3(0.42), vec3(2.3, 0.95, 0.5), nong), vec3((0.8 + 0.36 * vkHash(floor(id * 2.0 + 0.5))) * (0.86 + 0.26 * vkNoise(q.xz * 5.0))), smoothstep(0.015, 0.07, e)), k); }`;
// sàn ván bến cảng
SURF.van = `vec3 vkBe(vec3 q, vec3 n){ vec2 u = vec2(q.x * 0.36, q.z * 2.5); float k = vkFar(u * 2.5), r = floor(u.y); u.x += vkHash(vec2(r, 4.0)); float f = fract(u.y), h = vkHash(vec2(floor(u.x), r)), g = vkNoise(vec2(q.x * 1.6 + h * 9.0, q.z * 22.0)); float e = min(min(f, 1.0 - f), min(fract(u.x), 1.0 - fract(u.x)) * 7.0);
  return mix(vec3(1.0), mix(vec3(0.95, 1.0, 1.06), vec3(1.06, 0.98, 0.9), h) * (0.8 + 0.24 * h) * (0.8 + 0.4 * g) * mix(0.42, 1.0, smoothstep(0.02, 0.11, e)), k); }`;
// bạch ngọc vuông khảm thoi vàng ở góc
SURF.ngoc = `vec3 vkBe(vec3 q, vec3 n){ vec2 u = q.xz * 0.8, f = fract(u), i = floor(u); float k = vkFar(u * 3.0), e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)); vec2 c = 0.5 - abs(f - 0.5); float t = c.x + c.y, v = vkNoise(q.xz * 1.1 + vkNoise(q.xz * 2.4) * 2.0);
  vec3 o = vec3(0.92 + 0.1 * vkHash(i)) * mix(vec3(0.86, 0.95, 0.96), vec3(1.0), smoothstep(0.02, 0.12, abs(v - 0.5))) * mix(0.66, 1.0, smoothstep(0.008, 0.035, e)); return mix(vec3(1.0), mix(vec3(0.94, 0.7, 0.32), o, smoothstep(0.17, 0.2, t)), k); }`;
// gạch sa thạch xen gốm xanh
SURF.kham = `vec3 vkBe(vec3 q, vec3 n){ vec2 u = q.xz * 1.05, f = fract(u) - 0.5, i = floor(u), c = abs(f); float k = vkFar(u * 3.0), h = vkHash(i), e = 0.5 - max(c.x, c.y), sao = min(max(c.x, c.y), (c.x + c.y) * 0.7071), o = step(0.5, fract((i.x + i.y) * 0.5) + 0.25);
  vec3 a = vec3(0.86 + 0.24 * h) * (0.9 + 0.2 * vkNoise(q.xz * 5.0)); a = mix(a, vec3(0.2, 0.72, 1.12) * (0.85 + 0.3 * h), o * smoothstep(0.24, 0.22, sao)); a = mix(a, vec3(1.08, 0.94, 0.7), o * smoothstep(0.1, 0.08, sao)); return mix(vec3(1.0), a * mix(0.55, 1.0, smoothstep(0.012, 0.05, e)), k); }`;

// ---------- tám ngôi làng: màu, vân và dáng ----------
// mai: dáng mái (cao, cong, hất góc, thu đầu hồi, võng, dày). den: kiểu đèn. dinh: màu gợi ý cho đình giữa làng (đỏ, mái, đá, vàng)
export const LANG = [
  { n: 'Tân Thủ Thôn', wall: 0xeadcba, wbe: 'vua', go: 0x8a5a34, cot: 0x9aa552, xa: 0x86924a, da: 0xb3ab98, mai: 0xc09a52, noc: 0x7f9048, mbe: 'rom', m: { h: 1.95, curve: -0.3, lift: 0, hip: 0.42, t: 0.42 }, san: 'lat', nen: 0xbdb196, dat: 0x8e7a4e, vai: [0x4f8f5a, 0xf0e4c0], hang: [0xe08a3a, 0x7ab84a, 0xd8503a, 0xe8c84a], den: 'tron', sang: 0xff9a4a, giay: 0xffd890, dinh: [0x8a9a4a, 0x8a7038, 0xb3ab98, 0xd9b25a] },
  { n: 'Phong Diệp Trấn', wall: 0xf0dfc0, wbe: 'vua', go: 0x4e2c20, cot: 0xa8352a, xa: 0xa8352a, da: 0xa79a8c, mai: 0x8a3426, noc: 0x33201e, mbe: 'ngoi', m: { h: 1.95, curve: 0.52, lift: 0.5, hip: 0 }, san: 'gach', nen: 0xb07a5c, dat: 0x8a5c38, vai: [0xd8622a, 0xf4d9a0], hang: [0xb8452a, 0xe0a03a, 0x8a3a2a, 0xd8803a], den: 'tron', sang: 0xff7a3a, giay: 0xffc870, dinh: [0xa8352a, 0x7a2e22, 0xa79a8c, 0xe6b058] },
  { n: 'Tuyết Nguyên Trấn', wall: 0x9a6a44, wbe: 'khuc', go: 0x5e3c28, cot: 0x6e4830, xa: 0x3f6480, da: 0x8d9aa8, mai: 0xe9f0f6, noc: 0xf6fafc, mbe: 'vua', m: { h: 3.0, curve: -0.12, lift: 0, hip: 0, t: 0.4 }, san: 'phien', nen: 0x93a2b2, dat: 0xc4d2e0, vai: [0x3a6a9a, 0xeef4f8], hang: [0x9ad0e8, 0xc85a4a, 0xe8eef2, 0x5a86b8], den: 'tron', sang: 0xffa850, giay: 0xffdf96, dinh: [0x3f6480, 0xdfe9f1, 0x8d9aa8, 0xc9d6e0] },
  { n: 'Hỏa Vân Trấn', wall: 0x6e5c58, wbe: 'da', go: 0x3a2826, cot: 0x443a3c, xa: 0xb0622e, da: 0x544a4c, mai: 0x4c3634, noc: 0xb0622e, mbe: 'ngoi', m: { h: 1.35, curve: 0.1, lift: 0, hip: 0.5, t: 0.3 }, san: 'lucgiac', nen: 0x6a5c5c, dat: 0x3e2e2c, vai: [0x8a2a1c, 0x2e2628], hang: [0xff8a3a, 0x8a8e98, 0xd8a23a, 0x6a6e78], den: 'lua', sang: 0xff6a1e, giay: 0xff8a30, dinh: [0x4a3a3a, 0x3e2c2c, 0x544a4c, 0xd07a34] },
  { n: 'Thủ Mộ Thôn', wall: 0x9c9a98, wbe: 'vua', go: 0x4c4648, cot: 0x5a5058, xa: 0x5e4a5e, da: 0x7f8590, mai: 0x4a4560, noc: 0x2c2838, mbe: 'ngoi', m: { h: 2.3, curve: 0.72, lift: 0.22, hip: 0.22, sag: 0.38 }, san: 'phien', nen: 0x8a8c94, dat: 0x4a4a52, vai: [0x5c5478, 0xa8a4b0], hang: [0xe8e4d8, 0x8a9ab8, 0xc8b070, 0xe8e4d8], den: 'ong', sang: 0xbfe6ff, giay: 0xa8d0d8, dinh: [0x5e4a5e, 0x3e3a54, 0x7f8590, 0x9ab0b8] },
  { n: 'Vân Cảng Trấn', wall: 0xf6f0e6, wbe: 'vua', go: 0xb08a5e, cot: 0xf0e9dc, xa: 0xd9b25a, da: 0xe6e2d8, mai: 0xb04a68, noc: 0xe2be68, mbe: 'ngoi', m: { h: 1.6, curve: 0.62, lift: 0.95, hip: 0.3 }, san: 'ngoc', nen: 0xd3cdbf, dat: 0xcfc4a4, vai: [0xe88aa8, 0xfdf6ec], hang: [0xf2b8d0, 0x9ad8e0, 0xf0d070, 0xc8a8e8], den: 'tron', sang: 0xffb884, giay: 0xffe4b0, dinh: [0xf0e9dc, 0xb04a68, 0xe6e2d8, 0xe6c068] },
  { n: 'Vọng Hải Trấn', wall: 0x5f9cb4, wbe: 'go', go: 0x9a7a58, cot: 0xa88a66, xa: 0xf0ece0, da: 0xa8a294, mai: 0xb4a272, noc: 0x8a744c, mbe: 'rom', m: { h: 2.3, curve: 0.2, lift: 0, hip: 0.2, t: 0.36 }, san: 'van', nen: 0xb89a72, dat: 0xe0cc98, vai: [0x2f86a8, 0xfaf4e4], hang: [0xf08a6a, 0x9ad0d8, 0xf4e8d0, 0xe8604a], den: 'tron', sang: 0xffc05a, giay: 0xffe8b0, dinh: [0x5f9cb4, 0x9a8656, 0xa8a294, 0xf0ece0] },
  { n: 'Đà Linh Trấn', wall: 0xdcae74, wbe: 'vua', go: 0x7a5232, cot: 0xc08a54, xa: 0x2f8f92, da: 0xc8a070, mai: 0xd09a5e, noc: 0x2f8f92, mbe: 'vua', phang: 1, m: { h: 0.9 }, san: 'kham', nen: 0xd8b07a, dat: 0xc4965a, vai: [0xc2452e, 0xf0c050], hang: [0xd8822e, 0x2f8f92, 0xa83a2a, 0xf0c860], den: 'kim', sang: 0xffb040, giay: 0xffc868, dinh: [0x2f8f92, 0xb87840, 0xc8a070, 0xe6c068] },
];
const LOAI = { bamboo: 0, maple: 1, pine: 2, dead: 3, grave: 4, cloud: 5, sea: 6 };

const K = new THREE.Color(), hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// mái: hai mặt dốc có độ cong, góc hất, đầu hồi thu vào hoặc võng nóc; sống mái song song trục x. Màu nằm trong đỉnh
function roofGeo(W, D, { h = 1.7, curve = 0.5, lift = 0, hip = 0, sag = 0, t = 0.24 }, col, gab, inset = 0.75) {
  const P = [], Cc = [], I = [], nx = lift || sag ? 6 : 4, nz = 4, c1 = new THREE.Color(col), c2 = new THREE.Color(gab ?? col), y = (u, a) => h * (1 - a) * (1 - curve * a) + lift * Math.abs(u) ** 3 * a * a - sag * (1 - u * u) * (1 - a);
  const v = (x, yy, z, c, k) => { P.push(x, yy, z); Cc.push(c.r * k, c.g * k, c.b * k); return P.length / 3 - 1; };
  const quad = (a, b, c, d, f) => f ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
  const X = (u, a) => u * (W / 2) * (1 - hip * (1 - a)) * (1 + lift * 0.06 * Math.abs(u) ** 3 * a * a), band = j => (j % 2 ? 0.9 : 1.06) - 0.1 * (1 - j / nz);
  for (const s of [-1, 1]) {
    const g = []; for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1; g.push([]); for (let j = 0; j <= nz; j++) { const a = j / nz; g[i].push(v(X(u, a), y(u, a), s * a * D / 2, c1, band(j))); } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad(g[i][j], g[i][j + 1], g[i + 1][j], g[i + 1][j + 1], s < 0);
    // diềm mái cho dày dặn
    for (let i = 0; i < nx; i++) { const e = [i, i + 1].map(k => { const u = k / nx * 2 - 1; return [v(X(u, 1), y(u, 1), s * D / 2, c1, 0.72), v(X(u, 1) * 0.985, y(u, 1) - t, s * (D / 2 - 0.1), c1, 0.55)]; }); quad(e[0][0], e[0][1], e[1][0], e[1][1], s < 0); }
  }
  for (const u of [-1, 1]) {
    for (let j = 0; j < nz; j++) {
      const [a, b] = [j / nz, (j + 1) / nz];
      if (hip) { const q = [a, b].map((k, e) => [-1, 1].map(s => v(X(u, k), y(u, k), s * k * D / 2, c1, band(j + e)))); quad(q[0][0], q[1][0], q[0][1], q[1][1], u > 0); }
      else {
        const x = u * (W / 2 - inset), q = [a, b].map(k => [-1, 1].map(s => v(x, y(0, k) - 0.05, s * k * D / 2, c2, 0.95))); quad(q[0][0], q[1][0], q[0][1], q[1][1], u > 0); // vách đầu hồi
        for (const s of [-1, 1]) { const e = [a, b].map(k => [v(X(u, k), y(u, k), s * k * D / 2, c1, 0.7), v(X(u, k), y(u, k) - t, s * k * D / 2, c1, 0.55)]); quad(e[0][0], e[0][1], e[1][0], e[1][1], u * s < 0); }
      }
    }
    if (hip) { const e = [-1, 1].map(s => [v(X(u, 1), y(u, 1), s * D / 2, c1, 0.72), v(X(u, 1) * 0.985, y(u, 1) - t, s * (D / 2 - 0.1), c1, 0.55)]); quad(e[0][0], e[0][1], e[1][0], e[1][1], u > 0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// vách nhà chia hàng: chân tường tối dần, vách gỗ tròn thì mỗi khúc một dải
function wallGeo(W, H, D, khuc) {
  const n = khuc ? Math.round(H * 3.08) * 2 : 3, g = new THREE.BoxGeometry(W, H, D, 1, n, 1), P = g.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const r = Math.round((P.getY(i) / H + 0.5) * n); c.fill(khuc ? (r % 2 ? 1.08 : 0.68) : [0.74, 0.97, 1.03, 0.9][r], i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// bạt sạp hàng: sọc hai màu, võng nhẹ, diềm răng cưa
function clothGeo(W, D, a, b, n = 6) {
  const P = [], C = [], ca = new THREE.Color(a), cb = new THREE.Color(b), y = (i, j) => 0.1 * Math.sin(i / n * Math.PI) + (0.5 - j / 2) * 0.55 - 0.12 * Math.sin(j / 2 * Math.PI);
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? cb : ca, x0 = (i / n - 0.5) * W, x1 = ((i + 1) / n - 0.5) * W, put = (k, ...v) => { P.push(...v); for (let q = 0; q < v.length / 3; q++) C.push(c.r * k, c.g * k, c.b * k); };
    for (let j = 0; j < 2; j++) { const z0 = (j / 2 - 0.5) * D, z1 = ((j + 1) / 2 - 0.5) * D; put(j ? 0.95 : 1.05, x0, y(i, j), z0, x0, y(i, j + 1), z1, x1, y(i + 1, j), z0, x1, y(i + 1, j), z0, x0, y(i, j + 1), z1, x1, y(i + 1, j + 1), z1); }
    put(0.8, x0, y(i, 2), D / 2, (x0 + x1) / 2, y(i, 2) - 0.3, D / 2 + 0.02, x1, y(i + 1, 2), D / 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// gộp theo vật liệu, màu từng khối ghi vào đỉnh: cả làng chỉ còn vài lưới
function fuse(root, y0) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), M4 = new THREE.Matrix4(), p = new THREE.Vector3(), out = []; let id = 0;
  root.traverse(o => { if (o.isMesh) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
  for (const [m, L] of by) {
    const G = L.map(o => o.geometry.index ? o.geometry.toNonIndexed() : o.geometry), n = G.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = m.map ? null : new Float32Array(n * 3), T = m.map ? new Float32Array(n * 2) : null; let i = 0;
    L.forEach((o, e) => {
      const g = G[e]; g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); const A = g.attributes, k = A.position.count, c = K.set(o.userData.c ?? 0xffffff), j = m.isMeshBasicMaterial ? 1 : 0.95 + 0.1 * hash(++id);
      P.set(A.position.array, i * 3); N.set(A.normal.array, i * 3); if (T) T.set(A.uv.array, i * 2);
      if (C) for (let q = 0; q < k; q++) { const s = m.isMeshBasicMaterial ? 1 : j * (0.8 + 0.2 * smooth(y0, y0 + 1.1, p.fromBufferAttribute(A.position, q).applyMatrix4(root.matrixWorld).y)), v = A.color; C[(i + q) * 3] = c.r * s * (v ? v.getX(q) : 1); C[(i + q) * 3 + 1] = c.g * s * (v ? v.getY(q) : 1); C[(i + q) * 3 + 2] = c.b * s * (v ? v.getZ(q) : 1); }
      i += k; if (g !== o.geometry) g.dispose(); o.geometry.dispose();
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (T) g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; out.push(o);
  }
  root.clear(); if (out.length) root.add(...out); return root;
}

// bảng chữ vẽ bằng canvas, chữ dài thì tự thu nhỏ
function signTex(txt) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2a1a12'; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = '#e6c068'; x.lineWidth = 8; x.strokeRect(8, 8, 496, 112);
  x.fillStyle = '#f2d27a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = 64; do x.font = `bold ${s}px "Noto Serif", serif`; while (x.measureText(txt).width > 452 && (s -= 2) > 30);
  x.fillText(txt, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildVillage(world, G, kind, heightAt, tmat) {
  const id = world.map?.qs ?? LOAI[kind] ?? 0, T = LANG[id], groundY = heightAt(0, 4), VC = { vertexColors: true };
  const M = { go: tmat(0xffffff, VC, { be: 'go' }), da: tmat(0xffffff, VC, { be: 'da' }), mem: tmat(0xffffff, { ...VC, side: THREE.DoubleSide }, { be: 'vai' }), sang: new THREE.MeshBasicMaterial(VC),
    mai: tmat(0xffffff, { ...VC, side: THREE.DoubleSide, forceSinglePass: true, transparent: true }, { be: T.mbe, gloss: T.mbe === 'ngoi' ? 0.25 : 0 }) };
  M.vach = M[T.wbe] || tmat(0xffffff, VC, { be: T.wbe });
  const V = new THREE.Group(); V.name = 'village'; G.add(V);
  // chi tiết nhỏ: chỉ hiện ở bậc Vừa và Cao
  const N = new THREE.Group(); N.name = 'village-chi-tiet'; G.add(N); world.anim.push({ o: N, f: o => { o.visible = U.uDet.value > 0; } });
  const put = (g, geo, m, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.userData.c = c; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), flat = (w, h) => new THREE.PlaneGeometry(w, h);
  const site = (x, z, yaw = 0, root = V) => { const g = new THREE.Group(); g.position.set(x, groundY, z); g.rotation.y = yaw; root.add(g); return g; };
  const DEN = 0x32241e, VANG = 0xd9b25a;
  const lantern = (g, x, y, z, s = 1) => {
    if (T.den === 'lua') { put(g, cyl(0.24 * s, 0.12 * s, 0.2 * s, 6), M.go, DEN, x, y - 0.22 * s, z); put(g, cone(0.17 * s, 0.5 * s, 5), M.sang, T.sang, x, y + 0.1 * s, z); put(g, cone(0.09 * s, 0.3 * s, 4), M.sang, 0xffd060, x, y + 0.05 * s, z + 0.09 * s); return; }
    if (T.den === 'ong') put(g, cyl(0.17 * s, 0.17 * s, 0.56 * s, 8), M.sang, T.sang, x, y, z); else if (T.den === 'kim') put(g, new THREE.OctahedronGeometry(0.26 * s), M.sang, T.sang, x, y, z).scale.y = 1.25; else put(g, ball(0.22 * s), M.sang, T.sang, x, y, z).scale.y = 1.25;
    for (const k of [-1, 1]) put(g, cyl(0.12 * s, 0.12 * s, 0.08 * s, 6), M.go, T.den === 'kim' ? VANG : DEN, x, y + k * 0.3 * s, z);
  };
  // va chạm: rải vòng tròn dọc các cạnh hình chữ nhật đã xoay
  const rects = [];
  const rectCollide = (cx, cz, w, d, yaw, pad = 0.2) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), r = 0.75;
    const pts = [];
    for (let x = -w / 2; x <= w / 2 + 1e-3; x += 1.1) { pts.push([x, -d / 2], [x, d / 2]); }
    for (let z = -d / 2; z <= d / 2 + 1e-3; z += 1.1) { pts.push([-w / 2, z], [w / 2, z]); }
    for (const [lx, lz] of pts) world.colliders.push({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c, r: r + pad });
    world.houses.push({ x: cx, z: cz, w: w + 1.4, d: d + 1.4, yaw }); rects.push([cx, cz, c, s, w / 2, d / 2]);
  };

  // ---------- nhà ----------
  let soNha = 0;
  const house = (x, z, yaw, W = 6, D = 4.6, Hw = 2.6, big = false) => {
    if (world.inPool(x, z, Math.max(W, D) / 2 + 1)) return;
    const n = soNha++, h = site(x, z, yaw), e = site(x, z, yaw, N), F = D / 2, top = 0.5 + Hw, wy = 0.4 + 1.55;
    if (id === 6) { put(h, box(W + 0.9, 0.14, D + 0.9), M.go, T.nen, 0, 0.36, 0); for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) put(h, cyl(0.13, 0.15, 0.5), M.go, 0x7a6048, sx * (W / 2 + 0.25), 0.15, sz * (F + 0.25)); } // sàn nhà trên cọc
    else put(h, box(W + 0.9, 0.4, D + 0.9), M.da, T.da, 0, 0.2, 0);
    put(h, box(1.9, 0.2, 0.7), id === 6 ? M.go : M.da, id === 6 ? T.nen : T.da, 0, 0.1, F + 0.75);
    put(h, wallGeo(W, Hw, D, T.wbe === 'khuc'), M.vach, T.wall, 0, 0.4 + Hw / 2, 0);
    // khung cột, xà
    if (id === 3) for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(h, cyl(0.26, 0.5, Hw, 4), M.da, 0x4c4244, sx * W / 2, 0.4 + Hw / 2, sz * F, 0, Math.PI / 4); // trụ ốp chân loe
    else if (id === 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { put(h, cyl(0.15, 0.15, 0.6, 5), M.go, T.wall, sx * (W / 2 + 0.12), 0.56 + i * 0.65, sz * (F - 0.08), 0, 0, Math.PI / 2); if (i < 3) put(h, cyl(0.15, 0.15, 0.6, 5), M.go, T.wall, sx * (W / 2 - 0.08), 0.88 + i * 0.65, sz * (F + 0.12), Math.PI / 2); } // đầu gỗ tròn gác chéo
    else if (id !== 7) for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(h, cyl(0.15, 0.17, Hw), M.go, id === 0 || id === 5 ? T.cot : T.go, sx * W / 2, 0.4 + Hw / 2, sz * F);
    if (id !== 7) { for (const sx of [-1, 1]) put(h, cyl(0.12, 0.14, Hw), M.go, id === 4 && sx > 0 ? T.go : T.cot, sx * 1.1, 0.4 + Hw / 2, F + 0.04); put(h, box(W + 0.2, 0.24, D + 0.2), M.go, id === 5 ? T.xa : T.go, 0, 0.35 + Hw, 0); put(h, box(W + 0.05, 0.16, D + 0.05), M.go, T.go, 0, 0.48, 0); }
    // cửa
    put(h, box(1.3, 2.0, 0.08), M.go, id === 7 ? T.xa : id === 6 ? 0xf0ece0 : 0x3a261a, 0, 1.4, F + 0.04); put(h, box(0.04, 1.9, 0.1), M.mem, VANG, 0, 1.4, F + 0.06); put(h, box(1.8, 0.2, 0.14), M.go, T.xa, 0, 2.5, F + 0.06);
    // cửa sổ: lò rèn khe hẹp, nhà đất khung vòm, còn lại song gỗ dán giấy
    const ww = id === 3 ? 0.34 : id === 7 ? 0.56 : 0.82, wh = id === 3 ? 1.0 : id === 7 ? 0.86 : 0.68, khung = id === 7 || id === 5 || id === 6 ? T.xa : T.go;
    for (const sx of [-1, 1]) {
      const wx = sx * (W / 2 - 1.15), bit = id === 4 && (n + (sx > 0 ? 1 : 0)) % 3 === 0;
      put(h, box(ww + 0.2, wh + 0.18, 0.07), M.go, khung, wx, wy, F + 0.04); if (!bit) put(h, flat(ww, wh), M.sang, T.giay, wx, wy, F + 0.085);
      if (bit) for (const k of [-1, 1]) put(h, box(1.2, 0.16, 0.05), M.go, 0x6a5a50, wx, wy + k * 0.18, F + 0.11, 0, 0, k * 0.16); // ván đóng chéo cửa sổ hỏng
      else if (id !== 3) { for (let i = -1; i <= 1; i += id === 7 ? 2 : 1) put(h, box(0.04, wh, 0.04), M.go, khung, wx + i * ww * (id === 7 ? 0.17 : 0.27), wy, F + 0.1); put(h, box(ww, 0.04, 0.04), M.go, khung, wx, wy, F + 0.1); }
      if (id === 7) put(h, new THREE.CircleGeometry(ww / 2 + 0.1, 8, 0, Math.PI), M.go, khung, wx, wy + wh / 2 + 0.06, F + 0.045);
      if (id === 6) for (const k of [-1, 1]) put(h, box(0.36, 0.84, 0.05), M.go, 0xf0ece0, wx + k * 0.7, wy, F + 0.05, 0, k * -0.12); // cánh chớp trắng
      put(h, box(0.07, wh + 0.1, ww + 0.1), M.go, khung, sx * (W / 2 + 0.03), wy, 0); put(h, flat(ww - 0.06, wh - 0.06), M.sang, T.giay, sx * (W / 2 + 0.075), wy, 0, 0, sx * Math.PI / 2);
    }
    for (const sx of [-1, 1]) lantern(h, sx * 1.1, 2.35, F + 0.36);
    // mái
    const RW = W + 1.6, RD = D + 1.9, R = { ...T.m }; if (big) R.h *= 1.2;
    const nocMai = (w, y, o = 0.34) => put(h, box(w, 0.28, o), M.mai, T.noc, 0, y, 0);
    if (T.phang) {
      // nhà đất nện: mái bằng có tường bao, đầu xà lộ ra, nhà cách nhà có vòm
      put(h, box(W + 0.5, 0.3, D + 0.5), M.mai, T.mai, 0, top, 0); for (const s of [-1, 1]) { put(h, box(W + 0.5, 0.5, 0.26), M.mai, T.mai, 0, top + 0.38, s * (F + 0.12)); put(h, box(0.26, 0.5, D), M.mai, T.mai, s * (W / 2 + 0.12), top + 0.38, 0); for (const k of [-1, 1]) put(h, cone(0.3, 0.6, 4), M.mai, T.wall, s * (W / 2 + 0.12), top + 0.9, k * (F + 0.12), 0, Math.PI / 4); }
      for (let i = 0; i < 5; i++) put(h, cyl(0.09, 0.09, 0.7, 5), M.go, T.go, (i - 2) * W * 0.2, top - 0.28, F + 0.2, Math.PI / 2);
      put(h, box(W + 0.54, 0.12, D + 0.54), M.go, T.xa, 0, top - 0.1, 0);
      if (big || n % 2) { const r = big ? 2.1 : 1.35; put(h, new THREE.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), M.mai, big ? T.noc : 0xe6c08a, big ? 0 : W * 0.16, top + 0.12, 0); put(h, cone(0.12, 0.8, 5), M.mai, VANG, big ? 0 : W * 0.16, top + r + 0.4, 0); }
      else { put(h, box(1.3, 1.7, 1.3), M.mai, T.wall, -W * 0.27, top + 0.9, -D * 0.2); for (const k of [-1, 1]) put(h, box(0.26, 0.9, 1.34), M.mai, 0x6a4428, -W * 0.27 + k * 0.3, top + 1.05, -D * 0.2); put(h, box(1.5, 0.16, 1.5), M.mai, T.noc, -W * 0.27, top + 1.8, -D * 0.2); } // tháp hứng gió
      const c = put(h, clothGeo(2.4, 1.4, ...T.vai), M.mem, 0xffffff, 0, 2.75, F + 0.72); c.rotation.x = 0.12;
    } else {
      const hut = R.hip, r = put(h, roofGeo(RW, RD, R, T.mai, id === 2 ? T.go : T.wall), M.mai, 0xffffff, 0, top, 0); if (id === 4) r.rotation.z = (hash(n, 3) - 0.5) * 0.09;
      const L = RW * (1 - hut), yr = top + R.h;
      if (T.m.sag) for (const s of [-1, 1]) put(h, box(L / 2 + 0.1, 0.26, 0.32), M.mai, T.noc, s * L * 0.25, yr - R.sag * 0.55, 0, 0, 0, s * R.sag * 1.05 / L * 2); // nóc võng
      else if (id === 0) { put(h, cyl(0.17, 0.17, L + 0.5, 6), M.mai, T.noc, 0, yr + 0.04, 0, 0, 0, Math.PI / 2); for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) put(h, cyl(0.06, 0.06, 1.0, 5), M.mai, T.noc, i * L * 0.4, yr + 0.1, s * 0.2, s * 0.7); } // nẹp tre giữ nóc rơm
      else nocMai(L - 0.3, yr + 0.02);
      if (id === 1 || id === 5) for (const s of [-1, 1]) { put(h, box(0.6, 0.22, 0.32), M.mai, T.noc, s * L / 2, yr + 0.2, 0, 0, 0, s * 0.55); if (id === 5) for (const k of [-1, 1]) put(h, cone(0.09, 0.62, 5), M.mai, VANG, s * RW / 2 * (1 + R.lift * 0.06), top + R.lift + 0.16, k * (RD / 2), k * 0.6, 0, -s * 0.6); }
      if (id === 5 || (id === 1 && (n % 2 || big)) || (big && id !== 2 && id !== 3)) { // tầng mái thứ hai
        const s = id === 1 && !big ? 0.62 : 0.6, hh = id === 1 ? 1.0 : 0.62, y2 = top + R.h * 0.62 + hh; put(h, box(W * s, hh + 0.5, D * s), M.mai, id === 5 || id === 1 ? T.wall : T.go, 0, y2 - hh / 2, 0); put(h, box(W * s * 0.8, 0.34, D * s + 0.04), M.sang, T.giay, 0, y2 - 0.28, 0);
        for (let i = -2; i <= 2; i++) put(h, box(0.08, hh, D * s + 0.1), M.mai, T.go, i * W * s * 0.2, y2 - hh / 2 + 0.1, 0);
        const Q = { ...R, h: R.h * 0.75, sag: R.sag ? 0.2 : 0 }; put(h, roofGeo(W * s + 1.5, D * s + 1.4, Q, T.mai, T.wall), M.mai, 0xffffff, 0, y2, 0); const L2 = (W * s + 1.5) * (1 - hut);
        put(h, box(L2, 0.26, 0.3), M.mai, T.noc, 0, y2 + Q.h - Q.sag * 0.6, 0); if (id === 5) put(h, ball(0.24), M.mai, VANG, 0, y2 + Q.h + 0.35, 0);
      }
      if (id === 2 || id === 3) { // ống khói: gạch đá, miệng lò còn đỏ
        const s = n % 2 ? 1 : -1, ch = id === 3 ? 3.4 : 2.9, cx = s * W * 0.3, cz = -D * 0.22; put(h, cyl(0.42, id === 3 ? 0.75 : 0.46, ch, 4), M.da, T.da, cx, top + ch / 2 - 0.2, cz, 0, Math.PI / 4); put(h, box(1.0, 0.2, 1.0), M.da, id === 2 ? T.mai : T.da, cx, top + ch - 0.2, cz); if (id === 3) put(h, box(0.5, 0.24, 0.5), M.sang, T.sang, cx, top + ch - 0.06, cz);
      }
      if (id === 3) for (const s of [-1, 1]) put(h, box(0.1, 0.12, D + 0.3), M.mem, T.xa, s * W * 0.3, 0.4 + Hw * 0.93, 0);
    }
    if (big) put(h, flat(2.4, 0.6), new THREE.MeshBasicMaterial({ map: signTex('Tàng Kinh Các') }), 0xffffff, 0, 0.4 + Hw - 0.35, F + (T.phang ? 0.62 : 0.16));
    trangTri(e, W, D, top, n, R);
    rectCollide(x, z, W + 0.6, D + 0.6, yaw);
    world.fades.push({ x, z, y: groundY + top, r: Math.max(W, D) / 2 + 1.2, mats: [M.mai], o: 1 });
  };
  // đồ lặt vặt quanh từng nhà (bậc Vừa và Cao)
  const trangTri = (e, W, D, top, n, R) => {
    const F = D / 2, r = k => hash(n * 7.3 + k, id + 1);
    if (id === 0) { // chum nước, dây ngô, dây ớt
      for (const [x, s] of [[W / 2 - 0.1, 1], [W / 2 + 0.55, 0.75]]) { put(e, ball(0.36 * s), M.mem, 0x8a5434, x, 0.36 * s, F + 0.95); put(e, cyl(0.24 * s, 0.2 * s, 0.14 * s, 8), M.mem, 0x6a3e26, x, 0.72 * s, F + 0.95); }
      for (const [x, c] of [[-1.75, 0xf0b83a], [1.75, 0xc8322a]]) for (let i = 0; i < 6; i++) put(e, cone(0.09, 0.26, 5), M.mem, c, x + (i % 2 ? 0.08 : -0.08), 2.55 - i * 0.17, F + 0.24, Math.PI, 0, (i % 2 ? 1 : -1) * 0.35);
    } else if (id === 1) { // lá phong rơi trên mái và trên thềm, thanh chống chéo
      for (let i = 0; i < 26; i++) { const a = 0.25 + r(i) * 0.7, s = r(i + 40) < 0.5 ? -1 : 1; put(e, new THREE.CircleGeometry(0.13 + r(i + 9) * 0.1, 5), M.mem, [0xe0602a, 0xf0a030, 0xc03a24][i % 3], (r(i + 80) - 0.5) * W, top + R.h * (1 - a) * (1 - R.curve * a) + 0.07, s * a * (D + 1.9) / 2, -Math.PI / 2 + s * 0.6, 0, r(i) * 6); }
      for (const s of [-1, 1]) put(e, box(0.1, 1.5, 0.06), M.go, T.go, s * (W / 2 - 0.35), 1.1, F + 0.03, 0, 0, s * 0.55);
    } else if (id === 2) { // băng nhũ, củi, đống tuyết
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const l = 0.22 + r(i + s) * 0.45; put(e, cone(0.06, l, 4), M.mem, 0xcfeaff, (i / 11 - 0.5) * (W + 1.3), top - 0.38 - l / 2, s * (D / 2 + 0.85), Math.PI); }
      for (let i = 0; i < 7; i++) put(e, cyl(0.13, 0.13, 0.9, 6), M.go, 0x8a5c3a, W / 2 - 0.6 + (i % 4) * 0.27 + (i > 3 ? 0.13 : 0), 0.55 + (i > 3 ? 0.23 : 0), F + 0.55, Math.PI / 2);
      for (const s of [-1, 1]) put(e, ball(0.8, 9, 5), M.mem, 0xf0f5fa, s * (W / 2 + 0.55), 0.02, F * 0.5 * s).scale.y = 0.42;
    } else if (id === 3) { // giá vũ khí, đống than hồng
      for (let i = 0; i < 3; i++) { put(e, box(0.09, 1.3, 0.03), M.mem, 0xb0b6c0, -W / 2 + 0.25 + i * 0.26, 1.15, F + 0.3, -0.12); put(e, box(0.24, 0.07, 0.07), M.mem, T.xa, -W / 2 + 0.25 + i * 0.26, 0.62, F + 0.36); }
      for (let i = 0; i < 7; i++) put(e, new THREE.DodecahedronGeometry(0.1 + r(i) * 0.09), i % 3 ? M.mem : M.sang, i % 3 ? 0x2a2426 : 0xff5a1a, W / 2 - 0.2 + r(i + 5) * 0.8, 0.13 + (i > 4 ? 0.2 : 0), F + 0.8 + r(i + 9) * 0.5);
    } else if (id === 4) { // bùa giấy, nến, tiền giấy rơi
      for (let i = 0; i < 4; i++) put(e, flat(0.2, 0.52), M.mem, i % 2 ? 0xe8d070 : 0xe0dcc8, [-0.38, 0.32, -1.9, 1.95][i], [1.75, 1.5, 2.2, 2.25][i], F + (i < 2 ? 0.13 : 0.12), 0, 0, (r(i) - 0.5) * 0.4);
      for (let i = 0; i < 5; i++) { const x = W / 2 - 0.2 + r(i) * 0.7, z = F + 0.75 + r(i + 3) * 0.45, l = 0.16 + r(i + 6) * 0.2; put(e, cyl(0.055, 0.065, l, 6), M.mem, 0xe8e2d0, x, l / 2, z); put(e, cone(0.035, 0.13, 4), M.sang, 0xc8f0ff, x, l + 0.07, z); }
      for (let i = 0; i < 6; i++) put(e, new THREE.CircleGeometry(0.1, 7), M.mem, 0xe4dfc8, (r(i + 20) - 0.5) * W, 0.06, F + 1.3 + r(i + 30) * 1.2, -Math.PI / 2);
    } else if (id === 5) { // chậu hoa, dải lụa
      for (const s of [-1, 1]) { put(e, cyl(0.3, 0.2, 0.42, 8), M.mem, 0x7ab0c0, s * 1.7, 0.6, F + 0.62); for (let i = 0; i < 5; i++) put(e, ball(0.15, 6, 4), M.mem, i % 2 ? 0xf6a8c4 : 0x6faa5a, s * 1.7 + Math.cos(i * 1.26) * 0.18, 0.92 + (i % 2) * 0.12, F + 0.62 + Math.sin(i * 1.26) * 0.18); put(e, flat(0.34, 1.5), M.mem, T.vai[0], s * (W / 2 - 0.25), 2.05, F + 0.22); put(e, flat(0.34, 0.1), M.mem, VANG, s * (W / 2 - 0.25), 1.35, F + 0.23); }
    } else if (id === 6) { // lưới phơi, phao, mái chèo
      const x = -W / 2 + 0.2; for (let i = 0; i < 6; i++) { put(e, box(0.025, 1.3, 0.02), M.mem, 0xe4d8b4, x - 0.45 + i * 0.18, 1.6, F + 0.2, 0, 0, 0.5); put(e, box(0.025, 1.3, 0.02), M.mem, 0xe4d8b4, x - 0.45 + i * 0.18, 1.6, F + 0.2, 0, 0, -0.5); }
      for (let i = 0; i < 5; i++) put(e, ball(0.12, 7, 5), M.mem, i % 2 ? 0xf6f0e0 : 0xe8603a, W / 2 - 0.3 + Math.sin(i) * 0.05, 2.5 - i * 0.24, F + 0.28);
      put(e, cyl(0.035, 0.035, 2.0, 5), M.go, 0xc8a878, W / 2 + 0.3, 1.1, F + 0.4, -0.15, 0, 0.12); put(e, box(0.22, 0.55, 0.04), M.go, 0xe8603a, W / 2 + 0.17, 2.1, F + 0.26, -0.15, 0, 0.12);
    } else { // bình gốm, thảm phơi
      for (let i = 0; i < 3; i++) { const s = 0.26 + r(i) * 0.14, xx = -W / 2 + 0.1 + i * 0.6; put(e, ball(s), M.mem, [0xa8542e, 0x2f8f92, 0xd8a860][i], xx, s, F + 0.95).scale.y = 1.2; put(e, cyl(s * 0.5, s * 0.36, s * 0.7, 7), M.mem, 0x8a4424, xx, s * 2.3, F + 0.95); }
      for (let i = 0; i < 5; i++) put(e, flat(0.24, 1.35), M.mem, [0xa83a2a, 0xf0c050, 0x2f8f92, 0xf0c050, 0xa83a2a][i], W / 2 - 1.15 + (i - 2) * 0.24, top + 0.02, F + 0.29);
    }
  };

  // ---------- cổng làng ----------
  const gate = (z) => {
    const g = site(0, z), PX = 2.7;
    for (const sx of [-1, 1]) {
      const x = sx * PX;
      if (id === 0) { for (const [a, b] of [[-0.15, -0.09], [0.15, -0.09], [0, 0.17]]) put(g, cyl(0.13, 0.15, 4.7, 6), M.go, T.cot, x + a, 2.35, b); for (const y of [0.9, 2.2, 3.4]) put(g, cyl(0.34, 0.34, 0.14, 7), M.go, 0x8a6a3a, x, y, 0); }
      else if (id === 2) { put(g, cyl(0.3, 0.36, 4.9, 8), M.go, T.cot, x, 2.45, 0); put(g, cone(0.42, 0.5, 8), M.mem, T.mai, x, 5.1, 0); }
      else if (id === 3) { put(g, cyl(0.34, 0.62, 4.3, 4), M.da, T.da, x, 2.15, 0, 0, Math.PI / 4); for (const y of [1.2, 3.4]) put(g, cyl(0.56 - y * 0.05, 0.6 - y * 0.05, 0.14, 4), M.mem, T.xa, x, y, 0, 0, Math.PI / 4); }
      else if (id === 4) { put(g, box(0.5, sx < 0 ? 4.7 : 4.2, 0.5), M.da, T.da, x, 2.2, 0, 0, 0, sx * -0.03); put(g, box(0.72, 0.2, 0.72), M.da, 0x6a707c, x, sx < 0 ? 4.6 : 4.35, 0); }
      else if (id === 5) { put(g, cyl(0.25, 0.28, 4.6, 10), M.da, T.cot, x, 2.3, 0); for (const y of [0.7, 3.4]) put(g, cyl(0.31, 0.31, 0.16, 10), M.mem, VANG, x, y, 0); }
      else if (id === 6) { put(g, cyl(0.2, 0.3, 5.2, 7), M.go, T.cot, x, 2.6, 0, 0, 0, sx * 0.05); for (let i = 0; i < 4; i++) put(g, cyl(0.31, 0.31, 0.09, 7), M.mem, 0xe8dcb8, x, 1.0 + i * 0.12, 0); }
      else if (id === 7) { put(g, cyl(0.52, 0.86, 4.6, 4), M.vach, T.wall, x, 2.3, 0, 0, Math.PI / 4); put(g, cyl(0.6, 0.6, 0.3, 4), M.mem, T.xa, x, 3.5, 0, 0, Math.PI / 4); }
      else put(g, cyl(0.26, 0.3, 4.6, 10), M.go, T.cot, x, 2.3, 0);
      if (id !== 7 && id !== 3) put(g, box(0.9, 0.5, 0.9), M.da, T.da, x, 0.25, 0);
      world.colliders.push({ x, z, r: 0.55 });
    }
    // phần trên của cổng tách riêng: camera lùi vào dưới xà thì ẩn đi cho khỏi che mắt
    const top = new THREE.Group(); top.position.copy(g.position); G.add(top); world.anim.push({ o: top, f: o => { const c = world.camPos; o.visible = !(c && Math.abs(c.x) < 5 && Math.abs(c.z - z) < 2.6 && c.y > groundY + 1.6); } });
    const mai = (W, D, y, x = 0, o = {}) => { const R = { ...T.m, h: T.m.h * 0.48, t: 0.18, lift: T.m.lift * 0.75, sag: 0, ...o }; put(top, roofGeo(W, D, R, T.mai, T.go, 0.3), M.mai, 0xffffff, x, y, 0); put(top, box(W * (1 - (R.hip || 0)) - 0.1, 0.2, 0.26), M.mai, T.noc, x, y + R.h + 0.03, 0); return y + R.h; };
    const xa = (w, y, h, d, c, m = M.go, rz = 0) => put(top, box(w, h, d), m, c, 0, y, 0, 0, 0, rz);
    if (id === 0) { for (const y of [3.62, 4.5]) put(top, cyl(0.13, 0.13, 7.2, 6), M.go, T.cot, 0, y, 0, 0, 0, Math.PI / 2); mai(7.4, 2.0, 4.62); }
    else if (id === 1) { xa(6.8, 3.7, 0.34, 0.4, T.xa); xa(7.2, 4.46, 0.26, 0.46, T.go); mai(5.0, 1.9, 5.0); xa(4.2, 4.78, 0.42, 0.3, T.xa); for (const s of [-1, 1]) mai(2.9, 1.7, 4.55, s * 3.1); }
    else if (id === 2) { put(top, cyl(0.2, 0.2, 7.0, 7), M.go, T.cot, 0, 3.62, 0, 0, 0, Math.PI / 2); put(top, cyl(0.2, 0.2, 6.4, 7), M.go, T.cot, 0, 4.55, 0, 0, 0, Math.PI / 2); mai(6.2, 2.0, 4.6, 0, { h: 1.7 }); for (const s of [-1, 1]) for (const k of [-1, 1]) put(top, cyl(0.09, 0.12, 2.9, 5), M.go, T.go, s * 3.05, 5.35, k * 0.5, -k * 0.52); }
    else if (id === 3) { xa(6.6, 3.75, 0.5, 0.6, T.da, M.da); xa(5.2, 4.5, 0.34, 0.5, T.xa, M.mem); for (let i = -2; i <= 2; i++) put(top, cone(0.2, i ? 0.7 : 1.1, 4), M.da, 0x443a3c, i * 1.05, i ? 5.0 : 5.2, 0); for (const s of [-1, 1]) lantern(top, s * PX, 4.62, 0, 2.1); }
    else if (id === 4) { xa(6.5, 3.68, 0.34, 0.42, T.da, M.da); xa(5.9, 4.5, 0.28, 0.4, 0x6a707c, M.da, -0.05); mai(5.2, 1.7, 4.65, -0.5, { h: 1.1 }); }
    else if (id === 5) { xa(6.9, 3.68, 0.3, 0.4, T.cot, M.da); xa(7.0, 4.46, 0.16, 0.46, VANG, M.mem); mai(8.0, 2.1, 4.56); xa(3.2, 5.45, 0.7, 0.5, T.cot, M.da); mai(5.0, 1.8, 5.75); put(top, ball(0.26), M.mem, VANG, 0, 6.85, 0); }
    else if (id === 6) { put(top, cyl(0.15, 0.19, 7.8, 6), M.go, T.go, 0, 3.66, 0, 0, 0, Math.PI / 2 + 0.02); put(top, cyl(0.15, 0.19, 7.0, 6), M.go, T.go, 0, 4.55, 0, 0, 0, Math.PI / 2 - 0.02); put(top, new THREE.TorusGeometry(0.72, 0.08, 5, 14), M.go, T.cot, 0, 5.4, 0); for (let i = 0; i < 4; i++) put(top, box(1.95, 0.08, 0.08), M.go, T.cot, 0, 5.4, 0, 0, 0, i * Math.PI / 4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(top, ball(0.13, 7, 5), M.mem, i % 2 ? 0xf6f0e0 : 0xe8603a, s * (1.75 + i * 0.2), 3.35 - Math.sin(i / 4 * Math.PI) * 0.3, 0.22); }
    else { xa(5.4, 4.05, 0.95, 0.7, T.wall, M.vach); xa(5.6, 4.62, 0.2, 0.8, T.xa, M.mem); for (let i = -3; i <= 3; i++) put(top, cone(0.3, 0.5, 4), M.vach, T.wall, i * 0.72, 4.95, 0, 0, Math.PI / 4); for (const s of [-1, 1]) { put(top, new THREE.SphereGeometry(0.62, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), M.mem, T.xa, s * PX, 4.58, 0); put(top, cone(0.08, 0.5, 5), M.mem, VANG, s * PX, 5.4, 0); put(top, box(0.8, 0.4, 0.62), M.vach, T.wall, s * 1.95, 3.45, 0, 0, 0, s * 0.75); } }
    const smat = new THREE.MeshBasicMaterial({ map: signTex(T.n) }), nghieng = id === 4 ? -0.05 : 0, sd = id === 7 ? 0.38 : id === 3 ? 0.32 : 0.24;
    for (const sz of [-1, 1]) put(top, flat(2.8, 0.7), smat, 0xffffff, 0, 4.08, sz * sd, 0, sz > 0 ? 0 : Math.PI, sz * nghieng); if (id !== 7) xa(2.9, 4.08, 0.76, sd * 2 - 0.04, 0x2a1a12, M.go, nghieng);
    if (id !== 3) for (const s of [-1, 1]) lantern(top, s * 1.6, 3.1, 0, 1.1); fuse(top, groundY - 9);
    // hàng rào hai bên cổng
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = sx * (3.6 + i * 1.15);
        if (id === 0) for (let k = 0; k < 3; k++) put(g, cyl(0.055, 0.06, 1.15 + hash(i, k) * 0.35, 5), M.go, T.cot, x + (k - 1) * 0.36, 0.6, 0);
        else if (id === 3) put(g, cyl(0.1, 0.24, 1.2, 4), M.da, T.da, x, 0.6, 0, 0, Math.PI / 4);
        else if (id === 5) { put(g, cyl(0.12, 0.14, 1.05, 6), M.da, T.cot, x, 0.52, 0); put(g, ball(0.15, 6, 5), M.mem, VANG, x, 1.12, 0); }
        else if (id === 7) put(g, box(1.16, i % 2 ? 0.95 : 1.2, 0.36), M.vach, T.wall, x, 0.5, 0);
        else { put(g, box(0.16, 1.2, 0.16), M.go, T.go, x, 0.6, 0, 0, 0, id === 4 ? (hash(i, sx) - 0.5) * 0.5 : 0); if (id === 2) put(g, box(0.26, 0.14, 0.26), M.mem, T.mai, x, 1.25, 0); }
        world.colliders.push({ x, z, r: 0.45 });
      }
      if (id === 6) for (let i = 0; i < 5; i++) for (const k of [-1, 1]) put(g, box(0.6, 0.07, 0.07), M.mem, 0xe8dcb8, sx * (4.17 + i * 1.15) + k * 0.28, 0.85, 0, 0, 0, k * 0.35); // dây thừng võng
      else if (id !== 7) for (const y of [0.45, 0.95]) if (id !== 4 || sx < 0 || y < 0.5) put(g, box(6.0, 0.1, 0.08), id === 5 ? M.da : M.go, id === 3 ? T.xa : id === 5 ? T.cot : id === 0 ? 0x8a6a3a : T.go, sx * 6.5, y, 0, 0, 0, id === 4 ? 0.03 : 0);
    }
  };

  // ---------- giếng, sạp hàng, đèn đường, thùng gỗ ----------
  const well = (x, z) => {
    const g = site(x, z), da = id === 7 ? T.wall : T.da;
    put(g, new THREE.TorusGeometry(0.97, 0.12, 5, 16), M.da, da, 0, 0.8, 0, Math.PI / 2); put(g, cyl(0.98, 1.06, 0.8, 16), M.da, da, 0, 0.4, 0); put(g, new THREE.CircleGeometry(0.87, 16), M.mem, id === 2 ? 0x9fd0e8 : id === 3 ? 0x5a2a1a : 0x1f4a6a, 0, 0.815, 0, -Math.PI / 2);
    for (const sx of [-1, 1]) put(g, box(0.12, 2.0, 0.12), M.go, T.go, sx * 0.95, 1.0, 0);
    put(g, cyl(0.06, 0.06, 2.0, 5), M.go, T.go, 0, 1.55, 0, 0, 0, Math.PI / 2); put(g, cyl(0.17, 0.13, 0.26, 7), M.go, T.cot, 0.1, 1.15, 0);
    if (T.phang) put(g, clothGeo(2.5, 1.8, ...T.vai), M.mem, 0xffffff, 0, 2.15, 0); else put(g, roofGeo(2.6, 1.8, { ...T.m, h: T.m.h * 0.42, lift: T.m.lift * 0.4, sag: 0, t: 0.14 }, T.mai, T.go, 0.3), M.mai, 0xffffff, 0, 1.95, 0);
    world.colliders.push({ x, z, r: 1.15 });
  };
  const stall = (x, z, yaw, k) => {
    const g = site(x, z, yaw), b = k ? [T.vai[1], T.vai[0]] : T.vai;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, cyl(0.055, 0.065, 2.2, 5), M.go, id === 0 || id === 6 ? T.cot : T.go, sx * 1.2, 1.1, sz * 0.7);
    put(g, box(2.3, 0.12, 1.3), M.go, T.go, 0, 0.85, 0); put(g, box(2.2, 0.75, 0.08), M.go, T.go, 0, 0.45, 0.62);
    put(g, clothGeo(2.9, 2.0, ...b), M.mem, 0xffffff, 0, 2.28, 0.02);
    // hàng hoá mỗi vùng một khác: rau quả, đồ rèn, vỏ ốc, gốm...
    for (let i = 0; i < 4; i++) { const c = T.hang[i], X = -0.82 + i * 0.54; if (id === 3) put(g, i % 2 ? box(0.4, 0.12, 0.18) : cyl(0.02, 0.17, 0.3, 5), M.mem, c, X, 1.0, 0.1); else if (id === 0 || id === 6) { put(g, cyl(0.24, 0.17, 0.14, 7), M.go, 0xb08a50, X, 0.98, 0.1); for (let j = 0; j < 3; j++) put(g, ball(0.11, 6, 4), M.mem, c, X + Math.cos(j * 2.1) * 0.1, 1.09, 0.1 + Math.sin(j * 2.1) * 0.1); } else { put(g, cyl(0.1, 0.16, 0.32, 7), M.mem, c, X, 1.07, 0.1); put(g, cyl(0.12, 0.08, 0.07, 6), M.mem, 0x6a4a34, X, 1.26, 0.1); } }
    put(g, flat(1.7, 0.5), M.mem, b[0], 0, 0.52, 0.67);
    world.colliders.push({ x, z, r: 1.35 }); world.camBlocks.push({ x, z, r: 1.75, h: groundY + 2.9 });
  };
  const lampPost = (x, z) => {
    const g = site(x, z), s = (x > 0 ? -1 : 1) * (Math.abs(x) > 4 ? -1 : 1); // tay đèn chìa vào phía đường, đôi ngoài sân thì chìa ra
    if (id === 4) { put(g, box(0.62, 0.2, 0.62), M.da, T.da, 0, 0.1, 0); put(g, cyl(0.14, 0.18, 1.0, 6), M.da, T.da, 0, 0.7, 0); put(g, box(0.5, 0.12, 0.5), M.da, T.da, 0, 1.25, 0); put(g, box(0.32, 0.34, 0.32), M.sang, T.sang, 0, 1.48, 0); put(g, cone(0.5, 0.4, 4), M.da, 0x6a707c, 0, 1.85, 0, 0, Math.PI / 4); } // đèn đá thấp
    else if (id === 3) { put(g, cyl(0.07, 0.2, 1.7, 5), M.go, DEN, 0, 0.85, 0); lantern(g, 0, 1.95, 0, 1.7); }
    else {
      put(g, cyl(0.07, 0.09, 3.0, 6), M.go, id === 0 || id === 5 || id === 6 ? T.cot : DEN, 0, 1.5, 0); put(g, box(0.7, 0.06, 0.06), M.go, id === 5 ? VANG : DEN, s * 0.3, 2.9, 0); lantern(g, s * 0.6, 2.5, 0, 1.1);
      if (id === 2) put(g, box(0.8, 0.1, 0.16), M.mem, T.mai, s * 0.28, 2.98, 0); if (id === 1 || id === 7) put(g, flat(0.42, 1.2), M.mem, T.vai[0], -s * 0.26, 2.2, 0);
    }
    world.colliders.push({ x, z, r: 0.3 });
  };
  const crates = (x, z) => {
    const g = site(x, z);
    put(g, box(0.8, 0.8, 0.8), M.go, T.go, 0, 0.4, 0); put(g, box(0.6, 0.6, 0.6), M.go, T.cot, 0.75, 0.3, 0.2, 0, 0.4); put(g, cyl(0.35, 0.3, 0.9, 10), M.go, 0x7a4a2a, -0.7, 0.45, 0.3); put(g, cyl(0.37, 0.37, 0.08, 10), M.mem, 0x4a4644, -0.7, 0.62, 0.3);
    world.colliders.push({ x, z, r: 1.0 });
  };

  // bố cục: hai dãy nhà hai bên đường, đại sảnh cuối làng, cổng làng phía nam
  house(-11.5, -4, Math.PI / 2);
  house(11.5, -4, -Math.PI / 2);
  house(-11.5, 5, Math.PI / 2, 5.4, 4.4);
  house(11.5, 5, -Math.PI / 2, 5.4, 4.4);
  house(-10, 16, Math.PI / 2 - 0.35, 5.6, 4.4);
  house(10, 16, -Math.PI / 2 + 0.35, 5.6, 4.4);
  house(0, 21.5, Math.PI, 9, 5.6, 3.1, true);
  gate(-12);
  well(-5.5, 1.5);
  stall(7.0, -7.2, -Math.PI / 2 + 0.2, 0);
  stall(-7.0, -8.6, Math.PI / 2 - 0.2, 1);
  const LP = [[-2.4, -10], [2.4, -10], [-5.3, -0.9], [5.3, -0.4], [-2.6, 15], [2.6, 15]]; // đôi đèn giữa đứng ngoài mép sân: máy quay lúc hồi sinh ở quanh (0, 2)
  for (const [x, z] of LP) lampPost(x, z);
  crates(7.8, 1.5); crates(-7.6, 10.5);

  let san;
  // ---------- sân và đường: một lưới, mép tan dần vào đất, lối mòn vào từng nhà ----------
  { const S = 0.64, P = [], C = [], A = [], I = [], nen = new THREE.Color(T.nen), am = new THREE.Color(T.sang), vuong = id === 1 || id === 5 || id === 7;
    const wob = (x, z) => (Math.sin(x * 1.7 + z * 0.9) + Math.sin(z * 2.3 - x * 0.7 + id) + Math.sin(x * 4.1 + z * 3.3)) * 0.13;
    const da = (x, z) => { const q = Math.abs(x), w = Math.abs(z + 4), sq = vuong ? Math.pow(q ** 5 + w ** 5, 0.2) - 4.35 : Math.hypot(q, w) - 4.6; return Math.min(sq, Math.max(q - 1.65, -13.2 - z, z - 21)); };
    const nha = (x, z) => { let d = 9; for (const [cx, cz, c, s, w, e] of rects) { const X = x - cx, Z = z - cz, a = X * c - Z * s, b = X * s + Z * c; d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a) - w), Math.max(0, Math.abs(b) - e)), b > 0 ? Math.max(Math.abs(a) - 0.5, b - 9 + e) + 0.25 : 9); } return d; };
    const at = (x, z) => { const d = da(x, z), w = id === 6 ? 0 : wob(x, z), p = 1 - smooth(-0.3, 0.55, d + w); return [p, Math.max(0.85 * (1 - smooth(0.2, 1.5, d + w)), 0.62 * (1 - smooth(0.05, 1.15, nha(x, z) + w)))]; };
    const gach = { lat: (i, j) => 0.84 + 0.3 * hash(i, j), gach: (i, j) => (j % 2 ? 0.9 : 1.02) + 0.16 * hash(i, j) - 0.08, phien: (i, j) => 0.84 + 0.28 * hash(i >> 1, j), lucgiac: (i, j) => 0.78 + 0.4 * hash(i, j), van: (i, j) => 0.8 + 0.34 * hash(j, i >> 2), ngoc: (i, j) => (i + j) % 2 ? 0.93 : 1.03, kham: (i, j) => (i + j) % 2 ? 0.84 : 1.06 }[T.san];
    const lech = id === 5 || id === 6 || id === 7 ? 0 : 0.2;
    for (let i = 0; i < 52; i++) for (let j = 0; j < 63; j++) {
      const v = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => { const u = i + a, w = j + b, x = (u - 26 + (hash(u, w) - 0.5) * lech) * S, z = -14.2 + (w + (hash(w, u + 5) - 0.5) * lech) * S; return [x, z, ...at(x, z)]; });
      if (v.every(q => q[2] < 0.01 && q[3] < 0.01)) continue;
      const k = P.length / 3, t = gach(i, j); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      v.forEach(([x, z, p, d], e) => { let g = 0; for (const [a, b] of LP) g = Math.max(g, 1 - Math.hypot(x - a, z - b) / 3.2); g *= id === 4 ? 0.5 : id === 3 ? 0.3 : 0.12; P.push(x, 0.035, z); C.push(nen.r + (am.r - nen.r) * g, nen.g + (am.g - nen.g) * g, nen.b + (am.b - nen.b) * g); A.push(t * (e ? 1.02 : 0.9), p, d); });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
    const m = tmat(0xffffff, { ...VC, transparent: true, depthWrite: false }, { be: T.san }), va = m.onBeforeCompile, uDat = { value: new THREE.Color(T.dat) };
    // aG: sắc từng viên (bậc Thấp dùng thay vân), độ phủ đá lát, độ phủ đất nện
    m.onBeforeCompile = s => {
      va(s); s.uniforms.uDat = uDat;
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aG; varying vec3 vG;\nvoid main() {\nvG = aG;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vG; uniform vec3 uDat;\nvoid main() {').replace('if (uDet > 0.0) diffuseColor.rgb *= vkBe(vkBQ, normalize(vkBN));', `{ float p = vG.y, d = vG.z; vec3 dat = uDat, lat = diffuseColor.rgb;
        if (uDet > 0.0) { float a = vkNoise(vkBQ.xz * 1.9), b = vkNoise(vkBQ.xz * 6.3); if (p > 0.0) { p = p > 0.995 ? 1.0 : smoothstep(0.36, 0.6, p + (a - 0.5) * 0.5 + (b - 0.5) * 0.3); lat *= vkBe(vkBQ, vec3(0.0, 1.0, 0.0)); } d *= 0.55 + 0.9 * a * (0.6 + 0.8 * b); dat *= 0.85 + 0.3 * b; } else lat *= vG.x;
        diffuseColor.rgb = mix(dat, lat, p); diffuseColor.a = max(p, min(d, 1.0)); }`);
    };
    m.customProgramCacheKey = () => 'vksan' + T.san;
    const o = new THREE.Mesh(g, m); o.name = 'village-san'; o.position.y = groundY; o.receiveShadow = true; o.renderOrder = -1; san = o;
  }

  // Tụ Linh Đài: giữa đình làng, bồ đoàn trong vòng linh thạch; ngồi thiền ở đây nhanh hơn
  const A = site(0, 10); A.position.y += 0.6;
  put(A, cyl(2.5, 2.55, 0.05, 28), M.mem, 0xe2dccb, 0, 0.02, 0); put(A, cyl(1.15, 1.2, 0.05, 24), M.mem, 0x5fb8a4, 0, 0.045, 0); put(A, cyl(0.52, 0.58, 0.1, 16), M.mem, 0xc89a4a, 0, 0.11, 0);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; put(A, new THREE.OctahedronGeometry(0.13), M.sang, 0x8ff0da, Math.cos(a) * 2.2, 0.2, Math.sin(a) * 2.2).scale.y = 1.3; }
  world.altar = { x: 0, z: 10, r: 3.1 };
  fuse(V, groundY); V.add(san); // vài trăm khối rời -> sáu, bảy lưới
  fuse(N, groundY); for (const o of N.children) o.castShadow = false;
  buildNpcs(world, G, heightAt);
  return V;
}
