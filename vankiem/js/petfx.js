// Vân Kiếm Lục — hiệu ứng linh thú theo cấp sao: vòng chân, hào quang, vật bay quanh, vệt chạy, đạn, cú đánh, lễ thăng sao và đột phá
// Giao kèo ở PET.md. Mọi thứ gắn vào pt.root phải gỡ sạch trong go().
// Mỗi linh thú chỉ thêm một lệnh vẽ cho cả bộ "áo" (vòng, quầng, hạt, vật quanh gộp chung một lưới) và một lệnh cho vệt chạy khi đang chạy.
import * as THREE from 'three';
import { CHANG, changOf, saoOf } from './bacpet.js';
import { dungPet } from './hinhpet.js';
import { ELEM } from './data.js';
import { S } from './state.js';
import { U, NOISE } from './look.js';
import { GLOW, pooled, rich } from './fxlib.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, _a = new V3(), _b = new V3(), _h = {};
const kho = {}, mot = (k, f) => kho[k] || (kho[k] = f()); // hình khối dùng chung, dựng một lần
const kep = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- màu ----------
// vùng báo đòn của yêu thú màu đỏ: sắc nào rơi vào khoảng đỏ thì đẩy sang cam hoặc hồng tím
const neDo = c => { c.getHSL(_h); if (_h.s > 0.3) { if (_h.h < 0.065) c.setHSL(0.065, _h.s, _h.l); else if (_h.h > 0.9) c.setHSL(0.88, _h.s, _h.l); } return c; };
/** mức hiệu ứng 0..8 theo cấp sao: mỗi màu hai mức, 1 tới 3 sao và 4 tới 5 sao */
const mucOf = t => t ? 1 + 2 * changOf(t) + (saoOf(t) > 3 ? 1 : 0) : 0;
const mauChang = c => { const m = new THREE.Color(CHANG[c].c); return c === 2 ? m.offsetHSL(-0.015, 0.05, -0.03) : m; }; // đỏ ngả hồng ngọc, để không lẫn với vùng báo đòn
const mauThu = b => neDo(new THREE.Color(b.look.glow || (b.el && ELEM[b.el].c) || b.look.acc));
// màu chính giữ sắc của bậc để nhìn xa còn phân biệt; màu phụ là sắc riêng của loài
const mauCua = pt => { const c = mauChang(pt.c), d = mauThu(pt.b); return [c.clone().lerp(d, pt.c ? 0.06 : 0.35), d.lerp(c, 0.25)]; };

// ---------- bộ áo: một lưới, một chương trình shader ----------
// Mỗi đỉnh mang a = (loại, pha, p, q). Loại: 0 vòng chân, 1 hạt bay lên, 2 quầng sau lưng, 3 vật bay quanh, 4 khí bốc quanh chân, 5 dải lụa xoắn
// Loại dùng trong lễ, chạy theo uK: 7 cột sáng, 8 vòng lan, 9 sao bay
const VAO = `attribute vec4 a; uniform float uTime, uR, uH, uY, uSao, uK, uTo; uniform vec2 uDoc; varying vec2 v; varying vec4 vA; varying float vO, vN;
  void main(){ vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, w = c, X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 F = cameraPosition - c; F.y = 0.0; F = normalize(F + vec3(0.0, 0.0, 0.0001)); float K = a.x, t = uTime, bias = 0.0; vec2 p = position.xy; v = p; vA = a; vO = 1.0; vN = 0.0;
    if (K < 0.5 || (K > 7.5 && K < 8.5)) { float r = uR; if (K > 1.0) { float k = clamp((uK - a.y) / a.w, 0.0, 1.0); vO = k * (1.0 - k) * 4.0 * step(0.001, k); r = a.z * (0.15 + 0.85 * (1.0 - pow(1.0 - k, 3.0))); } vec2 q = p * r; w += vec3(q.x, dot(q, uDoc) + 0.06, q.y); bias = 0.0012; }
    else if (K < 1.5) { float f = fract(a.y + t * a.z), g = a.y * 39.0 + t * 0.5, r = uR * (0.55 + 0.45 * fract(a.y * 7.3)); vO = sin(f * 3.14159); w += vec3(cos(g) * r, f * (uY + uH * 0.55) + 0.1, sin(g) * r) + (X * p.x + Y * p.y) * a.w * (0.6 + 0.4 * vO); }
    else if (K < 2.5) { w += vec3(0.0, uY, 0.0) - F * uR * 0.55 + (X * p.x + Y * p.y) * a.z * max(uH * 0.62, uR * 0.72); }
    else if (K < 3.5) { float g = a.y * 6.28319 + t * a.z, s = sin(g * 1.0 + a.y * 12.0 + t * 0.7); vec3 o = vec3(cos(g) * uR * 1.05, uY + s * uH * 0.2, sin(g) * uR * 1.05); float d = a.w < 0.5 ? 1.0 : 1.9; vec3 T = vec3(-sin(g), 0.0, cos(g)); vec2 e = vec2(dot(T, X), 0.0) * (a.w < 0.5 ? 0.0 : 0.45); float b = 0.075 + uR * 0.075; w += o + (X * (p.x + p.y * e.x * d) + Y * p.y * d) * b; vN = dot(o, F) / uR; }
    else if (K < 4.5) { float g = p.x * 6.28319, r = uR * (0.72 + 0.12 * p.y); w += vec3(cos(g) * r, 0.0, sin(g) * r); w.y += dot((w - c).xz, uDoc) + p.y * uH * a.z; vN = abs(dot(vec3(cos(g), 0.0, sin(g)), F)); }
    else if (K < 5.5) { float u = p.x, g = (a.y + u * a.z) * 6.28319 - t * 1.5, r = uR * (0.85 - 0.3 * u), z = uH * (0.05 + 1.2 * u) + 0.05 * sin(g * 2.0 + t * 2.0); w += vec3(cos(g) * r, z + (p.y - 0.5) * a.w * (0.35 + uH * 0.35) * sin(u * 3.14159), sin(g) * r); vN = dot(vec3(cos(g), 0.0, sin(g)), F); }
    else if (K < 7.5) { float g = p.x * 6.28319, r = a.z * uR * mix(1.0, 0.55, uK); w += vec3(cos(g) * r, p.y * a.w, sin(g) * r); vN = abs(dot(vec3(cos(g), 0.0, sin(g)), F)); }
    else { float g = a.y * 6.28319 + uK * 2.0, h = fract(a.y * 5.7), tu = smoothstep(0.0, 0.36, uK), bung = clamp((uK - 0.42) / 0.58, 0.0, 1.0), r, y;
      if (a.z > 0.5) { float roi = min(uK / 0.45, 1.0); r = uR * 0.9 * roi; y = mix(uY + uH * 0.5 + 2.2, 0.12, roi * roi); g = 1.5708 - (uSao - 1.0) * 1.25664 + (1.0 - roi) * 4.0; vO = smoothstep(0.0, 0.15, uK) * smoothstep(1.0, 0.75, uK); }
      else { r = mix(uR + 1.6 + h, 0.2, tu) + bung * (1.2 + 1.8 * h); y = uY + (h - 0.4) * 1.4 * (1.0 - tu) + bung * (1.1 * h + 0.6) - bung * bung * 1.1; vO = smoothstep(0.0, 0.12, uK) * (1.0 - bung * bung) * mix(0.35, 1.0, step(0.5, uTo)); if (uTo < 0.5) y -= bung * uY; }
      w += vec3(cos(g) * r, max(y, 0.08), sin(g) * r) + (X * p.x + Y * p.y) * a.w; }
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_Position.z -= bias * gl_Position.w; }`;
const FAO = `uniform vec3 uC, uC2; uniform float uTime, uDet, uBac, uSao, uK, uTo, uTheo, uNen; varying vec2 v; varying vec4 vA; varying float vO, vN; ${NOISE}
  float vg(float r, float r0, float w){ return smoothstep(w, w * 0.25, abs(r - r0)); }
  float da(vec2 p, float n, float o){ float g = atan(p.y, p.x) + o, s = 6.28319 / n; return cos(floor(0.5 + g / s) * s - g) * length(p); }
  float sao(vec2 p){ float l = length(p); return max(0.0, 1.0 - l) * (0.12 / (abs(p.x) + 0.1) * smoothstep(1.0, 0.0, abs(p.y)) + 0.12 / (abs(p.y) + 0.1) * smoothstep(1.0, 0.0, abs(p.x))) * 0.7; }
  vec3 cau(float x){ return 0.5 + 0.5 * cos(6.28319 * (x + vec3(0.0, 0.33, 0.67))); }
  void main(){ float K = vA.x, a = 0.0, r = length(v), g = atan(v.y, v.x), t = uTime, phu = 0.55, nen = 1.0; float m = max(uC.r, max(uC.g, uC.b)); vec3 d = mix(uC, uC * uC / max(m, 0.05), uDet > 0.0 ? 0.85 : 0.35), c = d * (uDet > 0.0 ? 1.45 : 1.15), L = uC * 1.35 + 0.25;
    if (K < 0.5) { if (r > 1.0) discard; nen = uNen; phu = 0.85; float T = uBac, q = t * 0.35; mat2 M = mat2(cos(q), -sin(q), sin(q), cos(q)); vec2 p = M * v; float gp = atan(p.y, p.x) / 6.28319 + 0.5, e = T < 1.5 ? 0.05 : 0.035;
      a = vg(r, 0.93, e * 1.5) * 0.9 + smoothstep(0.3, 0.95, r) * smoothstep(1.0, 0.93, r) * (0.1 + 0.02 * T);
      if (T > 1.5) a += vg(r, 0.72, 0.04) * step(0.35, fract(gp * (T < 2.5 ? 6.0 : 12.0))) * 0.75;
      if (T > 2.5 && T < 7.5) a += smoothstep(0.16, 0.08, abs(fract(gp * 8.0) - 0.5) + abs(r - 0.62) * 0.9) * 0.8;
      if (T > 3.5 && T < 4.5) a += (vg(da(p, 3.0, 0.0), 0.3, 0.03) + vg(da(p, 3.0, 3.14159), 0.3, 0.03)) * step(r, 0.62) * 0.75;
      if (T > 4.5 && T < 7.5) a += (vg(da(p, 4.0, 0.0), 0.42, 0.03) + vg(da(p, 4.0, 0.7854), 0.42, 0.03)) * step(r, 0.61) * 0.7;
      if (T > 6.5 && T < 7.5) a += vg(r, 0.36, 0.04) * 0.6;
      if (T > 7.5) { float f = abs(cos(gp * 6.28319 * 4.0)), f2 = abs(sin(gp * 6.28319 * 4.0)); a += vg(r, 0.34 + 0.3 * f, 0.05) * 0.9 + vg(r, 0.24 + 0.24 * f2, 0.04) * 0.6 + smoothstep(0.34 + 0.3 * f, 0.1, r) * 0.22; c = mix(c, uC2 * 1.4, smoothstep(0.65, 0.3, r) * 0.6); }
      for (int i = 0; i < 5; i++) { float s = 1.5708 - float(i) * 1.25664; vec2 o = v - vec2(cos(s), sin(s)) * 0.83; float l = length(o), on = step(float(i) + 0.5, uSao); float n = on * (smoothstep(0.065, 0.035, l) + sao(o * 5.0) * 0.8) + (1.0 - on) * vg(l, 0.055, 0.02) * 0.5; a = max(a * smoothstep(0.06, 0.13, l), n); c = mix(c, uC + 0.9, on * smoothstep(0.08, 0.02, l)); }
      a *= T > 7.5 ? 0.8 : 0.85; if (uDet > 0.0 && T > 4.5) a *= 0.8 + 0.35 * vkNoise(v * 6.0 + t * 0.6); }
    else if (K < 1.5) { a = pow(max(0.0, 1.0 - r), 1.6) * vO * 1.2; if (uBac > 5.5) a = max(a, sao(v) * vO); c = mix(uC2 * uC2 * 1.6 + d * 0.2, uC2 + 0.7, smoothstep(0.4, 0.0, r) * 0.7); phu = 0.7; }
    else if (K < 2.5) { if (r > 1.0) discard; float T = uBac, gp = g / 6.28319 + 0.5; phu = 0.72;
      a = vg(r, 0.72, 0.035) * 0.75 + smoothstep(0.2, 0.72, r) * smoothstep(0.98, 0.72, r) * 0.2;
      if (T < 5.5) a += smoothstep(0.12, 0.02, abs(fract(gp * 12.0 + t * 0.04) - 0.5) * (0.4 + r)) * smoothstep(1.0, 0.74, r) * step(0.74, r) * 0.6;
      else if (T < 6.5) { float f = abs(fract(gp * 9.0 - t * 0.07) - 0.5) * 2.0; a += smoothstep(0.0, 0.05, 0.74 + 0.24 * f * f - r) * step(0.72, r) * 0.55; }
      else if (T < 7.5) { float f = abs(cos((gp + t * 0.02) * 6.28319 * 3.0)), f2 = abs(sin((gp + t * 0.02) * 6.28319 * 3.0)); a += vg(r, 0.72 + 0.25 * f, 0.035) * 0.8 + vg(r, 0.72 + 0.17 * f2, 0.03) * 0.5 + vg(r, 0.6, 0.02) * 0.6; }
      else { float s = gp * 8.0, f = 1.0 - abs(fract(s) - 0.5) * 2.0, id = floor(s); a = vg(r, 0.66, 0.03) + vg(r, 0.58, 0.018) * 0.7 + smoothstep(0.05, 0.02, (1.0 - f) * r * 0.39) * step(0.2, r) * step(r, 0.66) * 0.35;
        float ngon = 0.67 + (mod(id, 2.0) < 0.5 ? 0.31 : 0.2) * pow(f, 5.0), trong = ngon - r; a += (smoothstep(0.0, 0.015, trong) * smoothstep(0.07, 0.015, trong) + smoothstep(0.0, 0.05, trong) * 0.3) * step(0.66, r) + smoothstep(0.035, 0.015, length(vec2(f * r * 0.39, r - 0.78))) * 1.1; a += smoothstep(0.3, 0.62, r) * step(r, 0.66) * 0.1; c = mix(c, cau(gp * 2.0 + t * 0.1) * 1.4, 0.55 * smoothstep(0.66, 0.74, r)); }
      if (uDet > 0.0) { float n = vkNoise(vec2(r * 7.0 - t * 1.4, gp * 24.0)); a *= 0.7 + 0.6 * n; } c = mix(c, L, vg(r, T > 7.5 ? 0.66 : 0.72, 0.03) * 0.6); a *= (T > 6.5 ? 0.4 : 0.52) * smoothstep(1.0, 0.94, r); }
    else if (K < 3.5) { float T = vA.w; vec2 p = abs(v); phu = 0.8;
      if (T < 0.5) { float q = p.x * 1.15 + p.y * 0.8, h = smoothstep(0.62, 0.55, q); a = h + max(0.0, 0.95 - r) * 0.45 * (1.0 - h); c = mix(d * (v.x > 0.0 ? 1.0 : 1.7), vec3(2.0), smoothstep(0.24, 0.12, q) + vg(q, 0.55, 0.05) * 0.5); }
      else { float w = 0.34 * smoothstep(1.0, 0.45, v.y) * smoothstep(-1.0, -0.35, v.y), h = smoothstep(w, w * 0.72, p.x) * step(p.y, 0.98); a = h + max(0.0, 1.0 - p.x * 1.8 - p.y * 0.75) * 0.4 * (1.0 - h); c = mix(mix(uC2, uC, v.y * 0.5 + 0.5) * (v.x > 0.0 ? 1.05 : 1.7), vec3(2.0), smoothstep(0.07, 0.02, p.x) * h); }
      a *= 0.82 + 0.18 * vN; }
    else if (K < 4.5) { float y = v.y, n = uDet > 0.0 ? vkNoise(vec2(cos(v.x * 6.28319) * 3.0 + 9.0, y * 2.0 - t * 1.8)) * 0.6 + vkNoise(vec2(sin(v.x * 6.28319) * 4.0 + 5.0, y * 3.0 - t * 2.6)) * 0.4 : 0.5; a = smoothstep(0.0, 0.3, n + (1.0 - y) * 0.6 - 0.62) * smoothstep(0.0, 0.1, y) * (0.3 + 0.7 * smoothstep(0.0, 0.5, vN)) * 0.3; c = mix(d * 1.3, uC2 * uC2 * 1.5, y); phu = 0.75; }
    else if (K < 5.5) { float y = abs(v.y - 0.5) * 2.0, e = 1.0 - y; a = (smoothstep(0.0, 0.5, e) * 0.5 + smoothstep(0.75, 1.0, e) * 0.5) * smoothstep(0.0, 0.15, v.x) * smoothstep(1.0, 0.75, v.x) * (vN > 0.0 ? 0.62 : 0.95); c = mix(mix(uC, uC2, v.x) * 1.5, vec3(1.9), smoothstep(0.7, 1.0, e) * 0.4); c = mix(c, cau(v.x * 1.5 - t * 0.25) * 1.5, 0.45); a *= 0.55; phu = 0.8; }
    else if (K < 7.5) { float x = v.x * 26.0, id = floor(x), h = vkHash(vec2(id, 3.0)), q = uTo > 0.5 ? fract(v.y * 0.8 - t * (0.9 + h) + h * 7.0) : fract(v.y * 0.8 + t * 0.5 + h * 7.0), s = smoothstep(0.5, 0.1, abs(fract(x) - 0.5)) * smoothstep(0.0, 0.75, q) * smoothstep(1.0, 0.85, q);
      a = (0.07 + s * step(0.45, h) * 0.5) * smoothstep(1.0, 0.15, v.y) * smoothstep(0.0, 0.18, uK) * smoothstep(1.0, 0.62, uK) * (0.35 + 0.65 * vN) * (uTo > 0.5 ? 1.0 : 0.45); c = mix(d * 1.5, L, s); phu = 0.4; }
    else if (K < 8.5) { if (r > 1.0) discard; float gp = g / 6.28319 + 0.5; a = (vg(r, 0.93, 0.06) + smoothstep(0.45, 0.93, r) * step(r, 0.93) * 0.22 * (0.5 + 0.5 * step(0.5, fract(gp * 18.0)))) * vO * (uTo > 0.5 ? 0.9 : 0.4); c = mix(c, L, vg(r, 0.93, 0.03)); }
    else { a = min(1.0, sao(v) * 1.1 + smoothstep(0.3, 0.08, r)) * vO * 0.85; c = mix(d * 1.5, uC + 0.8, smoothstep(0.35, 0.0, r)); phu = 0.8; }
    if (uDet > 0.0) c *= min(1.0, 0.6 / dot(uC, vec3(0.25, 0.65, 0.1))); // vàng sáng gấp đôi tím, không ghìm thì loá
    a = clamp(a * uTheo * nen, 0.0, 1.0); gl_FragColor = vec4(c * a, a * phu); }`;
const matAo = () => pooled('petao', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true, vertexShader: VAO, fragmentShader: FAO,
  uniforms: { uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uTime: U.uTime, uDet: U.uDet, uR: { value: 1 }, uH: { value: 1 }, uY: { value: 0.5 }, uDoc: { value: new THREE.Vector2() }, uBac: { value: 1 }, uSao: { value: 1 }, uK: { value: 0 }, uTo: { value: 1 }, uTheo: { value: 1 }, uNen: { value: 1 } },
}), m => { const N = m.uniforms; N.uK.value = 0; N.uTo.value = N.uTheo.value = N.uNen.value = 1; N.uDoc.value.set(0, 0); });

class Gop { // gộp các mảnh thành một lưới
  constructor() { this.p = []; this.a = []; this.i = []; }
  o(...a) { const b = this.p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { this.p.push(x, y, 0); this.a.push(...a); } this.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); return this; }
  dai(n, h, ...a) { const b = this.p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= h; j++) { this.p.push(i / n, j / h, 0); this.a.push(...a); } for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { const q = b + i * (h + 1) + j, s = q + h + 1; this.i.push(q, s, q + 1, q + 1, s, s + 1); } return this; }
  xong(r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(this.a, 4)); g.setIndex(this.i); g.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), r); return g; } // đỉnh do shader đặt nên phải tự cho khung bao
}
// các mảnh của từng bậc. R: bậc hình Vừa và Cao
const hinhAo = (k, R) => mot('ao' + k + R, () => {
  const G = new Gop();
  if (k >= 5) G.o(2, 0, [1.2, 1.24, 1.26, 1.3][k - 5], 0);           // quầng sau lưng vẽ trước, mọi thứ khác đè lên
  G.o(0, 0, 0, 0);
  if (R && k >= 4) G.dai(28, 3, 4, 0, [0.5, 0.55, 0.6, 0.65, 0.75][k - 4], 0);
  if (k === 8) for (const o of [0, 0.5]) G.dai(R ? 40 : 18, R ? 2 : 1, 5, o, 1.35, 0.24);
  const hat = R ? [0, 0, 0, 7, 12, 12, 14, 16, 22][k] : [0, 0, 0, 3, 5, 4, 5, 6, 8][k];
  for (let i = 0; i < hat; i++) G.o(1, (i + 0.37) / hat, 0.28 + 0.2 * ((i * 7) % 5) / 5, (R ? 0.07 : 0.085) + 0.012 * (k - 3));
  if (k === 6) for (let i = 0; i < 3; i++) G.o(3, i / 3, 1.5, 0);
  if (k === 7) for (let i = 0; i < 6; i++) G.o(3, i / 6, 1.8, 1);
  if (k === 8) for (let i = 0; i < 4; i++) G.o(3, i / 4, -1.2, 0);
  return G.xong(4);
});
const hinhLe = t => mot('le' + t, () => {
  const G = new Gop();
  if (t === 'sao') { G.o(8, 0.42, 1.9, 0.5); G.dai(24, 1, 7, 0, 0.8, 2.2); G.o(9, 0.5, 1, 0.42); }
  else { G.o(8, 0.38, 2.6, 0.32).o(8, 0.46, 3.8, 0.42).o(8, 0.56, 5, 0.44); G.dai(32, 1, 7, 0, 1.25, 7); G.dai(32, 1, 7, 0, 0.7, 5); for (let i = 0; i < 20; i++) G.o(9, (i + 0.5) / 20, 0, 0.12 + 0.07 * (i % 3)); }
  return G.xong(8);
});
const datCo = (N, pt) => { N.uR.value = kep(Math.max(pt.r, 0.3) * 1.4 + 0.2 + pt.k * 0.02, 0.6, 1.35); N.uH.value = Math.max(0.5, pt.h); N.uY.value = pt.h * (pt.model.flyer ? 0.66 : 0.52); };

// ---------- vệt chạy: dải lụa nối các chỗ vừa đi qua ----------
const DIEM = 16;
const matVet = () => pooled('petvet', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
  uniforms: { uP: { value: Array.from({ length: DIEM }, () => new V3()) }, uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uW: { value: 0.2 }, uX: { value: 0.3 }, uOp: { value: 0 }, uTime: U.uTime, uDet: U.uDet },
  vertexShader: `attribute vec3 s; uniform vec3 uP[${DIEM}]; uniform float uW, uX, uTime; varying vec2 v; varying float vS;
    void main(){ int i = int(s.x); vec3 p = uP[i], q = i < ${DIEM - 1} ? uP[i + 1] : p, o = i > 0 ? uP[i - 1] : p, T = o - q; T = normalize(T + vec3(0.0001, 0.0, 0.0)); vec3 N = normalize(cross(T, normalize(cameraPosition - p)) + vec3(0.0, 0.0001, 0.0)), B = vec3(-T.z, 0.0, T.x); float k = s.x / ${(DIEM - 1).toFixed(1)}, g = s.z * 2.0944 + s.x * 0.42 - uTime * 5.0;
      if (s.z > 0.5) p += (B * cos(g) + vec3(0.0, 1.0, 0.0) * sin(g)) * uX * smoothstep(0.0, 0.35, k); p += N * s.y * uW * (s.z > 0.5 ? 0.45 : 1.0) * (1.0 - 0.75 * k); v = vec2(k, s.y); vS = s.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform vec3 uC, uC2; uniform float uOp, uTime, uDet; varying vec2 v; varying float vS; ${NOISE}
    void main(){ float e = 1.0 - abs(v.y), n = uDet > 0.0 ? 0.45 + 0.9 * vkNoise(vec2(v.x * 8.0 - uTime * 6.0, v.y * 4.0 + vS * 9.0)) : 0.85, k = 1.0 - v.x; float a = (vS > 0.5 ? smoothstep(0.0, 0.6, e) : e * (0.5 + 0.35 * e)) * smoothstep(0.0, 0.7, k) * smoothstep(0.0, 0.12, v.x) * n * uOp; vec3 c = mix(uC2, uC, k); c = mix(c * c * 1.5 + c * 0.1, uC + 0.6, smoothstep(0.7, 1.0, e) * k * 0.7); a = min(a, 1.0); gl_FragColor = vec4(c * a, a * 0.8); }`,
}), m => { m.uniforms.uOp.value = 0; });
const hinhVet = n => mot('vet' + n, () => {
  const s = [], I = []; for (let j = 0; j < n; j++) { const b = s.length / 3; for (let i = 0; i < DIEM; i++) for (const y of [-1, 0, 1]) s.push(i, y, j); for (let i = 0; i < DIEM - 1; i++) for (let q = 0; q < 2; q++) { const a = b + i * 3 + q; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(s.length), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(I); return g;
});

// ---------- đạn: đầu sáng, đuôi theo hướng bay, bậc cao có cánh và vòng ----------
const matDan = () => pooled('petdan', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
  uniforms: { uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uD: { value: new V3(0, 0, 1) }, uL: { value: 0 }, uB: { value: 1 }, uS: { value: 1 }, uTime: U.uTime, uDet: U.uDet },
  vertexShader: `attribute vec3 s; uniform vec3 uD; uniform float uL, uS, uTime; varying vec2 v; varying float vS;
    void main(){ vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, E = normalize(cameraPosition - c), X = normalize(cross(uD, E) + vec3(0.0001)), Y = cross(X, E); v = s.xy; vS = s.z; vec3 p;
      if (vS < 0.5) p = X * v.x + Y * v.y;
      else if (vS < 1.5) p = X * v.x * 0.8 - uD * (v.y * 0.5 + 0.5) * uL;
      else { float g = (v.x * 0.5 + 0.5) * 5.0 + vS * 2.0944 - uTime * 14.0, k = v.x * 0.5 + 0.5; vec3 A = normalize(cross(uD, vec3(0.0, 1.0, 0.0)) + vec3(0.0001)), B = cross(uD, A); p = (A * cos(g) + B * sin(g)) * (0.75 - 0.35 * k) - uD * k * uL * 0.8 + X * v.y * 0.13 * (1.0 - k); }
      gl_Position = projectionMatrix * viewMatrix * vec4(c + p * uS, 1.0); }`,
  fragmentShader: `uniform vec3 uC, uC2; uniform float uB, uTime, uDet; varying vec2 v; varying float vS; ${NOISE}
    void main(){ float a, r = length(v); vec3 c;
      if (vS < 0.5) { a = smoothstep(0.42, 0.3, r) + pow(max(0.0, 1.0 - r), 2.0) * 0.8; if (uB > 4.5) { float g = atan(v.y, v.x) * 0.3183 * (uB > 7.5 ? 4.0 : uB > 5.5 ? 3.0 : 2.0) + uTime * 1.5, f = abs(fract(g) - 0.5) * 2.0; a = max(a, smoothstep(0.0, 0.1, 0.4 + 0.58 * f * f * f - r) * 0.85); } c = mix(uC * 1.4, uC + 0.7, smoothstep(0.36, 0.1, r)); }
      else if (vS < 1.5) { float k = v.y * 0.5 + 0.5, w = 0.5 * (1.0 - k * 0.85), e = max(0.0, 1.0 - abs(v.x) / w), n = uDet > 0.0 ? 0.4 + vkNoise(vec2(v.x * 5.0, k * 5.0 - uTime * 9.0)) : 0.85; a = e * (1.0 - k) * n; c = mix(uC2, uC, 1.0 - k) * 1.6 + e * e * (1.0 - k) * 0.4; }
      else { float k = v.x * 0.5 + 0.5; a = (1.0 - abs(v.y)) * (1.0 - k); c = mix(vec3(1.8), uC2 * 1.5, min(1.0, k * 2.5)); }
      a = clamp(a, 0.0, 1.0); gl_FragColor = vec4(c * a, a * 0.7); }`,
}));
const hinhDan = n => mot('dan' + n, () => { // n: số dải xoắn quanh đuôi
  const s = [], I = []; for (const k of [1, 0]) { const b = s.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.push(x, y, k); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  for (let j = 0; j < n; j++) { const b = s.length / 3; for (let i = 0; i <= 10; i++) for (const y of [-1, 0, 1]) s.push(i / 5 - 1, y, 2 + j); for (let i = 0; i < 10; i++) for (let q = 0; q < 2; q++) { const a = b + i * 3 + q; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(s.length), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(I); return g;
});

// ---------- cú đánh: vuốt cào (uM 0) và bộc phá trên đất (uM 1) ----------
const matDon = () => pooled('petdon', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
  uniforms: { uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uM: { value: 0 }, uB: { value: 1 }, uK: { value: 0 }, uOp: { value: 1 }, uDet: U.uDet },
  vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uC, uC2; uniform float uM, uB, uK, uOp, uDet; varying vec2 v; ${NOISE}
    void main(){ float a = 0.0, r = length(v), tan = 1.0 - smoothstep(0.45, 1.0, uK), phu = 0.7; if (r > 1.0) discard; vec3 c = uC * 1.5;
      if (uM < 0.5) { float n = uB > 6.5 ? 5.0 : uB > 3.5 ? 4.0 : 3.0, x = v.x + v.y * v.y * 0.22, s = (x * 0.72 + 0.5) * n, id = floor(s), h = abs(id - (n - 1.0) * 0.5) / n, len = 0.92 - h * 0.5, y = v.y / len, chay = 1.0 - smoothstep(-0.1, 0.1, -y + 1.0 - uK * 6.0 + id * 0.2 - 0.0);
        float w = 0.3 * pow(max(0.0, 1.0 - y * y), 0.7) * (1.0 - uK * 0.6), q = abs(fract(s) - 0.5); a = step(0.0, id) * step(id, n - 1.0) * smoothstep(w, w * 0.35, q) * step(abs(y), 1.0) * chay * tan; c = mix(c, uC + 0.8, smoothstep(w * 0.4, 0.0, q));
        if (uB > 4.5) { float g = atan(v.y, v.x) * 0.3183 * (uB > 7.5 ? 6.0 : 4.0), f = abs(fract(g) - 0.5) * 2.0, R = 0.25 + 0.75 * sqrt(uK); a = max(a, smoothstep(0.0, 0.12, R * (0.25 + 0.7 * f * f * f) - r) * tan * 0.6); }
        if (uB > 6.5) a = max(a, smoothstep(0.05, 0.01, abs(r - 0.3 - 0.62 * sqrt(uK))) * tan * 0.9); }
      else { float g = atan(v.y, v.x) / 6.28319 + 0.5, R = 0.12 + 0.86 * (1.0 - pow(1.0 - min(1.0, uK * 1.5), 3.0)), n = floor(6.0 + uB), f = abs(fract(g * n) - 0.5) * 2.0; phu = 0.45;
        a = smoothstep(0.06, 0.015, abs(r - R)) * 0.9 + smoothstep(0.35, 0.0, abs(f - 0.0)) * smoothstep(R, R * 0.3, r) * step(0.12, r) * 0.55; if (uB > 4.5) a += smoothstep(0.04, 0.012, abs(r - R * (0.5 + 0.28 * f))) * 0.7; if (uB > 7.5) a += smoothstep(0.035, 0.01, abs(r - R * (0.3 + 0.22 * (1.0 - f)))) * 0.7;
        if (uDet > 0.0) a *= 0.65 + 0.7 * vkNoise(v * 9.0); a *= tan * 0.85; c = mix(mix(uC, uC2, r) * 1.5, vec3(1.9), smoothstep(0.04, 0.0, abs(r - R)) * 0.6); }
      a = clamp(a * uOp, 0.0, 1.0); gl_FragColor = vec4(c * a, a * phu); }`,
}), m => { m.uniforms.uK.value = 0; m.uniforms.uOp.value = 1; });
const TAM = () => mot('tam', () => new THREE.PlaneGeometry(2, 2));
const diu = () => S.set.calm ? 0.45 : 1; // cài đặt giảm chớp
const DON_MAX = 6; let soDon = 0;        // ba linh thú đánh dồn cũng không chồng quá nhiều hình
function chay(g, mesh, dur, f) {
  const N = mesh.material.uniforms; f(0, N); g.scene.add(mesh);
  g.fx.push({ kind: 'x', mesh, t: 0, upd: q => { const k = Math.min(1, q.t / dur); f(k, N); return k >= 1; } });
}

// ======================================================================
// CÁC HÀM GAME.JS GỌI
// ======================================================================
/** gọi khi linh thú vừa vào cảnh. pt: { b loài, t cấp sao 0..20, c chặng màu 0..3, s sao đang sáng 0..5, k mức hiệu ứng (tự tính), root, model, r bán kính, h chiều cao } */
export function gan(g, pt) {
  if (pt.model.aura) pt.model.aura.visible = false; // vòng cũ nhường chỗ cho vòng theo bậc; bậc E để trơn
  if (!(pt.k = mucOf(pt.t))) return;
  const R = rich(), [c, d] = mauCua(pt), m = new THREE.Mesh(hinhAo(pt.k, R), matAo()), N = m.material.uniforms, F = pt.fx = { ao: m, R, op: 1, nen: 1, doc: 0, gap: false, c, d, vet: null, spd: 0, cu: pt.pos.clone(), t: 0 };
  N.uC.value.copy(c); N.uC2.value.copy(d); N.uBac.value = pt.k; N.uSao.value = pt.s; datCo(N, pt);
  m.scale.setScalar(1 / pt.to); m.renderOrder = 1; pt.root.add(m); // shader tính theo mét nên bỏ phần phóng của thân
  if (pt.k >= 5) {
    const v = F.vet = new THREE.Mesh(hinhVet([1, 2, 3, 4][pt.k - 5]), matVet()), W = v.material.uniforms; v.frustumCulled = false; v.visible = false; v.renderOrder = 1;
    W.uC.value.copy(c); W.uC2.value.copy(d); W.uW.value = kep(pt.h * 0.3, 0.16, 0.6) * (1 + (pt.k - 5) * 0.08); W.uX.value = kep(pt.r * 0.8, 0.2, 0.7); traiDiem(W.uP.value, pt); g.scene.add(v);
  }
}
const caoVet = pt => pt.h * (pt.model.flyer ? 0.62 : 0.42);
const traiDiem = (P, pt) => { for (const p of P) p.set(pt.pos.x, pt.pos.y + caoVet(pt), pt.pos.z); };

const NO = 0.88; // giây: lúc ánh sáng của lễ tiến hóa bung ra (0,42 của 2,1 giây trong mung)
const boKen = (g, pt) => { const L = pt.ken; if (L?.cu) { g.scene.remove(L.cu.root); L.cu.M.dispose(); L.cu = null; pt.root.visible = true; } };
/** gọi mỗi khung hình, sau khi vị trí và dáng đã cập nhật */
export function tick(g, pt, dt) {
  if (pt.ken) { // tiến hóa: hình cũ đứng trong cột sáng tới lúc ánh sáng bung thì hình mới hiện ra, nở quá đà một chút rồi về đúng cỡ
    const L = pt.ken; L.t += dt; const k = kep((L.t - NO) / 0.6, 0, 1);
    if (L.cu) { L.cu.root.position.copy(pt.root.position); L.cu.root.rotation.y = pt.root.rotation.y + Math.max(0, L.t - 0.3) ** 2 * 9; L.cu.root.scale.setScalar(L.to * (1 - 0.45 * kep((L.t - 0.35) / (NO - 0.35), 0, 1))); L.cu.anim({ mode: 'idle', p: 0 }, g.t, dt, 0); pt.root.visible = false; }
    if (L.t >= NO) { boKen(g, pt); pt.root.scale.setScalar(pt.to * (0.35 + 0.65 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.18)); if (k >= 1) { pt.root.scale.setScalar(pt.to); pt.ken = null; } }
  }
  const F = pt.fx; if (!F) return; const N = F.ao.material.uniforms, p = pt.root.position;
  if (F.R !== rich()) { F.R = rich(); F.ao.geometry = hinhAo(pt.k, F.R); } // vừa đổi bậc hình
  if (pt.root.scale.x !== F.sc) { F.sc = pt.root.scale.x; F.ao.scale.setScalar(1 / F.sc); }
  // đứng giữa máy quay và nhân vật, hoặc sát ống kính: mờ đi. Có vùng báo đòn ở gần: vòng chân nhường chỗ
  let op = 1, nen = 1; const P = g.player, C = g.camera.position;
  if (P) {
    _a.copy(P.root.position).sub(C); _a.y += 1; _b.copy(p).sub(C); _b.y += pt.h * 0.5; const L = _a.length(), u = _b.dot(_a) / L;
    if (u > 0 && u < L - 0.3) { const w = Math.sqrt(Math.max(0, _b.lengthSq() - u * u)), r = N.uR.value + 0.5; op = 0.22 + 0.78 * kep((w - r * 0.6) / (r * 0.7), 0, 1); }
    op *= kep((_b.length() - 1.5) / 2.5, 0.15, 1);
  }
  if (F.gap) op *= 0.45; // đang áp sát địch: nhường chỗ cho con quái và đòn đánh
  for (const t of g.teles) if (Math.hypot((t.x ?? 1e9) - p.x, (t.z ?? 1e9) - p.z) < (t.r || 3) + N.uR.value) { nen = 0.3; break; }
  const e = Math.min(1, dt * 8); F.op += (op - F.op) * e; F.nen += (nen - F.nen) * e; N.uTheo.value = F.op * (pt.c === 3 ? 0.72 : 1); N.uNen.value = F.nen;
  // vòng chân nằm theo dốc
  if ((F.doc -= dt) <= 0) { F.doc = 0.12; F.gap = g.units.some(u => !u.dead && u.team !== pt.owner.team && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < u.r + N.uR.value + 1); const r = N.uR.value * 0.7, q = N.uDoc.value; q.set(kep((g.ground(p.x + r, p.z) - g.ground(p.x - r, p.z)) / (2 * r), -0.7, 0.7), kep((g.ground(p.x, p.z + r) - g.ground(p.x, p.z - r)) / (2 * r), -0.7, 0.7)); }
  if (!F.vet || dt <= 0) return;
  const W = F.vet.material.uniforms, D = W.uP.value, dd = Math.hypot(p.x - F.cu.x, p.z - F.cu.z); F.cu.copy(p);
  if (dd > 3) { traiDiem(D, pt); F.spd = 0; } else F.spd += (dd / dt - F.spd) * Math.min(1, dt * 7);
  if ((F.t += dt) > 0.05) { F.t = 0; D.splice(1, 0, D.pop().copy(D[0])); }
  D[0].set(p.x, p.y + caoVet(pt), p.z); W.uOp.value = kep((F.spd - 2) / 3.5, 0, 1) * F.op; F.vet.visible = W.uOp.value > 0.02;
}

/** gọi trước khi gỡ linh thú khỏi cảnh */
export function go(g, pt) {
  const F = pt.fx; boKen(g, pt); pt.ken = null; if (!F) return; pt.fx = null;
  pt.root.remove(F.ao); F.ao.material.dispose(); if (F.vet) { g.scene.remove(F.vet); F.vet.material.dispose(); }
}

/** vừa ném một viên đạn: thay hình và vật liệu bằng bộ theo bậc, vẫn một lệnh vẽ; game.js trả vật liệu về kho khi đạn tan */
export function dan(g, pt, mesh) {
  if (!pt.k) return; const k = pt.k, [c, d] = pt.fx ? [pt.fx.c, pt.fx.d] : mauCua(pt), cu = new V3().copy(mesh.position); let di = 0;
  mesh.material.dispose(); mesh.geometry = hinhDan(k < 3 ? 0 : k < 5 ? 1 : k < 7 ? 2 : 3); mesh.material = matDan(); mesh.frustumCulled = false; mesh.renderOrder = 6;
  const N = mesh.material.uniforms; N.uC.value.copy(d).lerp(c, k > 4 ? 0.6 : 0.4); N.uC2.value.copy(d); N.uB.value = k; N.uL.value = 0; N.uS.value = 0.25 + k * 0.024; N.uD.value.set(Math.sin(pt.yaw), 0, Math.cos(pt.yaw));
  mesh.onBeforeRender = () => { _a.copy(mesh.position).sub(cu); const l = _a.length(); if (l < 1e-4) return; cu.copy(mesh.position); di += l; N.uD.value.lerp(_a.divideScalar(l), 0.6).normalize(); N.uL.value = Math.min(1.6 + k * 0.45, di / N.uS.value); mesh.material.uniformsNeedUpdate = true; };
}

/** cú cắn cận chiến (nho) hoặc bộc phá diện rộng (to) vừa trúng ở vị trí p */
export function trung(g, pt, p, to) {
  const k = pt.k; if (!k) return; const [c, d] = pt.fx ? [pt.fx.c, pt.fx.d] : mauCua(pt), y = to ? p.y + 0.4 : p.y + kep(pt.h * 0.7, 0.6, 1.5);
  if (!to) g.parts.emit(p.x, y, p.z, { n: 2 + k, col: d.getHex(), col2: c.getHex(), spd: 2.5 + k * 0.3, life: 0.35, size: 0.14 + k * 0.014 });
  if (soDon >= DON_MAX || (!rich() && k < 3)) return;
  const m = new THREE.Mesh(TAM(), matDon()), N = m.material.uniforms; soDon++; m.userData.free = () => { soDon--; m.userData.free = null; };
  N.uC.value.copy(c); N.uC2.value.copy(d); N.uB.value = k; N.uM.value = to ? 1 : 0;
  if (to) { m.position.set(p.x, g.ground(p.x, p.z) + 0.12, p.z); m.rotation.x = -Math.PI / 2; m.scale.setScalar(3.5); m.renderOrder = 1; chay(g, m, 0.55 + k * 0.03, (q, N) => { N.uK.value = q; N.uOp.value = diu(); }); return; }
  const lat = Math.random() < 0.5 ? 1 : -1, ng = 0.5 * lat, r = 0.55 + k * 0.075;
  _a.copy(g.camera.position).sub(p).setY(0).normalize(); m.position.set(p.x + _a.x * 0.6, y, p.z + _a.z * 0.6); m.renderOrder = 6;
  chay(g, m, 0.3 + k * 0.012, (q, N) => { m.quaternion.copy(g.camera.quaternion); m.rotateZ(ng); m.scale.set(r * lat, r, r); N.uK.value = q; N.uOp.value = diu(); });
}

/** thăng sao (t 'sao') hoặc đột phá (t 'bac', ok) ngay trong cảnh; pt là linh thú đang xuất chiến */
export function mung(g, pt, e) {
  const t = e.v === 'hoa' ? 'bac' : 'sao', ok = !!e.ok, k = mucOf(e.t); if (e.v === 'hoan') return;
  const m = new THREE.Mesh(hinhLe(t), matAo()), N = m.material.uniforms, dur = t === 'sao' ? 1.25 : ok ? 2.1 : 1.5, c = ok ? mauChang(changOf(e.t)) : new THREE.Color(0x8d93a8); m.renderOrder = 2;
  N.uC.value.copy(c); N.uC2.value.copy(mauThu(pt.b)); N.uBac.value = k; N.uSao.value = saoOf(e.t); N.uTo.value = ok ? 1 : 0; datCo(N, pt);
  if (t === 'bac' && ok) { boKen(g, pt); const cu = dungPet(pt.b, e.t - 1); if (cu.model.aura) cu.model.aura.visible = false; cu.model.root.position.copy(pt.root.position); g.scene.add(cu.model.root); pt.root.visible = false; pt.ken = { t: 0, to: cu.to, cu: cu.model }; }
  let no = false; const hex = c.getHex(), hex2 = N.uC2.value.getHex(), sang = diu();
  chay(g, m, dur, (q, N) => {
    m.position.copy(pt.root.position); N.uK.value = q; N.uTheo.value = sang * (pt.fx ? Math.max(0.4, pt.fx.op) : 1);
    if (!no && q > 0.42) { no = true; const p = pt.root.position, y = p.y + N.uY.value; // đúng nhịp ánh sáng bung ra
      if (!ok) g.parts.emit(p.x, y, p.z, { n: 14, col: hex, col2: 0x5a6078, spd: 2, life: 0.8, size: 0.2, grav: 4 });
      else g.parts.emit(p.x, t === 'bac' ? y : p.y + 0.2, p.z, { n: t === 'bac' ? 14 + k * 3 : 8, col: hex, col2: hex2, spd: t === 'bac' ? 5 + k * 0.3 : 2.4, up: 3, life: t === 'bac' ? 1 : 0.6, size: t === 'bac' ? 0.24 : 0.16 }); }
  });
}
/** vật liệu cần dịch sẵn shader lúc tải, để lần đầu hiện không giật */
export const warm = () => {
  const L = [new THREE.Mesh(hinhAo(8, rich()), matAo()), new THREE.Mesh(hinhVet(1), matVet()), new THREE.Mesh(hinhDan(0), matDan()), new THREE.Mesh(TAM(), matDon())];
  L[0].material.uniforms.uTheo.value = 0; L[1].material.uniforms.uOp.value = 0; L[2].material.uniforms.uS.value = 0; L[3].material.uniforms.uOp.value = 0; return L; // không để lộ ra màn hình
};
