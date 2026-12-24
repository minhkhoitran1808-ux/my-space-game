// Vân Kiếm Lục — cây cối kiểu tranh vẽ: tán ghép từ thẻ lá, pháp tuyến hình cầu nên cả khối lá sáng tối mềm như một.
// Mỗi loại cây là một hình duy nhất (thân + lá chung một chất liệu) để mỗi ô đất chỉ tốn một lệnh vẽ.
import * as THREE from 'three';
import { patch } from './look.js';

export const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- ảnh lá: 4 ô (chùm lá tròn, chùm lá trúc, chùm lá kim, mảng đặc cho thân & lõi) ----------
let tex;
function leafTex() {
  if (tex) return tex;
  const N = 512, H = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), r = rng(5);
  const leaf = (cx, cy, a, L, W, g) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.42, -W, L, 0); x.quadraticCurveTo(L * 0.42, W, 0, 0); x.fill(); x.restore(); };
  const cell = (i, j, f) => { x.save(); x.beginPath(); x.rect(i * H, j * H, H, H); x.clip(); x.translate(i * H + H / 2, j * H + H / 2); f(); x.restore(); };
  cell(0, 0, () => { for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 17 - ring * 3; i++) { const a = i / (17 - ring * 3) * 6.283 + r() * 0.5, d = 66 - ring * 19 + r() * 12; leaf(Math.cos(a) * d, Math.sin(a) * d, a + (r() - 0.5) * 1.3, 48 + r() * 12, 15 + r() * 5, 176 + ring * 20 + r() * 24); } });
  cell(1, 0, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * 46; leaf(Math.cos(a) * d, Math.sin(a) * d, a + (r() - 0.5) * 0.9, 62 + r() * 24, 7.5 + r() * 3, 180 + i * 2.8); } });
  cell(0, 1, () => { for (let i = 0; i < 74; i++) { const a = r() * 6.283, d = r() * 62; leaf(Math.cos(a) * d, Math.sin(a) * d * 0.8, a + (r() - 0.5) * 0.7, 40 + r() * 16, 4.4, 172 + i); } });
  x.fillStyle = '#fff'; x.fillRect(H, H, H, H);
  const d = x.getImageData(0, 0, N, N).data, o = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3], g = a > 8 ? d[i] : 205; o[i] = o[i + 1] = o[i + 2] = g; o[i + 3] = a; } // chỗ trong suốt vẫn mang màu lá để mép không bị viền đen
  tex = new THREE.DataTexture(o, N, N); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  return tex;
}
const CELL = { round: [0, 0], bamboo: [0.5, 0], pine: [0, 0.5] }, SOLID_L = [0.62, 0.75], SOLID_T = [0.9, 0.75]; // u > 0.8: thân gỗ, không nhuộm màu lá

// ---------- ghép hình ----------
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.j = []; }
  // hình có sẵn → thêm vào với màu và (tuỳ chọn) pháp tuyến lại theo tâm
  add(g, col, uv, cen, shade) {
    const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, v = V(), c = new THREE.Color(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); this.p.push(v.x, v.y, v.z); const s = shade ? shade(v) : 1;
      if (cen) { v.sub(cen).normalize(); this.n.push(v.x, v.y, v.z); } else this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.u.push(uv[0], uv[1]); this.c.push(c.r * s, c.g * s, c.b * s);
    }
    if (g.index) for (const k of g.index.array) this.i.push(b + k); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
    g.dispose();
  }
  limb(a, b, r0, r1, col, seg = 6) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); this.add(g, col, SOLID_T); }
  card(p, dir, size, roll, cell, nor, s, flat = 0) {
    const f = dir.clone(); if (flat) f.lerp(V(0, 1, 0), flat).normalize(); const t = V(0, 1, 0); if (Math.abs(f.y) > 0.95) t.set(1, 0, 0);
    const a = t.cross(f).normalize(), b = f.clone().cross(a), cr = Math.cos(roll) * size, sr = Math.sin(roll) * size, k = this.p.length / 3;
    for (const [X, Y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const l = X * cr - Y * sr, m = X * sr + Y * cr; this.p.push(p.x + a.x * l + b.x * m, p.y + a.y * l + b.y * m, p.z + a.z * l + b.z * m); this.n.push(nor.x, nor.y, nor.z);
      this.u.push(cell[0] + 0.25 + X * 0.245, cell[1] + 0.25 + Y * 0.245); this.c.push(s, s, s);
    }
    this.j.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // khối lá: lõi đặc hơi tối + thẻ lá phủ mặt ngoài
  puff(b, cen, n, size, cell, r, o = {}) {
    const lo = o.lo ?? 0.6, hi = o.hi ?? 1.1, y0 = o.y0, y1 = o.y1, sh = y => { const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); return lo + (hi - lo) * t * t * (3 - 2 * t); };
    const g = new THREE.IcosahedronGeometry(1, 1); g.scale(b[3] * 0.84, b[4] * 0.84, b[3] * 0.84); g.translate(b[0], b[1], b[2]); this.add(g, 0xffffff, SOLID_L, cen, v => sh(v.y) * (o.core ?? 0.78));
    if (!n) return; const c = V(b[0], b[1], b[2]), d = V(), p = V(), nn = V();
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 1.7, a = i * 2.39996 + r() * 0.6, q = Math.sqrt(Math.max(0, 1 - y * y)); d.set(Math.cos(a) * q, y, Math.sin(a) * q);
      p.set(c.x + d.x * b[3] * 0.9, c.y + d.y * b[4] * 0.9, c.z + d.z * b[3] * 0.9); nn.copy(p).sub(cen).normalize().lerp(d, 0.55).normalize();
      this.card(p, d.clone().add(V((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9)).normalize(), size * (0.8 + r() * 0.45), r() * 6.28, cell, nn, sh(p.y) * (0.93 + r() * 0.14), o.flat);
    }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i.concat(this.j)); g.userData.solid = this.i.length; g.computeBoundingSphere(); return g; } // phần đặc xếp trước, thẻ lá xếp sau
}
// near: có thẻ lá; far: khối lõi với ít thẻ lá to, đủ giữ viền lá khi nhìn xa
const KIND = {
  oak(B, near, r) {
    const T = 0x6b4a34, y0 = 3.1, y1 = 8.2, cen = V(0, 4.9, 0); B.limb(V(0, -0.4, 0), V(0.12, 2.1, 0.05), 0.42, 0.27, T, 7); B.limb(V(0.12, 2.1, 0.05), V(-0.1, 4.6, 0), 0.27, 0.16, T);
    B.limb(V(0.1, 2.5, 0), V(1.5, 4.2, 0.7), 0.15, 0.08, T, 5); B.limb(V(0.05, 2.8, 0), V(-1.4, 4.3, -0.8), 0.14, 0.07, T, 5); for (let i = 0; i < 3 && near; i++) { const a = i * 2.1 + 0.4; B.limb(V(Math.cos(a) * 0.75, -0.3, Math.sin(a) * 0.75), V(Math.cos(a) * 0.15, 0.75, Math.sin(a) * 0.15), 0.13, 0.13, T, 4); }
    for (const b of [[0, 6.2, 0, 2.05, 1.7], [1.6, 4.9, 0.8, 1.55, 1.2], [-1.6, 5.0, -0.7, 1.6, 1.25], [0.2, 4.8, -1.7, 1.45, 1.1], [-0.4, 4.7, 1.7, 1.5, 1.1]]) B.puff(b, cen, near ? Math.round(b[3] * b[3] * 7) : 9, near ? 0.95 : 1.5, CELL.round, r, { y0, y1, core: near ? 0.74 : 0.98 });
  },
  cherry(B, near, r) {
    const T = 0x5a3a36, y0 = 2.8, y1 = 6.4, cen = V(0, 3.6, 0); B.limb(V(0, -0.4, 0), V(0.35, 1.5, 0.1), 0.34, 0.22, T, 7); B.limb(V(0.35, 1.5, 0.1), V(1.4, 3.4, 0.4), 0.18, 0.08, T, 5); B.limb(V(0.3, 1.5, 0.1), V(-1.2, 3.5, -0.4), 0.18, 0.08, T, 5); B.limb(V(0.3, 1.6, 0.1), V(0.1, 4, -0.2), 0.15, 0.08, T, 5);
    for (const b of [[0.1, 5, 0, 1.6, 1.05], [1.7, 4.2, 0.6, 1.4, 0.85], [-1.7, 4.3, -0.5, 1.5, 0.9], [0.3, 4.1, -1.6, 1.25, 0.8], [-0.3, 4, 1.6, 1.3, 0.8]]) B.puff(b, cen, near ? Math.round(b[3] * b[3] * 9) : 9, near ? 0.72 : 1.15, CELL.round, r, { y0, y1, lo: 0.72, hi: 1.12, core: near ? 0.82 : 1 });
  },
  pine(B, near, r) { // tùng núi: tán xếp tầng như mây
    const T = 0x5c4232, y0 = 2.4, y1 = 9; B.limb(V(0, -0.5, 0), V(0.5, 2.6, 0.1), 0.36, 0.26, T, 7); B.limb(V(0.5, 2.6, 0.1), V(0.1, 5.6, 0), 0.26, 0.17, T); B.limb(V(0.1, 5.6, 0), V(0.4, 8, 0), 0.17, 0.08, T, 5);
    for (const [x, y, z, w, h] of [[1.8, 3.6, 0.4, 1.75, 0.5], [-1.6, 4.7, -0.3, 1.8, 0.52], [1.3, 6, -0.6, 1.5, 0.48], [-0.8, 7, 0.5, 1.35, 0.48], [0.4, 8.2, 0, 1.25, 0.55]]) { B.limb(V(0.2, y - 0.5, 0), V(x, y - 0.12, z), 0.1, 0.05, T, 4); B.puff([x, y, z, w, h], V(x, y - 1.2, z), near ? Math.round(w * w * 8) : 6, near ? 0.8 : 1.3, CELL.pine, r, { y0: y - 0.55, y1: y + 0.5, lo: 0.55, hi: 1.12, flat: 0.45, core: near ? 0.76 : 0.95 }); }
  },
  bamboo(B, near, r) { // khóm 6 thân, đốt trúc, lá rủ ở nửa trên
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + r(), d = 0.35 + r() * 0.95, x = Math.cos(a) * d, z = Math.sin(a) * d, H = 7.6 + r() * 3, lx = Math.cos(a) * (0.5 + r() * 0.8), lz = Math.sin(a) * (0.5 + r() * 0.8), at = t => V(x + lx * t * t, H * t, z + lz * t * t), n = near ? 5 : 2, tone = [0x9cc25e, 0x86b552, 0xb2cf72][k % 3];
      for (let i = 0; i < n; i++) { B.limb(at(i / n).add(V(0, i ? 0 : -0.4, 0)), at((i + 1) / n), 0.1 - i / n * 0.04, 0.095 - i / n * 0.045, new THREE.Color(tone).multiplyScalar(0.72 + i / n * 0.35), near ? 6 : 3); if (near && i) { const p = at(i / n), g = new THREE.CylinderGeometry(0.115, 0.115, 0.05, 6, 1, true); g.translate(p.x, p.y, p.z); B.add(g, 0xe4eeb0, SOLID_T); } }
      const m = near ? 11 : 4; for (let i = 0; i < m; i++) { const t = 0.5 + i / m * 0.52, p = at(t), an = i * 2.4 + k, rr = (1.15 - t) * 1.5 + 0.25; p.x += Math.cos(an) * rr; p.z += Math.sin(an) * rr; p.y += r() * 0.5; const n1 = V(Math.cos(an) * 0.6, 0.8, Math.sin(an) * 0.6).normalize(); B.card(p, V(Math.cos(an), 0.55 + r() * 0.5, Math.sin(an)).normalize(), (near ? 0.82 : 1.25) * (0.8 + r() * 0.4), r() * 6.28, CELL.bamboo, n1, 0.62 + t * 0.48); }
    }
  },
  tea(B, near, r) { B.puff([0, 0.3, 0, 0.72, 0.5], V(0, -0.5, 0), near ? 15 : 5, near ? 0.34 : 0.5, CELL.round, r, { y0: -0.1, y1: 0.8, lo: 0.6, hi: 1.15, core: near ? 0.78 : 1 }); }, // luống trà cắt tròn
  crown(B, near, r) { B.puff([0, 0, 0, 2.3, 1.55], V(0, -3, 0), near ? 46 : 12, near ? 1.15 : 1.9, CELL.round, r, { y0: -1.5, y1: 1.7, lo: 0.58, hi: 1.12, core: near ? 0.74 : 0.95 }); }, // một khối tán của Cổ Thụ
  fir(B, near, r) { // linh sam phủ tuyết: tầng tán nhọn dần, mỗi tầng đội một lớp tuyết
    const T = 0x4a3a34, n = 6; B.limb(V(0, -0.5, 0), V(0.05, 7.6, 0), 0.34, 0.08, T, near ? 7 : 5);
    for (let k = 0; k < n; k++) { const t = k / (n - 1), y = 1.7 + t * 5.6, w = 2.3 - t * 1.75, h = 2.5 - t * 0.7, seg = near ? 9 : 7, a0 = k * 0.9, tone = v => 0.42 + t * 0.2 + 0.2 * Math.max(0, v.y - y + 0.4);
      const jag = (g, q0, dy) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const a = Math.atan2(P.getZ(i), P.getX(i)), q = 1 + Math.sin(a * 3 + k * 2) * 0.13 + Math.sin(a * 5 + k) * 0.08; P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); P.setY(i, P.getY(i) - (q - 1) * q0 - dy); } g.rotateY(a0); g.computeVertexNormals(); return g; };
      const g = jag(new THREE.ConeGeometry(w * 0.88, h, seg, 1, true), 1.2, 0); g.translate(0, y + h * 0.36, 0); B.add(g, 0xffffff, SOLID_L, V(0, y - 1.4, 0), tone);
      const m = near ? Math.round(11 - t * 5) : 5; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + k * 0.7 + r() * 0.3, d = w * (0.72 + r() * 0.16), p = V(Math.cos(a) * d, y - h * 0.02 - r() * 0.12, Math.sin(a) * d); B.card(p, V(Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8).normalize(), (near ? 0.6 : 0.95) * (1.15 - t * 0.5), r() * 6.28, CELL.pine, V(Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7), 0.6 + t * 0.3 + r() * 0.14, 0.1); }
      if (near || k % 2 === 0 || k === n - 1) { const c = jag(new THREE.ConeGeometry(w * (near ? 0.62 : 0.7), h * 0.72, seg, 1, true), 2.6, 0); c.translate(0.02, y + h * 0.56, 0); B.add(c, 0xc9d8ec, SOLID_T, V(0, y - 1.2, 0)); } }
  },
  snowbush(B, near, r) { const cen = V(0, -0.2, 0); for (const b of [[0, 0.42, 0, 0.8, 0.6], [0.8, 0.3, 0.2, 0.55, 0.42], [-0.7, 0.32, -0.25, 0.6, 0.45]]) { B.puff(b, cen, near ? 9 : 4, near ? 0.42 : 0.7, CELL.pine, r, { y0: -0.1, y1: 1.2, lo: 0.55, core: 0.8 }); const g = new THREE.IcosahedronGeometry(1, 1); g.scale(b[3] * 0.86, b[4] * 0.55, b[3] * 0.86); g.translate(b[0], b[1] + b[4] * 0.52, b[2]); B.add(g, 0xc9d8ec, SOLID_T, V(b[0], b[1] - 0.6, b[2])); } },
  bush(B, near, r) { const cen = V(0, -0.2, 0); for (const b of [[0, 0.5, 0, 0.85, 0.7], [0.85, 0.35, 0.2, 0.6, 0.5], [-0.75, 0.38, -0.25, 0.65, 0.52]]) B.puff(b, cen, near ? Math.round(b[3] * b[3] * 24) : 7, near ? 0.5 : 0.8, CELL.round, r, { y0: -0.1, y1: 1.3, lo: 0.55, core: near ? 0.72 : 0.95 }); },
};
let mat, ramp; const cache = new Map();
// thang sáng tối mềm cho tán lá và mặt đất: hai mảng rõ nhưng ranh giới loang như màu nước
export function softRamp() { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([118, 118, 118, 255, 132, 132, 132, 255, 168, 168, 168, 255, 236, 236, 236, 255, 250, 250, 250, 255, 255, 255, 255, 255]), 6, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; } return ramp; }
export function leafMat() { return mat ||= them(patch(new THREE.MeshToonMaterial({ map: leafTex(), gradientMap: softRamp(), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }), { leaf: true, occl: true, wind: { amp: 0.017, world: true } })); }
// bậc Vừa và Cao: vỏ cây có rãnh dọc, tán lá ngả màu theo từng mảng nắng, tuyết trên cành ngả lam ở mặt khuất
function them(m) {
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('varying vec3 vkWP;', 'varying vec3 vkWP; uniform float uDet;').replace('#include <color_fragment>', `#include <color_fragment>
      if (uDet > 0.0) { vec3 q = vkWP; if (vMapUv.x > 0.8 && vMapUv.y > 0.5) { float l = dot(vColor.rgb, vec3(0.33)), k = smoothstep(42.0, 12.0, distance(cameraPosition, q) * (2.4 - 1.4 * uDet)); if (l < 0.22) { float r = vkNoise(vec2(q.x * 7.5 + q.y * 0.6, q.y * 1.1)) * 0.5 + vkNoise(vec2(q.z * 7.5 - q.y * 0.5, q.y * 1.2 + 3.0)) * 0.5; diffuseColor.rgb *= mix(1.0, 0.6 + 0.85 * smoothstep(0.28, 0.72, r), k); } }
        else { float a = vkNoise(q.xz * 0.42 + q.y * 0.3) * 0.6 + vkNoise(q.zy * 1.1 + q.x * 0.6) * 0.4; vec3 t = mix(vec3(0.84, 0.95, 0.98), vec3(1.14, 1.05, 0.86), smoothstep(0.3, 0.7, a)); diffuseColor.rgb *= diffuseColor.b > diffuseColor.g * 0.75 ? vec3(0.93 + 0.14 * a) * vec3(1.06, 1.0, 1.04) : t; } }`); };
  m.customProgramCacheKey = () => 'vkla2'; return m;
}
export function treeGeo(kind, near) { const k = kind + (near ? 1 : 0); if (!cache.has(k)) { const B = new Build(); KIND[kind](B, near, rng(kind.length * 31 + 7)); cache.set(k, B.geo()); } return cache.get(k); }

// ---------- rải theo ô đất: ngoài khung hình thì bỏ qua cả ô, xa thì đổi sang hình rút gọn ----------
export class Scatter {
  constructor(world, G, cell = 38) { this.w = world; this.G = G; this.s = cell; this.C = new Map(); this.L = []; }
  // list: [x, y, z, cỡ, xoay, màu]
  put(kind, list) { for (const a of list) { const k = kind + Math.floor(a[0] / this.s) + '_' + Math.floor(a[2] / this.s); (this.C.get(k) || this.C.set(k, { kind, l: [] }).get(k)).l.push(a); } }
  finish() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color();
    for (const { kind, l } of this.C.values()) {
      const near = new THREE.InstancedMesh(treeGeo(kind, true), leafMat(), l.length); let X = 0, Z = 0;
      l.forEach((a, i) => { near.setMatrixAt(i, m.compose(V(a[0], a[1], a[2]), q.setFromAxisAngle(up, a[4]), V(a[3], a[3] * (a[6] || 1), a[3]))); near.setColorAt(i, c.set(a[5])); X += a[0]; Z += a[2]; });
      const far = new THREE.InstancedMesh(treeGeo(kind, false), leafMat(), l.length); far.instanceMatrix = near.instanceMatrix; far.instanceColor = near.instanceColor;
      near.castShadow = true; near.onBeforeShadow = (R, o, c, s, g) => { if (this.w.q !== 'high') g.drawRange.count = g.userData.solid; }; near.onAfterShadow = (R, o, c, s, g) => { g.drawRange.count = Infinity; }; // máy vừa: chỉ thân và lõi tán đổ bóng
      far.visible = false; for (const o of [near, far]) { o.userData.keep = true; if (l.length) o.userData.tree = { kind, near: o === near }; this.G.add(o); }
      this.L.push({ near, far, x: X / l.length, z: Z / l.length, k: kind === 'bush' || kind === 'snowbush' || kind === 'tea' ? 0.62 : 1 });
    }
    this.C.clear(); this.w.anim.push({ o: this, f: (s, t, dt, c) => s.lod(c, dt) }); return this;
  }
  lod(c, dt) {
    if ((this.t = (this.t || 0) - dt) > 0) return; this.t = 0.25; const R = { high: 60, med: 38, low: 22, ultra: 0 }[this.w.q || 'high'];
    for (const o of this.L) { const d = Math.hypot(o.x - c.x, o.z - c.z), n = d < (R + (o.near.visible ? 4 : 0)) * o.k; o.near.visible = n; o.far.visible = !n && !(o.k < 1 && d > 95); }
  }
}
