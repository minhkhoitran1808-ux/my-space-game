// Vân Kiếm Lục — hình của đòn đánh thường, kiếm khí, mưa kiếm và lóe sáng lúc khởi chiêu
import * as THREE from 'three';
import { ELEM } from './data.js';
import { S, rnd, pick } from './state.js';
import { sfx } from './audio.js';
import { crescentGeo, crescentMat, sigilMesh, flyingSword, setOpacity, glowMat, pooled, rich, kindOf, GLOW } from './fxlib.js';
import { U, NOISE } from './look.js';

const V3 = THREE.Vector3;
const FXG = {}, fxg = (k, f) => FXG[k] || (FXG[k] = f());
const addMat = (c, o = 0.9) => glowMat(c, 1.7, o);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dirOf = y => new V3(Math.sin(y), 0, Math.cos(y));

// ======================================================================
// NÉT VẼ: một chương trình shader cho mọi hình bên dưới, chỉ dùng ở bậc Vừa và Cao. Mỗi nét là một lệnh vẽ, vật liệu lấy từ kho
// ======================================================================
// uM chọn loại nét; uK tiến độ 0..1; uOp độ đậm (nét chém tan rã theo uOp); uE hệ: 0 kiếm, 1 lôi, 2 băng, 3 hỏa, 4 phong, 5 kim
const NET = { chem: 0, tia: 1, lua: 2, loe: 3, nut: 4, xoay: 5, giap: 6 };
const HE = { kiem: 0, loi: 1, bang: 2, hoa: 3, phong: 4, kim: 5 };
let hat = 1; const rieng = () => (hat = (hat * 16807) % 2147483647) / 2147483647; // số ngẫu nhiên riêng của hình, không lấy lượt của Math.random
const netMat = () => pooled('net', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true,
  uniforms: { uC: { value: new THREE.Color() }, uM: { value: 0 }, uE: { value: 0 }, uK: { value: 0 }, uL: { value: 1 }, uOp: { value: 1 }, uS: { value: 0 }, uTime: U.uTime },
  vertexShader: 'varying vec2 v; varying float vF; void main(){ v = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform vec3 uC; uniform float uM, uE, uK, uL, uOp, uS, uTime; varying vec2 v; varying float vF; ${NOISE}
    vec3 dam(vec3 c){ float m = max(c.r, max(c.g, c.b)); return mix(c, c * c / max(m, 0.05), 0.75); }
    void main(){ float a = 0.0, phu = 0.65; vec3 d = dam(uC), c = d * 1.6;
      if (uM < 0.5) { // nhát chém: đầu lưỡi (uK) chạy trước, đuôi dài uL tan thành tơ
        float x = v.x, w = pow(max(sin(x * 3.14159), 0.0), 0.55), e = 1.0 - (1.0 - v.y) / max(w, 0.02), q = uK - x;
        float n = vkNoise(vec2(x * 5.0 - uTime * 4.0, e * 15.0 + uS)) * 0.6 + vkNoise(vec2(x * 13.0 - uTime * 7.0, e * 38.0 + uS)) * 0.4;
        float duoi = smoothstep(0.0, 0.03, q) * smoothstep(uL, uL * 0.25, q + n * 0.25 * uL), mep = smoothstep(0.86, 0.95, e), dau = smoothstep(0.3, 0.0, q);
        float ra = smoothstep(0.0, 0.25, e * 0.6 + n * 0.6 - (1.0 - uOp) * 1.25);
        a = step(0.0, e) * (e * (0.2 + 1.15 * n * n + 0.35 * e) + mep * 0.7) * duoi * ra * min(1.0, uOp * 2.5);
        c = mix(d * 1.5, uC * 2.0, smoothstep(0.35, 0.8, e * n * 1.5)); c = mix(c, vec3(2.8), clamp(mep * (0.45 + 0.5 * dau) + dau * e * n * 0.5, 0.0, 1.0));
      } else if (uM < 1.5) { // vệt tốc độ: đuôi mảnh ở 0, đầu ở 1
        float y = abs(v.y - 0.5) * 2.0, w = mix(0.15, 1.0, v.x * v.x) * smoothstep(1.0, 0.9, v.x), n = vkNoise(vec2(v.x * 3.0 - uTime * 9.0, v.y * 14.0 + uS));
        float t = max(0.0, 1.0 - y / max(w, 0.01)); a = (t * t * (0.35 + 0.8 * n) + pow(t, 7.0)) * smoothstep(0.0, 0.35, v.x) * smoothstep(0.0, 0.3, v.x + uOp * 1.3 - 1.0) * uOp; c = mix(c, vec3(2.7), pow(t, 5.0) * 0.8);
      } else if (uM < 2.5) { // lửa, khí bốc: v.y từ gốc tới ngọn, bị gặm dần từ ngọn xuống
        float g = v.x * 6.28319 + uS, y = v.y, f = y * uL, t = uTime * 3.2;
        float n = vkNoise(vec2(cos(g) * 3.0 + 9.0, f * 2.6 - t)) * 0.38 + vkNoise(vec2(sin(g) * 3.0 + 31.0, f * 3.0 - t * 1.2)) * 0.34 + vkNoise(vec2(cos(g * 2.0) * 5.0 + 57.0, f * 7.0 - t * 2.1)) * 0.28;
        float s = n + (1.0 - y) * 0.7 - 0.56 - (1.0 - uOp) * 0.9; a = smoothstep(0.0, 0.22, s) * smoothstep(0.0, 0.08, y) * (0.35 + 0.65 * smoothstep(0.05, 0.6, vF)) * 0.9;
        if (uE > 2.5 && uE < 3.5) { c = mix(vec3(0.75, 0.05, 0.01), vec3(1.9, 0.42, 0.04), smoothstep(0.02, 0.28, s)); c = mix(c, vec3(2.3, 0.95, 0.14), smoothstep(0.34, 0.75, s)); phu = 0.8; }
        else { a *= 0.75; c = mix(d * 1.3, uC * 1.3 + 0.6, smoothstep(0.2, 0.6, s)); }
      } else if (uM < 3.5) { // lóe: tụ vào rồi bung ra, tia theo hệ
        vec2 p = v * 2.0 - 1.0; float r = length(p), g = atan(p.y, p.x) / 6.28319 + 0.5, no = smoothstep(0.3, 0.42, uK), tan = 1.0 - smoothstep(0.45, 1.0, uK), tia = 0.0;
        float id = floor(g * 26.0), h = vkHash(vec2(id, uS)), tu = 1.0 - uK / 0.36, hut = smoothstep(0.35, 0.0, abs(fract(g * 26.0) - 0.5)) * step(0.55, h) * smoothstep(0.12, 0.0, abs(r - (0.15 + 0.75 * tu * (0.6 + 0.4 * h)))) * step(uK, 0.36);
        float R = mix(0.35, 1.0, smoothstep(0.3, 0.7, uK));
        if (uE < 0.5) { vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * p; tia = max(0.018 / (abs(q.y) + 0.012) * smoothstep(R, 0.0, abs(q.x)), 0.014 / (abs(q.x) + 0.012) * smoothstep(R * 0.6, 0.0, abs(q.y))); tia = max(0.0, tia - 0.08); }
        else if (uE < 1.5) { float j = floor(uTime * 24.0), w = (vkNoise(vec2(r * 7.0, floor(g * 7.0) + j)) - 0.5) * 0.6, z = abs(fract(g * 7.0 + w) - 0.5); tia = smoothstep(0.05 / max(r, 0.15), 0.0, z) * smoothstep(R, R * 0.3, r) * step(0.35, vkHash(vec2(floor(g * 7.0), j))); }
        else if (uE < 2.5) { float z = abs(fract(g * 6.0) - 0.5) / 6.0 * 6.28319 * r, n1 = smoothstep(0.025, 0.0, abs(z - abs(fract(r * 5.0) - 0.5) * 0.16)) * step(0.25, r); tia = (smoothstep(0.03, 0.0, z) + n1 * 0.6) * smoothstep(R, R * 0.6, r); }
        else if (uE < 3.5) { float n = vkNoise(vec2(g * 18.0, r * 4.0 - uTime * 6.0) + uS); tia = smoothstep(0.0, 0.25, n * 0.75 + 0.35 - r / R) * 0.7; }
        else if (uE < 4.5) { float z = fract(g * 4.0 + r * 1.3 - uK * 1.6); tia = smoothstep(0.55, 0.95, z) * smoothstep(1.0, 0.96, z) * smoothstep(R, R * 0.6, r) * smoothstep(0.15, 0.4, r); }
        else { float z = abs(fract(g * 8.0) - 0.5); tia = smoothstep(0.12, 0.0, z) * smoothstep(R, R * 0.2, r) + smoothstep(0.05, 0.0, abs(r - R * 0.7)) * 0.6; }
        float loi = pow(max(0.0, 1.0 - r / (0.42 * R)), 2.0); a = (hut * 0.8 + (min(tia, 1.2) + loi * 0.9) * no * tan) * smoothstep(1.0, 0.85, r) * uOp; c = mix(d * 1.7, vec3(2.8), clamp(loi * 0.9 + tia * 0.35, 0.0, 1.0));
      } else if (uM < 4.5) { // dấu nứt trên đất: nóng sáng rồi nguội, để lại vệt sạm
        vec2 p = v * 2.0 - 1.0; float r = length(p), g = atan(p.y, p.x) / 6.28319 + 0.5, id = mod(floor(g * 11.0), 11.0), h = vkHash(vec2(id, uS)), b = r * 8.0, zig = mix(vkHash(vec2(floor(b), id + uS)), vkHash(vec2(floor(b) + 1.0, id + uS)), fract(b)), w = fract(g * 11.0) - 0.5 - (zig - 0.5) * 0.55;
        float dai = 0.5 + 0.48 * h, hien = smoothstep(uL, uL - 0.12, r), net = smoothstep(0.085 * (1.0 - r / dai) / max(r, 0.12) * 0.55, 0.0, abs(w)) * smoothstep(dai, dai - 0.15, r);
        float ngang = smoothstep(0.035, 0.0, abs(vkNoise(p * 5.0 + uS * 3.0) - 0.5)) * smoothstep(0.6, 0.2, r), n = max(net, ngang * 0.8) * hien, nong = 1.0 - smoothstep(0.0, 0.65, uK), sam = smoothstep(0.85, 0.1, r + vkNoise(p * 6.0 + uS) * 0.35) * 0.34 * hien;
        float het = 1.0 - smoothstep(0.55, 1.0, uK); a = clamp(max(n * 0.95, sam), 0.0, 1.0) * het * uOp; c = mix(d * 0.12, mix(d * 1.8, vec3(2.6), n * nong * nong * 0.7), clamp(n * (0.25 + nong), 0.0, 1.0)); phu = 0.95;
        if (uE > 1.5 && uE < 2.5) { c = mix(uC * 0.95, vec3(1.7), n); a *= 0.8; }
      } else if (uM < 5.5) { // luồng xoáy trên đĩa
        vec2 p = v * 2.0 - 1.0; float r = length(p), g = atan(p.y, p.x) / 6.28319 + 0.5, n = vkNoise(p * 4.0 + uS + uTime), z = fract(g * 3.0 + r * uL - uTime * 2.4 + n * 0.18), s = vkNoise(vec2(r * 22.0, g * 6.0 + uS));
        float vanh = smoothstep(0.18, 0.5, r) * smoothstep(1.0, 0.9, r); a = (smoothstep(0.0, 0.75, z) * smoothstep(1.0, 0.86, z) * (0.35 + 0.7 * s) + smoothstep(0.86, 0.93, r) * smoothstep(1.0, 0.95, r) * 0.5) * vanh * uOp; c = mix(d * 1.5, uC + 1.2, smoothstep(0.55, 0.9, z) * s * 1.2);
        if (uE > 0.5 && uE < 1.5) { float m = smoothstep(1.0, 0.25, r + n * 0.45), ch = smoothstep(0.05, 0.0, abs(vkNoise(p * 4.5 + floor(uTime * 12.0)) - 0.5)); a = m * (0.55 + 0.35 * z) * uOp; c = mix(vec3(0.05, 0.03, 0.12), d * 1.1, z * s * 0.8) + (uC + 0.8) * ch * step(0.55, vkHash(vec2(floor(uTime * 12.0), 3.0))); phu = 0.9; }
      } else { // phiến giáp băng
        vec2 p = abs(v * 2.0 - 1.0); float h = max(p.x * 0.866 + p.y * 0.5, p.y), n = vkNoise(v * 7.0 + uS), m = smoothstep(0.97, 0.94, h), vien = smoothstep(0.78, 0.92, h), quet = smoothstep(0.12, 0.0, abs(fract(v.x * 0.4 + v.y * 0.5 - uTime * 0.6) - 0.5));
        a = m * (vien * 0.85 + 0.12 + 0.25 * smoothstep(0.05, 0.0, abs(n - 0.5)) + quet * 0.3) * uOp; c = mix(d * 1.5, vec3(2.4), vien * 0.45 + quet * 0.4);
      }
      a = clamp(a, 0.0, 1.0); gl_FragColor = vec4(c * a, a * phu); }`,
}), m => { const N = m.uniforms; N.uK.value = 0; N.uL.value = 1; N.uOp.value = 1; N.uS.value = Math.floor(rieng() * 60); });
// lưới (nu x nv ô) từ hàm f(u, v) trả [x, y, z]
const luoi = (k, nu, nv, f) => fxg(k, () => {
  const P = [], T = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); T.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
});
const HINH = {
  // cung chém 200 độ quanh người, giữa cung ở +z, lưỡi khum xuống để nhìn ngang vẫn thấy bề mặt
  cung: () => luoi('cung', 40, 3, (u, v) => { const t = (u - 0.5) * 3.5, r = 1.0 + 1.45 * v; return [Math.sin(t) * r, 0.42 * (1 - v) * (1 - v) - 0.1 * v, Math.cos(t) * r]; }),
  // lưỡi kiếm khí: trăng khuyết khum lòng máng
  luoi: () => luoi('luoi', 32, 4, (u, v) => { const t = (u - 0.5) * 2.7, r = 0.85 + 1.1 * v; return [Math.sin(t) * r, 0.5 * Math.pow(1 - v, 1.4), Math.cos(t) * r - 0.4]; }),
  // tấm vuông đứng, tâm ở gốc
  tam: () => fxg('tam', () => new THREE.PlaneGeometry(2, 2)),
  // tấm vuông nằm trên đất
  san: () => fxg('san', () => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); return g; }),
  // vệt dài 1 m: đầu ở gốc toạ độ, đuôi về phía -z, hai mặt chéo nhau
  vet: () => fxg('vet', () => { const P = [], T = [], N = [], I = []; for (const [x, y] of [[1, 0], [0, 1]]) { const b = P.length / 3; for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(x * s * 0.5, y * s * 0.5, k - 1); T.push(k, s * 0.5 + 0.5); N.push(y, x, 0); } I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }),
  // ống loe theo +z, dài 1, miệng bán kính 1
  phun: () => luoi('phun', 24, 8, (u, v) => { const a = u * 6.28319, r = 0.06 + 0.94 * Math.pow(v, 0.8); return [Math.cos(a) * r, Math.sin(a) * r, v]; }),
  // vành đứng quanh gốc: bán kính 1, cao 1, ngọn hơi loe
  vanh: () => luoi('vanh', 40, 5, (u, v) => { const a = u * 6.28319, r = 1 + 0.16 * v * v; return [Math.cos(a) * r, v, Math.sin(a) * r]; }),
  // sáu phiến giáp lục giác quanh người
  giap: () => fxg('giap', () => { const P = [], T = [], N = [], I = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28319, s = Math.sin(a), c = Math.cos(a), b = P.length / 3, y0 = i % 2 ? 0.75 : 1.25; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(s * 1.5 + c * x * 0.34, y0 + y * 0.39, c * 1.5 - s * x * 0.34); T.push(x / 2 + 0.5, y / 2 + 0.5); N.push(s, 0, c); } I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }),
};
// tạo một nét: hinh là tên trong HINH, net là tên trong NET, he là tên hoặc số hệ
export function net(hinh, loai, col, he = kindOf(col)) {
  const m = new THREE.Mesh(HINH[hinh](), netMat()), N = m.material.uniforms; N.uC.value.set(col); N.uM.value = NET[loai]; N.uE.value = HE[he] ?? he; m.renderOrder = 6; return m;
}
// cho nét chạy trong dur giây: f(k 0..1, uniforms, dt, fx)
export function chay(g, m, dur, f) {
  g.scene.add(m); const N = m.material.uniforms; f(0, N, 0, null);
  g.fx.push({ kind: 'x', mesh: m, t: 0, upd: (q, dt) => { const k = Math.min(1, q.t / dur); f(k, N, dt, q); return k >= 1; } });
  return m;
}
// ra nhanh, dừng êm
export const vut = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 4);
const diu = () => S.set.calm ? 0.35 : 1; // cài đặt giảm chớp
// lóe theo hệ, luôn quay mặt về máy quay. nay = bỏ nhịp tụ, bung ngay (dùng lúc va chạm)
export function loe(g, x, y, z, col, he, r, dur = 0.26, nay = true) {
  if (!rich()) return; const m = net('tam', 'loe', col, he), xoay = rieng() * 6.28; m.position.set(x, y, z); m.scale.setScalar(r);
  chay(g, m, dur, (k, N) => { m.quaternion.copy(g.camera.quaternion); if (he !== 'kiem') m.rotateZ(xoay); N.uK.value = nay ? 0.36 + 0.64 * k : k; N.uOp.value = diu(); });
}
// dấu nứt trên đất, tan chậm: phần dư chấn của đòn nặng
export function nut(g, c, col, he, r, dur = 1.1) {
  if (!rich()) return; const m = net('san', 'nut', col, he); m.position.set(c.x, g.ground(c.x, c.z) + 0.06, c.z); m.rotation.y = rieng() * 6.28; m.scale.setScalar(r); m.renderOrder = 1;
  chay(g, m, dur, (k, N) => { N.uK.value = k; N.uL.value = 1.15 * vut(k * dur / 0.16) + 0.01; });
}
// vành khí hoặc lửa bung ra từ tâm rồi rã
export function vanh(g, c, col, he, r0, r1, cao, dur = 0.5) {
  if (!rich()) return; const m = net('vanh', 'lua', col, he); m.position.set(c.x, g.ground(c.x, c.z) + 0.02, c.z);
  chay(g, m, dur, (k, N) => { const r = r0 + (r1 - r0) * vut(k); m.scale.set(r, cao * (0.35 + 0.65 * Math.sin(Math.min(1, k * 1.6) * 1.57)), r); N.uOp.value = 1 - k * k; });
}
// mẫu để warmFx dịch sẵn shader
export const mauNet = () => net('tam', 'loe', 0xffffff, 0);

// vệt kiếm của đòn đánh thường: 2 nhát quét ngang (trái->phải, phải->trái) và 1 nhát đâm thẳng
export function swingFx(g, u, f) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const y = u.pos.y + 1.05;
  if (u.isPlayer) sfx('swing', u.combo);
  if (rich()) return u.combo !== 3 ? chemNgang(g, u, f, col, y) : damThang(g, u, f, col, y);
  if (u.combo !== 3) {
    const d = u.combo === 1 ? 1 : -1; // 1: trái -> phải
    const mesh = new THREE.Mesh(crescentGeo(), crescentMat(col));
    mesh.position.set(u.pos.x, y, u.pos.z);
    mesh.rotation.set(0, u.yaw + d * 0.9, d * 0.14); mesh.scale.set(1.15, 1, 0.55); mesh.renderOrder = 6;
    g.scene.add(mesh);
    g.fx.push({ kind: 'swing', mesh, t: 0, upd: (fx, dt) => {
      const k = fx.t / 0.22, m = Math.min(1, k * 1.5);
      mesh.rotation.y = u.yaw + d * (0.9 - 1.8 * m);
      mesh.scale.set(1.15 + k * 0.25, 1, 0.55 + m * 0.75);
      mesh.material.uniforms.uOp.value = Math.max(0, 1 - k * k);
      return k >= 1;
    } });
    const sp = u.pos.clone().addScaledVector(f, 1.8);
    g.parts.emit(sp.x, y, sp.z, { n: 8, col, col2: 0xffffff, spd: 4, life: 0.25, size: 0.2, flat: true });
  } else {
    // mũi đâm: cột sáng mảnh phóng dọc hướng nhìn + vòng xung kích ở mũi
    const geo = fxg('thrust', () => { const g = new THREE.ConeGeometry(0.22, 4.6, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 2.3); return g; });
    const mat = glowMat(col, 2.2, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(u.pos.x, y, u.pos.z); mesh.rotation.y = u.yaw; mesh.renderOrder = 6;
    g.scene.add(mesh);
    g.fx.push({ kind: 'thrust', mesh, t: 0, upd: (fx) => {
      const k = fx.t / 0.24;
      mesh.scale.set(1 - k * 0.6, 1 - k * 0.6, 0.5 + Math.min(1, k * 3) * 0.7);
      mat.opacity = 0.9 * (1 - k);
      return k >= 1;
    } });
    const tp = u.pos.clone().addScaledVector(f, 4.2);
    const rg = new THREE.Mesh(fxg('ring', () => new THREE.RingGeometry(0.6, 0.95, 32)), addMat(col, 0.9));
    rg.position.set(tp.x, y, tp.z); rg.rotation.y = u.yaw; g.scene.add(rg);
    g.fx.push({ kind: 'thrustRing', mesh: rg, t: 0, upd: (fx) => { const k = fx.t / 0.3; rg.scale.setScalar(0.4 + k * 1.6); rg.material.opacity = 0.9 * (1 - k); return k >= 1; } });
    g.parts.emit(tp.x, y, tp.z, { n: 14, col, col2: 0xffffff, spd: 6, life: 0.3, size: 0.24 });
  }
}
// nhát quét: lưỡi sáng chạy hết cung trong 0,1 giây rồi rã thành tơ; nhát hai ngược chiều và nghiêng ngược lại
function chemNgang(g, u, f, col, y) {
  const d = u.combo === 1 ? 1 : -1, x0 = u.pos.x, z0 = u.pos.z, yaw = u.yaw;
  for (const [cham, to, day] of [[0, 1.08, 1], [0.045, 1.3, 0.5]]) { // nét chính, rồi dư ảnh mỏng đuổi theo
    const m = net('cung', 'chem', col, 0); m.position.set(x0, y, z0); m.rotation.set(0, yaw, d * 0.17); m.scale.set(to * d, 1, to);
    chay(g, m, 0.34 + cham, (k, N) => { const t = k * (0.34 + cham) - cham, q = vut(t / 0.17); m.visible = t >= 0; m.position.set(u.pos.x, y, u.pos.z); N.uK.value = 0.12 + 1.15 * q; N.uL.value = 0.75; N.uOp.value = day * (1 - Math.max(0, t - 0.09) / 0.25); });
  }
  g.parts.emit(x0 + f.x * 1.9, y, z0 + f.z * 1.9, { n: 8, col, col2: 0xffffff, spd: 4, life: 0.25, size: 0.16, flat: true, vx: f.z * d * 5, vz: -f.x * d * 5 });
}
// nhát đâm: vệt xuyên thẳng, khí bung quanh mũi kiếm, đất nứt nhẹ
function damThang(g, u, f, col, y) {
  const x0 = u.pos.x, z0 = u.pos.z, tx = x0 + f.x * 4.2, tz = z0 + f.z * 4.2;
  const m = net('vet', 'tia', col, 0); m.rotation.y = u.yaw;
  chay(g, m, 0.32, (k, N) => { const q = 1.6 + 3.7 * vut(k * 2.2); m.position.set(x0 + f.x * q, y, z0 + f.z * q); m.scale.set(1.15 * (1 - k * 0.7), 1.15 * (1 - k * 0.7), 4.6); N.uOp.value = 1 - k * k; });
  const ong = net('phun', 'lua', col, 0); ong.rotation.y = u.yaw + Math.PI; // nón khí ngược về sau, ôm mũi đâm
  chay(g, ong, 0.3, (k, N) => { const q = 2.4 + 2.2 * vut(k * 2); ong.position.set(x0 + f.x * q, y, z0 + f.z * q); const r = 0.25 + 0.75 * vut(k); ong.scale.set(r, r, 1.9); N.uOp.value = 0.95 * (1 - k); });
  loe(g, tx, y, tz, col, 'kiem', 1.5, 0.24); nut(g, { x: x0 + f.x * 3.4, z: z0 + f.z * 3.4 }, col, 'kiem', 1.5, 0.8);
  g.parts.emit(tx, y, tz, { n: 14, col, col2: 0xffffff, spd: 5, life: 0.3, size: 0.18, vx: f.x * 7, vz: f.z * 7 });
}
export function wave(g, u, mul, scale = 1, cosmetic = false, el = null) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const R = rich(), mesh = R ? net('luoi', 'chem', col, 0) : new THREE.Mesh(crescentGeo(), crescentMat(col));
  if (R) { const N = mesh.material.uniforms; N.uK.value = 1.3; N.uL.value = 4; }
  const f = dirOf(u.yaw).clone();
  mesh.position.copy(u.pos).add(f.clone().multiplyScalar(1)); mesh.position.y += 1.0;
  mesh.rotation.set(0, u.yaw, (Math.random() < 0.5 ? -1 : 1) * rnd(0.45, 0.8)); mesh.scale.setScalar(scale * 1.15);
  g.scene.add(mesh);
  g.parts.emit(mesh.position.x, mesh.position.y, mesh.position.z, { n: 16, col, col2: 0xffffff, spd: 5, life: 0.35, size: 0.28, flat: true });
  g.projs.push({ kind: 'wave', src: u, team: u.team, mesh, vel: f.multiplyScalar(24), life: 0.85, r: 1.6 * scale, mul, hit: new Set(), pierce: true, cosmetic, el });
  if (!R) return;
  const p = g.projs[g.projs.length - 1], sau = net('luoi', 'chem', col, 0), vet = net('san', 'tia', col, 0); // dư ảnh theo sau và vệt rẽ đất
  const bam = (m, dat) => chay(g, m, 1.6, (k, N, dt, q) => {
    const con = g.projs.includes(p); if (!con && q) q.t = 9; const s = mesh.scale.x, vx = p.vel.x / 24, vz = p.vel.z / 24, l = 1.1 + Math.min(1.6, k * 18), o = Math.min(1, p.life * 2.2);
    if (dat) { const x = mesh.position.x - vx * l, z = mesh.position.z - vz * l; m.position.set(x, g.ground(x, z) + 0.07, z); m.rotation.y = Math.atan2(vx, vz) - Math.PI / 2; m.scale.set(l + 0.5, 1, 0.75 * s); N.uOp.value = 0.7 * o; }
    else { m.position.copy(mesh.position).addScaledVector(p.vel, -0.035); m.quaternion.copy(mesh.quaternion); m.scale.setScalar(s * 0.86); N.uK.value = 1.3; N.uL.value = 4; N.uOp.value = 0.6 * o; }
  });
  bam(sau, false); bam(vet, true); loe(g, mesh.position.x, mesh.position.y, mesh.position.z, col, 'kiem', 1.3 * scale, 0.2);
}
export function swordRain(g, u, c, mul, cosmetic = false, o = {}) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const R = o.r || 3.4, N = o.n || 10;
  // trận pháp phù văn dưới chân mục tiêu
  if (o.sigil !== false) {
    const sg = sigilMesh(col, R + 0.4, 0); sg.position.set(c.x, g.ground(c.x, c.z) + 0.07, c.z); g.scene.add(sg);
    g.fx.push({ kind: 'sigil', mesh: sg, t: 0, dur: 1.5, spin: 1.2 });
  }
  for (let i = 0; i < N; i++) {
    const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * R;
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, gy = g.ground(x, z);
    const mesh = flyingSword(col);
    mesh.rotation.set(Math.PI + rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12)); mesh.position.set(x, gy + 14, z); mesh.visible = false;
    g.scene.add(mesh);
    g.fx.push({ kind: 'sword', mesh, col, t: -i * 0.07 - 0.25, x, z, gy, src: u, mul, cosmetic, el: o.el, aim: !cosmetic && i < N * (o.aim || 0) ? { c, R } : null });
  }
  g.ring(c, col, R + 0.2, 0.9, 0.25);
}
// một thanh kiếm của mưa kiếm: f.t âm là còn chờ. Thời điểm chạm đất (0,22 giây) và sát thương không được đổi
export function kiemRoi(g, f, dt) {
  if (f.t >= 0) {
    if (f.aim) { const L = g.foes(f.src).filter(o => d2(o.pos, f.aim.c) < f.aim.R + 3), o = L.length && pick(L); f.aim = null; if (o) { f.x = o.pos.x + rnd(-0.5, 0.5); f.z = o.pos.z + rnd(-0.5, 0.5); f.gy = g.ground(f.x, f.z); f.mesh.position.set(f.x, f.gy + 14, f.z); } }
    f.mesh.visible = true;
    const k = Math.min(1, f.t / 0.22);
    f.mesh.position.y = f.gy + 12.9 * (1 - k * k) + 1.25; // cắm ngập mũi, lưỡi còn trên mặt đất
    if (f.landed) { const q = f.t - 0.22, l = 0.16 * Math.exp(-q * 9) * Math.sin(q * 70); f.mesh.rotation.x = Math.PI + (f.rx ??= f.mesh.rotation.x - Math.PI) + l; } // thân kiếm rung rồi lặng
    if (k >= 1 && !f.landed) {
      f.landed = true;
      g.parts.emit(f.x, f.gy + 0.2, f.z, { n: 14, col: f.col, col2: 0xffffff, spd: 5, life: 0.45, size: 0.3, flat: true });
      if (rich()) nut(g, f, f.col, 'kiem', 1.35, 0.5); else g.ring({ x: f.x, z: f.z }, f.col, 1.6, 0.35);
      if (!f.cosmetic) for (const o of g.foes(f.src)) if (Math.hypot(o.pos.x - f.x, o.pos.z - f.z) < 1.9 + o.r) g.damage(f.src, o, f.mul, { el: f.el });
      if (f.src.isPlayer) g.shake = Math.max(g.shake, 0.08);
    }
    if (f.landed) setOpacity(f.mesh, Math.max(0, 1 - (f.t - 0.22) * 2.6));
    return f.t > 0.6;
  }
  return false;
}
// lóe sáng lúc khởi chiêu, gọi cho mọi chiêu. id: mã chiêu, el: hệ ('kim' là Kim Quang)
export function khoiChieu(g, u, id, el) {
  const c = ELEM[el]?.c || 0xffd76a;
  if (rich()) { // tụ sáng vào tay kiếm rồi bung theo hoa văn của hệ
    const ult = id.startsWith('ult:'), to = ult ? 1.8 : id.includes(':') ? 1.7 : 1.35, m = net('tam', 'loe', c, HE[el] ?? 0), xoay = el === 'kiem' ? 0 : rieng() * 6.28; m.scale.setScalar(to); m.renderOrder = 4;
    chay(g, m, ult ? 0.36 : 0.3, (k, N) => { m.position.set(u.pos.x + Math.sin(u.yaw) * 0.55, u.pos.y + 1.25, u.pos.z + Math.cos(u.yaw) * 0.55); m.quaternion.copy(g.camera.quaternion); m.rotateZ(xoay); N.uK.value = k; N.uOp.value = (ult ? 0.55 : 0.85) * diu(); });
  }
  g.parts.emit(u.pos.x, u.pos.y + 1.1, u.pos.z, { n: 10, col: c, col2: 0xffffff, spd: 3, life: 0.3, size: 0.26, grav: 0, up: 0.4 });
}
