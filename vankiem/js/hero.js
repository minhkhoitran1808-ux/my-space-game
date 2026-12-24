// Vân Kiếm Lục — dáng người: mặt vẽ tay, tóc dải, áo lụa nhiều lớp. Dựng một lần cho mỗi vẻ ngoài rồi dùng chung khối
import * as THREE from 'three';
import { FIT_BY } from './fits.js';
import { patch } from './look.js';
const V3 = THREE.Vector3;
// ---------- chất liệu của người và linh thú ----------
// Cả nhân vật chỉ là một lưới, nên loại chất liệu nằm ở uv.x (phần nguyên) của từng đỉnh:
// 0 da · 1 vải · 2 tóc · 3 kim loại, ngọc · 4 da thuộc · 5 lông thú, rơm · 6 trơn · 7 lông vũ · 8 vạt áo có thêu · 9 vảy
// phần lẻ của uv.x là độ tự sáng (riêng vạt áo là góc quanh thân), uv.y là vị trí dọc theo dải (0 gốc, 1 ngọn)
let ramp;
function rampMap() { // ba nấc sáng như cũ nhưng mép nấc mềm, nên bóng không gãy theo từng mặt đa giác
  if (ramp) return ramp; const n = 64, d = new Uint8Array(n * 4), st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const x = (i + 0.5) / n; d.fill(Math.round(255 * (0.4 + 0.3 * st(0.4, 0.52, x) + 0.3 * st(0.66, 0.78, x))), i * 4, i * 4 + 3); d[i * 4 + 3] = 255; }
  ramp = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; return ramp;
}
const LOP_MAU = `{ float kc = floor(vkK.x + 0.001), al = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); vec3 q = vkBP;
  diffuseColor.rgb *= 1.0 - 0.24 * smoothstep(0.45, 0.95, al); // màu trắng chừa chỗ cho sáng tối, không cháy phẳng
  if (uDet > 0.0) { vec3 c = diffuseColor.rgb;
    if (kc == 1.0 || kc == 8.0) { vec2 u = vec2(q.x + q.z, q.y); float w = max(fwidth(u.x), fwidth(u.y)) * 150.0; c *= (0.94 + 0.12 * vkNoise(vec2(u.x * 16.0, q.y * 3.0))) * (1.0 + 0.025 * sin(u.x * 420.0) * sin(u.y * 420.0) * (1.0 - smoothstep(0.4, 1.2, w))); }
    if (kc == 8.0) { // hoa văn dệt: hàng mây cuộn sát gấu, bông chìm thưa trên thân vải
      float a = (vkK.x - 8.0) / 0.98; vec2 g = vec2(fract(a * 22.0) - 0.5, (vkK.y - 0.87) * 5.5), o = g - vec2(0.16, -0.05); float aa = fwidth(vkK.y) * 5.5 + 0.02;
      float m = smoothstep(aa + 0.035, 0.02, abs(length(g) - 0.3)) + smoothstep(aa + 0.03, 0.015, abs(length(o) - 0.13)) + smoothstep(aa + 0.03, 0.015, abs(abs(g.y) - 0.45));
      vec2 h = vec2(a * 12.0, vkK.y * 5.0); h.x += 0.5 * mod(floor(h.y), 2.0); vec2 f = fract(h) - 0.5; float r = length(f), b = smoothstep(0.05, 0.0, abs(r - 0.24 - 0.05 * cos(atan(f.y, f.x) * 6.0))) * step(vkK.y, 0.76) * 0.4 * (1.0 - smoothstep(0.05, 0.2, aa));
      c = mix(c, al > 0.3 ? c * vec3(0.7, 0.72, 0.78) : c * 1.7 + vec3(0.05, 0.035, 0.015), clamp(m, 0.0, 1.0) * 0.5 * (1.0 - smoothstep(0.12, 0.45, aa)) + b * 0.4); }
    else if (kc == 2.0) c *= 0.8 + 0.4 * vkNoise(vec2(q.x * 95.0 + q.z * 60.0, q.z * 95.0 + q.y * 5.0));
    else if (kc == 5.0) c *= 0.86 + 0.26 * vkNoise(vec2(q.x * 34.0 + q.y * 9.0, q.z * 15.0 + q.y * 26.0));
    else if (kc == 7.0) c *= 0.9 + 0.16 * smoothstep(0.2, 0.8, abs(fract(vkK.y * 13.0) - 0.5) * 2.0);
    else if (kc == 9.0) { vec2 u = vec2(vkK.x - 9.0, vkK.y); u = vec2(q.x * 15.0 + q.y * 9.0, q.z * 15.0); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 f = fract(u) - vec2(0.5, 0.0); c *= mix(1.0, 0.8 + 0.34 * smoothstep(0.62, 0.3, length(f)), 1.0 - smoothstep(0.3, 0.8, fwidth(u.y))); }
    diffuseColor.rgb = c; } }`;
const LOP_SANG = `{ float kc = floor(vkK.x + 0.001), kf = kc == 8.0 ? 0.0 : vkK.x - kc; vec3 al = diffuseColor.rgb;
  outgoingLight = min(outgoingLight, 0.62) + max(outgoingLight - 0.62, 0.0) * 0.42; // vai sáng mềm: áo trắng, lông trắng vẫn thấy nếp dưới nắng gắt
  if (uDet > 0.0) { vec3 gn = normalize((vec4(normal, 0.0) * viewMatrix).xyz), V = normalize(cameraPosition - vkWP), S = vec3(-0.62, 0.62, 0.48), H = normalize(V + S);
    float nh = max(dot(gn, H), 0.0), nv = max(dot(gn, V), 0.0), nl = dot(gn, S), lit = clamp(dot(outgoingLight, vec3(0.333)) / (dot(al, vec3(0.333)) + 0.02), 0.0, 1.2);
    if (kc == 0.0) outgoingLight += al * vec3(0.2, 0.045, 0.02) * exp(-nl * nl * 14.0) + al * vec3(0.08, 0.03, 0.02) * pow(1.0 - nv, 2.0); // da: ửng ấm ở mép bóng
    else if (kc == 1.0 || kc == 8.0) outgoingLight += (al * 0.7 + 0.06) * (smoothstep(0.86, 0.99, nh) * 0.16 + pow(1.0 - nv, 3.0) * 0.16) * lit; // lụa: bóng rộng, mờ
    else if (kc == 2.0) { vec3 T = normalize(vec3(0.0, 1.0, 0.0) - gn * gn.y + vec3(0.001)); float th = dot(T, normalize(H + gn * (vkNoise(vkBP.xz * 80.0) - 0.5) * 0.35)); outgoingLight += (al * 1.5 + vec3(0.05, 0.06, 0.09)) * pow(max(1.0 - th * th, 0.0), 26.0) * smoothstep(-0.1, 0.5, nl) * lit * 0.8; } // tóc: vệt bóng ngang lọn tóc
    else if (kc == 3.0) { float r = reflect(-V, gn).y; outgoingLight = outgoingLight * mix(0.55, 1.22, smoothstep(-0.25, 0.45, r)) + (al * 0.8 + 0.2) * (pow(nh, 60.0) * 0.9 + smoothstep(0.05, 0.0, abs(r - 0.3)) * 0.16) * lit; }
    else if (kc == 4.0 || kc == 9.0) outgoingLight += (al * 0.6 + 0.12) * smoothstep(0.93, 0.985, nh) * 0.34 * lit;
    else if (kc == 5.0 || kc == 7.0) outgoingLight += al * pow(1.0 - nv, 2.2) * 0.22 * lit;
  }
  outgoingLight += vkGl * kf * 1.15; }`;
/** vật liệu chung của người và linh thú; m là MeshToonMaterial tô theo màu đỉnh, hình khối phải có uv theo bảng trên */
export function lop(m) {
  m.gradientMap = rampMap(); patch(m, { rim: true }); const f = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    f(s); s.vertexShader = s.vertexShader.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying vec2 vkK; varying vec3 vkBP, vkGl;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvkK = uv; vkBP = position; vkGl = color.rgb;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying vec2 vkK; varying vec3 vkBP, vkGl; uniform float uDet;').replace('#include <color_fragment>', '#include <color_fragment>\n' + LOP_MAU)
      .replace('uRimK * (0.3 + 0.7 * diffuseColor.rgb)', 'uRimK * (0.12 + 0.6 * diffuseColor.rgb) * (0.65 + 0.35 * normal.y)').replace('#include <opaque_fragment>', LOP_SANG + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'vkLop'; return m;
}
const loai = o => o.geometry.userData.k ?? o.material.userData.k ?? (h => h === 0x33231c ? 0 : h ? 3 : 1)(o.material.emissive.getHex());
let D = 1; // độ chi tiết: 1 cho người chơi, nhỏ hơn cho đối thủ và dân làng
// dải thon uốn theo đường cong: tóc, viền áo, dây lụa
export function strand(pts, w, th = 0.45, face = [0, 0, 1], N = 16) {
  N = Math.max(6, Math.round(N * D));
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), pos = [], uv = [], idx = [], R = D < 1 ? 5 : 7, F = new V3(...face);
  for (let i = 0; i <= N; i++) {
    const k = i / N, p = c.getPoint(k), T = c.getTangent(k), S = new V3().crossVectors(T, F).normalize(), U = new V3().crossVectors(S, T).normalize();
    const q = k * (w.length - 1), j = Math.min(w.length - 2, Math.floor(q)), r = w[j] + (w[j + 1] - w[j]) * (q - j);
    for (let a = 0; a < R; a++) { const t = a / R * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r * th; pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y); uv.push(0, k); }
  }
  for (let i = 0; i < N; i++) for (let a = 0; a < R; a++) { const b = (a + 1) % R, p = i * R; idx.push(p + a, p + b, p + R + a, p + b, p + R + b, p + R + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// vạt áo xếp ly, có thể mở phía trước; màu chuyển dần xuống gấu
function cloth({ y0 = 0, y1, r0, r1, pl = 14, amp = 0.03, open = 0, c0, c1, trim, flat = 0.8, back = 0, drop = 0, pw = 0.8, k: kind = 8 }) {
  const N = D < 1 ? 44 : 72, H = D < 1 ? 7 : 12, pos = [], col = [], uv = [], idx = [], A = new THREE.Color(c0), B = new THREE.Color(c1), Tm = new THREE.Color(trim ?? c1);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) {
    const k = j / H, u = i / N, a = open + u * (Math.PI * 2 - open * 2), f = Math.pow(k, pw);
    const r = r0 + (r1 - r0) * f + Math.cos(a * pl) * amp * k + Math.cos(a * 3 + 1) * amp * 0.6 * k, bk = (1 - Math.cos(a)) / 2;
    const y = y0 + (y1 - y0 - drop * bk) * k;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r * flat - back * bk * k);
    const edge = j >= H - 0 || (open && (i < 2 || i > N - 2)), c = edge ? Tm : A.clone().lerp(B, Math.pow(k, 1.8));
    // lòng nếp gấp và sát thắt lưng tối hơn, ngả lam: có khối cả khi tắt bóng đổ
    const e = edge ? 0 : 0.3 * Math.sqrt(k) * (0.5 - 0.5 * Math.cos(a * pl)) + 0.16 * Math.max(0, 1 - k * 5); col.push(c.r * (1 - e), c.g * (1 - e * 0.94), c.b * (1 - e * 0.8)); uv.push(u * 0.98, k);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i; idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.userData.k = kind; g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (p, n = D < 1 ? 16 : 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
// khối đầu: xương hàm thon, hốc mắt lõm nhẹ, gò má, sống mũi, môi và cằm nhô
let FX = 0; // 1: nét nữ
const gs = (x, s) => Math.exp(-x * x / (s * s));
function headGeo(ph0 = 0, phL = Math.PI * 2, t0 = 0, tL = Math.PI, k = 1) {
  const g = new THREE.SphereGeometry(1, D < 1 ? 26 : phL > 6 ? 60 : 44, D < 1 ? 20 : phL > 6 ? 46 : 40, ph0, phL, t0, tL), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = Math.max(0, -y), jaw = 1 - (FX ? 0.45 : 0.36) * Math.pow(d, 1.7), ax = Math.abs(x), f = z > 0 ? Math.min(1, z * 1.6) : 0;
    x *= jaw; z = z * (1 - 0.22 * d * d) + d * d * 0.12;
    let o = 0; if (f) {
      o -= 0.045 * gs(ax - 0.36, 0.17) * gs(y - 0.06, 0.13);             // hốc mắt
      o += 0.03 * gs(ax - 0.42, 0.2) * gs(y + 0.26, 0.16);               // gò má
      o += 0.02 * gs(x, 0.5) * gs(y - 0.27, 0.12) * (FX ? 0.4 : 1);      // xương mày
      const b = Math.max(0, Math.min(1, (0.14 - y) / 0.44));             // sống mũi dốc dần tới chóp
      if (y < 0.16 && y > -0.42) o += (0.03 + 0.115 * b * b) * gs(x, 0.055 + 0.055 * b) * (y < -0.3 ? Math.max(0, 1 - (-0.3 - y) / 0.09) : 1);
      o += 0.03 * gs(x, 0.2) * (gs(y + 0.53, 0.05) + gs(y + 0.62, 0.055)); // môi
      o += 0.04 * gs(x, 0.22) * gs(y + 0.86, 0.13);                       // cằm
    }
    z += o * f; p.setXYZ(i, x * 0.148 * k, y * 0.182 * k, z * 0.158 * k);
  }
  g.computeVertexNormals();
  // pháp tuyến pha với hình cầu: bóng trên mặt chuyển mịn, không loang lổ theo từng nét nhỏ
  const n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); w.set(p.getX(i) / 0.0219, p.getY(i) / 0.0331, p.getZ(i) / 0.025).normalize(); w.z += 0.25; w.normalize(); v.lerp(w, 0.78).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
function faceTex(V, shut) {
  const c = document.createElement('canvas'), z = D < 1 ? 512 : 1024; c.width = c.height = z; const x = c.getContext('2d'); x.scale(z / 1024, z / 1024);
  for (const s of [-1, 1]) {
    x.save(); x.translate(512 + s * 178, 470); x.scale(s * (FX ? 1.17 : 1.08), FX ? 1.2 : 0.98); // mắt: đuôi mắt hướng ra ngoài
    if (shut) { // nhắm mắt nhập định: mi cong xuống, hàng mi dài
      x.strokeStyle = '#17121a'; x.lineCap = 'round'; x.lineWidth = 15; x.beginPath(); x.moveTo(-86, 14); x.quadraticCurveTo(10, 62, 108, 8); x.stroke();
      x.lineWidth = 7; for (const [a, b, d, e] of [[60, 34, 78, 56], [84, 24, 106, 42], [104, 10, 130, 22]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
    } else {
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-88, 14); x.quadraticCurveTo(-30, -66, 60, -46); x.quadraticCurveTo(98, -30, 104, -8); x.quadraticCurveTo(66, 56, -14, 54); x.quadraticCurveTo(-70, 46, -88, 14); x.fill(); x.save(); x.clip();
    const g = x.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, V.eye0); g.addColorStop(1, V.eye1); x.fillStyle = g; x.beginPath(); x.ellipse(8, 0, 48, 62, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(14,10,22,.75)'; x.lineWidth = 7; x.stroke(); const e = x.createRadialGradient(8, 34, 4, 8, 26, 44); e.addColorStop(0, 'rgba(255,255,255,.55)'); e.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = e; x.fillRect(-50, -10, 116, 76); // viền tròng và ánh hắt dưới đáy mắt
    x.fillStyle = '#0c0a12'; x.beginPath(); x.ellipse(8, -2, 21, 30, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(20,12,24,.35)'; x.fillRect(-110, -70, 230, 34);
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(8 - s * 16, -20, 14, 17, 0, 0, 7); x.fill(); x.beginPath(); x.arc(8 + s * 18, 24, 7, 0, 7); x.fill();
    x.strokeStyle = '#17121a'; x.lineCap = 'round'; x.lineWidth = 17; x.beginPath(); x.moveTo(-90, 12); x.quadraticCurveTo(-30, -70, 60, -50); x.quadraticCurveTo(100, -34, 124, -18); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(-10, 56); x.quadraticCurveTo(60, 54, 100, 2); x.stroke(); x.lineWidth = 4; x.strokeStyle = 'rgba(90,50,50,.55)'; x.beginPath(); x.moveTo(-50, -62); x.quadraticCurveTo(20, -92, 92, -56); x.stroke();
    }
    x.fillStyle = V.brow; x.beginPath(); x.moveTo(-88, -108 + V.stern * 26); x.quadraticCurveTo(10, -160, 130, -120 - V.stern * 14); x.quadraticCurveTo(20, FX ? -136 : -122, -86, (FX ? -92 : -76) + V.stern * 26); x.fill();
    const b = x.createRadialGradient(20, 110, 5, 20, 110, 90); b.addColorStop(0, `rgba(235,110,100,${FX ? 0.34 : 0.2})`); b.addColorStop(1, 'rgba(235,110,100,0)'); x.fillStyle = b; x.fillRect(-100, 20, 240, 190); x.restore();
  }
  // bóng dưới chóp mũi, hai môi
  x.fillStyle = 'rgba(150,80,66,.28)'; x.beginPath(); x.ellipse(512, 640, 40, 12, 0, 0, 7); x.fill();
  const lip = FX ? '#c9525a' : '#b0685c', m = V.smile;
  x.fillStyle = lip; x.globalAlpha = FX ? 0.95 : 0.7; x.beginPath(); x.moveTo(444, 738 - m * 0.35); x.quadraticCurveTo(486, 716, 512, 726); x.quadraticCurveTo(538, 716, 580, 738 - m * 0.35); x.quadraticCurveTo(512, 748 + m * 0.6, 444, 738 - m * 0.35); x.fill();
  x.globalAlpha = FX ? 0.8 : 0.5; x.beginPath(); x.moveTo(456, 742 - m * 0.2); x.quadraticCurveTo(512, 750 + m * 0.6, 568, 742 - m * 0.2); x.quadraticCurveTo(512, 788 + m * 0.4, 456, 742 - m * 0.2); x.fill(); x.globalAlpha = 1;
  x.strokeStyle = '#6e2f30'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(440, 736 - m * 0.4); x.quadraticCurveTo(512, 746 + m * 0.65, 584, 736 - m * 0.4); x.stroke();
  if (V.mark) { x.fillStyle = V.mark; x.beginPath(); x.moveTo(512, 210); x.quadraticCurveTo(536, 262, 512, 322); x.quadraticCurveTo(488, 262, 512, 210); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Bạch Y Kiếm Tiên: vẻ mặc định của người chơi
const TIEN = { eye0: '#1d4a5a', eye1: '#6fe0d0', brow: '#2a2228', stern: 0, smile: 14, mark: '#e0524a', hair: 0x2a2630, hi: 0x4a4658, robe: 0xe4eef0, robe2: 0x7fd6c8, inner: 0xdff3ee, hem: 0xb9ebe0, trim: 0x2f9a8c, belt: 0x2a7a72, metal: 0xe8c878, skin: 0xffe2cc, wide: 1, long: 1 };
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const hx = n => '#' + n.toString(16).padStart(6, '0');
// vẻ ngoài từ bảng màu áo: robe, robe2, hair + tùy chọn wide (tay áo rộng), long (tóc xõa), stern, eye
export const HAIRS = ['Nửa búi buông dài', 'Đuôi ngựa cao', 'Tóc ngắn', 'Búi đạo sĩ', 'Song hoàn kế'];
function styleOf(L) {
  let V; const fit = Object.hasOwn(FIT_BY, L.fit ?? '') ? L.fit : null, own = fit && L.robe === undefined ? FIT_BY[fit].c : null;
  if (L.robe === undefined && !fit) V = { ...TIEN };
  else {
    const r = own ? own[0] : L.robe, q = own ? own[1] : L.robe2 ?? 0x2f8a7e, light = new THREE.Color(r).getHSL({}).l > 0.45;
    V = { ...TIEN, eye0: hx(mix(0x8a5a3a, 0x120a10, 0.7)), eye1: hx(0x8a5a3a), mark: null, hair: 0x1b1820, robe: r, robe2: mix(r, q, 0.62), inner: light ? mix(r, 0xffffff, 0.45) : mix(r, 0x0c0e16, 0.45), hem: mix(r, q, 0.35), trim: q, belt: mix(q, 0x101418, 0.35), metal: 0xe0b860, skin: 0xfbdac0 };
  }
  if (own) Object.assign(V, { eye0: TIEN.eye0, eye1: TIEN.eye1, mark: TIEN.mark, hair: TIEN.hair, hi: TIEN.hi, brow: TIEN.brow, skin: TIEN.skin }); // màu gốc của bộ: giữ nguyên mặt mũi
  if (L.eye !== undefined) { V.eye0 = hx(mix(L.eye, 0x120a10, 0.7)); V.eye1 = hx(L.eye); }
  if (L.hair !== undefined) V.hair = L.hair;
  if (L.skin !== undefined) V.skin = L.skin;
  if (L.mark !== undefined) V.mark = L.mark ? hx(L.mark) : null;
  if (L.stern) { V.stern = L.stern === 1 ? 1 : 0; V.smile = L.stern === 1 ? -4 : 34; } // 1 lạnh lùng · 2 tươi cười
  if (L.hair !== undefined || L.robe !== undefined) { V.hi = mix(V.hair, 0x9aa0c0, 0.22); V.brow = hx(mix(V.hair, 0x1a1216, 0.35)); }
  V.wide = L.wide ?? 1; V.sex = L.sex ? 1 : 0; V.hs = L.hs ?? (L.long ?? 1 ? 0 : 1); V.long = V.hs !== 1; V.armor = L.armor; V.cape = L.cape; V.fit = fit;
  if (fit) V.wide = fit === 'vayxoe' ? 1 : 0; // tay áo theo bộ
  return V;
}
// ---------- trang phục: mỗi bộ có khối riêng cho chân, vạt áo, tay, thân và đầu ----------
const O0 = [0, 0, 0], I1 = [1, 1, 1], DS2 = { side: THREE.DoubleSide }, GOLD = { emissive: 0x4a3000 }, STRAW = 0xd9bd7c, STRAW2 = 0x9a7540;
const FURC = V => mix(V.robe, 0xffffff, 0.72);
const ring = (r, t, n = 28) => new THREE.TorusGeometry(r, t, D < 1 ? 5 : 7, D < 1 ? 18 : n);
// vòng lông: ống tròn có chùm lông lởm chởm, k là độ xù
function furRing(rx, rz, t, k = 0.35) {
  const n = D < 1 ? 26 : 46, m = D < 1 ? 6 : 9, g = new THREE.TorusGeometry(1, 0.5, m, n), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)), q = Math.hypot(p.getX(i), p.getY(i)) - 1, z = p.getZ(i), b = Math.atan2(z, q), ia = Math.round(a / (Math.PI * 2) * n), ib = Math.round(b / (Math.PI * 2) * m) % m;
    const f = t * (1 + k * Math.sin(ia * 2.4 + ib * 1.9) * Math.cos(ia * 1.1 - ib * 2.7)); // cùng góc thì cùng độ xù nên mép ống khép kín
    p.setXYZ(i, Math.sin(a) * (rx + Math.cos(b) * f), Math.sin(b) * f, Math.cos(a) * (rz + Math.cos(b) * f));
  }
  g.computeVertexNormals(); g.userData.k = 5; return g;
}
function fitLeg(g, Y, V, M, part, S) {
  const dark = M.get(0x1c1a22), pant = M.get(Y === 'aolong' ? mix(V.robe2, 0x20242e, 0.5) : mix(V.robe, 0x14141c, 0.45), DS2), skin = M.get(V.skin, { emissive: 0x33231c }), trim = M.get(V.trim, DS2), metal = M.get(V.metal, GOLD);
  part(g, lathe([[0.08, 0.03], [0.09, -0.12], [0.08, -0.3], [0.068, -0.44]]), pant, O0, I1); part(g.kn, S, pant, [0, 0, 0.004], [0.069, 0.066, 0.07]);
  const foot = (m, sole) => { part(g.ft, S, m, [0, -0.005, -0.012], [0.05, 0.05, 0.058]); part(g.ft, S, m, [0, -0.018, 0.075], [0.052, 0.04, 0.09]); part(g.ft, S, m, [0, -0.012, 0.145], [0.036, 0.03, 0.04]); part(g.ft, S, sole, [0, -0.046, 0.05], [0.056, 0.013, 0.127]); };
  if (Y === 'nonla') { // quần xắn, cẳng chân trần, dép rơm
    part(g.kn, lathe([[0.068, 0.02], [0.078, -0.08], [0.082, -0.15], [0.066, -0.155]]), pant, O0, I1); part(g.kn, ring(0.079, 0.011), trim, [0, -0.145, 0], I1, [Math.PI / 2, 0, 0]);
    part(g.kn, lathe([[0.05, -0.14], [0.053, -0.2], [0.036, -0.36], [0.036, -0.41]]), skin, O0, I1); foot(skin, M.get(STRAW2));
    const st = M.get(STRAW2); part(g.ft, ring(0.05, 0.007), st, [0, -0.008, 0.075], [1.06, 0.9, 1], [0.25, 0, 0]); part(g.kn, ring(0.038, 0.007), st, [0, -0.37, 0], I1, [Math.PI / 2, 0, 0]);
    return;
  }
  const boot = Y === 'aochoang' ? M.get(0x4a3022) : Y === 'aolong' ? M.get(0x6a5240) : dark;
  part(g.kn, lathe([[0.072, 0], [0.078, -0.05], [0.074, -0.14], [0.055, -0.34], [0.055, -0.4]]), boot, O0, I1); foot(boot, Y === 'dahanh' ? dark : trim);
  if (Y === 'aolong') part(g.kn, furRing(0.074, 0.074, 0.026), M.get(FURC(V)), [0, -0.06, 0], I1);
  if (Y === 'aochoang') { part(g.kn, lathe([[0.084, -0.02], [0.092, -0.05], [0.078, -0.1]]), M.get(0x5e4030, DS2), O0, I1); part(g.kn, ring(0.06, 0.007), metal, [0, -0.3, 0], I1, [Math.PI / 2, 0, 0]); }
  if (Y === 'dahanh') for (let i = 0; i < 5; i++) part(g.kn, ring(0.073 - i * 0.0035, 0.0065), M.get(mix(V.robe, 0xffffff, 0.28)), [0, -0.09 - i * 0.055, 0], I1, [Math.PI / 2 + (i % 2 ? 0.16 : -0.16), 0, 0]);
  if (Y === 'giapnhe') { // giáp ống chân
    const pl = M.get(mix(V.robe, 0xc8d4e4, 0.4)), sh = new THREE.SphereGeometry(1, 16, 10); part(g.kn, sh, pl, [0, -0.19, 0.03], [0.058, 0.16, 0.05]); part(g.kn, sh, pl, [0, 0, 0.034], [0.056, 0.058, 0.05]); part(g.kn, S, metal, [0, 0, 0.082], [0.016, 0.02, 0.01]);
    for (const y of [-0.1, -0.29]) part(g.kn, ring(0.07 - (y < -0.2 ? 0.008 : 0), 0.006), M.get(V.trim), [0, y, 0], I1, [Math.PI / 2, 0, 0]);
  }
}
function fitSkirt(g, Y, V, M, part, vc) {
  const P = o => part(g, cloth(o), vc, O0, I1), metal = M.get(V.metal, GOLD), box = new THREE.BoxGeometry(1, 1, 1);
  if (Y === 'vayxoe') { // ba tầng xòe, tầng dưới rộng nhất
    P({ y1: -0.84, r0: 0.15, r1: 0.6, pl: 15, amp: 0.034, c0: V.inner, c1: mix(V.robe, V.trim, 0.25), trim: V.trim, flat: 0.95 });
    P({ y0: 0.02, y1: -0.6, r0: 0.158, r1: 0.515, pl: 13, amp: 0.034, c0: V.robe, c1: V.inner, trim: V.trim, flat: 0.93 });
    P({ y0: 0.035, y1: -0.34, r0: 0.166, r1: 0.38, pl: 11, amp: 0.032, open: 0.22, c0: V.robe, c1: V.robe2, trim: V.metal, flat: 0.9 });
  } else if (Y === 'nonla') {
    P({ y0: 0.03, y1: -0.36, r0: 0.166, r1: 0.25, pl: 9, amp: 0.018, open: 0.18, c0: V.robe, c1: mix(V.robe, 0x14141c, 0.25), trim: V.trim });
    const go = M.get(0xc8843a), S = new THREE.SphereGeometry(1, 14, 10); part(g, S, go, [-0.22, -0.2, 0.07], [0.062, 0.066, 0.062]); part(g, S, go, [-0.216, -0.115, 0.07], [0.04, 0.042, 0.04]); part(g, S, M.get(0x5a3a22), [-0.215, -0.065, 0.07], [0.014, 0.022, 0.014]); part(g, ring(0.032, 0.007), M.get(0xb23a34), [-0.217, -0.148, 0.07], I1, [Math.PI / 2, 0, 0]);
  } else if (Y === 'aochoang') {
    P({ y1: -0.46, r0: 0.152, r1: 0.25, pl: 14, amp: 0.014, c0: V.inner, c1: V.inner, trim: V.trim });
    P({ y0: 0.03, y1: -0.52, r0: 0.168, r1: 0.31, pl: 9, amp: 0.022, open: 0.5, c0: V.robe, c1: V.robe2, trim: V.trim });
  } else if (Y === 'giapnhe') {
    P({ y0: 0.02, y1: -0.52, r0: 0.158, r1: 0.29, pl: 14, amp: 0.02, c0: V.trim, c1: mix(V.trim, 0x14141c, 0.4), trim: V.metal });
    // giáp vảy che hông: các mảng xếp hàng, chừa khe giữa trước và sau
    const pl = M.get(mix(V.robe, 0xc8d4e4, 0.36)), pd = M.get(mix(V.robe, 0x0c1018, 0.25)), N = 12;
    for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const a = 0.36 + (i + (i >= N / 2 ? 1.4 : 0)) / (N + 0.4) * (Math.PI * 2 - 0.72), r = 0.186 + j * 0.033; part(g, box, (i + j) % 2 ? pl : pd, [Math.sin(a) * r, -0.05 - j * 0.082, Math.cos(a) * r * 0.82], [0.088 + j * 0.013, 0.094, 0.014], [-0.36 * Math.cos(a) * 0.9, a, 0]); }
    part(g, lathe([[0.17, 0.02], [0.182, 0], [0.184, -0.03], [0.176, -0.04]]), metal, O0, [1, 1, 0.82]);
  } else if (Y === 'aolong') {
    P({ y0: 0.03, y1: -0.6, r0: 0.17, r1: 0.35, pl: 6, amp: 0.008, open: 0.12, c0: V.robe, c1: V.robe2, trim: V.trim, flat: 0.86 });
    part(g, furRing(0.352, 0.303, 0.038, 0.4), M.get(FURC(V)), [0, -0.6, 0], I1);
    for (const s of [-1, 1]) part(g, strand([[s * 0.03, 0.02, 0.15], [s * 0.035, -0.2, 0.21], [s * 0.045, -0.4, 0.262], [s * 0.05, -0.58, 0.305]], [0.02, 0.026, 0.028, 0.03], 0.5, [0, 0.3, 1]), M.get(FURC(V)), O0, I1);
  } else if (Y === 'dahanh') { // vạt lệch: một tà trước, hai tà sau
    P({ y0: 0.02, y1: -0.2, r0: 0.16, r1: 0.2, pl: 10, amp: 0.008, c0: V.robe, c1: V.robe, trim: V.trim });
    const tail = (x0, x1, z0, z1, l, w, m) => part(g, strand([[x0, 0, z0], [(x0 + x1) / 2, -l * 0.4, (z0 + z1) / 2 + Math.sign(z0) * 0.02], [x1, -l, z1]], [w * 0.7, w, w * 1.05, w * 0.35], 0.09, [0, 0.15, Math.sign(z0)], 18), m, O0, I1);
    const rb = M.get(mix(V.robe, 0x000000, 0.4), DS2), tr = M.get(V.trim, DS2);
    tail(0.05, 0.09, 0.14, 0.23, 0.56, 0.075, tr); tail(0.045, 0.082, 0.15, 0.243, 0.53, 0.062, rb); tail(-0.07, -0.13, -0.13, -0.3, 0.72, 0.085, rb); tail(0.07, 0.13, -0.13, -0.3, 0.64, 0.085, rb);
  }
}
function fitArm(a, s, Y, V, M, part, S) {
  if (Y === 'aolong') { const f = M.get(FURC(V)); part(a.el, furRing(0.056, 0.056, 0.026, 0.4), f, [0, -0.245, 0], I1); part(a.el, lathe([[0.086, 0.03], [0.084, -0.08], [0.07, -0.24]]), M.get(V.robe, DS2), O0, I1); }
  if (Y === 'nonla') { part(a.el, lathe([[0.086, 0.03], [0.082, -0.08], [0.088, -0.13], [0.07, -0.135]]), M.get(V.robe, DS2), O0, I1); }
  if (Y === 'dahanh') for (let i = 0; i < 4; i++) part(a.el, ring(0.065 - i * 0.002, 0.006), M.get(mix(V.robe, 0xffffff, 0.28)), [0, -0.11 - i * 0.04, 0], I1, [Math.PI / 2 + (i % 2 ? 0.18 : -0.18), 0, 0]);
}
function fitChest(c, Y, V, M, part, vc, S, BODY, surf) {
  const P = (o, z = 0) => part(c, cloth(o), vc, [0, 0, z], I1), metal = M.get(V.metal, GOLD), trim = M.get(V.trim, DS2), robe = M.get(V.robe, DS2);
  if (Y === 'nonla') { // áo tơi: hai tầng rơm, tầng dài chỉ che lưng để tay vung thoải mái
    P({ y0: 0.5, y1: -0.12, r0: 0.17, r1: 0.35, pl: 30, amp: 0.026, open: 1.5, c0: STRAW, c1: STRAW2, trim: STRAW2, k: 5, back: 0.06, flat: 0.82, drop: 0.08 });
    P({ y0: 0.62, y1: 0.32, r0: 0.09, r1: 0.385, pw: 0.42, pl: 34, amp: 0.022, open: 0.3, c0: 0xe6cf94, c1: STRAW2, trim: 0x7a5a30, k: 5, flat: 0.8, drop: 0.05 });
    part(c, ring(0.1, 0.016), M.get(0xb23a34), [0, 0.572, 0], [1, 0.86, 1], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) part(c, strand([[0, 0.565, 0.088], [s * 0.03, 0.5, 0.15], [s * 0.045, 0.4, 0.21]], [0.008, 0.011, 0.006], 0.6), M.get(0xb23a34), O0, I1);
  } else if (Y === 'aochoang') {
    const k = mix(V.robe, 0x1a1210, 0.3), k2 = mix(V.robe, 0x1a1210, 0.55);
    P({ y0: 0.52, y1: -0.76, r0: 0.18, r1: 0.5, pl: 7, amp: 0.04, open: 1.42, c0: V.robe, c1: k2, trim: V.trim, back: 0.06, flat: 0.8, drop: 0.05 });
    P({ y0: 0.625, y1: 0.3, r0: 0.085, r1: 0.365, pw: 0.45, pl: 9, amp: 0.014, open: 0.34, c0: V.robe, c1: k, trim: V.trim, flat: 0.8, drop: 0.06 });
    // mũ trùm buông: túi vải xếp sau gáy và vành cổ
    const hd = M.get(k, DS2); part(c, S, hd, [0, 0.53, -0.125], [0.135, 0.1, 0.085], [0.5, 0, 0]); part(c, ring(0.115, 0.032), robe, [0, 0.585, -0.022], [1, 0.95, 1], [Math.PI / 2 + 0.28, 0, 0]);
    part(c, S, metal, [0, 0.52, 0.15], [0.026, 0.026, 0.012]); for (const s of [-1, 1]) part(c, strand([[0, 0.52, 0.152], [s * 0.05, 0.53, 0.135], [s * 0.095, 0.545, 0.1]], [0.006, 0.007, 0.005], 0.8), metal, O0, I1);
  } else if (Y === 'giapnhe') {
    const pl = M.get(mix(V.robe, 0xc8d4e4, 0.36), DS2), tg = lathe([...BODY.slice(1, 7).map(([y, r]) => [r + 0.015, y])]), tp = tg.attributes.position; // thân giáp ôm sát, hở cổ để thấy lớp áo chéo
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i); if (z > 0) tp.setZ(i, Math.max(z, Math.min(1, (0.52 - y) * 8) * (surf(x * 0.98, y, 0.026)[2]) / 0.76)); } tg.computeVertexNormals(); part(c, tg, pl, O0, [1, 1, 0.76]);
    for (const y of [0.17, 0.25]) { const r = y < 0.2 ? 0.172 : 0.19; part(c, ring(1, 0.035, 36), M.get(V.trim), [0, y, 0], [r + 0.008, (r + 0.008) * 0.79, 0.2], [Math.PI / 2, 0, 0]); }
    part(c, S, metal, surf(0, 0.36, 0.026), [0.062, 0.062, 0.016]); part(c, S, M.get(0xe8eef4), surf(0, 0.36, 0.037), [0.044, 0.044, 0.012]); // hộ tâm kính
    for (const s of [-1, 1]) part(c, strand([surf(s * 0.05, 0.4, 0.026), surf(s * 0.1, 0.47, 0.024), [s * 0.12, 0.54, 0.0], [s * 0.11, 0.48, -0.13]], [0.013, 0.015, 0.015, 0.013], 0.35), M.get(0x4a3022), O0, I1);
    P({ y0: 0.585, y1: 0.5, r0: 0.082, r1: 0.14, pl: 8, amp: 0.012, c0: V.trim, c1: V.trim, trim: V.trim, flat: 0.86 }); // khăn cổ
  } else if (Y === 'aolong') {
    const f = M.get(FURC(V)); part(c, furRing(0.128, 0.105, 0.056, 0.36), f, [0, 0.555, -0.012], I1, [0.12, 0, 0]);
    P({ y0: 0.6, y1: 0.35, r0: 0.11, r1: 0.35, pw: 0.5, pl: 7, amp: 0.008, open: 0.24, c0: V.robe, c1: V.robe2, trim: V.trim, flat: 0.8 }); part(c, furRing(0.35, 0.28, 0.034, 0.42), f, [0, 0.35, 0], I1);
    part(c, S, metal, [0, 0.475, 0.175], [0.02, 0.02, 0.012]);
  } else if (Y === 'vayxoe') { // dải lụa vòng sau lưng, hai đầu buông dài
    const lu = M.get(mix(V.trim, 0xffffff, 0.55), DS2);
    part(c, strand([[-0.4, -0.66, 0.16], [-0.42, -0.35, 0.05], [-0.4, 0.02, 0.1], [-0.36, 0.2, -0.04], [-0.2, 0.3, -0.25], [0, 0.26, -0.31], [0.2, 0.3, -0.25], [0.36, 0.2, -0.04], [0.4, 0.02, 0.1], [0.43, -0.35, 0.04], [0.4, -0.72, 0.13]], [0.012, 0.045, 0.036, 0.032, 0.042, 0.05, 0.042, 0.032, 0.036, 0.045, 0.012], 0.1, [0, 0.35, 1], 60), lu, O0, I1);
    part(c, lathe([[0.17, 0.02], [0.174, 0.03], [0.166, 0.17], [0.158, 0.18]]), trim, O0, [0.96, 1, 0.8]); part(c, lathe([[0.176, 0.085], [0.18, 0.095], [0.176, 0.105]]), metal, O0, [0.96, 1, 0.8]);
    for (const [x, y, k] of [[-0.05, 0.02, 1], [0.05, 0.02, 1]]) part(c, strand([[0, 0.09, 0.146], [x * 1.1, 0.14, 0.17], [x * 2, 0.1, 0.165], [x * 1.1, 0.055, 0.165], [0, 0.09, 0.15]], [0.008, 0.02, 0.024, 0.018, 0.006], 0.4), M.get(V.metal, GOLD), O0, I1);
  } else if (Y === 'dahanh') {
    part(c, ring(0.098, 0.042), trim, [0, 0.575, -0.004], [1.05, 0.95, 1], [Math.PI / 2 + 0.14, 0, 0]); part(c, ring(0.108, 0.034), M.get(mix(V.trim, 0x0c0a14, 0.25), DS2), [0, 0.54, 0], [1.08, 0.95, 1], [Math.PI / 2 - 0.1, 0, 0]);
    for (const [s, l, w] of [[-1, 1, 0.058], [1, 0.82, 0.05]]) part(c, strand([[s * 0.04, 0.56, -0.1], [s * 0.1, 0.5, -0.24], [s * 0.15, 0.3, -0.36 * l], [s * 0.13, 0.1, -0.5 * l], [s * 0.2, -0.12 * l, -0.56 * l]], [w * 0.5, w * 0.9, w, w * 1.1, w * 0.25], 0.12, [0, 1, -0.6], 26), trim, O0, I1);
    const st = M.get(0x4a3428); part(c, strand([surf(-0.13, 0.46, 0.012), surf(-0.05, 0.35, 0.016), surf(0.05, 0.22, 0.014), surf(0.125, 0.1, 0.012)], [0.02, 0.021, 0.021, 0.02], 0.3), st, O0, I1); // đai chéo, ba phi đao
    for (let i = 0; i < 3; i++) { const p = surf(-0.055 + i * 0.045, 0.35 - i * 0.062, 0.03); part(c, new THREE.ConeGeometry(0.011, 0.07, 6), M.get(0xc8d0dc), p, [1, 1, 0.5], [0, 0, 2.4]); part(c, S, metal, [p[0] - 0.02, p[1] + 0.028, p[2]], 0.009); }
  }
}
function fitHead(e, Y, V, M, part, vc, S) {
  if (Y === 'nonla') {
    const hat = new THREE.Group(), n = D < 1 ? 24 : 44, r = 0.4, y1 = 0.41, y0 = 0.1; hat.position.set(0, 0.012, -0.012); hat.rotation.x = -0.1; hat.updateMatrix();
    const at = (g, m, p = O0, k = I1, q = O0) => { const o = part(e, g, m, p, k, q); o.updateMatrix(); o.geometry = g.clone().applyMatrix4(o.matrix).applyMatrix4(hat.matrix); g.dispose(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }; // nón gắn hơi ngửa để không che mắt
    at(lathe([[0.004, y1], [0.1, y1 - 0.078], [0.25, y0 + 0.118], [r, y0], [r - 0.006, y0 - 0.008], [0.25, y0 + 0.1], [0.1, y1 - 0.098], [0.004, y1 - 0.02]], n), M.get(0xe8d3a0, DS2));
    for (let i = 1; i < 9; i++) { const k = i / 9, q = r * k; at(new THREE.TorusGeometry(q, 0.0035, 4, n), M.get(i === 8 ? 0x8a6434 : 0xc6a566), [0, y1 - (y1 - y0) * k * 1.0 + 0.004, 0], I1, [Math.PI / 2, 0, 0]); }
    at(new THREE.TorusGeometry(r, 0.008, 6, n), M.get(0x8a6434), [0, y0 - 0.002, 0], I1, [Math.PI / 2, 0, 0]); at(new THREE.ConeGeometry(0.03, 0.03, 12), M.get(0x8a6434), [0, y1 - 0.004, 0]);
    for (const s of [-1, 1]) part(e, strand([[s * 0.17, 0.2, 0.01], [s * 0.158, 0.02, 0.035], [s * 0.118, -0.13, 0.06], [0, -0.193, 0.1]], [0.007, 0.008, 0.008, 0.007], 0.5), M.get(0xb23a34), O0, I1);
  } else if (Y === 'vayxoe') {
    const flower = (x, y, z, k, col) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; part(e, S, M.get(col), [x, y + Math.cos(a) * 0.024 * k, z + Math.sin(a) * 0.024 * k], [0.009 * k, 0.018 * k, 0.018 * k], [0, Math.sign(x) * -0.25, 0]); } part(e, S, M.get(V.metal, GOLD), [x + Math.sign(x) * 0.007, y, z], 0.01 * k); };
    flower(0.158, 0.115, 0.03, 1.5, mix(V.trim, 0xffffff, 0.2)); flower(0.156, 0.06, 0.012, 1.0, V.inner); flower(0.145, 0.165, -0.005, 0.9, V.inner);
    for (let i = 0; i < 3; i++) part(e, strand([[0.162, 0.05, 0.005 + i * 0.018], [0.166, -0.04, 0.005 + i * 0.02], [0.163, -0.12 - (i === 1 ? 0.03 : 0), 0.008 + i * 0.02]], [0.002, 0.003, 0.006], 1), M.get(V.metal, GOLD), O0, I1);
  } else if (Y === 'dahanh') part(e, headGeo(Math.PI / 2 - 1.5, 3.0, Math.PI * 0.55, Math.PI * 0.36, 1.035), M.get(mix(V.robe, 0x0c0a14, 0.2), DS2), O0, I1); // khăn che từ sống mũi xuống cằm
  else if (Y === 'giapnhe') { // băng trán có miếng giáp
    part(e, new THREE.TorusGeometry(1, 0.07, 6, 40), M.get(V.trim), [0, 0.098, -0.008], [0.155, 0.163, 0.2], [Math.PI / 2 + 0.1, 0, 0]); part(e, S, M.get(V.metal, GOLD), [0, 0.105, 0.155], [0.034, 0.022, 0.01], [-0.3, 0, 0]);
  }
}
function build(h, V, M, part) {
  FX = V.sex;
  const A = !!V.wide, F = V.sex, Y = V.fit, DS = { side: THREE.DoubleSide };
  const vc = M.get(0xffffff, { vertexColors: true, ...DS }), skin = M.get(V.skin, { emissive: 0x33231c }), hair = M.get(V.hair, DS), hi = M.get(V.hi, DS), robe = M.get(V.robe, DS), robe2 = M.get(V.robe2, DS), inner = M.get(V.inner, DS), trim = M.get(V.trim, DS), belt = M.get(V.belt, DS), metal = M.get(V.metal, { emissive: 0x4a3000 }), dark = M.get(0x1c1a22);
  hair.userData.k = hi.userData.k = 2; dark.userData.k = 4;
  const S = new THREE.SphereGeometry(1, D < 1 ? 12 : 18, D < 1 ? 8 : 12), O = [0, 0, 0], I = [1, 1, 1];
  // bàn tay: tay phải nắm chuôi kiếm (trục z), tay trái buông, các ngón hơi cong
  const hand = (g, s, grip, z) => {
    const f = (p, w) => part(g, strand(p.map(q => q.map(v => v * z)), w.map(v => v * z), 1, [0, 0, 1], 9), skin, O, I), Z = [0.031, 0.011, -0.009, -0.028], Ln = [0.92, 1.06, 1, 0.8];
    if (grip) {
      part(g, S, skin, [0.02 * s * z, -0.004, 0.002], [0.017 * z, 0.034 * z, 0.04 * z]);
      Z.forEach(q => f([[0.024 * s, -0.022, q], [0.012 * s, -0.045, q], [-0.014 * s, -0.041, q], [-0.026 * s, -0.014, q], [-0.012 * s, 0.006, q]], [0.0105, 0.0112, 0.0108, 0.01, 0.007]));
      f([[0.016 * s, 0.028, 0.02], [-0.008 * s, 0.026, 0.038], [-0.026 * s, 0.004, 0.036]], [0.013, 0.012, 0.007]);
    } else {
      part(g, S, skin, [0, -0.012, 0], [0.018 * z, 0.043 * z, 0.038 * z]);
      Z.forEach((q, i) => { const l = Ln[i]; f([[0, -0.04, q * 0.9], [-0.004 * s, -0.04 - 0.03 * l, q], [-0.014 * s, -0.04 - 0.054 * l, q * 0.96], [-0.028 * s, -0.04 - 0.072 * l, q * 0.92]], [0.0108, 0.0106, 0.0096, 0.006]); });
      f([[-0.004 * s, 0.004, 0.028], [-0.012 * s, -0.026, 0.047], [-0.02 * s, -0.056, 0.05]], [0.013, 0.0118, 0.007]);
    }
  };
  // chân & ủng
  const boot = A ? robe : dark;
  h.legs.forEach(g => {
    if (Y && Y !== 'vayxoe') return fitLeg(g, Y, V, M, part, S);
    part(g, lathe([[0.078, 0.03], [0.086, -0.12], [0.074, -0.3], [0.06, -0.44]]), inner, O, I); part(g.kn, S, inner, [0, 0, 0.004], [0.062, 0.062, 0.064]);
    part(g.kn, lathe(A ? [[0.06, 0], [0.068, -0.12], [0.05, -0.34], [0.05, -0.4]] : [[0.074, -0.02], [0.08, -0.05], [0.076, -0.14], [0.056, -0.34], [0.056, -0.4]]), boot, O, I);
    // bàn chân: gót, mu, mũi hơi vểnh, đế
    part(g.ft, S, boot, [0, -0.005, -0.012], [0.05, 0.05, 0.058]); part(g.ft, S, boot, [0, -0.018, 0.075], [0.052, 0.04, 0.09]); part(g.ft, S, boot, [0, -0.012, 0.145], [0.036, 0.03, 0.04]); part(g.ft, S, trim, [0, -0.046, 0.05], [0.054, 0.013, 0.125]);
  });
  // vạt áo: lớp trong + áo khoác mở trước
  if (Y) fitSkirt(h.skirt, Y, V, M, part, vc); else {
  part(h.skirt, cloth({ y1: A ? -0.8 : -0.62, r0: 0.15, r1: A ? 0.33 : 0.27, pl: 18, amp: 0.016, c0: V.inner, c1: A ? V.hem : V.robe2, trim: V.trim }), vc, O, I);
  part(h.skirt, cloth({ y0: 0.03, y1: A ? -0.79 : -0.72, r0: 0.168, r1: A ? 0.42 : 0.37, pl: 11, amp: 0.028, open: A ? 0.5 : 0.62, c0: V.robe, c1: V.robe2, trim: V.trim, back: A ? 0.12 : 0.08, drop: 0.04 }), vc, O, I); }
  // thân trên: eo thon, vai xuôi
  const BODY = F ? [[-0.02, 0.156], [0.08, 0.134], [0.2, 0.15], [0.34, 0.176], [0.43, 0.176], [0.49, 0.155], [0.53, 0.124], [0.565, 0.088], [0.585, 0.052]] : [[-0.02, 0.16], [0.08, 0.154], [0.2, 0.174], [0.34, 0.206], [0.43, 0.212], [0.49, 0.19], [0.53, 0.15], [0.565, 0.105], [0.585, 0.062]];
  const bz = (x, y) => (F ? 0.016 * gs(Math.abs(x) - 0.066, 0.06) * gs(y - 0.33, 0.075) : 0.01 * gs(Math.abs(x) - 0.08, 0.07) * gs(y - 0.4, 0.07)), W = F ? 0.89 : 1; // ngực
  const c = h.chest, tg = lathe(BODY.map(([y, r]) => [r, y])), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); if (z > 0.02) tp.setZ(i, z + bz(x, tp.getY(i)) / 0.76); } tg.computeVertexNormals(); part(c, tg, robe, O, [1, 1, 0.76]);
  part(c, lathe(F ? [[0.05, 0], [0.041, 0.06], [0.042, 0.16]] : [[0.062, 0], [0.053, 0.06], [0.053, 0.16]]), skin, [0, 0.52, 0], I);
  // cổ áo chéo ba lớp
  const PR = [...BODY.slice(0, -1), [0.585, 0.075], [0.63, 0.066]];
  const surf = (x, y, o) => { let r = 0.06; for (let k = 0; k < PR.length - 1; k++) if (y >= PR[k][0] && y <= PR[k + 1][0]) r = PR[k][1] + (PR[k + 1][1] - PR[k][1]) * (y - PR[k][0]) / (PR[k + 1][0] - PR[k][0]); return [x, y, 0.76 * Math.sqrt(Math.max(0, r * r - x * x)) + bz(x, y) + o]; };
  const wrap = (s, w, m, o, end, dx = 0) => { const P = [[0.05 * s, 0.625, -0.045]]; for (let k = 0; k <= 9; k++) { const q = k / 9, y = 0.6 + (end - 0.6) * q, x = s * (0.064 + dx - (0.6 - y) * 0.36); P.push(surf(x, y, o)); } part(c, strand(P, [w * 0.7, w, w, w], 0.2, [0, 0.25, 1], 34), m, O, I); };
  wrap(-1, 0.022, inner, 0.001, 0.42); wrap(1, 0.022, inner, 0.003, 0.4); wrap(-1, 0.022, trim, 0.012, 0.36, 0.03); wrap(1, 0.024, trim, 0.018, 0.1, 0.024); wrap(1, 0.006, metal, 0.022, 0.1, 0.055);
  // đai lưng, ngọc bội, dải buông
  part(c, lathe([[0.158, 0.0], [0.166, 0.01], [0.164, 0.1], [0.156, 0.11]]), belt, O, [W + 0.02, 1, 0.8]); part(c, lathe([[0.168, 0.045], [0.171, 0.055], [0.168, 0.065]]), metal, O, [W + 0.02, 1, 0.8]); part(c, S, A ? M.get(0x7fe8c8, { emissive: 0x1a5a4a }) : metal, [0, 0.055, 0.135], [0.034, 0.034, 0.014]);
  const sk = h.skirt; if (!Y) for (const [x, l, m] of [[0.03, 0.55, belt], [-0.025, 0.46, trim]]) part(sk, strand([[x, 0.02, 0.136], [x * 1.6, -0.14, 0.2], [x * 2.2, -0.3, 0.245], [x * 2.4, -l, 0.29]], [0.014, 0.026, 0.03, 0.036], 0.14, [0, 0.3, 1]), m, O, I);
  if (!Y) { part(sk, S, M.get(0x8ff0d0, { emissive: 0x1a5a4a }), [-0.13, -0.17, 0.165], [0.03, 0.036, 0.012]); part(sk, strand([[-0.13, -0.2, 0.17], [-0.135, -0.28, 0.2], [-0.13, -0.38, 0.22]], [0.006, 0.013, 0.004], 0.8), M.get(0xe0524a), O, I); }
  // tay áo rộng
  h.arms.forEach((a, i) => {
    const s = i ? 1 : -1; a.sh.position.set((F ? 0.172 : 0.207) * s, 0.462, 0);
    part(a.sh, lathe([[0.008, 0.08], [0.036, 0.072], [0.062, 0.05], [0.077, 0.01], [0.078, -0.12], [0.088, -0.31]]), robe, O, I);
    if (A) { const g = lathe([[0.088, 0.02], [0.105, -0.08], [0.14, -0.2], [0.17, -0.27]]), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const d = Math.max(0, -p.getY(k)) / 0.27, z = p.getZ(k); if (z < 0) { p.setZ(k, z * (1 + d * 0.75)); p.setY(k, p.getY(k) - d * d * 0.09 * Math.min(1, -z * 9)); } p.setX(k, p.getX(k) * (1 - d * 0.35)); } g.computeVertexNormals();
      const e = g.clone(); part(a.el, e, trim, [0, -0.008, 0], [1.012, 1.02, 1.012]); part(a.el, g, robe, [0, 0.012, 0], [1.03, 0.97, 1.03]); }
    else { part(a.el, lathe([[0.086, 0.03], [0.074, -0.06], [0.056, -0.09]]), robe, O, I); if (Y !== 'nonla' && Y !== 'aolong') { part(a.el, lathe([[0.058, -0.06], [0.066, -0.08], [0.052, -0.25], [0.058, -0.265]]), dark, O, I); for (const y of [-0.08, -0.165, -0.25]) part(a.el, new THREE.TorusGeometry(0.058, 0.008, 6, 20), metal, [0, y, 0], I, [Math.PI / 2, 0, 0]); }
      if (Y) fitArm(a, s, Y, V, M, part, S);
      if (V.armor || Y === 'giapnhe') for (let k = 0; k < 3; k++) { const pl = new THREE.SphereGeometry(1, 22, 8, 0, Math.PI * 2, 0, 1.15); part(a.sh, pl, dark, [0.018 * s + 0.012 * k * s, 0.035 - k * 0.055, 0], [0.108 + k * 0.006, 0.09, 0.118], [0, 0, -0.45 * s]); part(a.sh, new THREE.TorusGeometry(1, 0.05, 6, 28), metal, [0.018 * s + 0.012 * k * s + 0.016 * s, 0.07 - k * 0.055, 0], [0.1 + k * 0.006, 0.108, 0.12], [Math.PI / 2, 0.45 * s, 0]); } }
    hand(a.hand, s, i === 1, F ? 0.94 : 1.1); part(a.el, lathe([[0.04, -0.1], [0.03, -0.29]]), skin, O, I);
  });
  if (V.cape) part(c, cloth({ y0: 0.5, y1: -0.62, r0: 0.17, r1: 0.4, pl: 9, amp: 0.03, open: 1.75, c0: 0xa82432, c1: 0x5a0f1a, trim: V.trim, back: 0.22, flat: 0.8 }), vc, [0, 0, -0.03], I); // áo choàng
  if (Y) fitChest(c, Y, V, M, part, vc, S, BODY, surf);
  // đầu
  const e = h.head; e.position.y = F ? 0.742 : 0.748; e.scale.setScalar(F ? 1.05 : 1.04); part(e, headGeo(), skin, O, I);
  part(e, headGeo(Math.PI / 2 - 1.05, 2.1, Math.PI * 0.24, Math.PI * 0.56, 1.006), h.faceM, O, I);
  for (const s of [-1, 1]) { part(e, S, skin, [0.143 * s, -0.015, -0.005], [0.016, 0.038, 0.026]); part(e, S, metal, [0.148 * s, -0.062, 0], 0.008); }
  // tóc: lớp ôm đầu, mái, tóc mai, sau gáy
  const cap = new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55); part(e, cap, hair, [0, 0.022, -0.016], [0.158, 0.18, 0.168], [-0.62, 0, 0]); part(e, S, hair, [0, 0.0, -0.05], [0.15, 0.17, 0.125]);
  const L = (p, w, m = hair, th = 0.4, f = [0, 0.2, 1]) => part(e, strand(p, w, th, f), m, O, I);
  const bang = V.long ? [[-1, 0.02, 0.118, 0.0], [-1, 0.05, 0.15, -0.09], [1, 0.02, 0.11, 0.01], [1, 0.05, 0.148, -0.08], [1, 0.0, 0.045, 0.075]] : [[-1, 0.0, 0.05, 0.05], [-1, 0.04, 0.11, 0.0], [-1, 0.07, 0.148, -0.07], [1, 0.02, 0.095, 0.035], [1, 0.06, 0.148, -0.05]];
  for (const [s, x0, x1, y1] of bang) L([[s * x0 * 0.6, 0.198, 0.02], [s * (x0 * 0.9 + x1 * 0.25), 0.175, 0.115], [s * x1 * 0.8, 0.1, 0.158 - x1 * 0.25], [s * x1 * 1.04, y1, 0.158 - x1 * 0.5]], [0.024, 0.038, 0.026, 0.002]);
  for (const s of [-1, 1]) { L([[s * 0.13, 0.1, 0.06], [s * 0.156, -0.04, 0.062], [s * 0.15, [-0.2, -0.2, -0.1, -0.14, -0.2][V.hs], 0.075], [s * 0.128, [-0.4, -0.26, -0.13, -0.24, -0.34][V.hs], 0.085]], [0.024, 0.026, 0.02, 0.002]); L([[s * 0.06, 0.196, 0.045], [s * 0.112, 0.155, 0.083], [s * 0.144, 0.07, 0.06]], [0.004, 0.009, 0.002], hi, 0.5); }
  const tuck = ['nonla', 'aochoang', 'aolong'].includes(Y) ? 0.3 : 1; // tóc dài vén vào trong áo choàng, áo tơi
  const t0 = h.tail[0], T = (p, w, m = hair) => part(t0, strand(tuck < 1 ? p.map(q => [q[0], q[1] < 0 ? q[1] * tuck : q[1], q[2] * 0.6]) : p, w, 0.5, [0, 0, 1], 22), m, O, I);
  if (V.hs === 2) { // tóc ngắn tỉa lớp
    for (let k = 0; k < 13; k++) { const a = Math.PI * (0.16 + 0.68 * k / 12) + Math.PI, x = Math.cos(a), z = Math.sin(a), q = k % 3; L([[x * 0.1, 0.17 - q * 0.02, z * 0.1], [x * 0.17, 0.07, z * 0.17 - 0.01], [x * 0.166, -0.05 - q * 0.02, z * 0.16], [x * 0.14 + (q - 1) * 0.01, -0.125 - q * 0.02, z * 0.15 - 0.01]], [0.03, 0.044, 0.036, 0.003], q === 1 ? hi : hair, 0.4, [x, 0.1, z]); }
    for (const [r, l] of [[-0.5, 0.075], [-0.1, 0.1], [0.35, 0.085]]) L([[0, 0.17, -0.05], [Math.sin(r) * l * 0.7, 0.17 + l * 0.6, -0.06], [Math.sin(r) * l * 1.5, 0.165 + l * 0.75, -0.1]], [0.03, 0.018, 0.002]);
  } else if (V.hs === 3) { // búi cao gọn trên đỉnh, cài trâm ngang
    part(e, S, hair, [0, 0.235, -0.03], [0.068, 0.066, 0.068]); part(e, strand([[0.02, 0.19, -0.03], [0.07, 0.22, -0.02], [0.03, 0.28, -0.02], [-0.05, 0.26, -0.02], [-0.06, 0.2, -0.04]], [0.02, 0.03, 0.028, 0.026, 0.004], 0.6), hi, O, I);
    part(e, lathe([[0.056, -0.018], [0.062, 0], [0.056, 0.018]]), belt, [0, 0.196, -0.03], I); part(e, strand([[-0.14, 0.236, -0.03], [0, 0.236, -0.03], [0.14, 0.236, -0.03]], [0.004, 0.007, 0.012], 1), metal, O, I);
  } else if (V.hs === 4) { // hai búi vòng, tóc xõa ngang lưng
    for (const s of [-1, 1]) { part(e, new THREE.TorusGeometry(0.052, 0.023, 8, 20), hair, [0.105 * s, 0.205, -0.03], I, [0.1, 0.5 * s, 0]); part(e, S, metal, [0.085 * s, 0.165, 0.045], 0.016); part(e, S, trim, [0.105 * s, 0.158, 0.03], [0.02, 0.013, 0.013]); T([[0.1 * s, 0.24, 0.02], [0.17 * s, 0.05, 0.0], [0.17 * s, -0.2, -0.02], [0.19 * s, -0.4, -0.03]], [0.008, 0.012, 0.013, 0.01], robe2); }
    t0.position.set(0, -0.12, 0.03); for (let k = -3; k <= 3; k++) T([[k * 0.03, 0.06, 0.02 - Math.abs(k) * 0.01], [k * 0.038, -0.16, -0.05], [k * 0.046, -0.36, -0.05], [k * 0.05, -0.58 + Math.abs(k) * 0.03, -0.09]], [0.04, 0.05, 0.043, 0.006], k % 3 === 1 ? hi : hair);
  } else if (V.long) { // búi nửa đầu + tóc xõa dài
    part(e, S, hair, [0, 0.222, -0.04], [0.058, 0.052, 0.058]); part(e, lathe([[0.05, -0.02], [0.056, 0.0], [0.05, 0.02]]), metal, [0, 0.205, -0.04], I); for (let k = -2; k <= 2; k++) part(e, new THREE.ConeGeometry(0.012, 0.07 - Math.abs(k) * 0.014, 5), metal, [k * 0.02, 0.236 - Math.abs(k) * 0.004, 0.012 - Math.abs(k) * 0.006], I, [0.1, 0, -k * 0.22]); part(e, strand([[-0.12, 0.226, -0.04], [0, 0.222, -0.04], [0.12, 0.226, -0.04]], [0.003, 0.006, 0.009], 1), metal, O, I);
    t0.position.set(0, -0.12, 0.03); for (let k = -3; k <= 3; k++) T([[k * 0.03, 0.06, 0.02 - Math.abs(k) * 0.01], [k * 0.038, -0.18, -0.055], [k * 0.05, -0.45, -0.05], [k * 0.045 + (k % 2) * 0.02, -0.82 + Math.abs(k) * 0.05, -0.13]], [0.04, 0.05, 0.043, 0.004], k % 3 === 1 ? hi : hair);
    for (const s of [-1, 1]) T([[s * 0.02, 0.2, 0.05], [s * 0.07, 0.0, -0.07], [s * 0.09, -0.32, -0.13], [s * 0.13, -0.62, -0.13]], [0.01, 0.014, 0.017, 0.012], robe2);
  } else { // đuôi ngựa cao buộc khăn đỏ
    t0.position.set(0, 0.02, 0.02); part(e, lathe([[0.04, -0.03], [0.046, 0], [0.04, 0.03]]), metal, [0, 0.185, -0.12], I, [-0.8, 0, 0]);
    for (let k = -2; k <= 2; k++) T([[k * 0.01, 0.0, 0.0], [k * 0.026, 0.075, -0.09], [k * 0.04, -0.12, -0.16], [k * 0.036 + 0.02, -0.4, -0.15], [k * 0.05 + 0.03, -0.66 + Math.abs(k) * 0.06, -0.2]], [0.024, 0.042, 0.042, 0.032, 0.003], k === 1 ? hi : hair);
    for (const s of [-1, 1]) T([[0, 0.02, 0], [s * 0.07, 0.03, -0.09], [s * 0.1, -0.2, -0.16], [s * 0.15, -0.44, -0.13]], [0.008, 0.016, 0.018, 0.012], belt);
  }
  if (Y) fitHead(e, Y, V, M, part, vc, S);
  // kiếm
  const w = h.sword, bm = h.bladeM;
  part(w, new THREE.CylinderGeometry(0.02, 0.034, 0.88, 4), bm, [0, 0.55, 0], [1, 1, 0.3]); part(w, new THREE.ConeGeometry(0.02, 0.13, 4), bm, [0, 1.055, 0], [1, 1, 0.3]); part(w, new THREE.CylinderGeometry(0.005, 0.007, 0.76, 6), metal, [0, 0.5, 0], [1, 1, 1.9]);
  part(w, new THREE.CylinderGeometry(0.016, 0.018, 0.2, 10), belt, [0, -0.02, 0], I); part(w, S, metal, [0, -0.135, 0], 0.028); for (const s of [-1, 1]) part(w, strand([[0, 0.085, 0], [0.05 * s, 0.09, 0], [0.09 * s, 0.125, 0], [0.1 * s, 0.165, 0]], [0.022, 0.02, 0.014, 0.003], 0.8), metal, O, I); part(w, S, A ? M.get(0x7fe8c8, { emissive: 0x2a8a70 }) : M.get(0xff5a4a, { emissive: 0x8a1a10 }), [0, 0.095, 0.0], [0.018, 0.022, 0.024]);
  part(w, strand([[0, -0.15, 0], [0.02, -0.25, 0], [0.0, -0.38, 0.01]], [0.004, 0.012, 0.003], 0.8), M.get(A ? 0x3fb8a8 : 0xd8343a), O, I);
}
// áo xòe khi xếp bằng: hai gối nhô hai bên, vạt trước trũng, gấu chạm đất
const seatAt = (a, k) => {
  const m = Math.abs(a), knee = Math.exp(-Math.pow((m - 1.0) / 0.42, 2)), back = Math.min(1, Math.max(0, m - 1.9) / 0.7), front = Math.exp(-Math.pow(m / 0.34, 2));
  const R = 0.44 + 0.2 * knee - 0.05 * back - 0.03 * front, fold = (Math.sin(a * 17) * 0.013 + Math.sin(a * 9 + 1.3) * 0.015) * Math.pow(k, 1.6), r = 0.135 + (R - 0.135) * Math.pow(k, 0.86) + fold;
  const y = -0.3 + 0.36 * (1 - Math.pow(k, 1.15 + 2.3 * knee)) - 0.05 * front * Math.sin(k * Math.PI) + (k > 0.9 ? Math.abs(Math.sin(a * 8.5)) * 0.012 : 0);
  return [Math.sin(a) * r, y, Math.cos(a) * r * 0.96 + 0.03 * k];
};
function seatGeo(V) {
  const N = D < 1 ? 48 : 84, H = 16, pos = [], col = [], idx = [], A = new THREE.Color(V.robe), B = new THREE.Color(V.robe2), T = new THREE.Color(V.trim);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const k = j / H, c = j === H ? T : A.clone().lerp(B, Math.pow(k, 2.4)); pos.push(...seatAt((i / N) * Math.PI * 2 - Math.PI, k)); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i; idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // hai nẹp vạt trước và dải thắt lưng rủ theo mặt áo
  const line = (a0, a1, k1, w, c) => new THREE.Mesh(strand(Array.from({ length: 9 }, (_, i) => { const q = i / 8, p = seatAt(a0 + (a1 - a0) * q, 0.04 + (k1 - 0.04) * q); return [p[0], p[1] + 0.006, p[2] + 0.006]; }), [w * 0.8, w, w, w], 0.18, [0, 0.8, 0.6], 24), new THREE.MeshBasicMaterial({ color: c }));
  const l = [new THREE.Mesh(g, new THREE.MeshBasicMaterial()), line(0.12, 0.42, 1, 0.018, V.trim), line(-0.12, -0.42, 1, 0.018, V.trim), line(0.06, 0.1, 0.86, 0.026, V.belt), line(-0.1, -0.07, 0.7, 0.022, V.trim)], out = join(l, 1);
  for (const o of l) { o.geometry.dispose(); o.material.dispose(); } return out;
}
// gộp các khối con của một khớp theo loại vật liệu; màu nằm trong đỉnh
export function join(list, own) { // own: ghi loại chất liệu vào uv (vũ khí thì giữ uv gốc)
  let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, q = 0;
  for (const o of list) {
    o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix), n = g.attributes.position.count, col = g.attributes.color, m = o.material.color;
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); const uv = g.attributes.uv, L = own ? loai(o) : 0;
    for (let i = 0; i < n; i++) {
      const y = uv ? uv.getY(i) : 0, d = L === 2 ? 0.72 + 0.6 * y : 1; // tóc: chân tóc sẫm, ngọn sáng dần
      U[(v + i) * 2] = own ? L + (L === 8 && uv ? uv.getX(i) : 0) : uv ? uv.getX(i) : 0; U[(v + i) * 2 + 1] = y;
      C[(v + i) * 3] = m.r * d * (col ? col.getX(i) : 1); C[(v + i) * 3 + 1] = m.g * d * (col ? col.getY(i) : 1); C[(v + i) * 3 + 2] = m.b * d * (col ? col.getZ(i) : 1);
    }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[q + i] = ix[i] + v; v += n; q += ix.length;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(new THREE.BufferAttribute(nv > 65535 ? I : new Uint16Array(I), 1)); g.computeBoundingSphere(); if (own) g.userData.lop = 1; return g;
}
// vạt áo mềm: nửa trái theo chân trái, nửa phải theo chân phải, càng xuống gấu càng theo sát
function skin2(g) {
  const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const d = sm(0.02, -0.34, p.getY(i)) * 0.96, r = sm(-0.13, 0.13, p.getX(i)); si.set([0, 1, 2, 0], i * 4); sw.set([1 - d, d * (1 - r), d * r, 0], i * 4); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const bones = h => [h.skirt, h.chest, h.head, h.sword, ...h.legs.flatMap(g => [g, g.kn, g.ft]), h.tail[0], ...h.arms.flatMap(a => [a.sh, a.el, a.hand])];
const TPL = new Map();
function template(h, L, M, part) {
  const key = JSON.stringify(L); let T = TPL.get(key);
  if (T) { TPL.delete(key); TPL.set(key, T); return T; }
  D = L.lite ? 0.6 : 1;
  const V = styleOf(L), src = new Set(); T = { V, d: D, bones: [], face: null, lid: null, seat: null };
  h.faceM = M.get(0xffffff); build(h, V, M, part);
  bones(h).forEach(b => {
    const by = new Map();
    for (const o of b.children.slice()) if (o.isMesh) { const m = o.material, k = m === h.faceM ? 'face' : m === h.bladeM ? 'blade' : m.emissive.getHex(); if (!by.has(k)) by.set(k, []); by.get(k).push(o); b.remove(o); src.add(o.geometry); }
    T.bones.push({ p: b.position.clone(), s: b.scale.x, l: [...by].map(([k, l]) => [k, b === h.skirt ? skin2(join(l, 1)) : join(l, k !== 'face' && k !== 'blade')]) });
  });
  src.forEach(g => g.dispose()); T.face = faceTex(V);
  TPL.set(key, T);
  if (TPL.size > 18) { const [k, o] = TPL.entries().next().value; TPL.delete(k); o.face.dispose(); o.lid?.dispose(); o.seat?.dispose(); for (const b of o.bones) for (const [, g] of b.l) g.dispose(); }
  return T;
}
/** Mặc áo, đội tóc, vẽ mặt cho khung xương h. L: {} là Bạch Y Kiếm Tiên; có robe/robe2/hair thì theo màu đó; lite: ít đa giác */
export function dressHero(h, L, part) {
  const M = h.M, T = template(h, L, M, part), mats = {};
  const mat = (k, c = k) => mats[c] || (mats[c] = k === 'blade' ? h.bladeM : M.da({ side: THREE.DoubleSide, emissive: k }));
  const face = h.faceM = M.get(0xffffff, { map: T.face, transparent: true, depthWrite: false }); face.userData.plate = true;
  bones(h).forEach((b, i) => {
    const t = T.bones[i]; b.position.copy(t.p); b.scale.setScalar(t.s);
    if (b === h.skirt && !L.lite) { // vải theo chân; vật liệu riêng, vì dùng chung với phần không xương thì mỗi khung phải tra lại shader
      const B = [0, 1, 2].map(() => new THREE.Bone()); B[1].position.x = -0.1; B[2].position.x = 0.1; B[0].add(B[1], B[2]); b.add(B[0]); b.updateMatrixWorld(true); const sk = new THREE.Skeleton(B); h.cloth = [B[1], B[2]];
      for (const [k, g] of t.l) { const m = new THREE.SkinnedMesh(g, mat(k, 'xương' + k)); m.castShadow = true; m.frustumCulled = false; b.add(m); m.updateMatrixWorld(true); m.bind(sk); } h.skel = sk; return;
    }
    for (const [k, g] of t.l) { const m = part(b, g, k === 'face' ? face : mat(k)); if (k === 'face') { m.renderOrder = 1; m.castShadow = false; m.name = 'face'; h.faceMesh = m; } }
  });
  h.seat = () => { D = T.d; T.seat ||= seatGeo(T.V); return part(h.hips, T.seat, mat(0)); };
  h.shut = v => { if (v && !T.lid) { D = T.d; T.lid = faceTex(T.V, true); } face.map = v ? T.lid : T.face; };
}
