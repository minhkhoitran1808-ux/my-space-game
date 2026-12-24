// Vân Kiếm Lục — map 5 "U Minh Cổ Mộ": lăng mộ của tông môn đã mất. Một trục thẳng, bốn bậc đất cao dần,
// ba cầu thang qua ba cổng, sông Vong Xuyên cắt ngang bậc thứ ba, trên cùng là Minh Điện. Đêm trăng, đèn hồn soi lối.
import * as THREE from 'three';
import { U, NOISE, CLOUDS, NEAR } from './look.js';
import { rng, Scatter, softRamp } from './foliage.js';
import { mergeByMat } from './npc.js';
import { buildVillage } from './village.js';
import { V, mix, sm, vn, fbm, tm, grass, noiseTex } from './map1.js';
import { deadTree, fuse } from './map4.js';
import { S } from './state.js';
import { CLEAR5, GATE_Q } from './quest5.js';

// ---------- bố cục ----------
export const GATES = [-70, -122, -174]; // mép ba bậc đất, mỗi bậc cao 5 m
const UP = 5, SL = 11, SW = 5; // cao mỗi bậc, dài cầu thang, nửa rộng cầu thang
const TOMBS = [-31, -46], LILY = [31, -42], STELE = [-30, -98], WELL = [31, -98], BRIDGE = [0, -147], COFF = [-30, -160], CANDLE = [31, -134], PALACE = [0, -207];
const vilD = (x, z) => Math.hypot(Math.max(0, -17 - x, x - 17), Math.max(0, -14 - z, z - 26));
const hw = z => (z > GATES[0] ? 49 - 26 * sm(-26, -10, z) : z > GATES[2] ? 45 : 31) + (vn(z * 0.09, 4) - 0.5) * 7;
const outD = (x, z) => Math.min(Math.max(Math.abs(x) - hw(z), -234 - z, z + 10), vilD(x, z) - 11);
const riverZ = x => BRIDGE[1] + Math.sin(x * 0.075) * 4 * sm(3, 16, Math.abs(x)), WATER = 9.35;
const riverD = (x, z) => Math.abs(z - riverZ(x)) - 4.1 + (vn(x * 0.25, z * 0.25) - 0.5) * 1.6;
const stairs = (x, z, pad = 0) => GATES.some(g => z < g + SL + pad && z > g - 2 - pad) && Math.abs(x) < 8 + pad;
// <0: đi được. Chỉ lên bậc trên bằng cầu thang, hai bên thang là lan can đá
function walkD(x, z) {
  let d = outD(x, z) + (vn(x * 0.22, z * 0.22) - 0.5) * 1.2 * sm(0, 8, vilD(x, z)); const a = Math.abs(x);
  for (const g of GATES) { const e = 1.9 - Math.abs(z - g); if (a > SW) d = Math.max(d, Math.min(e, a - SW)); if (z < g + SL && z > g - 1.9) d = Math.max(d, 1.35 - Math.abs(a - SW - 1.3)); }
  return d;
}
function rawH(x, z, w) {
  const n = fbm(x * 0.03 + 11, z * 0.03 + 5), nn = fbm(x * 0.09 - 5, z * 0.09), v = sm(0, 13, vilD(x, z)), a = Math.abs(x); let y = v * (0.2 + n * 3) * sm(-60, -46, z);
  for (const g of GATES) { const flat = sm(g - 0.7, g + 0.7, z); y += UP * (a < SW + 0.9 ? Math.min(1, Math.max(0, (g + SL - z) / SL)) : 1 - flat); }
  if (z < GATES[0] - 3 && a > 9) y += (nn - 0.5) * 1.1 * sm(9, 15, a) * GATES.reduce((k, g) => k * sm(2, 7, Math.abs(z - g)), 1);
  const e = outD(x, z); if (z > GATES[1] - 60 && z < GATES[1]) { const dip = sm(1.5, -1.5, w) * 1.5; y -= a < 3 ? 0 : dip * sm(3, 4.2, a); if (a < 4) y += 1.3 * Math.max(0, 1 - ((z - BRIDGE[1]) / 7.5) ** 2) * sm(4, 2.9, a); }
  return y + sm(0, 17, e + (n - 0.5) * 6) * (15 + n * 26) + sm(-1, 4, e) * (nn - 0.3) * 5;
}

// ---------- lưới nướng sẵn ----------
const X0 = -90, Z0 = -262, CS = 1.5, NX = 121, NZ = 208;
let B = null;
function bake() {
  if (B) return B; const n = NX * NZ, H = new Float32Array(n), W = new Float32Array(n), D = new Float32Array(n);
  for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + k * CS, z = Z0 + j * CS, w = z < GATES[1] - 5 && z > GATES[2] + 12 ? riverD(x, z) : 99; W[i] = w; D[i] = walkD(x, z); H[i] = rawH(x, z, w); }
  return B = { H, W, D };
}
function tri(A, x, z) {
  const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CS)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CS)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + NX] - A[k]) * b : A[k + NX + 1] + (A[k + NX] - A[k + NX + 1]) * (1 - a) + (A[k + 1] - A[k + NX + 1]) * (1 - b);
}
export const field = (x, z) => tri(B.H, x, z);
const wet = (x, z) => tri(B.H, x, z) < WATER - 0.12 && tri(B.W, x, z) < 0.5;
export const PLACES = [
  { id: 'bamo', n: 'Bãi Mộ Hoang', x: TOMBS[0], z: TOMBS[1], r: 14, d: 'Hàng trăm nấm mộ không ai hương khói' }, { id: 'bingan', n: 'Đầm Bỉ Ngạn', x: LILY[0], z: LILY[1], r: 14, d: 'Hoa nở đỏ rực quanh gốc cây chết' },
  { id: 'dinhbia', n: 'Đình Bia Rùa', x: STELE[0], z: STELE[1], r: 10, d: 'Rùa đá cõng tấm bia khắc tên cả tông môn' }, { id: 'gienghon', n: 'Giếng Hồn', x: WELL[0], z: WELL[1], r: 9, d: 'Đốm sáng cứ bay lên từ đáy giếng' },
  { id: 'naiha', n: 'Cầu Nại Hà', x: BRIDGE[0], z: BRIDGE[1], r: 8, d: 'Bên dưới là sông Vong Xuyên, lội xuống thì chậm bước' }, { id: 'quantai', n: 'Vườn Quan Tài', x: COFF[0], z: COFF[1], r: 12, d: 'Nắp nào hở thì đừng lại gần' },
  { id: 'nen', n: 'Rừng Nến', x: CANDLE[0], z: CANDLE[1], r: 11, d: 'Nến thắp cho người đã khuất, gió thổi không tắt' }, { id: 'minhdien', n: 'Minh Điện', x: PALACE[0], z: PALACE[1], r: 22, d: 'Nơi U Minh Quỷ Vương trấn giữ' }];
const KEEP = [[LILY, 3.5], [STELE, 6], [WELL, 4], [PALACE, 20]];
// số cổng đã mở: giải xong phong ấn nào thì mở cổng đó; đã qua map thì mở hết
export const openN = () => { const q = S?.q5; return !q || S.unlocked > 5 ? 3 : Math.max(q.g || 0, GATE_Q.filter(k => q.i > k).length); };
const DW = (x, z) => { const n = openN(), d = tri(B.D, x, z); return n > 2 ? d : Math.max(d, 2 - Math.abs(z - GATES[n] + 1)); };
export const M5 = {
  openN,
  boss: PALACE, sun: [2.5, 1.5], walls: true, qs: 4, q1: true, nav: [-66, -244, 90, 186], chests: [[-43, -57], [40, -113], [39, -164]],
  inside: (x, z, pad = 0) => DW(x, z) < (pad < 0 ? 0.5 : -0.5 - pad * 0.1),
  clamp(p) { for (let i = 0; i < 6; i++) { const d = DW(p.x, p.z) + 0.6; if (d <= 0) return; const e = 0.8, gx = DW(p.x + e, p.z) - DW(p.x - e, p.z), gz = DW(p.x, p.z + e) - DW(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * d; p.z -= gz / l * d; } },
  ok: (x, z) => z > (GATES[openN()] ?? -999) + 3 && tri(B.D, x, z) < -1.6 && vilD(x, z) > 9 && tri(B.W, x, z) > 1.5 && !stairs(x, z, 2) && !KEEP.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 1.5),
  mob(x, z) { const w = z > GATES[0] ? [0.35, 0.2, 0.45] : z > GATES[1] ? [0.4, 0.3, 0.3] : [0.25, 0.45, 0.3]; let r = Math.random(); for (let i = 0; i < 3; i++) if ((r -= w[i]) < 0) return i; return 0; },
  depth: z => Math.min(1, Math.max(0, (-20 - z) / 175)), wet, places: PLACES,
};
const GLSL = `uniform sampler2D tN, tM, tH; uniform vec4 uB; uniform float uSh;
${CLOUDS}
${NEAR}
vec2 vkUV(vec2 p){ return (p - uB.xy) / uB.zw; }
vec3 vkGrass(vec2 p){ vec4 a = texture2D(tN, p * 0.011), b = texture2D(tN, p * 0.05); vec3 c = mix(vec3(0.075, 0.2, 0.2), vec3(0.17, 0.34, 0.27), smoothstep(0.35, 0.65, a.g * 0.6 + b.g * 0.4)); return mix(c, vec3(0.24, 0.2, 0.36), smoothstep(0.52, 0.7, a.r * 0.6 + b.b * 0.4) * 0.75); }`;
const TEAL = 0x58ffd6, C4 = 38; // cỡ ô khi gộp vật

// Bộ đồ nghề dựng cảnh, dùng chung cho các map sau
export function kit(world, G) {
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, c, s = 8) => new THREE.CylinderGeometry(a, b, c, s), ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
  const site = (x, y, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; G.add(g); return g; }, add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const done = (g, R = 100) => { mergeByMat(g); for (const m of g.children) m.geometry.computeBoundingSphere(); const x = g.position.x, z = g.position.z; world.anim.push({ o: g, f: (o, t, dt, c) => { o.visible = Math.hypot(c.x - x, c.z - z) < R; } }); };
  // danh sách: [x, y, z, sx, sy, sz, rx, ry, rz, màu]
  const inst = (geo, m, l, sh = true) => { if (!l.length) return null; const o = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color(); l.forEach((a, i) => { o.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), q.setFromEuler(e.set(a[6] || 0, a[7] || 0, a[8] || 0)), V(a[3], a[4], a[5]))); if (a[9] !== undefined) o.setColorAt(i, c.set(a[9])); }); o.castShadow = sh; o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); return o; };
  const cells = (L, geo, m, sh = true, far = 0) => { const K = new Map(); for (const a of L) { const k = Math.floor(a[0] / C4) + '_' + Math.floor(a[2] / C4); (K.get(k) || K.set(k, []).get(k)).push(a); } for (const l of K.values()) { const o = inst(geo, m, l, sh); if (far) { const c = o.boundingSphere.center; world.anim.push({ o, f: (o, t, dt, p) => { o.visible = Math.hypot(p.x - c.x, p.z - c.z) < far; } }); } } };
  const put = (yaw, x, z, a, b, R) => world.colliders.push({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b, r: R });
  // mái cong: rộng w, sâu d, cao H
  const roof = (g, tile, dark, horn, w, d, H, y, z = 0) => { const s = new THREE.Shape(), D = d / 2, t = 0.26; s.moveTo(-D - 0.5, 0.7); s.quadraticCurveTo(-D * 0.55, H * 0.12, 0, H); s.quadraticCurveTo(D * 0.55, H * 0.12, D + 0.5, 0.7); s.lineTo(D + 0.34, 0.7 - t); s.quadraticCurveTo(D * 0.5, H * 0.12 - t, 0, H - t); s.quadraticCurveTo(-D * 0.5, H * 0.12 - t, -D - 0.34, 0.7 - t);
    const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 7, steps: 8 }); e.translate(0, 0, -w / 2); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + q * q * q * 0.055 * w); } e.rotateY(Math.PI / 2); e.computeVertexNormals(); add(g, e, tile, 0, y, z); add(g, box(w * 0.9, 0.34, 0.4), dark, 0, y + H + 0.1, z); for (const k of [-1, 1]) add(g, new THREE.ConeGeometry(0.22, 1.1, 6), horn, k * w * 0.47, y + H + 0.05 * w, z, 0, 0, -k * 0.5); };
  const fire = (x, y, z, k, cols, R = 75) => { const f = cols.map((c, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry((0.42 - i * 0.11) * k, (1.25 - i * 0.3) * k, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25), transparent: i < 2, opacity: [0.5, 0.75, 1][i], depthWrite: false })); m.position.set(x, y + (0.62 - i * 0.1) * k, z); G.add(m); return m; }); world.anim.push({ o: f, f: (o, t, dt, c) => { const v = Math.hypot(c.x - x, c.z - z) < R; o.forEach((m, i) => { m.visible = v; if (v) { m.scale.set(1 + Math.sin(t * 7 + i * 2 + x) * 0.1, 1 + Math.sin(t * 9 + i + z) * 0.16, 1 + Math.cos(t * 6 + i) * 0.1); m.rotation.y = t * 1.6; } }); } }); };
  return { box, cyl, ball, site, add, done, inst, cells, put, roof, fire };
}

export function buildMap5(world, G, pal, H) { // H: hàm phụ { decor }
  bake();
  const r = rng(5151), h = (x, z) => tri(B.H, x, z), W = (x, z) => tri(B.W, x, z), D = (x, z) => tri(B.D, x, z), dist = (c, x, z) => Math.hypot(x - c[0], z - c[1]);
  const spread = (n, ok, A = [X0 + 6, X0 + (NX - 4) * CS, Z0 + 6, Z0 + (NZ - 4) * CS]) => { const o = []; for (let t = 0; o.length < n && t < n * 60; t++) { const x = mix(A[0], A[1], r()), z = mix(A[2], A[3], r()), k = ok(x, z); if (k && r() < k) o.push([x, z]); } return o; };
  const pathD = (x, z) => { let d = z < -8 && z > -190 ? Math.abs(x) : 99; for (const c of [TOMBS, LILY, STELE, WELL, COFF, CANDLE]) if ((x > 0) === (c[0] > 0) && Math.abs(x) < Math.abs(c[0])) d = Math.min(d, Math.abs(z - c[1] - Math.sin(x * 0.12) * 1.6) + 0.8); return d; };
  const free = (x, z, p) => vilD(x, z) > 3 && pathD(x, z) > p && W(x, z) > 1.6 && !stairs(x, z, 1.5) && !GATES.some(g => Math.abs(z - g) < 3) && !KEEP.some(([c, q]) => dist(c, x, z) < q + 1.2) && !CLEAR5.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + p - 3);
  // đèn hồn hai bên thần đạo và dọc lối rẽ
  const lamps = []; for (let z = -20; z > -186; z -= 9) for (const s of [-1, 1]) if (!stairs(0, z, 1) && !CLEAR5.some(c => Math.hypot(c[0] - s * 4.5, c[1] - z) < 1.8 || c[2] > 6 && Math.abs(c[1] - z) < 4.6) && Math.abs(z - BRIDGE[1]) > 8) lamps.push([s * 4.5, z]);
  for (const c of [TOMBS, STELE, WELL, COFF, CANDLE, LILY]) for (const k of [0.38, 0.68]) lamps.push([c[0] * k, c[1] - 3.2 + Math.sin(c[0] * k * 0.12) * 1.6]);
  const glow = [...lamps.map(a => [...a, 6]), [...WELL, 11], [...CANDLE, 13], ...[-1, 1].flatMap(s => [[s * 15, -196, 8], [s * 15, -218, 8]])];

  const S = new Scatter(world, G), at = (l, k0, k1, cols, sink = 0.1) => l.map(([x, z]) => { const c = new THREE.Color(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.9 + r() * 0.2); return [x, h(x, z) - sink, z, mix(k0, k1, r()), r() * 6.28, c]; }), trunks = [];
  const pines = [], gap = (l, x, z, q) => !l.some(a => Math.hypot(a[0] - x, a[1] - z) < q); spread(150, (x, z) => { const d = D(x, z), o = outD(x, z); if (vilD(x, z) < 6 || o < -4 || o > 12 || (d < 0 && !free(x, z, 4)) || Math.abs(x) < 9 || !gap(pines, x, z, 5) || GATES.some(g => Math.abs(z - g) < 4)) return 0; pines.push([x, z]); if (d < 0) { world.colliders.push({ x, z, r: 0.5 }); trunks.push([x, z]); } return 1; });
  S.put('pine', at(pines, 0.95, 1.7, [0x2f7a72, 0x3a6a86, 0x2a5a6a, 0x4a5a92], 0.5));
  S.put('bush', at(spread(210, (x, z) => D(x, z) < 0.5 && outD(x, z) < 1 && free(x, z, 2.6) ? 1 : 0), 0.45, 1, [0x2f6a62, 0x3f5a7a, 0x3a7a66, 0x5a527e])); S.finish();

  // ---------- dữ liệu cho mặt đất ----------
  const N = NX * NZ, half = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N * 4), md = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const x = X0 + (i % NX) * CS, z = Z0 + (i / NX | 0) * CS, p = pathD(x, z), d = B.D[i], pz = Math.max(dist(PALACE, x, z) - 21, 0); let gl = 0; for (const [a, b, q] of glow) gl = Math.max(gl, sm(q, 0, Math.hypot(a - x, b - z)));
    const slab = Math.max(sm(3.2, 2.2, Math.abs(x)) * (z < GATES[0] + SL && z > -190 ? 1 : 0), sm(1.5, 0, pz), stairs(x, z, 0) && Math.abs(x) < 6 ? 1 : 0, sm(7, 5.6, dist(STELE, x, z)), sm(5.5, 4.4, dist(WELL, x, z)));
    hd[i * 4] = half(B.H[i]); hd[i * 4 + 1] = half(1); hd[i * 4 + 2] = half(0.49 * sm(1.6, 3.6, p) * (1 - slab) * sm(0.4, 2, B.W[i]) * sm(3, 0, d) * (z < GATES[2] ? 0.4 : 1)); hd[i * 4 + 3] = half(1);
    md[i * 4] = (1 - sm(1.4, 3.2, p)) * 255; md[i * 4 + 1] = Math.max(0, Math.min(255, 128 - B.W[i] * 24)); md[i * 4 + 2] = slab * 255; md[i * 4 + 3] = gl * 255;
  }
  const lin = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; world.own.push(t); return t; }, tH = lin(new THREE.DataTexture(hd, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType)), tM = lin(new THREE.DataTexture(md, NX, NZ));
  const shared = { tN: { value: noiseTex() }, tM: { value: tM }, tH: { value: tH }, uB: { value: new THREE.Vector4(X0 - CS / 2, Z0 - CS / 2, NX * CS, NZ * CS) }, uSh: world.uSh };
  { const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), gy = (i, j) => B.H[Math.min(NZ - 1, Math.max(0, j)) * NX + Math.min(NX - 1, Math.max(0, i))], v = V();
    for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { pos[i * 3] = X0 + k * CS; pos[i * 3 + 1] = B.H[i]; pos[i * 3 + 2] = Z0 + j * CS; v.set(gy(k - 1, j) - gy(k + 1, j), 2 * CS, gy(k, j - 1) - gy(k, j + 1)).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
    const Q = 6, A = new THREE.BufferAttribute(pos, 3), Bn = new THREE.BufferAttribute(nor, 3), mat = new THREE.MeshToonMaterial({ gradientMap: softRamp() });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vkP, vkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvkP = position; vkN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uFocus; varying vec3 vkP, vkN; vec3 vkGl;\n${NOISE}\n${GLSL}`).replace('#include <color_fragment>', `{
        vec2 p = vkP.xz, uv = vkUV(p); vec4 M = texture2D(tM, uv), n0 = texture2D(tN, p * 0.009), n1 = texture2D(tN, p * 0.045), n2 = texture2D(tN, p * 0.16 + 0.37); vec3 nn = normalize(vkN); float sl = 1.0 - nn.y, e = n1.a * 0.55 + n2.b * 0.45 - 0.5;
        vec3 c = vkGrass(p) * (0.85 + 0.3 * n2.g); c = mix(c, vec3(0.2, 0.165, 0.235), smoothstep(0.5, 0.64, n1.b * 0.6 + n0.g * 0.4) * 0.7); // rêu xanh, đất tím
        float pk = smoothstep(0.4, 0.6, M.r + e * 0.7); c = mix(c, mix(vec3(0.27, 0.26, 0.33), vec3(0.4, 0.39, 0.45), n2.g), pk * 0.85);
        // đá lát: thần đạo và sân điện
        { vec2 q = p * 0.44 + (n1.rg - 0.5) * 0.12; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 b = abs(fract(q) - 0.5); float id = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 437.5), jo = smoothstep(0.445, 0.475, max(b.x, b.y)); vec3 st = mix(vec3(0.25, 0.265, 0.35), vec3(0.42, 0.44, 0.52), n2.b * 0.6 + id * 0.4); st = mix(st, vec3(0.16, 0.3, 0.27), smoothstep(0.55, 0.7, n1.g * 0.6 + n2.a * 0.4) * 0.6); c = mix(c, mix(st, vec3(0.08, 0.13, 0.15), jo), smoothstep(0.4, 0.62, M.b + e * 0.45)); }
        // vách: đá xanh tím, vân ngang
        if (sl > 0.14) { float rk = smoothstep(0.26, 0.42, sl + (n1.g - 0.5) * 0.2), az = p.x + p.y, lay = texture2D(tN, vec2(az * 0.012, vkP.y * 0.06)).g, col = texture2D(tN, vec2(az * 0.05, vkP.y * 0.012)).b; vec3 rock = mix(vec3(0.115, 0.135, 0.22), vec3(0.2, 0.22, 0.33), smoothstep(0.25, 0.75, col)); rock = mix(rock, vec3(0.1, 0.24, 0.24), smoothstep(0.55, 0.7, lay) * 0.6); rock = mix(rock, vec3(0.34, 0.38, 0.52), smoothstep(0.55, 0.75, nn.y + (n1.g - 0.5) * 0.3) * 0.45); c = mix(c, rock, rk * (1.0 - M.b)); }
        float w = M.g - 0.5; c = mix(c, vec3(0.05, 0.13, 0.14), smoothstep(-0.1, 0.02, w) * smoothstep(0.42, 0.2, sl)); // bờ sông ướt
        vkGl = vec3(0.1, 0.62, 0.52) * M.a * M.a * (0.34 + 0.05 * sin(uTime * 1.7 + p.x)) * (0.6 + c.g * 1.6);
        // trận đồ trước Minh Điện
        { vec2 q = p - vec2(${PALACE[0].toFixed(1)}, ${PALACE[1].toFixed(1)}); float R = length(q); if (R < 17.0) { float a = atan(q.y, q.x), l = max(smoothstep(0.16, 0.05, abs(R - 15.4)), smoothstep(0.11, 0.03, abs(R - 14.4))); l = max(l, smoothstep(0.12, 0.03, abs(R - 8.0))); float k = a * 12.0 / 3.14159, f = abs(fract(k) - 0.5); l = max(l, smoothstep(0.12, 0.06, f) * step(8.4, R) * step(R, 14.0) * step(0.5, fract(floor(k) * 0.5)) * 0.8); vec2 t = abs(fract(vec2(k * 0.5 + 0.25, (R - 9.2) * 0.5)) - 0.5); l = max(l, smoothstep(0.33, 0.29, max(t.x * 2.0, t.y)) * smoothstep(0.19, 0.24, max(t.x * 2.0, t.y)) * step(9.2, R) * step(R, 13.2) * 0.9);
          for (float i = 0.0; i < 2.0; i++) { float b = mod(a + i * 0.5236, 1.0472) - 0.5236; l = max(l, smoothstep(0.1, 0.03, abs(R * cos(b) - 5.0 + abs(b) * 2.2))); } vkGl += mix(vec3(0.2, 0.9, 0.75), vec3(0.6, 0.35, 1.0), 0.5 + 0.5 * sin(a * 2.0 + uTime * 0.6)) * l * (0.5 + 0.16 * sin(uTime * 1.4 - R * 0.6)); } }
        c *= vkNear(tN, p, vkP.y); vec4 cl = texture2D(tN, p * 0.0021 + vec2(uTime * 0.0015, uTime * 0.0006)); diffuseColor.rgb = c * 1.18 * mix(vec3(1.0), vec3(0.72, 0.76, 0.86), smoothstep(0.5, 0.68, cl.r * 0.65 + cl.g * 0.35)); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight += vkGl;\n#include <opaque_fragment>'); };
    mat.customProgramCacheKey = () => 'm5ground';
    for (let qj = 0; qj < Q; qj++) for (let qi = 0; qi < Q; qi++) { const i0 = Math.floor(qi * (NX - 1) / Q), i1 = Math.floor((qi + 1) * (NX - 1) / Q), j0 = Math.floor(qj * (NZ - 1) / Q), j1 = Math.floor((qj + 1) * (NZ - 1) / Q), idx = []; let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + NX, a + NX + 1, a + 1); lo = Math.min(lo, B.H[a]); hi = Math.max(hi, B.H[a]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setAttribute('normal', Bn); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(X0 + (i0 + i1) / 2 * CS, (lo + hi) / 2, Z0 + (j0 + j1) / 2 * CS), Math.hypot((i1 - i0) * CS / 2, (hi - lo) / 2 + 2, (j1 - j0) * CS / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; G.add(m); } }
  river(world, G, shared); grass(world, G, shared, r, GLSL, 'm5'); props(world, G, r, h, W, D, free, spread, trunks, lamps, dist); H.decor();
  world.mini = minimap(trunks);
}

// ---------- sông Vong Xuyên ----------
function river(world, G, shared) {
  const p = [], d = [], ix = [], n = 80, m = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = -72 + i * 1.8, k = (j / m - 0.5) * 2; p.push(x, WATER, riverZ(x) + k * 6.6); d.push(k); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(d, 1)); g.setIndex(ix); const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]); Object.assign(u, { tN: shared.tN, uTime: U.uTime, tH: shared.tH, uB: shared.uB });
  G.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, fog: true, side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute float aK; varying float k; varying vec3 vP;\n#include <fog_pars_vertex>\nvoid main(){ k = aK; vP = position; vec4 mvPosition = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tN, tH; uniform vec4 uB; uniform float uTime; varying float k; varying vec3 vP;
      void main(){ vec2 p = vP.xz, q = p + vec2(-uTime * 0.9, sin(uTime * 0.3) * 0.3); vec4 a = texture2D(tN, q * vec2(0.035, 0.07)), b = texture2D(tN, (q + vec2(-uTime * 0.5, 0.0)) * vec2(0.1, 0.22)); float dep = clamp((vP.y - texture2D(tH, (p - uB.xy) / uB.zw).r) / 1.3, 0.0, 1.0);
        vec3 c = mix(vec3(0.03, 0.2, 0.23), vec3(0.012, 0.055, 0.12), dep); c = mix(c, vec3(0.04, 0.33, 0.33), smoothstep(0.52, 0.66, a.g * 0.6 + b.g * 0.4) * 0.55); float st = smoothstep(0.7, 0.78, a.a * 0.5 + b.a * 0.5); c += vec3(0.25, 0.8, 0.7) * st * 0.5;
        vec3 v = normalize(cameraPosition - vP), r = reflect(-v, normalize(vec3((b.r - 0.5) * 0.4, 1.0, (b.b - 0.5) * 0.4))); c += vec3(0.75, 0.88, 1.0) * pow(max(dot(r, normalize(vec3(-0.62, 0.62, 0.48))), 0.0), 60.0); c += vec3(0.16, 0.2, 0.42) * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);
        float fo = smoothstep(0.16, 0.05, dep + (b.b - 0.5) * 0.14); c = mix(c, vec3(0.5, 0.9, 0.85), fo * 0.7); gl_FragColor = vec4(c, mix(0.7, 0.95, dep));\n#include <fog_fragment>\n}` })));
}

function props(world, G, r, h, W, D, free, spread, trunks, lamps, dist) {
  const C = world.colliders, K = kit(world, G), { box, cyl, ball, site, add, done, inst, cells, put, roof, fire } = K, TAU = Math.PI * 2, any = tm(0xffffff);
  const stone = tm(0x6a7088), pale = tm(0xa4a8ba), deep = tm(0x3e425c), wood = tm(0x4a3646), dark = tm(0x232338), red = tm(0x9a2c46), gold = tm(0xd0a44c), tile = tm(0x2f4a66, { side: THREE.DoubleSide }), wall = tm(0x7a7890), moss = tm(0x3c6a5c), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL).multiplyScalar(1.2) }), warm = new THREE.MeshBasicMaterial({ color: 0xffc070 }), SOUL = [0x12a08c, 0x4cf0cc, 0xdcfff2];
  buildVillage(world, G, 'grave', () => h(0, 4), tm);

  // tường chắn ba bậc đất: khối đá xếp, lan can, hốc đèn
  { const bl = [], cp = [], ni = [], lg = []; for (const g of GATES) for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const x = s * (SW + 2.3 + i * 2.2), e = Math.abs(x) - hw(g + 1) - 5; if (e > 0) break; const lo = Math.min(h(x, g + 2.4), h(x, g + 3.5)), up = UP * (GATES.indexOf(g) + 1), H = up + 0.75 - lo + 0.6; bl.push([x, lo - 0.6 + H / 2, g, 2.18, H, 2.1, 0, 0, 0, [0x6a7088, 0x626a84, 0x747a90][i % 3]]); cp.push([x, up + 0.85, g, 2.3, 0.28, 2.4]); if (i % 3 === 1) { ni.push([x, lo + 2.1, g + 0.98, 0.95, 1.4, 0.24]); lg.push([x, lo + 1.85, g + 1.14, 0.2, 0.34, 0.12]); } }
    cells(bl, box(1, 1, 1), any); cells(cp, box(1, 1, 1), pale); cells(ni, box(1, 1, 1), dark, false); cells(lg, new THREE.OctahedronGeometry(1, 0), glow, false);
    const st = [], ra = []; for (const g of GATES) { const n = 14, y0 = h(0, g + SL + 0.8); for (let i = 0; i < n; i++) { const z = g + SL - (i + 0.5) * SL / n; st.push([0, h(0, z) - 0.32, z, 10.4, 0.75, SL / n + 0.12, 0, 0, 0, i % 2 ? 0x8a90a8 : 0x7a8098]); } for (const s of [-1, 1]) { const a = Math.atan2(UP, SL); ra.push([s * (SW + 1), (y0 + h(0, g - 1)) / 2 - 0.6, g + SL / 2, 1.1, 3.4, SL / Math.cos(a) + 0.6, a, 0, 0]); ra.push([s * (SW + 1), y0 + 0.9, g + SL + 0.5, 1.4, 2.8, 1.4]); } } inst(box(1, 1, 1), any, st); inst(box(1, 1, 1), pale, ra); }
  // ba cổng: mỗi cổng một dáng, cửa mở
  GATES.forEach((gz, i) => { const y = h(0, gz - 1), g = site(0, y, gz - 1.2); for (const s of [-1, 1]) { add(g, box(1.5, 6.2 + i, 1.8), stone, s * 6, 3 + i / 2, 0); add(g, box(2, 0.7, 2.3), pale, s * 6, 0.3, 0);  add(g, cyl(0.42, 0.34, 0.9, 6), glow, s * 3.9, 4.4 + i * 0.6, 1.2); add(g, cyl(0.5, 0.5, 0.1, 6), dark, s * 3.9, 4.9 + i * 0.6, 1.2); C.push({ x: s * 6, z: gz - 1.2, r: 1.1 }); C.push({ x: s * 4.9, z: gz - 2.6, r: 0.4 });
      const d = site(s * 5.1, y, gz - 1.5); add(d, box(5.05, 4.9, 0.3), red, -s * 2.53, 2.45, 0); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) add(d, ball(0.14, 6, 5), gold, -s * (0.75 + b * 1.15), 0.8 + a * 1.1, 0.18); add(d, new THREE.TorusGeometry(0.3, 0.06, 6, 14), gold, -s * 4.6, 2.3, 0.2); mergeByMat(d); d.children.forEach(m => m.geometry.computeBoundingSphere()); d.rotation.y = openN() > i ? s * 1.75 : 0; world.anim.push({ o: d, f: (o, t, dt) => { const w = openN() > i ? s * 1.75 : 0; o.rotation.y += Math.max(-dt * 0.9, Math.min(dt * 0.9, w - o.rotation.y)); } }); }
    { const e = site(0, y + 2.6, gz - 1.15), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL), transparent: true, depthWrite: false, side: THREE.DoubleSide }); for (const [q, w, n] of [[1.75, 0.09, 48], [1.45, 0.05, 48], [0.95, 0.07, 4], [0.95, 0.07, 3]]) e.add(new THREE.Mesh(new THREE.RingGeometry(q - w, q, n), m)); world.anim.push({ o: e, f: (o, t, dt) => { const v = openN() > i; m.opacity = Math.max(0, Math.min(0.85 + Math.sin(t * 2) * 0.12, m.opacity + (v ? -dt : dt))); o.visible = m.opacity > 0.01; o.rotation.z = t * 0.25; } }); }
    add(g, box(13.6, 0.9, 1.5), red, 0, 5.8 + i, 0); add(g, box(12.4, 0.16, 1.6), gold, 0, 5.4 + i, 0); add(g, box(3.4, 1, 0.24), dark, 0, 5.8 + i, 0.85); add(g, box(2.9, 0.14, 0.28), glow, 0, 5.8 + i, 0.88); roof(g, tile, dark, gold, 16, 5, 2.2, 6 + i); if (i > 0) { add(g, box(8, 1.4, 1.4), wall, 0, 8.8 + i, 0); roof(g, tile, dark, gold, 10, 4, 1.9, 9 + i); } done(g, 150); });
  // đèn hồn
  { const po = [], ca = [], la = [], tp = []; for (const [x, z] of lamps) { const y = h(x, z); po.push([x, y + 0.7, z, 0.26, 1.6, 0.26]); ca.push([x, y + 1.52, z, 0.72, 0.16, 0.72]); la.push([x, y + 1.86, z, 0.23, 0.36, 0.23]); tp.push([x, y + 2.36, z, 0.6, 0.42, 0.6, 0, 0.785]); C.push({ x, z, r: 0.4 }); } inst(box(1, 1, 1), stone, po); inst(box(1, 1, 1), pale, ca); inst(new THREE.OctahedronGeometry(1, 0), glow, la, false); inst(new THREE.ConeGeometry(1, 1, 4), deep, tp); }
  // mộ phần: bia đá đủ dáng, nấm đất, bia gãy
  { const A = [], Bb = [], Cc = [], mo = [], cand = [], pts = []; const grave = (x, z, k, yaw) => { const y = h(x, z), t = (r() - 0.5) * 0.22, c = [0x8a90a8, 0x747a94, 0x9a9cb0, 0x6a7a86][r() * 4 | 0], v = r(); (v < 0.45 ? A : v < 0.75 ? Bb : Cc).push([x, y - 0.1, z, k, k * (0.85 + r() * 0.4), k, t, yaw, (r() - 0.5) * 0.2, c]); if (v < 0.8) mo.push([x - Math.sin(yaw) * 1.35 * k, y - 0.12, z - Math.cos(yaw) * 1.35 * k, k * 0.95, k * 0.62, k * 1.25, 0, yaw, 0, [0x3a5a56, 0x4a4664, 0x35524a][r() * 3 | 0]]); if (r() < 0.22) cand.push([x + Math.sin(yaw) * 0.6 * k, y + 0.12, z + Math.cos(yaw) * 0.6 * k, 0.07, 0.24, 0.07]); C.push({ x, z, r: 0.5 * k }); };
    for (const [x, z] of spread(150, (x, z) => { if (D(x, z) > -1.5 || !free(x, z, 3.4) || z < GATES[2] || dist(LILY, x, z) < 14 || dist(CANDLE, x, z) < 12 || dist(COFF, x, z) < 11) return 0; const f = dist(TOMBS, x, z) < 19 ? 1 : z > GATES[0] ? 0.35 : 0.12; if (pts.some(q => Math.hypot(q[0] - x, q[1] - z) < (f === 1 ? 3 : 4.4))) return 0; if (r() < f) { pts.push([x, z]); return 1; } return 0; })) grave(x, z, 0.8 + r() * 0.6, (r() - 0.5) * 0.6);
    const slab = (() => { const s = new THREE.Shape(); s.moveTo(-0.45, 0); s.lineTo(-0.45, 1.1); s.quadraticCurveTo(-0.45, 1.55, 0, 1.55); s.quadraticCurveTo(0.45, 1.55, 0.45, 1.1); s.lineTo(0.45, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.12); })();
    cells(A, fuse([[slab], [box(1.2, 0.3, 0.6).translate(0, 0.15, 0)]]), any); cells(Bb, fuse([[box(0.8, 1.7, 0.26).translate(0, 0.85, 0)], [box(1.1, 0.26, 0.5).translate(0, 1.75, 0)], [box(1.2, 0.3, 0.6).translate(0, 0.15, 0)]]), any); cells(Cc, fuse([[box(0.85, 0.75, 0.25).translate(0, 0.35, 0)], [box(0.8, 0.7, 0.22).rotateX(1.35).translate(0.15, 0.14, 0.75)]]), any); cells(mo, new THREE.SphereGeometry(1, 9, 5, 0, TAU, 0, 1.57), any); cells(cand, cyl(1, 1, 1, 6), glow, false, 50); }
  // cây chết
  { const T = [deadTree(23), deadTree(37)], L = [[], []], pts = [[LILY[0], LILY[1]]]; L[0].push([LILY[0], h(...LILY) - 0.1, LILY[1], 2, 1.9, 2, 0, 1, 0, 0x4a3e58]); C.push({ x: LILY[0], z: LILY[1], r: 0.9 }); trunks.push(LILY);
    for (const [x, z] of spread(56, (x, z) => { if (D(x, z) > -1.4 || !free(x, z, 3.6) || z < GATES[2] || dist(CANDLE, x, z) < 9 || pts.some(q => Math.hypot(q[0] - x, q[1] - z) < 6.5)) return 0; pts.push([x, z]); return 1; })) { const s = 0.8 + r() * 0.8, y = h(x, z); L[r() < 0.5 ? 0 : 1].push([x, y, z, s, s, s, 0, r() * 6.28, 0, [0x4a3e58, 0x3a3a56, 0x54465a][r() * 3 | 0]]); C.push({ x, z, r: 0.34 * s }); trunks.push([x, z]); } L.forEach((l, i) => cells(l, T[i], any)); }
  // hoa bỉ ngạn: cánh cong ngược, nhị dài
  { const P = [], N = [], cv = [], tri3 = (a, b, c, k) => { P.push(...a, ...b, ...c); for (const q of [a, b, c]) { N.push(0, 1, 0); cv.push(...k); } }, q4 = (a, b, c, d, k) => { tri3(a, b, c, k); tri3(a, c, d, k); }, G1 = [0.16, 0.42, 0.24], R1 = [0.92, 0.05, 0.12], R2 = [1, 0.32, 0.28]; q4([-0.02, 0, 0], [0.02, 0, 0], [0.02, 0.62, 0], [-0.02, 0.62, 0], G1); q4([0, 0, -0.02], [0, 0, 0.02], [0, 0.62, 0.02], [0, 0.62, -0.02], G1);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = Math.cos(a), s = Math.sin(a), pt = (d, y, w) => [[c * d - s * w, y, s * d + c * w], [c * d + s * w, y, s * d - c * w]], A = pt(0.03, 0.62, 0.02), E = pt(0.17, 0.74, 0.04), F = pt(0.27, 0.68, 0.032), H = pt(0.29, 0.56, 0.006); q4(A[0], A[1], E[1], E[0], R1); q4(E[0], E[1], F[1], F[0], R2); q4(F[0], F[1], H[1], H[0], R1); const b = a + 0.45, x = Math.cos(b), z = Math.sin(b); tri3([0, 0.64, 0], [x * 0.36, 0.88, z * 0.36], [x * 0.35 + z * 0.02, 0.86, z * 0.35 - x * 0.02], R2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cv, 3)); const m = tm(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a0610 });
    const l = spread(900, (x, z) => { if (D(x, z) > 0 || !free(x, z, 1.5) && dist(LILY, x, z) > 14 || W(x, z) < 0.8 || Math.abs(x) < 3.4 || stairs(x, z, 1)) return 0; const d = dist(LILY, x, z); return d < 14 ? 1 : W(x, z) < 5 ? 0.7 : vn(x * 0.13 + 8, z * 0.13) > 0.74 && z > GATES[2] ? 0.4 : 0; }).map(([x, z]) => { const s = 0.85 + r() * 0.7; return [x, h(x, z) - 0.03, z, s, s, s, (r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3]; }); cells(l, g, m, false, 62); }
  // tượng đá canh thần đạo: hai cặp quan văn võ, hai cặp nghê
  { const man = (x, z, yaw, sw) => { const g = site(x, h(x, z), z, yaw); add(g, box(1.7, 0.6, 1.7), pale, 0, 0.2, 0); add(g, cyl(0.42, 0.78, 2.1, 9), stone, 0, 1.5, 0); add(g, box(1.35, 0.5, 0.75), stone, 0, 2.55, 0); add(g, ball(0.36), stone, 0, 3.1, 0.03); add(g, box(sw ? 0.8 : 1.3, 0.2, 0.55), deep, 0, 3.42, 0); add(g, cyl(0.24, 0.3, 0.42, 6), deep, 0, 3.6, 0); for (const s of [-1, 1]) add(g, cyl(0.2, 0.26, 1, 7), stone, s * 0.5, 2.05, 0.32, -0.9, 0, -s * 0.5); if (sw) { add(g, box(0.16, 2, 0.07), deep, 0, 1.35, 0.72); add(g, box(0.5, 0.1, 0.14), deep, 0, 2.2, 0.72); } else add(g, box(0.2, 0.9, 0.06), pale, 0, 2.3, 0.75, 0.15); add(g, ball(0.45, 8, 6), moss, -0.4, 0.62, -0.3); done(g); C.push({ x, z, r: 0.95 }); };
    const lion = (x, z, yaw) => { const g = site(x, h(x, z), z, yaw); add(g, box(1.9, 0.7, 2.6), pale, 0, 0.25, 0); add(g, ball(0.8), stone, 0, 1.25, -0.5).scale.set(0.9, 0.9, 1.1); add(g, ball(0.7), stone, 0, 1.75, 0.2).scale.set(0.95, 1.2, 0.85); add(g, ball(0.62), stone, 0, 2.6, 0.55); add(g, box(0.62, 0.36, 0.5), stone, 0, 2.42, 1.08); for (const s of [-1, 1]) { add(g, cyl(0.19, 0.24, 1.2, 7), stone, s * 0.42, 1.1, 0.75); add(g, new THREE.ConeGeometry(0.16, 0.4, 5), stone, s * 0.36, 3.15, 0.4); add(g, ball(0.09, 6, 5), glow, s * 0.24, 2.72, 1.08); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(g, ball(0.24, 7, 5), deep, Math.cos(a) * 0.62, 2.55 + Math.sin(a) * 0.62, 0.2); } add(g, cyl(0.1, 0.26, 1.2, 6), deep, 0, 2, -1.2, -0.3); done(g); C.push({ x, z, r: 1.35 }); };
    for (const s of [-1, 1]) { lion(s * 8, -79, -s * 1.57); man(s * 8, -87.5, -s * 1.57, 1); man(s * 8, -103, -s * 1.57, 0); lion(s * 8, -110, -s * 1.57); lion(s * 9, -57, 0); lion(s * 10.5, -181, 0); } }
  // Đình Bia Rùa
  { const [x, z] = STELE, y = h(x, z), g = site(x, y, z, 0.5); add(g, cyl(5, 5.4, 0.5, 8), stone, 0, 0.05, 0); const sh = add(g, ball(1.7, 12, 8), moss, 0, 0.9, 0); sh.scale.set(1, 0.62, 1.25); add(g, ball(0.55), stone, 0, 1.15, 2.4); add(g, cyl(0.3, 0.42, 1, 7), stone, 0, 0.95, 1.9, 1); for (const s of [-1, 1]) for (const k of [-1, 1]) add(g, ball(0.5, 7, 5), stone, s * 1.35, 0.5, k * 1.2); add(g, box(1.7, 4, 0.45), pale, 0, 3.5, -0.1); add(g, box(2.1, 0.7, 0.6), deep, 0, 5.6, -0.1); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) add(g, box(0.17, 0.24, 0.04), glow, -0.54 + i * 0.36, 2.3 + j * 0.42, 0.14); put(0.5, x, z, 0, 0, 1.8); put(0.5, x, z, 0, 2.2, 0.7); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, X = Math.sin(a) * 4.1, Z = Math.cos(a) * 4.1; add(g, cyl(0.2, 0.24, 5.6, 7), red, X, 3, Z); put(0.5, x, z, X, Z, 0.32); } add(g, new THREE.ConeGeometry(6.2, 2.5, 6), tile, 0, 7.1, 0, 0, 0.52); add(g, new THREE.ConeGeometry(0.35, 1.3, 6), gold, 0, 8.8, 0); done(g, 120); }
  // Giếng Hồn
  { const [x, z] = WELL, y = h(x, z), g = site(x, y, z); add(g, cyl(3.6, 3.9, 0.4, 8), stone, 0, 0.06, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; add(g, box(1, 1.1, 0.5), i % 2 ? pale : stone, Math.sin(a) * 1.5, 0.75, Math.cos(a) * 1.5, 0, a); } add(g, cyl(1.35, 1.35, 0.06, 14), glow, 0, 0.85, 0); for (const s of [-1, 1]) add(g, cyl(0.14, 0.17, 3.4, 6), wood, s * 1.9, 1.9, 0); add(g, cyl(0.12, 0.12, 4.4, 6), wood, 0, 3.4, 0, 0, 0, 1.57); add(g, cyl(0.32, 0.26, 0.5, 8), wood, 0.3, 2.4, 0); add(g, cyl(0.03, 0.03, 0.9, 4), pale, 0.3, 3, 0); done(g); C.push({ x, z, r: 2.1 });
    const n = 26, p = new Float32Array(n * 3), o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([x, y + 0.9, z], i * 3); o.set([i / n, r()], i * 2); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('aO', new THREE.BufferAttribute(o, 2)); q.boundingSphere = new THREE.Sphere(V(x, y + 6, z), 9);
    G.add(new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec2 aO; uniform float uTime; varying float a; void main(){ float t = fract(aO.x + uTime * 0.09), w = aO.y * 6.283 + t * 5.0; vec4 v = viewMatrix * vec4(position + vec3(cos(w) * (0.4 + t * 1.5), t * 10.0, sin(w) * (0.4 + t * 1.5)), 1.0); a = smoothstep(0.0, 0.1, t) * (1.0 - t); gl_Position = projectionMatrix * v; gl_PointSize = (0.3 + aO.y * 0.4) * 620.0 / -v.z; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.4, 1.0, 0.85) * (smoothstep(0.5, 0.0, d) * 0.7 + smoothstep(0.16, 0.08, d)) * a, 1.0); }' }))); }
  // Cầu Nại Hà
  { const y = h(0, BRIDGE[1]), g = site(0, 0, BRIDGE[1]); for (let i = -7; i <= 7; i++) { const Y = h(0, BRIDGE[1] + i * 1.02); add(g, box(6.2, 0.4, 1.06), i % 2 ? stone : pale, 0, Y - 0.14, i * 1.02); } for (const s of [-1, 1]) { for (let i = -3; i <= 3; i++) { const Y = h(0, BRIDGE[1] + i * 2.3); add(g, box(0.42, 1.5, 0.42), pale, s * 2.95, Y + 0.6, i * 2.3); add(g, ball(0.27, 8, 6), i ? stone : glow, s * 2.95, Y + 1.55, i * 2.3); C.push({ x: s * 3.05, z: BRIDGE[1] + i * 2.3, r: 0.4 }); if (i < 3) { const Y2 = h(0, BRIDGE[1] + (i + 1) * 2.3), a = -Math.atan2(Y2 - Y, 2.3); add(g, box(0.24, 0.55, 2.3), stone, s * 2.95, (Y + Y2) / 2 + 0.6, (i + 0.5) * 2.3, a); for (const k of [0.25, 0.75]) C.push({ x: s * 3.05, z: BRIDGE[1] + (i + k) * 2.3, r: 0.32 }); } } add(g, box(0.3, 2, 9), deep, s * 3, y - 1.5, 0); } done(g, 110); }
  // Vườn Quan Tài
  { const [x, z] = COFF, L = [[-7, -5, 0.2, 0], [-1, -6, -0.15, 1], [6, -4, 0.3, 0], [-9, 1, 0.1, 2], [-2, 2.5, -0.3, 0], [8, 3, 0.15, 1], [1, 7, 1.2, 2]]; for (const [a, b, yaw, k] of L) { const X = x + a, Z = z + b; if (D(X, Z) > -1.5 || W(X, Z) < 2.4) continue; const g = site(X, h(X, Z), Z, yaw); add(g, box(1.9, 0.35, 3.6), stone, 0, 0.1, 0); add(g, box(1.25, 0.85, 2.9), wood, 0, 0.7, 0); for (const s of [-1, 1]) add(g, box(1.32, 0.12, 0.14), gold, 0, 0.7, s * 1); if (k) { add(g, box(1, 0.05, 2.6), glow, 0, 1.13, 0); add(g, box(1.45, 0.24, 3.1), wood, k === 1 ? 0.75 : 1.25, k === 1 ? 1.28 : 0.75, 0.2, 0, 0.18, k === 1 ? 0.12 : 1.1); } else { add(g, box(1.45, 0.26, 3.1), wood, 0, 1.24, 0); add(g, box(0.5, 0.04, 1), tm(0xe8c84a), 0, 1.4, 0.2, 0, 0.1); } done(g); for (const s of [-0.9, 0.2, 1.2]) put(yaw, X, Z, 0, s, 1); } }
  // Rừng Nến: bậc đá đầy nến
  { const [x, z] = CANDLE, bs = [], cw = [], fl = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 2.6 + Math.sqrt(i) * 2.1, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (D(X, Z) > -1 || Math.abs(Z - z) < 1.7 && X < x) continue; const y = h(X, Z), k = 0.7 + r() * 0.6, H = 0.4 + r() * 1.3; bs.push([X, y + H / 2 - 0.15, Z, k, H + 0.3, k, 0, r() * 6, 0, [0x6a7088, 0x7a7c94, 0x565c78][i % 3]]); C.push({ x: X, z: Z, r: k }); for (let j = 0; j < 9; j++) { const b = r() * 6.28, q = Math.sqrt(r()) * k * 0.8, cH = 0.18 + r() * 0.42; cw.push([X + Math.cos(b) * q, y + H + cH / 2, Z + Math.sin(b) * q, 0.075, cH, 0.075]); fl.push([X + Math.cos(b) * q, y + H + cH + 0.12, Z + Math.sin(b) * q, 0.055, 0.14, 0.055]); } for (let j = 0; j < 5; j++) { const b = r() * 6.28, q = k + 0.2 + r() * 0.9, cH = 0.15 + r() * 0.3, A = X + Math.cos(b) * q, Q = Z + Math.sin(b) * q, Y = h(A, Q); cw.push([A, Y + cH / 2, Q, 0.075, cH, 0.075]); fl.push([A, Y + cH + 0.12, Q, 0.055, 0.14, 0.055]); } } inst(cyl(0.92, 1, 1, 8), any, bs); inst(cyl(1, 1.1, 1, 6), tm(0xf0e2cc), cw, false); inst(new THREE.OctahedronGeometry(1, 0), warm, fl, false); }
  // Minh Điện: mặt lăng hai tầng mái dựa vào gò lớn, tám cột xích, bốn vạc lửa hồn
  { const [x, z] = PALACE, y = h(x, z), g = site(x, y, z - 26); add(g, box(27, 1, 9), stone, 0, 0.3, 1); for (let i = 0; i < 3; i++) add(g, box(10, 0.34, 0.9), pale, 0, 0.66 - i * 0.3, 5.9 + i * 0.8); add(g, box(22, 7, 5), wall, 0, 4.2, -0.5); add(g, box(5, 5.2, 0.4), dark, 0, 3.4, 2); add(g, box(3.6, 4.4, 0.42), glow, 0, 3, 2.05); for (let i = -2; i <= 2; i++) add(g, box(0.12, 4.6, 0.2), dark, i * 0.8, 3.1, 2.25); for (const s of [-1, 1]) { for (const k of [3.6, 7.2, 10.8]) { add(g, cyl(0.42, 0.5, 7, 10), red, s * k, 4.2, 4.2); add(g, cyl(0.62, 0.7, 0.5, 10), pale, s * k, 1, 4.2); } for (const k of [5.4, 9]) add(g, box(1.7, 2.6, 0.2), new THREE.MeshBasicMaterial({ color: 0x9a6aff }), s * k, 4, 2.05); } add(g, box(24, 0.7, 0.8), gold, 0, 7.5, 4.2); roof(g, tile, dark, gold, 29, 12, 3.4, 7.6, 0.4); add(g, box(15, 3.4, 4), wall, 0, 11.6, 0); add(g, box(16, 0.4, 4.6), red, 0, 13.1, 0); roof(g, tile, dark, gold, 19, 8.5, 3.2, 13.2); add(g, box(5, 1.5, 0.3), dark, 0, 6.6, 4.8); add(g, box(4.3, 0.2, 0.34), glow, 0, 6.6, 4.84); const mo = add(g, ball(1, 20, 10), moss, 0, -2, -15); mo.scale.set(27, 21, 15); done(g, 190); for (let i = -12; i <= 12; i++) C.push({ x: i * 1.15, z: z - 21.5, r: 1.1 }); for (const k of [-10, -5, 0, 5, 10]) world.camBlocks.push({ x: x + k, z: z - 25.5, r: 4.2, h: y + 14 });
    const q = site(x, y, z), ch = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, X = Math.sin(a) * 18.4, Z = Math.cos(a) * 18.4, H = 5.4 + (i * 5 % 3) * 1.3; add(q, cyl(0.62, 0.75, H, 8), stone, X, H / 2 - 0.1, Z); add(q, box(1.8, 0.5, 1.8), pale, X, 0.15, Z, 0, a); add(q, cyl(0.95, 0.6, 0.5, 8), pale, X, H, Z); add(q, cyl(0.68, 0.72, 0.16, 8), glow, X, H * 0.62, Z); C.push({ x: x + X, z: z + Z, r: 0.95 }); if (i === 7 || i === 3) continue; const b = a + TAU / 8, X2 = Math.sin(b) * 18.4, Z2 = Math.cos(b) * 18.4, H2 = 5.4 + ((i + 1) * 5 % 3) * 1.3; for (let k = 1; k < 16; k++) { const t = k / 16; ch.push([x + mix(X, X2, t), y + mix(H, H2, t) - Math.sin(t * Math.PI) * 1.9, z + mix(Z, Z2, t), 1, 1, 1, k % 2 ? 1.57 : 0, b - TAU / 16, 0]); } } done(q, 130); inst(new THREE.TorusGeometry(0.3, 0.09, 5, 8), dark, ch);
    for (const s of [-1, 1]) for (const b of [-11, 11]) { const X = s * 15, Z = z + b, k = site(X, h(X, Z), Z); add(k, cyl(1, 0.6, 0.9, 9), dark, 0, 0.95, 0); for (let i = 0; i < 3; i++) add(k, cyl(0.12, 0.09, 0.8, 6), dark, Math.cos(i * 2.1) * 0.6, 0.35, Math.sin(i * 2.1) * 0.6); done(k); fire(X, h(X, Z) + 1.3, Z, 1.5, SOUL); C.push({ x: X, z: Z, r: 1 }); } }
  // đá xanh rải rác
  { const l = []; for (const [x, z] of spread(80, (x, z) => D(x, z) < 1.5 && outD(x, z) < 1 && free(x, z, 3.4) ? 1 : 0)) { const s = 0.4 + r() * 1; l.push([x, h(x, z) + s * 0.12, z, s, s * 0.7, s * 0.9, r(), r() * 6, r(), [0x5a6280, 0x4a5a6c, 0x6a6a86][r() * 3 | 0]]); if (s > 0.7 && D(x, z) < 0) C.push({ x, z, r: s * 0.85 }); } cells(l, new THREE.DodecahedronGeometry(1, 0), any); }
}
// ---------- ảnh bản đồ nhỏ ----------
function minimap(trunks) {
  const c = document.createElement('canvas'); c.width = NX; c.height = NZ; const x = c.getContext('2d'), I = x.createImageData(NX, NZ);
  for (let i = 0; i < NX * NZ; i++) { const X = X0 + (i % NX) * CS, Z = Z0 + (i / NX | 0) * CS; let k = B.D[i] > 0 ? [38, 44, 70] : B.W[i] < 0 && Math.abs(X) > 3.5 ? [70, 210, 190] : Math.abs(X) < 3.4 && Z < -8 && Z > -190 ? [178, 182, 208] : Math.hypot(X - LILY[0], Z - LILY[1]) < 13 ? [176, 74, 92] : [94, 128, 132].map((v, q) => v + (Z < GATES[0]) * [8, 0, 14][q] + (Z < GATES[1]) * [8, 0, 14][q] + (Z < GATES[2]) * [14, 0, 14][q]); I.data.set([...k, 255], i * 4); }
  x.putImageData(I, 0, 0); x.fillStyle = 'rgba(24,34,56,.7)'; for (const [a, b] of trunks) { x.beginPath(); x.arc((a - X0) / CS, (b - Z0) / CS, 0.8, 0, 7); x.fill(); }
  return { c, x: X0 - CS / 2, z: Z0 - CS / 2, s: CS };
}
