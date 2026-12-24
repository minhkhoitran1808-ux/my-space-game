// Vân Kiếm Lục — hình lúc trúng đòn và phản ứng của yêu thú
// Chỉ để nhìn: không đụng vị trí thật (u.pos), máu hay trạng thái, không gọi Math.random.
// Mọi vết chém, tia lửa, lóe sáng là các ô vuông trong một lưới duy nhất (một lệnh vẽ), dấu trên đất là lưới thứ hai.
// Chuyển động tính trong shader từ lúc sinh ra, nên mỗi khung chỉ phải đổi một số đo giờ.
import * as THREE from 'three';
import { ELEM } from './data.js';
import { NOISE } from './look.js';
import { S } from './state.js';
import { GLOW, rich, pooled } from './fxlib.js';

const cl = (v, a, b) => v < a ? a : v > b ? b : v;
// bộ số ngẫu nhiên riêng, để hình không làm lệch kết quả đánh
let hat = 20261224;
const R = (a = 1, b = 0) => { hat = hat + 0x6D2B79F5 | 0; let t = Math.imul(hat ^ hat >>> 15, 1 | hat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return b + (a - b) * (((t ^ t >>> 14) >>> 0) / 4294967296); };

// ---------- lưới gộp ----------
const CHEM = 0, LOE = 1, DAT = 2, TIA = 3; // kiểu ô: vết chém, lóe va chạm, dấu trên đất, tia lửa (TIA + dáng)
// tia lửa theo hệ. dang: 0 kim, 1 gãy khúc, 2 mảnh vỡ, 3 tàn lửa, 4 vệt gió cong. xoe: độ xòe quanh hướng đòn
const HE = {
  thuong: { c: 0xffc070, dang: 0, he: 0, n: 1, v: 9, xoe: 0.75, g: 15, dai: 0.075, rong: 0.032, t: 0.34 },
  kiem: { c: ELEM.kiem.c, dang: 0, he: 0, n: 1, v: 13, xoe: 0.45, g: 3, dai: 0.085, rong: 0.03, t: 0.26 },
  loi: { c: ELEM.loi.c, dang: 1, he: 1, n: 0.6, v: 11, xoe: 1.3, g: 0, dai: 0.075, rong: 0.11, t: 0.22 },
  bang: { c: ELEM.bang.c, dang: 2, he: 2, n: 1, v: 7.5, xoe: 0.9, g: 17, dai: 0.03, rong: 0.075, t: 0.55 },
  hoa: { c: ELEM.hoa.c, dang: 3, he: 3, n: 1.1, v: 7, xoe: 0.95, g: -5, dai: 0.045, rong: 0.06, t: 0.55 },
  phong: { c: ELEM.phong.c, dang: 4, he: 4, n: 0.7, v: 8, xoe: 1.1, g: -1, dai: 0.12, rong: 0.09, t: 0.38 },
};
const vatLieu = () => pooled('trung', () => new THREE.ShaderMaterial({
  ...GLOW, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { uT: { value: 0 } },
  // aA: vị trí, giờ sinh · aB: vận tốc, giờ sống · aC: màu, kiểu · aD: rộng, dài, trọng lực, góc hoặc hạt giống · aH: hệ
  vertexShader: `attribute vec4 aA, aB, aC, aD; attribute float aH; uniform float uT; varying vec2 q; varying vec4 vC; varying vec3 vK;
    void main(){ float t = uT - aA.w, k = t / aB.w; q = position.xy; vC = aC; vK = vec3(k, aD.w, aH);
      if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (aC.w > 2.5) {
        float e = exp(-4.0 * t); vec3 p = aA.xyz + aB.xyz * (1.0 - e) / 4.0, v = aB.xyz * e;
        if (aC.w > 6.5) { float w = t * 5.0; vec2 s = vec2(-aB.z, aB.x) * 0.25; p.xz += s * (1.0 - cos(w)) * 0.35; v.xz += s * sin(w) * 1.75; }
        p.y -= 0.5 * aD.z * t * t; v.y -= aD.z * t;
        vec4 mv = viewMatrix * vec4(p, 1.0); vec2 d = (viewMatrix * vec4(v, 0.0)).xy; float l = length(d); d = l > 0.01 ? d / l : vec2(0.0, 1.0);
        float thin = 1.0 - k * k; mv.xy += d * q.x * (aD.x + aD.y * l) + vec2(-d.y, d.x) * q.y * aD.x * thin; gl_Position = projectionMatrix * mv;
      } else if (aC.w > 1.5) {
        float c = cos(aD.w), s = sin(aD.w); vec2 r = vec2(c * q.x + s * q.y, c * q.y - s * q.x) * aD.x * (0.75 + 0.25 * min(1.0, k * 12.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(aA.x + r.x, aA.y + dot(r, aB.xz), aA.z + r.y, 1.0);
      } else {
        vec4 mv = viewMatrix * vec4(aA.xyz, 1.0); mv.xyz *= 1.0 - aB.x / max(1.0, length(mv.xyz)); // nhích về phía ống kính cho khỏi lún vào thân
        float c = cos(aD.w), s = sin(aD.w), g = aC.w < 0.5 ? 0.85 + 0.3 * k : 0.6 + 0.4 * sqrt(k); vec2 r = q * vec2(aD.y, aD.x) * g; mv.xy += vec2(c * r.x - s * r.y, s * r.x + c * r.y); gl_Position = projectionMatrix * mv;
      } }`,
  fragmentShader: `varying vec2 q; varying vec4 vC; varying vec3 vK; ${NOISE}
    vec3 dam(vec3 c){ float m = max(c.r, max(c.g, c.b)); return mix(c, c * c / max(m, 0.05), 0.75); }
    void main(){ float k = vK.x, a = 0.0, nong = 0.0; vec3 d = dam(vC.rgb);
      if (vC.w < 0.5) { /* vết chém: thon hai đầu, lưỡi sáng chạy từ đầu này sang đầu kia rồi rách dần */
        float x = q.x, he = vK.z, n = vkNoise(vec2(x * 7.0 + vK.y * 9.0, 3.0));
        float w = (1.0 - x * x) * (1.0 - 0.75 * k), y = q.y + 0.35 * x * x - 0.12;
        if (he > 0.5 && he < 1.5) y += (n - 0.5) * 0.55; else if (he > 2.5 && he < 3.5) w *= 0.65 + 0.7 * n;
        float e = abs(y) / max(w * 0.62, 0.001), dau = smoothstep(-1.2 + k * 9.0, -1.5 + k * 9.0, x), duoi = smoothstep(-1.3 + k * 2.5, -0.7 + k * 2.5, x + (n - 0.5) * 0.4);
        a = smoothstep(1.0, 0.35, e) * dau * duoi; nong = smoothstep(0.5, 0.12, e);
      } else if (vC.w < 1.5) { /* lóe va chạm: sao bốn cánh và một vòng mảnh */
        float r = length(q), f = 1.0 - k, tia = max(smoothstep(0.075 * (1.0 - abs(q.x)) * f, 0.0, abs(q.y)), smoothstep(0.075 * (1.0 - abs(q.y)) * f, 0.0, abs(q.x)));
        float loi = smoothstep(0.3 * f, 0.0, r), R = 0.25 + 0.65 * sqrt(k), vong = smoothstep(0.09 * f + 0.01, 0.0, abs(r - R)) * f * 0.35;
        a = max(max(tia, loi) * f, vong); nong = max(loi, tia * 0.8);
      } else if (vC.w < 2.5) { /* dấu trên đất, theo hệ */
        float r = length(q), an = atan(q.y, q.x), he = vK.z, s = vK.y * 3.0, n = vkNoise(q * 3.5 + s), m = vkNoise(q * 8.0 - s), mo = smoothstep(1.0, 0.55, k), vien = smoothstep(1.0, 0.45, r + (n - 0.5) * 0.55), nong2 = smoothstep(0.35, 0.0, k); vec3 toi, sang = d * 1.5; float t = 0.0, l = 0.0;
        if (he < 0.5) { float w = (1.0 - q.x * q.x) * 0.1; t = smoothstep(w, w * 0.3, abs(q.y + (m - 0.5) * 0.07)); l = t * nong2; t *= 0.6; toi = vec3(0.09, 0.08, 0.08); }
        else if (he < 1.5) { float id = an * 1.4324 + (n - 0.5) * 1.7, nut = smoothstep(0.16, 0.03, abs(fract(id) - 0.5) * (0.3 + r)); t = max(nut * smoothstep(1.0, 0.3, r) * 0.6, smoothstep(0.5, 0.0, r + (m - 0.5) * 0.3) * 0.45); l = nut * vien * nong2; toi = vec3(0.08, 0.06, 0.12); }
        else if (he < 2.5) { float c = abs(vkNoise(q * 5.0 + s) - 0.5); t = vien * (0.3 + 0.45 * smoothstep(0.09, 0.0, c)); toi = vec3(0.72, 0.9, 1.05); }
        else if (he < 3.5) { t = vien * (0.4 + 0.35 * m); l = smoothstep(0.08, 0.0, abs(n - 0.5 + (m - 0.5) * 0.3)) * vien * smoothstep(0.75, 0.0, k); toi = vec3(0.07, 0.045, 0.04); sang = vec3(1.9, 0.62, 0.14); }
        else { float x = fract(an * 0.4775 + r * 1.3 + k * 0.5); t = smoothstep(0.0, 0.4, x) * smoothstep(0.8, 0.45, x) * smoothstep(0.15, 0.4, r) * smoothstep(1.0, 0.6, r) * 0.3; toi = vec3(0.78, 0.86, 0.72); l = t * nong2; }
        a = max(t, l) * mo; gl_FragColor = vec4(mix(toi, sang, l) * a, a); return;
      } else { float s = vC.w - 3.0, f = 1.0 - k, x = q.x, y = q.y; /* tia lửa: đầu ở +x */
        if (s < 0.5) { float w = smoothstep(-1.0, 0.7, x) * smoothstep(1.0, 0.75, x); a = smoothstep(w, w * 0.2, abs(y)); nong = smoothstep(0.1, 0.9, x) * a; }
        else if (s < 1.5) { float z = abs(fract(x * 1.6 + vK.y) * 2.0 - 1.0) * 1.1 - 0.55; a = smoothstep(0.34, 0.08, abs(y - z * (1.0 - x * x * 0.5))) * (1.0 - x * x) * step(0.25, fract(k * 5.0 + vK.y)); nong = a * 0.85; }
        else if (s < 2.5) { float e = abs(x) * 0.95 + abs(y); a = smoothstep(1.0, 0.86, e) * (y > 0.0 ? 1.0 : 0.72); nong = y > 0.0 ? 0.65 : 0.1; f = min(1.0, f * 3.0); }
        else if (s < 3.5) { float r = length(vec2(x * 0.9 - 0.2 * y * y, y)); a = smoothstep(1.0, 0.35, r); nong = smoothstep(0.55, 0.0, r) * f; d = mix(vec3(1.0, 0.13, 0.03), d, f); }
        else { float w = (1.0 - x * x) * 0.5; a = smoothstep(w, 0.0, abs(y + x * x * 0.6 - 0.3)) * 0.75; nong = a * 0.35; }
        a *= min(1.0, f * 2.2);
      }
      a = clamp(a, 0.0, 1.0); gl_FragColor = vec4(mix(d * 1.45, vC.rgb * 1.1 + 0.75, clamp(nong, 0.0, 1.0)) * a, a * 0.9); }`,
}));
class Luoi {
  constructor(n, thuTu) {
    this.n = n; this.i = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = ['aA', 'aB', 'aC', 'aD', 'aH'].map((k, i) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * (i < 4 ? 4 : 1)).fill(i ? 0 : -99), i < 4 ? 4 : 1); g.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) this.A[1].setW(i, 0.001);
    this.m = new THREE.Mesh(g, vatLieu()); this.m.material.__keep = true; this.m.frustumCulled = false; this.m.renderOrder = thuTu; this.m.visible = false; g.instanceCount = 0; this.het = 0;
  }
  dat(x, y, z, t0, vx, vy, vz, dur, c, kieu, rong, dai, g, goc, he) {
    const i = this.i, [A, B, C, D, H] = this.A; this.i = (i + 1) % this.n; this.m.geometry.instanceCount = Math.max(this.m.geometry.instanceCount, i + 1);
    A.setXYZW(i, x, y, z, t0); B.setXYZW(i, vx, vy, vz, dur); C.setXYZW(i, c.r, c.g, c.b, kieu); D.setXYZW(i, rong, dai, g, goc); H.setX(i, he); for (const a of this.A) a.needsUpdate = true;
    this.het = Math.max(this.het, t0 + dur); this.m.visible = true;
  }
  buoc(t) { this.m.material.uniforms.uT.value = t; if (t >= this.het && this.m.visible) { this.m.visible = false; this.i = this.m.geometry.instanceCount = 0; } }
}
// mỗi trò chơi giữ một bộ; chỉ nằm trong cảnh khi còn gì để vẽ
function kho(g) {
  const K = g._trung ||= { bay: new Luoi(260, 7), dat: new Luoi(20, 1), nhom: new THREE.Group(), t: 0, than: new Set(), quy: 0, f: null };
  if (!K.nhom.children.length) K.nhom.add(K.dat.m, K.bay.m);
  if (!K.f || !g.fx.includes(K.f)) { // vừa đổi vùng hoặc đã nghỉ: bắt đầu lại từ giờ 0
    K.t = K.bay.het = K.dat.het = K.bay.i = K.dat.i = 0; K.quy = 0; K.than.clear(); for (const L of [K.bay, K.dat]) { L.m.visible = false; L.m.geometry.instanceCount = 0; }
    g.scene.add(K.nhom); g.fx.push(K.f = { kind: 'trung', mesh: K.nhom, t: 0, upd: (f, dt) => buoc(g, K, dt) });
  }
  return K;
}
function buoc(g, K, dt) {
  K.t += dt; K.quy = Math.max(0, K.quy - dt * 150); K.bay.buoc(K.t); K.dat.buoc(K.t);
  for (const u of K.than) {
    const P = u.giat; if (!P || !g.units.includes(u)) { K.than.delete(u); continue; }
    if (u.dead) nga(g, u, P, dt); else if (P.moi) P.moi = false; else if (u.airT > 0 || u.frozenT > 0 || u.stunT > 0) phanUng(u, dt, u.root.rotation.y); // đang choáng thì game.js không gọi phanUng
  }
  return !K.bay.m.visible && !K.dat.m.visible && !K.than.size;
}
// mẫu để dịch sẵn shader trong warmFx
export function mauTrungDon() { const L = new Luoi(1, 7); L.dat(0, 0, 0, 0, 0, 0, 0, 1, _c.set(0xffffff), CHEM, 1, 1, 0, 0, 0); return L.m; }

// ---------- trúng đòn ----------
const _c = new THREE.Color();
// i = { src, tgt, el, crit, w (độ nặng 0..1), dir (hướng đòn), chet, mine }
export function trungDon(g, i) {
  const { tgt, el, crit, w, dir, chet } = i, H = HE[el] || HE.thuong, c = el ? ELEM[el].c : 0xffe0a0, y = tgt.pos.y + (tgt.airY || 0) + tgt.h * 0.55, giau = rich(), P = tgt.pos;
  if (tgt.isPlayer) {
    g.parts.emit(P.x, y, P.z, { n: crit ? 14 : 7, col: 0xff5a5a, col2: 0xffffff, spd: crit ? 7 : 4, life: 0.4, size: 0.22 });
    if (giau) tia(kho(g), P.x, y, P.z, dir, HE.thuong, 0xff5a4a, Math.round(4 + 6 * w), 0.6 + 0.4 * w); return;
  }
  const xa = g.player ? Math.hypot(P.x - g.player.pos.x, P.z - g.player.pos.z) : 0, K = kho(g), t = K.t, day1 = t - (tgt._trT ?? -9), don = tgt._trF === K.f && day1 >= 0 && day1 < 0.07; // nhiều cú dồn vào một con: hình nhỏ lại
  g.parts.emit(P.x, y, P.z, { n: Math.round((5 + 12 * w) * (giau ? 0.4 : 1)), col: c, col2: 0xffffff, spd: 4 + 5 * w, life: 0.35, size: giau ? 0.17 : 0.22, vx: dir.x * 5 * w, vz: dir.z * 5 * w });
  if (tgt.kind === 'mob') { day(tgt, dir, w, crit, K); if (chet) batDauNga(tgt, dir, w); }
  if (xa > 34) return;
  // điểm chạm nằm ở mặt hứng đòn, không phải giữa bụng
  const r = Math.min(tgt.r || 0.5, 1.6) * 0.3, X = P.x - dir.x * r, Z = P.z - dir.z * r, to = cl(tgt.h * 0.6, 0.8, 2.1), ra = r + 0.3 + (tgt.boss ? tgt.h * 0.45 : 0);
  if (!don || crit || chet) {
    tgt._trT = t; tgt._trF = K.f; tgt._trD = -(tgt._trD || 1); // hai vết liền nhau chéo ngược chiều
    _c.set(crit ? 0xffcf5a : el ? c : g.weaponGlow()); const dai = (0.8 + 0.6 * w) * to, goc = tgt._trD * (0.35 + R(0.45)) + (R() < 0.5 ? Math.PI : 0), n = crit || chet ? 2 : 1;
    for (let j = 0; j < n; j++) K.bay.dat(X, y, Z, t - 0.05 + j * 0.045, ra, 0, 0, 0.2 + 0.12 * w, _c, CHEM, dai * 0.24, dai * (j ? 0.8 : 1), 0, j ? -goc : goc, H.he);
    if (giau && !S.set.calm) { const s = (0.3 + 0.5 * w) * to * (crit ? 1.2 : 1); K.bay.dat(X, y, Z, t, ra + 0.15, 0, 0, 0.11 + 0.07 * w, _c, LOE, s, s, 0, R(0.7), H.he); }
  }
  if (!giau) return;
  tia(K, X, y, Z, dir, H, H.c, Math.round((3 + 8 * w + (crit ? 2 : 0)) * H.n * (don ? 0.35 : 1)), 0.65 + 0.55 * w);
  if ((w > 0.45 || chet) && !(tgt.airT > 0) && !tgt.flyer && !(t - (tgt._trG ?? -9) < 0.4 && tgt._trF === K.f && t >= tgt._trG)) { tgt._trG = t; dauDat(g, K, P.x + dir.x * 0.3, P.z + dir.z * 0.3, (0.75 + 0.85 * w) * Math.sqrt(to), dir, H); }
  if (chet) bung(g, K, tgt, dir, w, H);
}
// chùm tia tỏa theo hướng đòn
function tia(K, x, y, z, dir, H, mau, n, suc) {
  n = Math.min(n, Math.max(1, Math.round(34 - K.quy))); K.quy += n; _c.set(mau); // ngân sách chung: chiêu trúng dồn dập không lấp kín yêu thú
  const g0 = Math.atan2(dir.x, dir.z);
  for (let j = 0; j < n; j++) { const a = g0 + (R() + R() - 1) * H.xoe * 1.6, e = R(0.95, -0.2), v = H.v * suc * R(1.25, 0.45), s = R(1.35, 0.7); K.bay.dat(x, y + R(0.15, -0.15), z, K.t, Math.sin(a) * Math.cos(e) * v, Math.sin(e) * v + 1.5, Math.cos(a) * Math.cos(e) * v, H.t * R(1.3, 0.65), _c, TIA + H.dang, H.rong * s, H.dai * s, H.g, R(6.28), H.he); }
}
function dauDat(g, K, x, z, r, dir, H) {
  const y = g.ground(x, z), e = 0.5; _c.set(H.c); // nghiêng theo dốc
  K.dat.dat(x, y + 0.06, z, K.t, (g.ground(x + e, z) - y) / e, 0, (g.ground(x, z + e) - y) / e, 1.7, _c, DAT, r, r, 0, Math.atan2(dir.z, dir.x), H.he);
}
// hạ gục: ba nhịp, bung mạnh rồi linh khí bốc lên. Boss thì rộng và lâu hơn
function bung(g, K, u, dir, w, H) {
  const y = u.pos.y + u.h * 0.5, B = u.boss, n = B ? 34 : u.elite ? 22 : 14, khi = u.model.glow ?? u.D.look.glow ?? H.c; K.quy = 0;
  tia(K, u.pos.x, y, u.pos.z, dir, H, H.c, n, B ? 1.7 : 1.25);
  _c.set(khi); for (let j = 0; j < n; j++) { const a = j / n * 6.283 + R(0.4), v = (B ? 11 : 6.5) * R(1.2, 0.6); K.bay.dat(u.pos.x, y, u.pos.z, K.t + 0.05 + (B ? j % 3 * 0.16 : 0), Math.sin(a) * v, R(4, 0.5), Math.cos(a) * v, R(0.6, 0.35), _c, TIA, B ? 0.06 : 0.038, 0.09, 9, 0, 0); }
  for (let j = 0; j < (B ? 26 : 8); j++) { const a = R(6.28), q = R(u.r); K.bay.dat(u.pos.x + dir.x * w + Math.sin(a) * q, u.pos.y + R(u.h * 0.6), u.pos.z + dir.z * w + Math.cos(a) * q, K.t + 0.4 + R(B ? 0.9 : 0.45), 0, R(3.5, 1.5), 0, R(0.9, 0.5), _c, TIA + 3, R(0.08, 0.035), 0.03, -2.5, 0, 3); }
  if (!S.set.calm) for (let j = 0; j < (B ? 3 : 1); j++) { const s = (B ? 0.7 : 0.95) * cl(u.h * 0.7, 0.8, 2.4); K.bay.dat(u.pos.x, y + (B ? j * 0.45 : 0), u.pos.z, K.t + 0.04 + j * 0.16, u.r + 0.4, 0, 0, 0.26, _c, LOE, s, s, 0, R(0.7), 0); }
}

// ---------- yêu thú giật người theo hướng đòn rồi đàn hồi về ----------
// x, z: lệch theo hướng đòn · b: bẹp (dương là ép dọc hướng đòn) · r: vặn người
const nang = u => (u.boss ? 0.38 : u.elite ? 0.65 : 1) * (u.frozenT > 0 ? 0.25 : 1);
function day(u, dir, w, crit, K) {
  const P = u.giat ||= { x: 0, z: 0, vx: 0, vz: 0, b: 0, vb: 0, r: 0, vr: 0, dx: 0, dz: 1, s: u.root.scale.clone() }, m = nang(u), k = m * (0.25 + 1.15 * w * w + 0.5 * w + (crit ? 0.2 : 0));
  // lệch ngay một đoạn, để khung bị khựng lại đã thấy thân hứng đòn
  P.x += dir.x * 0.1 * k; P.z += dir.z * 0.1 * k; P.vx += dir.x * 6 * k; P.vz += dir.z * 6 * k; P.b += 0.1 * k; P.vb += 2.6 * k; P.vr += (R() < 0.5 ? -1 : 1) * 3.2 * k; P.dx = dir.x; P.dz = dir.z;
  const l = Math.hypot(P.vx, P.vz), M = 10 * Math.max(m, 0.45), d = Math.hypot(P.x, P.z), D = 0.4 * Math.max(m, 0.45); if (l > M) { P.vx *= M / l; P.vz *= M / l; } if (d > D) { P.x *= D / d; P.z *= D / d; }
  P.b = Math.min(P.b, 0.2); P.vb = Math.min(P.vb, 4.5); P.vr = cl(P.vr, -5, 5); K.than.add(u);
}
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion();
function nghieng(u, x, z, goc) { const l = Math.hypot(x, z); if (l > 1e-5) u.root.quaternion.premultiply(_q.setFromAxisAngle(_ax.set(z / l, 0, -x / l), goc)); }
// gọi mỗi khung, sau khi đặt vị trí và hướng của yêu thú
export function phanUng(u, dt, yaw = u.yaw) {
  const P = u.giat; if (!P) return; P.moi = true; const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, c = u.boss ? 120 : u.elite ? 170 : 210, d = Math.exp(-(u.boss ? 8 : 8.5) * h), db = Math.exp(-9 * h); // boss nặng: về chậm hơn
  for (let i = 0; i < n; i++) {
    P.vx = (P.vx - P.x * c * h) * d; P.vz = (P.vz - P.z * c * h) * d; P.x += P.vx * h; P.z += P.vz * h;
    P.vb = (P.vb - P.b * c * 1.7 * h) * db; P.b += P.vb * h; P.vr = (P.vr - P.r * c * h) * d; P.r += P.vr * h;
  }
  const l = Math.hypot(P.x, P.z), ro = u.root;
  if (l < 0.002 && Math.abs(P.b) < 0.002 && Math.abs(P.r) < 0.002 && Math.hypot(P.vx, P.vz) + Math.abs(P.vb) + Math.abs(P.vr) < 0.08) { ro.rotation.set(0, yaw, 0); ro.scale.copy(P.s); u.giat = null; return; }
  ro.rotation.set(0, yaw + P.r, 0); ro.position.x = u.pos.x + P.x * 0.8; ro.position.z = u.pos.z + P.z * 0.8; nghieng(u, P.x, P.z, Math.min(0.55, l * 1.35));
  const f = Math.abs(Math.sin(yaw) * P.dx + Math.cos(yaw) * P.dz), b = cl(P.b, -0.16, 0.24); // đòn tới từ trước hay từ bên thì bẹp theo trục đó
  ro.scale.set(P.s.x * (1 + b * (0.45 - 1.25 * (1 - f))), P.s.y * (1 + b * 0.5), P.s.z * (1 + b * (0.45 - 1.25 * f)));
}
// ngã: thân văng theo đòn, nảy một vòng cung rồi trượt lại. Vị trí thật giữ nguyên
function batDauNga(u, dir, w) { const m = u.boss ? 0.22 : u.elite ? 0.65 : 1; u.giat.nga = { t: 0, x: dir.x, z: dir.z, l: (0.8 + 1.3 * w) * m, h: (0.35 + 0.75 * w) * m, y: u.airY || 0, r: (R() < 0.5 ? -1 : 1) * (0.4 + w) * m, g: (0.3 + 0.35 * w) * m }; }
function nga(g, u, P, dt) {
  const N = P.nga, ro = u.root; if (!N) { ro.rotation.set(0, u.yaw, 0); if (u.model.rig) ro.scale.copy(P.s); u.giat = null; return; } // chết do sát thương theo thời gian: không văng
  N.t += dt; const t = N.t, e = 1 - Math.exp(-6.5 * t), l = N.l * e, x = u.pos.x + N.x * l, z = u.pos.z + N.z * l, T = u.boss ? 0.6 : 0.42, s = t / T, s2 = (t - T) / 0.2;
  const cung = s < 1 ? N.h * 4 * s * (1 - s) + N.y * (1 - s * s) : s2 < 1 ? N.h * 0.6 * s2 * (1 - s2) : 0;
  ro.position.x = x; ro.position.z = z; ro.position.y += cung + g.ground(x, z) - g.ground(u.pos.x, u.pos.z);
  ro.rotation.set(0, u.yaw + N.r * e, 0); nghieng(u, N.x, N.z, N.g * Math.sin(Math.min(1, s) * Math.PI));
  if (u.model.rig) { const b = 0.22 * Math.exp(-9 * t) * Math.cos(t * 16) * (u.boss ? 0.4 : 1) - (s > 1 && s2 < 1 ? 0.12 * Math.sin(s2 * Math.PI) * (u.boss ? 0.4 : 1) : 0); ro.scale.set(P.s.x * (1 - b * 0.4), P.s.y * (1 + b * 0.5), P.s.z * (1 - b * 0.4)); }
}
