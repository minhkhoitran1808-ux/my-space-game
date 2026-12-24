// Vân Kiếm Lục — map 4: Hỏa Diệm Sơn. Núi lửa có đường xoắn ốc hai vòng lên miệng núi; ba suối dung nham đổ từ đỉnh xuống, cắt ngang đường ở chín cây cầu.
// Mọi thứ tính theo góc và bán kính quanh tâm núi: thềm đường cao dần theo vòng, giữa hai vòng là vách dựng.
import * as THREE from 'three';
import { U, NOISE, CLOUDS, NEAR } from './look.js';
import { buildVillage } from './village.js';
import { mergeByMat } from './npc.js';
import { Scatter, rng, softRamp } from './foliage.js';
import { CLEAR4 } from './quest4.js';
import { V, mix, sm, vn, fbm, tm, curve, noiseTex, CANH, nho, NHO, nhoMat } from './map1.js';

// ---------- bố cục ----------
const C0 = [0, -122], TAU = Math.PI * 2, R0 = 68, PITCH = 18, RISE = 15, TOPH = 30, HW = 5.2;
export const polar = (a, r) => [C0[0] + Math.sin(a) * r, C0[1] + Math.cos(a) * r]; // góc 0 là phía nam, tăng dần về đông
const lap = s => polar(s * TAU, R0 - PITCH * s), Hr = r => 2 + RISE * (R0 - r) / PITCH;
const ROAD = curve([[0, -14], [-7, -32], [-9, -47], ...Array.from({ length: 48 }, (_, i) => lap(0.035 + i / 47 * 1.93)), polar(0, 27), polar(0, 18)], 260);
const RING = curve(Array.from({ length: 25 }, (_, i) => polar(i / 24 * TAU, 81)), 96);
export const CHAN = [1.0, 3.0, 5.1]; // ba suối dung nham
const POOLS = [...CHAN.map(a => [...polar(a, 93), 7]), ...[0.9, 2.3, 3.98, 5.38].map(a => [...polar(a, 18.6), 3.2])];
const FORGE = polar(0.52, 91), ASH = polar(5.72, 91), MINE = polar(2.05, 91), COLS = polar(4.1, 91), BRIDGE = lap(3 / TAU), SHRINE = lap(0.66), LOOK = lap(1.31), PALACE = C0;
const PLAZA = [[SHRINE, 9.4], [LOOK, 8.6]];
const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
const rad = (x, z) => Math.hypot(x - C0[0], z - C0[1]), ang = (x, z) => (Math.atan2(x - C0[0], z - C0[1]) + TAU) % TAU;
const outD = (x, z) => Math.min(rad(x, z) - 104, vilD(x, z) - 11);
const bridgeD = (x, z, rd) => Math.min(rd, RING(x, z));
function lavaD(x, z, rd) {
  const r = rad(x, z), a = ang(x, z); let w = 99; for (const c of CHAN) { const d = Math.abs((a - c + TAU * 1.5) % TAU - Math.PI) * r; w = Math.min(w, Math.max(d - 2.9 - sm(74, 90, r) * 1.8 + (vn(x * 0.3, z * 0.3) - 0.5) * 1.6, 27 - r, r - 92)); }
  for (const [px, pz, q] of POOLS) w = Math.min(w, Math.hypot(x - px, z - pz) - q + (vn(x * 0.35, z * 0.35 + 9) - 0.5) * 1.8);
  return w < 6 ? Math.max(w, 3 - bridgeD(x, z, rd)) : w;
}
// <0: đi được. Hợp của chân núi, đường xoắn ốc, các thềm rộng và miệng núi
function walkD(x, z, rd) { const r = rad(x, z); let d = Math.min(rd - HW, Math.max(75.5 - r, outD(x, z)), r - 21); if (vilD(x, z) < 11) d = Math.min(d, vilD(x, z) - 11); for (const [c, q] of PLAZA) d = Math.min(d, Math.hypot(x - c[0], z - c[1]) - q); return d + (vn(x * 0.22, z * 0.22) - 0.5) * 1.1 * sm(0, 8, vilD(x, z)); }
function rawH(x, z, w, rd, rt) {
  const r = rad(x, z), n = fbm(x * 0.03 + 31, z * 0.03 + 8), nn = fbm(x * 0.09 - 5, z * 0.09), v = sm(0, 13, vilD(x, z)), north = sm(0.2, -1, Math.cos(ang(x, z)));
  let y = v * (0.3 + n * 3.6);
  if (r < 78) { const top = 38 + north * 17 + (nn - 0.5) * 7, co = Math.max(0, Hr(r)); let k = r < 25.5 ? mix(TOPH, top, sm(21, 25.5, r)) : mix(top, co, sm(25.5, 34 + north * 3, r)); k += (nn - 0.5) * 4 * sm(75, 66, r) * sm(20, 25, r); y = r > 70 ? mix(k, y, sm(70, 78, r)) : k; }
  // đường: cao dần theo vòng; mép thềm gãy gọn xuống vách
  const s = (rt - 3 / 53) / (48 / 53) * 1.965; // vị trí trên vòng xoắn, tính theo chỉ số điểm của đường cong
  const hs = r < 31 && rt > 0.9 ? mix(TOPH, 31.6, sm(21, 31, r)) : Math.max(y * sm(0.06, 0, s), Hr(Math.min(R0, r > 74 ? R0 : R0 - PITCH * Math.max(0, Math.min(1.97, s)))));
  if (rd < 9) y = mix(rt < 0.05 ? y : mix(y, hs, sm(0.02, 0.07, rt)), y, sm(HW - 0.4, HW + 2.6, rd));
  for (const [c, q] of PLAZA) { const d = Math.hypot(x - c[0], z - c[1]); if (d < q + 3) y = mix(Hr(rad(...c)), y, sm(q - 0.6, q + 2.6, d)); }
  const e = outD(x, z) + (n - 0.5) * 9; y += sm(0, 21, e) * (30 + n * 34) + sm(-1, 5, e) * (nn - 0.3) * 9;
  return y - sm(1, -1.6, w) * 0.9;
}

// ---------- lưới nướng sẵn ----------
const X0 = -134, Z0 = -258, CS = 1.65, NX = 164, NZ = 196;
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), W = new Float32Array(n), P = new Float32Array(n), D = new Float32Array(n);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + k * CS, z = Z0 + j * CS, r = rad(x, z), nr = r < 82 || vilD(x, z) < 40; const rd = nr ? ROAD(x, z) : 99, rt = nr ? ROAD.t : 0, w = r < 106 ? lavaD(x, z, rd) : 99; P[i] = r < 112 ? Math.min(rd, RING(x, z)) : 99; W[i] = w; D[i] = walkD(x, z, rd); H[i] = rawH(x, z, w, rd, rt); }
  return B = { H, W, P, D };
}
// nội suy đúng theo hai tam giác của ô, để chân nhân vật chạm khít mặt đất
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}
export const field = (x, z) => tri(B.H, x, z);
const lava = (x, z, pad = 0) => tri(B.W, x, z) < pad - 0.35;
export const PLACES = [
  { id: 'loren', n: 'Lò Rèn Cổ', x: FORGE[0], z: FORGE[1], r: 13, d: 'Lò của thợ rèn đời trước, than vẫn còn đỏ' }, { id: 'chay', n: 'Rừng Cây Cháy', x: ASH[0], z: ASH[1], r: 15, d: 'Khu rừng cháy đen trong một đêm, tro bay chưa bao giờ ngớt' }, { id: 'mo', n: 'Mỏ Hỏa Tinh', x: MINE[0], z: MINE[1], r: 14, d: 'Quặng đỏ mọc lộ ra khỏi vách' },
  { id: 'cotda', n: 'Rừng Cột Đá Đen', x: COLS[0], z: COLS[1], r: 14, d: 'Dung nham nguội nứt thành hàng cột sáu cạnh' }, { id: 'cau', n: 'Cầu Vượt Lửa', x: BRIDGE[0], z: BRIDGE[1], r: 8, d: 'Suối dung nham chảy ngay dưới chân cầu' }, { id: 'mieuhoa', n: 'Hỏa Thần Miếu', x: SHRINE[0], z: SHRINE[1], r: 10, d: 'Miếu thờ thần lửa, lưng dựa vách núi' },
  { id: 'vonghoa', n: 'Vọng Hỏa Đài', x: LOOK[0], z: LOOK[1], r: 9, d: 'Đứng đây thấy cả chân núi phía đông' }, { id: 'mieng', n: 'Miệng Núi Lửa', x: PALACE[0], z: PALACE[1], r: 20, d: 'Hang ổ của Hỏa Kỳ Lân' }];
const KEEP = [[FORGE, 9], [MINE, 8], [COLS, 5], [SHRINE, 8], [LOOK, 6], [PALACE, 19]];
export const M4 = {
  boss: PALACE, sun: [2.55, 1.35], walls: true, qs: 3, q1: true, nav: [-112, -234, 150, 176], chests: [polar(1.62, 99), polar(4.62, 98), lap(1.72)],
  inside: (x, z, pad = 0) => tri(B.D, x, z) < (pad < 0 ? 0.6 : -0.7 - pad * 0.1),
  clamp(p) { for (let i = 0; i < 5; i++) { const d = tri(B.D, p.x, p.z) + 0.8; if (d <= 0) return; const e = 0.8, gx = tri(B.D, p.x + e, p.z) - tri(B.D, p.x - e, p.z), gz = tri(B.D, p.x, p.z + e) - tri(B.D, p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * d; p.z -= gz / l * d; } },
  ok: (x, z) => tri(B.D, x, z) < -1.6 && vilD(x, z) > 9 && tri(B.W, x, z) > 2.2 && !KEEP.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 1.5),
  mob(x, z) { const w = tri(B.W, x, z) < 12 ? [0.35, 0.5, 0.15] : rad(x, z) < 74 ? [0.3, 0.25, 0.45] : [0.45, 0.25, 0.3]; let r = Math.random(); for (let i = 0; i < 3; i++) if ((r -= w[i]) < 0) return i; return 0; },
  depth: (z, x = 0) => { const r = rad(x, z); return r > 74 ? 0.3 * Math.min(1, Math.max(0, (-30 - z) / 170)) : Math.min(1, 0.3 + 0.7 * (74 - r) / 44); },
  bridge: (x, z) => rad(x, z) < 88 && CHAN.some(c => Math.abs((ang(x, z) - c + TAU * 1.5) % TAU - Math.PI) * rad(x, z) < 6.5), // trên cầu
  lava, wet: () => false, places: PLACES,
};
const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }`;
const HOTC = 0xff7a2a;
export function buildMap4(world, G, pal, H) { // H: hàm phụ { decor }
  bake();
  const r = rng(4747), h = (x, z) => tri(B.H, x, z), W = (x, z) => tri(B.W, x, z), P = (x, z) => tri(B.P, x, z), D = (x, z) => tri(B.D, x, z), dist = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
  const spread = (n, ok, A = [X0 + 6, X0 + (NX - 4) * CS, Z0 + 6, Z0 + (NZ - 4) * CS]) => { const o = []; for (let t = 0; o.length < n && t < n * 60; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const free = (x, z, p) => vilD(x, z) > 3 && P(x, z) > p && W(x, z) > 1.6 && !KEEP.some(([c, q]) => dist(c, x, z) < q + 1.2) && !CLEAR4.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + p - 3), trunks = [];
  // bụi cỏ khô cháy sém quanh trấn và chân núi
  const S = new Scatter(world, G), at = (l, k0, k1, cols, sink = 0.1) => l.map(([x, z]) => { const c = new THREE.Color(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.9 + r() * 0.2); return [x, h(x, z) - sink, z, mix(k0, k1, r()), r() * 6.28, c]; });
  S.put('bush', at(spread(170, (x, z) => D(x, z) < -0.5 && rad(x, z) > 74 && free(x, z, 2.4) && W(x, z) > 7 ? 1 : 0), 0.4, 0.95, [0x8a5a34, 0x9a4a2a, 0x6a4a3a, 0xa8703a])); S.finish();

  // ---------- dữ liệu cho mặt đất ----------
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = X0 + (i % NX) * CS, z = Z0 + (i / NX | 0) * CS, c = PLAZA.reduce((b, [p, q]) => Math.min(b, dist(p, x, z) - q), Math.min(rad(x, z) - 20, 99)); hd[i * 4] = half(B.H[i]); hd[i * 4 + 1] = half(1); hd[i * 4 + 2] = 0; hd[i * 4 + 3] = half(1); md[i * 4] = (1 - sm(1.4, 3.4, B.P[i])) * 255; md[i * 4 + 1] = Math.max(0, Math.min(255, 128 - B.W[i] * 24)); md[i * 4 + 2] = sm(0.5, -1.5, c) * 255; md[i * 4 + 3] = sm(15, 0, B.W[i]) * 255; }
  const lin = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; world.own.push(t); return t; }, tH = lin(new THREE.DataTexture(hd, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType)), tM = lin(new THREE.DataTexture(md, NX, NZ));
  const shared = { tN: { value: noiseTex() }, tM: { value: tM }, tH: { value: tH }, uB: { value: new THREE.Vector4(X0 - CS / 2, Z0 - CS / 2, NX * CS, NZ * CS) }, uSh: world.uSh };
  { const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), gy = (i, j) => B.H[Math.min(NZ - 1, Math.max(0, j)) * NX + Math.min(NX - 1, Math.max(0, i))], v = V();
    for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { pos[i * 3] = X0 + k * CS; pos[i * 3 + 1] = B.H[i]; pos[i * 3 + 2] = Z0 + j * CS; v.set(gy(k - 1, j) - gy(k + 1, j), 2 * CS, gy(k, j - 1) - gy(k, j + 1)).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
    const Q = 6, A = new THREE.BufferAttribute(pos, 3), Bn = new THREE.BufferAttribute(nor, 3), mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position; vkN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uFocus; varying vec3 vkP, vkN; vec3 vkGl;\n${NOISE}\n${GLSL}\n${CANH}`).replace('#include <color_fragment>', `{
        vec2 p = vkP.xz, uv = vkUV(p); vec4 M = texture2D(tM, uv), n0 = texture2D(tN, p * 0.009), n1 = texture2D(tN, p * 0.045), n2 = texture2D(tN, p * 0.16 + 0.37); vec3 nn = normalize(vkN); float sl = 1.0 - nn.y, e = n1.a * 0.55 + n2.b * 0.45 - 0.5;
        vec2 cd = p - vec2(${C0[0].toFixed(1)}, ${C0[1].toFixed(1)}); float cr = length(cd); vec2 dir = cd / max(cr, 0.1);
        // nền: tro nâu, đất gỉ sắt, mảng đá đen
        vec3 c = mix(vec3(0.15, 0.125, 0.145), vec3(0.27, 0.215, 0.215), smoothstep(0.34, 0.66, n1.g * 0.6 + n2.g * 0.4)); c = mix(c, vec3(0.34, 0.13, 0.09), smoothstep(0.5, 0.72, n0.r * 0.65 + n1.b * 0.35) * 0.55); c = mix(c, vec3(0.085, 0.075, 0.1), smoothstep(0.54, 0.62, n0.b * 0.55 + n1.r * 0.45) * 0.8);
        c = mix(c, vec3(0.42, 0.33, 0.16), smoothstep(0.55, 0.8, n1.a) * smoothstep(0.15, 0.6, M.a) * 0.4); // lưu huỳnh vàng gần dung nham
        float pk = smoothstep(0.4, 0.6, M.r + e * 0.6); c = mix(c, mix(vec3(0.255, 0.2, 0.195), vec3(0.385, 0.3, 0.27), n2.g), pk * 0.85);
        float ne = uDet > 0.0 && sl < 0.35 ? smoothstep(44.0, 14.0, distance(cameraPosition, vkP) * (2.4 - 1.4 * uDet)) : 0.0, dk = 0.0; if (ne > 0.0) { vec2 u = p * 0.42 + (n0.rg - 0.5) * 1.6, i = floor(u), f = fract(u); float a = 9.0, b = 9.0; vec2 id = i; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = g + vec2(vkHash(i + g), vkHash(i + g + 57.0)) * 0.8 + 0.1 - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = i + g; } else b = min(b, d); }
          float ed = sqrt(b) - sqrt(a), pl = ne * (1.0 - pk) * (1.0 - M.b); c *= mix(1.0, (0.82 + 0.34 * vkHash(id)) * mix(mix(0.8, 0.45, smoothstep(0.4, 0.6, n1.b)), 1.0, smoothstep(0.015, 0.08, ed)) + 0.12 * smoothstep(0.2, 0.09, ed), pl); dk = smoothstep(0.05, 0.01, ed) * pl * smoothstep(0.45, 0.85, M.a + (n0.g - 0.5) * 0.3); vec2 s1 = vkSoi(p, 0.6, 0.22), s2 = vkSoi(p + 4.7, 0.27, 0.22); c = mix(c, (c * 0.8 + vec3(0.05, 0.04, 0.045)) * s2.y, s2.x * ne * (1.0 - M.b) * 0.7); c = mix(c, (c * 0.75 + vec3(0.05, 0.045, 0.05)) * s1.y, s1.x * ne * (1.0 - M.b)); } // vỏ đá nguội nứt thành mảng, khe gần dung nham còn đỏ
        // sân lát đá: miếu, đài và miệng núi
        { vec2 q = p * 0.42 + (n1.rg - 0.5) * 0.25, b = abs(fract(q + vec2(0.5 * mod(floor(q.y), 2.0), 0.0)) - 0.5); float jo = smoothstep(0.45, 0.48, max(b.x, b.y)); vec3 st = mix(vec3(0.17, 0.15, 0.18), vec3(0.27, 0.235, 0.26), n2.b) * (0.86 + 0.22 * fract(sin(dot(floor(q + vec2(0.5 * mod(floor(q.y), 2.0), 0.0)), vec2(12.9, 78.2))) * 437.5)); c = mix(c, mix(st, vec3(0.06, 0.04, 0.05), jo), smoothstep(0.45, 0.6, M.b + e * 0.35)); }
        // vách: đá đen nứt dọc thành cột, vân ngang gỉ đỏ
        if (sl > 0.12) { float az = atan(cd.x, cd.y) * 46.0, col = texture2D(tN, vec2(az * 0.05, vkP.y * 0.0025)).b, fi = abs(fract(az * 0.62 + (n1.r - 0.5) * 0.8) - 0.5), lay = texture2D(tN, vec2(az * 0.012, vkP.y * 0.05 + n1.r * 0.1)).g, rk = smoothstep(0.24, 0.4, sl + (n1.g - 0.5) * 0.2);
          vec3 rock = mix(vec3(0.075, 0.065, 0.095), vec3(0.23, 0.19, 0.22), smoothstep(0.3, 0.7, col)); rock = mix(rock, vec3(0.3, 0.115, 0.085), smoothstep(0.58, 0.72, lay) * 0.55); rock *= 1.0 - 0.45 * smoothstep(0.09, 0.02, fi); if (uDet > 0.0) rock = mix(rock, vec3(0.16, 0.12, 0.14), 0.35) * vkVach(tN, vkP, vkN, vec2(1.9, 6.5)) * 1.05; rock = mix(rock, vec3(0.36, 0.3, 0.31), smoothstep(0.52, 0.72, nn.y + (n2.g - 0.5) * 0.3) * 0.6); c = mix(c, rock, rk * (1.0 - pk * 0.6)); }
        // dung nham: hai lớp trôi xen pha theo hướng dốc, vỏ nguội đen nứt lộ lõi sáng
        float w = (M.g - 0.5) + e * 0.045, L = smoothstep(-0.005, 0.03, w), hot = 0.0; vkGl = vec3(0.0);
        if (M.a > 0.02) { float ph = uTime * 0.07, a1 = fract(ph), a2 = fract(ph + 0.5), k = abs(a1 - 0.5) * 2.0, sp = mix(1.6, 6.0, smoothstep(0.1, 0.4, sl)) * smoothstep(20.0, 27.0, cr) + 0.6; vec2 q1 = p - dir * a1 * sp * 1.6, q2 = p - dir * a2 * sp * 1.6 + 7.3; vec4 f1 = texture2D(tN, q1 * 0.075), f2 = texture2D(tN, q2 * 0.075), g1 = texture2D(tN, q1 * 0.24), g2 = texture2D(tN, q2 * 0.24); float f = mix(f1.g * 0.65 + g1.b * 0.35, f2.g * 0.65 + g2.b * 0.35, k), cr2 = mix(abs(f1.a - 0.5) + abs(g1.a - 0.5) * 0.4, abs(f2.a - 0.5) + abs(g2.a - 0.5) * 0.4, k);
          hot = smoothstep(0.68, 0.38, f) * 0.85 + smoothstep(0.07, 0.0, cr2) * 0.7; hot = clamp(hot + smoothstep(0.1, 0.4, sl) * 0.35, 0.0, 1.0) * mix(1.0, 0.55, smoothstep(0.1, 0.0, w)); vec3 lv = mix(vec3(0.1, 0.02, 0.02), vec3(0.85, 0.13, 0.02), smoothstep(0.08, 0.5, hot)); lv = mix(lv, vec3(1.0, 0.5, 0.08), smoothstep(0.42, 0.85, hot)); lv = mix(lv, vec3(1.0, 0.86, 0.42), smoothstep(0.85, 1.0, hot));
          float rim = smoothstep(-0.11, 0.0, w) * (1.0 - L); c = mix(c, vec3(0.09, 0.06, 0.07), rim * 0.85); float ck = smoothstep(0.035, 0.0, abs(n1.a - 0.5) + abs(n2.a - 0.5) * 0.35) * smoothstep(0.55, 0.95, M.a); c = mix(c, vec3(0.9, 0.25, 0.04), ck * (1.0 - L) * 0.8);
          vkGl = mix(vec3(1.0, 0.3, 0.07) * (M.a * M.a * 0.34 * (0.9 + 0.1 * sin(uTime * 1.3 + p.x * 0.2)) + ck * 0.5 + dk * 1.5), lv * (0.35 + hot * 0.75), L); c = mix(c, lv * 0.55, L); }
        float dF = distance(p, uFocus.xz); c *= vkNear2(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * mix(vec3(0.94, 0.9, 0.92), vec3(1.12), smoothstep(0.1, 0.32, c.r)) * mix(vec3(1.0), vec3(0.8, 0.74, 0.8), smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight += vkGl;\n#include <opaque_fragment>'); };
    mat.customProgramCacheKey = () => 'm4ground';
    for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) { const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.H[a]); hi = Math.max(hi, B.H[a]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS), Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; G.add(m); } }
  props(world, G, r, h, W, P, D, free, spread, trunks); smoke(world, G); H.decor();
  world.mini = minimap(trunks);
}
// gộp nhiều khối nhỏ thành một hình để vẽ hàng loạt
export function fuse(L) { const p = [], n = []; for (let [g, m] of L) { g = (g.index ? g.toNonIndexed() : g); if (m) g.applyMatrix4(m); g.computeVertexNormals(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return o; }
// cây cháy: thân cong, cành trụi chĩa lên
export function deadTree(seed) {
  const r = rng(seed), L = [], limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 5, 1, true); L.push([g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1))]); };
  const go = (a, dir, len, rad, k) => { let p = a.clone(), d = dir.clone(); const n = k ? 2 : 4; for (let i = 0; i < n; i++) { d.add(V((r() - 0.5) * 0.5, 0.12, (r() - 0.5) * 0.5)).normalize(); const q = p.clone().addScaledVector(d, len / n), r1 = rad * (1 - (i + 1) / n * 0.75); limb(p, q, rad * (1 - i / n * 0.75), r1); if (k < 2 && (k || i > 0)) { const a = r() * 6.28; go(q, V(Math.cos(a), 0.75, Math.sin(a)).normalize(), len * (0.36 + r() * 0.16), r1 * 0.75, k + 1); } p = q; } };
  go(V(0, -0.3, 0), V(0, 1, 0), 5.2, 0.34, 0); return fuse(L);
}
function smoke(world, G) { // cột khói trên đỉnh và tàn lửa bốc từ dung nham
  const n = 46, q = new Float32Array(n * 3), o = new Float32Array(n * 3), [x, z] = polar(Math.PI, 20); for (let i = 0; i < n; i++) { q[i * 3] = x; q[i * 3 + 1] = 44; q[i * 3 + 2] = z; o[i * 3] = i / n; o[i * 3 + 1] = Math.random(); o[i * 3 + 2] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('aO', new THREE.BufferAttribute(o, 3)); g.boundingSphere = new THREE.Sphere(V(x + 20, 80, z), 90);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec3 aO; uniform float uTime; varying float a, k, s; void main(){ float t = fract(aO.x + uTime * 0.018); k = t; s = aO.y; vec3 w = position + vec3((aO.y - 0.5) * (6.0 + t * 26.0) + t * t * 46.0, t * 62.0, (aO.z - 0.5) * (6.0 + t * 26.0)); vec4 v = viewMatrix * vec4(w, 1.0); a = smoothstep(0.0, 0.08, t) * (1.0 - t) * 0.5; gl_Position = projectionMatrix * v; gl_PointSize = min(420.0, (9.0 + t * 24.0) * 520.0 / -v.z); }',
    fragmentShader: 'varying float a, k, s; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p), l = smoothstep(0.5, 0.05, d); vec3 c = mix(vec3(0.95, 0.38, 0.14), vec3(0.32, 0.23, 0.26), smoothstep(0.0, 0.28, k + p.y * -0.2)); c *= 0.85 + 0.35 * smoothstep(0.3, -0.4, p.y + p.x * 0.6) + s * 0.1; gl_FragColor = vec4(c, a * l * l); }' });
  const s = new THREE.Points(g, m); s.renderOrder = 2; G.add(s);
}

function props(world, G, r, h, W, P, D, free, spread, trunks) {
  const C = world.colliders, stone = tm(0x5a5058, {}, { be: 'tang' }), pale = tm(0x8f8078, {}, { be: 'tang' }), wood = tm(0x5e3a2a, {}, { be: 'go' }), dark = tm(0x2a2024), red = tm(0xb0362a), gold = tm(0xd8a24a), tile = tm(0x6a2a2a, { side: THREE.DoubleSide }, { be: 'ngoi' }), wall = tm(0x9a7466, {}, { be: 'vua' }), cloth = tm(0xc8402c, { side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a34).multiplyScalar(1.25) }), warm = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  const site = (x, y, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; G.add(g); return g; }, add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, c, s = 8) => new THREE.CylinderGeometry(a, b, c, s), done = (g, R = 90) => { mergeByMat(g); for (const m of g.children) m.geometry.computeBoundingSphere(); const x = g.position.x, z = g.position.z; world.anim.push({ o: g, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < R; } }); };
  const inst = (geo, m, l, sh = true) => { if (!l.length) return; const o = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromEuler(e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) o.setColorAt(i, c.set(a[9])); }); o.castShadow = sh; o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); return o; };
  const cells = (L, geo, m) => { const K = new Map(); for (const a of L) { const k = Math.floor(a[0] / 95) + '_' + Math.floor((a[2] + 122) / 95); (K.get(k) || K.set(k, []).get(k)).push(a); } for (const l of K.values()) inst(geo, m, l); };
  const put = (g, yaw, x, z, a, b, R) => C.push({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b, r: R }); // vật cản theo toạ độ riêng của công trình
  const roof = (g, w, d, H, y, z = 0) => { const s = new THREE.Shape(), D = d / 2, t = 0.24; s.moveTo(-D - 0.5, 0.7); s.quadraticCurveTo(-D * 0.55, H * 0.12, 0, H); s.quadraticCurveTo(D * 0.55, H * 0.12, D + 0.5, 0.7); s.lineTo(D + 0.34, 0.7 - t); s.quadraticCurveTo(D * 0.5, H * 0.12 - t, 0, H - t); s.quadraticCurveTo(-D * 0.5, H * 0.12 - t, -D - 0.34, 0.7 - t);
    const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 7, steps: 6 }); e.translate(0, 0, -w / 2); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + q * q * q * 0.6); } e.rotateY(Math.PI / 2); e.computeVertexNormals(); add(g, e, tile, 0, y, z); add(g, box(w * 0.9, 0.3, 0.36), dark, 0, y + H + 0.1, z); for (const k of [-1, 1]) add(g, new THREE.ConeGeometry(0.2, 1, 6), gold, k * w * 0.47, y + H + 0.6, z, 0, 0, -k * 0.5); };
  const fire = (x, y, z, k, R = 70) => { const f = [0xff5a14, 0xffa02a, 0xffe890].map((c, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry((0.42 - i * 0.11) * k, (1.25 - i * 0.3) * k, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.3) })); m.position.set(x, y + (0.62 - i * 0.1) * k, z); G.add(m); return m; }); world.anim.push({ o: f, f: (o, t, dt, c) => { const v = Math.hypot(c.x - x, c.z - z) < R; o.forEach((m, i) => { m.visible = v; if (v) { m.scale.set(1 + Math.sin(t * 9 + i * 2 + x) * 0.1, 1 + Math.sin(t * 12 + i + z) * 0.16, 1 + Math.cos(t * 8 + i) * 0.1); m.rotation.y = t * 2; } }); } }); };
  buildVillage(world, G, 'dead', () => h(0, 4), tm);

  // cây cháy
  { const T = [deadTree(5), deadTree(11)], L = [[], []], pts = []; for (const [x, z] of spread(230, (x, z) => { if (D(x, z) > -1 || rad(x, z) < 77 || !free(x, z, 3.2) || pts.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.6)) return 0; const f = Math.hypot(x - ASH[0], z - ASH[1]) < 19 ? 1 : vn(x * 0.05 + 3, z * 0.05) > 0.6 ? 0.5 : 0; if (f) pts.push([x, z]); return f; })) { const s = 0.75 + r() * 0.75; L[r() < 0.5 ? 0 : 1].push([x, h(x, z), z, s, s * (0.9 + r() * 0.3), s, 0, r() * 6.28, 0, [0x3a2c2c, 0x4a3430, 0x2c2428][r() * 3 | 0]]); C.push({ x, z, r: 0.34 * s }); trunks.push([x, z, s]); }
    const m = tm(0xffffff, {}, { be: 'vo' }); L.forEach((l, i) => cells(l, T[i], m)); }
  // đá núi lửa rải rác, có viên nứt lộ lửa
  { const l = [], c = []; for (const [x, z] of spread(150, (x, z) => D(x, z) < 1.5 && free(x, z, D(x, z) > -1.4 ? 3.6 : 3) ? (D(x, z) > -2 ? 1 : 0.5) : 0)) { const s = 0.45 + r() * 1.35, y = h(x, z); l.push([x, y + s * 0.15, z, s, s * (0.6 + r() * 0.5), s * 0.9, r(), r() * 6, r(), [0x4a3f45, 0x5a4a4a, 0x3a3238][r() * 3 | 0]]); if (s > 0.75 && D(x, z) < 0) C.push({ x, z, r: s * 0.85 }); if (r() < 0.25) c.push([x, y + s * 0.13, z, s * 0.93, s * 0.62, s * 0.86, 1, r() * 6, 2]); } cells(l, new THREE.DodecahedronGeometry(1, 0), tm(0xffffff, {}, { be: 'tang', gloss: 0.1 })); cells(c, new THREE.DodecahedronGeometry(1, 0), glow); }
  // cột đá sáu cạnh: cả rừng ở tây bắc, thêm cụm nhỏ dựa vách
  { const l = [], hex = (x, z, R, H) => { l.push([x, h(x, z) - 0.8, z, R, H + 0.8, R, 0, 0.52, 0, [0x4a424c, 0x3c363f, 0x5a4e54, 0x6a5650][r() * 4 | 0]]); }, clus = (x, z, n, R, H) => { for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = x + (i + (j & 1) * 0.5) * R * 1.78, b = z + j * R * 1.54, d = Math.hypot(a - x, b - z) / (n * R * 1.75); if (d > 1 || r() < 0.12) continue; hex(a, b, R, H * (1.05 - d * 0.85) * (0.75 + r() * 0.5)); } };
    for (const [a, b, n, H] of [[-7, -6, 3, 7.5], [6, -8, 3, 9], [9, 4, 2, 5], [-9, 6, 2, 5.5], [1, 9, 1, 2.6]]) { const x = COLS[0] + a, z = COLS[1] + b; clus(x, z, n, 0.62, H); C.push({ x, z, r: n * 0.98 + 0.25 }); }
    for (let i = 0; i < 34; i++) { const a = r() * TAU, [x, z] = polar(a, 105 + r() * 3); if (vilD(x, z) < 14 || W(x, z) < 2) continue; clus(x, z, 2, 0.8, 5 + r() * 7); } for (let i = 0; i < 26; i++) { const a = r() * TAU, [x, z] = polar(a, 71.5 + r()); if (P(x, z) < 6.8 || W(x, z) < 2) continue; clus(x, z, 1, 0.75, 4 + r() * 4); }
    cells(l, (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0); return g.toNonIndexed(); })(), tm(0xffffff, {}, { be: 'tang', gloss: 0.1 })); }
  // cỏ cháy sém và mảnh hắc diệu thạch
  { const q = rng(774), cho = (n, ok) => { const o = []; for (let t = 0; o.length < n && t < n * 80; t++) { const x = -108 + q() * 216, z = -230 + q() * 240; if (ok(x, z)) o.push([x, h(x, z) - 0.03, z, 0.7 + q() * 0.7, q() * 6.28]); } return o; };
    nho(world, G, NHO.coKho(0x2a1c1c, 0xa8643a), nhoMat({ up: true }), cho(420, (x, z) => D(x, z) < -0.5 && rad(x, z) > 74 && free(x, z, 2.4) && W(x, z) > 5 && vn(x * 0.09 + 6, z * 0.09) > 0.48), 42); nho(world, G, NHO.manh(0x2c2434, 0x4a3c52), tm(0xffffff, { vertexColors: true }, { gloss: 1 }), cho(230, (x, z) => D(x, z) < 0.4 && D(x, z) > -7 && free(x, z, 4) && rad(x, z) > 22), 42); }
  // chín cây cầu đá qua suối lửa
  { const sl = [], po = [], lp = []; for (const c of CHAN) for (const R of [81, R0 - PITCH * c / TAU, R0 - PITCH * (c / TAU + 1)]) { const [x, z] = polar(c, R), y = h(x, z), sp = R > 75 ? 3 : 2; for (let i = -sp; i <= sp; i++) { const a = c + i * 1.55 / R, [X, Z] = polar(a, R); sl.push([X, y + 0.16 + (sp - Math.abs(i)) * 0.07, Z, 5.4, 0.42, 1.5, 0, a + Math.PI / 2 + (i % 2) * 0.03, 0, i % 2 ? 0x6a5c60 : 0x7a6a6a]); } for (const k of [-1, 1]) for (const i of [-1, 1]) { const a = c + i * (sp + 0.4) * 1.55 / R, [X, Z] = polar(a, R + k * 2.75), Y = h(X, Z); po.push([X, y + 0.7, Z, 0.6, 2.2, 0.6, 0, a, 0, 0x4a4046]); lp.push([X, y + 1.98, Z, 0.24, 0.3, 0.24]); C.push({ x: X, z: Z, r: 0.4 }); } }
    inst(box(1, 1, 1), tm(0xffffff), sl); inst(box(1, 1, 1), tm(0xffffff), po); inst(new THREE.OctahedronGeometry(1, 0), glow, lp, false); }
  // Lò Rèn Cổ: lò đá có ống khói, đe, bể thổi, giá treo binh khí
  { const [x, z] = FORGE, y = h(x, z), yaw = 0.52 + Math.PI, g = site(x, y, z, yaw); add(g, cyl(2.5, 3, 3, 10), stone, 0, 1.2, -4); add(g, new THREE.SphereGeometry(2.5, 12, 7, 0, 6.3, 0, 1.57), stone, 0, 2.7, -4); add(g, cyl(0.7, 1, 4.2, 8), stone, 0, 6, -4.4); add(g, cyl(0.85, 0.85, 0.4, 8), dark, 0, 8, -4.4); add(g, box(2, 1.9, 0.6), dark, 0, 1.25, -1.5); add(g, box(1.5, 1.4, 0.7), glow, 0, 1.1, -1.46); for (let i = 0; i < 5; i++) add(g, box(0.5, 0.4, 0.5), i % 2 ? stone : pale, Math.cos(i * 0.785) * 1.25, 1.55 + Math.sin(i * 0.785) * 0.95, -1.25, 0, 0, i * 0.785); put(g, yaw, x, z, 0, -4, 3);
    add(g, cyl(0.5, 0.62, 0.8, 8), wood, 0, 0.4, 1.6); add(g, box(1.5, 0.35, 0.6), dark, 0, 1, 1.6); add(g, new THREE.ConeGeometry(0.28, 0.9, 6), dark, 1.05, 1, 1.6, 0, 0, -1.57); add(g, box(1.1, 0.07, 0.12), glow, -0.1, 1.21, 1.6, 0, 0.5); put(g, yaw, x, z, 0, 1.6, 0.8); add(g, box(1.8, 0.16, 1.3), wood, 3.4, 0.7, -2.4, 0, 0, 0.25); add(g, cyl(0.6, 0.6, 1.1, 10), tm(0x7a4a34), 3.4, 1.05, -2.4, 0, 0, 1.57); put(g, yaw, x, z, 3.4, -2.4, 1);
    for (const s of [-1, 1]) add(g, cyl(0.09, 0.11, 2.4, 6), wood, -4.6, 1.2, s * 1.7); add(g, box(0.14, 0.14, 3.8), wood, -4.6, 2.2, 0); const thep = tm(0xb8b0b4); for (let i = 0; i < 5; i++) { const b = -1.3 + i * 0.65; add(g, box(0.05, 1.4, 0.13), thep, -4.45, 1.25, b, 0, 0, 0.1); add(g, box(0.08, 0.08, 0.36), gold, -4.5, 1.98, b); } put(g, yaw, x, z, -4.6, 0, 1.3); add(g, cyl(0.75, 0.6, 0.8, 12), wood, 2.5, 0.4, 2.4); add(g, cyl(0.66, 0.66, 0.05, 12), tm(0x4a6a80), 2.5, 0.79, 2.4); put(g, yaw, x, z, 2.5, 2.4, 0.85);
    for (const [a, b] of [[-3, -6], [3, -6], [-3.4, 3.6], [4.6, 3.6]]) { add(g, cyl(0.15, 0.18, 3.8, 6), wood, a, 1.9, b); } done(g, 110); const q = [x + Math.sin(yaw) * -1.2, z + Math.cos(yaw) * -1.2]; fire(q[0], y + 0.5, q[1], 0.8); world.camBlocks.push({ x: x - Math.sin(yaw) * 4, z: z - Math.cos(yaw) * 4, r: 2.6, h: y + 5 }); }
  // Mỏ Hỏa Tinh: cửa hầm chống gỗ, đường ray, xe goòng, tinh thể đỏ
  { const [x, z] = MINE, a = 2.05, e = polar(a, 101), y = h(x, z), g = site(e[0], y, e[1], a + Math.PI); for (const s of [-1, 1]) { add(g, box(0.5, 4, 0.5), wood, s * 2, 1.9, 0); add(g, box(0.5, 4, 0.5), wood, s * 2, 1.9, -1.8); } add(g, box(5.4, 0.6, 0.7), wood, 0, 4, 0); add(g, box(5.4, 0.5, 0.6), wood, 0, 4, -1.8); add(g, box(3.8, 3.9, 0.3), new THREE.MeshBasicMaterial({ color: 0x180a0c }), 0, 1.9, -1.4); for (let i = 0; i < 13; i++) { const k = i / 12 * Math.PI; add(g, new THREE.DodecahedronGeometry(1.7 + (i % 3) * 0.4, 0), stone, Math.cos(k) * 4.1, Math.sin(k) * 4.7 + 0.4, -1.6 - (i % 2), i, i * 2); } for (const s of [-1, 1]) add(g, box(0.1, 0.1, 15), dark, s * 0.6, 0.14, 6.4); for (let i = 0; i < 12; i++) add(g, box(1.9, 0.08, 0.28), wood, 0, 0.07, -0.6 + i * 1.25);
    add(g, box(1.5, 0.9, 2.1), dark, 0, 0.95, 8.5); add(g, new THREE.DodecahedronGeometry(0.72, 0), glow, 0, 1.45, 8.3); add(g, new THREE.DodecahedronGeometry(0.5, 0), stone, 0.4, 1.5, 9); for (const s of [-1, 1]) for (const k of [-1, 1]) add(g, cyl(0.28, 0.28, 0.12, 10), dark, s * 0.72, 0.35, 8.5 + k * 0.65, 0, 0, 1.57); add(g, new THREE.SphereGeometry(0.24, 9, 7), warm, 1.4, 3.3, 0.35); done(g, 110); put(g, a + Math.PI, e[0], e[1], 0, 8.5, 1.2); for (let i = -2; i <= 2; i++) put(g, a + Math.PI, e[0], e[1], i * 1.6, -0.6, 1.2);
    const cr = []; for (let i = 0; i < 9; i++) { const q = a + (i - 4) * 0.032 * (1 + r() * 0.4) + (i % 2 ? 0.05 : -0.04), [X, Z] = polar(q, 96 + r() * 5 - (i % 3) * 3.4); if (Math.hypot(X - e[0], Z - e[1]) < 5 || P(X, Z) < 3 || Math.abs(q - a) * 91 < 2.6) continue; const k = 0.7 + r() * 0.8; for (let j = 0; j < 5; j++) { const w = j * 1.35 + i, d = j ? k * 0.45 : 0; cr.push([X + Math.cos(w) * d, h(X, Z) - 0.2, Z + Math.sin(w) * d, k * (j ? 0.2 : 0.32), k * (j ? 1.1 + r() * 0.6 : 2.1), k * (j ? 0.2 : 0.32), Math.sin(w) * (j ? 0.45 : 0.05), w, -Math.cos(w) * (j ? 0.45 : 0.05)]); } C.push({ x: X, z: Z, r: k * 0.6 }); }
    for (const [s, n] of [[lap(0.24), 4], [lap(1.08), 3], [lap(1.55), 3]]) for (let i = 0; i < n; i++) { const k = 0.6 + r() * 0.6, q = ang(...s) + (i - 1) * 0.05, [X, Z] = polar(q, rad(...s) - 4.6); for (let j = 0; j < 4; j++) { const w = j * 1.6 + i, d = j ? k * 0.4 : 0; cr.push([X + Math.cos(w) * d, h(X, Z) - 0.2, Z + Math.sin(w) * d, k * 0.24, k * (j ? 1.1 : 1.8), k * 0.24, Math.sin(w) * (j ? 0.45 : 0), w, -Math.cos(w) * (j ? 0.45 : 0)]); } }
    const cg = fuse([[new THREE.CylinderGeometry(0.75, 1, 0.75, 6).translate(0, 0.375, 0)], [new THREE.ConeGeometry(0.75, 0.3, 6).translate(0, 0.9, 0)]]), cm = tm(0xd83a1c); cm.emissive = new THREE.Color(0xff3a10); cm.emissiveIntensity = 0.55; cells(cr, cg, cm); }
  // Hỏa Thần Miếu: lưng dựa vách, mặt nhìn ra ngoài
  { const a = 0.66 * TAU, R = rad(...SHRINE), [x, z] = polar(a, R - 5.6), y = h(...SHRINE), g = site(x, y, z, a); add(g, box(9.6, 0.7, 6), stone, 0, 0.2, 0); add(g, box(4, 0.3, 1.2), pale, 0, 0.1, 3.4); add(g, box(7.4, 3.4, 3.8), wall, 0, 2.2, -0.6); add(g, box(2.2, 2.8, 0.2), dark, 0, 1.9, 1.35); for (const s of [-1, 1]) { add(g, box(1.3, 1.5, 0.12), warm, s * 2.5, 2.4, 1.35); for (const k of [2, 4.2]) add(g, cyl(0.2, 0.24, 3.6), red, s * k, 2.2, 2.4); } add(g, box(9.4, 0.36, 0.4), gold, 0, 3.9, 2.4); roof(g, 11, 6.6, 2.4, 3.7, 0.2); add(g, box(2.4, 0.8, 0.14), red, 0, 3.35, 2.65); add(g, box(2, 0.12, 0.16), gold, 0, 3.35, 2.68); done(g, 120); for (let i = -4; i <= 4; i++) put(g, a, x, z, i * 1.15, 1.6, 1.2); world.camBlocks.push({ x, z, r: 4.6, h: y + 7 });
    const q = polar(a, R + 2), k = site(q[0], y, q[1], a); add(k, cyl(0.95, 0.6, 0.9, 10), dark, 0, 0.75, 0); for (let i = 0; i < 3; i++) add(k, cyl(0.1, 0.08, 0.7, 6), dark, Math.cos(i * 2.1) * 0.55, 0.3, Math.sin(i * 2.1) * 0.55); add(k, cyl(0.85, 0.85, 0.08, 10), glow, 0, 1.18, 0); done(k); fire(q[0], y + 1.1, q[1], 1.1); C.push({ x: q[0], z: q[1], r: 1.05 }); }
  // Vọng Hỏa Đài: chòi sáu cột nhô ra mép
  { const [x, z] = LOOK, y = h(x, z), a = 1.31 * TAU, [X, Z] = polar(a, rad(x, z) + 3.4), g = site(X, y, Z, a); add(g, cyl(3.2, 3.5, 0.5, 8), stone, 0, 0.1, 0); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + 0.52; add(g, cyl(0.15, 0.17, 3.2, 7), red, Math.cos(w) * 2.5, 1.9, Math.sin(w) * 2.5); C.push({ x: X + Math.cos(w - a) * 2.5, z: Z + Math.sin(w - a) * 2.5, r: 0.3 }); } add(g, new THREE.ConeGeometry(4, 1.7, 6), tile, 0, 4.2, 0, 0, 0, 0); add(g, new THREE.ConeGeometry(0.3, 1, 6), gold, 0, 5.3, 0); add(g, cyl(0.7, 0.85, 0.5, 8), pale, 0, 0.6, 0); done(g); C.push({ x: X, z: Z, r: 0.95 }); }
  // Miệng Núi Lửa: vòng cột gãy, bốn lư lửa, sườn rồng hoá đá, cổng vào
  { const [x, z] = PALACE, y = TOPH, g = site(x, y, z); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; if (a < 0.4 || a > 5.9) continue; const X = Math.sin(a) * 20.4, Z = Math.cos(a) * 20.4, H = 2.4 + (i * 7 % 5) * 1.1; if (W(x + X, z + Z) < 0.7) continue; const Y = h(x + X, z + Z) - y; add(g, cyl(0.62, 0.72, H, 8), pale, X, Y + H / 2 - 0.2, Z, 0, i, (i % 3 - 1) * 0.06); add(g, box(1.8, 0.4, 1.8), stone, X, Y + 0.1, Z, 0, a); C.push({ x: x + X, z: z + Z, r: 0.95 }); }
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const Z = -22.5 - i * 0.2, k = 1 - Math.abs(i - 2.5) * 0.1; const c = new THREE.CatmullRomCurve3([V(s * (2 + i * 2.1), 0, 0), V(s * (3.2 + i * 2.1), 4.5 * k, 0.8), V(s * (2 + i * 2.1), 8.6 * k, 3.4)]); add(g, new THREE.TubeGeometry(c, 8, 0.34 * k, 6), tm(0xcab8a4), 0, 1.5, Z + i * i * 0.28); }
    for (const s of [-1, 1]) { add(g, box(1.3, 6.4, 1.3), stone, s * 4.7, 4, 25.5); add(g, box(1.7, 0.5, 1.7), gold, s * 4.7, 7.2, 25.5); C.push({ x: x + s * 4.7, z: z + 25.5, r: 1 }); add(g, new THREE.PlaneGeometry(1.1, 3.4), cloth, s * 4.7, 4.4, 26.2); } add(g, box(12.4, 0.8, 1), red, 0, 8, 25.5); add(g, box(10, 0.5, 0.8), red, 0, 6.6, 25.5);
    for (const a of [0.62, 1.62, 4.66, 5.66]) { const X = Math.sin(a) * 17.6, Z = Math.cos(a) * 17.6; add(g, cyl(0.85, 0.5, 1, 8), dark, X, 1, Z); add(g, cyl(0.4, 0.7, 0.6, 8), stone, X, 0.3, Z); fire(x + X, y + 1.4, z + Z, 1.2, 60); C.push({ x: x + X, z: z + Z, r: 0.85 }); } done(g, 130); }
  // đèn lửa dẫn đường dọc lối xoắn ốc, luôn nằm ở mép ngoài
  { const po = [], la = [], ba = []; for (let i = 14; i < 252; i += 9) { const p = ROAD.P[i], q = ROAD.P[i + 1], a = ang(p.x, p.z), R = rad(p.x, p.z); if (R < 30) continue; const [x, z] = polar(a, R + 4.3), y = h(x, z); if (W(x, z) < 1.4 || D(x, z) > -0.2 || Math.hypot(x - SHRINE[0], z - SHRINE[1]) < 7 || Math.hypot(x - LOOK[0], z - LOOK[1]) < 7) continue; po.push([x, y + 0.9, z, 0.24, 2, 0.24, 0, a, 0]); ba.push([x, y + 1.95, z, 0.62, 0.26, 0.62, 0, a, 0]); la.push([x, y + 2.3, z, 0.24, 0.42, 0.24]); C.push({ x, z, r: 0.35 }); } inst(box(1, 1, 1), stone, po); inst(box(1, 1, 1), dark, ba); inst(new THREE.OctahedronGeometry(1, 0), glow, la, false); }
}
// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ);
  for (let i = 0; i < NX * NZ; i++) { let k = B.W[i] < 0 ? [255, 122, 40] : B.D[i] > 0 ? [74, 50, 50] : B.P[i] < 2 ? [206, 172, 146] : [150, 112, 94]; if (B.W[i] >= 0) { const s = 1 + Math.max(-0.3, Math.min(0.3, (B.H[i] - B.H[Math.max(0, i - NX - 1)]) * 0.09)); k = k.map(v => v * s); } I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(40,26,28,.7)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.8, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
