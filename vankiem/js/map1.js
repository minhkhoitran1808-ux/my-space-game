// Vân Kiếm Lục — map 1: Thanh Vân Cốc. Thung lũng dài từ thôn (nam) lên hang gấu (bắc), suối Thanh Khê chảy xuyên qua.
// Địa hình nướng một lần ra lưới ô; mặt đất, cỏ và nước đọc cùng một bộ dữ liệu nên khớp nhau tuyệt đối.
import * as THREE from 'three';
import { gradMap } from './models.js';
import { patch, SURF, U, NOISE, CLOUDS, NEAR } from './look.js';
import { buildVillage } from './village.js';
import { mergeByMat } from './npc.js';
import { Scatter, rng, softRamp } from './foliage.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hsh(X, Y) * (1 - u) + hsh(X + 1, Y) * u) * (1 - v) + (hsh(X, Y + 1) * (1 - u) + hsh(X + 1, Y + 1) * u) * v; };
export const fbm = (x, y) => vn(x, y) * 0.53 + vn(x * 2, y * 2) * 0.27 + vn(x * 4, y * 4) * 0.13 + vn(x * 8, y * 8) * 0.07;
export const tm = (c, o = {}, fx) => patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), fx);
// ---------- chất liệu cảnh cho vùng 1 đến 4: chỉ chạy ở bậc Vừa và Cao (uDet) ----------
SURF.tang ||= `vec3 vkBe(vec3 q, vec3 n){ float k = smoothstep(60.0, 18.0, distance(cameraPosition, q) * (2.4 - 1.4 * uDet)); vec2 u = vkFace(q, n), a = vec2(q.x + q.z * 0.6, q.y * 1.5 + q.z * 0.5), b = vec2(q.z - q.x * 0.4, q.y * 1.7 - q.x * 0.4);
    float g = vkNoise(a * 0.9) * 0.5 + vkNoise(b * 1.1 + 4.0) * 0.5, f = vkNoise(a * 4.3) * 0.5 + vkNoise(b * 5.1) * 0.5; u = u * 0.62 + (g - 0.5) * 0.5; vec2 i = floor(u), r = fract(u), id = i, o1 = vec2(0.0); float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 h = vec2(float(x), float(y)), o = h + vec2(vkHash(i + h), vkHash(i + h + 31.7)) * 0.8 + 0.1 - r; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; id = i + h; o1 = o; } else d2 = min(d2, d); }
    float e = sqrt(d2) - sqrt(d1), m = smoothstep(0.45, 0.62, vkNoise(u * 1.7 + 8.0)), c = (0.86 + 0.24 * smoothstep(0.32, 0.68, g)) * (0.92 + 0.16 * vkHash(id)) + (f - 0.5) * 0.18 - o1.y * 0.1; c *= 1.0 - 0.45 * m * smoothstep(0.05, 0.01, e); c += 0.12 * m * smoothstep(0.13, 0.06, e) * step(o1.y, 0.0); return mix(vec3(1.0), vec3(c, c * 0.995, c * 1.01), k); }`; // đá tảng: mặt đẽo loang màu, vết nứt gãy góc đứt quãng
SURF.vo ||= `vec3 vkBe(vec3 q, vec3 n){ float k = smoothstep(45.0, 12.0, distance(cameraPosition, q) * (2.4 - 1.4 * uDet)), r = vkNoise(vec2(q.x * 5.2 + q.y * 0.5, q.y * 0.8)) * 0.5 + vkNoise(vec2(q.z * 5.2 - q.y * 0.4, q.y * 0.9 + 3.0)) * 0.5; return vec3(mix(1.0, 0.62 + 0.75 * smoothstep(0.28, 0.72, r), k)); }`; // vỏ cây rãnh dọc
export const CANH = `
float vkNear2(sampler2D t, vec2 p, float y){ if (uDet <= 0.0) return 1.0; float k = smoothstep(34.0, 6.0, distance(cameraPosition, vec3(p.x, y, p.y)) * (2.4 - 1.4 * uDet)); if (k <= 0.0) return 1.0; // hai lưới nhiễu xoay lệch nhau nên không lộ vân dệt
  vec2 a = mat2(0.82, 0.57, -0.57, 0.82) * p, b = mat2(0.34, -0.94, 0.94, 0.34) * p, l = vec2(-0.62, 0.48) * 0.16, la = mat2(0.82, 0.57, -0.57, 0.82) * l, lb = mat2(0.34, -0.94, 0.94, 0.34) * l;
  float r = texture2D(t, a * 0.083).b - texture2D(t, (a + la) * 0.083).b + (texture2D(t, b * 0.147 + 0.3).b - texture2D(t, (b + lb * 0.6) * 0.147 + 0.3).b) * 0.8, g = texture2D(t, b * 0.31).a + texture2D(t, a * 0.27 + 0.6).a - 1.0; return 1.0 + k * (clamp(r, -0.13, 0.13) + g * 0.1); }
// sỏi: x là mức che, y là sáng tối
vec2 vkSoi(vec2 p, float s, float n){ vec2 u = p / s, i = floor(u), f = fract(u) - 0.5; float h = vkHash(i + 3.7); if (h > n) return vec2(0.0, 1.0); vec2 o = (vec2(vkHash(i + 11.0), vkHash(i + 23.0)) - 0.5) * 0.4; f -= o; float a = h * 40.0; f = mat2(cos(a), sin(a), -sin(a), cos(a)) * f; f.y *= 1.35; float r = 0.12 + 0.15 * vkHash(i + 41.0), d = length(f), m = smoothstep(r, r - 0.05, d); return vec2(max(m, smoothstep(r + 0.07, r, d) * 0.45), mix(0.72, 0.92 + 0.26 * vkHash(i + 7.0) - 0.28 * smoothstep(0.3, 1.0, d / r), m)); }
// lá rụng: rgb là màu, a là mức che
vec4 vkLa(vec2 p, float s, float n){ vec2 u = p / s, i = floor(u), f = fract(u) - 0.5; float h = vkHash(i + 1.3); if (h > n) return vec4(0.0); f -= (vec2(vkHash(i + 13.0), vkHash(i + 29.0)) - 0.5) * 0.36; float a = vkHash(i + 5.0) * 6.283; f = mat2(cos(a), sin(a), -sin(a), cos(a)) * f; float w = 0.13 * (1.0 - pow(abs(f.x) / 0.27, 1.6)), m = smoothstep(w, w - 0.045, abs(f.y)) * step(abs(f.x), 0.27); float t = vkHash(i + 17.0); vec3 c = t < 0.4 ? vec3(0.62, 0.09, 0.035) : t < 0.75 ? vec3(0.8, 0.27, 0.05) : vec3(0.78, 0.5, 0.1); return vec4(c * (0.8 + 0.3 * step(0.0, f.y)), m); }
// vách đá: khối lớn đẽo mặt, cạnh trên hứng sáng, khe tối; lớp trầm tích chạy ngang
float vkVach(sampler2D t, vec3 P, vec3 N, vec2 sz){ float d = distance(cameraPosition, P) * (2.4 - 1.4 * uDet), k = smoothstep(150.0, 50.0, d); if (k <= 0.0) return 1.0; vec2 q = vec2(abs(N.x) > abs(N.z) ? P.z : P.x, P.y); vec4 w = texture2D(t, q * 0.0065 + 0.2); q += (w.rg - 0.5) * vec2(4.0, 3.0);
  vec2 u = q / sz, i = floor(u), f = fract(u), c = vec2(0.0), id = i; float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = g + vec2(vkHash(i + g), vkHash(i + g + 57.0)) * 0.8 + 0.1 - f; float e = dot(o, o); if (e < a) { b = a; a = e; c = o; id = i + g; } else b = min(b, e); }
  float e = sqrt(b) - sqrt(a), h = vkHash(id + 9.0), v = 0.84 + 0.3 * h - c.y * 0.36 - c.x * (h - 0.5) * 0.5; v += 0.16 * smoothstep(0.16, 0.05, e) * step(c.y, 0.0); v *= 1.0 - (0.15 + 0.4 * smoothstep(0.42, 0.62, texture2D(t, q * 0.028 + 0.7).g)) * smoothstep(0.075, 0.012, e); float s = texture2D(t, vec2(q.x * 0.008, q.y * 0.075)).b; v *= 0.9 + 0.2 * smoothstep(0.42, 0.56, s) - 0.1 * smoothstep(0.03, 0.0, abs(s - 0.5)); v *= 0.9 + 0.2 * texture2D(t, q * 0.11).a; return mix(1.0, v, k); }`;
// cây cỏ nhỏ và vụn đá trang trí: chỉ vẽ ở bậc Vừa, Cao và trong tầm gần; bậc Thấp, Siêu nhẹ bỏ hẳn
export function nho(world, G, geo, mat, list, R = 46, cell = 42) {
  const K = new Map(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color(), L = []; for (const a of list) { const k = Math.floor(a[0] / cell) + '_' + Math.floor(a[2] / cell); (K.get(k) || K.set(k, []).get(k)).push(a); }
  for (const l of K.values()) { const o = new THREE.InstancedMesh(geo, mat, l.length); let x = 0, z = 0; l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromAxisAngle(up, a[4]), V(a[3], a[3], a[3]))); o.setColorAt(i, c.set(a[5] ?? 0xffffff)); x += a[0]; z += a[2]; }); o.receiveShadow = true; o.userData.lite0 = true; o.visible = false; o.computeBoundingSphere(); G.add(o); L.push({ o, x: x / l.length, z: z / l.length }); }
  world.anim.push({ o: L, f: (L, t, dt, p) => { const m = world.q === 'med' ? R * 0.6 : world.q === 'high' || !world.q ? R : 0; for (const e of L) e.o.visible = Math.hypot(e.x - p.x, e.z - p.z) < m; } });
}
// khóm lá: mỗi lá [hướng, độ ngả, cao, rộng, võng]; màu gốc sang ngọn
export function khom(leaves, c0, c1, extra = []) {
  const p = [], n = [], c = [], ix = [], A = new THREE.Color(c0), Z = new THREE.Color(c1), k = new THREE.Color(); for (const [a, lean, H, w, dr = 0] of leaves) { const dx = Math.cos(a), dz = Math.sin(a), b = p.length / 3; for (let i = 0; i < 4; i++) { const t = i / 3, y = H * (t - dr * t * t), l = 0.05 + lean * t * (0.5 + 0.5 * t), W = w * (i === 3 ? 0 : i === 1 ? 1 : 0.7); k.copy(A).lerp(Z, t); for (const s of i === 3 ? [0] : [-1, 1]) { p.push(dx * l - dz * W * s, y, dz * l + dx * W * s); n.push(0, 1, 0); c.push(k.r, k.g, k.b); } } ix.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 5, b + 2, b + 5, b + 4, b + 4, b + 5, b + 6); }
  for (const [g, col] of extra) { const e = g.index ? g.toNonIndexed() : g, b = p.length / 3, m = e.attributes.position.count; p.push(...e.attributes.position.array); n.push(...e.attributes.normal.array); k.set(col); for (let i = 0; i < m; i++) { c.push(k.r, k.g, k.b); ix.push(b + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
export const quat = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * 6.283));
const chup = (r, h, y, x = 0, z = 0, s = 7) => new THREE.ConeGeometry(r, h, s).translate(x, y, z), que = (r, h, x = 0, z = 0, y = h / 2) => new THREE.CylinderGeometry(r * 0.8, r, h, 5, 1, true).translate(x, y, z);
export const NHO = {
  say: () => khom(quat(9, (i, a) => [a * 2.4, 0.25 + (i % 3) * 0.14, 1.0 + (i * 5 % 4) * 0.16, 0.035, 0.12]), 0x3f7a34, 0xa8cf62, [[que(0.014, 1.35, 0.1, 0.05), 0x7a9a4a], [que(0.045, 0.3, 0.1, 0.05, 1.4), 0x6a3f22], [que(0.014, 1.15, -0.12, 0.08), 0x7a9a4a], [que(0.04, 0.26, -0.12, 0.08, 1.2), 0x7a4a28]]),
  duongXi: (a = 0x2f6a34, b = 0x8cc860) => khom(quat(9, (i, t) => [t + (i % 2) * 0.2, 0.62 + (i % 3) * 0.12, 0.62 + (i % 2) * 0.16, 0.1, 0.42]), a, b),
  nam: (m = 0xc8452e) => khom([], 0, 0, [[0, 0, 1], [0.2, 0.08, 0.7], [-0.13, 0.16, 0.55]].flatMap(([x, z, s]) => [[que(0.035 * s, 0.2 * s, x, z), 0xeadfc8], [chup(0.13 * s, 0.12 * s, 0.24 * s, x, z, 9), m]])),
  coKho: (a, b) => khom(quat(8, (i, t) => [t * 2.3, 0.18 + (i % 3) * 0.12, 0.42 + (i * 3 % 5) * 0.09, 0.022, 0.08]), a, b),
  manh: (a, b) => khom([], 0, 0, quat(5, (i, t) => { const h = i ? 0.34 + (i % 3) * 0.12 : 0.75, g = new THREE.ConeGeometry(i ? 0.09 : 0.14, h, 4).translate(0, h * 0.42, 0); g.rotateX(i ? 0.5 : 0.08); g.rotateY(-t); g.translate(i ? Math.sin(-t) * 0.13 : 0, 0, i ? Math.cos(t) * 0.13 : 0); return [g, i % 2 ? a : b]; })),
};
export const nhoMat = (o = {}) => tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide }, { wind: { amp: 0.09 }, ...o });
// đường cong qua các điểm: trả khoảng cách; .t là vị trí dọc đường, .dx/.dz là hướng
export function curve(pts, n = 44) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), P = c.getPoints(n);
  const f = (x, z) => { let b = 1e9, bt = 0, bi = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q.x - p.x, dz = q.z - p.z, t = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), ex = p.x + dx * t - x, ez = p.z + dz * t - z, d = ex * ex + ez * ez; if (d < b) { b = d; bt = (i + t) / n; bi = i; } } f.t = bt; f.dx = P[bi + 1].x - P[bi].x; f.dz = P[bi + 1].z - P[bi].z; return Math.sqrt(b); };
  f.P = P; return f;
}

// ---------- bố cục ----------
const river = curve([[-44, -196], [-40, -172], [-30, -150], [-12, -132], [8, -118], [20, -98], [16, -78], [28, -58], [52, -46], [70, -38]], 60);
const PATHS = [curve([[0, -10], [0, -28], [-6, -46], [-7, -64], [-3, -88], [2, -104], [4, -128], [14, -150], [22, -172]], 50), curve([[-5, -50], [-24, -56], [-44, -68], [-56, -86], [-52, -108]]), curve([[-2, -92], [24, -106], [44, -118], [56, -128]]), curve([[2, -126], [-14, -146], [-24, -162], [-30, -172]]), curve([[0, -26], [22, -24], [38, -18]])];
const pathD = (x, z) => { let b = 1e9; for (const f of PATHS) b = Math.min(b, f(x, z)); return b; };
const TEMPLE = [60, -134], TREE = [-9, -78], CAVE = [24, -186], HUT = [36, -14], POOL = [-41, -176], LAKE = [62, -44];
const waterD = (x, z) => Math.min(river(x, z) - (3.2 + river.t * 1.6), Math.hypot(x - LAKE[0], z - LAKE[1]) - 15 + (vn(x * 0.2, z * 0.2) - 0.5) * 4, Math.hypot(x - POOL[0], z - POOL[1]) - 9.5);
const rim = (x, z) => Math.hypot((x - 6) / 84, (z + 84) / 128);
const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
function rawH(x, z, wd, pd) {
  const n = fbm(x * 0.03 + 3, z * 0.03 - 7); let y = (n - 0.5) * 6 * sm(0, 14, vilD(x, z)) + sm(-60, -150, z) * 2.5;
  const tx = sm(25, 27, x) * sm(-35, -28, z) * sm(27, 19, z); if (tx > 0) { const s = Math.min(5, Math.max(0, (x + (vn(z * 0.12, 3) - 0.5) * 5 - 27) / 7.4)), f = Math.floor(s); y = mix(y, 0.4 + (f + sm(0.8, 1, s - f)) * 2, tx); } // ruộng bậc thang: mặt phẳng, mép dốc đứng
  const td = Math.hypot(x - TEMPLE[0], z - TEMPLE[1]); y = mix(y, 12, sm(38, 12.5, td)); y = mix(y, 2.4, sm(17, 7, Math.hypot(x - TREE[0], z - TREE[1]))); y = mix(y, y * 0.78, sm(5, 1, pd)); y = mix(y, 1.4, sm(22, 14, Math.hypot(x - CAVE[0], z - CAVE[1])));
  const e = rim(x, z) + (n - 0.5) * 0.16; y += sm(0.94, 1.32, e) * (32 + n * 34) + sm(0.98, 1.1, e) * (vn(x * 0.11, z * 0.11) - 0.4) * 9;
  y = mix(y, 0.2, sm(6, 1, wd)); return y - sm(1.2, -2.6, wd) * 2.2;
}

// ---------- lưới nướng sẵn ----------
const X0 = -114, Z0 = -248, CS = 1.65, NX = 145, NZ = 202, WATER = -0.35; // ô 1,65 m
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), W = new Float32Array(n), P = new Float32Array(n), F = new Float32Array(n * 2);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) {
    const x = X0 + k * CS, z = Z0 + j * CS, e = rim(x, z), w = waterD(x, z), l = Math.hypot(river.dx, river.dz), rv = river(x, z) < 7 && Math.hypot(x - LAKE[0], z - LAKE[1]) > 12 ? 1 : 0; F[i * 2] = river.dx / l * rv; F[i * 2 + 1] = river.dz / l * rv;
    P[i] = e < 1.12 ? pathD(x, z) : 99; W[i] = w; H[i] = rawH(x, z, w, P[i]);
  }
  return B = { H, W, P, F };
}
// nội suy đúng theo hai tam giác của ô, để chân nhân vật chạm khít mặt đất
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}

// ---------- cầu ----------
const DECKS = [[-1.5, -106, 6, -130, 2, 3.8], [18, -103.2, 36, -113, 1.2, 3]].map(([ax, az, bx, bz, sag, w]) => ({ ax, az, bx, bz, sag, w, L: Math.hypot(bx - ax, bz - az), ux: (bx - ax) / Math.hypot(bx - ax, bz - az), uz: (bz - az) / Math.hypot(bx - ax, bz - az) }));
const deckY = (D, t) => mix(D.ya, D.yb, t) + Math.sin(t * Math.PI) * D.sag;
export function field(x, z) {
  const h = tri(B.H, x, z);
  for (const D of DECKS) { const dx = x - D.ax, dz = z - D.az, s = dx * D.ux + dz * D.uz; if (s < 0 || s > D.L) continue; if (Math.abs(dx * D.uz - dz * D.ux) < D.w / 2) return Math.max(h, deckY(D, s / D.L) + 0.12); }
  return Math.max(h, WATER - 0.62); // suối lội được: nước tới ngang đùi
}
export const wet = (x, z) => field(x, z) < WATER - 0.12;
export const PLACES = [
  { id: 'tra', n: 'Đồi Trà', x: 38, z: -16, r: 16, d: 'Ruộng trà bậc thang của thôn' }, { id: 'truc', n: 'Trúc Hải', x: -48, z: -78, r: 20, d: 'Rừng trúc rậm, sói hay ẩn nấp' }, { id: 'thu', n: 'Cổ Thụ Đài', x: TREE[0], z: TREE[1], r: 14, d: 'Cây nghìn năm giữ linh mạch của cốc' },
  { id: 'ho', n: 'Nguyệt Hồ', x: 58, z: -56, r: 17, d: 'Hồ nước trong như gương' }, { id: 'mieu', n: 'Phế Miếu', x: TEMPLE[0], z: TEMPLE[1], r: 15, d: 'Miếu cổ bỏ hoang trên đồi' }, { id: 'thac', n: 'Bến Thác', x: -34, z: -168, r: 18, d: 'Thượng nguồn suối Thanh Khê' }, { id: 'hang', n: 'Hắc Hùng Động', x: CAVE[0], z: CAVE[1], r: 15, d: 'Sào huyệt của Hắc Hùng Vương' },
];
const KEEP = [[TREE, 7], [TEMPLE, 13], [CAVE, 13], [HUT, 5.5], [[-41, -186], 11]]; // không sinh yêu thú trong các chỗ này
export const M1 = {
  boss: CAVE,
  inside: (x, z, pad = 0) => rim(x, z) < 0.985 - pad / 100,
  clamp(p) { const e = rim(p.x, p.z); if (e > 0.985) { const k = 0.985 / e; p.x = 6 + (p.x - 6) * k; p.z = -84 + (p.z + 84) * k; } },
  // chỗ đứng hợp lệ cho yêu thú: trong cốc, trên cạn, ngoài thôn và công trình
  ok: (x, z) => rim(x, z) < 0.93 && vilD(x, z) > 8 && tri(B.W, x, z) > 1.5 && !KEEP.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 1.5),
  // loài hay gặp tùy cảnh, nhưng không nơi nào chỉ có một loài
  mob(x, z) { const b = x < -14 && z < -38 && z > -130, t = x > 24 && z > -34; const w = b ? [0.2, 0.25, 0.55] : t ? [0.55, 0.35, 0.1] : [0.36, 0.38, 0.26]; let r = Math.random(); for (let i = 0; i < 3; i++) if ((r -= w[i]) < 0) return i; return 0; },
  depth: z => Math.min(1, Math.max(0, (-20 - z) / 150)),
  wet, places: PLACES, q1: true, qs: 0, nav: [-90, -222, 126, 182],
};

// ---------- ảnh nhiễu dùng chung: 4 lớp nhiễu trơn, lặp được; một lần đọc thay cho hàng chục phép tính ----------
let noiseT;
export function noiseTex() {
  if (noiseT) return noiseT; const N = 256, o = new Uint8Array(N * N * 4), r = rng(9);
  [8, 16, 32, 64].forEach((g, c) => { const L = Array.from({ length: g * g }, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * g, v = y / N * g, i = u | 0, j = v | 0, a = sm(0, 1, u - i), b = sm(0, 1, v - j), I = (i + 1) % g, J = (j + 1) % g; o[(y * N + x) * 4 + c] = 255 * mix(mix(L[j * g + i], L[j * g + I], a), mix(L[J * g + i], L[J * g + I], a), b); } });
  noiseT = new THREE.DataTexture(o, N, N); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.magFilter = THREE.LinearFilter; noiseT.generateMipmaps = true; noiseT.needsUpdate = true; return noiseT;
}
const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }
vec3 vkGrass(vec2 p){ vec4 n = texture2D(tN, p * 0.006), m = texture2D(tN, p * 0.021 + 0.3);
  vec3 c = mix(vec3(0.105, 0.29, 0.058), vec3(0.27, 0.47, 0.085), smoothstep(0.3, 0.72, n.r * 0.6 + m.g * 0.4));
  c = mix(c, vec3(0.43, 0.52, 0.11), smoothstep(0.56, 0.8, n.g * 0.65 + m.b * 0.35) * 0.62);
  return mix(c, vec3(0.06, 0.25, 0.115), smoothstep(0.6, 0.82, n.b * 0.6 + m.r * 0.4) * 0.5); }`;

export function buildMap1(world, G, pal, H) { // H: hàm phụ { decor, circle }
  bake(); for (const D of DECKS) { D.ya = Math.max(0.35, tri(B.H, D.ax, D.az)) + 0.05; D.yb = Math.max(0.35, tri(B.H, D.bx, D.bz)) + 0.05; }
  const r = rng(4242), h = (x, z) => tri(B.H, x, z), W = (x, z) => tri(B.W, x, z), P = (x, z) => tri(B.P, x, z), dist = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
  const spread = (n, ok, A = [-92, 104, -214, 48]) => { const o = []; for (let t = 0; o.length < n && t < n * 30; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const tea = (x, z) => x > 25 && x < 82 && z > -33 && z < 24, free = (x, z, p) => vilD(x, z) > 2.5 && P(x, z) > p && W(x, z) > p * 0.8 && !KEEP.some(([c, q]) => dist(c, x, z) < q + 1);
  // giữ các hướng ngắm cảnh thoáng: không cây lớn che thác, cầu, miếu, hang
  const VIEW = [[-2, -96, -30, -172, 5], [2, -100, 22, -172, 4.5], [40, -116, 58, -130, 5], [16, -160, 24, -178, 9], [-7, -46, -9, -72, 5.5], [-18, -152, -38, -176, 7]], clear = (x, z) => VIEW.every(([a, b, c, d, w]) => { const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(a + dx * t - x, b + dz * t - z) > w; });

  // ---------- cây ----------
  const S = new Scatter(world, G), at = (l, k0, k1, cols, sink = 0.1) => l.map(([x, z]) => { const c = new THREE.Color(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.88 + r() * 0.24); return [x, h(x, z) - sink, z, mix(k0, k1, r()), r() * 6.28, c]; });
  const inB = (x, z) => x < -13 && z < -38 && z > -134, trunks = [], col = (l, k) => { for (const a of l) { world.colliders.push({ x: a[0], z: a[2], r: k * a[3] }); trunks.push([a[0], a[2], a[3]]); } return l; };
  const apart = (l, d) => { const o = []; for (const p of l) if (!o.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < d)) o.push(p); return o; };
  const oaks = apart(spread(150, (x, z) => rim(x, z) < 1.03 && free(x, z, 3.2) && !tea(x, z) && !(inB(x, z) && x < -22) && clear(x, z) ? 0.35 + fbm(x * 0.05, z * 0.05) : 0), 5.2);
  S.put('oak', col(at(oaks, 0.85, 1.35, [0x74c44e, 0x97d254, 0x5cb556, 0xa2d85a]), 0.55));
  S.put('cherry', col(at(apart(spread(30, (x, z) => rim(x, z) < 1 && free(x, z, 2.6) && W(x, z) < 11 && clear(x, z) ? 1 : 0), 6), 0.95, 1.4, [0xffcfe0, 0xffb4d2, 0xffe6ee]), 0.45));
  S.put('bamboo', col(at(apart(spread(210, (x, z) => rim(x, z) < 1.02 && inB(x, z) && free(x, z, 2.4) ? sm(-13, -30, x) * (0.5 + fbm(x * 0.07, z * 0.07)) : 0), 2.5), 0.9, 1.3, [0x9fdc5c, 0xbce66a, 0x86cc58]), 0.95));
  S.put('pine', col(at(apart(spread(46, (x, z) => { const e = rim(x, z); return e > 0.9 && e < 1.12 && free(x, z, 3) && dist([-41, -188], x, z) > 17 && clear(x, z) ? 1 : 0; }, [-105, 118, -236, 60]), 7), 0.95, 1.6, [0x55a566, 0x6ab45e, 0x459468], 0.4), 0.55));
  S.put('bush', at(spread(230, (x, z) => rim(x, z) < 1.04 && free(x, z, 1.4) && !tea(x, z) ? 0.3 + fbm(x * 0.1, z * 0.1) * 0.8 : 0), 0.7, 1.35, [0x70bf4c, 0x98d052, 0x5ab055, 0xb2d85c]));
  S.finish();
  // rừng trên vách: xa, một lệnh vẽ, không đổ bóng
  { const X = new Scatter(world, G, 1e4), far = [-122, 134, -246, 74]; X.put('oak', at(apart(spread(330, (x, z) => { const e = rim(x, z); return e > 1.1 && e < 1.42 && x > X0 + 4 && x < X0 + (NX - 4) * CS && z > Z0 + 4 && z < Z0 + (NZ - 4) * CS && dist([-41, -190], x, z) > 15 && dist([24, -204], x, z) > 9 ? 1 : 0; }, far), 4.5), 1.1, 1.9, [0x5cae5e, 0x78bb58, 0x4a9c62, 0x92c65a], 0.9)); X.finish(); for (const o of X.L) { o.near.castShadow = false; o.k = 0; } }

  // ---------- dữ liệu cho mặt đất & cỏ: độ cao, bóng cây, đường, bờ nước, mật độ cỏ ----------
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4), sh = new Float32Array(N).fill(1);
  const splat = (cx, cz, R, k) => { const i0 = Math.max(0, Math.floor((cx - R - X0) / CS)), i1 = Math.min(NX - 1, Math.ceil((cx + R - X0) / CS)), j0 = Math.max(0, Math.floor((cz - R - Z0) / CS)), j1 = Math.min(NZ - 1, Math.ceil((cz + R - Z0) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CS - cx, Z0 + j * CS - cz) / R; if (d < 1) sh[j * NX + i] = Math.min(sh[j * NX + i], 1 - k * sm(1, 0.35, d)); } };
  for (const [x, z, s] of trunks) splat(x + 2.6 * s, z - 2 * s, 3.4 * s, 0.42); splat(TREE[0] + 5, TREE[1] - 4, 13, 0.45); splat(TEMPLE[0] + 4, TEMPLE[1] - 4, 9, 0.4);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) {
    const x = X0 + k * CS, z = Z0 + j * CS, w = B.W[i], p = B.P[i], vl = vilD(x, z), cv = dist(CAVE, x, z), tp = dist(TEMPLE, x, z), hp = 1 - sm(1.1, 2.9, Math.min(p, cv < 15 ? sm(9, 14, cv) * 3 : 99, tp < 14 ? sm(8, 12.5, tp) * 3 : 99)), sho = sm(2.4, 0.3, w), tr = tea(x, z) && h(x, z) > 0.6 ? 1 : 0;
    const dn = (vl < 0.4 ? 0 : sm(0.4, 3, vl)) * (1 - hp) * sm(1.2, 3, w) * sm(1.22, 1.02, rim(x, z)) * (tr ? 0.12 : 1) * (inB(x, z) ? 0.55 : 1);
    hd[i * 4] = half(B.H[i]); hd[i * 4 + 1] = half(sh[i]); hd[i * 4 + 2] = half(dn); hd[i * 4 + 3] = half(1);
    md[i * 4] = hp * 255; md[i * 4 + 1] = sho * 255; md[i * 4 + 2] = (tr ? 1 : 0) * 255; md[i * 4 + 3] = 255;
  }
  const lin = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; world.own.push(t); return t; }, tH = lin(new THREE.DataTexture(hd, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType)), tM = lin(new THREE.DataTexture(md, NX, NZ));
  const shared = { tN: { value: noiseTex() }, tM: { value: tM }, tH: { value: tH }, uB: { value: new THREE.Vector4(X0 - CS / 2, Z0 - CS / 2, NX * CS, NZ * CS) }, uSh: world.uSh };

  // ---------- mặt đất ----------
  { const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), ix = [], gy = (i, j) => B.H[Math.min(NZ - 1, Math.max(0, j)) * NX + Math.min(NX - 1, Math.max(0, i))], v = V();
    for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { pos[i * 3] = X0 + k * CS; pos[i * 3 + 1] = B.H[i]; pos[i * 3 + 2] = Z0 + j * CS; v.set(gy(k - 1, j) - gy(k + 1, j), 2 * CS, gy(k, j - 1) - gy(k, j + 1)).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
    const Q = 6; // 36 mảnh đất: mảnh ngoài khung hình không phải vẽ
    const A = new THREE.BufferAttribute(pos, 3), Bn = new THREE.BufferAttribute(nor, 3), mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position; vkN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uFocus; varying vec3 vkP, vkN;\n${NOISE}\n${GLSL}\n${CANH}`).replace('#include <color_fragment>', `{
        vec2 p = vkP.xz, uv = vkUV(p); vec4 M = texture2D(tM, uv), n1 = texture2D(tN, p * 0.045), n2 = texture2D(tN, p * 0.16 + 0.37); float sl = 1.0 - normalize(vkN).y;
        vec3 c = vkGrass(p); c *= 0.8 + 0.34 * (n1.b * 0.5 + n2.a * 0.5); float brush = texture2D(tN, vec2(p.x + p.y * 0.4, p.y * 3.2) * 0.05).a; c *= 0.94 + 0.12 * brush; // nét cọ
        c = mix(c, vec3(0.15, 0.27, 0.06), M.b * 0.55); // luống trà
        float e = n1.a * 0.55 + n2.b * 0.45 - 0.5, pk = smoothstep(0.42, 0.56, M.r + e * 0.55), pr = smoothstep(0.3, 0.42, M.r + e * 0.55) - pk;
        vec3 dirt = mix(vec3(0.46, 0.31, 0.155), vec3(0.62, 0.45, 0.25), n2.g); dirt = mix(dirt, vec3(0.5, 0.47, 0.4), step(0.8, n2.a) * 0.55); if (uDet > 0.0) { float dc = distance(cameraPosition, vkP), kk = smoothstep(30.0, 12.0, dc); if (kk > 0.0) { vec2 s1 = vkSoi(p, 0.55, 0.2), s2 = vkSoi(p + 9.3, 0.25, 0.22); dirt = mix(dirt, (dirt * 0.5 + vec3(0.25, 0.235, 0.2)) * s2.y, s2.x * kk * 0.7); dirt = mix(dirt, (dirt * 0.4 + vec3(0.31, 0.3, 0.27)) * s1.y, s1.x * kk); } }
        c = mix(c, c * 0.72, pr); c = mix(c, dirt, pk);
        float sk = smoothstep(0.35, 0.62, M.g + e * 0.4); c = mix(c, mix(vec3(0.6, 0.52, 0.33), vec3(0.45, 0.4, 0.3), n2.b), sk * (1.0 - pk)); if (uDet > 0.0 && sk > 0.0 && sl < 0.3) { float kk = smoothstep(32.0, 12.0, distance(cameraPosition, vkP) * (2.4 - 1.4 * uDet)) * sk * (1.0 - pk); vec2 s1 = vkSoi(p + 4.1, 0.62, 0.45), s2 = vkSoi(p, 0.27, 0.5); c = mix(c, mix(vec3(0.42, 0.45, 0.42), vec3(0.62, 0.58, 0.48), n2.r) * s2.y, s2.x * kk * 0.85); c = mix(c, vec3(0.5, 0.52, 0.48) * s1.y, s1.x * kk); } c = mix(c, vec3(0.12, 0.27, 0.25), smoothstep(-0.2, -1.5, vkP.y)); // cát, đáy suối
        if (sl > 0.1) { float lay = texture2D(tN, vec2((p.x + p.y) * 0.9, vkP.y * 2.6 + n1.r * 9.0) * 0.009).g * 0.75 + n1.b * 0.25, crk = texture2D(tN, vec2((p.x - p.y) * 0.022 + n1.g * 0.03, vkP.y * 0.004)).b, rk = smoothstep(0.2, 0.32, sl + (n1.g - 0.5) * 0.16) * smoothstep(1.4, 3.0, vkP.y + M.b * -9.0);
        vec3 rock = mix(vec3(0.27, 0.31, 0.32), vec3(0.55, 0.56, 0.5), smoothstep(0.3, 0.7, lay)); rock *= 1.0 - 0.34 * smoothstep(0.42, 0.3, crk); if (uDet > 0.0) rock = mix(rock, vec3(0.44, 0.46, 0.43), 0.45) * vkVach(tN, vkP, vkN, vec2(4.6, 3.2)); rock = mix(rock, vec3(0.23, 0.4, 0.14), smoothstep(0.5, 0.66, n1.r * 0.7 + texture2D(tN, p * 0.012).b * 0.3) * 0.85); c = mix(c, rock, rk); }
        float sh = texture2D(tH, uv).g, dF = distance(p, uFocus.xz); c *= mix(1.0, sh, mix(0.35, 1.0, smoothstep(uSh * 0.72, uSh, dF)));
        c *= vkNear2(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * mix(1.0, 0.76, smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`); };
    mat.customProgramCacheKey = () => 'm1ground';
    for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) { const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.H[a]); hi = Math.max(hi, B.H[a]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); const c = V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS); g.boundingSphere = new THREE.Sphere(c, Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; G.add(m); } }

  grass(world, G, shared, r, GLSL, 'm1'); water(world, G, shared); props(world, G, r, h, W, P, tea, free, spread, clear); H.decor();
  world.mini = minimap(trunks);
}

// ---------- cỏ & hoa: một tấm thảm luôn đi theo người chơi, cuộn vòng; độ cao và chỗ mọc đọc từ ảnh địa hình ngay trên GPU ----------
export function grass(world, G, shared, r, GLSL, tag, last = 'vec3(0.62, 0.52, 1.0)') {
  const blade = () => { const p = [], t = [], ix = []; for (let b = 0; b < 4; b++) { const a = b * 1.7 + 0.3, dx = Math.cos(a), dz = Math.sin(a), H = 0.42 + b * 0.09, w = 0.05, l = 0.12 + b * 0.05, o = p.length / 3, ox = dx * 0.09, oz = dz * 0.09; p.push(ox - dz * w, 0, oz + dx * w, ox + dz * w, 0, oz - dx * w, ox + dx * l * 0.4 - dz * w * 0.75, H * 0.55, oz + dz * l * 0.4 + dx * w * 0.75, ox + dx * l * 0.4 + dz * w * 0.75, H * 0.55, oz + dz * l * 0.4 - dx * w * 0.75, ox + dx * l, H, oz + dz * l); t.push(0, 0, 0.55, 0.55, 1); ix.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } return [p, t, ix]; };
  const flower = () => { const p = [], t = [], ix = []; const q = (a, b, c, d, k) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); t.push(k, k, k, k); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }; q([-0.012, 0, 0], [0.012, 0, 0], [0.012, 0.4, 0], [-0.012, 0.4, 0], 0.4); for (let i = 0; i < 5; i++) { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a); q([0, 0.4, 0], [c * 0.08 - s * 0.055, 0.45, s * 0.08 + c * 0.055], [c * 0.16, 0.42, s * 0.16], [c * 0.08 + s * 0.055, 0.45, s * 0.08 - c * 0.055], 2); } q([-0.03, 0.44, -0.03], [0.03, 0.44, -0.03], [0.03, 0.44, 0.03], [-0.03, 0.44, 0.03], 3); return [p, t, ix]; };
  const make = (geo, n, size, fl) => {
    const [p, t, ix] = geo(), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.flatMap(() => [0, 1, 0]), 3)); g.setIndex(ix);
    const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = r() * size; o[i * 4 + 1] = r() * size; o[i * 4 + 2] = r(); o[i * 4 + 3] = r() * 6.283; } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const mat = new THREE.MeshToonMaterial({ gradientMap: gradMap(), side: THREE.DoubleSide });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO; attribute float aT; uniform float uTime, uWind; uniform vec3 uFocus; varying vec3 vkC;\n${NOISE}\n${GLSL}`).replace('#include <begin_vertex>', `vec3 transformed; { const float S = ${size.toFixed(1)};
        vec2 w = mod(aO.xy - uFocus.xz, S) - S * 0.5 + uFocus.xz; vec2 uv = vkUV(w); vec4 h = texture2D(tH, uv); float d = distance(w, uFocus.xz) / (S * 0.5);
        vec4 n = texture2D(tN, w * 0.03); float grow = ${fl ? 'smoothstep(0.55, 0.62, n.g * 0.6 + texture2D(tN, w * 0.011).b * 0.4) * step(0.5, h.b)' : 'h.b * (0.62 + 0.75 * n.g)'};
        float k = smoothstep(aO.z * 0.55, aO.z * 0.55 + 0.25, grow) * smoothstep(1.0, 0.72, d) * (0.8 + 0.6 * fract(aO.z * 7.3)); k *= step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float c = cos(aO.w), s = sin(aO.w); vec3 q = position * k; q.xz = mat2(c, s, -s, c) * q.xz; float t = clamp(aT, 0.0, 1.0);
        float g = sin(uTime * 1.6 + w.x * 0.22 + w.y * 0.15) * 0.6 + sin(uTime * 3.1 + w.x * 0.7) * 0.25 + texture2D(tN, w * 0.012 - uTime * 0.03).r * 1.3 - 0.5; q.xz += vec2(0.16, 0.09) * g * t * t * k * uWind;
        vec2 away = w - uFocus.xz; float push = smoothstep(1.1, 0.2, length(away)) * t; q.xz += normalize(away + 1e-3) * push * 0.35; q.y *= 1.0 - push * 0.5; // rẽ ra khi người chơi đi qua
        transformed = vec3(w.x + q.x, h.r + q.y - 0.02, w.y + q.z); vec3 b = vkGrass(w) * (0.8 + 0.34 * (texture2D(tN, w * 0.045).b)) * mix(1.0, h.g, 0.4);
        ${fl ? `float hue = fract(aO.z * 13.7 + floor(texture2D(tN, w * 0.02 + 0.5).r * 5.0) * 0.37); vec3 fc = hue < 0.3 ? vec3(1.0, 0.95, 0.9) : hue < 0.55 ? vec3(1.0, 0.72, 0.2) : hue < 0.78 ? vec3(0.95, 0.42, 0.6) : ${last}; vkC = aT > 2.5 ? vec3(1.0, 0.75, 0.1) : aT > 1.5 ? fc : b;` : 'vkC = mix(b * 0.78, b * vec3(1.45, 1.38, 1.05) + vec3(0.03, 0.035, 0.0), t * (0.55 + 0.6 * fract(aO.z * 3.1)));'} vec4 cl = texture2D(tN, w * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); vkC *= mix(1.0, 0.76, smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vkC;').replace('#include <color_fragment>', 'diffuseColor.rgb = vkC;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.0;'); };
    mat.customProgramCacheKey = () => tag + 'grass' + fl; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; G.add(m); return { g, n };
  };
  const L = [make(blade, 15000, 64, 0), make(flower, 1300, 58, 1)];
  world.anim.push({ o: L, f: (o, t) => { const k = { high: 1, med: 0.55, low: 0.22, ultra: 0.1 }[world.q || 'high']; if (o.k !== k) { o.k = k; for (const { g, n } of o) g.instanceCount = Math.floor(n * k); } } });
}

// ---------- nước ----------
const WFRAG = `#include <common>
#include <fog_pars_fragment>`;
function water(world, G, shared) {
  const pos = [], dat = [], ix = [], id = new Map(), st = 1.2, ax = [-54, 82], az = [-190, -24], key = (i, j) => { const k = i * 1000 + j; if (id.has(k)) return id.get(k); const x = ax[0] + i * st, z = az[0] + j * st, n = pos.length / 3; pos.push(x, WATER, z); const u = Math.round((x - X0) / CS), v = Math.round((z - Z0) / CS), q = (v * NX + u) * 2; dat.push(tri(B.W, x, z), B.F[q], B.F[q + 1]); id.set(k, n); return n; };
  for (let i = 0; i < (ax[1] - ax[0]) / st; i++) for (let j = 0; j < (az[1] - az[0]) / st; j++) if (tri(B.W, ax[0] + (i + 0.5) * st, az[0] + (j + 0.5) * st) < 2) { const a = key(i, j), b = key(i + 1, j), c = key(i + 1, j + 1), d = key(i, j + 1); ix.push(a, d, b, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(ix);
  const un = o => { const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, o]); u.uDet = U.uDet; u.tN = shared.tN; u.tH = shared.tH; u.uB = shared.uB; u.uTime = U.uTime; u.uFocus = U.uFocus; return u; };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: true, uniforms: un({ uSky: { value: new THREE.Color(0xbfe4f2) } }),
    vertexShader: `attribute vec3 aW; varying vec3 vW, vP; uniform float uTime;\n#include <fog_pars_vertex>\nvoid main(){ vW = aW; vec3 p = position; p.y += sin(uTime * 1.3 + p.x * 0.5) * 0.02 + sin(uTime * 1.7 + p.z * 0.6) * 0.02; vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `${WFRAG}\nuniform sampler2D tN, tH; uniform vec4 uB; uniform float uTime, uDet; uniform vec3 uSky, uFocus; varying vec3 vW, vP;
      vec4 flow(vec2 p, vec2 f, float k){ float a = fract(uTime * 0.45), b = fract(uTime * 0.45 + 0.5); return mix(texture2D(tN, (p - f * a * 3.0) * k), texture2D(tN, (p - f * b * 3.0) * k + 0.37), abs(a * 2.0 - 1.0)); }
      void main(){ vec2 p = vP.xz, f = vW.yz * 1.0; float sp = length(f); vec2 q = p + vec2(uTime * 0.12, -uTime * 0.09) * (1.0 - sp);
        vec4 a = flow(q, f, 0.05), b = flow(q, f, 0.17); float dep = clamp((-vW.x + (a.b - 0.5) * 1.6) / 4.6, 0.0, 1.0);
        vec3 c = mix(vec3(0.21, 0.6, 0.58), vec3(0.02, 0.21, 0.33), smoothstep(0.05, 0.95, dep)); c = mix(c, vec3(0.07, 0.4, 0.45), smoothstep(0.45, 0.6, a.g) * 0.5);
        vec3 v = normalize(cameraPosition - vP); float fr = pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0); c = mix(c, uSky, fr * 0.62 + smoothstep(0.62, 0.7, a.a * 0.5 + b.g * 0.5) * 0.18);
        vec3 r = reflect(-v, normalize(vec3((b.r - 0.5) * 0.35, 1.0, (b.b - 0.5) * 0.35))); float gl = pow(max(dot(r, normalize(vec3(-0.62, 0.62, 0.48))), 0.0), 90.0); c += vec3(1.0, 0.92, 0.7) * gl * 1.1; // lấp lánh nắng
        if (uDet > 0.0) { float sh = -vW.x + (b.r - 0.5) * 2.0; c = mix(c, vec3(0.06, 0.24, 0.13), smoothstep(5.0, 0.6, sh) * smoothstep(0.75, 0.15, v.y) * 0.5); vec4 k1 = texture2D(tN, p * 0.071 + uTime * vec2(0.012, 0.008)), k2 = texture2D(tN, p * 0.083 - uTime * vec2(0.01, 0.013) + 0.3); c += vec3(0.4, 0.55, 0.42) * smoothstep(0.075, 0.0, abs(k1.b - 0.5) + abs(k2.b - 0.5) * 0.6) * (1.0 - dep) * smoothstep(0.1, 0.5, v.y); } // bóng bờ cây soi xuống nước, vân nắng dưới đáy
        float st = smoothstep(0.66, 0.74, b.a * 0.55 + a.a * 0.45) * sp * 0.75; // vệt nước chảy
        float e = -vW.x + (b.b - 0.5) * 0.9 + sin(uTime * 1.1 + a.r * 9.0) * 0.12, foam = 1.0 - smoothstep(0.28, 0.42, e), line = smoothstep(0.1, 0.0, abs(e - 1.05 - 0.25 * sin(uTime * 0.8 + a.g * 6.0))) * smoothstep(0.42, 0.55, b.g);
        float dp = distance(p, vec2(-41.0, -181.0)); foam = max(foam, smoothstep(7.5, 2.0, dp + b.r * 4.0)); float me = distance(p, uFocus.xz); foam = max(foam, step(vP.y - 0.9, uFocus.y - 1.3) * step(uFocus.y - 1.3, vP.y) * smoothstep(0.1, 0.04, abs(me - 0.65 - fract(uTime * 1.2) * 0.9)) * 0.8 * step(me, 1.6));
        c = mix(c, vec3(0.93, 0.98, 1.0), clamp(max(max(foam, line * 0.55), st), 0.0, 1.0)); gl_FragColor = vec4(c, mix(0.72, 0.95, max(dep, foam)) * smoothstep(-0.55, 0.05, e));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; G.add(m);
  // thác: tấm nước cong từ vách đổ xuống hồ
  const fw = 13, fh = 27, fg = new THREE.PlaneGeometry(fw, 1, 14, 22), F = fg.attributes.position; for (let i = 0; i < F.count; i++) { const u = F.getX(i) / fw, t = 0.5 - F.getY(i), y = fh * (1 - t), bow = Math.pow(1 - t, 4) * 3.6; F.setXYZ(i, -41 + u * fw * (0.82 + t * 0.25), y - 0.6, -184.2 - bow + Math.cos(u * 3.1) * 0.9 + (1 - Math.abs(u) * 2) * 0.4); } fg.computeVertexNormals();
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: un({}), vertexShader: `varying vec2 vU; uniform float uTime;\n#include <fog_pars_vertex>\nvoid main(){ vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `${WFRAG}\nuniform sampler2D tN; uniform float uTime; varying vec2 vU; void main(){ float x = vU.x * 1.7, y = vU.y; vec4 a = texture2D(tN, vec2(x * 0.55, y * 0.32 + uTime * 0.42)), b = texture2D(tN, vec2(x * 1.3 + 0.4, y * 0.55 + uTime * 0.66));
      float s = a.b * 0.45 + b.a * 0.55; vec3 c = mix(vec3(0.24, 0.6, 0.72), vec3(0.62, 0.86, 0.92), smoothstep(0.35, 0.55, s)); c = mix(c, vec3(0.95, 0.99, 1.0), smoothstep(0.55, 0.66, s)); c = mix(c, vec3(0.96), smoothstep(0.2, 0.0, y + (a.g - 0.5) * 0.2) * 0.9); c *= 0.9 + 0.12 * y;
      float ed = smoothstep(0.0, 0.1, vU.x + (b.b - 0.5) * 0.14) * smoothstep(1.0, 0.9, vU.x + (b.b - 0.5) * 0.14); gl_FragColor = vec4(c, ed * (0.8 + 0.2 * step(0.5, s)));
      #include <colorspace_fragment>
      #include <fog_fragment>
      }` }), fall = new THREE.Mesh(fg, fm); fall.renderOrder = 2; G.add(fall);
  // bụi nước dưới chân thác
  const n = 110, pg = new THREE.BufferGeometry(), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = Math.random(); q[i * 3 + 1] = Math.random(); q[i * 3 + 2] = Math.random(); } pg.setAttribute('position', new THREE.BufferAttribute(q, 3)); pg.boundingSphere = new THREE.Sphere(V(-41, 4, -180), 14);
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: `uniform float uTime; varying float a; void main(){ float t = fract(position.x * 7.0 + uTime * (0.16 + position.y * 0.12)); vec3 w = vec3(-41.0 + (position.y - 0.5) * 15.0, t * 5.5 - 0.3, -183.0 + position.z * 4.0 + t * 4.5); a = sin(t * 3.1416) * 0.15; vec4 m = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (90.0 + 130.0 * t) * 9.0 / -m.z; }`, fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.95, 0.99, 1.0), a * smoothstep(0.5, 0.0, d)); }` }), pts = new THREE.Points(pg, pm); pts.renderOrder = 3; G.add(pts);
}

// ---------- công trình ----------
function props(world, G, r, h, W, P, tea, free, spread, clear) {
  const C = world.colliders, stone = tm(0xb8b2a2, {}, { be: 'da' }), wood = tm(0x7d4f33, {}, { be: 'go' }), dark = tm(0x4a3022), red = tm(0xb23a2a, {}, { be: 'go' }), gold = tm(0xe0b654), tile = tm(0x35615a, { side: THREE.DoubleSide }, { be: 'ngoi' }), plaster = tm(0xe4d9bf), glow = new THREE.MeshBasicMaterial({ color: 0xffc27a });
  const site = (x, y, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; G.add(g); return g; }, add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, c, s = 8) => new THREE.CylinderGeometry(a, b, c, s), done = g => { mergeByMat(g); for (const m of g.children) m.geometry.computeBoundingSphere(); };
  const inst = (geo, m, l, sh = true) => { const o = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromEuler(e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) o.setColorAt(i, c.set(a[9])); }); o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
  const roof = (g, w, d, H, y, m = tile) => { const s = new THREE.Shape(), D = d / 2, t = 0.22; s.moveTo(-D - 0.45, 0.62); s.quadraticCurveTo(-D * 0.55, H * 0.12, 0, H); s.quadraticCurveTo(D * 0.55, H * 0.12, D + 0.45, 0.62); s.lineTo(D + 0.3, 0.62 - t); s.quadraticCurveTo(D * 0.5, H * 0.12 - t, 0, H - t); s.quadraticCurveTo(-D * 0.5, H * 0.12 - t, -D - 0.3, 0.62 - t); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 7, steps: 6 }); e.translate(0, 0, -w / 2); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + k * k * k * 0.45); } e.rotateY(Math.PI / 2); e.computeVertexNormals(); add(g, e, m, 0, y, 0); add(g, box(w * 0.86, 0.3, 0.36), dark, 0, y + H + 0.05, 0); for (const k of [-1, 1]) add(g, box(0.5, 0.42, 0.3), gold, k * w * 0.45, y + H + 0.18, 0, 0, 0, k * 0.5); };

  // thôn xóm dùng lại nguyên bản cũ
  buildVillage(world, G, 'bamboo', () => h(0, 4), tm);
  // đá: rải ven suối và chân vách
  const rk = spread(210, (x, z) => { const w = W(x, z), e = Math.hypot((x - 6) / 84, (z + 84) / 128); return e < 1.08 && P(x, z) > 2.2 && w > -1.2 && !tea(x, z) && (vilOut(x, z)) && clear(x, z) ? (w < 2.6 ? 1 : e > 0.93 ? 0.5 : 0.06) : 0; }).map(([x, z]) => { const s = 0.35 + r() * r() * 1.9; if (s > 0.85) C.push({ x, z, r: s * 0.85 }); return [x, h(x, z) + s * 0.16, z, s * 1.15, s * (0.62 + r() * 0.4), s, r() * 0.5, r() * 6, r() * 0.5]; });
  // đá đẽo kiểu tranh: khối lớn dứt khoát nhưng cạnh vát mềm (pháp tuyến pha giữa mặt phẳng và mặt cầu)
  const rg = new THREE.IcosahedronGeometry(1, 2), rp = rg.attributes.position, dirs = Array.from({ length: 15 }, () => [V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.56 + r() * 0.24]), rv = V(); for (let i = 0; i < rp.count; i++) { rv.fromBufferAttribute(rp, i); for (const [d, q] of dirs) { const o = rv.dot(d) - q; if (o > 0) rv.addScaledVector(d, -o); } rp.setXYZ(i, rv.x, rv.y, rv.z); } rg.computeVertexNormals(); { const n = rg.attributes.normal, q = V(); for (let i = 0; i < n.count; i++) { q.fromBufferAttribute(rp, i).normalize(); rv.fromBufferAttribute(n, i).lerp(q, 0.26).normalize(); n.setXYZ(i, rv.x, rv.y, rv.z); } }
  inst(rg, tm(0x8f978c, {}, { moss: 0x6ea24a, occl: true, be: 'tang' }), rk);
  // luống trà
  const rows = [], TS = new Scatter(world, G); for (let x = 27.5; x < 66; x += 1.75) for (let z = -31; z < 21; z += 1.12) if (Math.abs(h(x + 0.8, z) - h(x - 0.8, z)) < 0.5 && h(x, z) > 0.3 && Math.hypot((x - 6) / 84, (z + 84) / 128) < 1 && W(x, z) > 3 && P(x, z) > 2.3 && Math.hypot(x - HUT[0], z - HUT[1]) > 5.5) rows.push([x, h(x, z) - 0.05, z, 0.95 + r() * 0.2, r() * 6.28, [0x63b84c, 0x7cc852, 0x55a94c][Math.floor(r() * 3)]]);
  TS.put('tea', rows); TS.finish(); for (const o of TS.L) o.near.castShadow = false;
  // cầu
  for (const D of DECKS) {
    const a = Math.atan2(D.ux, D.uz), n = Math.ceil(D.L / 0.55), pl = [], ps = [], L = []; const sl = t => -Math.atan((D.yb - D.ya + Math.cos(t * Math.PI) * D.sag * Math.PI) / D.L);
    for (let i = 0; i <= n; i++) { const t = i / n, x = D.ax + D.ux * D.L * t, z = D.az + D.uz * D.L * t, y = deckY(D, t); pl.push([x, y + 0.03, z, D.w, 0.14, D.L / n * 0.9, sl(t), a, 0, i % 3 ? 0x9b6a44 : 0x8a5a38]); for (const s of [-1, 1]) { const X = x + D.uz * s * D.w / 2, Z = z - D.ux * s * D.w / 2; if (i % 4 === 0) { ps.push([X, y + 0.55, Z, 0.2, 1.25, 0.2, 0, a, 0]); L.push([X, y + 1.26, Z, 0.17, 0.17, 0.17]); } for (const q of [0.98, 0.5]) ps.push([X, y + q, Z, 0.1, q > 0.9 ? 0.13 : 0.08, D.L / n * 1.12, sl(t), a, 0]); C.push({ x: X + D.uz * s * 0.2, z: Z - D.ux * s * 0.2, r: 0.26 }); } }
    const b = box(1, 1, 1); inst(b, tm(0xffffff, {}, { occl: true }), pl); inst(b, tm(0xb23a2a, {}, { occl: true }), ps, false); inst(new THREE.SphereGeometry(1, 10, 8), tm(0xe0b654, {}, { occl: true }), L, false);
    for (const [t, k] of [[0.3, 1], [0.7, 1]]) { const x = D.ax + D.ux * D.L * t, z = D.az + D.uz * D.L * t, g = site(x, 0, z, a); for (const s of [-1, 1]) add(g, cyl(0.24, 0.3, deckY(D, t) + 2.2), wood, s * (D.w / 2 - 0.3), (deckY(D, t) - 2.2) / 2, 0); done(g); }
  }
  // Cổ Thụ nghìn năm
  { const [x, z] = TREE, y = h(x, z), g = site(x, y, z), T = tm(0x7a563c, {}, { moss: 0x6ea24a, be: 'vo' }), seg = (a, b, r0, r1, s = 8) => { const d = b.clone().sub(a), c = new THREE.CylinderGeometry(r1, r0, d.length(), s, 1); c.translate(0, d.length() / 2, 0); const o = add(g, c, T, a.x, a.y, a.z); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
    seg(V(0, -1, 0), V(0.3, 3.6, 0), 2.5, 1.75, 10); seg(V(0.3, 3.6, 0), V(-0.2, 8.4, 0.3), 1.75, 1.2, 9); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2, q = 3.4 + (i % 3) * 0.7; seg(V(Math.cos(a) * q, -0.5, Math.sin(a) * q), V(Math.cos(a) * 0.9, 1.9, Math.sin(a) * 0.9), 0.32, 0.75, 6); } for (let i = 0; i < 7; i++) { const a = i * 0.9, l = 5 + (i % 3); seg(V(0, 6.2 + i * 0.35, 0.1), V(Math.cos(a) * l, 10 + (i % 2) * 1.4, Math.sin(a) * l), 0.62, 0.22, 6); }
    // bệ đá và đèn quanh gốc
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(g, box(1.95, 0.7, 0.8), stone, Math.cos(a) * 5, 0.1, Math.sin(a) * 5, 0, -a + Math.PI / 2 + (i % 2) * 0.05, 0); } for (const s of [-1, 1]) { add(g, box(0.7, 1.1, 0.7), stone, s * 2.2, 0.5, 6.4); add(g, box(0.5, 0.45, 0.5), glow, s * 2.2, 1.3, 6.4); add(g, new THREE.ConeGeometry(0.62, 0.45, 4), dark, s * 2.2, 1.75, 6.4, 0, 0.785); }
    done(g); C.push({ x, z, r: 4.6 }); world.camBlocks.push({ x, z, r: 2.6, h: y + 8 });
    const cr = new Scatter(world, G, 1e4), l = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 8.6; l.push([x + Math.cos(a) * q, y + 8.4 - q * 0.36 + r(), z + Math.sin(a) * q, 1.45 + r() * 0.35, r() * 6, new THREE.Color([0x86d254, 0xa6e05c, 0x6cc257][i % 3]), 0.9]); } cr.put('crown', l); cr.finish();
    // lụa đỏ cầu phúc bay theo gió
    const rb = []; for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 2.6 + r() * 6; rb.push([x + Math.cos(a) * q, y + 8.6 - q * 0.2 + r() * 0.8, z + Math.sin(a) * q, 1, 1 + r() * 0.8, 1, 0, a, 0, i % 5 ? 0xd2392b : 0xe8b84c]); } const pg = new THREE.PlaneGeometry(0.17, 2, 1, 5); pg.translate(0, -1, 0); const lm = tm(0xffffff, { side: THREE.DoubleSide }); lm.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k = -position.y; transformed.x += sin(uTime * 1.8 + k * 1.6 + instanceMatrix[3].x) * 0.14 * k; transformed.z += cos(uTime * 1.4 + k + instanceMatrix[3].z) * 0.2 * k;'); }; lm.customProgramCacheKey = () => 'm1silk'; inst(pg, lm, rb, false); }
  // Phế Miếu
  { const [x, z] = TEMPLE, y = h(x, z), yaw = -0.95, g = site(x, y, z, yaw), old = tm(0xc4b596, {}, { be: 'vua' }), lx = (a, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)];
    add(g, box(13, 1, 10), stone, 0, 0.1, -1); add(g, box(4, 0.55, 1.4), stone, 0, -0.05, 4.6); add(g, box(8.6, 3.1, 5.6), old, 0, 2.1, -1.4); add(g, box(2.4, 2.4, 0.2), dark, 0, 1.75, 1.42); add(g, box(2.9, 0.25, 0.3), red, 0, 3.05, 1.46); for (const s of [-1, 1]) { add(g, box(1.6, 1.3, 0.12), glow, s * 2.9, 2.2, 1.42); for (let i = -2; i <= 2; i++) add(g, box(0.07, 1.4, 0.1), wood, s * 2.9 + i * 0.32, 2.2, 1.48); }
    for (let i = 0; i < 4; i++) { add(g, cyl(0.21, 0.24, 3.4), red, -4.8 + i * 3.2, 2.25, 2.6); add(g, box(0.62, 0.3, 0.62), stone, -4.8 + i * 3.2, 0.7, 2.6); } add(g, box(11, 0.32, 0.36), wood, 0, 3.85, 2.6); roof(g, 12.6, 10.2, 2.1, 3.7); add(g, box(5.4, 1.7, 3.6), old, 0, 6.4, -1.4); roof(g, 7.4, 5.8, 1.7, 6.9);
    for (const [a, b, q, t] of [[-8.5, 4, 3.6, 0], [8.4, 4.4, 1.5, 0.08], [-8.8, -3, 2.4, 0.1], [8.8, -3.4, 3.2, 0], [5.2, 8.6, 1.1, 0.3]]) { add(g, cyl(0.45, 0.52, q, 9), stone, a, q / 2 - 0.2, b, t, 0, t * 0.7); add(g, box(1.3, 0.35, 1.3), stone, a, -0.1, b); C.push({ x: lx(a, b)[0], z: lx(a, b)[1], r: 0.7 }); }
    add(g, cyl(0.75, 0.55, 0.9, 10), gold, 0, 0.75, 6.4); add(g, cyl(0.85, 0.85, 0.16, 10), gold, 0, 1.25, 6.4); C.push({ x: lx(0, 6.4)[0], z: lx(0, 6.4)[1], r: 0.95 }); add(g, cyl(0.5, 0.5, 5, 9), stone, 4.6, 0.3, 7.2, 0, 0.5, 1.52);
    for (let a = -6.2; a <= 6.3; a += 1.24) for (let b = -5.6; b <= 3.6; b += 1.24) if (Math.abs(a) > 5 || b < -4.4 || b > 2.3) { const [X, Z] = lx(a, b); C.push({ x: X, z: Z, r: 0.85 }); } world.fades.push({ x, z, y: y + 3.7, r: 6.5, mats: [], o: 1 }); world.camBlocks.push({ x, z, r: 6.6, h: y + 8 }); done(g);
    const st = [], pa = PATHS[2]; for (let i = 0; i < 24; i++) { const u = 0.56 + i / 24 * 0.42, k = u * 44 | 0, p = pa.P[k], q = pa.P[k + 1], f = u * 44 - k, X = mix(p.x, q.x, f), Z = mix(p.z, q.z, f); st.push([X, h(X, Z) + 0.02, Z, 3.1, 0.3, 0.95, 0, Math.atan2(q.x - p.x, q.z - p.z) + (r() - 0.5) * 0.08, 0]); } inst(box(1, 1, 1), tm(0xb8b2a2, {}, { be: 'tang' }), st); }
  // chòi trà
  { const [x, z] = HUT, y = h(x, z), yaw = -1.75, g = site(x, y, z, yaw), th = tm(0xb98f4e, { side: THREE.DoubleSide }); add(g, box(6, 0.4, 4.6), wood, 0, 0.15, 0); for (const a of [-2.5, 2.5]) for (const b of [-1.8, 1.8]) add(g, cyl(0.14, 0.16, 3), dark, a, 1.7, b); add(g, box(5, 1.1, 0.12), wood, 0, 0.9, -1.8); add(g, box(2.2, 0.14, 1.1), wood, 0, 1, 0.1); for (const s of [-0.6, 0, 0.5]) add(g, cyl(0.1, 0.08, 0.16), plaster, s, 1.15, 0.1); roof(g, 7, 5.6, 1.7, 2.9, th); for (let i = 0; i < 3; i++) add(g, cyl(0.42, 0.34, 0.55, 9), th, -2.4 + i * 0.95, 0.6, 2.9); done(g); for (const a of [-2.4, -1.2, 0, 1.2, 2.4]) C.push({ x: x + a * Math.cos(yaw) - 1.8 * Math.sin(yaw), z: z - a * Math.sin(yaw) - 1.8 * Math.cos(yaw), r: 0.6 }); world.camBlocks.push({ x, z, r: 3.6, h: y + 5 }); }
  // vách thác & hang gấu: đá tảng chồng
  const big = []; for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, k = i / 18; big.push([-41 + s * (8.6 + r() * 2.4 + k * 1.2), k * 25 - 0.5 + r(), -184 - k * 4.5 + r() * 2, 3 + r() * 1.8, 2.6 + r() * 1.6, 3 + r(), r(), r() * 6, r()]); } for (let i = 0; i < 7; i++) big.push([-41 + (r() - 0.5) * 17, -0.5, -181 + r() * 6, 0.8 + r(), 0.8 + r() * 0.5, 0.8 + r(), r(), r() * 6, 0]); for (let i = -7; i <= 7; i++) C.push({ x: -41 + i * 1.7, z: -186.5, r: 1.4 });
  { const [x, z] = CAVE, y = h(x, z); for (let i = 0; i < 17; i++) { const a = -0.22 + i / 16 * (Math.PI + 0.44), c = Math.cos(a), s = Math.sin(a); big.push([x + c * 8.6, y + s * 7.4 + 0.3, z - 12.6 + (i % 2) * 1.3, 3.1 + r() * 0.8, 3 + r() * 0.8, 3.2, r() * 3, r() * 6, r() * 3]); } for (let i = 0; i < 12; i++) big.push([x + (r() - 0.5) * 26, y + 5 + r() * 5, z - 16 - r() * 3, 4, 3.6, 4, r(), r() * 6, r()]);
    const g = site(x, y, z), hole = new THREE.MeshBasicMaterial({ color: 0x070b0a }); add(g, new THREE.CircleGeometry(7.4, 22), hole, 0, 1.2, -13.4).castShadow = false; for (const s of [-1, 1]) { add(g, cyl(0.16, 0.24, 3.2, 6), dark, s * 6.6, 1.5, -6.4); add(g, new THREE.CylinderGeometry(0.5, 0.26, 0.55, 8), dark, s * 6.6, 3.2, -6.4); C.push({ x: x + s * 6.6, z: z - 6.4, r: 0.5 }); } for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = 6 + r() * 5, b = add(g, cyl(0.07, 0.07, 0.9, 5), plaster, Math.cos(a) * q, 0.1, Math.sin(a) * q * 0.7, 1.5, a, 0.2); b.scale.y = 0.7 + r() * 0.6; } done(g); for (let i = -6; i <= 6; i++) C.push({ x: x + i * 1.5, z: z - 12.8, r: 1.6 });
    // lửa đuốc: hai lớp ngọn lửa đung đưa
    for (const s of [-1, 1]) for (const [k, c] of [[1, 0xff7a1e], [0.6, 0xffd460]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.34 * k, 1.1 * k, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) })); f.position.set(x + s * 6.6, y + 3.6 + k * 0.3, z - 6.4); G.add(f); world.anim.push({ o: f, f: (o, t) => { o.scale.set(1 + Math.sin(t * 13 + s) * 0.12, 1 + Math.sin(t * 9 + s * 2) * 0.2, 1); o.rotation.z = Math.sin(t * 7 + s) * 0.12; } }); } }
  inst(rg, tm(0x7f887e, {}, { moss: 0x5f9444, be: 'tang' }), big);
  // cây cỏ nhỏ: lau sậy ven nước, dương xỉ dưới bóng cây, nấm trong rừng trúc, sen trên Nguyệt Hồ
  { const q = rng(771), cho = (n, ok) => { const o = []; for (let t = 0; o.length < n && t < n * 60; t++) { const x = -90 + q() * 192, z = -205 + q() * 210; if (ok(x, z)) o.push([x, h(x, z) - 0.04, z, 0.8 + q() * 0.55, q() * 6.28]); } return o; }, xa = (x, z) => rim(x, z) < 1 && vilD(x, z) > 3 && P(x, z) > 2.4 && !KEEP.some(([c, R]) => Math.hypot(c[0] - x, c[1] - z) < R);
    const M = nhoMat(), sa = cho(240, (x, z) => { const w = W(x, z); return w > -0.9 && w < 0.7 && vn(x * 0.16, z * 0.16) > 0.52 && xa(x, z) && Math.hypot(x + 41, z + 181) > 9; }); for (const a of sa) a[1] = Math.max(a[1], WATER - 0.5);
    nho(world, G, NHO.say(), M, sa); nho(world, G, NHO.duongXi(), M, cho(420, (x, z) => W(x, z) > 2 && !tea(x, z) && xa(x, z) && (x < -14 || vn(x * 0.09 + 5, z * 0.09) > 0.58)), 40); nho(world, G, NHO.nam(), M, cho(150, (x, z) => W(x, z) > 3 && x < -13 && z < -38 && xa(x, z)), 30);
    const la = khom([], 0, 0, [[new THREE.CircleGeometry(0.55, 14, 0.3, 5.7).rotateX(-1.5708), 0x4f9a48], [new THREE.CircleGeometry(0.4, 12, 1.3, 5.7).rotateX(-1.5708).translate(0.78, 0.01, 0.35), 0x66ad50], ...quat(6, (i, t) => [chup(0.09, 0.26, 0, 0, 0, 4).rotateX(0.75).rotateY(t).translate(Math.sin(t) * 0.09 - 0.5, 0.13, Math.cos(t) * 0.09 + 0.5), i % 2 ? 0xffb8d0 : 0xffd8e4])]);
    nho(world, G, la, tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), cho(46, (x, z) => W(x, z) < -1.4 && W(x, z) > -6 && Math.hypot(x - LAKE[0], z - LAKE[1]) < 14).map(a => [a[0], WATER + 0.06, a[2], a[3] * 1.1, a[4]]), 60, 60); }
  function vilOut(x, z) { return vilD(x, z) > 2; }
}

// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ);
  for (let i = 0; i < NX * NZ; i++) { const X = X0 + (i % NX) * CS, Z = Z0 + (i / NX | 0) * CS, e = rim(X, Z), w = B.W[i], p = B.P[i]; let k = w < 0 ? [70, 160, 190] : p < 1.9 ? [205, 172, 116] : e > 1 ? [58, 74, 62] : [84, 132, 66]; if (e <= 1 && w > 0) { const s = 1 + Math.max(-0.25, Math.min(0.25, (B.H[i] - B.H[Math.max(0, i - NX - 1)]) * 0.14)); k = k.map(v => v * s); } I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(38,84,44,.75)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.95, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
