// Vân Kiếm Lục — map 3: Hàn Băng Nguyên. Vòng tròn quanh hồ băng: đi đường bờ thì an toàn, cắt ngang mặt hồ thì nhanh nhưng trơn.
// Địa hình nướng một lần ra lưới ô như map 1, 2; mặt hồ là một tấm băng phẳng có vết nứt, bọt khí và vài hố nước hở.
import * as THREE from 'three';
import { U, NOISE, CLOUDS, NEAR } from './look.js';
import { buildVillage } from './village.js';
import { mergeByMat } from './npc.js';
import { CLEAR3 } from './quest3.js';
import { Scatter, rng, softRamp } from './foliage.js';
import { V, mix, sm, vn, fbm, tm, curve, noiseTex } from './map1.js';

// ---------- bố cục ----------
const C0 = [0, -108], HEART = [-4, -112], SHIP = [23, -90], PIER = [0, -63], SPRING = [-90, -92], PILLAR = [-68, -156], CAMP = [84, -78], CAVE = [76, -150], PALACE = [0, -208];
const SPA = [-93, -94], HOLES = [[-26, -86, 3.4], [14, -132, 3], [-22, -136, 2.6], [36, -112, 3.1]];
export const TOWERS = [[52, -46], [-80, -122], [36, -180]]; // ba Phong Hỏa Đài
const RING = curve([[0, -44], [-34, -52], [-60, -76], [-68, -108], [-58, -142], [-32, -164], [0, -171], [32, -164], [58, -142], [68, -108], [60, -76], [34, -52], [0, -44]], 96);
const PATHS = [RING, curve([[0, -8], [2, -24], [0, -44]], 16), curve([[0, -171], [-2, -184], [0, -198]], 12), curve([[-66, -96], [-78, -90], [-86, -90]], 10), curve([[-54, -147], [-62, -152], [-70, -158]], 10), curve([[63, -84], [74, -78], [82, -78]], 10), curve([[56, -145], [66, -148], [74, -148]], 10)];
const pathD = (x, z) => { let b = 1e9; for (const f of PATHS) b = Math.min(b, f(x, z)); return b; };
const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
const rim = (x, z) => Math.hypot(x / 112, (z + 98) / 134);
const lakeD = (x, z) => (Math.hypot(x / 53, (z - C0[1]) / 47) - 1) * 48 + (vn(x * 0.11 + 4, z * 0.11) - 0.5) * 7 + (vn(x * 0.4, z * 0.4) - 0.5) * 1.2;
const heartD = (x, z) => Math.hypot(x - HEART[0], z - HEART[1]) - 9 + (vn(x * 0.3, z * 0.3 + 9) - 0.5) * 2.4;
const waterD = (x, z) => Math.max(lakeD(x, z), -heartD(x, z)); // <0: mặt băng
const spaD = (x, z) => Math.hypot((x - SPA[0]) * 0.9, z - SPA[1]) - 6.4 + (vn(x * 0.35, z * 0.35) - 0.5) * 1.8;
const ICE = -0.2;
function rawH(x, z, w, pd) {
  const n = fbm(x * 0.028 + 21, z * 0.028 - 4), v = sm(0, 13, vilD(x, z)); let y = v * (0.7 + n * 5.4 + Math.abs(vn(x * 0.06, z * 0.06 + 5) - 0.5) * 2.6);
  y = mix(y, y * 0.55 + 0.4, sm(6, 1, pd) * v); // lối đi bị giẫm lún xuống
  for (const [c, R, h] of [[CAMP, 15, 2.4], [SPRING, 14, 2], [CAVE, 13, 3], [PALACE, 25, 6.4], [TOWERS[0], 8, 4.4], [TOWERS[1], 8, 4.6], [TOWERS[2], 8, 5.2]]) y = mix(y, h, sm(R + (h > 6 ? 15 : 9), R - 4, Math.hypot(x - c[0], z - c[1])));
  const e = rim(x, z) + (n - 0.5) * 0.14; y += sm(0.95, 1.3, e) * (34 + n * 44) + sm(0.97, 1.08, e) * (vn(x * 0.13, z * 0.13) - 0.35) * 9;
  const hd = heartD(x, z); if (hd < 3) y = mix(y, ICE + 0.2 + sm(0, -7, hd) * 1.6, sm(9, 2, lakeD(x, z)));
  y = mix(y, ICE + 0.55, sm(9, 1.5, w)); y -= sm(1.2, -3, w) * 3; const s = spaD(x, z); return mix(y, 1.7, sm(3, 0.6, s)) - sm(0.6, -2.4, s) * 1.15;
}

// ---------- lưới nướng sẵn ----------
const X0 = -128, Z0 = -252, CS = 1.65, NX = 156, NZ = 188;
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), W = new Float32Array(n), P = new Float32Array(n);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + k * CS, z = Z0 + j * CS, w = waterD(x, z); P[i] = rim(x, z) < 1.12 ? pathD(x, z) : 99; W[i] = w; H[i] = rawH(x, z, w, P[i]); }
  return B = { H, W, P };
}
// nội suy đúng theo hai tam giác của ô, để chân nhân vật chạm khít mặt đất
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}
const holeD = (x, z) => { let b = 99; for (const [a, c, r] of HOLES) b = Math.min(b, Math.hypot(x - a, z - c) - r); return b; };
export function field(x, z) { const h = tri(B.H, x, z); if (tri(B.W, x, z) > 2) return h; const d = holeD(x, z); return Math.max(h, ICE - 0.62 * sm(0.3, -0.5, d)); }
const spa = (x, z) => Math.hypot(x - SPA[0], z - SPA[1]) < 10 && tri(B.H, x, z) < 1.25;
export const wet = (x, z) => holeD(x, z) < 0 || spa(x, z);
export const PLACES = [
  { id: 'ben', n: 'Bến Băng', x: PIER[0], z: PIER[1] + 4, r: 12, d: 'Đứng đây thấy cả mặt hồ. Muốn nhanh thì bước xuống băng' }, { id: 'thuyen', n: 'Thuyền Cổ', x: SHIP[0], z: SHIP[1], r: 12, d: 'Con thuyền kẹt trong băng ba trăm năm' }, { id: 'tam', n: 'Băng Tâm', x: HEART[0], z: HEART[1], r: 11, d: 'Tinh thể khổng lồ giữa hồ, chưa bao giờ tan' },
  { id: 'noan', n: 'Noãn Tuyền', x: SPRING[0], z: SPRING[1], r: 13, d: 'Suối nước nóng, ngâm mình là hồi máu' }, { id: 'cot', n: 'Rừng Cột Băng', x: PILLAR[0], z: PILLAR[1], r: 17, d: 'Cột băng cao hơn cây, gió thổi qua nghe như tiếng sáo' }, { id: 'san', n: 'Trại Săn Tuyết', x: CAMP[0], z: CAMP[1], r: 14, d: 'Lều da của thợ săn phương bắc' },
  { id: 'dong', n: 'Hàn Băng Động', x: CAVE[0], z: CAVE[1], r: 13, d: 'Cửa hang phát sáng xanh trong vách núi' }, { id: 'cung', n: 'Băng Cung', x: PALACE[0], z: PALACE[1], r: 22, d: 'Cung điện của Băng Giao Vương' }];
const KEEP = [[HEART, 9], [SHIP, 9], [CAMP, 9], [SPRING, 8], [CAVE, 9], [PALACE, 20], ...TOWERS.map(t => [t, 4])];
export const M3 = {
  boss: PALACE, sun: [2.6, 1.1], qs: 2, q1: true, nav: [-112, -232, 150, 179], chests: [[31, -86], [-74, -163], [81, -157]],
  inside: (x, z, pad = 0) => rim(x, z) < 0.985 - pad / 110,
  clamp(p) { const e = rim(p.x, p.z); if (e > 0.985) { const k = 0.985 / e; p.x *= k; p.z = -98 + (p.z + 98) * k; } },
  ok: (x, z) => rim(x, z) < 0.93 && vilD(x, z) > 8 && holeD(x, z) > 2 && Math.hypot(x - SPA[0], z - SPA[1]) > 11 && !KEEP.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 1.5),
  mob(x, z) { const w = tri(B.W, x, z) < 0 ? [0.2, 0.7, 0.1] : x > 30 ? [0.5, 0.15, 0.35] : [0.35, 0.25, 0.4]; let r = Math.random(); for (let i = 0; i < 3; i++) if ((r -= w[i]) < 0) return i; return 0; },
  depth: z => Math.min(1, Math.max(0, (-30 - z) / 165)),
  ice: (x, z) => tri(B.W, x, z) < -0.6 && holeD(x, z) > 0.2 || !!M3.fz && Math.hypot(x - M3.fz.x, z - M3.fz.z) < M3.fz.r, // đang đứng trên mặt băng: chạy nhanh hơn nhưng trượt theo quán tính
  warm: (x, z) => spa(x, z), wet, places: PLACES,
};
const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }`;
export function buildMap3(world, G, pal, H) { // H: hàm phụ { decor }
  bake();
  const r = rng(3131), h = (x, z) => tri(B.H, x, z), W = (x, z) => tri(B.W, x, z), P = (x, z) => tri(B.P, x, z), dist = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
  const spread = (n, ok, A = [X0 + 6, X0 + (NX - 4) * CS, Z0 + 6, Z0 + (NZ - 4) * CS]) => { const o = []; for (let t = 0; o.length < n && t < n * 40; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const free = (x, z, p) => vilD(x, z) > 3 && P(x, z) > p && W(x, z) > p * 0.7 && spaD(x, z) > 2.4 && !KEEP.some(([c, q]) => dist(c, x, z) < q + 1.5) && dist(PILLAR, x, z) > 13;
  const S = new Scatter(world, G), at = (l, k0, k1, cols, sink = 0.1) => l.map(([x, z]) => { const c = new THREE.Color(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.9 + r() * 0.2); return [x, h(x, z) - sink, z, mix(k0, k1, r()), r() * 6.28, c]; });
  const trunks = [], col = (l, k) => { for (const a of l) { world.colliders.push({ x: a[0], z: a[2], r: k * a[3] }); trunks.push([a[0], a[2], a[3]]); } return l; };
  const apart = (l, d) => { const o = []; for (const p of l) if (!o.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < d)) o.push(p); return o; }, FIR = [0x2f5f58, 0x3a6d5c, 0x2a5262, 0x44765e];
  S.put('fir', col(at(apart(spread(270, (x, z) => { const e = rim(x, z), g = vn(x * 0.045 + 7, z * 0.045); return e < 0.97 && free(x, z, 4) && !CLEAR3.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2]) && g > 0.44 ? 1 : 0; }), 4.6), 0.75, 1.35, FIR), 0.42));
  S.put('fir', at(apart(spread(230, (x, z) => { const e = rim(x, z); return e > 0.98 && e < 1.16 && dist(CAVE, x, z) > 15 && dist(PALACE, x, z) > 26 ? 1 : 0; }), 5), 1.1, 1.9, FIR, 0.6));
  S.put('snowbush', at(spread(190, (x, z) => rim(x, z) < 0.98 && free(x, z, 2.2) ? 1 : 0), 0.5, 1.2, [0x4a7a6a, 0x5a8478, 0x7a6a5a])); S.finish();

  // ---------- dữ liệu cho mặt đất: bóng cây, đường, bờ hồ ----------
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4), sh = new Float32Array(N).fill(1);
  const splat = (cx, cz, R, k) => { const i0 = Math.max(0, Math.floor((cx - R - X0) / CS)), i1 = Math.min(NX - 1, Math.ceil((cx + R - X0) / CS)), j0 = Math.max(0, Math.floor((cz - R - Z0) / CS)), j1 = Math.min(NZ - 1, Math.ceil((cz + R - Z0) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CS - cx, Z0 + j * CS - cz) / R; if (d < 1) sh[j * NX + i] = Math.min(sh[j * NX + i], 1 - k * sm(1, 0.35, d)); } };
  for (const [x, z, s] of trunks) splat(x + 2.4 * s, z - 1.8 * s, 3 * s, 0.38);
  for (let i = 0; i < N; i++) { const x = X0 + (i % NX) * CS, z = Z0 + (i / NX | 0) * CS; hd[i * 4] = half(B.H[i]); hd[i * 4 + 1] = half(sh[i]); hd[i * 4 + 2] = 0; hd[i * 4 + 3] = half(1); md[i * 4] = (1 - sm(1.2, 3.2, B.P[i])) * 255; md[i * 4 + 1] = sm(4, 0.2, B.W[i]) * 255; md[i * 4 + 2] = sm(6, 0.5, spaD(x, z)) * 255; md[i * 4 + 3] = Math.max(0, Math.min(255, 128 + B.W[i] * 10)); }
  const lin = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; world.own.push(t); return t; }, tH = lin(new THREE.DataTexture(hd, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType)), tM = lin(new THREE.DataTexture(md, NX, NZ));
  const shared = { tN: { value: noiseTex() }, tM: { value: tM }, tH: { value: tH }, uB: { value: new THREE.Vector4(X0 - CS / 2, Z0 - CS / 2, NX * CS, NZ * CS) }, uSh: world.uSh };

  // ---------- mặt đất phủ tuyết ----------
  { const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), gy = (i, j) => B.H[Math.min(NZ - 1, Math.max(0, j)) * NX + Math.min(NX - 1, Math.max(0, i))], v = V();
    for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { pos[i * 3] = X0 + k * CS; pos[i * 3 + 1] = B.H[i]; pos[i * 3 + 2] = Z0 + j * CS; v.set(gy(k - 1, j) - gy(k + 1, j), 2 * CS, gy(k, j - 1) - gy(k, j + 1)).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
    const Q = 6, A = new THREE.BufferAttribute(pos, 3), Bn = new THREE.BufferAttribute(nor, 3), mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position; vkN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uFocus; varying vec3 vkP, vkN;\n${NOISE}\n${GLSL}`).replace('#include <color_fragment>', `{
        vec2 p = vkP.xz, uv = vkUV(p); vec4 M = texture2D(tM, uv), n0 = texture2D(tN, p * 0.009), n1 = texture2D(tN, p * 0.045), n2 = texture2D(tN, p * 0.16 + 0.37); vec3 nn = normalize(vkN); float sl = 1.0 - nn.y;
        // tuyết: chỗ quay về nắng ấm trắng, chỗ khuất ngả xanh lam; gió vẽ thành gợn
        float lit = dot(nn.xz, vec2(-0.79, 0.61)); vec3 c = mix(vec3(0.33, 0.49, 0.8), vec3(0.6, 0.73, 0.92), smoothstep(-0.3, 0.1, lit + (n1.b - 0.5) * 0.25)); c = mix(c, vec3(0.86, 0.87, 0.89), smoothstep(0.06, 0.34, lit + (n1.g - 0.5) * 0.3) * 0.7);
        float rip = texture2D(tN, vec2(p.x * 0.35 + p.y * 1.1 + n0.r * 6.0, p.y * 0.35 - p.x * 0.1) * 0.05).b; c *= 0.88 + 0.16 * smoothstep(0.4, 0.62, rip); c = mix(c, vec3(0.44, 0.58, 0.82), smoothstep(0.46, 0.72, n0.g * 0.6 + n1.r * 0.4) * 0.5);
        float e = n1.a * 0.55 + n2.b * 0.45 - 0.5, pk = smoothstep(0.42, 0.58, M.r + e * 0.6); c = mix(c, mix(vec3(0.3, 0.34, 0.44), vec3(0.5, 0.55, 0.64), n2.g), pk * 0.8); // lối đi: tuyết bị nén, lẫn đất
        c = mix(c, mix(vec3(0.34, 0.33, 0.33), vec3(0.45, 0.42, 0.36), n2.g), smoothstep(0.45, 0.75, M.b + e * 0.5)); // đất ấm quanh suối nóng không đọng tuyết
        c = mix(c, vec3(0.42, 0.6, 0.72), smoothstep(0.55, 0.9, M.g + e * 0.3) * (1.0 - M.b));
        if (sl > 0.12) { float lay = texture2D(tN, vec2((p.x + p.y) * 0.9, vkP.y * 2.6 + n1.r * 9.0) * 0.009).g * 0.75 + n1.b * 0.25, crk = texture2D(tN, vec2((p.x - p.y) * 0.022 + n1.g * 0.03, vkP.y * 0.004)).b, rk = smoothstep(0.26, 0.4, sl + (n1.g - 0.5) * 0.22);
          vec3 rock = mix(vec3(0.17, 0.22, 0.32), vec3(0.42, 0.5, 0.6), smoothstep(0.3, 0.7, lay)); rock *= 1.0 - 0.34 * smoothstep(0.42, 0.3, crk); rock = mix(rock, vec3(0.8, 0.86, 0.93), smoothstep(0.52, 0.66, lay + (nn.y - 0.55) * 0.5)); c = mix(c, rock, rk); }
        vec2 g = floor(p * 9.0); float sp = fract(sin(dot(g, vec2(12.98, 78.23))) * 43758.5); vec3 vd = normalize(cameraPosition - vkP); c += step(0.985, sp) * pow(max(0.0, sin(sp * 900.0 + dot(vd, vec3(31.0, 17.0, 23.0)) + uTime * 0.4)), 8.0) * 0.55 * smoothstep(26.0, 6.0, distance(cameraPosition, vkP)) * (1.0 - pk); // hạt tuyết lấp lánh
        float shd = texture2D(tH, uv).g, dF = distance(p, uFocus.xz); c *= mix(vec3(1.0), mix(vec3(0.55, 0.68, 0.92), vec3(1.0), shd), mix(0.35, 1.0, smoothstep(uSh * 0.72, uSh, dF)));
        c *= vkNear(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.74, 0.81, 0.93), smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`); };
    mat.customProgramCacheKey = () => 'm3ground';
    for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) { const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i; if (Math.max(B.W[a], B.W[a + 1], B.W[a + NX], B.W[a + NX + 1]) < -3) continue; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.H[a]); hi = Math.max(hi, B.H[a]); } if (!idx.length) continue; // đáy hồ nằm dưới băng, khỏi vẽ
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS), Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; G.add(m); } }

  iceSheet(world, G, shared); springs(world, G, shared); props(world, G, r, h, W, P, free, spread, trunks); H.decor();
  world.mini = minimap(trunks);
}

// ---------- mặt băng ----------
function iceSheet(world, G, shared) {
  const g = new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2); g.scale(62, 1, 56); g.translate(C0[0], ICE, C0[1]); g.computeBoundingSphere();
  const mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared, { uHo: { value: HOLES.map(a => V(...a)) } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uFocus, uHo[4]; varying vec3 vkP; float vkGl;\n${NOISE}\n${GLSL}
      vec2 vkCell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = fract(sin(vec2(dot(i + o, vec2(127.1, 311.7)), dot(i + o, vec2(269.5, 183.3)))) * 43758.5453); float d = length(o + h - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return vec2(a, b - a); }`)
      .replace('#include <color_fragment>', `{
        vec2 p = vkP.xz; vec3 v = normalize(cameraPosition - vkP); vec4 M = texture2D(tM, vkUV(p)), n0 = texture2D(tN, p * 0.012), n1 = texture2D(tN, p * 0.05), n2 = texture2D(tN, p * 0.17 + 0.4); vec2 par = v.xz / max(v.y, 0.25);
        float dep = smoothstep(0.5, 0.18, M.a); vec3 c = mix(vec3(0.25, 0.56, 0.72), vec3(0.03, 0.2, 0.4), dep * (0.6 + 0.4 * n0.b)); c = mix(c, vec3(0.1, 0.42, 0.58), smoothstep(0.5, 0.7, texture2D(tN, (p - par * 1.6) * 0.02).g) * 0.6); // mảng sáng nằm sâu dưới băng
        vec2 w = p + (n1.rg - 0.5) * 5.0; vec2 k1 = vkCell(w * 0.085), k2 = vkCell((w - par * 0.7) * 0.085 + 0.002), k3 = vkCell(w * 0.3 + 7.0); // vết nứt lớn, bóng của nó dưới sâu, và vết nứt nhỏ
        c = mix(c, vec3(0.5, 0.82, 0.92), smoothstep(0.1, 0.0, k2.y) * 0.4); float cr = smoothstep(0.035, 0.008, k1.y) * smoothstep(0.25, 0.5, n0.r + 0.15); cr = max(cr, smoothstep(0.045, 0.0, k3.y) * smoothstep(0.56, 0.68, n0.g) * 0.6); c = mix(c, vec3(0.86, 0.95, 1.0), cr * 0.85);
        vec2 bp = (p - par * 0.45) * 1.3, bi = floor(bp), bh = fract(sin(vec2(dot(bi, vec2(41.3, 289.1)), dot(bi, vec2(113.5, 71.9)))) * 43758.5); float bd = length(fract(bp) - 0.25 - bh * 0.5), br = 0.05 + 0.13 * fract(bh.x * 7.0); c = mix(c, vec3(0.8, 0.94, 1.0), (smoothstep(br, br - 0.03, bd) * 0.45 + smoothstep(0.03, 0.0, abs(bd - br)) * 0.4) * step(0.62, bh.y) * smoothstep(0.5, 0.62, n1.a)); // bọt khí kẹt trong băng
        vec4 sn = texture2D(tN, vec2(p.x * 0.6 + p.y * 1.4, p.y * 0.5 - p.x * 0.3) * 0.02); float snow = max(smoothstep(0.58, 0.66, sn.g * 0.6 + n2.b * 0.2 + n0.b * 0.2), smoothstep(0.42, 0.52, M.a + (n2.b - 0.5) * 0.12)); vec3 sc = mix(vec3(0.45, 0.6, 0.8), vec3(0.72, 0.8, 0.89), n2.g); 
        float wd = fract(sin(dot(floor(vec2(p.x + p.y, 0.0) * 0.7), vec2(12.9, 78.2))) * 437.5); snow = max(snow, smoothstep(0.62, 0.72, texture2D(tN, vec2((p.x + p.y) * 0.05, (p.y - p.x) * 0.008 + uTime * 0.05)).b) * 0.3); // tuyết bay là là
        float fr = pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0); c = mix(c, vec3(0.72, 0.85, 0.96), fr * 0.6); vec3 rf = reflect(-v, normalize(vec3((n2.r - 0.5) * 0.12, 1.0, (n2.a - 0.5) * 0.12))); vkGl = pow(max(dot(rf, normalize(vec3(-0.62, 0.62, 0.48))), 0.0), 60.0) * (1.0 - snow) * 0.8; c = mix(c, sc, snow);
        float hd = 99.0; for (int i = 0; i < 4; i++) hd = min(hd, distance(p, uHo[i].xy) - uHo[i].z); hd += (n2.b - 0.5) * 0.9 + (n1.g - 0.5) * 0.8; // hố nước hở: mép băng dày, nước đen sóng sánh
        c = mix(c, vec3(0.78, 0.92, 0.98), smoothstep(0.9, 0.1, abs(hd - 0.3)) * 0.8); vec3 wt = mix(vec3(0.015, 0.09, 0.17), vec3(0.12, 0.34, 0.45), smoothstep(0.5, 0.7, texture2D(tN, p * 0.12 + uTime * vec2(0.03, 0.02)).g)); float inw = smoothstep(0.05, -0.12, hd); c = mix(c, wt, inw);
        float dF = distance(p, uFocus.xz); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.74, 0.81, 0.93), smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.0, 0.95, 0.85) * vkGl;\n#include <opaque_fragment>'); };
  mat.customProgramCacheKey = () => 'm3ice'; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.ice = 1; G.add(m);
}
// ---------- suối nước nóng: nước xanh ngọc và hơi bốc lên ----------
function springs(world, G, shared) {
  const g = new THREE.CircleGeometry(9, 36).rotateX(-Math.PI / 2).translate(SPA[0], 1.32, SPA[1]), un = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]); Object.assign(un, { tN: shared.tN, uTime: U.uTime, uFocus: U.uFocus });
  const mat = new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: un, vertexShader: 'varying vec3 vP;\n#include <fog_pars_vertex>\nvoid main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tN; uniform float uTime; uniform vec3 uFocus; varying vec3 vP; void main(){ vec2 p = vP.xz; vec4 a = texture2D(tN, p * 0.07 + uTime * vec2(0.012, 0.008)), b = texture2D(tN, p * 0.19 - uTime * vec2(0.02, 0.014)); vec3 c = mix(vec3(0.05, 0.42, 0.45), vec3(0.22, 0.74, 0.68), smoothstep(0.35, 0.65, a.g * 0.6 + b.b * 0.4)); c = mix(c, vec3(0.8, 0.98, 0.94), smoothstep(0.62, 0.7, a.b * 0.5 + b.g * 0.5) * 0.5); vec3 v = normalize(cameraPosition - vP); c = mix(c, vec3(0.86, 0.94, 0.98), pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0) * 0.6);
      float me = distance(p, uFocus.xz); c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(0.1, 0.03, abs(me - 0.6 - fract(uTime) * 1.1)) * step(me, 1.8) * 0.7); gl_FragColor = vec4(c, 0.86);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; G.add(m);
  // hơi nước: suối nóng và bốn hố băng
  const n = 150, q = new Float32Array(n * 3), o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const H = i < 100 ? [SPA[0], SPA[1], 6.5, 1.3] : [...HOLES[i % 4], ICE], a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * H[2]; q[i * 3] = H[0] + Math.cos(a) * d; q[i * 3 + 1] = H[3]; q[i * 3 + 2] = H[1] + Math.sin(a) * d; o[i * 3] = Math.random(); o[i * 3 + 1] = i < 100 ? 1 : 0.55; o[i * 3 + 2] = Math.random(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(q, 3)); pg.setAttribute('aO', new THREE.BufferAttribute(o, 3)); pg.boundingSphere = new THREE.Sphere(V(-40, 0, -110), 90);
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec3 aO; uniform float uTime; varying float a; void main(){ float t = fract(aO.x + uTime * (0.1 + aO.z * 0.08)); vec3 w = position + vec3(sin(uTime * 0.5 + aO.x * 9.0) * 0.6 + t * 1.2, t * 4.4 * aO.y, cos(uTime * 0.4 + aO.z * 9.0) * 0.5); vec4 m = viewMatrix * vec4(w, 1.0); a = sin(t * 3.1416) * 0.17 * smoothstep(2.0, 6.0, -m.z) * smoothstep(90.0, 50.0, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = min(260.0, (110.0 + 150.0 * t) * aO.y * 9.0 / -m.z); }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(vec3(0.95, 0.98, 1.0), a * smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5))); }' });
  const pts = new THREE.Points(pg, pm); pts.renderOrder = 3; G.add(pts);
}

// lăng trụ băng sáu cạnh, đầu nhọn vát lệch; đáy ở y = 0, cao 1
function shard(sk = 0.18) { const g = new THREE.CylinderGeometry(0.82, 1, 1, 6, 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i); if (y > 0.9) { x = x * 0.12 + sk; z *= 0.12; y = 1; } else if (y > 0.4) y = 0.74 + x * 0.09; p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; }
// băng trong: lõi xanh đậm, cạnh hắt sáng, bên trong có vân
function iceMat(glow = 0) {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: softRamp() });
  m.onBeforeCompile = s => { s.uniforms.tN = { value: noiseTex() }; s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkL; varying float vkI;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 vkW = vec4(position, 1.0); vkL = position; vkI = 0.0;\n#ifdef USE_INSTANCING\n vkW = instanceMatrix * vkW; vkI = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71);\n#endif\n vkP = (modelMatrix * vkW).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tN; uniform float uTime; varying vec3 vkP, vkL; varying float vkI; float vkE;').replace('#include <color_fragment>', `{ vec3 v = normalize(cameraPosition - vkP), fn = normalize(cross(dFdx(vkP), dFdy(vkP))); float fr = pow(1.0 - abs(dot(v, fn)), 2.2); vec3 q = vkP - v * 0.8; float a = texture2D(tN, vec2(q.x + q.z, q.y * 0.4) * 0.03 + vkI).g * 0.65 + texture2D(tN, vec2(q.x - q.z, q.y * 0.6) * 0.045).b * 0.35;
      vec3 c = mix(vec3(0.04, 0.24, 0.5), vec3(0.24, 0.6, 0.82), smoothstep(0.32, 0.62, a) * 0.75 + vkL.y * 0.25); c = mix(c, vec3(0.88, 0.96, 1.0), smoothstep(0.62, 0.72, a) * 0.6); c = mix(c, vec3(0.85, 0.95, 1.0), fr * 0.75); c = mix(c, vec3(0.72, 0.82, 0.93), smoothstep(0.35, 0.75, fn.y)); diffuseColor.rgb = c; vkE = (0.1 + 0.2 * smoothstep(0.45, 0.7, a)) * (1.0 - fr) + ${glow.toFixed(2)} * (0.55 + 0.45 * sin(uTime * 0.9 - vkP.y * 0.25)) * smoothstep(0.38, 0.6, a); }`).replace('#include <opaque_fragment>', 'outgoingLight += vec3(0.25, 0.75, 1.0) * vkE;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'm3cry' + glow; return m;
}

function props(world, G, r, h, W, P, free, spread, trunks) {
  const C = world.colliders, stone = tm(0x8e9cad), wood = tm(0x6a4a36), dark = tm(0x3a2a24), snow = tm(0xc4d3e8), hide = tm(0x9a7450, { side: THREE.DoubleSide }), cloth = tm(0x3a62b0, { side: THREE.DoubleSide }), gold = tm(0xd8b45a), tile = tm(0x2f5f96, { side: THREE.DoubleSide }), wall = tm(0xa9bcd6), glow = new THREE.MeshBasicMaterial({ color: 0xa8ecff }), warm = new THREE.MeshBasicMaterial({ color: 0xffb45a }), ice = iceMat(), core = iceMat(0.9);
  const site = (x, y, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; G.add(g); return g; }, add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, c, s = 8) => new THREE.CylinderGeometry(a, b, c, s), done = (g, R = 90) => { mergeByMat(g); for (const m of g.children) m.geometry.computeBoundingSphere(); const x = g.position.x, z = g.position.z; world.anim.push({ o: g, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < R; } }); };
  const inst = (geo, m, l, sh = true) => { const o = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromEuler(e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) o.setColorAt(i, c.set(a[9])); }); o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
  const roof = (g, w, d, H, y) => { const s = new THREE.Shape(), D = d / 2, t = 0.24; s.moveTo(-D - 0.5, 0.7); s.quadraticCurveTo(-D * 0.55, H * 0.12, 0, H); s.quadraticCurveTo(D * 0.55, H * 0.12, D + 0.5, 0.7); s.lineTo(D + 0.34, 0.7 - t); s.quadraticCurveTo(D * 0.5, H * 0.12 - t, 0, H - t); s.quadraticCurveTo(-D * 0.5, H * 0.12 - t, -D - 0.34, 0.7 - t);
    for (const [k, m, dy] of [[1, tile, 0], [0.8, snow, 0.16]]) { const e = new THREE.ExtrudeGeometry(s, { depth: w * k, bevelEnabled: false, curveSegments: 7, steps: 6 }); e.translate(0, 0, -w * k / 2); e.scale(k < 1 ? 0.74 : 1, 1, 1); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + q * q * q * 0.6); } e.rotateY(Math.PI / 2); e.computeVertexNormals(); add(g, e, m, 0, y + dy, 0); } add(g, box(w * 0.86, 0.34, 0.4), snow, 0, y + H + 0.14, 0); for (const k of [-1, 1]) add(g, shard(), ice, k * w * 0.46, y + H, 0, 0, 0, -k * 0.35).scale.set(0.3, 1.5, 0.3); };

  buildVillage(world, G, 'pine', () => h(0, 4), tm);
  const SH = [], CO = [], ground = (x, z) => Math.max(h(x, z), W(x, z) < 1 ? ICE : -99), spike = (x, z, R, H, tilt = 0, a = r() * 6.28, L = SH) => { L.push([x, ground(x, z) - 0.35, z, R, H, R, Math.cos(a) * tilt, r() * 6.28, Math.sin(a) * tilt]); }, burst = (x, z, k, n = 6, L = SH) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), d = i ? k * (0.35 + r() * 0.3) : 0; L.push([x + Math.cos(a) * d, ground(x, z) - 0.3, z + Math.sin(a) * d, k * (i ? 0.2 + r() * 0.1 : 0.34), k * (i ? 0.9 + r() * 0.8 : 2.3), k * (i ? 0.2 + r() * 0.1 : 0.34), Math.sin(a) * (i ? 0.45 : 0.06), a, -Math.cos(a) * (i ? 0.45 : 0.06)]); } };

  // Băng Tâm: chùm tinh thể khổng lồ giữa hồ, mốc nhìn thấy từ mọi nơi
  { const [x, z] = HEART, y = h(x, z); CO.push([x, y - 1.5, z, 2.7, 25, 2.7, 0.05, 0.4, 0.04]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.3, d = 2.6 + (i % 3) * 0.5; CO.push([x + Math.cos(a) * d, y - 1, z + Math.sin(a) * d, 1 + (i % 3) * 0.25, 8 + (i * 5 % 9), 1 + (i % 3) * 0.25, Math.sin(a) * 0.3, a, -Math.cos(a) * 0.3]); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, d = 6.4 + r(); burst(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.7 + r() * 0.5, 4); } C.push({ x, z, r: 4.6 }); world.camBlocks.push({ x, z, r: 4, h: y + 24 }); }
  // Rừng Cột Băng
  { const L = []; for (let t = 0; L.length < 30 && t < 900; t++) { const a = r() * 6.28, d = 3.5 + Math.sqrt(r()) * 15, x = PILLAR[0] + Math.cos(a) * d, z = PILLAR[1] + Math.sin(a) * d; if (PATHS[4](x, z) < 2.6 || L.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.3) || rim(x, z) > 0.99 || RING(x, z) < 4) continue; L.push([x, z]); const R = 0.7 + r() * 0.8, H = 6 + r() * 9; spike(x, z, R, H, 0.07); if (r() < 0.6) spike(x + R, z + R * 0.4, R * 0.55, H * 0.45, 0.2); C.push({ x, z, r: R + 0.25 }); trunks.push([x, z, 0.8]); } }
  // băng chồm trên mặt hồ: vừa đẹp vừa làm chỗ nấp
  { const L = []; for (let t = 0; L.length < 26 && t < 900; t++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46, x = C0[0] + Math.cos(a) * d * 1.08, z = C0[1] + Math.sin(a) * d * 0.95; if (W(x, z) > -3 || holeD(x, z) < 3 || Math.hypot(x - HEART[0], z - HEART[1]) < 15 || Math.hypot(x - SHIP[0], z - SHIP[1]) < 12 || Math.abs(x) < 4 || L.some(q => Math.hypot(q[0] - x, q[1] - z) < 8)) continue; L.push([x, z]); const k = 0.7 + r() * 0.9; burst(x, z, k, 5); C.push({ x, z, r: k * 0.75 }); } }
  for (const [x, z] of spread(46, (x, z) => rim(x, z) < 0.98 && free(x, z, 3) ? 1 : 0)) { const k = 0.4 + r() * 0.8; burst(x, z, k, 5); if (k > 0.7) C.push({ x, z, r: k * 0.7 }); }
  // đá phủ tuyết
  { const l = [], c = []; for (const [x, z] of spread(70, (x, z) => rim(x, z) < 1.02 && free(x, z, 2.6) ? 1 : 0)) { const s = 0.5 + r() * 1.6, y = h(x, z), a = r() * 6; l.push([x, y + s * 0.2, z, s, s * 0.75, s * 0.9, 0, a, 0]); c.push([x, y + s * 0.62, z, s * 0.84, s * 0.34, s * 0.76, 0, a, 0]); if (s > 1) C.push({ x, z, r: s * 0.85 }); } inst(new THREE.DodecahedronGeometry(1, 0), stone, l); inst(new THREE.SphereGeometry(1, 10, 6), snow, c, false); }
  // Bến Băng: cầu gỗ vươn ra hồ, xuồng úp và đèn
  { const [x, z] = PIER, g = site(x, ICE, z); for (let i = 0; i < 12; i++) add(g, box(3.4, 0.12, 0.62), i % 3 ? wood : dark, (i % 2) * 0.06, 0.5, 5.2 - i * 0.72); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { add(g, cyl(0.13, 0.15, 1.7), dark, s * 1.75, 0.6, 5 - i * 2.6); add(g, new THREE.SphereGeometry(0.2, 8, 5), snow, s * 1.75, 1.46, 5 - i * 2.6); C.push({ x: x + s * 1.9, z: z + 5 - i * 2.6, r: 0.3 }); }
    const boat = (bx, bz, yaw, up) => { const b = new THREE.Group(); b.position.set(bx, up ? 0.75 : 0.1, bz); b.rotation.set(0, yaw, up ? Math.PI : 0.12); const e = new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 1.57, 1.57); e.scale(0.75, 0.62, 2.2); add(b, e, tm(0x7a5238, { side: THREE.DoubleSide }), 0, 0.5, 0); if (!up) add(b, box(1.2, 0.08, 0.3), dark, 0, 0.4, 0); else add(b, new THREE.SphereGeometry(1, 10, 6), snow, 0, -0.12, 0).scale.set(0.55, 0.12, 1.6); g.add(b); C.push({ x: x + bx, z: z + bz, r: 1.1 }); }; boat(-5, 2, 0.6, 1); boat(4.6, -3.5, -0.5, 0); add(g, box(0.14, 2.6, 0.14), dark, 2.6, 1.7, 5.4); add(g, new THREE.SphereGeometry(0.26, 10, 8), warm, 2.6, 2.6, 5.05); done(g); }
  // Thuyền Cổ: nghiêng, kẹt nửa thân trong băng
  { const [x, z] = SHIP, yaw = 0.7, g = site(x, ICE, z, yaw), b = new THREE.Group(); b.rotation.set(0.07, 0, 0.17); b.position.y = -0.7; g.add(b); const hull = tm(0x5a3f34, { side: THREE.DoubleSide }), H = new THREE.SphereGeometry(1, 20, 10, 0, 6.3, 1.57, 1.57), p = H.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getZ(i), y = p.getY(i); p.setXYZ(i, p.getX(i) * 3.1 * (1 - k * k * 0.25), y * 3.2 + k * k * 1.9, k * 9.4); } H.computeVertexNormals(); add(b, H, hull, 0, 3.2, 0); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = -0.86 + i * 0.215, q = Math.sqrt(1 - k * k); add(b, box(0.16, 0.9, 0.16), dark, s * 3.05 * q * (1 - k * k * 0.25), 3.6 + k * k * 1.9, k * 9.4); }
    const deck = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(2.8, 1, 8.4); add(b, deck, wood, 0, 3.3, 0); add(b, new THREE.SphereGeometry(1, 14, 6), snow, 0.4, 3.3, 3.5).scale.set(2, 0.4, 3.4); add(b, box(3, 1.9, 3.2), wood, 0, 4.4, -5); add(b, box(3.6, 0.3, 3.9), snow, 0, 5.5, -5); for (const [k, L, t] of [[1.6, 10.5, 0.05], [-2, 7, -0.08]]) { add(b, cyl(0.16, 0.26, L), dark, 0, 3.2 + L / 2, k, t, 0, t); add(b, box(5.2, 0.16, 0.16), dark, 0, 3.2 + L * 0.8, k + 0.2, 0, 0, 0.1); const sl = new THREE.PlaneGeometry(4.4, L * 0.42, 8, 5), q = sl.attributes.position; for (let i = 0; i < q.count; i++) { q.setZ(i, Math.sin((q.getX(i) / 4.4 + 0.5) * 3.14) * 0.6); if (q.getY(i) < -L * 0.1 && Math.sin(q.getX(i) * 5) > 0.2) q.setY(i, q.getY(i) + 1); } sl.computeVertexNormals(); add(b, sl, tm(0xa9a28e, { side: THREE.DoubleSide }), 0, 3.2 + L * 0.57, k + 0.3); }
    done(g, 120); for (let i = -4; i <= 4; i++) { const q = 2.4 * Math.sqrt(1 - i * i / 21) + 0.3; C.push({ x: x + Math.sin(yaw) * i * 2, z: z + Math.cos(yaw) * i * 2, r: q }); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, lx = Math.cos(a) * 3.9, lz = Math.sin(a) * 9.6, X = x + lx * Math.cos(yaw) + lz * Math.sin(yaw), Z = z - lx * Math.sin(yaw) + lz * Math.cos(yaw); spike(X, Z, 0.35 + r() * 0.4, 0.9 + r() * 1.6, 0.5, a - yaw); } world.camBlocks.push({ x, z, r: 4.5, h: 5 }); }
  // Trại Săn Tuyết
  { const [x, z] = CAMP, y = h(x, z), g = site(x, y, z); [[5, -4, -0.7], [-1, -7, 0.1], [7, 4, -1.7]].forEach(([a, b, yw], i) => { const t = new THREE.Group(); t.position.set(a, 0, b); t.rotation.y = yw; add(t, cyl(2.3, 2.5, 1.7, 14), hide, 0, 0.85, 0); add(t, new THREE.ConeGeometry(2.75, 1.7, 14), hide, 0, 2.5, 0); add(t, new THREE.ConeGeometry(2, 1.15, 14), snow, 0, 2.92, 0); add(t, cyl(2.42, 2.42, 0.22, 14), i % 2 ? tm(0xb0483a) : cloth, 0, 1.55, 0); add(t, box(1.1, 1.5, 0.1), dark, 0, 0.75, 2.42); add(t, box(0.9, 1.3, 0.12), warm, 0, 0.68, 2.44); for (const s of [-1, 1]) add(t, cyl(0.04, 0.04, 1.6, 5), dark, s * 0.25, 3.7, 0, 0, 0, s * 0.4); g.add(t); C.push({ x: x + a, z: z + b, r: 2.7 }); });
    for (let i = 0; i < 3; i++) { const a = -1.6 - i * 2.2; for (const s of [-1, 1]) { add(g, cyl(0.06, 0.08, 2.4, 5), dark, -7 + s * 1.2, 1.1, a, 0, 0, 0); } add(g, cyl(0.05, 0.05, 2.7, 5), dark, -7, 2.2, a, 0, 0, 1.57); add(g, new THREE.PlaneGeometry(1.7, 1.3), i % 2 ? hide : tm(0xc8c2b4, { side: THREE.DoubleSide }), -7, 1.5, a, 0, 0, 0.04); C.push({ x: x - 7, z: z + a, r: 0.9 }); } add(g, box(1.8, 0.35, 0.7), wood, -4, 0.4, 5.4, 0, 0.6); for (const s of [-1, 1]) add(g, box(2.4, 0.08, 0.1), dark, -4 + s * 0.2, 0.12, 5.4 + s * 0.34, 0, 0.6); done(g); fire(x, y, z, 1.25); C.push({ x, z, r: 0.9 }); }
  function fire(x, y, z, k) { const g = site(x, y, z); for (let i = 0; i < 7; i++) add(g, new THREE.DodecahedronGeometry(0.24 * k, 0), stone, Math.cos(i * 0.9) * 0.75 * k, 0.1, Math.sin(i * 0.9) * 0.75 * k); for (let i = 0; i < 4; i++) add(g, cyl(0.09 * k, 0.1 * k, 1.2 * k, 6), dark, 0, 0.28 * k, 0, 1.2, i * 0.8, 0); done(g); const f = [0xff6a1a, 0xffb02a, 0xfff0a0].map((c, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry((0.42 - i * 0.11) * k, (1.25 - i * 0.3) * k, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.35) })); m.position.set(x, y + (0.75 - i * 0.1) * k, z); G.add(m); return m; }); world.anim.push({ o: f, f: (o, t, dt, c) => { const v = Math.hypot(c.x - x, c.z - z) < 70; o.forEach((m, i) => { m.visible = v; m.scale.set(1 + Math.sin(t * 9 + i * 2) * 0.1, 1 + Math.sin(t * 12 + i) * 0.16, 1 + Math.cos(t * 8 + i) * 0.1); m.rotation.y = t * 2; }); } }); }
  // Noãn Tuyền: đá quanh bờ, chòi nghỉ, đèn
  { const l = [], c = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; if (Math.abs(a - 0.45) < 0.32) continue; let d = 5; while (spaD(SPA[0] + Math.cos(a) * d, SPA[1] + Math.sin(a) * d) < 0.7 && d < 12) d += 0.2; const X = SPA[0] + Math.cos(a) * d, Z = SPA[1] + Math.sin(a) * d, s = 0.55 + r() * 0.6; l.push([X, h(X, Z) + 0.1, Z, s, s * 0.8, s, 0, a, 0]); if (i % 3) c.push([X, h(X, Z) + s * 0.6, Z, s * 0.8, s * 0.26, s * 0.8]); C.push({ x: X, z: Z, r: s * 0.75 }); } inst(new THREE.DodecahedronGeometry(1, 0), tm(0x6f6a6e), l); inst(new THREE.SphereGeometry(1, 9, 5), snow, c, false);
    const x = -82, z = -101, y = h(x, z), g = site(x, y, z, 0.6); for (const a of [-1, 1]) for (const b of [-1, 1]) add(g, cyl(0.13, 0.15, 2.6), wood, a * 1.7, 1.3, b * 1.4); add(g, box(3.6, 0.14, 0.9), wood, 0, 0.55, -1); roof(g, 5, 4, 1.4, 2.5); add(g, new THREE.SphereGeometry(0.24, 10, 8), warm, 1.7, 2.1, 1.6); done(g); for (const s of [-1, 1]) C.push({ x: x + s * 1.5, z: z - s, r: 0.7 }); }
  // Hàn Băng Động: vòm băng trong vách núi, lòng hang sáng xanh
  { const [x, z] = [CAVE[0] + 13, CAVE[1] - 10], yaw = -0.93, g = site(x, h(CAVE[0], CAVE[1]), z, yaw); const R = tm(0x51647e); for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI, X = Math.cos(a) * 5.2, Y = Math.sin(a) * 6.2; add(g, new THREE.DodecahedronGeometry(1.9 + (i % 3) * 0.35, 0), R, X, Y - 0.4, -0.6 + (i % 2) * 0.7, i, i * 2); if (i > 0 && i < 12) { const o = add(g, shard(), ice, Math.cos(a) * 4, Y * 0.86 - 0.2, 0.9, Math.PI, 0, 0); o.scale.set(0.34, 1.2 + (i % 3) * 0.8, 0.34); } } for (let i = 0; i < 9; i++) { const X = (i - 4) * 2.7, q = 1 - (X / 13) ** 2, Y = 2.5 + q * 5.2; add(g, new THREE.DodecahedronGeometry(3 + i % 3 * 0.6, 1), R, X, Y, -4 - (i % 3), i, i); add(g, new THREE.SphereGeometry(1, 12, 7), snow, X, Y + 2.7, -3.6 - (i % 3)).scale.set(3, 0.9, 2.6); } const m = add(g, new THREE.CircleGeometry(5.2, 24), new THREE.MeshBasicMaterial({ color: 0x0c2c4c }), 0, 1.3, -1.4); m.castShadow = false; add(g, new THREE.CircleGeometry(3.4, 20), new THREE.MeshBasicMaterial({ color: 0x1c6a94 }), 0, 0.9, -1.3); add(g, new THREE.CircleGeometry(1.7, 16), new THREE.MeshBasicMaterial({ color: 0x6fdcff }), 0, 0.7, -1.2); done(g, 110); for (let i = -4; i <= 4; i++) C.push({ x: x + Math.cos(yaw) * i * 1.8, z: z - Math.sin(yaw) * i * 1.8, r: 1.6 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const X = x + Math.sin(yaw) * (3 + i * 2.4) + Math.cos(yaw) * s * (5 + i * 0.7), Z = z + Math.cos(yaw) * (3 + i * 2.4) - Math.sin(yaw) * s * (5 + i * 0.7); burst(X, Z, 1.5 - i * 0.3, 6, CO); C.push({ x: X, z: Z, r: 1 }); } }
  // ba Phong Hỏa Đài
  for (const [x, z] of TOWERS) { const y = h(x, z), g = site(x, y, z); add(g, cyl(2.5, 3.1, 4.4, 8), stone, 0, 1.9, 0); add(g, cyl(2.95, 2.7, 0.6, 8), stone, 0, 4.3, 0); for (let i = 0; i < 8; i++) add(g, box(0.9, 0.7, 0.5), stone, Math.sin(i * 0.785) * 2.6, 4.9, Math.cos(i * 0.785) * 2.6, 0, i * 0.785); add(g, cyl(0.95, 0.55, 0.8, 8), dark, 0, 5, 0); add(g, cyl(0.8, 0.8, 0.1, 8), snow, 0, 5.4, 0); add(g, box(1.3, 2, 0.3), dark, 0, 0.9, 2.95); for (let i = 0; i < 6; i++) add(g, new THREE.SphereGeometry(0.8, 8, 5), snow, Math.cos(i) * 2.9, 0.1, Math.sin(i) * 2.9).scale.y = 0.45; done(g, 120); C.push({ x, z, r: 3.1 }); }
  // Băng Cung
  { const [x, z0] = PALACE, z = z0 - 13, y = h(x, z0), g = site(x, y, z); add(g, box(30, 1.6, 13), wall, 0, 0.6, 0); add(g, box(10, 0.9, 3), wall, 0, 0.3, 7.6); add(g, box(19, 5, 8), wall, 0, 3.8, -0.8); add(g, box(4, 3.8, 0.2), dark, 0, 3.2, 3.25); for (const s of [-1, 1]) { add(g, box(0.5, 4.2, 0.3), gold, s * 2.2, 3.4, 3.3); for (const k of [4.6, 7.6]) add(g, box(1.9, 2.5, 0.12), glow, s * k, 3.8, 3.25); } for (let i = 0; i < 6; i++) { const o = add(g, new THREE.CylinderGeometry(0.42, 0.5, 5.4, 6), ice, -11.5 + i * 4.6, 3.9, 5); o.rotation.y = i; } add(g, box(26, 0.6, 0.7), gold, 0, 6.5, 5); roof(g, 28, 15, 3.4, 6.4); add(g, box(13, 3, 5.6), wall, 0, 10.6, -0.8); for (const s of [-3.8, 0, 3.8]) add(g, box(2, 1.6, 0.12), glow, s, 10.7, 2.06); roof(g, 17, 9.4, 3, 11.8);
    done(g, 150); for (let a = -14.4; a <= 14.5; a += 1.4) C.push({ x: x + a, z: z + 5.6, r: 1.2 }); world.camBlocks.push({ x, z: z - 2, r: 8.5, h: y + 16 });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) CO.push([x + s * (15.5 + i * 2.1), y - 1, z - 4 + i * 3.1, 1.7 - i * 0.2, 19 - i * 3, 1.7 - i * 0.2, 0.02, i, -s * 0.1]); for (let i = 0; i < 9; i++) { const a = -0.15 + i / 8 * (Math.PI + 0.3), X = x + Math.cos(a) * 20, Z = z0 + 3 + Math.sin(a) * 15; if (Math.abs(X - x) < 4.5 && Z > z0) continue; burst(X, Z, 1.3, 6); C.push({ x: X, z: Z, r: 1.1 }); }
    const f = site(x, 0, z0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const X = s * 9, Z = 12 - i * 8, Y = h(x + X, z0 + Z); add(f, cyl(0.12, 0.15, 7), dark, X, Y + 3.4, Z); add(f, box(1.6, 0.14, 0.14), dark, X, Y + 6.6, Z + 0.1); add(f, new THREE.PlaneGeometry(1.35, 4.2), cloth, X, Y + 4.4, Z + 0.14); add(f, new THREE.CircleGeometry(0.4, 6), glow, X, Y + 5.1, Z + 0.17); C.push({ x: x + X, z: z0 + Z, r: 0.35 }); } done(f, 110); }
  // cọc dẫn đường quanh hồ: cọc gỗ treo dải vải xanh, cứ hai cọc có một đèn ấm
  { const po = [], fl = [], la = []; for (let i = 2; i < 96; i += 5) { const p = RING.P[i], q = RING.P[i + 1], L = Math.hypot(q.x - p.x, q.z - p.z), s = i % 2 ? 1 : -1, x = p.x + (q.z - p.z) / L * 2.7 * s, z = p.z - (q.x - p.x) / L * 2.7 * s, y = h(x, z), a = r() * 6; if (W(x, z) < 1) continue; po.push([x, y + 1.1, z, 0.13, 2.5, 0.13, 0, a, 0.05]); if (i % 3 === 0) { la.push([x + 0.2, y + 1.9, z, 0.2, 0.26, 0.2]); } else fl.push([x + Math.cos(a) * 0.36, y + 1.75, z - Math.sin(a) * 0.36, 0.7, 0.42, 0.03, 0, a, -0.12]); } inst(box(1, 1, 1), dark, po); inst(box(1, 1, 1), cloth, fl, false); inst(new THREE.SphereGeometry(1, 10, 8), warm, la, false); }
  const cells = (L, m) => { const K = new Map(); for (const a of L) { const k = Math.floor(a[0] / 60) + '_' + Math.floor(a[2] / 60); (K.get(k) || K.set(k, []).get(k)).push(a); } for (const l of K.values()) { const o = inst(shard(), m, l); o.computeBoundingSphere(); } };
  cells(SH, ice); cells(CO, core);
}
// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ);
  for (let i = 0; i < NX * NZ; i++) { const X = X0 + (i % NX) * CS, Z = Z0 + (i / NX | 0) * CS, w = B.W[i], e = rim(X, Z); let k = holeD(X, Z) < 0.6 && w < 0 ? [16, 44, 70] : w < 0 ? [92, 172, 208] : spaD(X, Z) < 0 ? [70, 200, 180] : e > 1 ? [96, 116, 146] : B.P[i] < 1.9 ? [168, 164, 160] : [214, 226, 240]; if (w >= 0) { const s = 1 + Math.max(-0.25, Math.min(0.12, (B.H[i] - B.H[Math.max(0, i - NX - 1)]) * 0.14)); k = k.map(v => v * s); } I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(40,84,84,.75)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.95, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
