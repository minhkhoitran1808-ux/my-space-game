// Vân Kiếm Lục — vật liệu & hình khối cho hiệu ứng chiêu thức (sáng vượt ngưỡng để ăn bloom)
import * as THREE from 'three';
import { U, NOISE } from './look.js';

export const FXK = 2.4; // hệ số "HDR" cho màu hiệu ứng cộng sáng
// bậc Vừa và Cao: hình giàu nét hơn. Bậc Thấp và Siêu nhẹ đi nhánh rẻ, không thêm lệnh vẽ
export const rich = () => U.uDet.value > 0;
// hoà màu của hiệu ứng: vẫn sáng rực nhưng che bớt nền, để trên sân sáng màu còn giữ được sắc của hệ chứ không cháy trắng.
// Phần alpha của khung hình giảm theo, nhờ đó nét viền mực của vật phía sau không đâm xuyên qua hiệu ứng.
export const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const cover = (m, k, key, extra = '') => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `${extra} gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'fxc' + key; return m; };
// sắc đậm của một màu: thân hiệu ứng dùng sắc này, lõi mới ngả trắng
const DEEP = 'vec3 vkDeep(vec3 c){ float m = max(c.r, max(c.g, c.b)); return mix(c, c * c / max(m, 0.05), 0.75); }';
const deep = c => { const m = Math.max(c.r, c.g, c.b, 0.05), f = v => v * 0.25 + v * v / m * 0.75; return c.setRGB(f(c.r), f(c.g), f(c.b)); };
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

// ---------- kho dùng lại ----------
// Vật liệu hiệu ứng dùng xong thì về kho chứ không huỷ: đỡ rác bộ nhớ, và chương trình shader không bị xoá rồi dịch lại (chỗ hay khựng trên máy yếu).
// Gọi dispose() như thường để trả về kho; gọi hai lần cũng không sao.
const pools = new Map(), POOL_MAX = 48;
export function pooled(key, make, reset) {
  let L = pools.get(key); if (!L) pools.set(key, L = []);
  let m = L.pop();
  if (!m) { m = make(); const kill = m.dispose.bind(m); m.dispose = () => { if (m.__idle) return; if (L.length >= POOL_MAX) { m.__idle = true; kill(); } else { m.__idle = true; L.push(m); } }; }
  m.__idle = false; m.visible = true; if (m.userData.op0 !== undefined) delete m.userData.op0;
  reset?.(m); return m;
}
export const glowMat = (c, k, o) => pooled('add', () => cover(new THREE.MeshBasicMaterial({ ...GLOW, side: THREE.DoubleSide, forceSinglePass: true }), 0.45, 'add'), m => { m.color.set(c).multiplyScalar(k); m.opacity = o; });

// lưỡi trăng khuyết: dày ở giữa, nhọn hai đầu. e = 1 ở mép ngoài, 0 ở mép trong
export function crescentGeo(vertical = false) {
  return once('cres' + vertical, () => {
    const N = 36, R = 1.8, pos = [], ed = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, th = (k - 0.5) * 2.5, w = 0.8 * Math.pow(Math.sin(k * Math.PI), 0.8) + 0.02;
      const so = Math.sin(th), co = Math.cos(th);
      if (vertical) { pos.push(so * R, co * R - R * 0.6, 0, so * (R - w), co * (R - w) - R * 0.6, 0); }
      else { pos.push(so * R, 0, co * R, so * (R - w), 0, co * (R - w)); }
      ed.push(1, k, 0, k);
    }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('ek', new THREE.Float32BufferAttribute(ed, 2));
    g.setIndex(idx);
    return g;
  });
}
export function crescentMat(col, op = 1) {
  return pooled('cres', () => new THREE.ShaderMaterial({
    ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { uC: { value: new THREE.Color(col) }, uOp: { value: op }, uDet: U.uDet, uTime: U.uTime },
    vertexShader: 'attribute vec2 ek; varying vec2 v; void main(){ v = ek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uOp, uDet, uTime; varying vec2 v; ${NOISE} ${DEEP}
      void main(){ float e = v.x, k = v.y;
        float tip = smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k), a; vec3 c, d = vkDeep(uC);
        if (uDet > 0.0) { // tơ kiếm khí chạy dọc lưỡi, mép ngoài nóng trắng, tan rã từ phía trong ra
          float n = vkNoise(vec2(k * 4.0 - uTime * 5.0, e * 13.0)) * 0.6 + vkNoise(vec2(k * 11.0 - uTime * 9.0, e * 31.0)) * 0.4;
          float edge = smoothstep(0.8, 0.93, e), gone = smoothstep(0.0, 0.3, e * 0.75 + n * 0.5 - (1.0 - uOp) * 1.15);
          a = (smoothstep(0.0, 0.7, e) * (0.4 + 0.9 * n) + edge * 0.5) * tip * gone * min(uOp * 2.0, 1.0);
          c = mix(d * 1.6, uC * 2.0, smoothstep(0.45, 0.9, e * n * 1.6)); c = mix(c, vec3(2.9), edge * smoothstep(1.0, 0.95, e) * 0.85 + edge * 0.1);
        } else { a = (0.5 + 0.5 * e) * tip * uOp; c = mix(d * 1.3, vec3(1.6), smoothstep(0.75, 1.0, e) * 0.85); }
        a = min(a, 1.0); gl_FragColor = vec4(c * a, a * 0.7); }`,
  }), m => { m.uniforms.uC.value.set(col); m.uniforms.uOp.value = op; });
}

// hệ của một màu, để chọn hoa văn: 0 kiếm, 1 lôi, 2 băng, 3 hỏa, 4 phong
const _c = new THREE.Color(), _h = {};
export function kindOf(col) {
  if (col === 0x9fe8ff) return 0; _c.set(col).getHSL(_h, THREE.SRGBColorSpace); if (_h.s < 0.25) return 0; const h = _h.h * 360;
  return h < 38 || h > 340 ? 3 : h > 245 && h < 330 ? 1 : h > 185 && h <= 245 ? 2 : h > 85 && h <= 165 ? 4 : 0;
}
// trận pháp vẽ bằng canvas: vòng khắc vạch, tám quẻ, và hoa văn riêng của từng hệ ở giữa
export function sigilTex(kind = 0) {
  return once('sigil' + kind, () => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), m = S / 2, T = Math.PI * 2;
    g.translate(m, m); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    const circ = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, T); g.stroke(); };
    const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    const spin = (n, f, o = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(o + i / n * T); f(i); g.restore(); } };
    const L = g.createRadialGradient(0, 0, 90, 0, 0, 250); L.addColorStop(0, '#fff0'); L.addColorStop(0.82, '#ffffff1a'); L.addColorStop(1, '#fff0'); g.fillStyle = L; g.fillRect(-m, -m, S, S); g.fillStyle = '#fff'; // quầng nhạt sát vòng ngoài
    circ(243, 7); circ(230, 2); circ(176, 4); circ(168, 1.5);
    spin(72, i => line(i % 6 ? 2 : 5, [0, -230], [0, i % 6 ? -223 : -216]));
    // tám quẻ ở vành giữa
    const Q = [7, 3, 5, 1, 0, 4, 2, 6];
    spin(8, i => { for (let j = 0; j < 3; j++) { const y = -187 - j * 11; if (Q[i] >> j & 1) line(6, [-19, y], [19, y]); else { line(6, [-19, y], [-6, y]); line(6, [6, y], [19, y]); } } });
    spin(8, () => { g.beginPath(); g.moveTo(0, -210); g.lineTo(5, -199); g.lineTo(0, -188); g.lineTo(-5, -199); g.fill(); }, T / 16);
    if (kind === 1) { // lôi: sao chớp gãy khúc
      spin(6, () => { line(5, [0, -164], [-17, -112], [9, -104], [-9, -52]); line(2, [9, -104], [34, -84], [28, -66]); }); circ(48, 5); spin(3, () => line(3, [0, -44], [38, 22]));
    } else if (kind === 2) { // băng: bông tuyết sáu cánh
      spin(6, () => { line(5, [0, 0], [0, -160]); for (const [y, l] of [[-60, 24], [-95, 34], [-128, 20]]) line(4, [-l, y - l * 0.62], [0, y], [l, y - l * 0.62]); }); spin(6, () => line(3, [0, -46], [40, -23])); spin(6, () => line(2, [-26, -150], [0, -112], [26, -150]), T / 12);
    } else if (kind === 3) { // hỏa: hai lớp cánh lửa uốn
      const fl = (r, h, w) => { g.beginPath(); g.moveTo(-w, -r); g.bezierCurveTo(-w * 1.3, -r - h * 0.5, w * 0.5, -r - h * 0.55, w * 0.1, -r - h); g.bezierCurveTo(w * 1.5, -r - h * 0.6, w * 1.4, -r - h * 0.2, w, -r); g.stroke(); };
      g.lineWidth = 5; spin(8, () => fl(78, 84, 24)); g.lineWidth = 3; spin(8, () => fl(52, 46, 14), T / 16); circ(74, 2); circ(46, 5); spin(3, () => line(3, [0, -42], [36, 21]));
    } else if (kind === 4) { // phong: luồng xoáy
      spin(6, () => { for (const [a, w] of [[0, 5], [0.17, 2.5]]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26, r = 30 + 132 * k, t = a + k * 2.1; i ? g.lineTo(Math.cos(t) * r, Math.sin(t) * r) : g.moveTo(Math.cos(t) * r, Math.sin(t) * r); } g.stroke(); } }); circ(28, 4);
    } else { // kiếm: tám lưỡi kiếm chĩa ra trên nền sao tám cánh
      for (const o of [0, T / 8]) { g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 4; i++) { const a = o + i / 4 * T; g.lineTo(Math.cos(a) * 166, Math.sin(a) * 166); } g.closePath(); g.stroke(); }
      spin(8, i => { const l = i % 2 ? 122 : 158; g.beginPath(); g.moveTo(0, -l); g.lineTo(8, -l + 22); g.lineTo(6, -66); g.lineTo(-6, -66); g.lineTo(-8, -l + 22); g.closePath(); g.lineWidth = 3; g.stroke(); line(2, [0, -l + 16], [0, -70]); line(6, [-16, -62], [16, -62]); line(5, [0, -60], [0, -44]); }); circ(38, 4); circ(28, 2);
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
  });
}
export function sigilMesh(col, size = 4, kind = kindOf(col)) {
  // hiện ra từ tâm lan tới viền, lúc tan thì thu về
  const m = new THREE.Mesh(once('sigG', () => new THREE.PlaneGeometry(1, 1)), pooled('sigil', () => cover(new THREE.MeshBasicMaterial({ map: sigilTex(), ...GLOW }), 0.6, 'sig', 'gl_FragColor.a *= smoothstep(0.0, 0.12, opacity * 4.0 - length(vMapUv - 0.5) * 2.0);'), k => { k.map = sigilTex(rich() ? kind : 0); k.color.set(col); deep(k.color).multiplyScalar(FXK * 0.75); k.opacity = 0; }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(size * 2);
  return m;
}

// bong bóng hộ thể: sáng ở viền theo fresnel, gợn sóng chạy
export function shieldMat(col) {
  return pooled('shield', () => new THREE.ShaderMaterial({
    ...GLOW,
    uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 }, uOp: { value: 1 }, uDet: U.uDet },
    vertexShader: 'varying vec3 n; varying vec3 vd; varying vec3 lp; void main(){ lp = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); vd = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uOp, uDet; varying vec3 n; varying vec3 vd; varying vec3 lp; ${DEEP}
      void main(){ float f = pow(1.0 - abs(dot(n, vd)), 2.2);
        float band = smoothstep(0.85, 1.0, sin(lp.y * 9.0 - uT * 5.0)) * 0.35;
        float a = (f * 0.9 + band * (0.3 + f) + 0.04) * uOp; vec3 c = vkDeep(uC) * 1.9;
        if (uDet > 0.0) { // vảy linh quang xếp lớp, từng đợt sáng chạy từ chân lên đỉnh
          vec3 q = normalize(lp); vec2 u = vec2(atan(q.z, q.x) * 2.2282, q.y * 5.0); float w = smoothstep(0.97, 0.7, abs(q.y));
          float d = 9.0, id = 0.0; for (int j = 0; j < 2; j++) { float r = floor(u.y) + float(j); vec2 o = vec2(fract(u.x + mod(r, 2.0) * 0.5) - 0.5, (u.y - r) * 0.62 + 0.12); float l = length(o); if (l < 0.62 && d > 8.0) { d = l; id = r; } }
          float rim = smoothstep(0.46, 0.6, d) * step(d, 8.0) * w, run = pow(0.5 + 0.5 * sin(q.y * 4.0 - uT * 4.0), 6.0), sw = step(0.001, uT) * exp(-uT * 5.0) * smoothstep(0.22, 0.0, abs(q.y + 1.0 - uT * 7.0));
          a = (f * 1.05 + rim * (0.16 + 0.5 * run + 0.35 * f) + run * 0.07 + 0.03 + sw * (0.35 + rim)) * uOp; c = mix(c, uC * 1.2 + 1.5, clamp(f * f * 0.8 + rim * run * 0.6 + sw, 0.0, 1.0));
        }
        a = min(a, 1.0); gl_FragColor = vec4(c * a, a * 0.55); }`,
  }), m => { m.uniforms.uC.value.set(col); m.uniforms.uT.value = 0; m.uniforms.uOp.value = 1; });
}

// lưới gộp màu theo đỉnh (rgb + độ đậm) cho sét, phi kiếm, hỏa châm, hỏa long: mỗi thứ một lệnh vẽ, chung một vật liệu
const vMat = () => pooled('fs', () => cover(new THREE.MeshBasicMaterial({ vertexColors: true, ...GLOW, side: THREE.DoubleSide, forceSinglePass: true }), 0.8, 'v'), m => { m.color.set(0xffffff); m.opacity = 1; });
class Build {
  constructor() { this.p = []; this.c = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, c, a = 1) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b, a); return this.n - 1; }
  // dải nhiều cột: rows[i] = mảng các đỉnh [x, y, z, màu, độ đậm]
  strip(rows) { const b = this.n, w = rows[0].length; for (const r of rows) for (const q of r) this.v(...q); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = b + i * w + j; this.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
  // ghép một hình có sẵn; f(x, y, z) trả [màu, độ đậm]
  geo(g, f) { const P = g.attributes.position, b = this.n; for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), ...f(P.getX(i), P.getY(i), P.getZ(i))); for (let i = 0, I = g.index, n = I ? I.count : P.count; i < n; i++) this.i.push(b + (I ? I.getX(i) : i)); g.dispose(); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); return g; }
}
export const hue = (col, k = 1, d = true) => { const c = new THREE.Color(col); return (d ? deep(c) : c).multiplyScalar(k); };
const HOT = new THREE.Color(3, 3, 3);

// tia sét: hai dải chéo nhau nên nhìn từ hướng nào cũng thấy bề dày. Bậc Vừa và Cao có lõi trắng, quầng mềm và nhánh con
export function boltMesh(pts, col, w = 0.09) {
  const B = new Build(), body = hue(col, 2), core = HOT.clone().lerp(body, 0.15), R = rich();
  const run = (P, w0, halo) => {
    const n = P.length; for (const [dx, dy, dz] of [[1, 0, 0], [0, 0.7, 0.7]]) B.strip(P.map((p, i) => {
      const k = w0 * (1 - 0.5 * i / (n - 1)), at = (q, c, a) => [p.x + dx * k * q, p.y + dy * k * q, p.z + dz * k * q, c, a];
      return halo ? [at(-halo, body, 0), at(-0.9, body, 0.6), at(0, core, 1), at(0.9, body, 0.6), at(halo, body, 0)] : [at(-1, core, 1), at(1, core, 1)];
    }));
  };
  run(pts, w, R ? 4.5 : 0);
  if (R && pts.length > 4) for (let b = 0; b < 3; b++) { // nhánh con tách khỏi thân rồi chúc theo hướng đánh
    const i = 1 + Math.floor(Math.random() * (pts.length - 3)), a = pts[i], d = pts[i + 1].clone().sub(a), l = d.length(), P = [a.clone()]; let q = a.clone(); const side = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).normalize().multiplyScalar(l * 0.7);
    for (let j = 1; j < 4; j++) { q = q.clone().addScaledVector(d, 0.42).addScaledVector(side, 0.55); q.x += (Math.random() - 0.5) * l * 0.35; q.z += (Math.random() - 0.5) * l * 0.35; P.push(q); } run(P, w * 0.5, 4);
  }
  return new THREE.Mesh(B.done(), vMat());
}

// phi kiếm: lưỡi vát có sống, chắn tay cong, chuôi và vệt sáng, gộp thành một lưới (một lệnh vẽ)
const swordGeo = (col, R) => once('fs' + col + R, () => {
  const B = new Build(), body = hue(col, 1.45), dark = hue(col, 1.05), core = HOT.clone().lerp(body, 0.35), edge = HOT.clone().lerp(body, 0.12);
  // lưỡi: mặt cắt hình thoi, thuôn dần rồi nhọn
  const st = R ? [[0, 0.055], [0.1, 0.082], [0.9, 0.066], [1.28, 0.07], [1.5, 0]] : [[0, 0.075], [1.25, 0.065], [1.5, 0]];
  if (!R) B.strip(st.map(([y, w]) => [[-w, y, 0, edge], [0, y, w * 0.32, core], [w, y, 0, edge], [0, y, -w * 0.32, core], [-w, y, 0, edge]]));
  else for (const z of [1, -1]) B.strip(st.map(([y, w]) => [[-w, y, 0, HOT], [-w * 0.72, y, w * 0.12 * z, body], [-0.001, y, w * 0.32 * z, body], [0.001, y, w * 0.32 * z, dark], [w * 0.72, y, w * 0.12 * z, dark], [w, y, 0, edge]])); // một bên sáng một bên tối cho rõ sống kiếm
  if (R) { // rãnh sáng dọc sống kiếm, quầng quanh lưỡi, chắn tay cánh én, ngọc và chuôi
    for (const z of [0.029, -0.029]) B.strip([[-0.012, 0.08], [-0.011, 1.05], [0, 1.2]].map(([x, y]) => [[x, y, z, HOT], [-x, y, z, HOT]]));
    for (const r of [0, 1]) B.strip([[-0.12, 0], [0.1, 0.5], [1.25, 0.42], [1.72, 0]].map(([y, a]) => [-0.26, 0, 0.26].map(x => r ? [0, y, x, body, x ? 0 : a] : [x, y, 0, body, x ? 0 : a])));
    for (const s of [-1, 1]) B.strip([[0, 0.055, -0.05, 0.045], [0.1, 0.03, -0.05, 0.035], [0.2, 0.07, 0.01, 0.022], [0.27, 0.17, 0.15, 0.004]].map(([x, u, d, z]) => [[x * s, u, 0, edge], [x * s, (u + d) / 2, z, body], [x * s, d, 0, dark], [x * s, (u + d) / 2, -z, body], [x * s, u, 0, edge]]));
    B.geo(new THREE.OctahedronGeometry(0.055, 0), () => [HOT, 1]); B.geo(new THREE.CylinderGeometry(0.026, 0.03, 0.26, 6, 1, true).translate(0, -0.18, 0), () => [dark, 1]); B.geo(new THREE.OctahedronGeometry(0.05, 0).translate(0, -0.34, 0), () => [body, 1]);
  } else { B.geo(new THREE.BoxGeometry(0.4, 0.07, 0.08).translate(0, -0.02, 0), () => [body, 1]); B.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 4, 1, true).translate(0, -0.2, 0), () => [body, 1]); }
  // vệt sáng: hai mặt phẳng chéo, mờ dần lên trên (sau khi lật kiếm, "trên" là phía chuôi)
  const T = R ? [[-0.3, 0.2, 0.75], [-1.1, 0.15, 0.4], [-2.2, 0.09, 0.14], [-3.5, 0.02, 0]] : [[-0.3, 0.17, 0.5], [-1.6, 0.17, 0.25], [-3.5, 0.17, 0]];
  for (const r of [0, 1]) B.strip(T.map(([y, w, a]) => (R ? [-1, 0, 1] : [-1, 1]).map(s => { const q = s * w, al = R && s ? 0 : a; return r ? [0, y, q, body, al] : [q, y, 0, body, al]; })));
  return B.done();
});
export function flyingSword(col) {
  const m = new THREE.Mesh(swordGeo(col, rich()), vMat());
  m.userData.col = col;
  return m;
}

// hỏa châm: ngọn lửa nhọn bay tới, đuôi xoè ba cánh xoắn. Một lệnh vẽ (trước đây là hai)
export const fireNeedle = () => new THREE.Mesh(once('needle' + rich(), () => {
  const B = new Build(), R = rich(), red = hue(0xff4a18, 1.2), org = hue(0xff8a3a, 1.4), yel = new THREE.Color(2.6, 1.7, 0.55), f = (x, y, z) => { const k = Math.max(0, Math.min(1, (z + 1.4) / 2.8)); return [red.clone().lerp(org, k), 0.1 + 0.55 * k]; };
  B.geo(new THREE.ConeGeometry(0.22, 1.8, 6, 1, true).rotateX(Math.PI / 2), () => [yel, 1]);
  if (!R) B.geo(new THREE.ConeGeometry(0.62, 2.8, 8, 1, true).rotateX(Math.PI / 2), f);
  else {
    B.geo(new THREE.LatheGeometry([[0, 1.5], [0.2, 0.95], [0.38, 0.3], [0.34, -0.4], [0.2, -1.2], [0.05, -2]].map(v => new THREE.Vector2(...v)), 9).rotateX(Math.PI / 2), (x, y, z) => { const k = Math.max(0, Math.min(1, (z + 2) / 3.2)); return [red.clone().lerp(org, k), 0.6 * k]; });
    for (let j = 0; j < 3; j++) B.strip(Array.from({ length: 9 }, (_, i) => { const k = i / 8, a = j * 2.094 + k * 3.6, r0 = 0.12 + 0.2 * Math.sin(k * 3.14), r1 = r0 + 0.5 * Math.sin(Math.min(1, k * 1.25) * 3.14), z = 1.1 - 3.6 * k, al = 1 - k; return [[Math.cos(a) * r0, Math.sin(a) * r0, z, yel, al], [Math.cos(a + 0.3) * r1, Math.sin(a + 0.3) * r1, z - 0.25, red, 0]]; }));
  }
  return B.done();
}), vMat());

// hỏa long cho tuyệt kỹ Hỏa: đầu có sừng, râu, hàm há; thân uốn sóng, bờm lửa, mờ dần về đuôi. Đầu ở gốc toạ độ, mũi hướng +z
export const fireDragon = () => new THREE.Mesh(once('dragon', () => {
  const B = new Build(), red = hue(0xff3a12, 0.95), org = hue(0xff7a2a, 1.25), yel = new THREE.Color(1.7, 1.05, 0.28), dk = hue(0xc02808, 0.6), V = THREE.Vector3, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const N = 30, path = k => new V(Math.sin(k * 8.5) * 0.75 * sm(0, 0.25, k), Math.sin(k * 6.5 + 0.6) * 0.45 * sm(0, 0.3, k), -0.25 - k * 7), rad = k => (0.34 + 0.12 * Math.sin(Math.min(1, k * 4) * 3.14)) * (1 - k * 0.92);
  B.strip(Array.from({ length: N + 1 }, (_, i) => { const k = i / N, p = path(k), r = rad(k), al = 1 - sm(0.45, 1, k); return Array.from({ length: 9 }, (_, j) => { const a = j / 8 * 6.2832, s = Math.sin(a); return [p.x + Math.cos(a) * r, p.y + s * r, p.z, (s < -0.4 ? yel : s > 0.5 ? dk : i % 2 ? org : red), al]; }); }));
  for (const [c, h, a0] of [[yel, 0.35, 0.9], [org, 0.8, 0.6]]) B.strip(Array.from({ length: N * 2 + 1 }, (_, i) => { const k = i / N / 2, p = path(k), r = rad(k), al = a0 * (1 - sm(0.5, 1, k)); return [[p.x, p.y + r * 0.8, p.z, c, al], [p.x + (i % 2 ? 0.08 : -0.08), p.y + r + h * (i % 2 ? 1 : 0.35) * (1 - k * 0.7), p.z - 0.3, red, 0]]; }));
  const box = (w, h, l, x, y, z, rx, c0, c1, tw = 0.6) => { const g = new THREE.BoxGeometry(w, h, l), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0) { P.setX(i, P.getX(i) * tw); P.setY(i, P.getY(i) * 0.7); } g.rotateX(rx).translate(x, y, z); B.geo(g, (X, Y) => [Y > y ? c0 : c1, 1]); };
  box(0.86, 0.6, 0.8, 0, 0.1, 0.1, 0, org, red, 0.8); box(0.62, 0.32, 0.95, 0, 0.14, 0.88, -0.08, org, yel, 0.7); box(0.52, 0.16, 0.9, 0, -0.3, 0.72, 0.42, red, yel, 0.6); B.geo(new THREE.OctahedronGeometry(0.16, 0).translate(0, 0.3, 1.32), () => [org, 1]);
  const horn = (P, w, c0, c1) => B.strip(P.map(([x, y, z], i) => { const r = w * (1 - i / (P.length - 1)), k = i / (P.length - 1), c = c0.clone().lerp(c1, k); return [[x - r, y, z, c], [x, y + r, z, c], [x + r, y, z, c], [x, y - r, z, c], [x - r, y, z, c]]; }));
  for (const s of [-1, 1]) {
    horn([[0.24 * s, 0.36, 0], [0.42 * s, 0.72, -0.35], [0.5 * s, 0.86, -0.85], [0.42 * s, 1.15, -1.25]], 0.1, org, yel); horn([[0.42 * s, 0.72, -0.35], [0.66 * s, 0.98, -0.4], [0.74 * s, 1.2, -0.62]], 0.06, org, yel); // sừng hai nhánh
    horn([[0.26 * s, 0.12, 1.2], [0.75 * s, 0.25, 1.15], [1.1 * s, 0.05, 0.5], [1.25 * s, 0.3, -0.4], [1.05 * s, 0.2, -1.3]], 0.045, yel, org); // râu
    B.geo(new THREE.OctahedronGeometry(0.11, 0).scale(0.7, 0.7, 1.3).translate(0.36 * s, 0.32, 0.42), () => [HOT, 1]);
    for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.5; B.strip([[[0.4 * s, 0.4 - i * 0.22, -0.05, org], [0.4 * s, 0.2 - i * 0.22, -0.05, red]], [[(0.55 + Math.sin(a) * 0.3) * s, 0.5 - i * 0.24, -0.6, org, 0.8], [(0.5 + Math.sin(a) * 0.3) * s, 0.3 - i * 0.24, -0.6, red, 0.5]], [[(0.6 + Math.sin(a) * 0.5) * s, 0.75 - i * 0.3, -1.25, red, 0], [(0.6 + Math.sin(a) * 0.5) * s, 0.72 - i * 0.3, -1.25, red, 0]]]); } // bờm má
    for (let i = 0; i < 3; i++) B.geo(new THREE.ConeGeometry(0.04, 0.17, 4).rotateX(Math.PI).translate(0.2 * s, -0.06, 0.75 + i * 0.22), () => [HOT, 1]); // răng
  }
  return B.done();
}), vMat());

// cầu năng lượng: lõi nóng, tia điện hoặc lưỡi lửa cuộn trên mặt (bậc Vừa và Cao)
export function plasmaMat(col) {
  return pooled('plasma', () => new THREE.ShaderMaterial({
    ...GLOW, uniforms: { uC: { value: new THREE.Color() }, uTime: U.uTime },
    vertexShader: 'varying vec3 n, vd, lp; void main(){ lp = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); vd = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uC; uniform float uTime; varying vec3 n, vd, lp; ${NOISE} ${DEEP}
      void main(){ float f = max(dot(normalize(n), normalize(vd)), 0.0); vec3 q = normalize(lp) * 3.0; float t = uTime * 4.0;
        float a1 = vkNoise(q.xy * 1.6 + vec2(t, q.z)), a2 = vkNoise(q.yz * 1.9 - vec2(t * 0.8, q.x)), ridge = smoothstep(0.13, 0.0, abs(a1 - a2));
        float a = clamp(pow(f, 2.2) * 0.75 + ridge * f * 0.9, 0.0, 1.0); gl_FragColor = vec4(mix(vkDeep(uC) * 2.0, vec3(3.0), clamp(ridge * 0.7 + pow(f, 6.0) * 0.6, 0.0, 1.0)) * a, a * 0.75); }`,
  }), m => { m.uniforms.uC.value.set(col); });
}

// sóng xung kích và mặt đất nhuộm hệ (bậc Vừa và Cao). Một đĩa phẳng, hoa văn theo hệ: kiếm rạch, sét rạn, băng gai, lửa liếm, gió xoáy
export function shockMesh(col, kind = kindOf(col), fill = 0) {
  const m = new THREE.Mesh(once('shockG', () => { const g = new THREE.RingGeometry(0.12, 1, 40, 1); g.rotateX(-Math.PI / 2); return g; }), pooled('shock', () => new THREE.ShaderMaterial({
    ...GLOW, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { uC: { value: new THREE.Color() }, uK: { value: 0 }, uOp: { value: 1 }, uE: { value: 0 }, uF: { value: 0 }, uS: { value: 0 }, uTime: U.uTime },
    vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uK, uOp, uE, uF, uS, uTime; varying vec2 v; ${NOISE} ${DEEP}
      void main(){ float r = length(v), an = atan(v.y, v.x) / 6.28319 + 0.5, p = 0.0, hot = 0.0, lim = 0.95; vec2 q = v * 5.0 + uS;
        if (uE < 0.5) { float id = floor(an * 46.0), h = vkHash(vec2(id, uS)); p = smoothstep(0.5, 0.1, abs(fract(an * 46.0) - 0.5) / max(r, 0.2)) * step(0.45, h) * smoothstep(0.95 - h * 0.6, 0.95, r); }
        else if (uE < 1.5) { float a = vkNoise(q * 1.3), b = vkNoise(q * 1.3 + 9.0 + floor(uTime * 14.0)); p = smoothstep(0.07, 0.0, abs(a - 0.35 - b * 0.3)); hot = p * 0.7; p *= smoothstep(0.05, 0.6, r); }
        else if (uE < 2.5) { float id = floor(an * 38.0), h = vkHash(vec2(id, uS)), w = abs(fract(an * 38.0) - 0.5) * 2.0; lim = 0.72 + 0.23 * h * (1.0 - w); p = (1.0 - w) * smoothstep(0.3, 0.9, r) * 0.7 + smoothstep(0.06, 0.0, abs(vkNoise(q * 1.7) - 0.5)) * 0.35; }
        else if (uE < 3.5) { float n = vkNoise(vec2(an * 34.0, r * 5.0 - uTime * 5.0) + uS) * 0.6 + vkNoise(q * 1.5 - uTime * 2.0) * 0.4; lim = 0.72 + 0.26 * n; p = smoothstep(0.4, 0.75, n); hot = smoothstep(0.62, 0.8, n) * 0.35; }
        else { float s = fract(an * 7.0 + r * 1.6 - uTime * 1.7); p = smoothstep(0.0, 0.5, s) * smoothstep(1.0, 0.75, s) * smoothstep(0.2, 0.7, r); }
        float front = smoothstep(lim, lim - 0.03, r) * smoothstep(lim - 0.13 + 0.07 * uK, lim - 0.02, r), tail = smoothstep(lim, lim - 0.04, r) * smoothstep(0.15 + 0.5 * uK, 0.95, r);
        float a = mix(front * 0.95 + tail * (0.04 + 0.6 * p), smoothstep(lim, lim - 0.12, r) * (uE > 3.5 ? 0.5 * p * p * p * p * p * p : 0.1 + 0.6 * p) * smoothstep(0.12, 0.3, r) + front * 0.35, uF) * uOp;
        vec3 c = mix(vkDeep(uC) * 1.7, uE > 2.5 && uE < 3.5 ? vec3(3.0, 1.9, 0.6) : vec3(2.7), clamp(front * front * (1.0 - uF) * 0.6 + hot, 0.0, 1.0));
        gl_FragColor = vec4(c * a, a * 0.6); }`,
  }), k => { const N = k.uniforms; N.uC.value.set(col); N.uE.value = kind; N.uF.value = fill; N.uK.value = 0; N.uOp.value = 1; N.uS.value = Math.floor(Math.random() * 40); }));
  return m;
}

// vệt kiếm của đòn chém: thay lớp Trail cũ trong game.js, cùng số đỉnh, cùng một lệnh vẽ
export class Trail {
  constructor(scene, n = 14) {
    this.n = n; this.pts = [];
    const g = this.g = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array(n * 6); this.a = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('ek', new THREE.BufferAttribute(this.a, 2));
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      ...GLOW, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { col: { value: new THREE.Color(0x9fdcff) }, uDet: U.uDet, uTime: U.uTime },
      vertexShader: 'attribute vec2 ek; varying vec2 v; void main(){ v = ek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 col; uniform float uDet, uTime; varying vec2 v; ${NOISE} ${DEEP}
        void main(){ float e = v.x, f = v.y, a = mix(0.05, 0.85, e) * f; vec3 c = mix(vkDeep(col) * 1.7, vec3(2.4), smoothstep(0.55, 0.85, a));
          if (uDet > 0.0) { float n = vkNoise(vec2(f * 5.0 + uTime * 6.0, e * 16.0)); a = (e * e * (0.4 + 0.9 * n) + smoothstep(0.82, 0.95, e) * 0.5) * smoothstep(0.0, 0.35, f - (1.0 - n) * 0.3 * (1.0 - f)); c = mix(vkDeep(col) * 1.6, vec3(2.8), smoothstep(0.8, 0.96, e) * f); }
          a = min(a, 1.0); gl_FragColor = vec4(c * a, a * 0.65); }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  update(active, base, tip) {
    if (active && this.pts.length && this.pts[0][1].distanceTo(tip) > 3) this.pts.length = 0; // dịch chuyển tức thời: cắt vệt, không kéo thành mảng lớn
    if (active) { this.pts.unshift([base.clone(), tip.clone()]); if (this.pts.length > this.n) this.pts.pop(); }
    else if (this.pts.length) { this.pts.pop(); if (this.pts.length) this.pts.pop(); }
    const m = this.pts.length; this.mesh.visible = m > 1; if (m < 2) return;
    for (let i = 0; i < m; i++) { const [b, t] = this.pts[i], f = 1 - i / m; this.p.set([b.x, b.y, b.z, t.x, t.y, t.z], i * 6); this.a.set([0, f, 1, f], i * 4); }
    this.g.setDrawRange(0, (m - 1) * 6); this.g.attributes.position.needsUpdate = true; this.g.attributes.ek.needsUpdate = true;
  }
}

// ---------- hình lực: lóe nổ, vết đất, tường sóng, mảnh văng, cột khí, đuôi phóng ----------
// Chỉ bậc Vừa và Cao dùng (người gọi tự kiểm rich()). Mỗi món một lệnh vẽ, chạy theo uK từ 0 tới 1. kind: 0 kiếm, 1 lôi, 2 băng, 3 hỏa, 4 phong, 5 hơi nước
const lucU = () => ({ uC: { value: new THREE.Color() }, uK: { value: 0 }, uOp: { value: 1 }, uE: { value: 0 }, uS: { value: 0 }, uH: { value: 99 }, uTime: U.uTime });
const lucMat = (key, vert, frag, o = GLOW) => (col, kind = kindOf(col)) => pooled(key, () => new THREE.ShaderMaterial({ ...o, side: THREE.DoubleSide, forceSinglePass: true, uniforms: lucU(), vertexShader: vert, fragmentShader: `uniform vec3 uC; uniform float uK, uOp, uE, uS, uH, uTime; ${NOISE} ${DEEP} ${frag}` }), m => { const N = m.uniforms; N.uC.value.set(col); N.uE.value = kind; N.uK.value = 0; N.uOp.value = 1; N.uH.value = 99; N.uS.value = Math.floor(Math.random() * 60); });
// mép vật thể sát ống kính thì mờ đi, để hiệu ứng to không phủ kín màn hình
const NEAR = 'smoothstep(1.5, 4.5, vZ)';

// lóe nổ quay mặt về máy quay: nhân sáng tắt rất nhanh, thân bung ra theo hệ rồi tan
const loeMat = lucMat('loe', 'uniform float uS; varying vec2 v; varying float vY; void main(){ v = position.xy; float s = length(modelMatrix[0].xyz), c = cos(uS), n = sin(uS); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 o = mat2(c, n, -n, c) * position.xy * s; vY = o.y; mv.xy += o; mv.z += min(s * 0.35, 0.9); gl_Position = projectionMatrix * mv; }',
  `varying vec2 v; varying float vY; void main(){ float r = length(v), an = atan(v.y, v.x) / 6.28319 + 0.5, R = 1.0 - pow(1.0 - uK, 5.0), dead = smoothstep(0.35, 1.0, uK), a = 0.0, hot = 0.0; vec3 d = vkDeep(uC), c = d * 1.8; if (r > 1.0) discard;
    if (uE < 0.5) { float id = floor(an * 13.0), h = vkHash(vec2(id, uS)), w = abs(fract(an * 13.0) - 0.5) * r * 5.0; float L = R * (0.35 + 0.65 * h); a = smoothstep(0.22 * (1.0 - r / max(L, 0.01)) + 0.01, 0.0, w) * step(r, L) * smoothstep(dead * L, dead * L + 0.25, r); hot = a * 0.6; }
    else if (uE < 1.5) { float t = floor(uTime * 24.0), j = (vkNoise(vec2(r * 7.0, uS + t)) - 0.5) * 0.12 + (vkNoise(vec2(r * 19.0, uS - t)) - 0.5) * 0.05, q = (an + j) * 7.0, h = vkHash(vec2(mod(floor(q), 7.0), uS)), w = abs(fract(q) - 0.5) * r; float L = R * (0.5 + 0.5 * h); a = (smoothstep(0.045, 0.0, w) + smoothstep(0.2, 0.0, w) * 0.35) * smoothstep(L, L * 0.6, r) * (1.0 - dead); hot = smoothstep(0.04, 0.0, w); }
    else if (uE < 2.5) { float id = floor(an * 17.0), h = vkHash(vec2(id, uS)), w = abs(fract(an * 17.0) - 0.5) * 2.0, o = R * (0.45 + 0.55 * h), i = o - 0.42 * (1.0 - uK); a = step(w, 0.75 * (1.0 - smoothstep(i, o, r))) * smoothstep(i - 0.05, i + 0.06, r) * step(r, o) * (1.0 - dead) * 0.9; hot = step(0.0, fract(an * 17.0) - 0.5) * 0.45; }
    else if (uE < 3.5 || uE > 4.5) { vec2 q = v * 3.2 / (0.45 + R * 0.75) + uS; float n = vkNoise(q - v * uK * 2.0) * 0.55 + vkNoise(q * 2.3 + uTime) * 0.3 + vkNoise(q * 5.1) * 0.15, den = R * 0.8 - r + (n - 0.5) * 0.7 * (1.0 - r * 0.6); dead = smoothstep(0.18, 1.0, uK); a = smoothstep(0.02, 0.22, den) * smoothstep(dead * 1.05 - 0.15, dead * 1.05 + 0.08, n + 0.12); hot = smoothstep(0.55, 1.05, den + n * 0.5);
      if (uE < 4.0) { c = mix(vec3(0.42, 0.06, 0.02), vec3(1.35, 0.36, 0.04), smoothstep(0.1, 0.7, den + n * 0.35 - uK * 0.55)); hot *= smoothstep(0.5, 0.05, uK); } else { c = mix(uC * 0.75, vec3(1.15), den); a *= 0.5; hot *= 0.3; } }
    else { float s = fract(an * 3.0 - r * 1.5 + uK * 0.8), n = vkNoise(vec2(an * 24.0 - r * 12.0, r * 9.0 + uS)); a = smoothstep(0.0, 0.55, s) * smoothstep(1.0, 0.9, s) * smoothstep(R, R * 0.75, r) * smoothstep(R * 0.25, R * 0.6, r) * smoothstep(dead - 0.1, dead + 0.15, n) * 0.85; hot = smoothstep(0.75, 0.95, s) * 0.5; }
    float core = exp(-r * r * 26.0) * max(0.0, 1.0 - uK * 6.0) * 0.8 * (uE > 4.5 ? 0.2 : 1.0); a = clamp(a + core, 0.0, 1.0) * uOp * smoothstep(-uH, 0.7 - uH, vY); c = mix(c, uE > 2.5 && uE < 3.5 ? vec3(1.9, 1.15, 0.3) : mix(uC, vec3(1.0), 0.5) * 2.0, clamp(hot + core, 0.0, 1.0)); gl_FragColor = vec4(c * a, a * 0.9); }`);
export const loeMesh = (col, kind) => { const m = new THREE.Mesh(once('quad2', () => new THREE.PlaneGeometry(2, 2)), loeMat(col, kind)); m.renderOrder = 6; return m; };

// vết trên đất: chỗ trúng đòn sạm xuống, khe nứt còn nóng rồi nguội dần. Vân tính theo mét nên kéo dài theo đường chém vẫn không méo
const vetMat = lucMat('vet', 'varying vec2 v, w; void main(){ v = position.xz; w = v * vec2(length(modelMatrix[0].xyz), length(modelMatrix[2].xyz)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  `varying vec2 v, w; void main(){ float r = length(v), n = vkNoise(w * 1.3 + uS), n2 = vkNoise(w * 3.7 - uS); float g = 1.35 * (1.0 - pow(1.0 - min(1.0, uK * 7.0), 3.0)), m = smoothstep(1.0, 0.45, r + (n - 0.5) * 0.7) * smoothstep(1.0, 0.86, r) * smoothstep(g, g - 0.3, r), heat = pow(1.0 - uK, 1.7), end = smoothstep(1.0, 0.65, uK);
    float cr = smoothstep(0.045, 0.0, abs(vkNoise(w * 1.7 + uS + n2 * 0.35) - 0.5)) * m, cr2 = smoothstep(0.1, 0.0, abs(vkNoise(w * 1.7 + uS + n2 * 0.35) - 0.5)) * m; vec3 c = vec3(0.0), d = vkDeep(uC); float a;
    if (uE < 0.5) { float k = 0.0, gl = 0.0, sc = min(1.0, 2.0 * r / max(length(w), 0.01)); for (int i = 0; i < 5; i++) { float f = float(i), t = vkHash(vec2(f, uS)) * 3.14159, o = (vkHash(vec2(uS, f)) - 0.5) * 0.7; vec2 e = vec2(cos(t), sin(t)); float q = abs(dot(v, e) - o), l = abs(dot(v, vec2(-e.y, e.x))), th = 0.026 * sc * smoothstep(0.9, 0.0, l); k = max(k, smoothstep(th, th * 0.4, q) * step(0.002, th)); gl = max(gl, smoothstep(th * 3.5 + 0.001, 0.0, q)); } float in1 = smoothstep(g, g - 0.2, r) * smoothstep(1.0, 0.8, r); a = k * 0.6 * in1; c = (d * 1.1 * gl + vec3(0.45) * k) * heat * in1; a = max(a, gl * heat * 0.4 * in1); }
    else if (uE < 1.5) { a = m * 0.22 + cr2 * 0.45; c = (uC * 2.2 * cr + d * cr2 * 0.9) * heat * (0.65 + 0.35 * step(0.4, vkHash(vec2(floor(uTime * 20.0), uS)))); }
    else if (uE < 2.5) { float f = smoothstep(0.35, 0.8, n2) * 0.45 + 0.3; a = m * f + cr * 0.3; c = mix(d * 0.55, vec3(0.6, 0.82, 0.95), smoothstep(0.35, 0.85, n2)) * m * f + vec3(0.45, 0.85, 1.1) * cr * (0.25 + heat * 0.7); }
    else if (uE < 3.5) { a = m * (0.55 + 0.25 * n2) + cr * 0.2; c = vec3(2.6, 0.75, 0.1) * cr * (heat + 0.15) + vec3(1.0, 0.16, 0.02) * cr2 * heat + vec3(0.03, 0.015, 0.01) * m; }
    else { float an = atan(v.y, v.x) / 6.28319, s = fract(an * 5.0 + r * 1.4 + n * 0.25); a = smoothstep(0.55, 0.75, s) * smoothstep(1.0, 0.85, s) * m * smoothstep(0.1, 0.35, r) * 0.4; c = d * a * heat * 2.0; }
    gl_FragColor = vec4(c * end * uOp, clamp(a, 0.0, 0.8) * end * uOp); }`);
export const vetMesh = (col, kind) => { const m = new THREE.Mesh(once('quadG', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), vetMat(col, kind)); m.renderOrder = 1; return m; };

// tường sóng: vòng đứng quét ra ngoài, mép trên rách theo hệ
const tuongMat = lucMat('tuong', 'varying vec2 v; varying float vZ; void main(){ v = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
  `varying vec2 v; varying float vZ; void main(){ float x = v.x * 64.0, y = v.y, h, p = 1.0, hot = 0.0; vec3 d = vkDeep(uC), c = d * 1.6;
    float n = vkNoise(vec2(mod(x * 0.5, 32.0) + uS, y * 2.5 - uTime * 4.0)), n2 = vkNoise(vec2(x * 1.5, y * 5.0 - uTime * 7.0 + uS));
    if (uE < 0.5) { float id = floor(x * 1.5), q = vkHash(vec2(id, uS)); h = 0.25 + 0.75 * q * q; p = smoothstep(0.5, 0.15, abs(fract(x * 1.5) - 0.5)); }
    else if (uE < 1.5) { h = 0.3 + 0.7 * n; float f = abs(vkNoise(vec2(x * 0.8, floor(uTime * 20.0) + uS)) - y * 1.3); p = 0.2 + smoothstep(0.09, 0.0, f) * 1.6; hot = smoothstep(0.05, 0.0, f); }
    else if (uE < 2.5) { float q = x * 0.75, id = floor(q), w = abs(fract(q) - 0.5) * 2.0; h = (0.35 + 0.65 * vkHash(vec2(id, uS))) * (1.0 - w * 0.9); p = 0.55 + 0.45 * step(0.5, fract(q)); }
    else if (uE < 3.5) { h = 0.15 + 0.85 * n; p = 0.45 + n2 * 0.7; c = mix(vec3(2.2, 0.95, 0.18), vec3(1.0, 0.16, 0.02), smoothstep(0.0, 0.7, y / max(h, 0.1))); }
    else { float s = fract(x * 0.14 + y * 0.9 + n * 0.3); h = 0.5 + 0.5 * n; p = smoothstep(0.1, 0.55, s) * smoothstep(1.0, 0.7, s) * 1.1; }
    float foot = smoothstep(0.14, 0.0, y), a = (smoothstep(h, h * 0.55, y) * p * 0.75 + foot * 0.6) * (1.0 - uK * uK) * smoothstep(uK * 1.2 - 0.35, uK * 1.2, 1.05 - y + n2 * 0.2) * ${NEAR} * uOp; a = min(a, 1.0);
    c = mix(c, mix(uC, vec3(1.0), 0.6) * 2.2, clamp(foot * 0.6 + hot, 0.0, 1.0) * (1.0 - uK)); gl_FragColor = vec4(c * a, a * 0.7); }`);
export const tuongMesh = (col, kind) => { const m = new THREE.Mesh(once('tuongG', () => new THREE.CylinderGeometry(1.12, 1, 1, 48, 1, true).translate(0, 0.5, 0)), tuongMat(col, kind)); m.renderOrder = 5; return m; };

// cột khí của tuyệt kỹ: giữa đặc, mép tan, sợi sáng phóng ngược lên trời
const cotMat = lucMat('cot', 'varying vec2 v; varying float vF, vZ; void main(){ v = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; vF = abs(dot(normalize(normalMatrix * normal).xz, normalize(-mv.xyz).xz)); gl_Position = projectionMatrix * mv; }',
  `varying vec2 v; varying float vF, vZ; void main(){ float t = uTime * 3.0, y = v.y * 30.0, n = vkNoise(vec2(v.x * 26.0, y * 0.35 - t * 3.0 + uS)), l = vkNoise(vec2(v.x * 70.0 + uS, y * 0.12 - t * 1.4)), up = smoothstep(0.0, 1.0, uK * 9.0 - v.y);
    float a = (pow(vF, 2.5) * 0.16 + smoothstep(0.58, 0.95, l) * vF * 0.55 + smoothstep(0.6, 0.9, n) * vF * 0.2) * smoothstep(0.0, 2.6, y) * smoothstep(1.0, 0.45, v.y) * up * smoothstep(1.0, 0.5, uK) * ${NEAR} * uOp;
    vec3 c = mix(vkDeep(uC) * 1.7, mix(uC, vec3(1.0), 0.5) * 2.1, smoothstep(0.75, 1.0, l)); gl_FragColor = vec4(c * a, a * 0.7); }`);
export const cotMesh = (col, kind) => { const m = new THREE.Mesh(once('cotG', () => new THREE.CylinderGeometry(1, 1, 30, 24, 1, true).translate(0, 15, 0)), cotMat(col, kind)); m.renderOrder = 5; return m; };

// đuôi phóng: đầu ở gốc, đuôi kéo về -z dài 1. Hai mặt chéo nên hướng nào cũng thấy
const duoiMat = lucMat('duoi', 'attribute vec2 ek; varying vec2 v; void main(){ v = ek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  `varying vec2 v; void main(){ float y = v.y, x = abs(v.x), n = vkNoise(vec2(v.x * 5.0 + uS, y * 5.0 + uTime * 9.0)), l = vkNoise(vec2(v.x * 13.0 + uS, y * 2.2 + uTime * 6.0)), w = (1.0 - y * 0.8) * smoothstep(0.0, 0.06, y), hot;
    float a = smoothstep(w, w * 0.25, x + (n - 0.5) * 0.5 * y) * (0.3 + 0.8 * l) * smoothstep(1.0, 0.25, y + n * 0.25); hot = smoothstep(0.14 * w, 0.0, x) * (1.0 - y) * 0.8;
    if (uE > 0.5 && uE < 1.5) { float j = (vkNoise(vec2(y * 9.0, floor(uTime * 24.0) + uS)) - 0.5) * 0.9 * smoothstep(0.0, 0.2, y), q = abs(v.x - j); a = a * 0.35 + smoothstep(0.12, 0.0, q) * (1.0 - y); hot = smoothstep(0.08, 0.0, q); }
    a = clamp(a + hot * 0.4, 0.0, 1.0) * uOp * (1.0 - uK); vec3 c = uE > 2.5 && uE < 3.5 ? mix(vec3(1.1, 0.18, 0.02), vec3(2.2, 0.9, 0.16), l * (1.2 - y)) : vkDeep(uC) * 1.8; gl_FragColor = vec4(mix(c, mix(uC, vec3(1.0), 0.3) * 1.9, hot) * a, a * 0.8); }`);
export const duoiMesh = (col, kind) => { const m = new THREE.Mesh(once('duoiG', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0, -1, 1, 0, -1, 0, -1, 0, 0, 1, 0, 0, -1, -1, 0, 1, -1], 3)); g.setAttribute('ek', new THREE.Float32BufferAttribute([-1, 0, 1, 0, -1, 1, 1, 1, -1, 0, 1, 0, -1, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]); return g; }), duoiMat(col, kind)); m.renderOrder = 6; return m; };

// mảnh văng: hai chục mảnh bay theo đường ném rồi nằm lại, tính hết trong shader. uK ở đây là giây, uL là thời gian sống
const VANG = [[0x9a8468, 0x6d5a45], [0x5b4a78, 0xb996ff], [0x7cc8ee, 0xeafaff], [0x4a2c20, 0xff6a1e], [0x7fae86, 0xcdf5da]].map(p => p.map(c => new THREE.Color(c)));
export function vangMesh(col, kind = kindOf(col)) {
  const g = once('vangG', () => {
    const N = 20, P = [], D = [], Q = [], T = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const a = (i + r() * 0.8) / N * 6.2832, sp = 0.45 + 0.55 * r(), up = 0.55 + 0.45 * r(), sz = 0.035 + 0.085 * r() * r(), k = [0.6 + r(), 0.6 + r() * 1.6, 0.6 + r()]; for (const f of [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]) for (const j of f) { P.push(...T[j].map((v, m) => v * sz * k[m])); D.push(Math.cos(a) * sp, up, Math.sin(a) * sp); Q.push(i / N * 6.28, 6 + (i * 7 % 11)); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('dr', new THREE.Float32BufferAttribute(D, 3)); b.setAttribute('sd', new THREE.Float32BufferAttribute(Q, 2)); b.computeVertexNormals(); return b;
  });
  const m = new THREE.Mesh(g, pooled('vang', () => new THREE.ShaderMaterial({
    uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 0 }, uL: { value: 1 }, uV: { value: 6 }, uG: { value: 0 } },
    vertexShader: `attribute vec3 dr; attribute vec2 sd; uniform float uK, uL, uV; varying float vS, vM; void main(){ float vy = dr.y * uV, tl = vy / 9.0, t = min(uK, tl), s = min(1.0, uK * 14.0) * smoothstep(uL, uL * 0.7, uK), a = sd.x + t * sd.y, b = sd.x * 1.7 + t * sd.y * 0.6; mat3 R = mat3(cos(a), sin(a), 0.0, -sin(a), cos(a), 0.0, 0.0, 0.0, 1.0) * mat3(cos(b), 0.0, -sin(b), 0.0, 1.0, 0.0, sin(b), 0.0, cos(b));
      vec3 n = R * normal; vS = 0.62 + 0.38 * step(0.1, dot(n, vec3(0.4, 0.8, 0.45))); vM = fract(sd.x * 3.7); gl_Position = projectionMatrix * modelViewMatrix * vec4(R * position * s + vec3(dr.x * uV * t * 0.8, 0.06 + max(0.0, vy * t - 9.0 * t * t), dr.z * uV * t * 0.8), 1.0); }`,
    fragmentShader: 'uniform vec3 uA, uB; uniform float uK, uL, uG; varying float vS, vM; void main(){ float k = step(0.55, vM); vec3 c = mix(uA, uB * (1.0 + uG * max(0.0, 1.0 - uK / uL * 1.6)), k); gl_FragColor = vec4(c * vS, 1.0); }',
  }), k => { const N = k.uniforms, V = VANG[kind] || VANG[0]; N.uA.value.copy(V[0]); N.uB.value.copy(V[1]); N.uK.value = 0; N.uG.value = kind === 1 || kind === 3 ? 1.6 : 0.2; }));
  m.rotation.y = Math.random() * 6.28; m.frustumCulled = false; return m;
}

export function setOpacity(obj, k) {
  obj.traverse(m => {
    const mt = m.material; if (!mt) return;
    if (mt.uniforms?.uOp) mt.uniforms.uOp.value = k;
    else { if (mt.userData.op0 === undefined) mt.userData.op0 = mt.opacity; mt.opacity = mt.userData.op0 * k; }
  });
}

// ---------- dấu cảnh báo ôm theo mặt đất ----------
const warnMat = (col, frag, op = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(col) }, uK: { value: 0 }, uOp: { value: op }, uT: { value: 0 }, uL: { value: 1 } },
  vertexShader: 'attribute vec2 rk; varying vec2 v; void main(){ v = rk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uC; uniform float uK, uOp, uT, uL; varying vec2 v; void main(){ float a; vec3 c = uC; ${frag} a = min(a * uOp, 1.6); gl_FragColor = vec4(c * a * 1.5, min(a * 0.9, 1.0)); }`,
});
const warnPool = new Map();
// key: cùng loại thì cùng lưới đỉnh, nên cả hình lẫn vật liệu đều dùng lại được; free() trả về kho
// solid: sàn đấu sáng màu thì vẽ đè hẳn lên chứ không cộng sáng
function warnMesh(key, col, rk, idx, frag, solid) {
  if (solid) key += 's';
  let L = warnPool.get(key); if (!L) warnPool.set(key, L = []);
  let m = L.pop();
  if (!m) {
    const g = new THREE.BufferGeometry(); rk = rk(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rk.length / 2 * 3), 3)); g.setAttribute('rk', new THREE.Float32BufferAttribute(rk, 2)); g.setIndex(idx());
    const mat = warnMat(col, frag); mat.__keep = true; if (solid) mat.fragmentShader = mat.fragmentShader.replace('vec4(c * a * 1.5, min(a * 0.9, 1.0))', 'vec4(mix(c, uC, 0.8) * min(a, 1.0) * 0.95, min(a, 1.0))');
    m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2;
    m.userData.free = () => { if (m.__idle) return; m.__idle = true; if (L.length < 12) L.push(m); else { g.dispose(); mat.dispose(); } };
  }
  m.__idle = false; m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0);
  const U = m.material.uniforms; U.uC.value.set(col); U.uK.value = 0; U.uOp.value = 1; U.uT.value = 0; return m;
}
const lattice = (nu, nv) => { const I = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return I; };
// vòng tròn: viền sáng cố định, lòng đỏ lan dần ra tới viền là lúc đòn giáng xuống
export function warnDisc(col, gy, x, z, r, solid) {
  const NA = 44, NR = 7, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) o.push(j / NR, i / NA); return o; };
  const m = warnMesh('disc', col, rk, () => lattice(NA, NR), `float r = v.x, an = v.y * 6.2832; float e = smoothstep(0.93, 0.955, r) * smoothstep(1.0, 0.985, r); float f = (1.0 - smoothstep(uK - 0.015, uK, r)); float fr = smoothstep(uK - 0.16, uK, r) * f; float tick = step(0.86, r) * step(r, 0.93) * step(0.6, fract(v.y * 24.0 + uT * 0.35)); a = e * 0.95 + f * 0.2 + fr * 0.4 + 0.09 + tick * 0.35; c = mix(uC, vec3(1.0, 0.85, 0.6), (e + fr) * 0.35 * uK);`, solid), P = m.geometry.attributes.position;
  m.place = (x, z) => { m.position.set(x, 0, z); let k = 0; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const a = i / NA * 6.28319, q = j / NR * r, X = Math.sin(a) * q, Z = Math.cos(a) * q; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; m.place(x, z); return m;
}
// dải thẳng: mũi tên chạy dọc theo hướng đòn
export function warnLine(col, gy, x, z, yaw, len, w, solid) {
  const NL = Math.max(4, Math.ceil(len / 0.9)), rk = () => { const o = []; for (let i = 0; i <= NL; i++) for (let j = 0; j <= 2; j++) o.push(i / NL, j / 2); return o; }; // chiều dài đưa qua uL để mọi dải dùng chung một shader
  const m = warnMesh('line' + NL, col, rk, () => lattice(NL, 2), `float s = abs(v.y - 0.5) * 2.0; float ed = smoothstep(0.86, 0.93, s); float h = v.x; float ch = smoothstep(0.55, 0.62, fract(v.x * uL * 0.42 + s * 0.45 - uT * 1.7)); float f = 1.0 - smoothstep(uK - 0.03, uK, h); a = (ed * 0.75 + 0.12 + ch * 0.22 * (1.0 - ed) + f * 0.2) * smoothstep(0.0, 0.05, h) * smoothstep(1.0, 0.94, h);`, solid), P = m.geometry.attributes.position; m.material.uniforms.uL.value = len;
  m.place = (x, z, yaw) => { const sn = Math.sin(yaw), cs = Math.cos(yaw); let k = 0; m.position.set(x, 0, z); for (let i = 0; i <= NL; i++) for (let j = 0; j <= 2; j++) { const a = i / NL * len, b = (j / 2 - 0.5) * w, X = sn * a + cs * b, Z = cs * a - sn * b; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; m.place(x, z, yaw); return m;
}
// sóng đất: gờ sáng nhô lên, lan ra và men theo địa hình
export function warnWave(col, gy, x, z) {
  const NA = 48, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= 3; j++) o.push(j / 3, i / NA); return o; };
  const m = warnMesh('wave', col, rk, () => lattice(NA, 3), `float n = 0.75 + 0.25 * sin(v.y * 100.0 + uT * 9.0); a = v.x * v.x * n; c = mix(uC, vec3(1.0, 0.95, 0.85), smoothstep(0.7, 1.0, v.x) * 0.6);`), P = m.geometry.attributes.position, R = [-1.5, -0.7, -0.15, 0], H = [0.05, 0.12, 0.4, 0.75]; m.position.set(x, 0, z);
  m.grow = r => { let k = 0; for (let i = 0; i <= NA; i++) { const a = i / NA * 6.28319, s = Math.sin(a), c = Math.cos(a), y = gy(x + s * r, z + c * r); for (let j = 0; j <= 3; j++) { const q = Math.max(0.05, r + R[j]); P.setXYZ(k++, s * q, y + H[j], c * q); } } P.needsUpdate = true; }; m.grow(0.5); return m;
}
// hình quạt trước mặt: báo đòn tát, đòn quật
export function warnFan(col, r, arc) {
  const NA = 20, NR = 5, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) o.push(j / NR, i / NA); return o; };
  const m = warnMesh('fan', col, rk, () => lattice(NA, NR), `float r = v.x, s = abs(v.y - 0.5) * 2.0; float e = max(smoothstep(0.92, 0.95, r), smoothstep(0.93, 0.97, s) * 0.7); float f = 1.0 - smoothstep(uK - 0.03, uK, r); a = (e * 0.8 + 0.1 + f * 0.26) * smoothstep(0.05, 0.25, r);`), P = m.geometry.attributes.position;
  m.place = (gy, x, z, yaw) => { m.position.set(x, 0, z); let k = 0; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const a = yaw + (i / NA - 0.5) * arc, q = j / NR * r, X = Math.sin(a) * q, Z = Math.cos(a) * q; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; return m;
}
