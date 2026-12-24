// Vân Kiếm Lục — map 2: Huyết Phong Lâm. Mê cung khe núi: lối đi dưới đáy, vách đá và rừng phong ở trên, Thần Thụ ở giữa làm mốc.
// Cùng cách làm với map 1: địa hình nướng một lần ra lưới ô; mặt đất, cỏ, tìm đường đều đọc chung bộ dữ liệu đó.
import * as THREE from 'three';
import { gradMap } from './models.js';
import { U, NOISE, CLOUDS, NEAR } from './look.js';
import { buildVillage } from './village.js';
import { mergeByMat } from './npc.js';
import { Scatter, rng, softRamp } from './foliage.js';
import { V, mix, sm, vn, fbm, tm, curve, grass, noiseTex, CANH, nho, NHO, nhoMat } from './map1.js';

// ---------- bố cục: mê cung khe núi. NET gồm các lối (đường cong + nửa bề rộng) và các khoảng trống ----------
const TREE = [0, -98], SHRINE = [4, -200], WEB = [-54, -60], POOLC = [52, -56], CAMP = [-60, -114], INN = [58, -112], LANE = [-26, -152], TOP = [66, -160], POOL = [57, -62];
const E = [[[[0, -8], [1, -22], [0, -36]], 6.2], [[[0, -36], [-20, -44], [-34, -40], [-54, -60]], 5.4], [[[0, -36], [18, -46], [34, -42], [50, -54]], 5.6], [[[0, -36], [3, -52], [-3, -66], [0, -84]], 3.1],
  [[[-54, -60], [-40, -78], [-24, -82], [-8, -94]], 4.6], [[[-54, -60], [-72, -80], [-70, -98], [-60, -114]], 5.2], [[[50, -56], [36, -76], [22, -80], [8, -94]], 4.8], [[[50, -56], [72, -74], [70, -94], [58, -112]], 5.4],
  [[[-60, -114], [-42, -122], [-26, -112], [-8, -100]], 4.6], [[[58, -112], [40, -120], [24, -110], [6, -100]], 4.8], [[[-60, -114], [-62, -136], [-44, -146], [-26, -152]], 5], [[[58, -112], [44, -134], [22, -146], [0, -150], [-26, -152]], 5],
  [[[-26, -152], [-30, -168], [-16, -180], [2, -188]], 6.2], [[[-54, -60], [-74, -56], [-88, -66]], 4], [[[52, -56], [76, -50], [90, -58]], 4], [[[-60, -114], [-80, -122], [-90, -138]], 4]].map(([p, w]) => ({ f: curve(p, 40), w }));
const RAMP = { f: curve([[58, -112], [76, -118], [88, -134], [84, -152], [66, -160]], 40), w: 4 };
const DISC = [[0, -36, 11], [...WEB, 13.5], [...POOLC, 15.5], [...TREE, 21], [...CAMP, 14], [...INN, 14], [...LANE, 9], [...SHRINE, 21], [-88, -66, 7], [90, -58, 7], [-90, -138, 7]];
const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
const pathD = (x, z) => { let b = 1e9; for (const e of E) b = Math.min(b, e.f(x, z)); return Math.min(b, RAMP.f(x, z)); };
const netD = (x, z) => { let b = vilD(x, z) - 9; for (const e of E) b = Math.min(b, e.f(x, z) - e.w); for (const [a, c, r] of DISC) b = Math.min(b, Math.hypot(x - a, z - c) - r); return b; };
const rampD = (x, z) => Math.min(RAMP.f(x, z) - RAMP.w, Math.hypot(x - TOP[0], z - TOP[1]) - 8.5);
const waterD = (x, z) => Math.hypot((x - POOL[0]) * 0.86, z - POOL[1]) - 8 + (vn(x * 0.25, z * 0.25) - 0.5) * 2.4;
const rim = (x, z) => Math.hypot((x - 2) / 100, (z + 92) / 134);
const floorY = z => sm(-60, -205, z) * 4.5;
function edge(x, z) { return (vn(x * 0.17 + 9, z * 0.17) - 0.5) * 2.6 + (vn(x * 0.5, z * 0.5) - 0.5) * 0.9; }
function rawH(x, z, wd, pd, nd, rd) {
  const n = fbm(x * 0.03 + 3, z * 0.03 - 7), v = sm(0, 10, vilD(x, z)); let y = (n - 0.5) * 2.4 * v + floorY(z);
  const j = edge(x, z) * v; let hi = 13.5 + (n - 0.5) * 11 + floorY(z) + sm(0.9, 1.3, rim(x, z)) * (20 + n * 26);
  y = mix(y, y + 1.6, sm(16, 9, Math.hypot(x - TREE[0], z - TREE[1]))); y = mix(y, floorY(-200) + 2.2, sm(17, 14, Math.hypot(x - SHRINE[0], z - SHRINE[1] + 6)));
  const d = Math.min(nd, 40) + j, t = sm(0, 3.4, d) * 0.62 + sm(4.4, 7.4, d) * 0.38; // vách hai tầng, có gờ
  const open = sm(24, 6, vilD(x, z)); hi = mix(hi, 7 + n * 6, open * 0.8);
  let o = mix(y, Math.max(hi, y), t);
  if (rd < 9) { const a = Math.hypot(x - TOP[0], z - TOP[1]), q = a < 9 ? 1 : RAMP.f.t; const ry = mix(floorY(-112), 20.5, sm(0.05, 0.92, q)); o = mix(ry, Math.max(o, 0), sm(0, 3.6, rd + j * 0.5)); if (nd < 0) o = Math.min(o, mix(y, o, sm(-3, 0, nd))); }
  o = mix(o, Math.min(o, 0.2 + floorY(z)), sm(5, 1, wd) * sm(4, 0, d)); return o - sm(1.2, -2.6, wd) * 2.0;
}

// ---------- lưới nướng sẵn ----------
const X0 = -124, Z0 = -256, CS = 1.65, NX = 154, NZ = 212, WATER = -0.05;
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), W = new Float32Array(n), P = new Float32Array(n), F = new Float32Array(n * 2), D = new Float32Array(n);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + k * CS, z = Z0 + j * CS, w = waterD(x, z), nd = netD(x, z), rd = rampD(x, z); P[i] = Math.min(nd, rd) < 14 ? pathD(x, z) : 99; W[i] = w; D[i] = Math.min(nd + edge(x, z) * sm(0, 10, vilD(x, z)), rd); H[i] = rawH(x, z, w, P[i], nd, rd); }
  return B = { H, W, P, F, D };
}
// nội suy đúng theo hai tam giác của ô, để chân nhân vật chạm khít mặt đất
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}


export const field = (x, z) => Math.max(tri(B.H, x, z), WATER - 0.62);
export const wet = (x, z) => field(x, z) < WATER - 0.12 && tri(B.W, x, z) < 0;
export const PLACES = [
  { id: 'to', n: 'Khe Tơ', x: WEB[0], z: WEB[1], r: 15, d: 'Hang ổ Độc Chu, tơ giăng kín lối' }, { id: 'suoi', n: 'Suối Lá Đỏ', x: POOLC[0], z: POOLC[1], r: 16, d: 'Thác nhỏ, lá phong trôi kín mặt nước' }, { id: 'phong', n: 'Phong Thần Thụ', x: TREE[0], z: TREE[1], r: 20, d: 'Cây thần giữa mê cung' },
  { id: 'trai', n: 'Trại Tiều Phu', x: CAMP[0], z: CAMP[1], r: 14, d: 'Khu trại bỏ dở' }, { id: 'quan', n: 'Quán Trà Ven Khe', x: INN[0], z: INN[1], r: 14, d: 'Quán trọ dựa vách đá' }, { id: 'dai', n: 'Vọng Phong Đài', x: TOP[0], z: TOP[1], r: 9, d: 'Đứng đây thấy cả mê cung' },
  { id: 'den', n: 'Đường Đèn Hồ Ly', x: LANE[0], z: LANE[1], r: 14, d: 'Hàng cổng đỏ dẫn tới miếu' }, { id: 'mieuho', n: 'Hồ Ly Miếu', x: SHRINE[0], z: SHRINE[1], r: 21, d: 'Sào huyệt Huyết Hồ Mẫu' }];
const KEEP = [[TREE, 7], [[SHRINE[0], SHRINE[1] - 12], 11], [INN, 6], [CAMP, 6], [TOP, 6]];
export const M2 = {
  boss: SHRINE, walls: true, q1: true, qs: 1, sealed: false, gate: null, nav: [-114, -230, 154, 178], chests: [[-91, -67.5], [93, -58.5], [-92, -141]],
  inside: (x, z, pad = 0) => tri(B.D, x, z) < (pad < 0 ? 0.6 : -0.7 - pad * 0.1),
  clamp(p) { for (let i = 0; i < 5; i++) { const d = tri(B.D, p.x, p.z) + 0.8; if (d <= 0) return; const e = 0.8, gx = tri(B.D, p.x + e, p.z) - tri(B.D, p.x - e, p.z), gz = tri(B.D, p.x, p.z + e) - tri(B.D, p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * d; p.z -= gz / l * d; } },
  ok: (x, z) => tri(B.D, x, z) < -1.6 && vilD(x, z) > 8 && !(M2.sealed && z < -156 && x < 42) && tri(B.W, x, z) > 1.5 && !KEEP.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 1.5),
  mob: () => Math.floor(Math.random() * 3), depth: z => Math.min(1, Math.max(0, (-20 - z) / 170)), wet, places: PLACES,
};
const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }
vec3 vkGrass(vec2 p){ vec4 n = texture2D(tN, p * 0.006), m = texture2D(tN, p * 0.021 + 0.3);
  vec3 c = mix(vec3(0.24, 0.17, 0.05), vec3(0.5, 0.3, 0.07), smoothstep(0.3, 0.72, n.r * 0.6 + m.g * 0.4));
  c = mix(c, vec3(0.58, 0.14, 0.045), smoothstep(0.46, 0.7, n.g * 0.6 + m.b * 0.4) * 0.8);
  return mix(c, vec3(0.2, 0.22, 0.07), smoothstep(0.62, 0.82, n.b * 0.6 + m.r * 0.4) * 0.6); }`;
export function buildMap2(world, G, pal, H) { // H: hàm phụ { decor, circle }
  bake();
  const r = rng(4242), h = (x, z) => tri(B.H, x, z), W = (x, z) => tri(B.W, x, z), P = (x, z) => tri(B.P, x, z), dist = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
  const spread = (n, ok, A = [-92, 104, -214, 48]) => { const o = []; for (let t = 0; o.length < n && t < n * 30; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const D = (x, z) => tri(B.D, x, z), free = (x, z, p) => vilD(x, z) > 2.5 && P(x, z) > p && W(x, z) > p * 0.8 && !KEEP.some(([c, q]) => dist(c, x, z) < q + 1);
  const S = new Scatter(world, G), at = (l, k0, k1, cols, sink = 0.1) => l.map(([x, z]) => { const c = new THREE.Color(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.88 + r() * 0.24); return [x, h(x, z) - sink, z, mix(k0, k1, r()), r() * 6.28, c]; });
  const trunks = [], col = (l, k) => { for (const a of l) { world.colliders.push({ x: a[0], z: a[2], r: k * a[3] }); trunks.push([a[0], a[2], a[3]]); } return l; };
  const apart = (l, d) => { const o = []; for (const p of l) if (!o.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < d)) o.push(p); return o; }, ALL = [X0 + 8, X0 + (NX - 5) * CS, Z0 + 8, Z0 + (NZ - 5) * CS];
  const RED = [0xe0452c, 0xf0682e, 0xf58f36, 0xc9302c, 0xf7b545], look = (x, z) => { const a = Math.hypot(x - TOP[0], z - TOP[1]); return a > 13 && !(a < 46 && (x - TOP[0]) * -0.78 + (z - TOP[1]) * 0.62 > a * 0.72); };
  // trên mặt cao nguyên: rừng phong dày, cây sát mép nghiêng tán ra ngoài khe
  S.put('oak', at(apart(spread(330, (x, z) => { const d = D(x, z); return d > 5.6 && d < 17 && rim(x, z) < 1.1 && look(x, z) && dist([57, -80], x, z) > 7 ? 1 : 0; }, ALL), 5), 0.8, 1.3, RED, 0.5));
  S.put('pine', at(apart(spread(60, (x, z) => { const d = D(x, z); return d > 5 && d < 18 && rim(x, z) < 1.1 && look(x, z) ? 1 : 0; }, ALL), 9), 0.8, 1.35, [0x3f7a5c, 0x4c8a55, 0x2f6a5a], 0.5));
  // dưới đáy khe: thưa, chỉ ở các khoảng trống
  S.put('oak', col(at(apart(spread(60, (x, z) => D(x, z) < -2 && D(x, z) > -7 && free(x, z, 4.4) && dist(SHRINE, x, z) > 23 && dist(TREE, x, z) > 13 ? 1 : 0, ALL), 7.5), 0.6, 0.95, RED), 0.5));
  S.put('bush', at(spread(260, (x, z) => { const d = D(x, z); return d < 0.4 && d > -4 && free(x, z, 2.4) ? 1 : 0; }, ALL), 0.55, 1.15, [0xd8502c, 0xe88a34, 0x9a9a3c, 0xc23a2c]));
  S.finish();
  { const X = new Scatter(world, G, 1e4); X.put('oak', at(apart(spread(420, (x, z) => { const e = rim(x, z); return D(x, z) > 15 && e < 1.5 && look(x, z) ? 1 : 0; }, ALL), 4.6), 1.1, 1.9, [0xd8502f, 0xe87a38, 0xc23c30, 0xeaa044], 0.9)); X.finish(); for (const o of X.L) { o.near.castShadow = false; o.k = 0; } }

  // ---------- dữ liệu cho mặt đất & cỏ: độ cao, bóng cây, đường, bờ nước, mật độ cỏ ----------
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4), sh = new Float32Array(N).fill(1);
  const splat = (cx, cz, R, k) => { const i0 = Math.max(0, Math.floor((cx - R - X0) / CS)), i1 = Math.min(NX - 1, Math.ceil((cx + R - X0) / CS)), j0 = Math.max(0, Math.floor((cz - R - Z0) / CS)), j1 = Math.min(NZ - 1, Math.ceil((cz + R - Z0) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CS - cx, Z0 + j * CS - cz) / R; if (d < 1) sh[j * NX + i] = Math.min(sh[j * NX + i], 1 - k * sm(1, 0.35, d)); } };
  for (const [x, z, s] of trunks) splat(x + 2.6 * s, z - 2 * s, 3.4 * s, 0.42); splat(TREE[0] + 5, TREE[1] - 4, 15, 0.4);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) {
    const x = X0 + k * CS, z = Z0 + j * CS, w = B.W[i], p = B.P[i], vl = vilD(x, z), dd = B.D[i], hp = 1 - sm(1.3, 3.1, Math.min(p, dist(SHRINE, x, z) < 21 ? sm(9, 17, dist(SHRINE, x, z)) * 3 : 99)), sho = sm(2.4, 0.3, w);
    const dn = (vl < 0.4 ? 0 : sm(0.4, 3, vl)) * (1 - hp) * sm(1.2, 3, w) * (dd > 0 && dd < 7 ? 0.05 : 0.8);
    if (dd > -7 && dd < 1) sh[i] = Math.min(sh[i], 1 - 0.42 * sm(-7, 0, dd)); // chân vách tối dần
    hd[i * 4] = half(B.H[i]); hd[i * 4 + 1] = half(sh[i]); hd[i * 4 + 2] = half(dn); hd[i * 4 + 3] = half(1);
    md[i * 4] = hp * 255; md[i * 4 + 1] = sho * 255; md[i * 4 + 2] = 0; md[i * 4 + 3] = 255;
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
        vec3 dirt = mix(vec3(0.4, 0.25, 0.15), vec3(0.58, 0.4, 0.26), n2.g); dirt = mix(dirt, vec3(0.5, 0.47, 0.4), step(0.8, n2.a) * 0.55); float kk = uDet > 0.0 && sl < 0.3 ? smoothstep(32.0, 12.0, distance(cameraPosition, vkP) * (2.4 - 1.4 * uDet)) : 0.0; if (kk > 0.0) { vec2 s1 = vkSoi(p, 0.55, 0.2), s2 = vkSoi(p + 9.3, 0.25, 0.2); dirt = mix(dirt, vec3(0.5, 0.44, 0.38) * s2.y, s2.x * kk * 0.7); dirt = mix(dirt, vec3(0.55, 0.48, 0.42) * s1.y, s1.x * kk); }
        c = mix(c, c * 0.72, pr); c = mix(c, dirt, pk); if (kk > 0.0) { float dn = 0.12 + 0.5 * smoothstep(0.45, 0.65, n1.b); vec4 l1 = vkLa(p, 0.42, dn), l2 = vkLa(p * mat2(0.8, 0.6, -0.6, 0.8) + 5.0, 0.36, dn); c = mix(c, l1.rgb, l1.a * kk * 0.9); c = mix(c, l2.rgb * 0.9, l2.a * kk * 0.9); } // lá phong rụng
        float sk = smoothstep(0.35, 0.62, M.g + e * 0.4); c = mix(c, mix(vec3(0.6, 0.52, 0.33), vec3(0.45, 0.4, 0.3), n2.b), sk * (1.0 - pk)); c = mix(c, vec3(0.12, 0.27, 0.25), smoothstep(0.0, -1.3, vkP.y) * M.g); // cát, đáy suối
        if (sl > 0.1) { float lay = texture2D(tN, vec2((p.x + p.y) * 0.9, vkP.y * 2.6 + n1.r * 9.0) * 0.009).g * 0.75 + n1.b * 0.25, crk = texture2D(tN, vec2((p.x - p.y) * 0.022 + n1.g * 0.03, vkP.y * 0.004)).b, rk = smoothstep(0.2, 0.32, sl + (n1.g - 0.5) * 0.16) * 1.0;
        vec3 rock = mix(vec3(0.25, 0.19, 0.22), vec3(0.62, 0.45, 0.36), smoothstep(0.3, 0.7, lay)); rock *= 1.0 - 0.34 * smoothstep(0.42, 0.3, crk); if (uDet > 0.0) rock = mix(rock, vec3(0.47, 0.35, 0.3), 0.4) * vkVach(tN, vkP, vkN, vec2(3.8, 3.4)); rock = mix(rock, vec3(0.42, 0.2, 0.07), smoothstep(0.56, 0.72, n1.r * 0.7 + texture2D(tN, p * 0.012).b * 0.3) * 0.85); c = mix(c, rock, rk); }
        float sh = texture2D(tH, uv).g, dF = distance(p, uFocus.xz); c *= mix(1.0, sh, mix(0.35, 1.0, smoothstep(uSh * 0.72, uSh, dF)));
        c *= vkNear2(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * mix(1.0, 0.76, smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`); };
    mat.customProgramCacheKey = () => 'm2ground';
    for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) { const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.H[a]); hi = Math.max(hi, B.H[a]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); const c = V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS); g.boundingSphere = new THREE.Sphere(c, Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; G.add(m); } }

  grass(world, G, shared, r, GLSL, 'm2', 'vec3(1.0, 0.4, 0.2)'); water(world, G, shared); props(world, G, r, h, W, P, D, free, spread); H.decor();
  world.mini = minimap(trunks);
}

// ---------- nước ----------
const WFRAG = `#include <common>
#include <fog_pars_fragment>`;
function water(world, G, shared) {
  const pos = [], dat = [], ix = [], id = new Map(), st = 1.2, ax = [40, 74], az = [-78, -46], key = (i, j) => { const k = i * 1000 + j; if (id.has(k)) return id.get(k); const x = ax[0] + i * st, z = az[0] + j * st, n = pos.length / 3; pos.push(x, WATER, z); const u = Math.round((x - X0) / CS), v = Math.round((z - Z0) / CS), q = (v * NX + u) * 2; dat.push(tri(B.W, x, z), B.F[q], B.F[q + 1]); id.set(k, n); return n; };
  for (let i = 0; i < (ax[1] - ax[0]) / st; i++) for (let j = 0; j < (az[1] - az[0]) / st; j++) if (tri(B.W, ax[0] + (i + 0.5) * st, az[0] + (j + 0.5) * st) < 2) { const a = key(i, j), b = key(i + 1, j), c = key(i + 1, j + 1), d = key(i, j + 1); ix.push(a, d, b, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(ix);
  const un = o => { const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, o]); u.uDet = U.uDet; u.tN = shared.tN; u.tH = shared.tH; u.uB = shared.uB; u.uTime = U.uTime; u.uFocus = U.uFocus; return u; };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: true, uniforms: un({ uSky: { value: new THREE.Color(0xf6d8b8) } }),
    vertexShader: `attribute vec3 aW; varying vec3 vW, vP; uniform float uTime;\n#include <fog_pars_vertex>\nvoid main(){ vW = aW; vec3 p = position; p.y += sin(uTime * 1.3 + p.x * 0.5) * 0.02 + sin(uTime * 1.7 + p.z * 0.6) * 0.02; vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `${WFRAG}\nuniform sampler2D tN, tH; uniform vec4 uB; uniform float uTime, uDet; uniform vec3 uSky, uFocus; varying vec3 vW, vP;\n${NOISE}\n${CANH}
      vec4 flow(vec2 p, vec2 f, float k){ float a = fract(uTime * 0.45), b = fract(uTime * 0.45 + 0.5); return mix(texture2D(tN, (p - f * a * 3.0) * k), texture2D(tN, (p - f * b * 3.0) * k + 0.37), abs(a * 2.0 - 1.0)); }
      void main(){ vec2 p = vP.xz, f = vW.yz * 1.0; float sp = length(f); vec2 q = p + vec2(uTime * 0.12, -uTime * 0.09) * (1.0 - sp);
        vec4 a = flow(q, f, 0.05), b = flow(q, f, 0.17); float dep = clamp((-vW.x + (a.b - 0.5) * 1.6) / 4.6, 0.0, 1.0);
        vec3 c = mix(vec3(0.21, 0.6, 0.58), vec3(0.02, 0.21, 0.33), smoothstep(0.05, 0.95, dep)); c = mix(c, vec3(0.07, 0.4, 0.45), smoothstep(0.45, 0.6, a.g) * 0.5);
        vec3 v = normalize(cameraPosition - vP); float fr = pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0); c = mix(c, uSky, fr * 0.62 + smoothstep(0.62, 0.7, a.a * 0.5 + b.g * 0.5) * 0.18);
        vec3 r = reflect(-v, normalize(vec3((b.r - 0.5) * 0.35, 1.0, (b.b - 0.5) * 0.35))); float gl = pow(max(dot(r, normalize(vec3(-0.62, 0.62, 0.48))), 0.0), 90.0); c += vec3(1.0, 0.92, 0.7) * gl * 1.1; // lấp lánh nắng
        if (uDet > 0.0) { float sh = -vW.x + (b.r - 0.5) * 2.0; c = mix(c, vec3(0.05, 0.36, 0.4), 0.35); c = mix(c, vec3(0.42, 0.13, 0.05), smoothstep(3.2, 0.6, sh) * smoothstep(0.75, 0.15, v.y) * 0.3); }
        float st = smoothstep(0.66, 0.74, b.a * 0.55 + a.a * 0.45) * sp * 0.75; // vệt nước chảy
        float e = -vW.x + (b.b - 0.5) * 0.9 + sin(uTime * 1.1 + a.r * 9.0) * 0.12, foam = 1.0 - smoothstep(0.28, 0.42, e), line = smoothstep(0.1, 0.0, abs(e - 1.05 - 0.25 * sin(uTime * 0.8 + a.g * 6.0))) * smoothstep(0.42, 0.55, b.g);
        float dp = distance(p, vec2(57.0, -69.0)); foam = max(foam, smoothstep(7.5, 2.0, dp + b.r * 4.0)); float me = distance(p, uFocus.xz); foam = max(foam, step(vP.y - 0.9, uFocus.y - 1.3) * step(uFocus.y - 1.3, vP.y) * smoothstep(0.1, 0.04, abs(me - 0.65 - fract(uTime * 1.2) * 0.9)) * 0.8 * step(me, 1.6));
        c = mix(c, vec3(0.93, 0.98, 1.0), clamp(max(max(foam, line * 0.55), st), 0.0, 1.0)); if (uDet > 0.0) { vec2 lp = p + vec2(sin(uTime * 0.21 + p.y * 0.2), cos(uTime * 0.17 + p.x * 0.2)) * 0.35; float ln = 0.22 + 0.5 * smoothstep(0.42, 0.6, texture2D(tN, p * 0.03).g); vec4 l1 = vkLa(lp, 0.55, ln), l2 = vkLa(lp + 7.7, 0.46, ln); c = mix(c, l1.rgb, l1.a * 0.95); c = mix(c, l2.rgb, l2.a * 0.95); dep = max(dep, max(l1.a, l2.a)); } gl_FragColor = vec4(c, mix(0.72, 0.95, max(dep, foam)) * smoothstep(-0.55, 0.05, e));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; G.add(m);
  // thác: tấm nước cong từ vách đổ xuống hồ
  const fw = 7, fh = 17, fg = new THREE.PlaneGeometry(fw, 1, 14, 22), F = fg.attributes.position; for (let i = 0; i < F.count; i++) { const u = F.getX(i) / fw, t = 0.5 - F.getY(i), y = fh * (1 - t), bow = Math.pow(1 - t, 4) * 3.6; F.setXYZ(i, 57 + u * fw * (0.82 + t * 0.25), y - 0.6, -70.4 - bow + Math.cos(u * 3.1) * 0.9 + (1 - Math.abs(u) * 2) * 0.4); } fg.computeVertexNormals();
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: un({}), vertexShader: `varying vec2 vU; uniform float uTime;\n#include <fog_pars_vertex>\nvoid main(){ vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `${WFRAG}\nuniform sampler2D tN; uniform float uTime; varying vec2 vU; void main(){ float x = vU.x * 1.7, y = vU.y; vec4 a = texture2D(tN, vec2(x * 0.55, y * 0.32 + uTime * 0.42)), b = texture2D(tN, vec2(x * 1.3 + 0.4, y * 0.55 + uTime * 0.66));
      float s = a.b * 0.45 + b.a * 0.55; vec3 c = mix(vec3(0.24, 0.6, 0.72), vec3(0.62, 0.86, 0.92), smoothstep(0.35, 0.55, s)); c = mix(c, vec3(0.95, 0.99, 1.0), smoothstep(0.55, 0.66, s)); c = mix(c, vec3(0.96), smoothstep(0.2, 0.0, y + (a.g - 0.5) * 0.2) * 0.9); c *= 0.9 + 0.12 * y;
      float ed = smoothstep(0.0, 0.1, vU.x + (b.b - 0.5) * 0.14) * smoothstep(1.0, 0.9, vU.x + (b.b - 0.5) * 0.14); gl_FragColor = vec4(c, ed * (0.8 + 0.2 * step(0.5, s)));
      #include <colorspace_fragment>
      #include <fog_fragment>
      }` }), fall = new THREE.Mesh(fg, fm); fall.renderOrder = 2; G.add(fall);
  // bụi nước dưới chân thác
  const n = 110, pg = new THREE.BufferGeometry(), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = Math.random(); q[i * 3 + 1] = Math.random(); q[i * 3 + 2] = Math.random(); } pg.setAttribute('position', new THREE.BufferAttribute(q, 3)); pg.boundingSphere = new THREE.Sphere(V(57, 3, -68), 14);
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: `uniform float uTime; varying float a; void main(){ float t = fract(position.x * 7.0 + uTime * (0.16 + position.y * 0.12)); vec3 w = vec3(57.0 + (position.y - 0.5) * 8.0, t * 4.5 - 0.3, -69.6 + position.z * 4.0 + t * 4.5); a = sin(t * 3.1416) * 0.15; vec4 m = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (90.0 + 130.0 * t) * 9.0 / -m.z; }`, fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.95, 0.99, 1.0), a * smoothstep(0.5, 0.0, d)); }` }), pts = new THREE.Points(pg, pm); pts.renderOrder = 3; G.add(pts);
}

function props(world, G, r, h, W, P, D, free, spread) {
  const C = world.colliders, stone = tm(0xb8b2a2, {}, { be: 'da' }), wood = tm(0x7d4f33, {}, { be: 'go' }), dark = tm(0x4a3022), red = tm(0xb23a2a, {}, { be: 'go' }), gold = tm(0xe0b654), tile = tm(0x5a2a2a, { side: THREE.DoubleSide }, { be: 'ngoi' }), plaster = tm(0xe4d9bf, {}, { be: 'vua' }), glow = new THREE.MeshBasicMaterial({ color: 0xffc27a });
  const site = (x, y, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; G.add(g); return g; }, add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, c, s = 8) => new THREE.CylinderGeometry(a, b, c, s), hide = (o, x, z, R) => world.anim.push({ o, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < R; } }), done = (g, R = 0) => { mergeByMat(g); for (const m of g.children) m.geometry.computeBoundingSphere(); if (R) hide(g, g.position.x, g.position.z, R); };
  const inst = (geo, m, l, sh = true) => { const o = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromEuler(e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) o.setColorAt(i, c.set(a[9])); }); o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
  const roof = (g, w, d, H, y, m = tile) => { const s = new THREE.Shape(), D = d / 2, t = 0.22; s.moveTo(-D - 0.45, 0.62); s.quadraticCurveTo(-D * 0.55, H * 0.12, 0, H); s.quadraticCurveTo(D * 0.55, H * 0.12, D + 0.45, 0.62); s.lineTo(D + 0.3, 0.62 - t); s.quadraticCurveTo(D * 0.5, H * 0.12 - t, 0, H - t); s.quadraticCurveTo(-D * 0.5, H * 0.12 - t, -D - 0.3, 0.62 - t); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 7, steps: 6 }); e.translate(0, 0, -w / 2); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + k * k * k * 0.45); } e.rotateY(Math.PI / 2); e.computeVertexNormals(); add(g, e, m, 0, y, 0); add(g, box(w * 0.86, 0.3, 0.36), dark, 0, y + H + 0.05, 0); for (const k of [-1, 1]) add(g, box(0.5, 0.42, 0.3), gold, k * w * 0.45, y + H + 0.18, 0, 0, 0, k * 0.5); };

  buildVillage(world, G, 'maple', () => h(0, 4), tm);
  const M4 = new THREE.Matrix4(), fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a3a).multiplyScalar(1.5) }), lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a34).multiplyScalar(1.35) }), foxM = tm(0xd8d0c4), rope = tm(0x6a4a30);
  const lamps = [], lamp = (x, y, z, s = 1) => lamps.push([x, y, z, 0.23 * s, 0.3 * s, 0.23 * s]);
  // đá chân vách
  const rg = new THREE.IcosahedronGeometry(1, 2), rp = rg.attributes.position, dirs = Array.from({ length: 15 }, () => [V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.56 + r() * 0.24]), rv = V(); for (let i = 0; i < rp.count; i++) { rv.fromBufferAttribute(rp, i); for (const [d, q] of dirs) { const o = rv.dot(d) - q; if (o > 0) rv.addScaledVector(d, -o); } rp.setXYZ(i, rv.x, rv.y, rv.z); } rg.computeVertexNormals(); { const n = rg.attributes.normal, q = V(); for (let i = 0; i < n.count; i++) { q.fromBufferAttribute(rp, i).normalize(); rv.fromBufferAttribute(n, i).lerp(q, 0.26).normalize(); n.setXYZ(i, rv.x, rv.y, rv.z); } }
  const rk = spread(330, (x, z) => { const d = D(x, z); return d > -1.8 && d < 0.6 && P(x, z) > 2.6 && vilD(x, z) > 9 && Math.hypot(x - TOP[0], z - TOP[1]) > 15 ? 1 : 0; }, [-118, 124, -240, 20]).map(([x, z]) => { const s = 0.4 + r() * r() * 2; return [x, h(x, z) + s * 0.1, z, s * 1.2, s * (0.7 + r() * 0.5), s, r() * 0.5, r() * 6, r() * 0.5]; });
  // cột đá đứng tạo dáng cho vách
  for (const [x, z] of spread(150, (x, z) => { const d = D(x, z); return d > 1.2 && d < 3.4 && Math.hypot(x - TOP[0], z - TOP[1]) > 17 && vilD(x, z) > 14 && Math.hypot(x - 57, z + 72) > 7 ? 1 : 0; }, [-118, 124, -240, 20])) { const s = 1.5 + r() * 1.6, y = h(x, z); rk.push([x, y - 1 + r() * 2, z, s, s * (1.5 + r() * 1.4), s * 0.95, r() * 0.24, r() * 6, r() * 0.24]); }
  inst(rg, tm(0x9a7468, {}, { moss: 0x9c5a38, occl: true, be: 'tang' }), rk);
  { const q = rng(772), cho = (n, ok) => { const o = []; for (let t = 0; o.length < n && t < n * 80; t++) { const x = -110 + q() * 230, z = -235 + q() * 240; if (ok(x, z)) o.push([x, h(x, z) - 0.04, z, 0.75 + q() * 0.6, q() * 6.28]); } return o; }, xa = (x, z) => { const d = D(x, z); return d < 0.2 && d > -4.5 && P(x, z) > 2.6 && W(x, z) > 1 && vilD(x, z) > 9 && !KEEP.some(([c, R]) => Math.hypot(c[0] - x, c[1] - z) < R); }, M = nhoMat();
    nho(world, G, NHO.duongXi(0x5a3a1c, 0xd8853a), M, cho(380, (x, z) => xa(x, z) && vn(x * 0.1, z * 0.1) > 0.42), 40); nho(world, G, NHO.nam(0xd8a04a), M, cho(130, xa), 30); } // dương xỉ úa và nấm dưới chân vách
  // Phong Thần Thụ
  { const [x, z] = TREE, y = h(x, z), g = site(x, y, z), T = tm(0x6a4436, {}, { moss: 0x9a4a2a, be: 'vo' }), K = 1.75, seg = (a, b, r0, r1, s = 8) => { a.multiplyScalar(K); b.multiplyScalar(K); const d = b.clone().sub(a), c = new THREE.CylinderGeometry(r1 * K, r0 * K, d.length(), s, 1); c.translate(0, d.length() / 2, 0); const o = add(g, c, T, a.x, a.y, a.z); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
    seg(V(0, -1, 0), V(0.5, 3.6, 0), 2.1, 1.45, 10); seg(V(0.5, 3.6, 0), V(-0.4, 9.4, 0.3), 1.45, 0.95, 9); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, q = 3.2 + (i % 3) * 0.8; seg(V(Math.cos(a) * q, -0.6, Math.sin(a) * q), V(Math.cos(a) * 0.8, 1.9, Math.sin(a) * 0.8), 0.28, 0.65, 6); } for (let i = 0; i < 9; i++) { const a = i * 0.75, l = 4.4 + (i % 3); seg(V(0, 6.4 + i * 0.35, 0.1), V(Math.cos(a) * l, 10.6 + (i % 2) * 1.4, Math.sin(a) * l), 0.5, 0.16, 6); }
    done(g); C.push({ x, z, r: 5.4 }); world.camBlocks.push({ x, z, r: 3.6, h: y + 12 });
    const cr = new Scatter(world, G, 1e4), l = []; for (let i = 0; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(i / 40) * 14.5; l.push([x + Math.cos(a) * q, y + 21 - q * q * 0.034 + r() * 1.6, z + Math.sin(a) * q, 2.0 + r() * 0.6, r() * 6, new THREE.Color([0xe23c2a, 0xf25a2c, 0xf98a34, 0xcc2a2a][i % 4]), 0.95]); } cr.put('crown', l); cr.finish();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 5 + (i % 6) * 1.7; lamp(x + Math.cos(a) * q, y + 8 + (i * 7 % 5) * 1.5, z + Math.sin(a) * q, 1.15); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; add(g, box(2.2, 0.6, 0.9), stone, Math.cos(a) * 9, 0.05, Math.sin(a) * 9, 0, -a + Math.PI / 2, 0); } }
  // tơ nhện
  { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.translate(128, 128); const n = 13; for (let i = 0; i < n; i++) { const a = i / n * 6.283; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * 126, Math.sin(a) * 126); q.stroke(); } for (let k = 1; k < 9; k++) { q.lineWidth = 1.5; q.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, R = k * 14.5, b = (i - 0.5) / n * 6.283; i ? q.quadraticCurveTo(Math.cos(b) * R * 0.86, Math.sin(b) * R * 0.86, Math.cos(a) * R, Math.sin(a) * R) : q.moveTo(R, 0); } q.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const wm = new THREE.MeshBasicMaterial({ map: t, color: 0xf4eeff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), [x, z] = WEB, y = h(x, z);
    for (const [a, b, hh, s, ry, rx] of [[-7, -8, 5, 10, 0.5, 0], [8, -7, 6, 9, -0.7, 0.1], [-10, 5, 5.5, 9, 1.4, -0.1], [2, -11, 7, 11, 0.05, 0.15], [9, 6, 4.5, 8, -1.2, 0], [-2, 0, 11, 17, 0.4, 1.35], [-22, -4, 5, 9, 1.1, 0]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), wm); o.position.set(x + a, y + hh, z + b); o.rotation.set(rx, ry, a); G.add(o); }
    const cc = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, q2 = 4.5 + (i % 4) * 2.2; cc.push([x + Math.cos(a) * q2, y + (i % 3 ? 3.4 + (i % 5) * 0.8 : 0.5), z + Math.sin(a) * q2, 0.6, i % 3 ? 1.3 : 0.75, 0.6]); } inst(new THREE.SphereGeometry(1, 12, 9), tm(0xe8e2ee), cc); inst(cyl(0.02, 0.02, 1, 4), tm(0xf4eeff), cc.filter((a, i) => i % 3).map(a => [a[0], a[1] + 4.6, a[2], 1, 7, 1]), false); }
  // trại tiều phu
  { const [x, z] = CAMP, y = h(x, z), g = site(x, y, z, 0.4), cl = tm(0xd8c096, { side: THREE.DoubleSide }), end = tm(0xe0b878); const tent = (a, b, ry) => { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(0, 2.5); s.lineTo(1.9, 0); const t = new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }); add(g, t, cl, a, 0, b, 0, ry); }; tent(-6, -5, 0.5); tent(3.5, -7.5, -0.35);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) { add(g, cyl(0.42, 0.42, 4.2, 9), wood, 7 + i * 0.86 + k * 0.43, 0.42 + k * 0.74, 1.5, Math.PI / 2, 0, 0); add(g, new THREE.CircleGeometry(0.36, 9), end, 7 + i * 0.86 + k * 0.43, 0.42 + k * 0.74, 3.62); } for (const [a, b, s] of [[-4, 4, 0.7], [-7, 2, 0.55], [2, 6, 0.6], [5, 7, 0.5]]) { add(g, cyl(s, s * 1.2, 0.7, 10), wood, a, 0.3, b); add(g, new THREE.CircleGeometry(s * 0.9, 10), end, a, 0.66, b, -Math.PI / 2); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785; add(g, new THREE.IcosahedronGeometry(0.3, 0), stone, Math.cos(a) * 1.1, 0.12, Math.sin(a) * 1.1); } add(g, new THREE.ConeGeometry(0.55, 1.5, 7), fire, 0, 0.8, 0); add(g, new THREE.ConeGeometry(0.3, 2, 6), glow, 0.1, 0.9, 0.1); done(g, 70); for (const [a, b, q] of [[0, 0, 1.2], [-5, -3.4, 1.9], [3, -5.6, 1.9], [8.3, 0.4, 1.8], [8.3, 2.6, 1.8]]) C.push({ x: x + a * Math.cos(0.4) + b * Math.sin(0.4), z: z - a * Math.sin(0.4) + b * Math.cos(0.4), r: q }); }
  // quán trà: nhà hai tầng tựa vách
  { const [x, z] = INN, y = h(x, z), g = site(x + 3, y, z - 4, -0.65); add(g, box(11, 0.7, 8), stone, 0, 0.1, 0); add(g, box(9, 3.2, 6), plaster, 0, 2, -0.6); for (const a of [-4.5, -1.5, 1.5, 4.5]) add(g, cyl(0.2, 0.22, 3.4), red, a, 2, 3.2); add(g, box(2, 2.4, 0.2), dark, 0, 1.6, 2.45); for (const s of [-1, 1]) { add(g, box(1.8, 1.4, 0.12), glow, s * 2.9, 2.2, 2.44); for (let i = -2; i <= 2; i++) add(g, box(0.07, 1.5, 0.1), wood, s * 2.9 + i * 0.36, 2.2, 2.5); } roof(g, 11.5, 9, 1.7, 3.5); add(g, box(7, 2.4, 4.4), plaster, 0, 6, -0.6); for (const s of [-2, 0, 2]) add(g, box(1.2, 1.2, 0.12), glow, s, 6.1, 1.64); roof(g, 9, 6.8, 1.9, 7);
    for (const [a, b] of [[-4, 6], [0.5, 7], [4.5, 6]]) { add(g, cyl(0.8, 0.8, 0.12, 12), wood, a, 0.95, b); add(g, cyl(0.12, 0.2, 0.9), dark, a, 0.45, b); for (const s of [-1.2, 1.2]) add(g, cyl(0.3, 0.3, 0.5, 9), wood, a + s, 0.25, b); } done(g, 85); for (let a = -4.4; a <= 4.5; a += 1.47) for (const b of [-3.6, -1.6, 0.6, 2.6]) C.push({ x: x + 3 + a * Math.cos(-0.65) + b * Math.sin(-0.65), z: z - 4 - a * Math.sin(-0.65) + b * Math.cos(-0.65), r: 1.1 }); world.camBlocks.push({ x: x + 3, z: z - 4, r: 5.8, h: y + 10 }); const c = Math.cos(-0.65), s = Math.sin(-0.65); for (const a of [-4.4, -1.5, 1.5, 4.4]) lamp(x + 3 + a * c + 4 * s, y + 3.3, z - 4 - a * s + 4 * c, 1.1); }
  // Vọng Phong Đài
  { const [x, z] = [TOP[0] + 3.2, TOP[1] - 3], y = h(x, z), g = site(x, y, z, 0.6); add(g, cyl(4.6, 4.9, 0.7, 6), stone, 0, 0.1, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(g, cyl(0.17, 0.19, 3.8), red, Math.cos(a) * 3.6, 2.2, Math.sin(a) * 3.6); lamp(x + Math.cos(a - 0.6) * 4.3, y + 3.6, z + Math.sin(a - 0.6) * 4.3); } add(g, new THREE.ConeGeometry(5.8, 2.4, 6), tile, 0, 5.2, 0, 0, Math.PI / 6); add(g, new THREE.SphereGeometry(0.35, 10, 8), gold, 0, 6.6, 0); done(g, 120); C.push({ x, z, r: 4.9 }); world.camBlocks.push({ x, z, r: 6, h: y + 8 }); }
  // tượng hồ ly
  const foxes = [], fox = (x, y, z, s, ry) => foxes.push([x, y, z, s, s, s, 0, ry, 0]), foxGeo = () => { const q = new THREE.Group(), a = (geo, px, py, pz, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = add(q, geo, foxM, px, py, pz, rx, 0, rz); o.scale.set(sx, sy, sz); return o; }, sp = new THREE.SphereGeometry(1, 14, 10); a(box(1.5, 0.5, 1.9), 0, 0.2, 0); a(sp, 0, 1.15, -0.25, 0.5, 0, 0.52, 0.85, 0.6); a(sp, 0, 1.85, 0.2, 0, 0, 0.4, 0.55, 0.38); a(sp, 0, 2.55, 0.35, 0, 0, 0.42, 0.38, 0.42); a(new THREE.ConeGeometry(0.2, 0.7, 8), 0, 2.45, 0.86, 1.6); for (const k of [-1, 1]) { a(new THREE.ConeGeometry(0.17, 0.6, 5), k * 0.25, 3, 0.25, -0.1, -k * 0.25); a(cyl(0.13, 0.15, 1.3), k * 0.24, 1, 0.55); a(new THREE.ConeGeometry(0.24, 1.9, 7), k * 0.55, 1.7, -0.9, -0.5, -k * 0.5); } a(new THREE.ConeGeometry(0.26, 2.2, 7), 0, 1.9, -1, -0.45); mergeByMat(q); return q.children[0].geometry; };
  // cổng đỏ mái cong dọc Đường Đèn
  { const f = E[12].f, all = new THREE.Group(), gate = (x, z, a, w, H) => { const y = h(x, z), g = site(x, y, z, a); for (const s of [-1, 1]) { add(g, cyl(0.3, 0.36, H), red, s * w, H / 2, 0); add(g, box(1, 0.7, 1), stone, s * w, 0.2, 0); C.push({ x: x + Math.cos(a) * s * w, z: z - Math.sin(a) * s * w, r: 0.55 }); lamp(x + Math.cos(a) * s * (w - 1), y + H - 1.6, z - Math.sin(a) * s * (w - 1), 1.2); } add(g, box(w * 2 + 1.8, 0.45, 0.5), red, 0, H, 0); add(g, box(w * 2, 0.3, 0.35), gold, 0, H - 0.9, 0); add(g, box(2.2, 1, 0.25), dark, 0, H - 0.45, 0.1); roof(g, w * 2 + 3, 1.7, 1, H + 0.05); all.add(g); };
    for (let i = 0; i < 6; i++) { const k = 4 + i * 6, p = f.P[k], q = f.P[k + 1], a = Math.atan2(q.x - p.x, q.z - p.z); gate(p.x, p.z, a, 4.2, 5.4); if (!i) M2.gate = { x: p.x, z: p.z, a }; }
    G.add(all); all.updateMatrixWorld(true); done(all); hide(all, -22, -168, 85);
    for (let i = 0; i < 5; i++) { const k = 7 + i * 6, p = f.P[k], q = f.P[k + 1], L = Math.hypot(q.x - p.x, q.z - p.z), nx = (q.z - p.z) / L, nz = -(q.x - p.x) / L; for (const s of [-1, 1]) { const x = p.x + nx * s * 4.4, z = p.z + nz * s * 4.4; fox(x, h(x, z), z, 0.62, Math.atan2(-nx * s, -nz * s)); C.push({ x, z, r: 0.7 }); } } }
  // Hồ Ly Miếu
  const banM = tm(0xb01f28, { side: THREE.DoubleSide });
  { const [x, z0] = SHRINE, z = z0 - 12, y = h(x, z0), g = site(x, y, z); add(g, box(26, 1.6, 13), stone, 0, 0.5, 0); add(g, box(9, 1, 3), stone, 0, 0.2, 7.6); add(g, box(17, 4.4, 8), tm(0x7a1f22), 0, 3.4, -0.8); add(g, box(3.6, 3.4, 0.2), dark, 0, 2.9, 3.25); for (const s of [-1, 1]) for (const k of [4.2, 7]) add(g, box(1.9, 2.2, 0.12), glow, s * k, 3.3, 3.25); for (let i = 0; i < 6; i++) { add(g, cyl(0.32, 0.36, 4.8), red, -10 + i * 4, 3.5, 5); lamp(x - 10 + i * 4, y + 4.7, z + 5.6, 1.4); } add(g, box(22, 0.5, 0.6), gold, 0, 5.7, 5); roof(g, 24, 14.5, 3, 5.6); add(g, box(12, 2.6, 5.6), tm(0x7a1f22), 0, 9.2, -0.8); for (const s of [-3.4, 0, 3.4]) add(g, box(1.8, 1.4, 0.12), glow, s, 9.3, 2.06); roof(g, 15.5, 9.4, 2.7, 10.2);
    done(g, 125); for (let a = -12.6; a <= 12.7; a += 1.4) C.push({ x: x + a, z: z + 5.6, r: 1.2 }); world.camBlocks.push({ x, z: z - 2, r: 7.5, h: y + 14 }); const fl = site(x, 0, z0); for (const s of [-1, 1]) (C.push({ x: x + s * 8, z: z + 12, r: 1.9 })), fox(x + s * 8, y, z + 12, 1.55, -s * 0.35 + 0); for (let i = 0; i < 9; i++) { const a = -0.25 + i / 8 * (Math.PI + 0.5), px = x + Math.cos(a) * 17.5, pz = z0 + 1 + Math.sin(a) * 15, py = h(px, pz), b = new THREE.Group(); b.position.set(px - x, py, pz - z0); b.rotation.y = -a - Math.PI / 2; if (Math.abs(px - x + 4) < 5 && pz > z0) continue; add(b, cyl(0.13, 0.16, 7.5), dark, 0, 3.6, 0); add(b, box(1.7, 0.14, 0.14), dark, 0, 6.9, 0.1); add(b, new THREE.PlaneGeometry(1.4, 4.6), banM, 0, 4.5, 0.14); add(b, new THREE.CircleGeometry(0.42, 16), gold, 0, 5.2, 0.17); fl.add(b); } done(fl, 125); } 
  // cầu treo bắc ngang miệng khe (chỉ để ngắm)
  for (const [ei, u, lift] of [[1, 0.42, 0], [9, 0.45, 0], [11, 0.5, 0], [5, 0.5, 0]]) { const f = E[ei].f, k = Math.floor(u * 40), p = f.P[k], q = f.P[k + 1], L = Math.hypot(q.x - p.x, q.z - p.z), nx = (q.z - p.z) / L, nz = -(q.x - p.x) / L, R = 13, ya = h(p.x + nx * R, p.z + nz * R), yb = h(p.x - nx * R, p.z - nz * R), a = Math.atan2(nx, nz), pl = [], ro = [];
    for (let i = 0; i <= 44; i++) { const t = i / 44, d = mix(R, -R, t), y = mix(ya, yb, t) - Math.sin(t * Math.PI) * 1.9 + 0.25, x = p.x + nx * d, z = p.z + nz * d; pl.push([x, y, z, 1.9, 0.1, 0.46, 0, a, 0, i % 3 ? 0x9b6a44 : 0x7a4f34]); for (const s of [-1, 1]) { const X = x + Math.cos(a) * s * 0.95, Z = z - Math.sin(a) * s * 0.95; ro.push([X, y + 1, Z, 0.07, 0.07, 0.66, 0, a, 0]); if (i % 4 === 0) ro.push([X, y + 0.5, Z, 0.06, 1, 0.06, 0, a, 0]); if (i % 11 === 5 && s > 0) lamp(X, y - 0.7, Z, 1); } } inst(box(1, 1, 1), tm(0xffffff), pl); inst(box(1, 1, 1), rope, ro, false); }
  // đèn cột chỉ đường: mỗi nhánh một màu dây
  { const po = []; for (const [ei, n] of [[0, 3], [1, 5], [2, 5], [5, 5], [7, 5], [10, 4], [11, 7], [8, 4], [9, 4]]) for (let i = 1; i <= n; i++) { const f = E[ei].f, k = Math.min(39, Math.floor(i / (n + 1) * 40)), p = f.P[k], q = f.P[k + 1], L = Math.hypot(q.x - p.x, q.z - p.z), s = i % 2 ? 1 : -1, w = E[ei].w - 1.9, x = p.x + (q.z - p.z) / L * s * w, z = p.z - (q.x - p.x) / L * s * w, y = h(x, z); po.push([x, y + 1.3, z, 0.12, 2.8, 0.12]); const e = Math.atan2(-(q.x - p.x), -(q.z - p.z)) + (s > 0 ? 0 : Math.PI), ux = -(q.z - p.z) / L * s, uz = (q.x - p.x) / L * s; po.push([x + ux * 0.4, y + 2.62, z + uz * 0.4, 0.09, 0.09, 0.95, 0, Math.atan2(ux, uz), 0]); lamp(x + ux * 0.75, y + 2.16, z + uz * 0.75, 1.15); } inst(box(1, 1, 1), dark, po); }
  inst(foxGeo(), foxM, foxes);
  inst(new THREE.SphereGeometry(1, 12, 9), lampM, lamps, false); inst(new THREE.CylinderGeometry(0.55, 0.62, 0.24, 9), dark, lamps.flatMap(a => [[a[0], a[1] + a[4], a[2], a[3], a[4], a[3]], [a[0], a[1] - a[4], a[2], a[3], a[4], a[3]]]), false);
}
// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ);
  for (let i = 0; i < NX * NZ; i++) { const X = X0 + (i % NX) * CS, Z = Z0 + (i / NX | 0) * CS, e = B.D[i] + 1, w = B.W[i], p = B.P[i]; let k = w < 0 ? [70, 160, 190] : p < 1.9 && e < 1 ? [205, 172, 116] : e > 1 ? [104, 44, 34] : [150, 96, 52]; if (e <= 1 && w > 0) { const s = 1 + Math.max(-0.25, Math.min(0.25, (B.H[i] - B.H[Math.max(0, i - NX - 1)]) * 0.14)); k = k.map(v => v * s); } I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(90,30,22,.75)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.95, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
