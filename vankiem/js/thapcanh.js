// Vân Kiếm Lục — Trấn Yêu Tháp: cảnh trong tháp theo khu
// Mỗi tầng là một điện tròn mười hai mặt quanh sàn đấu bán kính 18: hào, tường, cổng ba cửa ở hướng +z, biển mây và núi ngoài xa.
// Mọi hình khối được gộp theo chất liệu, màu nằm trong đỉnh, nên cả cảnh chỉ tốn chừng mười mấy lệnh vẽ. Chất liệu lấy từ kho dùng lại nên đổi tầng không phải dịch lại shader.
import * as THREE from 'three';
import { ZONES } from './data.js';
import { gradMap } from './models.js';
import { patch, U, NOISE } from './look.js';
import { pooled } from './fxlib.js';
import { rng, softRamp, leafMat, treeGeo } from './foliage.js';

const TAU = Math.PI * 2, R = 18, W = 27, N = 12, HALF = W * Math.tan(Math.PI / N), RC = W / Math.cos(Math.PI / N), HY = -0.6; // sàn, tường, số mặt, nửa cạnh tường, bán kính tới góc tường, độ cao mặt hào
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), mixC = (a, b, k) => C(a).lerp(C(b), k), hot = (c, k) => C(c).multiplyScalar(k);

// ---------- bảng màu từng khu ----------
// fl: nền kẽ gạch, ba màu gạch · ln: nét khảm · gl: màu phát sáng · st: đá tường · wd: cột · tr: viền kim loại · rf: mái · sea: mây tối, mây sáng · hill: núi xa
const KHU = [
  { sky: 0x5fa8d8, sky2: 0x3f86cc, fog: 0xd4ecdc, gnd: 0x7a9a6a, sun: 0xfff0cc, sunK: 2.9, hemi: 1.15, cloud: 1, ray: 0.3, fl: [0x3e4c44, 0x8c9c90, 0x7e9086, 0x9aa89a], ln: 0x4f8a5c, gl: 0x7dffb0, st: 0x8c9a84, st2: 0x5c6a58, wd: 0x8a5a38, tr: 0xd8b45a, rf: 0x3f7a62, sea: [0xb4d6d2, 0xffffff], hill: [0x6fa58c, 0x8fc0a8],
    moat: { a: 0x2f7f78, b: 0x4aa694, c: 0xc8fff0, s: 0.5, w: 0.05, k: 0.55, v: 0.12, hot: 1 }, em: [[0xeaffb0, 3, 1.6, 110], [0x9ad06a, 2, 0.7, 60]] },
  { sky: 0x7a86c8, sky2: 0x5a4a92, fog: 0xffc89a, gnd: 0x8a5a44, sun: 0xffd2a0, sunK: 2.8, hemi: 1.1, cloud: 0.9, ray: 0.3, fl: [0x46302e, 0x9c8078, 0x8c7069, 0xa88c82], ln: 0xa83226, gl: 0xffb04a, st: 0xd8b898, st2: 0x7a4a3a, wd: 0xa82a20, tr: 0xf0bf4a, rf: 0x3a3440, sea: [0xe8a088, 0xffe6c8], hill: [0xb0584a, 0xd88a66],
    moat: { a: 0x5a3a48, b: 0x8a5450, c: 0xffd9a0, s: 0.45, w: 0.05, k: 0.6, v: 0.1, hot: 1 }, em: [[0xe2542e, 2, 0.95, 130], [0xffd9a0, 3, 1.5, 70]] },
  { sky: 0x6fa6dc, sky2: 0x3c62ac, fog: 0xdceaf8, gnd: 0x9ab4cc, sun: 0xf4f8ff, sunK: 2.6, hemi: 1.25, cloud: 0.8, ray: 0, fl: [0x40607e, 0x8caac6, 0x7c9aba, 0x9cb8d0], ln: 0x4f8fc4, gl: 0x8fe8ff, st: 0x9cc4e0, st2: 0x5a86ac, wd: 0x86bfe6, tr: 0xeaf8ff, rf: 0xf2f8ff, sea: [0xb4cce6, 0xffffff], hill: [0x7f9fc4, 0xc8dcf2],
    moat: { a: 0x6fb0d4, b: 0x92cbe6, c: 0xf4ffff, s: 0.32, w: 0.022, k: 0.9, v: 0, hot: 1 }, em: [[0xffffff, 1, 0.8, 260], [0xbfe8ff, 3, 1.4, 70]] },
  { sky: 0x4a2a4a, sky2: 0x2a1428, fog: 0xb0563c, gnd: 0x6a3a2c, sun: 0xffc8a0, sunK: 2.5, hemi: 1.15, cloud: 0.45, ray: 0, fl: [0x241a20, 0x6e6268, 0x60545c, 0x7a6c70], ln: 0xb06a34, gl: 0xff8a2a, st: 0x5c4a4c, st2: 0x382c32, wd: 0x4a3c42, tr: 0xc8843a, rf: 0x2c2228, sea: [0x5a2c30, 0xc86a44], hill: [0x3a2630, 0x5c3436],
    moat: { a: 0x7a1c0c, b: 0xe0501a, c: 0xffd66a, s: 0.38, w: 0.1, k: 0.95, v: 0.07, hot: 1.35 }, em: [[0xff9a3a, 0, 1.1, 170], [0xa89490, 1, 0.8, 70]] },
  { sky: 0x18244e, sky2: 0x120e34, fog: 0x4c7a98, gnd: 0x3a5a64, sun: 0xc4d6ff, sunK: 2.3, hemi: 1.3, cloud: 0.4, ray: 0, fl: [0x20283c, 0x6c7690, 0x5e6884, 0x7e8aa2], ln: 0x3f9c94, gl: 0x6affd8, st: 0x5c6684, st2: 0x363e5c, wd: 0x4e5876, tr: 0xb8a878, rf: 0x2a3050, sea: [0x24405c, 0x6fa4b4], hill: [0x22304e, 0x35507a],
    moat: { a: 0x12343e, b: 0x1f5a5e, c: 0x6affd8, s: 0.34, w: 0.045, k: 0.6, v: 0.09, hot: 1 }, em: [[0x7affd8, 3, 2, 130], [0xe8ecff, 1, 0.8, 60]] },
  { sky: 0x2f74dc, sky2: 0x2a3c9c, fog: 0xc8e0fa, gnd: 0xa8b0b8, sun: 0xfff0d0, sunK: 3, hemi: 1.15, cloud: 1, ray: 0.3, fl: [0x5c6a86, 0xb0b6c4, 0xa0a8ba, 0xbec2cc], ln: 0xc89a3a, gl: 0xffe08a, st: 0xeae4d6, st2: 0xa8a8b0, wd: 0xf4efe2, tr: 0xf0c04a, rf: 0x3f78c0, sea: [0xa8c6ee, 0xffffff], hill: [0x8ab0e0, 0xb8d2f0], em: [[0xfff0c0, 3, 1.5, 90], [0xf6b0cc, 2, 0.7, 70]] },
  { sky: 0x1a6aa8, sky2: 0x103a86, fog: 0x3fb0c4, gnd: 0x3a7a88, sun: 0xd8fff4, sunK: 2.6, hemi: 1.35, cloud: 0.35, ray: 0, fl: [0x1c4456, 0x7aa2ac, 0x6c95a2, 0x8cb2b4], ln: 0x2f7f94, gl: 0x7affea, st: 0x8cc0c4, st2: 0x3f7486, wd: 0xe08a80, tr: 0xf0dca0, rf: 0x2a6f9a, sea: [0x1f7088, 0x5cc0c0], hill: [0x1f5f80, 0x2f86a0],
    moat: { a: 0x1c7a94, b: 0x34a8b4, c: 0xd8fff8, s: 0.42, w: 0.06, k: 0.65, v: 0.14, hot: 1 }, em: [[0xd8fff8, 0, 1.3, 130], [0x9affea, 3, 1.6, 80]] },
];
// khu chưa có cảnh riêng: lấy màu của vùng đất đó phủ lên một điện đá chung
function khuOf(zi) {
  if (KHU[zi]) return KHU[zi]; const p = ZONES[zi]?.pal; if (!p) return KHU[0]; const st = mixC(p.rock, 0xffffff, 0.12), f = k => mixC(mixC(p.rock, p.ground, 0.35), 0x707880, 0.25).multiplyScalar(k), gl = mixC(p.leaf, 0xffffff, 0.3);
  return { sky: p.sky, sky2: mixC(p.sky, 0x1a2050, 0.45), fog: p.fog, gnd: p.ground, sun: 0xfff0d8, sunK: 2.7, hemi: 1.15, cloud: 0.8, ray: 0, fl: [f(0.35), f(0.9), f(0.8), f(1)], ln: mixC(p.leaf, 0x000000, 0.35), gl, st, st2: mixC(p.rock, 0x000000, 0.4), wd: mixC(p.trunk, st, 0.25), tr: 0xd8b45a, rf: mixC(p.trunk, p.sky, 0.3), sea: [mixC(p.fog, p.ground, 0.45), mixC(p.fog, 0xffffff, 0.35)], hill: [mixC(p.rock, p.fog, 0.2), mixC(p.rock, p.fog, 0.45)],
    moat: { a: mixC(p.ground, 0x000000, 0.35), b: C(p.ground), c: mixC(p.fog, 0xffffff, 0.4), s: 0.4, w: 0.05, k: 0.5, v: 0.08, hot: 1 }, em: [[gl, 3, 1.5, 100], [p.fog, 1, 0.7, 60]] };
}
// Vô Tận: hư không tím sẫm, màu nhấn đổi theo khu của yêu thú tầng đó
const VOTAN = { sky: 0x0c0a24, sky2: 0x0c0a24, fog: 0x33246a, gnd: 0x3a3470, sun: 0xd8ccff, sunK: 2.4, hemi: 1.35, cloud: 0.25, ray: 0, fl: [0x18142e, 0x565278, 0x4a466c, 0x625e86], ln: 0x8a7ad8, st: 0x7a74a8, st2: 0x3c3668, wd: 0x8a84b8, tr: 0xd8c8ff, rf: 0x2c2658, sea: [0x1c1444, 0x5a48a0], hill: [0x241c50, 0x3c3078], em: [[0xc8b8ff, 3, 2, 130], [0x8a7aff, 0, 0.8, 70]] };

// ---------- bao gom hình: mỗi ngăn một chất liệu, ra một lưới ----------
const geos = new Map(), geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); }; // mẫu hình chỉ nằm trong RAM, không lên GPU
const box = () => geo('b', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), ball = (a = 10, b = 7) => geo('s' + a + b, () => new THREE.SphereGeometry(1, a, b)), octa = () => geo('o', () => new THREE.OctahedronGeometry(1, 0)), rock = () => geo('r', () => new THREE.IcosahedronGeometry(1, 0));
const cyl = (t = 1, n = 8, open = false) => geo(`c${t}_${n}${open}`, () => new THREE.CylinderGeometry(t, 1, 1, n, 1, open).translate(0, 0.5, 0)), tor = (t, a = 5, b = 24, arc = TAU) => geo(`t${t}_${a}_${b}_${arc}`, () => new THREE.TorusGeometry(1, t, a, b, arc));
const A = V(), B0 = V(), D = V(), E1 = V(), E2 = V(), FN = V(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P0 = V(), S0 = V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), NM = new THREE.Matrix3(), c0 = C(0), c1 = C(0), cc = C(0);
class Bag {
  constructor(r) { this.L = {}; this.f = new THREE.Matrix4(); this.r = r; }
  // đặt gốc toạ độ: góc a quanh tâm (0 là hướng +z), cách tâm d, cao y; trục z của khung hướng ra ngoài
  at(a, d = 0, y = 0, yaw = 0) { this.f.makeRotationY(a).multiply(M2.makeTranslation(0, y, d)); if (yaw) this.f.multiply(M2.makeRotationY(yaw)); return this; }
  k(k) { return this.L[k] ||= { p: [], n: [], c: [] }; }
  /** thêm hình g vào ngăn k. col: một màu hoặc [màu đáy, màu đỉnh]; s: cỡ, một số hoặc [x, y, z]; jit: lệch sáng ngẫu nhiên */
  put(k, g, col, x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0, jit = 0) {
    Array.isArray(s) ? S0.set(...s) : S0.setScalar(s); M.compose(P0.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S0).premultiply(this.f); NM.getNormalMatrix(M);
    const L = this.k(k), p = g.attributes.position, n = g.attributes.normal, I = g.index?.array, m = I ? I.length : p.count, two = Array.isArray(col), j = 1 + (this.r() - 0.5) * jit; c0.set(two ? col[0] : col); if (two) c1.set(col[1]);
    if (two && !g.boundingBox) g.computeBoundingBox(); const y0 = g.boundingBox?.min.y, yh = g.boundingBox?.max.y - y0;
    for (let i = 0; i < m; i += 3) {
      const a = I ? I[i] : i, b = I ? I[i + 1] : i + 1, d = I ? I[i + 2] : i + 2; A.fromBufferAttribute(p, a).applyMatrix4(M); B0.fromBufferAttribute(p, b).applyMatrix4(M); D.fromBufferAttribute(p, d).applyMatrix4(M);
      FN.crossVectors(E1.subVectors(B0, A), E2.subVectors(D, A)); const l = FN.length(); if (l < 1e-9) continue; FN.divideScalar(l);
      const X = (A.x + B0.x + D.x) / 3, Z = (A.z + B0.z + D.z) / 3, q = Math.hypot(X, Z); if (q > 24.5 && (FN.x * X + FN.z * Z) / q > 0.3 || FN.y < -0.95 && A.y < 1) continue; // mặt quay lưng vào sàn đấu không bao giờ thấy từ trong tháp; bỏ đi để camera lùi ra sau tường vẫn nhìn được
      for (const [w, o] of [[a, A], [b, B0], [d, D]]) { L.p.push(o.x, o.y, o.z); E1.fromBufferAttribute(n, w).applyMatrix3(NM).normalize(); L.n.push(E1.x, E1.y, E1.z); cc.copy(c0); if (two) cc.lerp(c1, (p.getY(w) - y0) / yh); L.c.push(cc.r * j, cc.g * j, cc.b * j); }
    }
    return this;
  }
  // tam giác phẳng nằm ngang, luôn ngửa lên trời; pts: [x, z]
  tri(k, a, b, c, y, col) { const L = this.k(k); if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; for (const q of [a, b, c]) { L.p.push(q[0], y, q[1]); L.n.push(0, 1, 0); L.c.push(col.r, col.g, col.b); } }
  flat(k, pts, y, col) { const v = pts.map(p => new THREE.Vector2(...p)); col = C(col); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v, [])) this.tri(k, pts[a], pts[b], pts[c], y, col); }
  // nét khảm có bề rộng w
  line(k, pts, w, y, col, close = false) {
    const n = pts.length, m = close ? n : n - 1, e = []; col = C(col);
    for (let i = 0; i < n; i++) { const a = pts[close ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[close ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = -(b[1] - a[1]) / l * w / 2, Z = (b[0] - a[0]) / l * w / 2; e.push([[pts[i][0] + X, pts[i][1] + Z], [pts[i][0] - X, pts[i][1] - Z]]); }
    for (let i = 0; i < m; i++) { const a = e[i], b = e[(i + 1) % n]; this.tri(k, a[0], a[1], b[0], y, col); this.tri(k, a[1], b[1], b[0], y, col); }
  }
  // cung gạch từ góc a0 tới a1
  arc(k, r0, r1, a0, a1, y, col) { const n = Math.max(1, Math.ceil((a1 - a0) * r1 / 0.8)), c = C(col); for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, p = (r, a) => [Math.sin(a) * r, Math.cos(a) * r]; this.tri(k, p(r0, u), p(r1, u), p(r1, v), y, c); this.tri(k, p(r0, u), p(r1, v), p(r0, v), y, c); } }
  mesh(k, mat) {
    const L = this.L[k]; if (!L?.p.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}
const SWAY = { amp: 0.012, world: true };
const toon = (k, fx, o = {}) => pooled('thap-' + k, () => patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradMap(), ...o }), fx));
const MAT = {
  floor: () => toon('san', { ground: true }), solid: () => toon('khoi', { occl: true }), rock: () => toon('nut', { occl: true, crack: 0xff6a1a }), snow: () => toon('tuyet', { occl: true, moss: 0xf4faff }), cloth: () => toon('vai', { occl: true, wind: SWAY }, { side: THREE.DoubleSide }),
  glow: () => pooled('thap-sang', () => patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { occl: true, wind: SWAY })), far: () => pooled('thap-xa', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })),
};
// lá cây: chất liệu riêng trong kho, dùng chung ảnh lá với các vùng đất
const leaves = lo => pooled('thap-la' + lo, () => { const t = leafMat().map; t.userData.keep = true; const m = patch(new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }), { leaf: true, occl: true, wind: { amp: 0.017, world: true } });
  if (lo) { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('gl_FragColor.a = 0.22;', ''); }; m.customProgramCacheKey = () => k + 'lo'; } // độ trong 0,22 là dấu cho hậu kỳ; bậc không có hậu kỳ mà giữ thì lá bị nhạt vì lộ nền trang
  return m; });

// ---------- mặt hào và biển mây ----------
const VSW = 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const moatMat = K => pooled('thap-hao', () => new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uA: { value: C(0) }, uB: { value: C(0) }, uC: { value: C(0) }, uP: { value: new THREE.Vector4() }, uHot: { value: 1 } }, vertexShader: VSW,
  fragmentShader: `uniform float uTime, uHot; uniform vec3 uA, uB, uC; uniform vec4 uP; varying vec3 wp; ${NOISE}
    void main(){ float r = length(wp.xz), a = atan(wp.x, wp.z), t = uTime * uP.w; vec2 q = wp.xz * uP.x;
      float n = vkNoise(q + vec2(t, -t * 0.7)) * 0.62 + vkNoise(q * 2.3 - vec2(t * 1.3, t * 0.4)) * 0.38, m = vkNoise(q * 0.45 + 9.0 - t * 0.4);
      vec3 c = mix(uA, uB, smoothstep(0.4, 0.62, m * 0.6 + n * 0.4)); c = mix(c, uC, (1.0 - smoothstep(uP.y * 0.4, uP.y, abs(n - 0.5))) * uP.z);
      float d = min(r - 18.5, 26.4 - r) + (n - 0.5) * 0.9; c = mix(c, uC, (1.0 - smoothstep(0.28, 0.36, d)) * 0.7 * uP.z); c *= mix(0.62, 1.0, smoothstep(18.4, 20.4, r));
      gl_FragColor = vec4(c * uHot, 1.0);
      #include <colorspace_fragment>
    }` }), m => { const u = m.uniforms, q = K.moat; u.uA.value.set(q.a); u.uB.value.set(q.b); u.uC.value.set(q.c); u.uP.value.set(q.s, q.w, q.k, q.v); u.uHot.value = q.hot; });
const seaMat = (a, b, f) => pooled('thap-may', () => new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uA: { value: C(0) }, uB: { value: C(0) }, uF: { value: C(0) } }, vertexShader: VSW,
  fragmentShader: `uniform float uTime; uniform vec3 uA, uB, uF; varying vec3 wp; ${NOISE}
    void main(){ vec2 q = wp.xz * 0.045 + vec2(uTime * 0.02, uTime * 0.008); float n = vkNoise(q) * 0.55 + vkNoise(q * 2.2 + 4.0 - uTime * 0.01) * 0.3 + vkNoise(q * 4.7) * 0.15;
      float s = smoothstep(0.34, 0.39, n) * 0.4 + smoothstep(0.49, 0.54, n) * 0.35 + smoothstep(0.63, 0.67, n) * 0.25; gl_FragColor = vec4(mix(mix(uA, uB, s), uF, smoothstep(55.0, 190.0, length(wp.xz))), 1.0);
      #include <colorspace_fragment>
    }` }), m => { const u = m.uniforms; u.uA.value.set(a); u.uB.value.set(b); u.uF.value.set(f); });

// ---------- món dùng chung ----------
const fire = (B, x, y, z, s, a = 0xff6a1a, b = 0xffd66a) => { for (const q of [-1, 1]) B.put('glow', cyl(0, 5), [hot(a, 1.4), hot(a, 0.8)], x + q * 0.26 * s, y, z, [0.24 * s, 0.85 * s, 0.24 * s], 0, 0, -q * 0.2); B.put('glow', cyl(0, 7), [hot(a, 1.5), hot(a, 0.9)], x, y, z, [0.42 * s, 1.35 * s, 0.42 * s]); B.put('glow', cyl(0, 6), hot(b, 1.5), x, y - 0.02, z - 0.16 * s, [0.24 * s, 0.85 * s, 0.24 * s]); };
const lantern = (B, x, y, z, s, col, cap, up = 1.2) => { B.put('cloth', cyl(1, 4), cap, x, y + s * 0.95, z, [0.03, up, 0.03]); B.put('cloth', cyl(0.5, 8), cap, x, y + s * 0.78, z, [0.5 * s, 0.24 * s, 0.5 * s]); B.put('glow', ball(8, 6), [hot(col, 0.75), hot(col, 1.35)], x, y, z, [0.68 * s, 0.86 * s, 0.68 * s]); B.put('cloth', cyl(1, 8), cap, x, y - s * 0.95, z, [0.36 * s, 0.18 * s, 0.36 * s]); B.put('cloth', box(), cap, x, y - s * 1.75, z, [0.08 * s, 0.8 * s, 0.08 * s]); };
const chain = (B, a, b, sag, col, s = 0.34) => { const n = Math.max(4, Math.round(a.distanceTo(b) / (s * 1.55))), p = i => { const t = i / n; return V().lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag); }; B.at(0); for (let i = 0; i < n; i++) { const u = p(i), v = p(i + 1), d = v.clone().sub(u), y = Math.atan2(d.x, d.z), x = -Math.atan2(d.y, Math.hypot(d.x, d.z)); B.put('solid', tor(0.26, 3, 6), col, (u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2, [s * (i % 2 ? 0.55 : 1), s * 0.62, s], x, y + (i % 2 ? 0 : Math.PI / 2), 0); } };
// mái cong: rộng w, sâu d, cao h, đầu mái hếch
const roofG = (w, d, h) => geo(`m${w}_${d}_${h}`, () => { const s = new THREE.Shape(), q = d / 2; s.moveTo(-q, 0); s.quadraticCurveTo(-q * 0.5, h * 0.18, 0, h); s.quadraticCurveTo(q * 0.5, h * 0.18, q, 0); s.lineTo(q, -0.25); s.lineTo(-q, -0.25); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 4, steps: 6 }); g.translate(0, 0, -w / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)) / (w / 2); p.setY(i, p.getY(i) + k * k * k * w * 0.05); } g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g; });
// tường khoét lỗ: ho = [x, đáy, rộng, cao] vòm tròn trên đỉnh, hoặc [x, tâm y, bán kính] lỗ tròn. Mặt tường nằm ở z = 0, dày d ra phía ngoài
const wallG = (key, w, h, ho, d = 0.9) => geo('w' + key, () => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p))); for (const q of ho) { const p = new THREE.Path(); if (q.length === 3) p.absarc(q[0], q[1], q[2], 0, TAU, true); else { const [x, y, a, b] = q, r = a / 2; p.moveTo(x - r, y); p.lineTo(x - r, y + b - r); p.absarc(x, y + b - r, r, Math.PI, 0, true); p.lineTo(x + r, y); p.lineTo(x - r, y); } s.holes.push(p); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); });
const archG = (w, h) => geo(`a${w}_${h}`, () => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return new THREE.ShapeGeometry(s, 10).rotateY(Math.PI); }); // tấm sáng sau vòm, quay vào sàn đấu

// ---------- sàn đấu ----------
const pol = (r, a) => [Math.sin(a) * r, Math.cos(a) * r], ringPts = (r, n) => Array.from({ length: n }, (_, i) => pol(r, i / n * TAU)), star = (n, k, r) => { const g = []; for (let s = 0, c = 0; c < n; s++) { const p = []; let i = s; do { p.push(pol(r, i / n * TAU)); i = (i + k) % n; c++; } while (i !== s); g.push(p); } return g; };
const turn = (pts, a, r = 0, s = 1) => pts.map(([x, z]) => { x *= s; z = z * s + r; return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]; });
const LEAF = [[0, 0], [0.32, 0.5], [0.36, 1.1], [0.2, 1.9], [0, 2.8], [-0.2, 1.9], [-0.36, 1.1], [-0.32, 0.5]], FLAME = [[0, -0.9], [0.62, -0.5], [0.8, 0.15], [0.5, 0.85], [0.52, 0.35], [0.22, 0.8], [0.1, 1.9], [-0.22, 1.1], [-0.62, 0.9], [-0.42, 0.45], [-0.82, 0.1], [-0.6, -0.55]];
const MAPLE = (() => { const h = [[0, 3], [0.34, 2.1], [0.75, 2.3], [0.62, 1.35], [1.5, 1.75], [1.62, 1.35], [2.5, 1.2], [1.75, 0.6], [1.95, 0.25], [1.05, -0.2], [1.25, -0.75], [0.15, -0.6], [0.1, -1.9]]; return [...h, ...h.slice(1).reverse().map(([x, z]) => [-x, z])]; })();
const QUE = [7, 3, 5, 1, 6, 2, 4, 0]; // bát quái, mỗi bit một hào
const que = (B, k, r, a, v, s, y, col) => { for (let j = 0; j < 3; j++) { const z = (j - 1) * 0.5 * s; for (const [x, w] of v >> j & 1 ? [[0, 1.7]] : [[-0.5, 0.7], [0.5, 0.7]]) B.flat(k, turn([[x - w / 2, z / s - 0.14], [x + w / 2, z / s - 0.14], [x + w / 2, z / s + 0.14], [x - w / 2, z / s + 0.14]], a, r, s), y, col); } };
const EMBLEM = [
  (B, K) => { for (let i = 0; i < 8; i++) { B.flat('floor', turn(LEAF, i / 8 * TAU, 1.5, 1.45), 0.012, i % 2 ? K.ln : 0x6a9a70); B.line('floor', turn([[0, 0.3], [0, 2.4]], i / 8 * TAU, 1.5, 1.45), 0.07, 0.018, 0xd8e6b4); } B.line('floor', ringPts(1.15, 32), 0.16, 0.012, K.ln, true); for (let i = 0; i < 12; i++) B.flat('floor', turn(LEAF, i / 12 * TAU + 0.13, 13.35, 0.62), 0.012, K.ln); },
  (B, K) => { B.flat('floor', turn(MAPLE, 0, 0, 1.6), 0.012, 0x7c443c); /* đỏ trầm để không lẫn với vùng báo đòn */ B.line('floor', [[0, -2.4], [0, 3.9]], 0.1, 0.018, 0xe8a468); for (const s of [-1, 1]) { B.line('floor', [[0, -0.6], [s * 3.3, 1.7]], 0.09, 0.018, 0xe8a468); B.line('floor', [[0, 0.7], [s * 1.9, 2.4]], 0.08, 0.018, 0xe8a468); } for (let i = 0; i < 10; i++) B.flat('floor', turn(MAPLE, i / 10 * TAU, 14.1, 0.38), 0.012, i % 2 ? 0x9c5c40 : 0x7c443c); },
  (B, K) => { const c = hot(K.gl, 0.92); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.line('glow', turn([[0, 0.7], [0, 6.2]], a), 0.17, 0.014, c); for (const [z, l] of [[2.2, 0.9], [3.6, 1.35], [4.9, 0.8]]) for (const s of [-1, 1]) B.line('glow', turn([[0, z], [s * l, z + l * 0.75]], a), 0.12, 0.014, c); B.flat('floor', turn([[0, 6.4], [0.32, 6.85], [0, 7.3], [-0.32, 6.85]], a), 0.012, 0xf4fcff); } B.line('glow', ringPts(0.72, 6), 0.14, 0.014, c, true); B.line('floor', ringPts(1.7, 6), 0.12, 0.012, K.ln, true); for (let i = 0; i < 18; i++) B.flat('floor', turn([[0, -0.75], [0.3, 0], [0, 0.75], [-0.3, 0]], i / 18 * TAU, 14.2), 0.012, K.ln); },
  (B, K, r) => { for (let i = 0; i < 6; i++) B.flat('floor', turn(FLAME, i / 6 * TAU, 4.1, 1.45), 0.012, i % 2 ? 0x7c4a3c : 0x94603c); B.line('floor', ringPts(1.5, 32), 0.22, 0.012, K.tr, true); B.flat('floor', turn(FLAME, 0, -0.1, 0.72), 0.012, K.tr); // vết nứt chỉ ở vòng ngoài và mảnh, để không lẫn với vùng báo đòn
    for (let i = 0; i < 9; i++) { let a = i / 9 * TAU + r() * 0.3, d = 17.6; const p = [pol(d, a)]; while (d > 10.5) { d -= 0.7 + r() * 0.9; a += (r() - 0.5) * 0.13; p.push(pol(d, a)); } p.forEach((q, j) => { if (j) B.line('glow', [p[j - 1], q], 0.13 * (1 - j / p.length) + 0.03, 0.014, hot(0xff7a24, 0.95)); }); } },
  (B, K) => { const c = hot(K.gl, 0.7); for (let i = 0; i < 8; i++) que(B, 'glow', 5.6, i / 8 * TAU, QUE[i], 1.05, 0.014, c); B.line('floor', ringPts(4.1, 8), 0.16, 0.012, K.ln, true); B.line('floor', ringPts(2.9, 40), 0.12, 0.012, K.ln, true); const half = [], up = i => pol(2.6, i / 20 * Math.PI); for (let i = 0; i <= 20; i++) half.push(up(i)); for (let i = 1; i < 12; i++) half.push([Math.sin(i / 12 * Math.PI) * 1.3, -1.3 - Math.cos(i / 12 * Math.PI) * 1.3]); for (let i = 0; i < 12; i++) half.push([-Math.sin(i / 12 * Math.PI) * 1.3, 1.3 - Math.cos(i / 12 * Math.PI) * 1.3]); B.flat('floor', ringPts(2.6, 40), 0.012, 0x2c3450); B.flat('floor', half, 0.018, 0xa8b4cc); B.flat('floor', ringPts(0.36, 14).map(([x, z]) => [x, z + 1.3]), 0.024, 0xa8b4cc); B.flat('floor', ringPts(0.36, 14).map(([x, z]) => [x, z - 1.3]), 0.024, 0x2c3450); },
  (B, K) => { for (let i = 0; i < 16; i++) { const l = i % 2 ? 4 : i % 4 ? 5.4 : 6.9, a = i / 16 * TAU; B.flat('floor', turn([[0, 1.9], [0.55, 2.6], [0, l]], a), 0.012, K.ln); B.flat('floor', turn([[0, 1.9], [0, l], [-0.55, 2.6]], a), 0.012, 0xecc878); } B.line('floor', ringPts(1.5, 32), 0.2, 0.012, K.ln, true); B.flat('floor', ringPts(0.8, 24), 0.012, 0x4f86c8); for (let i = 0; i < 10; i++) for (const [x, z, q] of [[0, 0, 0.62], [0.75, -0.12, 0.42], [-0.75, -0.12, 0.42]]) B.line('floor', turn(Array.from({ length: 11 }, (_, j) => [x + Math.cos(j / 10 * 4.4 - 0.6) * q, z + Math.sin(j / 10 * 4.4 - 0.6) * q]), i / 10 * TAU, 14), 0.11, 0.012, 0x5f8cc4); },
  (B, K) => { for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; B.flat('floor', turn([[0, 0], [0.16, 4], [0.52, 6.6], [0.3, 7.15], [0, 7.3], [-0.3, 7.15], [-0.52, 6.6], [-0.16, 4]], a, 0, 1).map(([x, z]) => [x, z - 2.6]), 0.012, i % 2 ? 0xd88a88 : 0xf0c0b0); } B.flat('floor', [[-1.5, -2.5], [-0.9, -3.4], [0.9, -3.4], [1.5, -2.5], [0.7, -1.7], [-0.7, -1.7]], 0.018, 0xd88a88); B.flat('floor', ringPts(0.72, 24).map(([x, z]) => [x, z - 1]), 0.024, 0xfaf4e4); B.line('floor', ringPts(0.72, 24).map(([x, z]) => [x, z - 1]), 0.12, 0.028, K.tr, true); // vỏ sò ngậm ngọc, vòng ngoài là sóng
    for (let i = 0; i < 14; i++) for (const q of [1.1, 0.72, 0.36]) B.line('floor', turn(Array.from({ length: 11 }, (_, j) => pol(q, (j / 10 - 0.5) * Math.PI)), i / 14 * TAU, 13.4), 0.12, 0.012, K.ln); },
];
function floor(B, K, F, vt) {
  const [g, a, b, c] = K.fl, r = B.r, tone = q => C(q).multiplyScalar(0.94 + r() * 0.12), ring = (r0, r1, n, cs, off = 0) => { const gp = 0.025; for (let i = 0; i < n; i++) { const u = (i + off) / n * TAU, v = (i + 1 + off) / n * TAU; B.arc('floor', r0 + gp, r1 - gp, u + gp / r1, v - gp / r1, 0, tone(cs[i % cs.length])); } };
  B.arc('floor', 0, R, 0, TAU, -0.03, C(g)); B.arc('floor', 0, 2.6, 0, TAU, 0, C(b)); ring(2.6, 7.6, 12, [b]); B.arc('floor', 7.7, 7.9, 0, TAU, 0, mixC(K.tr, g, 0.3)); ring(8, 10.6, 16, [a, c]); ring(10.6, 12.9, 24, [b, a], 0.5); ring(12.9, 15.5, 24, [c]); B.arc('floor', 15.62, 15.8, 0, TAU, 0, C(K.ln)); ring(16, R, 36, [a, b]);
  B.at(0); B.put('solid', geo('mep', () => new THREE.CylinderGeometry(R + 0.42, R + 0.1, 0.55, 48, 1, true)), K.st, 0, -0.2, 0); for (let i = 0; i < 48; i++) B.arc('floor', R, R + 0.42, i / 48 * TAU, (i + 1) / 48 * TAU, 0.075, C(K.st)); B.put('solid', geo('than', () => new THREE.CylinderGeometry(R + 0.05, R - 0.5, 3, 48, 1, true)), [K.st2, K.st], 0, -1.9, 0);
  if (F.boss) { // yêu vương: phong ấn mười hai cánh thay cho hoa văn của khu
    const k = hot(vt ? K.gl : mixC(K.gl, 0xff4a3a, 0.35), 0.85); for (const p of star(12, 5, 7.1)) B.line('glow', p, 0.1, 0.014, k, true); B.line('glow', ringPts(3.5, 48), 0.12, 0.014, k, true); B.line('floor', ringPts(2.9, 48), 0.3, 0.012, K.tr, true); B.flat('floor', ringPts(2.4, 40), 0.012, mixC(g, b, 0.3)); for (const p of star(8, 3, 2.2)) B.line('floor', p, 0.08, 0.018, K.tr, true); B.line('floor', ringPts(0.8, 32), 0.1, 0.018, K.tr, true); for (let i = 0; i < 8; i++) que(B, 'floor', 14.2, (i + 0.5) / 8 * TAU, QUE[i], 0.85, 0.012, K.tr);
    if (F.big) { for (const p of star(3, 1, 4.9)) B.line('glow', p, 0.1, 0.016, k, true); B.line('glow', ringPts(9.4, 64), 0.09, 0.014, k, true); }
  } else if (vt) { // bản đồ sao
    const p = Array.from({ length: 26 }, () => pol(1 + r() * 6, r() * TAU)), k = hot(K.gl, 0.8); for (const q of p) B.flat('glow', turn([[0, 0.3], [0.07, 0.07], [0.3, 0], [0.07, -0.07], [0, -0.3], [-0.07, -0.07], [-0.3, 0], [-0.07, 0.07]], 0, 0, 0.6 + r() * 0.7).map(([x, z]) => [x + q[0], z + q[1]]), 0.02, k);
    p.forEach((q, i) => { const n = p.slice(i + 1).map(o => [Math.hypot(o[0] - q[0], o[1] - q[1]), o]).sort((a, b) => a[0] - b[0])[0]; if (n && n[0] < 3.2) B.line('floor', [q, n[1]], 0.06, 0.014, K.ln); }); for (const q of [2.6, 4.8]) B.line('floor', ringPts(q, 48), 0.07, 0.012, K.ln, true); EMBLEM[4](new Mini(B, 14.2, 0.55), K);
  } else (EMBLEM[F.zi] || EMBLEM[5])(B, K, r);
}
// chỉ lấy vòng quẻ của hoa văn U Minh, đặt ra vòng ngoài
class Mini { constructor(B, r, s) { Object.assign(this, { B, r, s, n: 0 }); } line() { } flat(k, p, y, c) { if (k !== 'glow') return; this.B.flat('floor', p.map(([x, z]) => { const a = Math.atan2(x, z), d = Math.hypot(x, z); return pol(this.r + (d - 5.6) * this.s, a); }), y, 0x8a7ad8); } }

// ---------- cổng ba cửa ở hướng +z ----------
function gate(B, K, F, vt) {
  const c = K.gl, red = 0xff4a36, D3 = [[0, 0, 3.6, 5.6], [5, 0, 2.7, 4.3], [-5, 0, 2.7, 4.3]], z = W - 0.6, k = 'solid';
  B.at(0, z); for (let i = 0; i < 4; i++) B.put('solid', box(), i % 2 ? K.st : mixC(K.st, K.st2, 0.35), 0, -2.2, -(4 - i) * 0.55 + 0.4, [15.6 - i * 0.6, 1.5 + i * 0.24 + 0.72, 0.62]); // bậc thềm
  B.put(k, wallG('cong', 14.6, 8.2, D3, 1.6), [K.st2, K.st], 0, -0.02, 0); for (const [x, , w, h] of D3) { B.put(k, tor(0.09, 4, 14, Math.PI), K.tr, x, h - w / 2, -0.05, [w / 2 + 0.16, w / 2 + 0.16, 1.4]); for (const s of [-1, 1]) B.put(k, box(), K.tr, x + s * (w / 2 + 0.16), 0, -0.05, [0.3, h - w / 2, 0.3]);
    const q = x < 0 ? red : c, o = F.boss ? red : q; B.put('glow', archG(w, h), [hot(o, 0.85), hot(mixC(o, 0x0c0c1c, 0.88), 1)], x, 0, 0.7); for (let j = 1; j < 3; j++) B.put('glow', tor(0.035, 3, 16), hot(o, 1.3), x, h * 0.46, 0.62, w * 0.17 * j); } // cửa bên phải người chơi là cửa hiểm nên ánh đỏ
  for (const x of [-7.5, -2.75, 2.75, 7.5]) { B.put(k, cyl(0.88, 10), [mixC(K.wd, 0x000000, 0.25), K.wd], x, 0, -0.55, [0.46, 8.4, 0.46]); B.put(k, cyl(0.85, 8), K.st, x, 0, -0.55, [0.8, 0.6, 0.8]); B.put(k, cyl(1, 10), K.tr, x, 7.2, -0.55, [0.52, 0.3, 0.52]); }
  B.put(k, box(), K.wd, 0, 8, -0.4, [16.6, 0.6, 1]); B.put(k, box(), K.tr, 0, 7.75, -0.55, [16, 0.16, 0.9]); B.put(k, roofG(18.4, 4.6, 1.9), K.rf, 0, 8.8, -0.1); B.put(k, roofG(9.4, 3.8, 1.9), K.rf, 0, 10.9, 0.1); B.put(k, box(), K.wd, 0, 9.6, 0.2, [7, 1.4, 1.6]); B.put(k, box(), mixC(K.rf, 0x000000, 0.3), 0, 12.7, 0.1, [8.4, 0.3, 0.4]);
  B.put(k, box(), mixC(K.rf, 0x101018, 0.4), 0, 6.05, -0.35, [4.4, 1.3, 0.3]); for (let i = 0; i < 3; i++) que(B0x(B, 1.35 * (i - 1), 6.7, z - 0.54), 'glow', 0, 0, QUE[(F.f + i * 3) % 8], 0.52, 0, hot(K.tr, 1.1));
  if (F.boss) mask(B, K, F, z, vt);
}
// quẻ dựng đứng trên hoành phi: đổi mặt phẳng ngang thành mặt đứng quay vào sàn đấu
const B0x = (B, x, y, z) => ({ flat(k, p, _, c) { const L = B.k(k), q = C(c), [a, b, , d] = p, f = (X, Y) => { L.p.push(x + X, y + Y, z); L.n.push(0, 0, -1); L.c.push(q.r, q.g, q.b); }; const x0 = a[0], x1 = b[0], y0 = a[1], y1 = d[1]; f(x0, y0); f(x0, y1); f(x1, y1); f(x0, y0); f(x1, y1); f(x1, y0); } });
// mặt thú trấn cửa: sừng, mày, mắt sáng, nanh ôm lấy cửa giữa
function mask(B, K, F, z, vt) {
  const s = F.big ? 1.35 : 1, dk = mixC(K.st2, 0x000000, 0.25), bone = 0xe8dcc4, eye = hot(vt ? K.gl : 0xff3a26, 1.9), y = 9.7; B.at(0, z - 1.5, 0);
  B.put('solid', rock(), [dk, K.st2], 0, y, -1.1, [2.5 * s, 1.6 * s, 1.1 * s]); B.put('solid', box(), dk, 0, y - 0.5 * s, -2.1 * s, [0.8 * s, 1.1 * s, 0.9 * s], 0.25);
  for (const q of [-1, 1]) {
    B.put('solid', box(), K.st2, q * 1.05 * s, y + 0.55 * s, -1.9 * s, [1.7 * s, 0.42 * s, 0.7 * s], 0.2, 0, q * 0.36); B.put('glow', octa(), eye, q * 1.05 * s, y + 0.12 * s, -2.3 * s, [0.6 * s, 0.26 * s, 0.24 * s], 0, 0, q * 0.32); B.put('solid', rock(), dk, q * 1.55 * s, y - 0.75 * s, -1.4 * s, [0.95 * s, 0.7 * s, 0.7 * s]);
    let x = q * 1.7 * s, Y = y + 0.9 * s; for (let i = 0; i < 5; i++) { const a = -q * (1.15 - i * 0.36), l = 1.15 * s; B.put('solid', cyl(0.78, 7), mixC(K.tr, bone, i / 4), x, Y, -1.2, [0.5 * s * 0.8 ** i, l * 1.08, 0.5 * s * 0.8 ** i], 0, 0, a); x -= Math.sin(a) * l; Y += Math.cos(a) * l; }
    B.put('solid', cyl(0, 6), bone, q * 1.05 * s, y - 1.05 * s, -1.9 * s, [0.24 * s, 1.35 * s, 0.24 * s], Math.PI); B.put('solid', cyl(0, 6), bone, q * 0.45 * s, y - 0.95 * s, -2.1 * s, [0.15 * s, 0.75 * s, 0.15 * s], Math.PI);
  }
}

// ---------- tường, cột và vật trang trí từng khu ----------
const col = (B, i, d, y = 0) => B.at((i + 0.5) / N * TAU, d, y);
function rail(B, K, n, h, post, bar, cap) { // lan can thấp ngay ngoài mép sàn, chừa lối trước cổng
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, da = Math.abs(((a + Math.PI) % TAU) - Math.PI); if (da < 0.19) continue; B.at(a, R + 0.24, 0.05); B.put('cast', box(), post, 0, 0, 0, [0.24, h, 0.24]); cap(B, h); const b = (i + 1.5) / n * TAU, db = Math.abs(((b + Math.PI) % TAU) - Math.PI); if (db < 0.19) continue; const m = (a + b) / 2, w = 2 * (R + 0.24) * Math.tan(Math.PI / n); B.at(m, (R + 0.24) * Math.cos(Math.PI / n), 0.05); for (const y of bar.y) B.put('solid', box(), bar.c, 0, y, 0, [w - 0.2, bar.h, 0.1]); }
}
function hall(B, K, o = {}) { // khung điện: chân tường, cột góc, xà vòng, mái hiên
  const ck = o.k || 'solid'; for (let i = 0; i < N; i++) {
    const a = i / N * TAU; if (i) { B.at(a, W); B.put(ck, box(), [K.st2, K.st], 0, -2.2, 0, [HALF * 2, 2.9, 1.2]); B.put('solid', box(), mixC(K.st, 0xffffff, 0.12), 0, 0.7, -0.08, [HALF * 2, 0.22, 1.4]); }
    if (o.beam !== false && i) { B.at(a, W); B.put('solid', box(), K.wd, 0, 8.4, 0, [HALF * 2, 0.7, 0.7]); B.put('solid', box(), K.tr, 0, 8.2, -0.12, [HALF * 2, 0.14, 0.7]); B.put('solid', roofG(15.4, 4, 1.5), K.rf, 0, 9.2, 0.2); }
    if (o.col !== false) { col(B, i, RC); B.put('solid', cyl(0.9, 10), [mixC(K.wd, 0x000000, 0.3), K.wd], 0, 0, 0, [0.72, 9, 0.72]); B.put('solid', cyl(0.8, 8), K.st, 0, 0.6, 0, [1.25, 0.9, 1.25]); for (const y of [1.7, 7.4]) B.put('solid', cyl(1, 10), K.tr, 0, y, 0, [0.8, 0.26, 0.8]); }
  }
}
const mound = (B, k, c, a, d, s) => { B.at(a, d, HY - 0.15); B.put(k, rock(), c, 0, 0.1, 0, [2 * s, 1.25 * s, 1.7 * s], 0.2, a * 3, 0.1); B.put(k, rock(), c, 1.3 * s, -0.1, 0.4 * s, [1.1 * s, 0.9 * s, 1 * s], 0, a * 5, 0.3); }; // hòn non bộ giữa hào
const SIDES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LAND = [
  (B, K, T, r) => { // Thanh Vân: đình gỗ mở bốn phía giữa rừng trúc, ao sen
    hall(B, K); rail(B, K, 30, 0.85, K.wd, { y: [0.28, 0.66], h: 0.1, c: 0xa87448 }, (B, h) => B.put('solid', ball(6, 5), K.tr, 0, h + 0.1, 0, 0.16));
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); for (let x = -3; x <= 3; x++) B.put('solid', box(), 0xa87448, x * 2, 0.9, 0, [0.12, 1, 0.12]); for (const y of [1.35, 1.9]) B.put('solid', box(), 0xa87448, 0, y, 0, [13.4, 0.12, 0.16]); for (let x = -4; x <= 4; x++) B.put('solid', box(), 0xa87448, x * 1.5, 6.9, 0, [0.1, 1.4, 0.1]); B.put('solid', box(), 0xa87448, 0, 6.85, 0, [13.4, 0.14, 0.16]); if (i % 2) for (const x of [-3.4, 3.4]) lantern(B, x, 6, -0.9, 0.72, 0xffe6a0, 0x3f6a4a, 1.6);
      if (i % 2 === 0 || i === 1 || i === 11) { const u = a + (r() - 0.5) * 0.12, d = 22.6 + r(); mound(B, 'solid', i % 3 ? K.st : 0x7fa468, u, d, 1); T.bamboo.push([u, d, HY + 0.6, 0.82 + r() * 0.25, 0x8fc45a]); } T.bamboo.push([a + 0.14, 31, -2.5, 1.15 + r() * 0.3, 0x7cb250], [a - 0.13, 32.5, -2.5, 1.1 + r() * 0.3, 0x9acc62]); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 19.6 + r() * 5.6, s = 0.45 + r() * 0.4; B.at(a, d, HY + 0.04); B.put('solid', geo('sen', () => new THREE.CircleGeometry(1, 9, 0.3, TAU - 0.6).rotateX(-Math.PI / 2)), r() < 0.5 ? 0x5c9c58 : 0x78b464, 0, 0, 0, s, 0, r() * 6); if (i % 4 === 0) for (let j = 0; j < 6; j++) B.put('solid', octa(), j % 2 ? 0xffb0cc : 0xffd6e4, Math.sin(j * 1.05) * 0.2, 0.32, Math.cos(j * 1.05) * 0.2, [0.12, 0.34, 0.06], Math.cos(j * 1.05) * 0.5, j * 1.05, 0); }
  },
  (B, K, T, r) => { // Huyết Phong: hành lang sơn son, cửa trăng, dây đèn lồng
    hall(B, K); rail(B, K, 30, 0.9, K.wd, { y: [0.3, 0.7], h: 0.12, c: 0xc84634 }, (B, h) => B.put('solid', octa(), K.tr, 0, h + 0.14, 0, 0.17));
    const mg = wallG('trang', 13.2, 7.5, [[0, 3.8, 2.9]], 0.8);
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W);
      if (i % 3 === 1 || i % 3 === 2 && i % 2 === 0) { B.put('solid', mg, [0xc89c80, K.st], 0, 0.9, 0); B.put('solid', tor(0.07, 5, 28), K.wd, 0, 4.7, -0.05, [3, 3, 2.2]); B.put('solid', box(), K.wd, 0, 0.9, -0.1, [13.2, 0.5, 0.3]); }
      else { for (let x = -4; x <= 4; x++) B.put('solid', box(), K.wd, x * 1.5, 0.9, 0, [0.14, 1.2, 0.14]); B.put('solid', box(), K.wd, 0, 2, 0, [13.4, 0.18, 0.24]); for (const s of [-1, 1]) B.put('cloth', box(), [0xd8923a, 0xb02a20], s * 5.4, 3.2, -0.6, [1.5, 5, 0.06]); }
      for (const x of [-4, 0, 4]) lantern(B, x, 6.6 - Math.abs(x) * 0.06 - (x ? 0 : 0.7), -1.1, x ? 0.62 : 0.85, 0xff6a30, K.tr, x ? 1 : 1.5);
      if (i !== 5 && i !== 7) { const u = a + (r() - 0.5) * 0.2, d = 22.4 + r() * 1.2, on = i % 2; mound(B, 'solid', on ? K.st2 : 0x8a5a48, u, d, on ? 1.05 : 0.7); if (on) T.oak.push([u, d, HY + 0.5, 0.72 + r() * 0.2, [0xd2452f, 0xe8783a, 0xc03426][i % 3]]); } T.oak.push([a + 0.13, 33, -4, 1.1, [0xc23a2a, 0xe07038][i % 2]]); }
  },
  (B, K, T, r) => { // Hàn Băng: vách băng, cột tinh thể, băng nhũ
    hall(B, K, { col: false, k: 'snow' }); rail(B, K, 24, 0.8, 0xa8d4f0, { y: [0.55], h: 0.14, c: 0xd8f0ff }, (B, h) => B.put('solid', octa(), 0xe8faff, 0, h + 0.12, 0, [0.2, 0.34, 0.2]));
    for (let i = 0; i < N; i++) { col(B, i, RC - 0.3); B.put('solid', cyl(0.82, 6), [K.st2, 0xd8f2ff], 0, -1, 0, [1.05, 10, 1.05], 0, 0.3); for (let j = 0; j < 4; j++) { const a = j * 1.7 + i, h = 2.6 + r() * 3.4; B.put('solid', cyl(0.62, 6), [0x5f9ccc, 0xe4f8ff], Math.sin(a) * 1.15, -1.4, Math.cos(a) * 1.05 - 0.4, [0.5, h, 0.5], Math.cos(a) * 0.22, a, -Math.sin(a) * 0.22); B.put('solid', cyl(0, 6), 0xf0fcff, Math.sin(a) * (1.15 + h * 0.21), -1.4 + h * 0.97, Math.cos(a) * (1.05 + h * 0.21) - 0.4, [0.32, 0.8, 0.32], Math.cos(a) * 0.22, a, -Math.sin(a) * 0.22); } }
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); for (let x = -7; x <= 7; x++) { const h = 0.7 + r() * 1.7; B.put('solid', cyl(0, 5), [0xf0fbff, 0x9cd0ee], x * 0.92, 8.3, -0.35 - r() * 0.3, [0.17 + r() * 0.1, h, 0.17], Math.PI); }
      for (let j = 0; j < 7; j++) { const x = -6 + j * 2, h = (i % 2 ? 2.2 : 3.4) + r() * (i % 2 ? 1.6 : 3.4); B.put('solid', cyl(0.55, 5), [0x4f90c4, 0xc4e8fa], x + r() - 0.5, 0.5, 0.35, [1.15, h, 0.8], 0, r() * 6, (r() - 0.5) * 0.16); }
      if (i % 2) { const u = a + (r() - 0.5) * 0.15, d = 22.8; mound(B, 'snow', 0x7f9cb8, u, d, 1); T.fir.push([u, d, HY + 0.5, 0.78 + r() * 0.2, 0x4a7a78]); } else { B.at(a + (r() - 0.5) * 0.2, 22, HY - 0.2); for (let j = 0; j < 5; j++) { const q = j * 1.3; B.put('solid', octa(), [0x5aa8dc, 0xe8fbff], Math.sin(q) * 0.9, 0.7, Math.cos(q) * 0.9, [0.42, 1.4 + r() * 1.3, 0.42], Math.cos(q) * 0.4, 0, -Math.sin(q) * 0.4); } B.put('glow', octa(), hot(K.gl, 1.1), 0, 1.4, 0, [0.4, 1.5, 0.4]); }
      T.fir.push([a + 0.12, 33, -4, 1.25, 0x5f8a8a], [a - 0.12, 34, -4, 1.1, 0x4f7c80]); }
  },
  (B, K, T, r) => { // Hỏa Diệm: lò rèn đá đen, hào dung nham, xích sắt
    hall(B, K, { col: false }); rail(B, K, 24, 0.75, K.st2, { y: [0.4], h: 0.16, c: K.tr }, (B, h) => B.put('solid', cyl(0.6, 4), K.tr, 0, h, 0, [0.26, 0.22, 0.26], 0, Math.PI / 4));
    const w = wallG('lo', 13.4, 7.4, [[0, 1.2, 4.2, 4.4]], 0.9); for (let i = 0; i < N; i++) { col(B, i, RC - 0.4); B.put('solid', cyl(0.78, 4), [0x2c2026, K.wd], 0, -2, 0, [1.7, 11, 1.7], 0, Math.PI / 4); for (const y of [2.4, 7.2]) B.put('solid', cyl(1, 4), K.tr, 0, y, 0, [y > 5 ? 1.42 : 1.6, 0.4, y > 5 ? 1.42 : 1.6], 0, Math.PI / 4); B.put('glow', box(), hot(K.gl, 1.1), 0, 3.4, -1.12, [0.2, 3, 0.1], -0.03); }
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); B.put('solid', w, [K.st2, K.st], 0, 0.9, 0.1); if (i % 2) { B.put('glow', archG(4.2, 4.4), [hot(0xffa63a, 1.25), hot(0x9a2410, 1)], 0, 2.1, 0.8); for (const x of [-1.4, -0.7, 0, 0.7, 1.4]) B.put('solid', box(), 0x241a1e, x, 2.1, 0.3, [0.16, 4.3 - Math.abs(x) * 0.5, 0.16]); for (const y of [3.2, 4.6]) B.put('solid', box(), 0x241a1e, 0, y, 0.3, [4.2, 0.16, 0.16]); } B.put('solid', tor(0.1, 4, 12, Math.PI), K.tr, 0, 4.4, 0, [2.3, 2.3, 1.6]);
      if (i % 2 === 0) { B.at(a, 20.7, -2.2); B.put('rock', cyl(0.75, 6), K.st2, 0, 0, 0, [1.1, 2.6, 1.1]); B.put('solid', cyl(1.5, 8), K.tr, 0, 2.6, 0, [0.7, 0.55, 0.7]); fire(B, 0, 3.05, 0, 1.25); } else { B.at(a, 23.4, HY - 0.3); for (let j = 0; j < 4; j++) B.put('rock', rock(), 0x3a2a30, (j - 1.5) * 1.5, r() * 0.3, r() * 1.6, 0.7 + r() * 0.8, r(), r() * 6, 0); } }
    for (const [i, j] of [[1, 3], [3, 5], [6, 8], [8, 10]]) { const p = i => { const a = (i + 0.5) / N * TAU, d = RC - 1.6; return V(Math.sin(a) * d, 7.8, Math.cos(a) * d); }; chain(B, p(i), p(j), 2.2, 0x4a3c40, 0.55); }
  },
  (B, K, T, r) => { // U Minh: hầm mộ, bia đá, quan tài dựng, đèn hoa đăng trên sông
    hall(B, K); rail(B, K, 24, 0.7, K.st2, { y: [0.42], h: 0.18, c: K.st }, (B, h) => B.put('glow', cyl(0, 5), hot(K.gl, 1.2), 0, h + 0.02, 0, [0.09, 0.32, 0.09]));
    const w = wallG('mo', 13.4, 7.5, [[0, 0.6, 3.2, 5.4], [-4.6, 1.2, 1.8, 3.4], [4.6, 1.2, 1.8, 3.4]], 1);
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); B.put('solid', w, [K.st2, K.st], 0, 0.9, 0); B.put('solid', box(), 0x151a30, 0, 1.4, 0.95, [13, 6.2, 0.1]); for (const x of [-4.6, 0, 4.6]) B.put('solid', tor(0.1, 4, 12, Math.PI), K.tr, x, x ? 4.6 : 5.3, -0.02, x ? 1 : 1.72);
      if (i % 2) { B.put('solid', geo('quan', () => { const s = new THREE.Shape([[-0.7, 0], [0.7, 0], [1.05, 3.1], [0.6, 4.2], [-0.6, 4.2], [-1.05, 3.1]].map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }); }), 0x6a3444, 0, 1.5, 0.3); B.put('solid', box(), 0xe8c860, 0, 2.7, 0.27, [0.62, 1.9, 0.05]); for (let j = 0; j < 3; j++) B.put('solid', box(), 0xa82a20, j % 2 ? 0.05 : 0, 4.1 - j * 0.45, 0.22, [j % 2 ? 0.22 : 0.38, 0.12, 0.04]); for (const y of [2, 5]) B.put('solid', box(), K.tr, 0, y, 0.24, [1.7 - (y > 3 ? 0 : 0.1), 0.12, 0.1]); } else { B.put('solid', cyl(0.8, 8), K.st, 0, 1.5, 0.4, [0.6, 1.1, 0.6]); fire(B, 0, 2.6, 0.4, 1.3, 0x2ac8a8, 0xc8fff0); }
      for (const x of [-4.6, 4.6]) for (let j = -1; j < 2; j++) { B.put('solid', cyl(1, 6), 0xe8e0c8, x + j * 0.45, 2.1, 0.25, [0.12, 0.5 + (j ? 0 : 0.35), 0.12]); B.put('glow', cyl(0, 5), hot(K.gl, 1.5), x + j * 0.45, 2.62 + (j ? 0 : 0.35), 0.25, [0.09, 0.34, 0.09]); }
      B.at(a + 0.1, 21.4 + (i % 3), HY - 0.3); if (i % 2) { B.put('solid', box(), K.st2, 0, 0, 0, [2, 1, 1.2]); B.put('solid', box(), [K.st2, 0x8a94b0], 0, 1, 0, [1.3, 2.4, 0.4], 0.04, 0, 0.05); for (let j = 0; j < 3; j++) B.put('glow', box(), hot(K.gl, 1), j % 2 ? 0.08 : 0, 2.8 - j * 0.45, -0.23, [j % 2 ? 0.4 : 0.6, 0.1, 0.04]); } }
    for (let i = 0; i < 16; i++) { B.at(r() * TAU, 19.6 + r() * 5.4, HY - 0.02); for (let j = 0; j < 5; j++) B.put('solid', octa(), 0xe8a8c0, Math.sin(j * 1.26) * 0.3, 0.08, Math.cos(j * 1.26) * 0.3, [0.17, 0.1, 0.32], 0, j * 1.26, 0); B.put('glow', cyl(0, 5), hot(0xffd890, 1.5), 0, 0.08, 0, [0.13, 0.42, 0.13]); }
  },
  (B, K, T, r) => { // Thiên Không: đỉnh tháp mất mái, cột cẩm thạch gãy trôi trên biển mây
    rail(B, K, 20, 0.95, K.wd, { y: [0.7], h: 0.16, c: K.wd }, (B, h) => B.put('solid', ball(7, 5), K.tr, 0, h + 0.14, 0, 0.2));
    for (let i = 0; i < N; i++) { const h = [8.6, 5.2, 7.4, 3.4, 8.6, 6][i % 6], hang = -1.4 + (i * 5 % 3) * 0.5; col(B, i, 24, hang); isle(B, K, r, 2.4, 3.4); B.put('solid', cyl(1, 8), K.st, 0, 0, 0, [1.35, 0.7, 1.35]); B.put('solid', cyl(0.88, 12), [K.st2, K.wd], 0, 0.6, 0, [0.8, h, 0.8]); B.put('solid', cyl(1, 12), K.tr, 0, 1.1, 0, [0.9, 0.25, 0.9]); if (h > 7) { B.put('solid', cyl(1.5, 8), K.wd, 0, h + 0.5, 0, [0.85, 0.7, 0.85]); B.put('solid', ball(10, 7), K.tr, 0, h + 1.7, 0, 0.62); } else B.put('solid', rock(), K.st2, 0.1, h + 0.55, 0, [0.7, 0.4, 0.7], 0.3, i, 0.2); }
    for (const i of SIDES) { const a = i / N * TAU, d = 32 + r() * 10, y = -4 + r() * 5; B.at(a, d, y); isle(B, K, r, 3.4 + r() * 1.6, 5, 0x8fc47a); if (i % 2) T.cherry.push([a, d, y - 0.1, 1.05 + r() * 0.3, [0xf6a8c8, 0xffc8dc][i % 4 >> 1]]); else { B.put('solid', cyl(0.9, 8), K.wd, 0.6, 0, 0, [0.6, 3 + r() * 3, 0.6]); B.put('solid', cyl(1, 6), K.wd, -1.6, 0.4, 0.5, [0.55, 2.6, 0.55], 0.2, 1, 1.5); } }
  },
  (B, K, T, r, w, G) => { // Long Cung: điện san hô dưới đáy biển, sò ngậm ngọc, rong và đàn cá lượn quanh
    hall(B, K, { col: false }); rail(B, K, 24, 0.75, 0xe8c8b8, { y: [0.5], h: 0.14, c: K.tr }, (B, h) => B.put('solid', ball(8, 6), 0xfaf4e8, 0, h + 0.14, 0, 0.21));
    const cor = [0xe8706a, 0xf0a060, 0xd86aa0, 0xf4c070], coral = (x, y, z, s, c) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + x, t = 0.25 + (j % 3) * 0.16, l = s * (1 + (j * 7 % 4) * 0.22), X = Math.sin(a) * Math.sin(t) * l, Z = Math.cos(a) * Math.sin(t) * l, Y = Math.cos(t) * l; B.put('solid', cyl(0.62, 5), [mixC(c, 0x3a2040, 0.35), c], x, y, z, [0.17 * s, l, 0.17 * s], Math.cos(a) * t, 0, -Math.sin(a) * t); B.put('solid', ball(6, 4), mixC(c, 0xffffff, 0.35), x + X, y + Y, z + Z, 0.17 * s); } };
    const shell = geo('so', () => { const g = new THREE.SphereGeometry(1, 18, 5, 0, Math.PI, 0.12, Math.PI / 2 - 0.12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), q = 1 + Math.cos(a * 18) * 0.05; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * 0.4); } g.computeVertexNormals(); return g; });
    for (let i = 0; i < N; i++) { col(B, i, RC); B.put('solid', cyl(0.86, 10), [mixC(K.wd, 0x5a3060, 0.35), K.wd], 0, 0, 0, [0.72, 9, 0.72]); for (let j = 0; j < 9; j++) { const a = j * 0.8; B.put('solid', rock(), K.tr, Math.sin(a) * 0.68, 1 + j * 0.8, Math.cos(a) * 0.68, 0.2); } B.put('solid', cyl(0.8, 8), K.st, 0, 0.6, 0, [1.25, 0.9, 1.25]); B.put('solid', ball(10, 7), 0xfaf4e8, 0, 9.7, -0.7, 0.75); coral(-1.3, 0.8, -0.5, 1.5, cor[i % 4]); }
    for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); if (i % 2) { const f = 5.4; for (let j = 0; j < 9; j++) { const t = (j - 4) * 0.33; B.put('solid', cyl(3.2, 6), [mixC(K.st2, 0x000000, 0.1), j % 2 ? 0xf0c0b4 : 0xe0a0a0], 0, 1, 0.3, [0.24, f + 0.7 - Math.abs(j - 4) * 0.28, 0.12], 0, 0, t); } B.put('solid', ball(12, 8), 0xfdf8ec, 0, 2.2, -0.3, 0.95); B.put('glow', tor(0.05, 4, 24), hot(K.gl, 1), 0, 2.2, -0.35, 1.25); }
      else { for (const x of [-4.6, -1.6, 1.6, 4.6]) B.put('solid', cyl(0.8, 6), K.st, x, 0.9, 0, [0.2, 1.3, 0.2]); B.put('solid', box(), K.tr, 0, 2.2, 0, [13.2, 0.16, 0.3]); for (const x of [-3.2, 3.2]) lantern(B, x, 6, -0.8, 0.7, 0x9affea, K.tr, 1.6); }
      const u = a + (r() - 0.5) * 0.2, d = 22.3 + r() * 1.4; mound(B, 'solid', 0x4a7a86, u, d, 0.75); B.at(u, d, HY + 0.4); if (i % 3 === 0) { B.put('solid', shell, 0xe8b4b0, 0, 0, 0.5, [1.5, 1.5, 1.5]); B.put('solid', cyl(1.2, 12), 0xe8b4b0, 0, -0.1, -0.1, [1.15, 0.3, 0.95]); B.put('solid', ball(10, 7), 0xffffff, 0, 0.5, -0.1, 0.4); } else coral(0, 0, 0, 1.7, cor[i % 4]);
      for (let j = 0; j < 4; j++) { const q = (j - 1.5) * 0.09 + a, h = 6 + r() * 6; B.at(q, 31 + r() * 5, -4); for (let m = 0; m < 5; m++) B.put('cloth', octa(), [0x1f6a58, 0x5cc48a], Math.sin(m * 1.1 + j) * 0.5, h * (m + 0.5) / 5, 0, [0.42, h / 8, 0.12], 0, m, Math.cos(m * 1.1 + j) * 0.3); } }
    const b = new Bag(r); for (let i = 0; i < 34; i++) { const g = i % 3, a = g * 2.1 + (r() - 0.5) * 0.8, s = 0.45 + r() * 0.35, c = [0xffc070, 0xe8f4ff, 0xf08080][g]; b.at(a, 22.6 + g * 0.6 + r() * 1.2, 3.4 + g * 1.5 + r() * 1.8); b.put('fish', octa(), [mixC(c, 0xffffff, 0.4), c], 0, 0, 0, [s, 0.42 * s, 0.2 * s]); b.put('fish', octa(), c, -1.15 * s, 0, 0, [0.4 * s, 0.36 * s, 0.07 * s]); }
    const o = b.mesh('fish', MAT.solid()); G.add(o); w.anim.push({ o, f: (o, t) => { o.rotation.y = t * 0.11; o.position.y = Math.sin(t * 0.6) * 0.4; } });
  },
];
// điện đá chung cho khu chưa có cảnh riêng
function plain(B, K, T, r) {
  hall(B, K); rail(B, K, 24, 0.8, K.st2, { y: [0.5], h: 0.16, c: K.st }, (B, h) => B.put('solid', octa(), K.tr, 0, h + 0.14, 0, 0.18)); const w = wallG('chung', 13.4, 7.5, [[-3.4, 0.8, 3.6, 5.2], [3.4, 0.8, 3.6, 5.2]], 0.9);
  for (const i of SIDES) { const a = i / N * TAU; B.at(a, W); if (i % 3) { B.put('solid', w, [K.st2, K.st], 0, 0.9, 0); for (const x of [-3.4, 3.4]) B.put('solid', tor(0.09, 4, 12, Math.PI), K.tr, x, 5.1, -0.02, 1.95); } else { B.put('solid', box(), K.wd, 0, 2, 0, [13.4, 0.2, 0.3]); for (const x of [-4.6, -1.6, 1.6, 4.6]) B.put('solid', box(), K.wd, x, 0.9, 0, [0.2, 1.2, 0.2]); }
    if (i % 2) { B.at(a, 20.8, HY - 0.4); B.put('solid', cyl(0.75, 6), K.st2, 0, 0, 0, [0.9, 2, 0.9]); B.put('solid', cyl(1.5, 8), K.tr, 0, 2, 0, [0.6, 0.45, 0.6]); fire(B, 0, 2.4, 0, 1); } else mound(B, 'solid', K.st, a + r() * 0.2, 22.6, 0.9); }
}
// hòn đá trôi: mặt trên phẳng, đáy nhọn
function isle(B, K, r, s, h, top) { B.put('solid', geo('dao', () => { const g = new THREE.ConeGeometry(1, 1, 9, 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + Math.sin(Math.atan2(z, x) * 3 + y * 4) * 0.14 + (Math.abs(y) < 0.1 ? 0.12 : 0); p.setXYZ(i, x * q, -y - 0.5, z * q); } g.index = null; const a = p.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } g.computeVertexNormals(); return g; }), [mixC(K.st2, K.hill[0], 0.5), K.st], 0, 0, 0, [s, h, s], 0, r() * 6); if (top) B.put('solid', cyl(0.9, 9), top, 0, -0.12, 0, [s * 1.02, 0.24, s * 1.02]); }
// Vô Tận: mảnh tháp vỡ trôi trong hư không, thiên cầu quay chậm quanh sàn
function endless(B, K, T, r, W3, G, F) {
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU; if (Math.abs(((a + Math.PI) % TAU) - Math.PI) < 0.19) continue; B.at(a, R + 0.24, 0.05); B.put('cast', cyl(0.5, 4), K.st2, 0, 0, 0, [0.24, 0.7, 0.24], 0, Math.PI / 4); B.put('glow', octa(), hot(K.gl, 1.25), 0, 1.05 + (i % 2) * 0.12, 0, [0.13, 0.26, 0.13]); }
  for (let i = 0; i < N; i++) { if (i === 0 || i === N - 1) continue; const y = -2 + (i * 7 % 5) * 1.1; col(B, i, 24.5 + (i % 3) * 1.6, y); const t = (r() - 0.5) * 0.3, n = 2 + i % 3; isle(B, K, r, 2, 3); B.put('solid', cyl(0.9, 10), [K.st2, K.wd], 0, 0, 0, [0.75, 2.6, 0.75]); for (let j = 1; j < n; j++) { B.put('solid', cyl(0.94, 10), K.wd, t * j * 1.4, 0.2 + j * 2.9, 0, [0.72, 2, 0.72], t, 0, t * j); B.put('glow', cyl(1, 10), hot(K.gl, 1), t * (j - 0.5) * 1.4, j * 2.9 - 0.12, 0, [0.4, 0.14, 0.4], t, 0, t); } }
  for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 28 + r() * 34, s = 0.4 + r() * 1.8; B.at(a, d, -9 + r() * 22); B.put('solid', r() < 0.4 ? box() : rock(), [K.st2, K.st], 0, 0, 0, [s * 1.3, s, s], r() * 3, r() * 6, r() * 3); if (i % 5 === 0) B.put('glow', octa(), hot(K.gl, 1.1), s * 1.6, s, 0, [0.25, 0.6, 0.25]); }
  [[31, 0.42, 0.05, 0.05], [35.5, -0.55, 0.9, -0.035], [40, 1.15, 0.4, 0.025]].forEach(([d, x, z, v], i) => { // ba vòng thiên cầu
    const b = new Bag(r), q = 0.36 + i * 0.05; b.L = {}; const g = tor(q / d, 4, 72); const o = new THREE.Group(); b.at(0); const s = b.k('solid'), P = g.attributes.position, Nn = g.attributes.normal, c = C(i ? K.wd : K.tr); for (const j of g.index.array) { s.p.push(P.getX(j) * d, P.getY(j) * d, P.getZ(j) * d); s.n.push(Nn.getX(j), Nn.getY(j), Nn.getZ(j)); s.c.push(c.r, c.g, c.b); }
    for (let j = 0; j < 24; j++) { const a = j / 24 * TAU, big = j % 6 === 0, k = big ? 1.1 : 0.42, u = hot(K.gl, big ? 1.25 : 0.9), L = b.k('solid'), e = octa().attributes.position; for (let m = 0; m < e.count; m++) { L.p.push(Math.cos(a) * d + e.getX(m) * k, Math.sin(a) * d + e.getY(m) * k, e.getZ(m) * k); L.n.push(0, 1, 0); L.c.push(u.r * 1.6, u.g * 1.6, u.b * 1.6); } }
    const m = b.mesh('solid', MAT.far()); o.add(m); o.rotation.set(Math.PI / 2 + x, 0, z); o.position.y = 2; G.add(o); W3.anim.push({ o: m, f: (o, t) => { o.rotation.z = t * v; } }); });
}
// núi, đảo và trăng ở xa: không ăn sáng, màu chân hoà vào sương
function distant(B, K, F, r, y, fog, vt) {
  const z = F.zi < KHU.length ? F.zi : 1; B.at(0);
  if (vt) { const e = C(K.gl); B.at(0.62, 330, 120); B.put('far', geo('tron', () => new THREE.CircleGeometry(1, 40).rotateY(Math.PI)), mixC(K.sky, 0x000000, 0.4), 0, 0, 0, 40, 0.34); for (const [q, w, k] of [[41, 0.035, 0.9], [52, 0.05, 0.4], [68, 0.018, 0.3]]) B.put('far', tor(w, 3, 48), hot(e, k), 0, 0, 0, q, 0.34, 0, 0); return; }
  for (let L = 0; L < 2; L++) for (let i = 0; i < 20; i++) {
    const a = (i + r() * 0.7) / 20 * TAU + L * 0.3, d = 105 + L * 60 + r() * 24, c = mixC(K.hill[L], fog, 0.12 + L * 0.3), base = mixC(c, fog, 0.8); let h = 24 + r() * 34 + L * 26, w = 12 + r() * 13; B.at(a, d, y - 4);
    if (z === 0) { w *= 0.7; B.put('far', cyl(0.72, 7), [base, c], 0, 0, 0, [w, h, w], 0, r() * 6); B.put('far', ball(8, 5), c, 0, h, 0, [w * 0.74, w * 0.6, w * 0.74]); }
    else if (z === 1) { B.put('far', cyl(0.5, 6), [base, c], 0, 0, 0, [w * 1.1, h * 0.8, w * 1.1], 0, r() * 6); B.put('far', cyl(0.5, 6), mixC(c, 0xffd0a0, 0.2), 0, h * 0.8, 0, [w * 0.55, h * 0.16, w * 0.55], 0, i); }
    else if (z === 2) { B.put('far', cyl(0, 5), [base, c], 0, 0, 0, [w * 1.3, h * 1.25, w * 1.3], 0, r() * 6); }
    else if (z === 3) { B.put('far', cyl(0.28, 7), [base, c], 0, 0, 0, [w * 1.7, h * 0.95, w * 1.7], 0, r() * 6); if (i % 4 === 0) { B.put('far', cyl(0.8, 7), hot(0xff7a2a, 1.1), 0, h * 0.95, 0, [w * 0.46, 1, w * 0.46]); B.put('far', cyl(0.4, 4), [hot(0x9a2a14, 0.9), hot(0xff8a30, 1.1)], 0, h * 0.35, -w * 0.9, [1.6, h * 0.62, 0.8], 0.62 * w / h * 1.9); } }
    else if (z === 4) { for (let j = 0; j < 4; j++) B.put('far', cyl(0.82, 4), j ? c : [base, c], 0, h * 0.2 * j, 0, [w * (1.2 - j * 0.27), h * 0.2, w * (1.2 - j * 0.27)], 0, Math.PI / 4 + i); B.put('far', cyl(0, 4), c, 0, h * 0.8, 0, [w * 0.42, h * 0.3, w * 0.42], 0, i); }
    else if (z === 6) { B.put('far', cyl(0.45, 6), [base, c], 0, 0, 0, [w * 0.9, h * 0.7, w * 0.9], 0.12, r() * 6, 0.1); for (let j = 0; j < 3; j++) B.put('far', cyl(0.3, 5), [c, mixC(c, 0xe88a90, 0.25)], (j - 1) * w * 0.35, h * 0.6, 0, [w * 0.11, h * 0.4, w * 0.11], 0, 0, (1 - j) * 0.35); }
    else { const u = 6 + r() * 46; B.put('far', cyl(0, 7), [mixC(c, 0xe8dcc8, 0.35), mixC(c, 0x3a5a9a, 0.25)], 0, u, 0, [w * 0.55, h * 0.3, w * 0.55], Math.PI, i); B.put('far', ball(8, 5), mixC(0x8fc4a0, fog, 0.3 + L * 0.25), 0, u, 0, [w * 0.54, w * 0.2, w * 0.54]); }
  }
  if (z === 4) { B.at(-0.42, 330, 112); B.put('far', geo('tron', () => new THREE.CircleGeometry(1, 40).rotateY(Math.PI)), 0xe8f2ff, 0, 0, 0, 27, 0.32); for (const [x, u, q] of [[-8, 7, 6], [9, -4, 8], [2, 12, 3.5]]) B.put('far', geo('tron', () => 0), 0xc4d6ee, x, u, -1, q, 0.32); }
}

/** dựng đài cho tầng F (F.zi khu 0.., F.k tầng 1..10 trong khu, F.boss, F.over). Trả true nếu đã dựng; false thì world.js dựng đài cũ. */
export function buildThap(world, F) {
  world.clear(); world.mode = 'arena'; const vt = F.over > 0, zi = F.zi, K = vt ? { ...VOTAN, gl: khuOf(zi).gl } : khuOf(zi), r = rng(F.f * 7919 + zi * 31 + 5), up = (F.k - 1) / 9, boss = !!F.boss;
  // trời đổi dần theo tầng trong khu; tầng yêu vương tối và ngả đỏ
  const sky = mixC(K.sky, K.sky2, up), fog = C(K.fog), sun = C(K.sun), dk = F.big ? 0.62 : 0.42; if (boss) { sky.lerp(C(vt ? 0x05040f : 0x1c0a1e), dk); fog.lerp(C(vt ? 0x3a1450 : 0x7a2c38), dk * 0.85); sun.lerp(C(0xff9a7a), 0.4); }
  world.palette({ sky, fog, ground: K.gnd }); const lo = world.q === 'low' || world.q === 'ultra' ? 0.88 : 1; world.sun.color.copy(sun); world.sun.intensity = K.sunK * lo * (boss ? 0.9 : 1); world.hemi.intensity = K.hemi * lo;
  const u = world.skyMat.uniforms, sc = world.scene; u.sunC.value.copy(sun); u.sunK.value = vt ? 0 : 1; u.cloudK.value = K.cloud * (boss ? 0.6 : 1); sc.fog.near = 46; sc.fog.far = 240; sc.userData.ray = boss ? 0 : K.ray; sc.userData.split = 0.25;
  const G = new THREE.Group(); world.arena = G; sc.add(G); const B = new Bag(r), T = { bamboo: [], oak: [], fir: [], cherry: [] };
  floor(B, K, F, vt); if (vt) endless(B, K, T, r, world, G, F); else (LAND[zi] || plain)(B, K, T, r, world, G); gate(B, K, F, vt);
  if (boss) { // cọc lửa quanh sàn, xích từ cột kéo về ấn treo trên cổng
    const n = F.big ? 10 : 6, f = vt ? [K.gl, 0xffffff] : zi === 4 ? [0x2ac8a8, 0xc8fff0] : [0xff5a1a, 0xffd66a]; for (let i = 0; i < n; i++) { B.at((i + 0.5) / n * TAU, 19.6, -2); B.put('cast', cyl(0.7, 6), [K.st2, mixC(K.st2, 0x000000, 0.2)], 0, 0, 0, [0.6, 4.6, 0.6]); B.put('cast', cyl(1.6, 8), K.tr, 0, 4.5, 0, [0.5, 0.5, 0.5]); for (let j = 0; j < 4; j++) B.put('solid', cyl(0, 4), K.tr, Math.sin(j * 1.57) * 0.72, 4.8, Math.cos(j * 1.57) * 0.72, [0.12, 0.9, 0.12]); fire(B, 0, 4.9, 0, F.big ? 1.7 : 1.35, ...f); }
    for (const s of [-1, 1]) { const p = (a, d, y) => V(Math.sin(a) * d * s, y, Math.cos(a) * d); chain(B, p(0.1, W - 1.6, 9.2), p(2.5 / N * TAU, RC - 1.4, 7.4), 1.6, 0x4a4048, 0.6); if (F.big) chain(B, p(0.14, W - 1.6, 8), p(3.5 / N * TAU, RC - 1.4, 6.6), 2.4, 0x4a4048, 0.6); }
    if (F.big && !vt) { const e = hot(zi === 4 ? 0x6affd8 : 0xff5a34, 1.2); B.at(0, 320, 104); B.put('far', geo('tron', () => new THREE.CircleGeometry(1, 40).rotateY(Math.PI)), 0x12060e, 0, 0, 0, 33, 0.3); B.put('far', tor(0.05, 3, 48), e, 0, 0, -1, 34, 0.3); B.put('far', tor(0.012, 3, 48), e, 0, 0, -1, 41, 0.3); } // nhật thực sau cổng
  }
  const y = vt ? -16 : -5 - up * 7; distant(B, K, F, r, y, fog, vt);
  // ---------- ra lưới ----------
  for (const [k, m, cast, rec] of [['floor', 'floor', 0, 1], ['solid', 'solid', 0, 1], ['cast', 'solid', 1, 1], ['rock', 'rock', 0, 1], ['snow', 'snow', 0, 1], ['cloth', 'cloth', 0, 0], ['glow', 'glow', 0, 0], ['far', 'far', 0, 0]]) { const o = B.L[k] && B.mesh(k, MAT[m]()); if (!o) continue; o.castShadow = !!cast; o.receiveShadow = !!rec; G.add(o); }
  const near = !(world.q === 'low' || world.q === 'ultra'), m4 = new THREE.Matrix4(), tc = C(0); for (const k in T) { const L = T[k]; if (!L.length) continue; const o = new THREE.InstancedMesh(treeGeo(k, near), leaves(near ? 0 : 1), L.length); L.forEach(([a, d, h, s, c], i) => { o.setMatrixAt(i, m4.compose(P0.set(Math.sin(a) * d, h, Math.cos(a) * d), Q.setFromAxisAngle(E1.set(0, 1, 0), a * 7), S0.setScalar(s))); o.setColorAt(i, tc.set(c)); }); G.add(o); }
  if (K.moat) { const o = new THREE.Mesh(new THREE.RingGeometry(R - 0.6, W + 0.4, 48, 1).rotateX(-Math.PI / 2), moatMat(K)); o.position.y = HY; G.add(o); }
  const s = new THREE.Mesh(new THREE.RingGeometry(K.moat ? W : 4, 300, 48, 3).rotateX(-Math.PI / 2), seaMat(boss ? mixC(K.sea[0], fog, 0.5) : K.sea[0], boss ? mixC(K.sea[1], fog, 0.55) : K.sea[1], fog)); s.position.y = y; G.add(s);
  if (vt) { const n = 700, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * TAU, h = r() * 0.95, q = Math.sqrt(1 - h * h); p.set([Math.cos(a) * q * 400, h * 400, Math.sin(a) * q * 400], i * 3); tc.set(r() < 0.25 ? K.gl : 0xffffff).multiplyScalar(0.35 + r() ** 3 * 1.4).toArray(c, i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.add(new THREE.Points(g, pooled('thap-sao', () => new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })))); }
  for (const [c, m, z, n] of K.em) world.embers(G, c, m, z, n); if (boss) world.embers(G, vt ? K.gl : zi === 4 ? 0x6affd8 : 0xff6a2a, 0, 1.2, 120);
  G.children.at(-1).userData.lite0 = true; // bậc Siêu nhẹ bỏ bớt lớp bụi sáng sau cùng
  return true;
}
